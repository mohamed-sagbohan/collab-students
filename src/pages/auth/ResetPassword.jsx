import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router'
import { CheckCircle, KeyRound, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { translateAuthError } from '../../lib/authErrors'
import { FormField } from '../../components/ui/FormField'
import { Button, buttonVariants } from '../../components/ui/Button'
import { PasswordInput } from '../../components/ui/PasswordInput'

export default function ResetPassword() {
  const navigate = useNavigate()
  const { updatePassword } = useAuth()

  const [ready, setReady] = useState(false)       // session de récupération établie
  const [invalid, setInvalid] = useState(false)   // lien invalide/expiré
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    // Supabase émet PASSWORD_RECOVERY quand l'utilisateur arrive depuis le lien email
    // (flux implicite). Avec le flux PKCE, l'échange du code de l'URL contre une
    // session est asynchrone : elle peut apparaître un peu après le premier rendu,
    // sans forcément déclencher cet événement précis. On combine donc l'écoute de
    // l'événement avec un sondage régulier avant de conclure que le lien est invalide.
    let settled = false

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (settled) return
      if (event === 'PASSWORD_RECOVERY' || session) {
        settled = true
        setReady(true)
      }
    })

    const check = () => {
      if (settled) return
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (settled || !session) return
        settled = true
        setReady(true)
      }).catch(() => {
        // Sondage suivant / timeout : ne pas conclure sur un seul échec réseau.
      })
    }
    check()
    const poll = setInterval(check, 800)
    const timeout = setTimeout(() => {
      clearInterval(poll)
      if (!settled) {
        settled = true
        setInvalid(true)
      }
    }, 5000)

    return () => {
      settled = true
      subscription.unsubscribe()
      clearInterval(poll)
      clearTimeout(timeout)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await updatePassword(password)
      setSuccess(true)
      setTimeout(() => navigate('/', { replace: true }), 2500)
    } catch (err) {
      setError(translateAuthError(err, 'Impossible de modifier le mot de passe. Réessayez.'))
    } finally {
      setLoading(false)
    }
  }

  /* ── Succès ── */
  if (success) {
    return (
      <div className="text-center">
        <CheckCircle className="mx-auto mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="type-h3 mb-2 text-foreground">Mot de passe mis à jour</h1>
        <p className="text-sm text-muted-foreground">Redirection automatique vers votre espace…</p>
      </div>
    )
  }

  /* ── Lien invalide ── */
  if (invalid) {
    return (
      <div className="text-center">
        <KeyRound className="mx-auto mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="type-h3 mb-2 text-foreground">Lien expiré</h1>
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          Ce lien de réinitialisation est invalide ou a expiré. Veuillez en demander un nouveau.
        </p>
        <Link to="/forgot-password" className={buttonVariants()}>
          Demander un nouveau lien
        </Link>
      </div>
    )
  }

  /* ── Chargement (attente de la session) ── */
  if (!ready) {
    return (
      <div className="text-center">
        <Loader2 className="mx-auto mb-5 h-6 w-6 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden="true" />
        <h1 className="sr-only">Vérification du lien</h1>
        <p className="text-sm text-muted-foreground">Vérification du lien…</p>
      </div>
    )
  }

  /* ── Formulaire nouveau mot de passe ── */
  return (
    <>
      <div className="mb-8">
        <KeyRound className="mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="type-h1 text-foreground">Nouveau mot de passe</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Choisissez un mot de passe sécurisé d'au moins 6 caractères.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Nouveau mot de passe">
          {(id, aria) => (
            <PasswordInput
              id={id}
              show={showPwd}
              onToggleShow={() => setShowPwd((v) => !v)}
              placeholder="6 caractères minimum"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
              autoFocus
              {...aria}
            />
          )}
        </FormField>

        <FormField label="Confirmer le mot de passe">
          {(id, aria) => (
            <PasswordInput
              id={id}
              show={showPwd}
              onToggleShow={() => setShowPwd((v) => !v)}
              placeholder="Répétez le mot de passe"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              {...aria}
            />
          )}
        </FormField>

        {/* Indicateur de force */}
        {password.length > 0 && (
          <div className="space-y-1">
            <div className="flex gap-1">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-sm ${
                    password.length >= i * 4 ? 'bg-foreground' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {password.length < 6 ? 'Trop court' : password.length < 8 ? 'Acceptable' : 'Bon mot de passe'}
            </p>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-md border border-destructive px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <Button type="submit" loading={loading} className="w-full mt-2">
          {loading ? 'Mise à jour…' : 'Mettre à jour le mot de passe'}
        </Button>
      </form>
    </>
  )
}
