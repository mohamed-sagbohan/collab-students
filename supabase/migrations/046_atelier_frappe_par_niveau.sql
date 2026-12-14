-- ============================================================
-- Migration 046 — Atelier de frappe par niveau, dans chaque cours
--
-- Chaque cours reçoit 3 exercices de dactylographie de difficulté
-- croissante, écrits avec le vocabulaire du cours :
--   1 · Débutant       — mots du cours, minuscules, sans ponctuation
--   2 · Intermédiaire  — phrases avec majuscules et ponctuation
--   3 · Avancé         — texte long : chiffres, symboles, raccourcis
-- Le cours « Dactylographie — Maîtriser le clavier » est exclu : il
-- est déjà construit en 6 niveaux.
--
-- Modèle de données : on n'ajoute PAS de leçon (l'achèvement d'un
-- cours et le certificat exigent toutes les leçons : une leçon de plus
-- ferait perdre leur statut aux apprenants qui ont déjà fini).
--   - exercises.difficulty (1 à 3) : NULL = exercice de leçon (comme
--     avant), renseigné = exercice de l'atelier du cours ;
--   - l'exercice est rattaché à la première leçon du cours, ce qui
--     réutilise tels quels la RLS, get_exercise_attempt et
--     l'enregistrement des résultats ;
--   - le garde-fou de validation (migration 029) ignore désormais les
--     exercices d'atelier : ils ne bloquent ni ne valident une leçon.
--
-- Idempotent. À exécuter dans Supabase > SQL Editor (rôle postgres),
-- AVANT ou en même temps que le déploiement du front.
-- ============================================================

-- ── 1. Colonne difficulty ────────────────────────────────────
ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS difficulty smallint;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercises_difficulty_range'
      AND conrelid = 'public.exercises'::regclass
  ) THEN
    ALTER TABLE public.exercises
      ADD CONSTRAINT exercises_difficulty_range
      CHECK (difficulty IS NULL OR difficulty BETWEEN 1 AND 3);
  END IF;
END $$;

COMMENT ON COLUMN public.exercises.difficulty IS
  'NULL = exercice de leçon ; 1 à 3 = atelier de frappe du cours (Débutant, Intermédiaire, Avancé).';

-- ── 2. Garde-fou de validation : ignorer les exercices d'atelier ─
CREATE OR REPLACE FUNCTION public.trigger_progress_completion_guard()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_id   uuid;
  v_order       integer;
  v_sequential  boolean;
  v_has_quiz    boolean;
  v_has_dactylo boolean;
BEGIN
  IF NEW.completed IS DISTINCT FROM true THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.completed = true THEN
    RETURN NEW;
  END IF;

  SELECT l.course_id, l.order_index, c.sequential
  INTO v_course_id, v_order, v_sequential
  FROM public.lessons l
  JOIN public.courses c ON c.id = l.course_id
  WHERE l.id = NEW.lesson_id;

  SELECT
    EXISTS (
      SELECT 1 FROM public.exercises e
      JOIN public.questions q ON q.exercise_id = e.id
      WHERE e.lesson_id = NEW.lesson_id AND e.difficulty IS NULL
        AND q.type IN ('qcm', 'vrai_faux')
    ),
    EXISTS (
      SELECT 1 FROM public.exercises e
      JOIN public.questions q ON q.exercise_id = e.id
      WHERE e.lesson_id = NEW.lesson_id AND e.difficulty IS NULL
        AND q.type = 'dactylographie'
    )
  INTO v_has_quiz, v_has_dactylo;

  IF v_has_quiz AND NOT EXISTS (
    SELECT 1 FROM public.exercise_results r
    JOIN public.exercises e ON e.id = r.exercise_id
    WHERE e.lesson_id = NEW.lesson_id
      AND e.difficulty IS NULL
      AND r.user_id = NEW.user_id
      AND r.result_type = 'qcm'
      AND r.score_pct >= 60
  ) THEN
    RAISE EXCEPTION 'QUIZ_REQUIS : réussissez le quiz de la leçon (60 %% minimum) avant de la valider';
  END IF;

  IF v_has_dactylo AND NOT EXISTS (
    SELECT 1 FROM public.exercise_results r
    JOIN public.exercises e ON e.id = r.exercise_id
    WHERE e.lesson_id = NEW.lesson_id
      AND e.difficulty IS NULL
      AND r.user_id = NEW.user_id
      AND r.result_type = 'dactylographie'
  ) THEN
    RAISE EXCEPTION 'DACTYLO_REQUISE : terminez l''exercice de frappe avant de valider la leçon';
  END IF;

  IF v_sequential AND EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.course_id = v_course_id
      AND l.order_index < v_order
      AND NOT EXISTS (
        SELECT 1 FROM public.progress p
        WHERE p.lesson_id = l.id AND p.user_id = NEW.user_id AND p.completed = true
      )
  ) THEN
    RAISE EXCEPTION 'ORDRE_REQUIS : terminez d''abord les leçons précédentes de ce cours';
  END IF;

  IF NEW.completed_at IS NULL THEN
    NEW.completed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

-- ── 3. Textes de l'atelier, cours par cours ──────────────────
DO $$
DECLARE
  r        RECORD;
  v_course UUID;
  v_lesson UUID;
  v_ex     UUID;
  v_added  INT := 0;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES

      -- ── Maîtriser son ordinateur ─────────────────────────────
      ('Maîtriser son ordinateur', 1,
       'souris clavier ecran bureau dossier fichier fenetre icone menu clic'),
      ('Maîtriser son ordinateur', 2,
       'Le bouton Demarrer ouvre la liste des programmes. Rangez vos fichiers dans des dossiers, puis fermez les fenetres inutiles.'),
      ('Maîtriser son ordinateur', 3,
       'Raccourcis utiles : Ctrl + C copie, Ctrl + V colle, Ctrl + Z annule et Alt + Tab change de fenetre. Creez le dossier Factures 2026 dans Documents, puis deplacez-y les 12 fichiers PDF du bureau (environ 35 Mo).'),

      -- ── Internet et navigation web ───────────────────────────
      ('Internet et navigation web', 1,
       'internet navigateur page lien adresse recherche onglet site moteur favori'),
      ('Internet et navigation web', 2,
       'Tapez vos mots cles dans la barre de recherche, puis appuyez sur Entree. Avant de cliquer, verifiez que l''adresse commence par https.'),
      ('Internet et navigation web', 3,
       'Ouvrez un nouvel onglet avec Ctrl + T, puis tapez https://www.service-public.fr dans la barre d''adresse. Pour chercher une expression exacte, mettez-la entre guillemets : "carte grise" 2026. Ajoutez la page aux favoris avec Ctrl + D.'),

      -- ── La messagerie électronique ───────────────────────────
      ('La messagerie électronique', 1,
       'email message objet envoyer recevoir brouillon contact piece jointe spam'),
      ('La messagerie électronique', 2,
       'Ecrivez un objet court et clair, puis commencez par Bonjour. Relisez votre message avant de cliquer sur Envoyer.'),
      ('La messagerie électronique', 3,
       'A : marie.dupont75@gmail.com ; Cc : service.client@exemple.fr. Objet : Rendez-vous du 15/03 a 14h30. Bonjour Marie, je vous joins le devis 2026-048 (2 pages, 340 Ko). Merci de me confirmer votre presence avant vendredi. Cordialement, Paul.'),

      -- ── Word – Traitement de texte ───────────────────────────
      ('Word – Traitement de texte', 1,
       'texte document police gras italique marge page titre liste tableau'),
      ('Word – Traitement de texte', 2,
       'Selectionnez le titre, puis mettez-le en gras. Choisissez une police lisible, alignez le texte et enregistrez souvent votre document.'),
      ('Word – Traitement de texte', 3,
       'Mise en page : marges de 2,5 cm, police Calibri 12 pt et interligne 1,15. Inserez un tableau de 4 colonnes sur 6 lignes, puis numerotez les pages en bas a droite. Enregistrez avec Ctrl + S, puis exportez en PDF : Fichier > Exporter.'),

      -- ── Excel – Tableaux et calculs ──────────────────────────
      ('Excel – Tableaux et calculs', 1,
       'cellule colonne ligne formule somme moyenne tableau graphique feuille'),
      ('Excel – Tableaux et calculs', 2,
       'Chaque cellule a une adresse, comme A1 ou B3. Une formule commence toujours par le signe egal, suivi de la fonction choisie.'),
      ('Excel – Tableaux et calculs', 3,
       'Dans la cellule B8, tapez =SOMME(B2:B7) pour obtenir le total des depenses. En C8, la formule =MOYENNE(C2:C7) donne 42,5. Pour un pourcentage, divisez par le total : =B2/B8, puis cliquez sur le bouton %.'),

      -- ── Outils du quotidien numérique ────────────────────────
      ('Outils du quotidien numérique', 1,
       'capture ecran cle usb fichier formulaire champ pdf copier coller'),
      ('Outils du quotidien numérique', 2,
       'Pour capturer une zone de l''ecran, utilisez Windows, Maj et S. Avant de retirer une cle USB, pensez toujours a l''ejecter.'),
      ('Outils du quotidien numérique', 3,
       'Formulaire : Nom = Martin ; Date de naissance = 04/09/1968 ; Telephone = 06 12 34 56 78. Passez d''un champ a l''autre avec Tab. Faites une capture (Win + Impr), puis copiez-la sur la cle E: avec Ctrl + C et Ctrl + V.'),

      -- ── Google Workspace – Outils gratuits ───────────────────
      ('Google Workspace – Outils gratuits', 1,
       'drive docs sheets partage dossier compte cloud fichier lien modifier'),
      ('Google Workspace – Outils gratuits', 2,
       'Google Drive enregistre vos fichiers dans le cloud. Cliquez sur Partager, puis choisissez si la personne peut lire ou modifier.'),
      ('Google Workspace – Outils gratuits', 3,
       'Votre compte gratuit offre 15 Go de stockage. Partagez le dossier Budget 2026 avec 3 collegues en lecture seule. Dans Sheets, la formule =SOMME(A2:A20) se met a jour en temps reel, meme si 2 personnes modifient le fichier.'),

      -- ── PowerPoint – Présentations ───────────────────────────
      ('PowerPoint – Présentations', 1,
       'diapositive theme titre image texte animation transition presentation'),
      ('PowerPoint – Présentations', 2,
       'Choisissez un theme dans l''onglet Creation, puis ajoutez une nouvelle diapositive. Gardez peu de texte et une taille lisible.'),
      ('PowerPoint – Présentations', 3,
       'Regle des 6 x 6 : 6 lignes au maximum et 6 mots par ligne. Utilisez une police de 24 pt minimum. Lancez le diaporama avec F5, avancez avec la fleche droite et quittez avec Echap. Enregistrez en .pptx (Ctrl + S).'),

      -- ── Sécurité et bonnes pratiques ─────────────────────────
      ('Sécurité et bonnes pratiques', 1,
       'mot passe securite arnaque phishing sauvegarde mise jour antivirus lien'),
      ('Sécurité et bonnes pratiques', 2,
       'Un bon mot de passe est long et unique pour chaque site. Ne cliquez jamais sur un lien suspect recu par email ou par SMS.'),
      ('Sécurité et bonnes pratiques', 3,
       'Exemple de phrase de passe : Chat!Bleu-Mange3Pommes#2026 (27 caracteres). Activez la double authentification. Regle 3-2-1 : 3 copies, 2 supports, 1 hors site. Attention : impots@fiscal-service.xyz n''est pas une adresse @impots.gouv.fr !')

    ) AS t(course_title, difficulty, typing_text)
  LOOP
    SELECT id INTO v_course FROM public.courses WHERE title = r.course_title LIMIT 1;
    IF v_course IS NULL THEN
      RAISE NOTICE 'Cours introuvable : %', r.course_title;
      CONTINUE;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.exercises e
      JOIN public.lessons l ON l.id = e.lesson_id
      WHERE l.course_id = v_course AND e.difficulty = r.difficulty
    ) THEN
      RAISE NOTICE 'Niveau % déjà présent : %', r.difficulty, r.course_title;
      CONTINUE;
    END IF;

    SELECT id INTO v_lesson FROM public.lessons
    WHERE course_id = v_course
    ORDER BY order_index, created_at
    LIMIT 1;
    IF v_lesson IS NULL THEN
      RAISE NOTICE 'Aucune leçon dans le cours : %', r.course_title;
      CONTINUE;
    END IF;

    INSERT INTO public.exercises (lesson_id, title, duration_seconds, difficulty)
    VALUES (
      v_lesson,
      'Atelier de frappe · ' || CASE r.difficulty
        WHEN 1 THEN 'Niveau 1 — Débutant'
        WHEN 2 THEN 'Niveau 2 — Intermédiaire'
        ELSE 'Niveau 3 — Avancé' END,
      CASE r.difficulty WHEN 1 THEN 60 WHEN 2 THEN 90 ELSE 150 END,
      r.difficulty
    )
    RETURNING id INTO v_ex;

    INSERT INTO public.questions (exercise_id, question, type, options, correct_answer, order_index)
    VALUES (
      v_ex,
      'Recopiez le texte en vous concentrant d''abord sur la précision.',
      'dactylographie',
      NULL,
      translate(r.typing_text,
        'éèêëàâùûüîïôçÉÈÊËÀÂÙÛÜÎÏÔÇ',
        'eeeeaauuuiiocEEEEAAUUUIIOC'),
      1
    );

    v_added := v_added + 1;
  END LOOP;

  RAISE NOTICE '% exercice(s) d''atelier ajouté(s).', v_added;
END $$;

-- ── Vérification : nombre de niveaux par cours (3 attendus) ──
SELECT c.title AS cours, COUNT(e.id) AS niveaux
FROM public.courses c
LEFT JOIN public.lessons l ON l.course_id = c.id
LEFT JOIN public.exercises e ON e.lesson_id = l.id AND e.difficulty IS NOT NULL
GROUP BY c.title
ORDER BY c.title;
