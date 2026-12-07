import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Configuration Supabase manquante : définissez VITE_SUPABASE_URL et ' +
      'VITE_SUPABASE_ANON_KEY (voir .env.example).',
  )
}

/**
 * Garde-fou : la clé injectée dans le bundle doit être une clé publique.
 * Une clé service_role (ou secrète) contournerait toute la RLS et ne doit
 * jamais atteindre le navigateur. Les nouvelles clés `sb_publishable_…`
 * ne sont pas des JWT : on les accepte telles quelles.
 */
function secretKeyError() {
  return new Error(
    'VITE_SUPABASE_ANON_KEY ne doit jamais contenir une clé secrète/service_role. ' +
      'Utilisez la clé anon/publishable du projet.',
  )
}

function assertPublicKey(key) {
  if (key.startsWith('sb_publishable_')) return
  // Nouveau format de clé secrète Supabase : jamais côté navigateur.
  if (key.startsWith('sb_secret_')) throw secretKeyError()

  const parts = key.split('.')
  if (parts.length !== 3) return // format inconnu : Supabase tranchera

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded))
    if (payload?.role && payload.role !== 'anon') {
      throw secretKeyError()
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('clé secrète')) throw err
    // JWT illisible : on laisse Supabase renvoyer l'erreur appropriée.
  }
}

assertPublicKey(supabaseAnonKey)

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
