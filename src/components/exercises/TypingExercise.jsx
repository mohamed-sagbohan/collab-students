import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  RotateCcw, TrendingUp, Star, Check, Circle, ArrowRight, Trophy, Target,
  Keyboard, AlertCircle, SkipForward, Timer, MousePointerClick,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { BarChart } from '../ui/BarChart'
import { ProgressBar } from '../ui/ProgressBar'
import VirtualKeyboard from './VirtualKeyboard'
import { useMoment } from '../../lib/moments'
import { STROKE_HIDDEN } from '../../lib/strokeHidden'
import { TARGET_ACCURACY, TARGET_WPM } from '../../lib/keyboardLayout'

/* ══════════════════════════════════════════════════════════════
   Règles de calcul (inchangées pour rester comparables à l'historique)
══════════════════════════════════════════════════════════════ */
const LEVELS = [
  { min: 0,  max: 14, label: 'Débutant',      color: 'text-destructive' },
  { min: 15, max: 29, label: 'Intermédiaire',  color: 'text-warning' },
  { min: 30, max: 49, label: 'Avancé',         color: 'text-primary' },
  { min: 50, max: Infinity, label: 'Expert',   color: 'text-success' },
]


const KB_PREF = 'learnit_show_kb'

function getLevel(wpm) {
  return LEVELS.find((l) => wpm >= l.min && wpm <= l.max) ?? LEVELS[0]
}

function liveStats(typed, text, startTime) {
  const elapsedMs = startTime ? Date.now() - startTime : 0
  let correct = 0
  const len = Math.min(typed.length, text.length)
  for (let i = 0; i < len; i++) if (typed[i] === text[i]) correct++
  const elapsedMin = elapsedMs / 60000
  const wpm = elapsedMin > 0.03 ? Math.max(0, Math.round(correct / 5 / elapsedMin)) : 0
  const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100
  return { wpm, accuracy, correct, elapsedSec: Math.round(elapsedMs / 1000) }
}

function calcResult(typed, text, startTime, mistakes, missed) {
  const elapsedMs = startTime ? Date.now() - startTime : 1000
  const elapsedMin = elapsedMs / 1000 / 60
  let correct = 0
  const len = Math.min(typed.length, text.length)
  for (let i = 0; i < len; i++) if (typed[i] === text[i]) correct++
  const wpm = elapsedMin > 0 ? Math.max(0, Math.round((correct / 5) / elapsedMin)) : 0
  // Texte interrompu par le chrono : la précision porte sur le texte entier.
  // Sinon, trois lettres justes suffiraient pour « 100 % » et ses badges.
  const accuracy = Math.round((correct / text.length) * 100)
  return {
    wpm,
    accuracy,
    level: getLevel(wpm),
    correct,
    typed: typed.length,
    total: text.length,
    elapsedSec: Math.round(elapsedMs / 1000),
    mistakes,
    missed,
  }
}

// Les téléphones et certains éditeurs remplacent l'apostrophe, les guillemets
// ou l'espace par leur variante typographique : même touche, pas une faute.
const VARIANTS = { '’': "'", '‘': "'", '“': '"', '”': '"', '\u00a0': ' ', '\u202f': ' ' }
const plain = (c) => VARIANTS[c] ?? c
const alignTo = (val, text) =>
  Array.from({ length: val.length }, (_, i) => (plain(val[i]) === plain(text[i]) ? text[i] : val[i])).join('')

/** Mots clés du texte pour l'échauffement (6 plus longs, dans l'ordre). */
function warmupFrom(text) {
  const words = (text ?? '')
    .replace(/[^\p{L}\p{N}'-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)
  const seen = new Set()
  const unique = []
  for (const w of words) {
    const k = w.toLowerCase()
    if (!seen.has(k)) { seen.add(k); unique.push(k) }
  }
  if (unique.length < 3) return null
  const keep = new Set([...unique].sort((a, b) => b.length - a.length).slice(0, 6))
  return unique.filter((w) => keep.has(w)).join(' ')
}

/* ── Appréciation et recommandations ────────────────────────── */
function getAppreciation(wpm, accuracy) {
  let message = ''
  const tips = []

  if (wpm >= 50 && accuracy >= 90) {
    message = 'Performance exceptionnelle ! Vous maîtrisez parfaitement la dactylographie.'
  } else if (wpm >= 50) {
    message = 'Vitesse remarquable ! Un peu plus de concentration sur la précision et ce sera parfait.'
  } else if (wpm >= 30 && accuracy >= 85) {
    message = 'Très bon travail ! Vous avez atteint un niveau solide. Continuez à progresser.'
  } else if (wpm >= 30) {
    message = 'Belle vitesse ! Travaillez la précision pour consolider votre niveau.'
  } else if (wpm >= 15 && accuracy >= 80) {
    message = 'Bonne progression ! Vous êtes sur la bonne voie. La pratique régulière fera la différence.'
  } else if (wpm >= 15) {
    message = 'Bon début ! Concentrez-vous d’abord sur la précision avant d’augmenter la vitesse.'
  } else if (accuracy >= 75) {
    message = 'Bon départ ! Votre précision est encourageante. Pratiquez chaque jour pour progresser.'
  } else {
    message = 'Ne vous découragez pas ! Chaque exercice vous fait progresser. La régularité est la clé.'
  }

  if (accuracy < 70) {
    tips.push('Ralentissez et lisez le texte deux ou trois mots à l’avance avant de taper. La précision d’abord, la vitesse viendra ensuite.')
  } else if (accuracy < 85) {
    tips.push('Lisez un mot en avance pendant que vous tapez le mot actuel. Cela réduit les erreurs naturellement.')
  } else {
    tips.push('Excellente précision. Essayez maintenant d’augmenter votre cadence progressivement.')
  }

  if (wpm < 15) {
    tips.push('Évitez de regarder le clavier. Posez vos index sur F et J (ils ont un petit repère en relief) et revenez-y après chaque mot.')
  } else if (wpm < 30) {
    tips.push('Utilisez tous vos doigts, pas seulement l’index. Le clavier visuel vous indique le doigt à utiliser pour chaque touche.')
  } else if (wpm < 50) {
    tips.push('Entraînez-vous sur des textes variés : chiffres, symboles, majuscules. Cela développe la mémoire musculaire.')
  } else {
    tips.push('Pour aller encore plus loin, entraînez-vous sur des textes longs et techniques.')
  }

  tips.push('Dix minutes de pratique par jour suffisent pour gagner un niveau en quelques semaines.')
  return { message, tips }
}

/* ══════════════════════════════════════════════════════════════
   Petits éléments d'interface
══════════════════════════════════════════════════════════════ */
const STAGES = [
  { id: 'warmup', label: 'Échauffement' },
  { id: 'main', label: 'Texte complet' },
  { id: 'done', label: 'Bilan' },
]

function StageStepper({ stage, hasWarmup }) {
  const stages = hasWarmup ? STAGES : STAGES.slice(1)
  const current = stages.findIndex((s) => s.id === stage)
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm" aria-label="Étapes de l’exercice">
      {stages.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s.id} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums',
                done && 'border-success bg-success text-success-foreground',
                active && 'border-primary bg-primary text-primary-foreground',
                !done && !active && 'border-border text-muted-foreground'
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
            </span>
            <span className={cn(active ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {s.label}
              {done && <span className="sr-only"> (terminé)</span>}
            </span>
            {i < stages.length - 1 && <span className="mx-1 h-px w-6 bg-border sm:w-10" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

function StatTile({ label, value, unit, tone }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('mt-0.5 text-xl font-semibold tabular-nums text-foreground', tone)}>
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
      </dd>
    </div>
  )
}

function accuracyTone(acc) {
  return acc >= TARGET_ACCURACY ? 'text-success' : acc >= 75 ? 'text-warning' : 'text-destructive'
}

/* ══════════════════════════════════════════════════════════════
   Zone de frappe — réutilisée pour l'échauffement et le texte complet
══════════════════════════════════════════════════════════════ */
function TypingField({ text, layout, showKeyboard, onFirstKey, onFinish, forceFinish, compact = false }) {
  const [typed, setTyped] = useState('')
  const [startTime, setStartTime] = useState(null)
  const [, setTick] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null)
  const typedRef = useRef('')
  const startRef = useRef(null)
  const mistakesRef = useRef(0)
  const missedRef = useRef({})
  const doneRef = useRef(false)

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  // Rafraîchit vitesse et chrono chaque seconde pendant la frappe
  useEffect(() => {
    if (!startTime) return
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [startTime])

  const finish = useCallback((value) => {
    if (doneRef.current) return
    doneRef.current = true
    onFinish(calcResult(value, text, startRef.current, mistakesRef.current, { ...missedRef.current }), value)
  }, [text, onFinish])

  useEffect(() => {
    if (forceFinish) finish(typedRef.current)
  }, [forceFinish, finish])

  const handleInput = (e) => {
    if (doneRef.current) return
    // Une suggestion du téléphone peut ajouter une espace après le dernier mot.
    const val = alignTo(e.target.value.slice(0, text.length), text)

    if (!startRef.current && val.length > 0) {
      startRef.current = Date.now()
      setStartTime(startRef.current)
      onFirstKey?.()
    }

    // Toute frappe fausse compte, même corrigée ensuite
    if (val.length > typedRef.current.length) {
      for (let i = typedRef.current.length; i < val.length; i++) {
        if (val[i] !== text[i]) {
          mistakesRef.current += 1
          missedRef.current[text[i]] = (missedRef.current[text[i]] ?? 0) + 1
        }
      }
    }

    typedRef.current = val
    setTyped(val)
    if (val.length === text.length) finish(val)
  }

  // La saisie est invisible : un clic ou une flèche déplacerait le curseur sans
  // que rien ne le montre, et la suite s'insérerait au milieu du texte.
  const keepCaretAtEnd = (e) => {
    if (e.nativeEvent.isComposing) return
    const el = e.currentTarget
    const end = el.value.length
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end)
  }

  // Le texte est découpé en mots : les retours à la ligne ne coupent jamais un mot.
  const words = useMemo(() => {
    const out = []
    let current = []
    text.split('').forEach((char, i) => {
      current.push(i)
      if (char === ' ') { out.push(current); current = [] }
    })
    if (current.length) out.push(current)
    return out
  }, [text])

  const stats = liveStats(typed, text, startTime)
  const nextChar = text[typed.length]
  const currentErrors = typed.split('').reduce((n, c, i) => n + (c !== text[i] ? 1 : 0), 0)

  return (
    <div className="space-y-4">
      {/* Tableau de bord en direct */}
      {!compact && (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="off">
          <StatTile label="Vitesse" value={stats.wpm} unit="mots/min" />
          <StatTile label="Précision" value={`${stats.accuracy} %`} tone={typed.length ? accuracyTone(stats.accuracy) : undefined} />
          <StatTile label="Fautes" value={mistakesRef.current} />
          <StatTile label="Temps" value={stats.elapsedSec} unit="s" />
        </dl>
      )}

      {/* Texte à recopier — la zone de saisie invisible le recouvre */}
      <div
        className={cn(
          'relative rounded-lg border bg-card transition-colors',
          focused ? 'border-primary' : 'border-border'
        )}
      >
        <p
          aria-hidden="true"
          className={cn(
            'select-none p-4 leading-loose break-words sm:p-6',
            compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
          )}
        >
          {words.map((indices, w) => (
            <span key={w} className="inline-block whitespace-pre">
              {indices.map((i) => {
                const char = text[i]
                const isTyped = i < typed.length
                const ok = isTyped && typed[i] === char
                const isCurrent = i === typed.length
                return (
                  <span
                    key={i}
                    className={cn(
                      'rounded-sm',
                      !isTyped && !isCurrent && 'text-muted-foreground/70',
                      ok && 'text-foreground',
                      isTyped && !ok && 'bg-destructive/15 text-destructive underline decoration-2 underline-offset-4',
                      isCurrent && 'bg-primary/15 text-foreground shadow-[inset_0_-2px_0_0_var(--color-primary)]'
                    )}
                  >
                    {char === ' ' && isTyped && !ok ? '·' : char}
                  </span>
                )
              })}
            </span>
          ))}
        </p>

        <textarea
          ref={inputRef}
          value={typed}
          onChange={handleInput}
          onSelect={keepCaretAtEnd}
          onKeyDown={keepCaretAtEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          aria-label={`Zone de frappe. Texte à recopier : ${text}`}
          className="absolute inset-0 h-full w-full cursor-text resize-none opacity-0"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          autoComplete="off"
          data-gramm="false"
        />

        {!focused && (
          <button
            type="button"
            onClick={() => inputRef.current?.focus()}
            className="absolute inset-0 flex items-center justify-center rounded-lg bg-card/90 text-sm font-medium text-foreground"
          >
            <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5">
              <MousePointerClick className="h-4 w-4" aria-hidden="true" />
              {typed.length ? 'Cliquez ici pour reprendre la frappe' : 'Cliquez ici puis commencez à taper'}
            </span>
          </button>
        )}
      </div>

      {/* Progression */}
      <div>
        <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">{typed.length} / {text.length} caractères</span>
          {currentErrors > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {currentErrors} erreur{currentErrors > 1 ? 's' : ''} à corriger (touche Retour arrière)
            </span>
          ) : !startTime ? (
            <span>Le chrono démarre à la première touche.</span>
          ) : null}
        </div>
        <ProgressBar value={typed.length} max={text.length} label="Progression de la frappe" size="sm" />
      </div>

      {showKeyboard && (
        <div className="hidden rounded-lg border border-border bg-muted/40 p-4 md:block">
          <VirtualKeyboard nextChar={nextChar} layout={layout} />
        </div>
      )}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Historique de vitesse
══════════════════════════════════════════════════════════════ */
function useTypingHistory(exerciseId, userId, startedAt) {
  return useQuery({
    queryKey: ['wpm-history', exerciseId, userId, startedAt],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('wpm, created_at')
        .eq('exercise_id', exerciseId)
        .eq('user_id', userId)
        .eq('result_type', 'dactylographie')
        .not('wpm', 'is', null)
        .lt('created_at', new Date(startedAt).toISOString())
        .order('created_at', { ascending: false })
        .limit(9)
      return data ?? []
    },
    enabled: !!exerciseId && !!userId && !!startedAt,
    staleTime: Infinity,
  })
}

function WpmHistory({ sessions, currentWpm }) {
  if (!sessions?.length) return null
  const reversed = [...sessions].reverse()
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">Votre progression sur cet exercice</p>
        <span className="ml-auto text-sm text-muted-foreground">{reversed.length + 1} sessions</span>
      </div>
      <BarChart
        data={[
          ...reversed.map((s) => ({ label: '', values: [s.wpm] })),
          { label: '', values: [currentWpm] },
        ]}
        highlightLast
        ariaLabel="Historique de vos vitesses de frappe sur cet exercice, en mots par minute, la dernière barre étant la session actuelle"
      />
      <p className="mt-2 text-center text-sm text-muted-foreground">Sessions précédentes → aujourd’hui</p>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Bilan
══════════════════════════════════════════════════════════════ */
function TypingResults({ result, text, typed, timeUp, onRetry, onChangeMode, onContinue, continueLabel, exerciseId, userId, startedAt }) {
  const { wpm, accuracy, level, elapsedSec, mistakes, missed } = result
  // Arrêté par le chrono : les conseils jugent ce qui a été tapé, pas ce qui manque.
  const unfinished = result.typed < result.total
  const typedAccuracy = result.typed ? Math.round((result.correct / result.typed) * 100) : 0
  const { message, tips } = getAppreciation(wpm, unfinished ? typedAccuracy : accuracy)
  const nextLevel = LEVELS[LEVELS.findIndex((l) => l.label === level.label) + 1]
  const { data: history } = useTypingHistory(exerciseId, userId, startedAt)
  const previousBest = history?.length ? Math.max(...history.map((s) => s.wpm)) : null
  const isRecord = previousBest !== null && wpm > previousBest
  const continueRef = useRef(null)
  const recordRef = useRef(null)

  const goals = [
    { label: 'Texte recopié en entier', met: result.typed === result.total },
    { label: `Précision d’au moins ${TARGET_ACCURACY} %`, met: accuracy >= TARGET_ACCURACY },
    { label: `Vitesse d’au moins ${TARGET_WPM} mots/min`, met: wpm >= TARGET_WPM },
  ]
  const stars = goals.filter((g) => g.met).length

  const missedKeys = Object.entries(missed ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  // Les étoiles gagnées arrivent une à une, avec l'objectif qui les justifie.
  useMoment(continueRef, true, (tl) => {
    tl.from('[data-star="won"]', { opacity: 0, scale: 0.3, duration: 0.45, stagger: 0.25, ease: 'back.out(2.2)' }, 0.3)
      .fromTo('[data-goal="met"] svg path', STROKE_HIDDEN, { strokeDashoffset: 0, duration: 0.3, stagger: 0.25, ease: 'power1.out' }, 0.4)
      .from('[data-level] [role="progressbar"] > div', { scaleX: 0, transformOrigin: '0 50%', duration: 0.7, ease: 'power2.out' }, 1)
  })
  // L'historique arrive après coup : le record a son propre moment.
  useMoment(recordRef, isRecord, (tl) => {
    tl.from(recordRef.current, { opacity: 0, y: 10, duration: 0.4, ease: 'power2.out' }, 0.9)
      .from('svg', { rotate: -18, transformOrigin: '50% 100%', duration: 0.7, ease: 'elastic.out(1, 0.4)' }, 1.1)
  })

  useEffect(() => {
    // Amène le bilan à l'écran sans saut brutal
    continueRef.current?.closest('[data-typing-root]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  return (
    <div className="space-y-6" ref={continueRef}>
      {timeUp && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-sm font-medium text-warning">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Temps écoulé : votre frappe a été arrêtée. Les caractères manquants comptent dans la précision.
        </div>
      )}

      {/* En-tête du bilan */}
      <div className="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Bilan de la frappe</p>
          <div className="mt-2 flex items-center gap-1" role="img" aria-label={`${stars} étoile${stars > 1 ? 's' : ''} sur 3`}>
            {[0, 1, 2].map((i) => (
              <Star
                key={i}
                data-star={i < stars ? 'won' : 'missed'}
                aria-hidden="true"
                className={cn('h-7 w-7', i < stars ? 'fill-primary text-primary' : 'text-border')}
              />
            ))}
            <span className="ml-2 text-sm text-muted-foreground">{stars} sur 3</span>
          </div>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-foreground">
            {unfinished
              ? `Vous avez tapé ${result.typed} caractères sur ${result.total}. Le mode Entraînement vous laisse finir à votre rythme, puis vous reviendrez au chrono.`
              : message}
          </p>
        </div>
        {isRecord && (
          <p ref={recordRef} className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-success/40 bg-success/5 px-3 py-2 text-sm font-medium text-success">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Nouveau record : {wpm} mots/min
          </p>
        )}
      </div>

      {/* Objectifs */}
      <div>
        <h4 className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
          <Target className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Objectifs de l’exercice
        </h4>
        <ul className="grid gap-2 sm:grid-cols-3">
          {goals.map((g) => (
            <li
              key={g.label}
              data-goal={g.met ? 'met' : 'missed'}
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm',
                g.met ? 'border-success/40 bg-success/5 text-foreground' : 'border-border bg-card text-muted-foreground'
              )}
            >
              {g.met
                ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                : <Circle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>
                {g.label}
                <span className="sr-only">{g.met ? ' : atteint' : ' : pas encore atteint'}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Chiffres clés */}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="Vitesse" value={wpm} unit="mots/min" tone={level.color} />
        <StatTile label="Précision" value={`${accuracy} %`} tone={accuracyTone(accuracy)} />
        <StatTile label="Fautes de frappe" value={mistakes ?? 0} />
        <StatTile label="Temps" value={elapsedSec} unit="s" />
      </dl>

      {/* Niveau */}
      <div data-level className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Niveau de frappe : <span className={cn('font-semibold', level.color)}>{level.label}</span>
          </p>
          {nextLevel && (
            <p className="text-sm tabular-nums text-muted-foreground">
              encore {Math.max(0, nextLevel.min - wpm)} mots/min pour {nextLevel.label}
            </p>
          )}
        </div>
        {nextLevel && (
          <ProgressBar
            className="mt-3"
            value={Math.max(0, wpm - level.min)}
            max={nextLevel.min - level.min}
            label={`Progression vers le niveau ${nextLevel.label}`}
          />
        )}
      </div>

      {/* Touches à retravailler */}
      {missedKeys.length > 0 && (
        <div>
          <h4 className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
            <Keyboard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Touches à retravailler
          </h4>
          <ul className="flex flex-wrap gap-2">
            {missedKeys.map(([char, n]) => (
              <li key={char} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card py-1.5 pl-1.5 pr-3 text-sm text-muted-foreground">
                <kbd className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-border bg-muted px-2 text-base font-medium text-foreground">
                  {char === ' ' ? 'Espace' : char}
                </kbd>
                {n} faute{n > 1 ? 's' : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <WpmHistory sessions={history} currentWpm={wpm} />

      {/* Conseils */}
      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <h4 className="mb-2 text-sm font-medium text-foreground">Conseils pour progresser</h4>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          {tips.map((tip, i) => <li key={i}>{tip}</li>)}
        </ul>
      </div>

      {/* Détail */}
      <details className="group rounded-lg border border-border bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-medium text-foreground">
          Voir le détail caractère par caractère
        </summary>
        <div className="border-t border-border p-4 text-sm leading-loose break-words">
          {text.split('').map((char, i) => {
            if (i >= typed.length) return <span key={i} className="text-muted-foreground/60">{char}</span>
            return (
              <span
                key={i}
                className={typed[i] === char ? 'text-success' : 'bg-destructive/15 text-destructive underline decoration-2 underline-offset-4'}
              >
                {char}
              </span>
            )
          })}
        </div>
      </details>

      {/* Suite du parcours */}
      <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
        {onContinue && (
          <Button size="lg" onClick={onContinue}>
            Continuer : {continueLabel ?? 'étape suivante'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        <Button size="lg" variant="secondary" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Recommencer
        </Button>
        {onChangeMode && (
          <Button size="lg" variant="ghost" onClick={onChangeMode}>
            <Timer className="h-4 w-4" aria-hidden="true" />
            Changer de mode
          </Button>
        )}
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Composant principal : échauffement → texte complet → bilan
══════════════════════════════════════════════════════════════ */
export default function TypingExercise({
  text,
  timeUp,
  onComplete,
  onStart,
  onRetry,
  onChangeMode,
  onContinue,
  continueLabel,
  exerciseId,
  userId,
  layout = 'azerty',
  skipWarmup = false,
}) {
  const warmText = useMemo(() => (skipWarmup ? null : warmupFrom(text)), [text, skipWarmup])
  const [stage, setStage] = useState(warmText ? 'warmup' : 'main')
  const [warmResult, setWarmResult] = useState(null)
  const [result, setResult] = useState(null)
  const [finalTyped, setFinalTyped] = useState('')
  const [startedAt, setStartedAt] = useState(null)
  const [showKeyboard, setShowKeyboard] = useState(() => localStorage.getItem(KB_PREF) !== '0')

  const toggleKeyboard = () => {
    setShowKeyboard((v) => {
      localStorage.setItem(KB_PREF, v ? '0' : '1')
      return !v
    })
  }

  const handleMainStart = useCallback(() => {
    setStartedAt(Date.now())
    onStart?.()
  }, [onStart])

  const handleMainFinish = useCallback((res, value) => {
    setResult(res)
    setFinalTyped(value)
    setStartedAt((s) => s ?? Date.now())
    setStage('done')
    onComplete?.(res)
  }, [onComplete])

  const handleWarmFinish = useCallback((res) => {
    setWarmResult(res)
    setStage('main')
  }, [])

  return (
    <div className="space-y-5" data-typing-root>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StageStepper stage={stage} hasWarmup={!!warmText} />
        {stage !== 'done' && (
          <button
            type="button"
            onClick={toggleKeyboard}
            aria-pressed={showKeyboard}
            className="hidden min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            {showKeyboard ? 'Masquer le clavier' : 'Afficher le clavier'}
          </button>
        )}
      </div>

      {stage === 'warmup' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Échauffement, sans chrono.</span>{' '}
              Tapez les mots clés du texte pour placer vos doigts. Rien n’est enregistré à cette étape.
            </p>
            <Button variant="ghost" size="sm" onClick={() => setStage('main')} className="self-start sm:self-auto">
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Passer l’échauffement
            </Button>
          </div>
          <TypingField
            key="warmup"
            text={warmText}
            layout={layout}
            showKeyboard={showKeyboard}
            onFinish={handleWarmFinish}
            compact
          />
        </div>
      )}

      {stage === 'main' && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground" role="status">
            {warmResult ? (
              <>
                <span className="font-medium text-success">Échauffement terminé ({warmResult.accuracy} % de précision).</span>{' '}
                Place au texte complet : visez la précision avant la vitesse.
              </>
            ) : (
              <>
                <span className="font-medium text-foreground">Recopiez le texte complet.</span>{' '}
                Visez la précision avant la vitesse ; corrigez vos erreurs avec la touche Retour arrière.
              </>
            )}
          </p>
          <TypingField
            key="main"
            text={text}
            layout={layout}
            showKeyboard={showKeyboard}
            onFirstKey={handleMainStart}
            onFinish={handleMainFinish}
            forceFinish={timeUp}
          />
        </div>
      )}

      {stage === 'done' && result && (
        <TypingResults
          result={result}
          text={text}
          typed={finalTyped}
          timeUp={timeUp}
          onRetry={onRetry}
          onChangeMode={onChangeMode}
          onContinue={onContinue}
          continueLabel={continueLabel}
          exerciseId={exerciseId}
          userId={userId}
          startedAt={startedAt}
        />
      )}
    </div>
  )
}
