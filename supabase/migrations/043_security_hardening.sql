-- ============================================================
-- Migration 043 — Durcissement sécurité
-- Exécutez dans Supabase > SQL Editor (après la migration 042)
--
-- 1) Fige le search_path des fonctions SECURITY DEFINER
--    (get_my_role, handle_new_user, award_badge, triggers).
-- 2) Réserve les RPC sensibles aux utilisateurs authentifiés :
--    par défaut PostgreSQL accorde EXECUTE à PUBLIC, donc à anon.
-- 3) Empêche l'appel direct des fonctions internes
--    (award_badge, cron d'expiration des appels, relances email).
-- 4) Cache réellement questions.correct_answer et questions.explanation
--    (la RLS limitait les lignes, pas les colonnes).
-- 5) Vérifie l'accès au cours avant de tirer ou de corriger un QCM.
--
-- Le script est idempotent et boucle sur TOUTES les surcharges des
-- fonctions listées : un reliquat d'ancienne signature en base ne peut
-- pas rester exécutable.
-- ============================================================

-- ── 1. search_path figé sur les fonctions SECURITY DEFINER ─────
-- Sans cela, une fonction peut résoudre des objets créés dans un schéma
-- placé avant public dans le search_path de l'appelant.

DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'get_my_role',
        'handle_new_user',
        'award_badge',
        'trigger_exercise_badges',
        'trigger_course_completion_badge',
        'trigger_badge_notification',
        'trigger_comment_reply_notification',
        'trigger_chat_message_notification',
        'trigger_chat_message_deleted',
        'trigger_chat_message_edited',
        'trigger_missed_call_notification'
      )
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public', fn.sig);
  END LOOP;
END $$;

-- ── 2. RPC accessibles uniquement aux sessions authentifiées ───

DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'get_exercise_attempt',
        'submit_qcm_result',
        'get_or_create_my_conversation',
        'get_staff_conversations',
        'set_conversation_archived',
        'delete_chat_message',
        'get_students_directory',
        'staff_get_or_create_conversation',
        'get_staff_calls'
      )
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', fn.sig);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn.sig);
  END LOOP;
END $$;

-- ── 3. Fonctions internes : plus aucun appel RPC direct ────────
-- award_badge n'est appelée que par les triggers (SECURITY DEFINER) :
-- la laisser exécutable permettait à n'importe qui de s'attribuer des
-- badges via /rest/v1/rpc/award_badge.
-- expire_stale_ringing_calls et get_students_due_reengagement sont
-- déclenchées par pg_cron / le service_role.

DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'award_badge',
        'expire_stale_ringing_calls',
        'get_students_due_reengagement'
      )
  LOOP
    EXECUTE format(
      'REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated',
      fn.sig
    );
  END LOOP;

  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'expire_stale_ringing_calls',
        'get_students_due_reengagement'
      )
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn.sig);
  END LOOP;
END $$;

-- ── 4. get_exercise_attempt : session + accès au cours vérifiés ─

CREATE OR REPLACE FUNCTION public.get_exercise_attempt(p_exercise_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_allowed boolean;
  v_result  jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.exercises e
    JOIN public.lessons l ON l.id = e.lesson_id
    JOIN public.courses c ON c.id = l.course_id
    WHERE e.id = p_exercise_id
      AND (c.published = true OR c.instructor_id = auth.uid() OR public.get_my_role() = 'admin')
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Exercice introuvable ou accès refusé';
  END IF;

  SELECT jsonb_build_object(
    'id', e.id,
    'title', e.title,
    'duration_seconds', e.duration_seconds,
    'questions', COALESCE(jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'question', q.question,
        'type', q.type,
        'options', q.options,
        'order_index', q.order_index,
        -- La réponse d'une question à trous est nécessaire au client pour
        -- corriger la saisie ; celles des QCM restent masquées avant envoi.
        'correct_answer', CASE WHEN q.type = 'dactylographie' THEN q.correct_answer ELSE NULL END
      ) ORDER BY q.order_index
    ) FILTER (WHERE q.id IS NOT NULL), '[]'::jsonb)
  )
  INTO v_result
  FROM public.exercises e
  LEFT JOIN public.questions q ON q.exercise_id = e.id
  WHERE e.id = p_exercise_id
  GROUP BY e.id;

  RETURN v_result;
END;
$$;

-- ── 5. submit_qcm_result : accès au cours vérifié ──────────────
-- Empêche de récupérer les réponses d'un quiz brouillon (cours non publié
-- dont on n'est ni formateur ni admin) en appelant la RPC avec son UUID.

CREATE OR REPLACE FUNCTION public.submit_qcm_result(p_exercise_id uuid, p_answers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total     int;
  v_correct   int;
  v_score     int;
  v_results   jsonb;
  v_allowed   boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.exercises e
    JOIN public.lessons l ON l.id = e.lesson_id
    JOIN public.courses c ON c.id = l.course_id
    WHERE e.id = p_exercise_id
      AND (c.published = true OR c.instructor_id = auth.uid() OR public.get_my_role() = 'admin')
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Exercice introuvable ou accès refusé';
  END IF;

  SELECT count(*) INTO v_total
  FROM public.questions
  WHERE exercise_id = p_exercise_id AND type <> 'dactylographie';

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Aucune question QCM/Vrai-Faux pour cet exercice';
  END IF;

  SELECT
    count(*) FILTER (WHERE p_answers ->> q.id::text = q.correct_answer),
    jsonb_agg(jsonb_build_object(
      'id', q.id,
      'correct_answer', q.correct_answer,
      'user_answer', p_answers ->> q.id::text,
      'is_correct', p_answers ->> q.id::text = q.correct_answer,
      'explanation', q.explanation
    ))
  INTO v_correct, v_results
  FROM public.questions q
  WHERE q.exercise_id = p_exercise_id AND q.type <> 'dactylographie';

  v_score := round((v_correct::numeric / v_total) * 100);

  INSERT INTO public.exercise_results (user_id, exercise_id, result_type, score_pct)
  VALUES (auth.uid(), p_exercise_id, 'qcm', v_score);

  RETURN jsonb_build_object('score_pct', v_score, 'correct', v_correct, 'total', v_total, 'results', v_results);
END;
$$;

-- ── 6. Cache correct_answer / explanation au niveau colonnes ───
-- La policy RLS limitait les lignes, pas les colonnes : un SELECT direct
-- sur questions exposait correct_answer et explanation. On révoque le
-- SELECT global puis on ne réaccorde que les colonnes nécessaires au
-- chargement des exercices (LessonReader).
-- Les RPC SECURITY DEFINER ci-dessus conservent l'accès complet, et
-- INSERT/UPDATE/DELETE ne sont pas affectés (édition côté staff).

REVOKE SELECT ON public.questions FROM anon, authenticated;

GRANT SELECT (
  id,
  exercise_id,
  question,
  type,
  options,
  order_index
) ON public.questions TO authenticated;

-- ── 7. Recharge le cache de schéma PostgREST ───────────────────
NOTIFY pgrst, 'reload schema';

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 043 terminée : search_path figé, RPC staff/élève protégées, réponses de quiz masquées.';
END $$;
