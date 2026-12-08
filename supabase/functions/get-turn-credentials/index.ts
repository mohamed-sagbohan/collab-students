// Edge Function : identifiants TURN Cloudflare à durée de vie limitée.
// Le secret de l'App Cloudflare Realtime (CLOUDFLARE_TURN_APP_SECRET)
// n'existe QUE côté serveur (secret Supabase) — jamais dans le bundle
// front. Tout utilisateur authentifié (apprenante ou staff) peut en
// demander, un appel se faisant toujours entre les deux.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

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

const ALLOW_HEADERS = 'authorization, x-client-info, apikey, content-type'

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req, ALLOW_HEADERS), 'Content-Type': 'application/json' },
  })
}

// 4h : largement au-delà de la durée d'un appel réel, tout en restant
// un identifiant à courte durée de vie (pas un secret permanent exposé).
const TTL_SECONDS = 4 * 60 * 60

Deno.serve(async (req) => {
  const cors = corsHeaders(req, ALLOW_HEADERS)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json(req, { error: 'Non authentifié' }, 401)

    // Vérifie uniquement qu'il s'agit d'une session valide — pas de
    // restriction de rôle, apprenante et staff appellent l'un l'autre.
    const callerClient = createClient(
      Deno.env.get('SUPABASE_URL'),
      Deno.env.get('SUPABASE_ANON_KEY'),
      { global: { headers: { Authorization: authHeader } } },
    )
    const { data: { user }, error: authError } = await callerClient.auth.getUser()
    if (authError || !user) return json(req, { error: 'Non authentifié' }, 401)

    const appId = Deno.env.get('CLOUDFLARE_TURN_APP_ID')
    const appSecret = Deno.env.get('CLOUDFLARE_TURN_APP_SECRET')
    if (!appId || !appSecret) return json(req, { error: 'TURN non configuré côté serveur' }, 500)

    const cfRes = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${appId}/credentials/generate`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${appSecret}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: TTL_SECONDS }),
      },
    )
    if (!cfRes.ok) {
      return json(req, { error: `Cloudflare TURN : ${cfRes.status}` }, 502)
    }
    const { iceServers } = await cfRes.json()
    return json(req, { iceServers })
  } catch (err) {
    return json(req, { error: err instanceof Error ? err.message : 'Erreur inattendue' }, 500)
  }
})
