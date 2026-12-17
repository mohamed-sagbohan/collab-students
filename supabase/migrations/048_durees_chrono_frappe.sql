-- ============================================================
-- Migration 048 — Des comptes à rebours tenables en leçon
--
-- Avant : 75 à 90 s pour environ 170 caractères, soit 24 mots/min pour
-- finir à temps (34 au niveau 5 du cours de dactylographie), alors que
-- l'objectif affiché est de 15 mots/min.
--
-- Règle : 0,9 s par caractère, arrondi aux 15 s supérieures. On finit
-- donc à temps à partir d'environ 13 mots/min (1 mot = 5 caractères).
--
--   - les durées ne font qu'augmenter, jamais diminuer ;
--   - un exercice sans chrono reste sans chrono ;
--   - les ateliers de frappe (difficulty 1 à 3) ne changent pas : ils
--     demandent déjà 13 à 19 mots/min, par niveau croissant ;
--   - les résultats déjà enregistrés ne sont pas modifiés.
--
-- Idempotent. À exécuter dans Supabase > SQL Editor, après la 047.
-- ============================================================

WITH cible AS (
  SELECT e.id,
         (CEIL(MAX(char_length(q.correct_answer)) * 0.9 / 15) * 15)::integer AS duree
  FROM public.exercises e
  JOIN public.questions q ON q.exercise_id = e.id
  WHERE q.type = 'dactylographie'
    AND e.difficulty IS NULL
    AND e.duration_seconds IS NOT NULL
  GROUP BY e.id
)
UPDATE public.exercises e
SET duration_seconds = c.duree
FROM cible c
WHERE e.id = c.id
  AND e.duration_seconds < c.duree;

-- ── Vérification : vitesse nécessaire pour finir à temps ─────
-- Attendu : 14 mots/min au maximum sur la ligne « Leçons ».
SELECT CASE WHEN e.difficulty IS NULL THEN 'Leçons' ELSE 'Atelier niveau ' || e.difficulty END AS exercices,
       COUNT(*) AS nombre,
       MIN(e.duration_seconds) AS duree_min_s,
       MAX(e.duration_seconds) AS duree_max_s,
       ROUND(MAX(char_length(q.correct_answer) * 12.0 / e.duration_seconds), 1) AS mots_min_necessaires
FROM public.exercises e
JOIN public.questions q ON q.exercise_id = e.id
WHERE q.type = 'dactylographie' AND e.duration_seconds IS NOT NULL
GROUP BY e.difficulty
ORDER BY e.difficulty NULLS FIRST;
