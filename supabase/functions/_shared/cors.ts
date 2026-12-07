// CORS des Edge Functions : n'autorise que l'origine réelle de l'app.
//
// APP_URL peut contenir plusieurs URLs séparées par des virgules
// (ex. production + URL de preview Vercel). En local, Vite sert sur
// 5173 (dev) et 4173 (preview).
//
// Tant que APP_URL n'est pas configuré côté Supabase, on conserve
// l'ancien comportement (wildcard) pour ne pas casser un déploiement
// existant, mais un avertissement est journalisé : configurez APP_URL.

const DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
]

function configuredOrigins(): string[] {
  return (Deno.env.get('APP_URL') ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

/**
 * En-têtes CORS pour une requête donnée.
 * Une origine inconnue ne reçoit AUCUN en-tête Access-Control-Allow-Origin :
 * le navigateur bloque alors la lecture de la réponse.
 */
export function corsHeaders(req: Request, allowHeaders: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  }

  const origin = (req.headers.get('origin') ?? '').replace(/\/+$/, '')
  const appOrigins = configuredOrigins()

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
