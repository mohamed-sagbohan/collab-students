-- ============================================================
-- Migration 045 — Une pratique de frappe dans chaque leçon
--
-- 1. Ajoute un exercice de dactylographie aux 14 leçons qui n'en
--    avaient pas (certaines avaient été ratées par la migration 003,
--    dont les mots-clés ne correspondaient pas aux titres réels).
--    Ciblage par titre EXACT du cours + de la leçon : aucun faux
--    positif possible. Idempotent : une leçon qui a déjà une question
--    de type 'dactylographie' est ignorée.
-- 2. Harmonise le titre des anciens exercices génériques
--    (« Exercice de dactylographie… ») en « Pratique de frappe ».
--    Les exercices du cours de dactylographie (« Niveau N — … »)
--    gardent leur titre.
--
-- Les textes sont sans accents, comme toutes les pratiques de frappe
-- depuis la migration 007 (tous les claviers peuvent les taper) ;
-- translate() le garantit même en cas de copier-coller.
--
-- Effet sur la validation (trigger de la migration 029) : une leçon
-- qui reçoit un exercice de frappe exige désormais qu'il soit terminé
-- pour être validée. Les leçons DÉJÀ validées le restent.
--
-- À exécuter dans Supabase > SQL Editor (rôle postgres).
-- ============================================================

DO $$
DECLARE
  r       RECORD;
  v_lesson UUID;
  v_ex     UUID;
  v_added  INT := 0;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES

      -- ── Maîtriser son ordinateur ─────────────────────────────
      (
        'Maîtriser son ordinateur',
        'Le bureau, les fenêtres et la barre des tâches',
        'Le bureau est votre espace de travail. La barre des taches affiche les programmes ouverts. Chaque fenetre a trois boutons : reduire, agrandir et fermer.',
        80
      ),

      -- ── Internet et navigation web ───────────────────────────
      (
        'Internet et navigation web',
        'Reconnaître un site fiable',
        'Un site fiable affiche un cadenas et une adresse en https. Verifiez le nom de domaine avant de saisir vos informations. Un vrai site ne demande jamais votre mot de passe sans raison.',
        90
      ),
      (
        'Internet et navigation web',
        'Télécharger un fichier en sécurité',
        'Telechargez vos logiciels uniquement sur le site officiel de l''editeur. Le raccourci Ctrl J affiche vos telechargements. Mefiez-vous des fichiers exe venus de sites inconnus.',
        90
      ),

      -- ── La messagerie électronique ───────────────────────────
      (
        'La messagerie électronique',
        'Créer et comprendre une adresse Gmail',
        'Une adresse email se compose d''un identifiant, du signe arobase et du fournisseur. Par exemple : marie.dupont@gmail.com. Ajoutez un numero de telephone pour recuperer votre compte.',
        90
      ),
      (
        'La messagerie électronique',
        'Envoyer et recevoir des emails',
        'Cliquez sur Rediger pour ecrire un nouveau message. Remplissez le champ A, puis un objet court et clair. Le champ Cc informe une personne en copie, le champ Cci reste invisible.',
        90
      ),
      (
        'La messagerie électronique',
        'Organiser sa boîte de réception',
        'Archivez les emails deja lus et supprimez les publicites. Une etoile signale un message important. Prenez cinq minutes par jour pour garder une boite de reception propre.',
        85
      ),

      -- ── Outils du quotidien numérique ────────────────────────
      (
        'Outils du quotidien numérique',
        'Faire une capture d''écran',
        'Le raccourci Windows Maj S permet de capturer une zone precise de l''ecran. La capture est copiee dans le presse-papiers. Collez-la ensuite avec Ctrl V dans un email ou un document.',
        90
      ),
      (
        'Outils du quotidien numérique',
        'Utiliser une clé USB',
        'Branchez la cle USB puis ouvrez l''Explorateur avec Windows E. Copiez vos fichiers avec Ctrl C et collez-les avec Ctrl V. Ejectez toujours la cle avant de la retirer.',
        85
      ),
      (
        'Outils du quotidien numérique',
        'Remplir des formulaires en ligne',
        'Appuyez sur la touche Tab pour passer au champ suivant. Les champs marques d''une etoile sont obligatoires. Relisez votre adresse email et votre numero de telephone avant de valider.',
        90
      ),

      -- ── PowerPoint – Présentations ───────────────────────────
      (
        'PowerPoint – Présentations',
        'Créer sa première présentation',
        'Une presentation se compose de diapositives. Choisissez un theme dans l''onglet Creation pour harmoniser les couleurs. Enregistrez votre travail avec Ctrl S au format pptx.',
        85
      ),
      (
        'PowerPoint – Présentations',
        'Ajouter du texte et des images',
        'Ecrivez peu de texte sur chaque diapositive : cinq ou six lignes au maximum. Utilisez une taille de 24 points ou plus. Inserez une image depuis l''onglet Insertion puis Images.',
        90
      ),

      -- ── Sécurité et bonnes pratiques ─────────────────────────
      (
        'Sécurité et bonnes pratiques',
        'Reconnaître les arnaques en ligne',
        'Le phishing imite un message de votre banque pour voler vos informations. Mefiez-vous de l''urgence et des fautes d''orthographe. Ne donnez jamais votre mot de passe par email.',
        90
      ),
      (
        'Sécurité et bonnes pratiques',
        'Protéger ses données et faire des sauvegardes',
        'Appliquez la regle 3-2-1 : trois copies de vos donnees, sur deux supports differents, dont une hors de chez vous. Sauvegardez vos documents importants chaque semaine.',
        90
      ),
      (
        'Sécurité et bonnes pratiques',
        'Mettre à jour ses logiciels',
        'Les mises a jour corrigent des failles de securite. Ouvrez Parametres puis Windows Update et installez tout ce qui est propose. Votre vigilance reste la meilleure protection.',
        85
      )

    ) AS t(course_title, lesson_title, typing_text, duration_sec)
  LOOP
    SELECT l.id INTO v_lesson
    FROM public.lessons l
    JOIN public.courses c ON c.id = l.course_id
    WHERE c.title = r.course_title
      AND l.title = r.lesson_title
    LIMIT 1;

    IF v_lesson IS NULL THEN
      RAISE NOTICE 'Leçon introuvable : % / %', r.course_title, r.lesson_title;
      CONTINUE;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.exercises e
      JOIN public.questions q ON q.exercise_id = e.id
      WHERE e.lesson_id = v_lesson
        AND q.type = 'dactylographie'
    ) THEN
      RAISE NOTICE 'Déjà une pratique de frappe : %', r.lesson_title;
      CONTINUE;
    END IF;

    INSERT INTO public.exercises (lesson_id, title, duration_seconds)
    VALUES (v_lesson, 'Pratique de frappe', r.duration_sec)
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
    RAISE NOTICE 'Pratique de frappe ajoutée : %', r.lesson_title;
  END LOOP;

  RAISE NOTICE '% pratique(s) de frappe ajoutée(s).', v_added;
END $$;

-- ── Titres homogènes pour les anciens exercices génériques ──────
UPDATE public.exercises e
SET title = 'Pratique de frappe'
WHERE e.title ILIKE 'Exercice de dactylographie%'
  AND EXISTS (
    SELECT 1 FROM public.questions q
    WHERE q.exercise_id = e.id AND q.type = 'dactylographie'
  );

-- ── Vérification : leçons publiées encore sans pratique de frappe ─
-- (doit renvoyer 0 ligne)
SELECT c.title AS cours, l.title AS lecon
FROM public.lessons l
JOIN public.courses c ON c.id = l.course_id
WHERE c.published
  AND NOT EXISTS (
    SELECT 1
    FROM public.exercises e
    JOIN public.questions q ON q.exercise_id = e.id
    WHERE e.lesson_id = l.id AND q.type = 'dactylographie'
  )
ORDER BY c.title, l.order_index;
