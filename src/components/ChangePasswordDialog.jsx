import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Dialog } from './ui/Dialog'
import { FormField } from './ui/FormField'
import { PasswordInput } from './ui/PasswordInput'
import { Button } from './ui/Button'
import { useToast } from './ui/Toast'
import { useCaptcha } from './Turnstile'
import { translateAuthError } from '../lib/authErrors'

/**
 * Modification du mot de passe depuis le menu profil (connecté).
 * Le mot de passe ACTUEL est exigé et vérifié (signInWithPassword) avant
 * la mise à jour : quelqu'un devant une session ouverte ne peut pas
 * changer le mot de passe sans le connaître.
 */
export default function ChangePasswordDialog({ open, onClose }) {
  // Monté seulement à l'ouverture : champs vides et jeton anti-robot neuf.
  return open ? <PasswordForm onClose={onClose} /> : null
}

function PasswordForm({ onClose }) {
  const { user, updatePassword } = useAuth()
  const toast = useToast()

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Supabase exige le jeton à chaque vérification de mot de passe, même connecté.
  const { captcha, captchaToken, captchaReady, resetCaptcha } = useCaptcha()

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    if (next.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (next !== confirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    if (next === current) {
      setError("Le nouveau mot de passe doit être différent de l'actuel.")
      return
    }

    setLoading(true)
    setError(null)
    try {
      // Vérification du mot de passe actuel avant toute modification.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: current,
        options: { captchaToken },
      })
      if (signInError) {
        resetCaptcha() // jeton à usage unique
        setError(
          /invalid login credentials/i.test(signInError.message)
            ? 'Mot de passe actuel incorrect.'
            : translateAuthError(signInError, 'Vérification impossible pour le moment. Réessayez.')
        )
        return
      }
      await updatePassword(next)
      toast.success('Mot de passe modifié.')
      onClose?.()
    } catch (err) {
      resetCaptcha()
      setError(translateAuthError(err, 'Impossible de modifier le mot de passe. Réessayez.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open
      onClose={loading ? undefined : onClose}
      title="Modifier mon mot de passe"
      description="Confirmez votre mot de passe actuel, puis choisissez-en un nouveau (6 caractères minimum)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Mot de passe actuel">
          {(id, aria) => (
            <PasswordInput
              id={id}
              placeholder="Votre mot de passe actuel"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              required
              autoFocus
              {...aria}
            />
          )}
        </FormField>

        <FormField label="Nouveau mot de passe">
          {(id, aria) => (
            <PasswordInput
              id={id}
              show={showPwd}
              onToggleShow={() => setShowPwd((v) => !v)}
              placeholder="6 caractères minimum"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
              {...aria}
            />
          )}
        </FormField>

        <FormField label="Confirmer le nouveau mot de passe">
          {(id, aria) => (
            <PasswordInput
              id={id}
              show={showPwd}
              onToggleShow={() => setShowPwd((v) => !v)}
              placeholder="Répétez le nouveau mot de passe"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              {...aria}
            />
          )}
        </FormField>

        {/* Indicateur de force (même barème que la réinitialisation) */}
        {next.length > 0 && (
          <div className="space-y-1">
            <div className="flex gap-1">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-sm ${
                    next.length >= i * 4 ? 'bg-foreground' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {next.length < 6 ? 'Trop court' : next.length < 8 ? 'Acceptable' : 'Bon mot de passe'}
            </p>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-md border border-destructive px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {captcha}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" loading={loading} disabled={!captchaReady}>
            {loading ? 'Modification…' : 'Modifier le mot de passe'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
