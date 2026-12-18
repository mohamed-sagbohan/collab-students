import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, BookOpen, Heart, Lock, Server, Smartphone, Sparkles, UserRound } from 'lucide-react'
import { SkipLink } from '../../components/public/SkipLink'
import { PublicHeader } from '../../components/public/PublicHeader'
import { PublicFooter } from '../../components/public/PublicFooter'
import DonationWalkthrough from '../../components/donate/DonationWalkthrough'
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

const PROMISES = [
  { icon: UserRound, text: 'Sans compte : visiteur ou apprenant, tout le monde peut donner.' },
  { icon: Heart, text: `À partir de ${formatFcfa(DONATION_MIN)}, le montant de votre choix.` },
  { icon: Smartphone, text: 'Par Mobile Money : MTN, Moov ou Celtiis, en quelques secondes.' },
]

const USES = [
  {
    icon: Server,
    title: 'Faire tourner le site',
    text: 'L’hébergement, la base de données et les appels audio et vidéo avec l’équipe.',
  },
  {
    icon: BookOpen,
    title: 'Préparer de nouveaux cours',
    text: 'De nouvelles leçons et de nouveaux exercices, du premier clic à la bureautique.',
  },
  {
    icon: Sparkles,
    title: 'Rester gratuit, sans publicité',
    text: 'Aucun apprenant ne paie, et aucune donnée n’est revendue.',
  },
]

const QUESTIONS = [
  {
    q: 'Faut-il un compte LearnIT pour donner ?',
    a: 'Non. Un nom et une adresse e-mail suffisent. Si vous êtes connecté, ils sont déjà remplis.',
  },
  {
    q: 'Y a-t-il des frais ?',
    a: 'Oui, ceux de l’opérateur Mobile Money : quelques dizaines de francs, affichés sur la page de paiement avant que vous validiez. Ils s’ajoutent au don, et LearnIT reçoit votre don en entier.',
  },
  {
    q: 'Mon argent est-il en sécurité ?',
    a: 'Le paiement se fait sur la page sécurisée de SasPay. Vous validez sur votre propre téléphone, et LearnIT ne voit jamais votre code secret.',
  },
  {
    q: 'Mon nom sera-t-il affiché ?',
    a: 'Seulement si vous cochez la case prévue. Dans ce cas, seul votre prénom apparaît, jamais le montant.',
  },
  {
    q: 'Le paiement n’a pas marché. Que faire ?',
    a: 'Aucun montant n’est prélevé tant que vous n’avez pas validé sur votre téléphone. Vous pouvez réessayer, ou nous écrire depuis la page Contact.',
  },
]

export default function Donate() {
  const { data: donors } = usePublicDonors()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SkipLink />
      <PublicHeader />

      <main id="contenu">
        {/* ── Accueil + formulaire ──────────────────────────────── */}
        <section className="border-b border-border">
          <div className="container-page grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_30rem] lg:items-start lg:gap-14">
            <div className="lg:pt-6">
              <p className="eyebrow">Soutenir LearnIT</p>
              <h1 className="type-display mt-4 max-w-xl">Aidez LearnIT à rester gratuit.</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
                Des apprenants découvrent l’ordinateur avec LearnIT sans rien payer. Votre don, même
                petit, paie l’hébergement du site et la préparation de nouveaux cours.
              </p>

              <ul className="mt-8 space-y-4">
                {PROMISES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="pt-1.5 text-base">{text}</span>
                  </li>
                ))}
              </ul>

              {donors?.count > 0 && (
                <p className="mt-8 text-sm text-muted-foreground">
                  <span className="font-semibold tabular-nums text-foreground">{donors.count}</span>{' '}
                  don{donors.count > 1 ? 's' : ''} reçu{donors.count > 1 ? 's' : ''} à ce jour. Merci !
                </p>
              )}

              <a
                href="#etapes"
                className="mt-8 hidden min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline lg:inline-flex"
              >
                Voir comment se passe un don, étape par étape
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <DonationForm />
          </div>
        </section>

        {/* ── Le parcours, en captures réelles ──────────────────── */}
        <section id="etapes" className="scroll-mt-8 border-b border-border bg-card">
          <div className="container-page py-14 sm:py-20">
            <p className="eyebrow">Comment ça se passe</p>
            <h2 className="type-h1 mt-3 max-w-2xl">Un don en six étapes, sans créer de compte.</h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Voici les vraies pages que vous verrez, du choix du montant à la confirmation.
            </p>
            <div className="mt-10">
              <DonationWalkthrough />
            </div>
          </div>
        </section>

        {/* ── À quoi sert le don ─────────────────────────────────── */}
        <section className="border-b border-border">
          <div className="container-page py-14 sm:py-20">
            <p className="eyebrow">À quoi sert votre don</p>
            <h2 className="type-h1 mt-3 max-w-2xl">Chaque franc reste au service des apprenants.</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-3">
              {USES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="panel p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="type-h3 mt-4">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>

            {donors?.donors?.length > 0 && (
              <div className="mt-14">
                <h3 className="type-h2">Merci à nos donateurs</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {donors.donors.map((d, i) => (
                    <li
                      key={`${d.name}-${i}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-sm"
                    >
                      <Heart className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {d.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* ── Questions ─────────────────────────────────────────── */}
        <section>
          <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <p className="eyebrow">Questions</p>
              <h2 className="type-h1 mt-3">Avant de donner</h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Une autre question ?{' '}
                <Link to="/contact" className="font-medium text-primary hover:underline">
                  Écrivez-nous
                </Link>
                .
              </p>
            </div>
            <div className="panel divide-y divide-border">
              {QUESTIONS.map(({ q, a }) => (
                <details key={q} className="group px-5">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                    {q}
                    <span
                      aria-hidden="true"
                      className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}

function DonationForm() {
  const { user, profile } = useAuth()
  const [preset, setPreset] = useState(2000)
  const [custom, setCustom] = useState('')
  const [name, setName] = useState(profile?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState('')
  const [showName, setShowName] = useState(false)
  const [errors, setErrors] = useState({})
  const create = useCreateDonation()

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
    <div id="formulaire" data-tour="formulaire" className="panel scroll-mt-8 p-5 sm:p-7">
      <h2 className="type-h2">Faire un don</h2>
      <form onSubmit={submit} noValidate className="mt-5 space-y-5">
        <fieldset data-tour="montant">
          <legend className="text-sm font-medium text-foreground">Montant</legend>
          <p className="mb-2 text-sm text-muted-foreground">
            À partir de {formatFcfa(DONATION_MIN)}, le montant de votre choix.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DONATION_PRESETS.map((value) => (
              <label
                key={value}
                className={cn(
                  'flex h-12 items-center justify-center rounded-lg border text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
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
              'mt-2 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-1.5 text-sm transition-colors',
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
            <span className="ml-auto flex items-center gap-2">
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
                className={cn(inputClasses, 'h-9 w-28')}
              />
              <span className="text-muted-foreground">FCFA</span>
            </span>
          </label>
          {errors.amount && <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.amount}</p>}
        </fieldset>

        <div data-tour="identite" className="space-y-4">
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

        <details className="group rounded-lg border border-border px-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            Ajouter un mot pour l’équipe (facultatif)
            <span aria-hidden="true" className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="pb-3">
            <FormField label="Votre message" hint="Lu par l’équipe uniquement.">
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
          </div>
        </details>

        <label className="flex min-h-11 items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            checked={showName}
            onChange={(e) => setShowName(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
          />
          <span>Afficher mon prénom parmi les donateurs (jamais le montant).</span>
        </label>

        {create.isError && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-foreground">
            {create.error.message}
          </p>
        )}

        <div data-tour="bouton">
          <Button type="submit" size="lg" loading={create.isPending || create.isSuccess} className="w-full">
            <Heart className="h-5 w-5" aria-hidden="true" />
            {Number.isInteger(amount) && amount >= DONATION_MIN ? `Donner ${formatFcfa(amount)}` : 'Donner'}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Paiement sécurisé par SasPay, avec MTN, Moov ou Celtiis
          </p>
        </div>
      </form>
    </div>
  )
}
