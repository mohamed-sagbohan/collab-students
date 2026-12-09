import { useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle, ArrowLeft } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCaptcha } from '../../components/Turnstile'
import { translateAuthError } from '../../lib/authErrors'
import { FormField } from '../../components/ui/FormField'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'

export default function Register() {
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const { captcha, captchaToken, captchaReady, resetCaptcha } = useCaptcha()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await register({ ...form, captchaToken })
      setSuccess(true)
    } catch (err) {
      resetCaptcha()
      setError(translateAuthError(err, "Erreur lors de l'inscription."))
    } finally {
      setLoading(false)
    }
  }

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  if (success) {
    return (
      <div className="text-center">
        <CheckCircle className="mx-auto mb-5 h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h1 className="type-h3 mb-2 text-foreground">Vérifiez votre email</h1>
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          Un lien de confirmation a été envoyé à <strong className="font-semibold text-foreground">{form.email}</strong>.
          Cliquez dessus pour activer votre compte.
        </p>
        <Link to="/login" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour à la connexion
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="type-h1 text-foreground">Créer un compte</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Gratuit · Sans carte bancaire · En 30 secondes
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Votre prénom">
          {(id, aria) => (
            <Input
              id={id}
              type="text"
              placeholder="Marie"
              value={form.name}
              onChange={update('name')}
              autoComplete="given-name"
              required
              {...aria}
            />
          )}
        </FormField>

        <FormField label="Adresse email">
          {(id, aria) => (
            <Input
              id={id}
              type="email"
              placeholder="marie@exemple.com"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
              required
              {...aria}
            />
          )}
        </FormField>

        <FormField label="Mot de passe" hint="6 caractères minimum">
          {(id, aria) => (
            <PasswordInput
              id={id}
              placeholder="6 caractères minimum"
              value={form.password}
              onChange={update('password')}
              autoComplete="new-password"
              minLength={6}
              required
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

        <Button type="submit" loading={loading} disabled={!captchaReady} className="w-full mt-2">
          {loading ? 'Création du compte...' : 'Créer mon compte gratuitement'}
        </Button>
      </form>

      <p className="mt-6 text-sm text-center text-muted-foreground">
        Déjà inscrit ?{' '}
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  )
}
