// Edge Function : relance email des élèves inactives (paliers J+3/J+7/J+14).
// Deux usages, branchés par méthode HTTP :
//  - POST : déclenché par pg_cron (voir migration 041), aucun JWT
//    utilisateur — authentifié par l'en-tête x-cron-secret. Envoie les
//    emails dus (get_students_due_reengagement) via SMTP Gmail (pas de
//    domaine vérifié disponible — voir la pause entre envois ci-dessous,
//    nécessaire pour rester sous le radar anti-abus de Google).
//  - GET  : lien de désinscription en un clic depuis l'email (pas de
//    connexion requise) — jeton HMAC(userId) plutôt qu'un vrai jeton de
//    session, vérifié en O(1) sans aller chercher l'utilisateur d'abord.
// verify_jwt = false pour cette fonction (supabase/config.toml) : les deux
// chemins gèrent leur propre authentification, ni l'un ni l'autre n'a de
// JWT Supabase standard à présenter.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts'

// ── CORS (bloc dupliqué dans les 3 fonctions) ────────────────────
// N'autorise que les origines listées dans APP_URL, plus localhost en
// développement. Cette copie locale est volontaire : le déploiement se
// fait via l'éditeur du dashboard, qui ne sait pas résoudre
// ../_shared/cors.ts. Garder ce bloc identique dans les trois fichiers.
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

const ALLOW_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-cron-secret'

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req, ALLOW_HEADERS), 'Content-Type': 'application/json' },
  })
}

function html(req: Request, body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      ...corsHeaders(req, ALLOW_HEADERS),
      'Content-Type': 'text/html; charset=utf-8',
      // Le lien de désinscription peut être ouvert depuis n'importe quel
      // client mail : pas de fuite de l'URL via le Referer.
      'Referrer-Policy': 'no-referrer',
    },
  })
}

/** Échappe le texte injecté dans le corps HTML de l'email. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function adminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  const bytes = new Uint8Array(sig)
  let str = ''
  for (const b of bytes) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Comparaison à temps constant — évite qu'un attaquant affine un jeton
// faux en mesurant le temps de réponse (peu probable ici, mais gratuit).
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const MILESTONE_COPY: Record<number, { subject: string; heading: string; body: string }> = {
  3: {
    subject: 'On vous a manqué sur LearnIT !',
    heading: 'Ça fait quelques jours…',
    body: 'Vous avez commencé à progresser sur LearnIT — vos leçons vous attendent exactement là où vous les avez laissées. Reprendre ne prend que quelques minutes.',
  },
  7: {
    subject: 'Une semaine sans vous sur LearnIT',
    heading: 'Vos leçons vous attendent toujours',
    body: 'Ça fait une semaine que vous n’êtes pas passée sur LearnIT. Pas de pression — juste un rappel que votre progression est sauvegardée et prête quand vous voulez vous y remettre.',
  },
  14: {
    subject: 'Dernier rappel : votre place sur LearnIT',
    heading: 'On garde votre progression au chaud',
    body: 'Deux semaines sans nouvelles ! Si vous voulez reprendre l’informatique là où vous en étiez, tout est encore là. Sinon, pas de souci — vous pouvez vous désinscrire de ces rappels ci-dessous.',
  },
}

// Espacement entre deux envois SMTP consécutifs — un Gmail perso n'a pas
// l'infrastructure d'un expéditeur transactionnel : envoyer en rafale
// ressemble à un pattern de bot et peut déclencher un blocage temporaire
// du compte. Un lot d'élèves inactives reste de toute façon petit.
const SEND_DELAY_MS = 1_500

async function sendReengagementEmails(req: Request): Promise<Response> {
  const gmailUser = Deno.env.get('GMAIL_USER')
  const gmailPassword = Deno.env.get('GMAIL_APP_PASSWORD')
  const unsubscribeSecret = Deno.env.get('UNSUBSCRIBE_SECRET')
  const functionsUrl = Deno.env.get('SUPABASE_URL')
  const appUrl = Deno.env.get('APP_URL') // ex. https://collab-students.vercel.app
  if (!gmailUser || !gmailPassword || !unsubscribeSecret || !functionsUrl || !appUrl) {
    return json(req, { error: 'Relance email non configurée côté serveur (secrets manquants)' }, 500)
  }

  const supabase = adminClient()
  const { data: due, error } = await supabase.rpc('get_students_due_reengagement')
  if (error) return json(req, { error: error.message }, 500)

  let sent = 0
  let failed = 0

  // Rien à envoyer aujourd'hui : ce sera le cas la plupart des jours une
  // fois le cron actif (peu d'élèves passent un palier le même jour) —
  // pas la peine d'ouvrir une connexion SMTP pour ne rien envoyer.
  if (!due || due.length === 0) return json(req, { sent, failed })

  // Une seule connexion SMTP réutilisée pour tout le lot : ouvrir/fermer
  // une connexion TLS par email serait plus lent ET plus « en rafale ».
  const client = new SMTPClient({
    connection: {
      hostname: 'smtp.gmail.com',
      port: 465,
      tls: true,
      auth: { username: gmailUser, password: gmailPassword },
    },
  })

  try {
    for (const student of due) {
      try {
        const copy = MILESTONE_COPY[student.milestone_days as 3 | 7 | 14]
        const sig = await hmac(unsubscribeSecret, student.user_id)
        const unsubscribeUrl =
          `${functionsUrl}/functions/v1/reengagement-emails?uid=${student.user_id}&sig=${sig}`

        // HTML volontairement sobre (pas de bouton coloré/CTA façon
        // marketing) : signal moins "bulk mail" pour les filtres anti-spam
        // — gain marginal avec un expéditeur Gmail perso, mais gratuit.
        const emailHtml = `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #222;">
            <p>Bonjour ${escapeHtml(student.name ?? '')},</p>
            <p>${copy.body}</p>
            <p>${escapeHtml(appUrl)}</p>
            <p style="font-size: 12px; color: #888; margin-top: 32px;">
              Vous recevez cet email car vous êtes inscrite sur LearnIT.
              <a href="${escapeHtml(unsubscribeUrl)}">Se désinscrire de ces rappels</a>.
            </p>
          </div>
        `

        await client.send({
          from: `LearnIT <${gmailUser}>`,
          to: student.email,
          subject: copy.subject,
          content: `${copy.body}\n\nReprendre : ${appUrl}\nSe désinscrire : ${unsubscribeUrl}`,
          html: emailHtml,
        })

        const { error: logError } = await supabase.from('reengagement_log').insert({
          user_id: student.user_id,
          milestone_days: student.milestone_days,
          channel: 'email',
        })
        if (logError) throw logError

        sent++
      } catch (err) {
        failed++
        console.error('Échec relance', student.user_id, err instanceof Error ? err.message : err)
      }
      await sleep(SEND_DELAY_MS)
    }
  } finally {
    // Best-effort : un échec de fermeture ne doit jamais écraser un
    // {sent, failed} déjà correct (les emails sont partis, c'est ce qui
    // compte — voir l'incident vécu où close() plantait sur une
    // connexion jamais ouverte, faute d'envoi, masquant une 500 fausse).
    try {
      await client.close()
    } catch (err) {
      console.error('Fermeture SMTP :', err instanceof Error ? err.message : err)
    }
  }

  return json(req, { sent, failed })
}

async function unsubscribe(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const uid = url.searchParams.get('uid')
  const sig = url.searchParams.get('sig')
  const unsubscribeSecret = Deno.env.get('UNSUBSCRIBE_SECRET')

  if (!uid || !sig || !unsubscribeSecret) {
    return html(req, '<p>Lien de désinscription invalide.</p>', 400)
  }

  const expected = await hmac(unsubscribeSecret, uid)
  if (!timingSafeEqual(expected, sig)) {
    return html(req, '<p>Lien de désinscription invalide.</p>', 400)
  }

  const { error } = await adminClient()
    .from('profiles')
    .update({ reengagement_opt_out: true })
    .eq('id', uid)
  if (error) return html(req, '<p>Une erreur est survenue. Réessayez plus tard.</p>', 500)

  return html(req, '<p>Vous êtes désinscrite des emails de relance LearnIT. Vous pouvez fermer cette page.</p>')
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req, ALLOW_HEADERS)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    if (req.method === 'GET') return await unsubscribe(req)

    if (req.method === 'POST') {
      const cronSecret = Deno.env.get('CRON_SECRET')
      const provided = req.headers.get('x-cron-secret')
      if (!cronSecret || !provided || !timingSafeEqual(provided, cronSecret)) {
        return json(req, { error: 'Non autorisé' }, 401)
      }
      return await sendReengagementEmails(req)
    }

    return json(req, { error: 'Méthode non supportée' }, 405)
  } catch (err) {
    return json(req, { error: err instanceof Error ? err.message : 'Erreur inattendue' }, 500)
  }
})
