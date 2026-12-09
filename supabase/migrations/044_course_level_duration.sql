-- ============================================================
-- Migration 044 — Niveau et durée sur les cours
--
-- Champs optionnels : aucun cours existant n'est modifié.
--   - level       : libellé libre (Débutant / Intermédiaire / Avancé
--                   proposés par le formateur)
--   - duration_min: durée estimée en minutes (entier strictement positif)
--
-- À appliquer dans Supabase > SQL Editor ou via supabase db push,
-- puis déployer le front. Aucune donnée n'est inventée ni backfillée.
-- ============================================================

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS level text;

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS duration_min integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'courses_duration_min_positive'
      AND conrelid = 'public.courses'::regclass
  ) THEN
    ALTER TABLE public.courses
      ADD CONSTRAINT courses_duration_min_positive
      CHECK (duration_min IS NULL OR duration_min > 0);
  END IF;
END $$;

COMMENT ON COLUMN public.courses.level IS 'Niveau affiché sur la fiche cours (optionnel).';
COMMENT ON COLUMN public.courses.duration_min IS 'Durée estimée du cours en minutes (optionnel, > 0).';
