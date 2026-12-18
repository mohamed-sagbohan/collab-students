// Edge Function : dons par SasPay (https://docs.saspay.me).
//
// Trois usages, une seule fonction (un seul déploiement) :
//   POST { action: 'create', amount, name, email, message?, showName? }
//        → crée le don « en attente » et une session de paiement SasPay,
//          renvoie l'adresse de la page de paiement.
//   POST { action: 'status', id }
//        → statut d'un don, revérifié auprès de SasPay s'il est en attente.
//   POST signé par SasPay (en-tête X-Webhook-Signature)
//        → notification de paiement : on revérifie les dons en attente.
//
// La clé secrète SasPay ne quitte jamais le serveur. Le statut d'un don ne
// vient jamais du navigateur : il est toujours relu chez SasPay.
// Déployée SANS vérification JWT (verify_jwt = false) : les visiteurs non
// connectés peuvent donner, et SasPay n'envoie pas de JWT Supabase.
//
// Secrets : SASPAY_SECRET_KEY, SASPAY_WEBHOOK_SECRET, SASPAY_API_BASE
// (facultatif, bac à sable par défaut), APP_URL.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// ── CORS (bloc dupliqué dans chaque fonction) ────────────────────
// N'autorise que les origines listées dans APP_URL, plus localhost en
// développement. Cette copie locale est volontaire : le déploiement se
// fait via l'éditeur du dashboard, qui ne sait pas résoudre
// ../_shared/cors.ts. Garder ce bloc identique dans toutes les fonctions.
const DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
]

function corsHeaders(req: Request, allowHeaders: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  }

  const origin = (req.headers.get('origin') ?? '').replace(/\/+$/, '')
  const appOrigins = (Deno.env.get('APP_URL') ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  // Origine connue : on la renvoie telle quelle (jamais « * »).
  if (origin && (appOrigins.includes(origin) || DEV_ORIGINS.includes(origin))) {
    headers['Access-Control-Allow-Origin'] = origin
    return headers
  }

  // APP_URL pas encore configuré : rétro-compatibilité explicite.
  if (appOrigins.length === 0) {
    headers['Access-Control-Allow-Origin'] = '*'
    console.warn('APP_URL absent : CORS des Edge Functions ouvert à toutes les origines.')
  }

  return headers
}

const ALLOW_HEADERS = 'authorization, x-client-info, apikey, content-type'

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req, ALLOW_HEADERS), 'Content-Type': 'application/json' },
  })
}

// ── Réglages ─────────────────────────────────────────────────────
const SANDBOX_BASE = 'https://sandbox-api.saspay.me/api/v1'
const LIVE_BASE = 'https://api.saspay.me/api/v1'
const MIN_AMOUNT = 200  // montant libre à partir de 200 FCFA, sans plafond
const MAX_OPEN_PER_HOUR = 10          // paiements ouverts par connexion et par heure
const SESSION_TTL_MS = 2 * 60 * 60 * 1000  // une page de paiement expire au bout de 2 h
const RECONCILE_WINDOW_MS = 3 * 24 * 60 * 60 * 1000
const WEBHOOK_TOLERANCE_S = 300

const FINAL_STATUSES = ['SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

class SasPayError extends Error {}

const admin = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

/** Base de l'API et clé, avec un garde-fou : le mode dépend de l'adresse
    appelée, pas de la clé (une clé de test envoyée en production
    déplacerait de l'argent réel, d'après la documentation SasPay). */
function saspayConfig() {
  const key = Deno.env.get('SASPAY_SECRET_KEY') ?? ''
  const base = (Deno.env.get('SASPAY_API_BASE') ?? SANDBOX_BASE).replace(/\/+$/, '')
  if (!key) throw new SasPayError('SASPAY_SECRET_KEY absent')
  if (base !== SANDBOX_BASE && base !== LIVE_BASE) throw new SasPayError('SASPAY_API_BASE inconnu')
  const live = base === LIVE_BASE
  if (live && !key.startsWith('sk_live_')) throw new SasPayError('clé de test sur l’API de production')
  if (!live && !key.startsWith('sk_test_')) throw new SasPayError('clé de production sur le bac à sable')
  return { key, base }
}

async function saspay(path: string, init: { method?: string; body?: unknown } = {}) {
  const { key, base } = saspayConfig()
  const res = await fetch(`${base}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(15_000),
  })
  const payload = await res.json().catch(() => null)
  if (!res.ok || !payload?.success) {
    const detail = payload?.error?.code ?? payload?.error?.message ?? res.status
    throw new SasPayError(`SasPay ${path} : ${detail}`)
  }
  return payload.data
}

/** Adresse de retour : l'origine de la page si elle est connue, sinon la
    première adresse de APP_URL. */
function siteUrl(req: Request) {
  const origin = (req.headers.get('origin') ?? '').replace(/\/+$/, '')
  const appOrigins = (Deno.env.get('APP_URL') ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  if (origin && (appOrigins.includes(origin) || DEV_ORIGINS.includes(origin))) return origin
  return appOrigins[0] ?? null
}

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function clientIp(req: Request) {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    || req.headers.get('x-real-ip')
    || 'inconnue'
}

/** Relit chez SasPay la session d'un don en attente et enregistre son issue. */
// deno-lint-ignore no-explicit-any
async function refreshDonation(db: any, donation: any) {
  if (!donation.checkout_session_id || FINAL_STATUSES.includes(donation.status)) return donation

  const session = await saspay(`/checkout-sessions/${donation.checkout_session_id}/status/`)
  const next =
    session.status === 'PAID' ? 'SUCCESS'
    : session.status === 'EXPIRED' ? 'EXPIRED'
    : session.status === 'CANCELLED' ? 'CANCELLED'
    : 'PENDING'

  const patch: Record<string, unknown> = {
    transaction_id: session.transaction_id ?? donation.transaction_id,
    transaction_reference: session.transaction_reference ?? donation.transaction_reference,
    updated_at: new Date().toISOString(),
  }
  if (next !== 'PENDING') {
    patch.status = next
    if (next === 'SUCCESS') patch.paid_at = new Date().toISOString()
  }

  // Seul un don encore en attente change d'état : deux vérifications
  // simultanées ne peuvent pas l'écrire deux fois.
  const { data } = await db
    .from('donations')
    .update(patch)
    .eq('id', donation.id)
    .eq('status', 'PENDING')
    .select()
    .maybeSingle()
  return data ?? { ...donation, ...patch }
}

// ── Créer un don ─────────────────────────────────────────────────
// deno-lint-ignore no-explicit-any
async function createDonation(req: Request, body: any) {
  const amount = Number(body.amount)
  const name = String(body.name ?? '').trim().replace(/\s+/g, ' ')
  const email = String(body.email ?? '').trim().toLowerCase()
  const message = String(body.message ?? '').trim()
  const showName = body.showName === true

  if (!Number.isSafeInteger(amount) || amount < MIN_AMOUNT) {
    return json(req, { error: `Le don minimum est de ${MIN_AMOUNT} FCFA (montant sans centimes).` }, 400)
  }
  if (name.length < 2 || name.length > 80) return json(req, { error: 'Indiquez votre nom (2 à 80 caractères).' }, 400)
  if (email.length > 254 || !EMAIL_RE.test(email)) return json(req, { error: 'Indiquez une adresse e-mail valide.' }, 400)
  if (message.length > 500) return json(req, { error: 'Le message ne doit pas dépasser 500 caractères.' }, 400)

  const site = siteUrl(req)
  if (!site) return json(req, { error: 'Les dons ne sont pas encore configurés.' }, 503)

  const db = admin()

  // Donateur connecté : le don est rattaché à son compte. La clé anon seule
  // (visiteur) n'est pas un utilisateur : getUser échoue, le don reste anonyme.
  let userId: string | null = null
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (token) {
    const { data } = await db.auth.getUser(token)
    userId = data?.user?.id ?? null
  }

  // Limite anti-abus : quelques paiements ouverts par heure et par connexion.
  const ipHash = await sha256Hex(`${clientIp(req)}|${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`)
  const { count } = await db
    .from('donations')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gt('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
  if ((count ?? 0) >= MAX_OPEN_PER_HOUR) {
    return json(req, { error: 'Trop de tentatives de paiement. Réessayez dans une heure.' }, 429)
  }

  const { data: donation, error } = await db
    .from('donations')
    .insert({
      user_id: userId,
      donor_name: name,
      donor_email: email,
      show_name: showName,
      message: message || null,
      amount,
      currency: 'XOF',
      ip_hash: ipHash,
    })
    .select()
    .single()
  if (error) throw error

  try {
    const session = await saspay('/checkout-sessions/', {
      method: 'POST',
      body: {
        amount: `${amount}.00`,
        currency: 'XOF',
        description: 'Don pour LearnIT',
        // Bénin proposé par défaut ; le donateur peut choisir un autre pays.
        country: 'BJ',
        // Frais de l'opérateur ajoutés au montant, à la charge du donateur :
        // LearnIT reçoit le montant choisi en entier.
        fee_charge_mode: 'ADD_ON',
        customer_name: name,
        customer_email: email,
        return_url: `${site}/dons/merci?don=${donation.id}`,
        expires_at: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
        metadata: { donation_id: donation.id },
      },
    })
    if (!session?.checkout_url) throw new SasPayError('SasPay : pas d’adresse de paiement')

    await db
      .from('donations')
      .update({ checkout_session_id: session.id, checkout_url: session.checkout_url, updated_at: new Date().toISOString() })
      .eq('id', donation.id)

    return json(req, { id: donation.id, checkoutUrl: session.checkout_url })
  } catch (err) {
    await db.from('donations').update({ status: 'FAILED', updated_at: new Date().toISOString() }).eq('id', donation.id)
    throw err
  }
}

// ── Statut d'un don (page de remerciement) ───────────────────────
// deno-lint-ignore no-explicit-any
async function donationStatus(req: Request, body: any) {
  const id = String(body.id ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json(req, { error: 'Don introuvable.' }, 404)

  const db = admin()
  const { data: donation } = await db.from('donations').select('*').eq('id', id).maybeSingle()
  if (!donation) return json(req, { error: 'Don introuvable.' }, 404)

  const current = await refreshDonation(db, donation)
  // Le minimum : ni e-mail, ni message, ni nom complet.
  return json(req, {
    status: current.status,
    amount: current.amount,
    currency: current.currency,
    firstName: String(current.donor_name).split(' ')[0],
    checkoutUrl: current.status === 'PENDING' ? current.checkout_url : null,
  })
}

// ── Notification SasPay (webhook) ────────────────────────────────
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function hmacHex(secret: string, text: string) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function webhook(req: Request, rawBody: string) {
  const secret = Deno.env.get('SASPAY_WEBHOOK_SECRET')
  if (!secret) {
    // Rien n'est fait sans secret ; on répond quand même 200 pour que SasPay
    // accepte l'adresse pendant la configuration.
    console.warn('donations : SASPAY_WEBHOOK_SECRET absent, notification ignorée')
    return new Response('ok')
  }

  const signature = (req.headers.get('x-webhook-signature') ?? '').toLowerCase()
  const timestamp = req.headers.get('x-webhook-timestamp') ?? ''
  const age = Math.abs(Date.now() / 1000 - Number(timestamp))
  if (!/^\d+$/.test(timestamp) || !(age <= WEBHOOK_TOLERANCE_S)) {
    return new Response('horodatage refusé', { status: 401 })
  }
  // Signature sur le corps brut, tel que reçu : jamais sur un JSON réécrit.
  if (!safeEqual(signature, await hmacHex(secret, `${timestamp}.${rawBody}`))) {
    return new Response('signature refusée', { status: 401 })
  }

  const event = JSON.parse(rawBody || '{}')
  if (!String(event?.event ?? '').startsWith('transaction.')) return new Response('ok')  // webhook.test, etc.

  // La notification ne dit pas à quelle session elle se rapporte : on
  // revérifie chez SasPay les dons encore en attente (peu nombreux).
  const db = admin()
  const { data: pending } = await db
    .from('donations')
    .select('*')
    .eq('status', 'PENDING')
    .not('checkout_session_id', 'is', null)
    .gt('created_at', new Date(Date.now() - RECONCILE_WINDOW_MS).toISOString())
    .order('created_at', { ascending: false })
    .limit(50)

  for (const donation of pending ?? []) {
    await refreshDonation(db, donation)
  }

  // Montant reçu et réseau, si la transaction notifiée est rattachée à un don.
  const tx = event.data ?? {}
  if (tx.id) {
    await db
      .from('donations')
      .update({ net_amount: tx.net_amount ?? null, network: tx.network ?? null, updated_at: new Date().toISOString() })
      .eq('transaction_id', String(tx.id))
  }
  return new Response('ok')
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req, ALLOW_HEADERS)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  // Vérification de disponibilité (SasPay teste l'adresse avant d'enregistrer
  // le webhook) : on répond simplement présent.
  if (req.method === 'GET' || req.method === 'HEAD') return new Response('ok')
  if (req.method !== 'POST') return json(req, { error: 'Méthode non autorisée' }, 405)

  try {
    const rawBody = await req.text()
    if (req.headers.has('x-webhook-signature')) return await webhook(req, rawBody)

    let body
    try {
      body = JSON.parse(rawBody || '{}')
    } catch {
      return json(req, { error: 'Requête invalide' }, 400)
    }
    if (body.action === 'create') return await createDonation(req, body)
    if (body.action === 'status') return await donationStatus(req, body)
    // Requête de test sans signature (ou vide) : on confirme la présence de
    // l'adresse, sans rien faire. Seule une notification signée agit.
    if (!body.action) return new Response('ok')
    return json(req, { error: 'Action inconnue' }, 400)
  } catch (err) {
    // Le détail technique reste dans les journaux de la fonction ;
    // le visiteur reçoit un message simple.
    console.error('donations :', err instanceof Error ? err.message : err)
    const unavailable = err instanceof SasPayError
    return json(
      req,
      { error: unavailable ? 'Le service de paiement ne répond pas. Réessayez dans quelques minutes.' : 'Une erreur est survenue. Réessayez.' },
      unavailable ? 502 : 500,
    )
  }
})
