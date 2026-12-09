import { useState, useEffect, useRef, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RotateCcw, Clock, TrendingUp } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { BarChart } from '../ui/BarChart'
import { ProgressBar } from '../ui/ProgressBar'

const LEVELS = [
  { min: 0,  max: 14, label: 'Débutant',      color: 'text-destructive' },
  { min: 15, max: 29, label: 'Intermédiaire',  color: 'text-warning' },
  { min: 30, max: 49, label: 'Avancé',         color: 'text-primary' },
  { min: 50, max: Infinity, label: 'Expert',   color: 'text-success' },
]

function getLevel(wpm) {
  return LEVELS.find((l) => wpm >= l.min && wpm <= l.max) ?? LEVELS[0]
}

function calcResult(typed, text, startTime) {
  const elapsedMs = startTime ? Date.now() - startTime : 1000
  const elapsedMin = elapsedMs / 1000 / 60

  let correct = 0
  const len = Math.min(typed.length, text.length)
  for (let i = 0; i < len; i++) {
    if (typed[i] === text[i]) correct++
  }

  const wpm = elapsedMin > 0 ? Math.max(0, Math.round((correct / 5) / elapsedMin)) : 0
  const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 0
  const elapsedSec = Math.round(elapsedMs / 1000)

  return { wpm, accuracy, level: getLevel(wpm), correct, typed: typed.length, total: text.length, elapsedSec }
}

/* ── Appréciation et recommandations ────────────────────────── */
function getAppreciation(wpm, accuracy) {
  let message = ''
  const tips = []

  if (wpm >= 50 && accuracy >= 90) {
    message = "Performance exceptionnelle ! Vous maîtrisez parfaitement la dactylographie."
  } else if (wpm >= 50 && accuracy < 90) {
    message = "Vitesse remarquable ! Un peu plus de concentration sur la précision et vous serez parfait(e)."
  } else if (wpm >= 30 && accuracy >= 85) {
    message = "Très bon travail ! Vous avez atteint un niveau solide. Continuez à progresser !"
  } else if (wpm >= 30 && accuracy < 85) {
    message = "Belle vitesse ! Travaillez la précision pour consolider votre niveau Avancé."
  } else if (wpm >= 15 && accuracy >= 80) {
    message = "Bonne progression ! Vous êtes sur la bonne voie. La pratique régulière fera la différence."
  } else if (wpm >= 15 && accuracy < 80) {
    message = "Bon début ! Concentrez-vous d'abord sur la précision avant d'augmenter la vitesse."
  } else if (accuracy >= 75) {
    message = "Bon départ ! Votre précision est encourageante. Pratiquez chaque jour pour progresser."
  } else {
    message = "Ne vous découragez pas ! Chaque exercice vous fait progresser. La régularité est la clé."
  }

  if (accuracy < 70) {
    tips.push("Ralentissez et lisez le texte 2-3 mots à l'avance avant de taper. La précision d'abord, la vitesse viendra ensuite.")
  } else if (accuracy < 85) {
    tips.push("Lisez un mot en avance pendant que vous tapez le mot actuel. Cela réduit les erreurs naturellement.")
  } else {
    tips.push("Excellente précision. Essayez maintenant d'augmenter votre cadence progressivement.")
  }

  if (wpm < 15) {
    tips.push("Évitez de regarder le clavier. Posez vos doigts sur les touches de base (F et J ont des repères tactiles) et mémorisez leur position.")
  } else if (wpm < 30) {
    tips.push("Utilisez tous vos doigts, pas seulement l'index. Chaque doigt est responsable de certaines touches — apprenez le placement de base.")
  } else if (wpm < 50) {
    tips.push("Entraînez-vous sur des textes variés : chiffres, symboles, majuscules. Cela développe la mémoire musculaire.")
  } else {
    tips.push("Pour aller encore plus loin, entraînez-vous sur des textes longs et techniques. Essayez aussi la vitesse avec des textes anglais.")
  }

  tips.push("10 minutes de pratique quotidienne suffisent pour progresser d'un niveau en quelques semaines.")

  return { message, tips }
}

/* ── Historique WPM ──────────────────────────────────────────── */
function WpmHistoryBar({ exerciseId, userId, currentWpm }) {
  const { data: sessions } = useQuery({
    queryKey: ['wpm-history', exerciseId, userId],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('wpm, created_at')
        .eq('exercise_id', exerciseId)
        .eq('user_id', userId)
        .eq('result_type', 'dactylographie')
        .not('wpm', 'is', null)
        .order('created_at', { ascending: false })
        .limit(9)
      return data ?? []
    },
    enabled: !!exerciseId && !!userId,
  })

  if (!sessions?.length) return null

  const reversed = [...sessions].reverse()

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-semibold text-foreground">Progression sur cet exercice</p>
        <span className="ml-auto text-xs text-muted-foreground">{reversed.length + 1} sessions</span>
      </div>
      <BarChart
        data={[
          ...reversed.map((s) => ({ label: '', values: [s.wpm] })),
          { label: '', values: [currentWpm] },
        ]}
        highlightLast
        ariaLabel="Historique de vos vitesses de frappe sur cet exercice, en mots par minute, la dernière barre étant la session actuelle"
      />
      <p className="text-xs text-muted-foreground mt-2 text-center">Sessions précédentes → Session actuelle</p>
    </div>
  )
}

/* ── Résultats ───────────────────────────────────────────────── */
function TypingResults({ result, text, typed, onRetry, exerciseId, userId }) {
  const { wpm, accuracy, level, elapsedSec } = result
  const { message, tips } = getAppreciation(wpm, accuracy)
  const nextLevel = LEVELS[LEVELS.findIndex((l) => l.label === level.label) + 1]

  return (
    <div className="space-y-6">
      {/* Niveau + appréciation */}
      <div className="border-b border-border pb-6">
        <p className="text-sm text-muted-foreground">Niveau de frappe</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className={`text-2xl font-medium ${level.color}`}>{level.label}</p>
          <p className="text-sm text-muted-foreground">{wpm} mots/min · {accuracy} % de précision</p>
        </div>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-foreground">{message}</p>
      </div>

      {/* Stats */}
      <dl className="grid grid-cols-3 divide-x divide-border border-b border-border">
        <div className="py-4 pr-4">
          <dt className="text-sm text-muted-foreground">Mots / min</dt>
          <dd className={`mt-1 text-2xl font-medium tabular-nums ${level.color}`}>{wpm}</dd>
        </div>
        <div className="px-4 py-4">
          <dt className="text-sm text-muted-foreground">Précision</dt>
          <dd
            className={`mt-1 text-2xl font-medium tabular-nums ${
              accuracy >= 90 ? 'text-success' : accuracy >= 70 ? 'text-warning' : 'text-destructive'
            }`}
          >
            {accuracy} %
          </dd>
        </div>
        <div className="py-4 pl-4">
          <dt className="text-sm text-muted-foreground">Temps</dt>
          <dd className="mt-1 text-2xl font-medium tabular-nums text-foreground">{elapsedSec} s</dd>
        </div>
      </dl>

      {/* Progression vers le niveau suivant */}
      {nextLevel && (
        <div>
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Progression vers {nextLevel.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {Math.max(0, nextLevel.min - wpm)} mots/min manquants
            </span>
          </div>
          <ProgressBar
            value={Math.max(0, wpm - level.min)}
            max={nextLevel.min - level.min}
            label={`Progression vers le niveau ${nextLevel.label}`}
          />
        </div>
      )}

      {/* Historique WPM */}
      {exerciseId && userId && (
        <WpmHistoryBar exerciseId={exerciseId} userId={userId} currentWpm={wpm} />
      )}

      {/* Recommandations */}
      <div>
        <h4 className="mb-2 text-sm font-medium text-foreground">Conseils pour progresser</h4>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          {tips.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </div>

      {/* Détail de la frappe */}
      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Détail caractère par caractère</p>
        <div className="rounded-lg border border-border bg-card p-4 font-mono text-sm leading-loose break-words">
          {text.split('').map((char, i) => {
            if (i >= typed.length) return <span key={i} className="text-muted-foreground/50">{char}</span>
            return (
              <span key={i} className={typed[i] === char ? 'text-success' : 'bg-destructive/15 text-destructive'}>
                {char}
              </span>
            )
          })}
        </div>
      </div>

      <Button size="lg" onClick={onRetry} className="w-full sm:w-auto">
        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Réessayer
      </Button>
    </div>
  )
}

/* ── Composant principal ─────────────────────────────────────── */
export default function TypingExercise({ text, timeUp, onComplete, onStart, exerciseId, userId }) {
  const [typed, setTyped] = useState('')
  const [startTime, setStartTime] = useState(null)
  const [finished, setFinished] = useState(false)
  const [result, setResult] = useState(null)
  const [elapsedDisplay, setElapsedDisplay] = useState(0)
  const textareaRef = useRef(null)
  const startTimeRef = useRef(null)
  const typedRef = useRef('')
  const displayIntervalRef = useRef(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  useEffect(() => {
    if (startTime && !finished) {
      displayIntervalRef.current = setInterval(() => {
        setElapsedDisplay(Math.round((Date.now() - startTime) / 1000))
      }, 1000)
    }
    return () => clearInterval(displayIntervalRef.current)
  }, [startTime, finished])

  const finish = useCallback((currentTyped, currentStartTime) => {
    clearInterval(displayIntervalRef.current)
    const res = calcResult(currentTyped, text, currentStartTime)
    setResult(res)
    setFinished(true)
    onComplete?.(res)
  }, [text, onComplete])

  useEffect(() => {
    if (timeUp && !finished) {
      finish(typedRef.current, startTimeRef.current)
    }
  }, [timeUp, finished, finish])

  const handleInput = (e) => {
    const val = e.target.value
    if (val.length > text.length) return

    if (!startTimeRef.current && val.length > 0) {
      startTimeRef.current = Date.now()
      setStartTime(startTimeRef.current)
      onStart?.()
    }

    typedRef.current = val
    setTyped(val)

    if (val.length === text.length) {
      finish(val, startTimeRef.current)
    }
  }

  const handleRetry = () => {
    clearInterval(displayIntervalRef.current)
    setTyped('')
    typedRef.current = ''
    setStartTime(null)
    setElapsedDisplay(0)
    startTimeRef.current = null
    setFinished(false)
    setResult(null)
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  if (finished && result) {
    return (
      <TypingResults
        result={result}
        text={text}
        typed={typed}
        onRetry={handleRetry}
        exerciseId={exerciseId}
        userId={userId}
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Texte de référence */}
      <div
        className="cursor-text select-none rounded-lg border border-border bg-card p-4 font-mono text-sm leading-loose break-words sm:p-5 sm:text-base"
        onClick={() => textareaRef.current?.focus()}
      >
        {text.split('').map((char, i) => {
          let cls = 'text-muted-foreground'
          if (i < typed.length) {
            cls = typed[i] === char
              ? 'text-success'
              : 'bg-destructive/20 text-destructive rounded-sm'
          } else if (i === typed.length) {
            cls = 'bg-primary/30 text-foreground border-b-2 border-primary'
          }
          return (
            <span key={i} className={cls}>
              {char === ' ' && i < typed.length
                ? <span className={typed[i] === ' ' ? '' : 'bg-destructive/20'}>&nbsp;</span>
                : char}
            </span>
          )
        })}
      </div>

      {/* Progression */}
      <div>
        <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">{typed.length} / {text.length} caractères</span>
          {startTime
            ? <span className="flex items-center gap-1.5 tabular-nums"><Clock className="h-4 w-4" aria-hidden="true" />{elapsedDisplay} s</span>
            : <span>Commencez à taper pour démarrer le chrono.</span>
          }
        </div>
        <ProgressBar
          value={typed.length}
          max={text.length}
          label="Progression de la frappe"
          className="transition-all duration-100"
        />
      </div>

      {/* Zone de saisie */}
      <textarea
        ref={textareaRef}
        value={typed}
        onChange={handleInput}
        disabled={finished}
        placeholder="Cliquez ici et commencez à taper le texte ci-dessus..."
        className="w-full resize-none rounded-lg border border-border bg-card p-4 font-mono text-sm text-foreground transition-colors placeholder:text-muted-foreground"
        rows={4}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
      />
    </div>
  )
}
