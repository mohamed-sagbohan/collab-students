import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, CheckCircle } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCaptcha } from '../../components/Turnstile'
import { translateAuthError } from '../../lib/authErrors'
import { FormField } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [sent, setSent] = useState(false)
  const { captcha, captchaToken, captchaReady, resetCaptcha } = useCaptcha()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await sendPasswordReset(email, captchaToken)
      setSent(true)
    } catch (err) {
      resetCaptcha()
      setError(translateAuthError(err, 'Une erreur est survenue. Réessayez.'))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="text-center">
        <CheckCircle className="mx-auto mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="type-h3 mb-2 text-foreground">Email envoyé</h1>
        <p className="mb-2 text-sm leading-relaxed text-muted-foreground">
          Un lien de réinitialisation a été envoyé à{' '}
          <strong className="font-semibold text-foreground">{email}</strong>.
        </p>
        <p className="mb-8 text-sm text-muted-foreground">
          Vérifiez votre boîte de réception (et vos spams).
        </p>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour à la connexion
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="type-h1 text-foreground">Mot de passe oublié ?</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Saisissez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Adresse email">
          {(id, aria) => (
            <Input
              id={id}
              type="email"
              placeholder="vous@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              autoFocus
              {...aria}
            />
          )}
        </FormField>

        {error && (
          <div role="alert" className="rounded-md border border-destructive px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {captcha}

        <Button type="submit" loading={loading} disabled={!captchaReady} className="w-full">
          {loading ? 'Envoi en cours…' : 'Envoyer le lien de réinitialisation'}
        </Button>
      </form>

      <p className="mt-6 text-sm text-center text-muted-foreground">
        Vous vous souvenez ?{' '}
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  )
}
