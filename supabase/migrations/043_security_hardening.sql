-- ============================================================
-- Migration 043 — Durcissement sécurité
-- Exécutez dans Supabase > SQL Editor (après la migration 042)
--
-- ⚠️  Cette migration ne crée AUCUNE table : si l'éditeur affiche
--     l'avertissement RLS, choisissez « Run without RLS ».
--
-- 1) Fige le search_path des fonctions SECURITY DEFINER.
-- 2) Réserve les RPC sensibles aux utilisateurs authentifiés
--    (par défaut PostgreSQL accorde EXECUTE à PUBLIC, donc à anon).
-- 3) Empêche l'appel direct des fonctions internes
--    (award_badge, cron d'expiration des appels, relances email).
-- 4) Cache réellement questions.correct_answer et questions.explanation
--    (la RLS limitait les lignes, pas les colonnes).
-- 5) Vérifie l'accès au cours avant de tirer ou de corriger un QCM.
--
-- Version sans DO/LOOP : chaque instruction est autonome et idempotente,
-- l'éditeur SQL de Supabase n'a plus à découper un bloc PL/pgSQL.
-- ============================================================

-- ── 1. search_path figé sur les fonctions SECURITY DEFINER ─────
-- Sans cela, une fonction peut résoudre des objets créés dans un schéma
-- placé avant public dans le search_path de l'appelant.

ALTER FUNCTION public.get_my_role() SET search_path = public;
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.award_badge(uuid, text, uuid) SET search_path = public;
ALTER FUNCTION public.trigger_exercise_badges() SET search_path = public;
ALTER FUNCTION public.trigger_course_completion_badge() SET search_path = public;
ALTER FUNCTION public.trigger_badge_notification() SET search_path = public;
ALTER FUNCTION public.trigger_comment_reply_notification() SET search_path = public;
ALTER FUNCTION public.trigger_chat_message_notification() SET search_path = public;
ALTER FUNCTION public.trigger_chat_message_deleted() SET search_path = public;
ALTER FUNCTION public.trigger_chat_message_edited() SET search_path = public;
ALTER FUNCTION public.trigger_missed_call_notification() SET search_path = public;

-- ── 2. RPC accessibles uniquement aux sessions authentifiées ───

REVOKE ALL ON FUNCTION public.get_exercise_attempt(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exercise_attempt(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_qcm_result(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_qcm_result(uuid, jsonb) TO authenticated;

REVOKE ALL ON FUNCTION public.get_or_create_my_conversation() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_or_create_my_conversation() TO authenticated;

REVOKE ALL ON FUNCTION public.get_staff_conversations(boolean, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_staff_conversations(boolean, text, integer, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.set_conversation_archived(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_conversation_archived(uuid, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.delete_chat_message(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_chat_message(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_students_directory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_students_directory() TO authenticated;

REVOKE ALL ON FUNCTION public.staff_get_or_create_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_get_or_create_conversation(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_staff_calls(text, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_staff_calls(text, text, text, integer, integer) TO authenticated;

-- ── 3. Fonctions internes : plus aucun appel RPC direct ────────
-- award_badge n'est appelée que par les triggers (SECURITY DEFINER) :
-- la laisser exécutable permettait à n'importe qui de s'attribuer des
-- badges via /rest/v1/rpc/award_badge.
-- expire_stale_ringing_calls et get_students_due_reengagement sont
-- déclenchées par pg_cron / le service_role.

REVOKE ALL ON FUNCTION public.award_badge(uuid, text, uuid) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.expire_stale_ringing_calls() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_ringing_calls() TO service_role;

REVOKE ALL ON FUNCTION public.get_students_due_reengagement() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_students_due_reengagement() TO service_role;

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

-- Fin. Résultat attendu : « Success. No rows returned ».
