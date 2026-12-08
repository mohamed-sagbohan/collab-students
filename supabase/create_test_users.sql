-- ============================================================
-- LearnIT — Comptes de test E2E : création / rotation
-- Exécutez dans Supabase > SQL Editor (projet de staging uniquement).
--
-- ⚠️  Les mots de passe sont générés aléatoirement à chaque exécution :
--     ce script RÉINITIALISE aussi le mot de passe des comptes existants.
--     Les valeurs s'affichent dans l'onglet « Results » (table temporaire
--     e2e_test_credentials) et dans les NOTICE. Copiez-les vers .env.e2e
--     (fichier ignoré par Git), puis ne les partagez jamais.
--
--   Apprenante : etudiant@learnit.fr
--   Formateur  : formateur@learnit.fr
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Rend les identifiants lisibles dans l'onglet Results : les NOTICE sont
-- régulièrement masqués par l'éditeur SQL de Supabase.
CREATE TEMP TABLE IF NOT EXISTS e2e_test_credentials (
  email    TEXT PRIMARY KEY,
  password TEXT NOT NULL
);
TRUNCATE e2e_test_credentials;

DO $$
DECLARE
  v_student      UUID;
  v_instructor   UUID;
  v_student_pw   TEXT := encode(gen_random_bytes(24), 'hex');
  v_instructor_pw TEXT := encode(gen_random_bytes(24), 'hex');
BEGIN

  -- ── APPRENANTE ──────────────────────────────────────────────
  SELECT id INTO v_student FROM auth.users WHERE email = 'etudiant@learnit.fr';

  IF v_student IS NULL THEN
    v_student := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, aud, role,
      email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      v_student,
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      'etudiant@learnit.fr',
      crypt(v_student_pw, gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"name":"Marie Dupont"}',
      NOW(), NOW(),
      '', '', '', ''
    );
    RAISE NOTICE '✅ Apprenante créée.';
  ELSE
    UPDATE auth.users
    SET encrypted_password = crypt(v_student_pw, gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        updated_at = NOW()
    WHERE id = v_student;
    RAISE NOTICE '♻️  Apprenante existante : mot de passe réinitialisé.';
  END IF;

  INSERT INTO public.profiles (id, name, role)
  VALUES (v_student, 'Marie Dupont', 'apprenante')
  ON CONFLICT (id) DO UPDATE SET role = 'apprenante', name = 'Marie Dupont';

  -- ── FORMATEUR ───────────────────────────────────────────────
  SELECT id INTO v_instructor FROM auth.users WHERE email = 'formateur@learnit.fr';

  IF v_instructor IS NULL THEN
    v_instructor := gen_random_uuid();
    INSERT INTO auth.users (
      id, instance_id, aud, role,
      email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      v_instructor,
      '00000000-0000-0000-0000-000000000000',
      'authenticated', 'authenticated',
      'formateur@learnit.fr',
      crypt(v_instructor_pw, gen_salt('bf')),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"name":"Jean Martin"}',
      NOW(), NOW(),
      '', '', '', ''
    );
    RAISE NOTICE '✅ Formateur créé.';
  ELSE
    UPDATE auth.users
    SET encrypted_password = crypt(v_instructor_pw, gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        updated_at = NOW()
    WHERE id = v_instructor;
    RAISE NOTICE '♻️  Formateur existant : mot de passe réinitialisé.';
  END IF;

  INSERT INTO public.profiles (id, name, role)
  VALUES (v_instructor, 'Jean Martin', 'formateur')
  ON CONFLICT (id) DO UPDATE SET role = 'formateur', name = 'Jean Martin';

  -- ── Identifiants à copier dans .env.e2e ─────────────────────
  RAISE NOTICE '──────────────────────────────────────────────';
  RAISE NOTICE 'E2E_STUDENT_EMAIL=etudiant@learnit.fr';
  RAISE NOTICE 'E2E_STUDENT_PASSWORD=%', v_student_pw;
  RAISE NOTICE 'E2E_STAFF_EMAIL=formateur@learnit.fr';
  RAISE NOTICE 'E2E_STAFF_PASSWORD=%', v_instructor_pw;
  RAISE NOTICE '──────────────────────────────────────────────';

  INSERT INTO e2e_test_credentials (email, password)
  VALUES ('etudiant@learnit.fr', v_student_pw),
         ('formateur@learnit.fr', v_instructor_pw)
  ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password;

END $$;

-- Résultat visible dans l'onglet « Results » : recopier ces deux mots de
-- passe dans .env.e2e, puis fermer la session (la table TEMP disparaît).
SELECT email, password
FROM e2e_test_credentials
ORDER BY email;

