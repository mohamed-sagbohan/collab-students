import { useState, useEffect, useId } from 'react'
import { useNavigate } from 'react-router'
import { GraduationCap, BookOpen, Award, Check, ArrowRight, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Dialog } from './ui/Dialog'
import { Button } from './ui/Button'

const LS_KEY = 'learnit_onboarded'

const STEPS = [
  {
    icon: GraduationCap,
    title: 'Bienvenue sur LearnIT',
    desc: 'Une plateforme d’initiation à l’informatique. Vous avancez à votre rythme, en partant de zéro.',
    cta: 'Continuer',
  },
  {
    icon: BookOpen,
    title: 'Des cours progressifs',
    desc: 'Chaque cours est découpé en leçons courtes, suivies d’exercices pour vérifier ce que vous avez retenu.',
    features: [
      'Leçons illustrées, étape par étape',
      'Exercices à choix multiple et dactylographie',
      'Progression enregistrée automatiquement',
    ],
    cta: 'Continuer',
  },
  {
    icon: Award,
    title: 'Badges et certificats',
    desc: 'Votre progression est visible dans votre tableau de bord, et chaque cours terminé donne droit à un certificat.',
    features: [
      'Des badges au fil de la progression',
      'Un certificat à la fin de chaque cours',
      'Un historique consultable à tout moment',
    ],
    cta: 'Commencer',
  },
]

export default function OnboardingModal() {
  const { profile } = useAuth()
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(false)
  const navigate = useNavigate()
  const titleId = useId()

  useEffect(() => {
    if (profile?.role === 'apprenante' && !localStorage.getItem(LS_KEY)) {
      setVisible(true)
    }
  }, [profile])

  function finish() {
    localStorage.setItem(LS_KEY, '1')
    setVisible(false)
    navigate('/cours')
  }

  function dismiss() {
    localStorage.setItem(LS_KEY, '1')
    setVisible(false)
  }

  const s = STEPS[step]
  const isLast = step === STEPS.length - 1
  const Icon = s.icon

  return (
    <Dialog open={visible} onClose={dismiss} labelledBy={titleId} className="max-w-md">
      <div key={step} className="enter-fade">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-md border border-border bg-muted">
          <Icon className="h-5 w-5 text-foreground" aria-hidden="true" />
        </span>

        <h2 id={titleId} className="type-h3 text-foreground">
          {s.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>

        {s.features && (
          <ul className="mt-5 space-y-2.5">
            {s.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex items-center gap-1">
          {STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Étape ${i + 1} sur ${STEPS.length}`}
              aria-current={i === step ? 'step' : undefined}
              className="group flex h-11 min-w-11 items-center justify-center rounded-md"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'w-6 bg-primary' : 'w-1.5 bg-border group-hover:bg-muted-foreground/50'
                }`}
              />
            </button>
          ))}
        </div>

        <Button size="lg" onClick={isLast ? finish : () => setStep((s) => s + 1)} className="mt-2 w-full">
          {s.cta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </Dialog>
  )
}
