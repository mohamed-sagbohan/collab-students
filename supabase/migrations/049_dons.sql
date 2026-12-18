-- =====================================================
-- 049 — Dons (paiement par SasPay)
-- =====================================================
-- N'importe qui, connecté ou non, peut faire un don pour aider à
-- entretenir le site. Le paiement se fait sur la page sécurisée de
-- SasPay : LearnIT ne voit jamais de numéro de carte ni de code
-- Mobile Money.
--
-- Seule l'Edge Function « donations » écrit dans cette table (clé
-- service_role) : le navigateur ne peut ni créer un don ni le marquer
-- payé. Le statut vient toujours de SasPay (consultation de la session
-- de paiement), jamais du navigateur.
--
-- À exécuter une fois dans l'éditeur SQL de Supabase. Ré-exécutable.
-- =====================================================

CREATE TABLE IF NOT EXISTS public.donations (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  donor_name            text NOT NULL CHECK (char_length(donor_name) BETWEEN 1 AND 80),
  donor_email           text NOT NULL CHECK (char_length(donor_email) BETWEEN 3 AND 254),
  -- Le donateur choisit d'apparaître (prénom seul) sur la page des dons.
  show_name             boolean NOT NULL DEFAULT false,
  -- Masqué par un admin (nom inapproprié) : retiré de la liste publique.
  hidden                boolean NOT NULL DEFAULT false,
  -- Message privé : lu par l'équipe uniquement, jamais publié.
  message               text CHECK (message IS NULL OR char_length(message) <= 500),
  -- Montant libre à partir de 200 FCFA, sans plafond côté LearnIT.
  amount                bigint NOT NULL CHECK (amount >= 200),
  currency              text NOT NULL DEFAULT 'XOF',
  status                text NOT NULL DEFAULT 'PENDING'
                          CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED')),
  checkout_session_id   text UNIQUE,
  checkout_url          text,
  transaction_id        text,
  transaction_reference text,
  net_amount            numeric,
  network               text,
  -- Empreinte de l'adresse IP (jamais l'adresse elle-même) : limite le
  -- nombre de paiements ouverts par heure depuis une même connexion.
  ip_hash               text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  paid_at               timestamptz
);

CREATE INDEX IF NOT EXISTS donations_status_created_idx ON public.donations(status, created_at DESC);
CREATE INDEX IF NOT EXISTS donations_ip_created_idx ON public.donations(ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS donations_user_idx ON public.donations(user_id);

ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dons : lecture par l'admin ou le donateur" ON public.donations;
CREATE POLICY "Dons : lecture par l'admin ou le donateur"
  ON public.donations FOR SELECT
  USING (public.get_my_role() = 'admin' OR user_id = auth.uid());

-- L'admin ne peut modifier QUE la colonne « hidden » (droit de colonne
-- ci-dessous) : ni le montant ni le statut.
DROP POLICY IF EXISTS "Dons : masquage par l'admin" ON public.donations;
CREATE POLICY "Dons : masquage par l'admin"
  ON public.donations FOR UPDATE
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

REVOKE ALL ON public.donations FROM anon, authenticated;
GRANT SELECT ON public.donations TO authenticated;
GRANT UPDATE (hidden) ON public.donations TO authenticated;

-- Page publique « Faire un don » : nombre de donateurs et prénoms de ceux
-- qui ont accepté d'apparaître. Ni montant, ni e-mail, ni message.
CREATE OR REPLACE FUNCTION public.get_public_donors()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'count', (SELECT count(*) FROM public.donations WHERE status = 'SUCCESS'),
    'donors', COALESCE((
      SELECT json_agg(d ORDER BY d.paid_at DESC)
      FROM (
        SELECT split_part(btrim(donor_name), ' ', 1) AS name, paid_at
        FROM public.donations
        WHERE status = 'SUCCESS' AND show_name AND NOT hidden
        ORDER BY paid_at DESC
        LIMIT 30
      ) d
    ), '[]'::json)
  );
$$;

REVOKE ALL ON FUNCTION public.get_public_donors() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_donors() TO anon, authenticated;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 049 terminée : table des dons et liste publique des donateurs.';
END $$;
