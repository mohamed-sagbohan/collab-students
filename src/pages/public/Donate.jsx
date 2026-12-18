import { useEffect, useState } from 'react'
import { Heart, Lock, Smartphone } from 'lucide-react'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { Input, inputClasses } from '../../components/ui/Input'
import { useAuth } from '../../contexts/AuthContext'
import { cn } from '../../lib/utils'
import {
  DONATION_MIN,
  DONATION_PRESETS,
  formatFcfa,
  useCreateDonation,
  usePublicDonors,
} from '../../hooks/useDonations'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Donate() {
  const { user, profile } = useAuth()
  const [preset, setPreset] = useState(2000)
  const [custom, setCustom] = useState('')
  const [name, setName] = useState(profile?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState('')
  const [showName, setShowName] = useState(false)
  const [errors, setErrors] = useState({})
  const create = useCreateDonation()
  const { data: donors } = usePublicDonors()

  // La session peut arriver après le premier affichage : on préremplit
  // sans écraser ce que le visiteur a déjà tapé.
  useEffect(() => {
    if (profile?.name) setName((v) => v || profile.name)
    if (user?.email) setEmail((v) => v || user.email)
  }, [profile?.name, user?.email])

  const amount = preset ?? Number(custom.replace(/\s/g, ''))

  const submit = (e) => {
    e.preventDefault()
    const next = {}
    if (!Number.isSafeInteger(amount) || amount < DONATION_MIN) {
      next.amount = `Le don minimum est de ${formatFcfa(DONATION_MIN)}. Au-delà, donnez le montant que vous voulez.`
    }
    if (name.trim().length < 2) next.name = 'Indiquez votre nom.'
    if (!EMAIL_RE.test(email.trim())) next.email = 'Indiquez une adresse e-mail valide, par exemple nom@exemple.com.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    create.mutate(
      { amount, name: name.trim(), email: email.trim(), message: message.trim(), showName },
      // Page de paiement SasPay : le visiteur y choisit son opérateur.
      { onSuccess: ({ checkoutUrl }) => window.location.assign(checkoutUrl) }
    )
  }

  return (
    <InfoPage
      scene="people"
      title="Soutenir LearnIT"
      intro="LearnIT est gratuit pour tous les apprenants. Un don, même petit, aide à payer l’hébergement du site et à préparer de nouveaux cours."
    >
      <ArticleSection title="Faire un don">
        <form onSubmit={submit} noValidate className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium text-foreground">Montant</legend>
            <p className="mb-2 text-sm text-muted-foreground">À partir de {formatFcfa(DONATION_MIN)}, le montant de votre choix.</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DONATION_PRESETS.map((value) => (
                <label
                  key={value}
                  className={cn(
                    'flex h-12 items-center justify-center rounded-lg border text-sm font-medium transition-colors',
                    preset === value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:bg-muted'
                  )}
                >
                  <input
                    type="radio"
                    name="montant"
                    value={value}
                    checked={preset === value}
                    onChange={() => {
                      setPreset(value)
                      setErrors((e) => ({ ...e, amount: undefined }))
                    }}
                    className="sr-only"
                  />
                  {formatFcfa(value)}
                </label>
              ))}
            </div>
            <label
              className={cn(
                'mt-2 flex min-h-12 items-center gap-3 rounded-lg border px-3 text-sm transition-colors',
                preset === null ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-muted'
              )}
            >
              <input
                type="radio"
                name="montant"
                checked={preset === null}
                onChange={() => setPreset(null)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span className="font-medium text-foreground">Autre montant</span>
              <input
                type="text"
                inputMode="numeric"
                value={custom}
                onFocus={() => setPreset(null)}
                onChange={(e) => {
                  setCustom(e.target.value.replace(/[^\d\s]/g, ''))
                  setErrors((prev) => ({ ...prev, amount: undefined }))
                }}
                placeholder="Ex. 200"
                aria-label="Autre montant, en francs CFA"
                aria-invalid={errors.amount ? true : undefined}
                className={cn(inputClasses, 'h-9 max-w-36')}
              />
              <span className="text-muted-foreground">FCFA</span>
            </label>
            {errors.amount && <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.amount}</p>}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Votre nom" required error={errors.name}>
              {(id, aria) => (
                <Input id={id} {...aria} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
              )}
            </FormField>
            <FormField
              label="Votre adresse e-mail"
              required
              error={errors.email}
              hint="Pour le reçu de paiement. Elle n’est jamais affichée."
            >
              {(id, aria) => (
                <Input id={id} {...aria} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              )}
            </FormField>
          </div>

          <FormField label="Un mot pour l’équipe (facultatif)" hint="Lu par l’équipe uniquement.">
            {(id, aria) => (
              <textarea
                id={id}
                {...aria}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
                rows={3}
                className={cn(inputClasses, 'h-auto py-2.5')}
              />
            )}
          </FormField>

          <label className="flex min-h-11 items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={showName}
              onChange={(e) => setShowName(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
            />
            <span>Afficher mon prénom dans la liste des donateurs ci-dessous (jamais le montant).</span>
          </label>

          {create.isError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-foreground">
              {create.error.message}
            </p>
          )}

          <Button type="submit" size="lg" loading={create.isPending || create.isSuccess} className="w-full sm:w-auto">
            <Heart className="h-5 w-5" aria-hidden="true" />
            {Number.isInteger(amount) && amount >= DONATION_MIN ? `Donner ${formatFcfa(amount)}` : 'Donner'}
          </Button>
        </form>
      </ArticleSection>

      <ArticleSection title="Comment se passe le paiement">
        <ul className="space-y-3">
          <li className="flex gap-3">
            <Smartphone className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Vous arrivez sur la page de paiement de SasPay. Choisissez votre pays et votre opérateur
              (par exemple MTN, Moov ou Celtiis au Bénin), puis validez le paiement sur votre téléphone.
              Les frais de l’opérateur, quelques francs, s’ajoutent au montant du don et sont affichés
              avant que vous validiez : LearnIT reçoit votre don en entier.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              LearnIT ne voit jamais votre code secret Mobile Money. Une fois le paiement fait, vous
              revenez ici et le don est confirmé.
            </span>
          </li>
        </ul>
      </ArticleSection>

      <ArticleSection title="À quoi sert votre don">
        <ul className="list-disc space-y-2 pl-5">
          <li>Payer l’hébergement du site, la base de données et les appels audio et vidéo.</li>
          <li>Préparer de nouveaux cours et exercices.</li>
          <li>Garder LearnIT gratuit, sans publicité.</li>
        </ul>
      </ArticleSection>

      {donors?.count > 0 && (
        <ArticleSection title="Merci à nos donateurs">
          <p className="text-muted-foreground">
            {donors.count} don{donors.count > 1 ? 's' : ''} reçu{donors.count > 1 ? 's' : ''} à ce jour.
          </p>
          {donors.donors.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {donors.donors.map((d, i) => (
                <li key={`${d.name}-${i}`} className="rounded-md border border-border bg-card px-3 py-1.5 text-sm">
                  {d.name}
                </li>
              ))}
            </ul>
          )}
        </ArticleSection>
      )}
    </InfoPage>
  )
}
