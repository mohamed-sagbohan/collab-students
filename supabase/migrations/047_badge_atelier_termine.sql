-- ============================================================
-- Migration 047 — Badge « Atelier terminé »
--
-- Attribué, par cours, quand l'apprenant a réussi chaque niveau de
-- l'atelier de frappe du cours (migration 046) avec au moins 90 % de
-- précision — l'objectif affiché dans le bilan de frappe.
--
--   - badge par cours (user_badges.course_id renseigné), comme
--     « Diplômé » : on peut l'obtenir une fois par cours ;
--   - attribution par trigger sur exercise_results (même mécanique que
--     les autres badges) ; la notification « Nouveau badge » est créée
--     par le trigger existant de la migration 009 ;
--   - rattrapage : les apprenants qui remplissent déjà la condition
--     reçoivent le badge à l'exécution de cette migration.
--
-- Idempotent. À exécuter dans Supabase > SQL Editor, après la 046.
-- ============================================================

-- ── 1. Le badge ──────────────────────────────────────────────
INSERT INTO public.badges (slug, name, description, emoji, color) VALUES
  ('workshop_complete', 'Atelier terminé',
   'Réussir les 3 niveaux de l''atelier de frappe d''un cours avec au moins 90 % de précision',
   '⌨️', 'blue')
ON CONFLICT (slug) DO NOTHING;

-- ── 2. Condition : tous les niveaux de l'atelier réussis ─────
CREATE OR REPLACE FUNCTION public.workshop_completed(p_user_id uuid, p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH levels AS (
    SELECT e.id
    FROM public.exercises e
    JOIN public.lessons l ON l.id = e.lesson_id
    WHERE l.course_id = p_course_id
      AND e.difficulty IS NOT NULL
  )
  SELECT EXISTS (SELECT 1 FROM levels)
     AND NOT EXISTS (
       SELECT 1 FROM levels lv
       WHERE NOT EXISTS (
         SELECT 1 FROM public.exercise_results r
         WHERE r.exercise_id = lv.id
           AND r.user_id = p_user_id
           AND r.result_type = 'dactylographie'
           AND r.accuracy >= 90
       )
     );
$$;

REVOKE ALL ON FUNCTION public.workshop_completed(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- ── 3. Trigger d'attribution ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.trigger_workshop_badge()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_id uuid;
BEGIN
  IF NEW.result_type IS DISTINCT FROM 'dactylographie'
     OR NEW.accuracy IS NULL OR NEW.accuracy < 90 THEN
    RETURN NEW;
  END IF;

  SELECT l.course_id INTO v_course_id
  FROM public.exercises e
  JOIN public.lessons l ON l.id = e.lesson_id
  WHERE e.id = NEW.exercise_id
    AND e.difficulty IS NOT NULL;

  IF v_course_id IS NOT NULL AND public.workshop_completed(NEW.user_id, v_course_id) THEN
    PERFORM public.award_badge(NEW.user_id, 'workshop_complete', v_course_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_exercise_result_workshop_badge ON public.exercise_results;
CREATE TRIGGER on_exercise_result_workshop_badge
  AFTER INSERT ON public.exercise_results
  FOR EACH ROW EXECUTE FUNCTION public.trigger_workshop_badge();

-- ── 4. Rattrapage des apprenants déjà éligibles ──────────────
DO $$
DECLARE
  r RECORD;
  v_count int := 0;
BEGIN
  FOR r IN
    SELECT DISTINCT res.user_id, l.course_id
    FROM public.exercise_results res
    JOIN public.exercises e ON e.id = res.exercise_id AND e.difficulty IS NOT NULL
    JOIN public.lessons l ON l.id = e.lesson_id
    WHERE res.result_type = 'dactylographie'
  LOOP
    IF public.workshop_completed(r.user_id, r.course_id) THEN
      PERFORM public.award_badge(r.user_id, 'workshop_complete', r.course_id);
      v_count := v_count + 1;
    END IF;
  END LOOP;
  RAISE NOTICE 'Badge « Atelier terminé » : % attribution(s) de rattrapage.', v_count;
END $$;

-- ── Vérification : le badge existe (1 ligne attendue) ────────
SELECT slug, name, description FROM public.badges WHERE slug = 'workshop_complete';
