import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { CheckCircle, XCircle, BookOpen, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { buttonVariants } from '../../components/ui/Button'

export default function AuthCallback() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading') // loading | success | error
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    // Supabase échange automatiquement le code/token de l'URL, mais cet échange
    // (flux PKCE) est asynchrone et peut prendre un instant après le premier rendu.
    // On combine l'écoute des changements d'auth avec un sondage régulier avant de
    // conclure que le lien est invalide, plutôt qu'une seule vérification immédiate.
    let settled = false

    const finish = (ok, message) => {
      if (settled) return
      settled = true
      if (ok) {
        setStatus('success')
        setTimeout(() => navigate('/', { replace: true }), 2000)
      } else {
        setErrorMsg(message)
        setStatus('error')
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish(true)
    })

    const check = () => {
      if (settled) return
      supabase.auth.getSession().then(({ data: { session }, error }) => {
        if (settled) return
        if (error) { finish(false, error.message); return }
        if (session) finish(true)
      }).catch(() => {
        // Sondage suivant / timeout de 5 s : ne pas conclure sur un seul échec réseau.
      })
    }
    check()
    const poll = setInterval(check, 800)
    const timeout = setTimeout(() => {
      clearInterval(poll)
      finish(false, 'Lien invalide ou expiré. Veuillez vous réinscrire.')
    }, 5000)

    return () => {
      settled = true
      subscription.unsubscribe()
      clearInterval(poll)
      clearTimeout(timeout)
    }
  }, [navigate])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">

        <Link to="/" className="mb-10 inline-flex min-h-11 items-center justify-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-muted">
            <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </span>
          <span className="font-semibold text-foreground">LearnIT</span>
        </Link>

        {status === 'loading' && (
          <>
            <Loader2 className="mx-auto mb-5 h-7 w-7 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden="true" />
            <h1 className="type-h3 mb-2 text-foreground">Confirmation en cours…</h1>
            <p className="text-sm text-muted-foreground">Merci de patienter quelques instants.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="mx-auto mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <h1 className="type-h3 mb-2 text-foreground">Compte confirmé</h1>
            <p className="mb-1 text-sm text-muted-foreground">Votre adresse email a bien été vérifiée.</p>
            <p className="text-xs text-muted-foreground">Redirection automatique…</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="mx-auto mb-5 h-8 w-8 text-destructive" aria-hidden="true" />
            <h1 className="type-h3 mb-2 text-foreground">Lien invalide</h1>
            <p className="mb-6 text-sm leading-relaxed text-muted-foreground">{errorMsg}</p>
            <Link to="/register" className={buttonVariants()}>
              Créer un compte
            </Link>
          </>
        )}

      </div>
    </div>
  )
}
