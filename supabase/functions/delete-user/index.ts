// Edge Function : suppression d'un compte utilisateur par un admin.
// Nécessite service_role (jamais exposée côté client) pour appeler
// auth.admin.deleteUser — la suppression cascade sur public.profiles.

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

Deno.serve(async (req) => {
  const cors = corsHeaders(req, ALLOW_HEADERS)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { userId } = await req.json()
    if (!userId) return json(req, { error: 'userId manquant' }, 400)

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json(req, { error: 'Non authentifié' }, 401)

    // Client scopé à l'appelant, uniquement pour vérifier son identité et son rôle.
    const callerClient = createClient(
      Deno.env.get('SUPABASE_URL'),
      Deno.env.get('SUPABASE_ANON_KEY'),
      { global: { headers: { Authorization: authHeader } } },
    )

    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser()
    if (callerError || !caller) return json(req, { error: 'Non authentifié' }, 401)

    const { data: role, error: roleError } = await callerClient.rpc('get_my_role')
    if (roleError || role !== 'admin') return json(req, { error: 'Accès réservé aux administrateurs' }, 403)

    if (caller.id === userId) {
      return json(req, { error: 'Vous ne pouvez pas supprimer votre propre compte' }, 400)
    }

    // Client service_role : seul habilité à supprimer un compte auth.users.
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL'),
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    )

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId)
    if (deleteError) return json(req, { error: deleteError.message }, 400)

    return json(req, { success: true })
  } catch (err) {
    return json(req, { error: err instanceof Error ? err.message : 'Erreur inattendue' }, 500)
  }
})
