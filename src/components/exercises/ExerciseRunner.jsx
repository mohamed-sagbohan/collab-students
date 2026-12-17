import { useState, useRef, useCallback, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  XCircle, CheckCircle, Play, RotateCcw, ChevronRight, AlertCircle, AlertTriangle, BookOpen,
  Lightbulb, Clock, Keyboard, Check, X, ArrowRight, Target, Trophy, Timer, ListChecks,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { Skeleton } from '../Skeleton'
import { Button } from '../ui/Button'
import { ProgressBar } from '../ui/ProgressBar'
import { useCountUp } from '../../hooks/useCountUp'
import { useMoment } from '../../lib/moments'
import ExerciseTimer from '../ExerciseTimer'
import TypingExercise from './TypingExercise'
import { TARGET_ACCURACY, layoutFor } from '../../lib/keyboardLayout'

// Seuil de réussite, identique à celui du garde-fou serveur (migration 029).
const PASS_PCT = 60

/* ══════════════════════════════════════════════════════════════
   Question QCM
══════════════════════════════════════════════════════════════ */
function QuestionQCM({ question, selected, onSelect, disabled }) {
  const options = Array.isArray(question.options)
    ? question.options
    : JSON.parse(question.options ?? '[]')

  return (
    <div>
      <p className="mb-4 text-base font-medium leading-snug text-foreground">{question.question}</p>
      <div className="space-y-2">
        {options.map((opt) => {
          const isSelected = selected === opt
          return (
            <button
              key={opt}
              type="button"
              onClick={() => !disabled && onSelect(opt)}
              disabled={disabled}
              aria-pressed={isSelected}
              className={`flex min-h-11 w-full items-center rounded-lg border px-4 py-3 text-left text-base transition-colors ${
                isSelected
                  ? 'border-foreground bg-muted text-foreground'
                  : 'border-border bg-card text-foreground hover:border-muted-foreground/60'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <span
                className={`mr-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-medium ${
                  isSelected
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border text-muted-foreground'
                }`}
              >
                {String.fromCharCode(65 + options.indexOf(opt))}
              </span>
              <span className="flex-1">{opt}</span>
              {isSelected && <Check className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Question Vrai / Faux
══════════════════════════════════════════════════════════════ */
function QuestionVraiFaux({ question, selected, onSelect, disabled }) {
  return (
    <div>
      <p className="mb-5 text-base font-medium leading-snug text-foreground">{question.question}</p>
      <div className="grid grid-cols-2 gap-3">
        {['Vrai', 'Faux'].map((opt) => {
          const isSelected = selected === opt
          return (
            <button
              key={opt}
              type="button"
              onClick={() => !disabled && onSelect(opt)}
              disabled={disabled}
              aria-pressed={isSelected}
              className={`flex min-h-16 items-center justify-center gap-2 rounded-lg border text-base transition-colors ${
                isSelected
                  ? 'border-foreground bg-muted text-foreground'
                  : 'border-border bg-card text-foreground hover:border-muted-foreground/60'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {opt === 'Vrai' ? (
                <Check className="h-5 w-5" aria-hidden="true" />
              ) : (
                <X className="h-5 w-5" aria-hidden="true" />
              )}
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Résultats QCM/VF
══════════════════════════════════════════════════════════════ */
function QuizResults({ questions, qcmResult, timeUp, onRetry, onContinue, continueLabel }) {
  const scoreRef = useRef(null)
  const shownPct = useCountUp(qcmResult.score_pct)
  useMoment(scoreRef, true, (tl) => {
    tl.from('[role="progressbar"] > div', { scaleX: 0, transformOrigin: '0 50%', duration: 0.8, ease: 'power2.out' })
  })

  const resultsById = Object.fromEntries((qcmResult.results ?? []).map((r) => [r.id, r]))
  const scored = questions.map((q) => {
    const r = resultsById[q.id] ?? {}
    return {
      ...q,
      correct_answer: r.correct_answer,
      userAnswer: r.user_answer ?? null,
      isCorrect: !!r.is_correct,
      explanation: r.explanation,
    }
  })
  const correct = qcmResult.correct
  const total = qcmResult.total
  const pct = qcmResult.score_pct

  const tier = pct >= 80 ? 'success' : pct >= 50 ? 'warning' : 'destructive'
  const scoreColor = { success: 'text-success', warning: 'text-warning', destructive: 'text-destructive' }[tier]
  const verdict =
    pct >= 80
      ? 'Excellent travail. Vous maîtrisez cette leçon.'
      : pct >= PASS_PCT
        ? 'Quiz réussi. Relisez les points manqués pour aller plus loin.'
        : pct >= 50
          ? `Vous y êtes presque : il faut ${PASS_PCT} % pour réussir. Relisez les points manqués, puis réessayez.`
        : 'Relisez la leçon, puis réessayez. Vous allez y arriver.'

  return (
    <div className="space-y-6">
      {timeUp && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Temps écoulé — exercice soumis automatiquement
        </div>
      )}

      {/* Score global */}
      <div ref={scoreRef} className="border-b border-border pb-6">
        <p className="text-sm text-muted-foreground">Fiche de résultats</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className={`type-h1 tabular-nums ${scoreColor}`}>
            {/* Le décompte est visuel ; un lecteur d'écran n'entend que le score. */}
            <span aria-hidden="true">{shownPct} %</span>
            <span className="sr-only">{pct} %</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {correct} sur {total} bonne{correct > 1 ? 's' : ''} réponse{correct > 1 ? 's' : ''}
          </p>
        </div>
        <ProgressBar
          className="mt-4"
          value={pct}
          variant={tier}
          label={`Score : ${pct} %`}
        />
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{verdict}</p>
      </div>

      {/* Détail question par question */}
      <ol className="panel-list">
        {scored.map((q, i) => (
          <li key={q.id} className="py-4">
            <div className="flex items-start gap-3">
              {q.isCorrect ? (
                <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="mb-1.5 text-base font-medium leading-snug text-foreground">
                  {i + 1}. {q.question}
                </p>
                {q.userAnswer && !q.isCorrect && (
                  <p className="mb-1 text-sm text-destructive">
                    Votre réponse : <span className="font-medium">{q.userAnswer}</span>
                  </p>
                )}
                {!q.isCorrect && (
                  <p className="text-sm text-success">
                    Bonne réponse : <span className="font-medium">{q.correct_answer}</span>
                  </p>
                )}
                {!q.userAnswer && (
                  <p className="text-sm italic text-muted-foreground">Sans réponse</p>
                )}
                {!q.isCorrect && q.explanation && (
                  <div className="mt-2 flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm leading-relaxed text-muted-foreground">{q.explanation}</p>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-3 sm:flex-row">
        {onContinue && pct >= PASS_PCT && (
          <Button size="lg" onClick={onContinue}>
            Continuer : {continueLabel ?? 'étape suivante'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
        <Button size="lg" variant={onContinue && pct >= PASS_PCT ? 'secondary' : 'primary'} onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Réessayer
        </Button>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Écran d'accueil de l'exercice
══════════════════════════════════════════════════════════════ */
function formatDuration(sec) {
  if (!sec) return ''
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return [m > 0 && `${m} min`, s > 0 && `${s} s`].filter(Boolean).join(' ')
}

function ExerciseIdle({ exercise, questionCount, onStart, hideTitle }) {
  return (
    <div>
      {!hideTitle && <h3 className="type-h3">{exercise.title}</h3>}
      <p className="text-base leading-relaxed text-muted-foreground">
        Vérifiez que vous avez retenu l’essentiel. Chaque réponse est corrigée et expliquée à la fin.
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          {questionCount} question{questionCount !== 1 ? 's' : ''}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Target className="h-4 w-4" aria-hidden="true" />
          {PASS_PCT} % pour réussir
        </span>
        {exercise.duration_seconds && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {formatDuration(exercise.duration_seconds)}
          </span>
        )}
      </p>

      {exercise.duration_seconds && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Soumission automatique à la fin du temps imparti.
        </p>
      )}

      <Button size="lg" onClick={onStart} className="mt-6 w-full sm:w-auto">
        <Play className="h-4 w-4" aria-hidden="true" />
        Commencer le quiz
      </Button>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Écran d'accueil de la pratique de frappe
══════════════════════════════════════════════════════════════ */
const TYPING_STEPS = [
  { title: 'Échauffement', desc: 'Les mots clés, sans chrono' },
  { title: 'Texte complet', desc: 'Précision avant vitesse' },
  { title: 'Bilan', desc: 'Objectifs, étoiles et conseils' },
]

function TypingIdle({ exercise, text, best, onStart, hideTitle, intro }) {
  const [mode, setMode] = useState('training')
  const words = text.split(/\s+/).filter(Boolean).length
  const duration = exercise.duration_seconds

  return (
    <div>
      {!hideTitle && <h3 className="type-h3">{exercise.title}</h3>}
      <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
        {intro ?? 'Recopiez un court texte qui reprend l’essentiel de la leçon : vous mémorisez les notions clés tout en gagnant en aisance au clavier.'}
      </p>

      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          {words} mots · {text.length} caractères
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Target className="h-4 w-4" aria-hidden="true" />
          Objectif : {TARGET_ACCURACY} % de précision
        </span>
        {best > 0 && (
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
            Votre record : {best} mots/min
          </span>
        )}
      </p>

      {/* Aperçu du texte */}
      <figure className="mt-5 rounded-lg border border-border bg-muted/40 p-4">
        <figcaption className="text-sm font-medium text-foreground">Le texte à recopier</figcaption>
        <blockquote className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</blockquote>
      </figure>

      {/* Déroulé */}
      <ol className="mt-5 grid gap-2 sm:grid-cols-3" aria-label="Déroulé de l’exercice">
        {TYPING_STEPS.map((s, i) => (
          <li key={s.title} className="flex items-start gap-3 rounded-lg border border-border bg-card p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-semibold tabular-nums text-muted-foreground">
              {i + 1}
            </span>
            <span>
              <span className="block text-sm font-medium text-foreground">{s.title}</span>
              <span className="block text-sm text-muted-foreground">{s.desc}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Choix du mode */}
      <fieldset className="mt-6">
        <legend className="mb-2 text-sm font-medium text-foreground">Choisissez votre mode</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <ModeCard
            name={`mode-${exercise.id}`}
            value="training"
            checked={mode === 'training'}
            onChange={setMode}
            icon={BookOpen}
            title="Entraînement"
            badge="Conseillé pour débuter"
            desc="Sans limite de temps, à votre rythme."
          />
          {duration && (
            <ModeCard
              name={`mode-${exercise.id}`}
              value="exam"
              checked={mode === 'exam'}
              onChange={setMode}
              icon={Timer}
              title="Chrono"
              desc={`${formatDuration(duration)} pour finir. Le chrono démarre à la première touche.`}
            />
          )}
        </div>
      </fieldset>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button size="lg" onClick={() => onStart(mode === 'training')}>
          <Play className="h-4 w-4" aria-hidden="true" />
          Commencer la pratique
        </Button>
        <p className="text-sm text-muted-foreground">Votre résultat est enregistré dans les deux modes.</p>
      </div>
    </div>
  )
}

function ModeCard({ name, value, checked, onChange, icon: Icon, title, badge, desc }) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
        checked ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-muted-foreground/60'
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          checked ? 'border-primary' : 'border-border'
        }`}
        aria-hidden="true"
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">{title}</span>
          {badge && (
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-sm text-muted-foreground">{badge}</span>
          )}
        </span>
        <span className="mt-1 block text-sm leading-snug text-muted-foreground">{desc}</span>
      </span>
    </label>
  )
}

/* ══════════════════════════════════════════════════════════════
   Orchestrateur principal
══════════════════════════════════════════════════════════════ */
export default function ExerciseRunner({ exerciseId, onComplete, onContinue, continueLabel, kbType, hideTitle = false, typingIntro }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // Un nouveau résultat peut débloquer la validation de la leçon
  // (règles de la migration 029) et alimente le dashboard.
  const refreshResults = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['my-exercise-results'] })
    queryClient.invalidateQueries({ queryKey: ['my-results'] })
    queryClient.invalidateQueries({ queryKey: ['activity-streak'] })
    queryClient.invalidateQueries({ queryKey: ['wpm-dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['typing-best'] })
    queryClient.invalidateQueries({ queryKey: ['user-badges'] })
  }, [queryClient])
  const [phase, setPhase] = useState('idle')
  const [trainingMode, setTrainingMode] = useState(false)
  const [timerStarted, setTimerStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeUp, setTimeUp] = useState(false)
  const [qcmResult, setQcmResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const answersRef = useRef({})
  const submittingRef = useRef(false)
  const advanceRef = useRef(null)
  // Frappes terminées mais pas encore enregistrées (connexion coupée).
  const [unsaved, setUnsaved] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => () => clearTimeout(advanceRef.current), [])

  const { data: exercise, isLoading, isError, refetch } = useQuery({
    queryKey: ['exercise-full', exerciseId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_exercise_attempt', { p_exercise_id: exerciseId })
      if (error) throw error
      if (!data) throw new Error('Exercice introuvable')
      return {
        ...data,
        questions: (data.questions ?? []).slice().sort((a, b) => a.order_index - b.order_index),
      }
    },
  })

  const isTypingExercise = exercise?.questions?.some((q) => q.type === 'dactylographie')

  // Meilleure vitesse de l'apprenant sur cet exercice (écran d'accueil)
  const { data: bestWpm = 0 } = useQuery({
    queryKey: ['typing-best', exerciseId, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('wpm')
        .eq('exercise_id', exerciseId)
        .eq('user_id', user.id)
        .eq('result_type', 'dactylographie')
        .not('wpm', 'is', null)
        .order('wpm', { ascending: false })
        .limit(1)
      return data?.[0]?.wpm ?? 0
    },
    enabled: !!user?.id && !!isTypingExercise,
  })

  // Envoie le quiz une seule fois : la fin du temps et le dernier clic peuvent
  // tomber en même temps. En cas d'échec, les réponses restent prêtes à partir.
  const submitQuiz = useCallback(async () => {
    if (submittingRef.current) return
    submittingRef.current = true
    clearTimeout(advanceRef.current)
    setPhase('grading')
    try {
      const { data, error } = await supabase.rpc('submit_qcm_result', {
        p_exercise_id: exerciseId,
        p_answers: answersRef.current,
      })
      if (error) throw error
      if (!data) throw new Error('réponse vide')
      setQcmResult(data)
      setPhase('completed')
      refreshResults()
    } catch (err) {
      console.warn('submit_qcm_result:', err?.message ?? err)
      setPhase('failed')
    } finally {
      submittingRef.current = false
    }
  }, [exerciseId, refreshResults])

  const handleAnswer = (questionId, answer) => {
    if (!timerStarted) setTimerStarted(true)
    const updated = { ...answersRef.current, [questionId]: answer }
    answersRef.current = updated
    setAnswers({ ...updated })
  }

  const handleTimeUp = useCallback(() => {
    setTimeUp(true)
    const hasDactylo = exercise?.questions?.some((q) => q.type === 'dactylographie')
    if (!hasDactylo) submitQuiz()
  }, [exercise, submitQuiz])

  // L'index suivant part de la question affichée : deux appels pour la même
  // question mènent au même endroit, aucune n'est sautée.
  const handleNext = () => {
    const questions = exercise?.questions ?? []
    if (currentIndex < questions.length - 1) setCurrentIndex(currentIndex + 1)
    else submitQuiz()
  }

  const saveTyping = useCallback(async (rows) => {
    setSaving(true)
    try {
      const { error } = await supabase.from('exercise_results').insert(rows)
      if (error) throw error
      setUnsaved((list) => list.filter((r) => !rows.includes(r)))
      refreshResults()
    } catch (err) {
      console.warn('exercise_results insert:', err?.message ?? err)
      setUnsaved((list) => [...list.filter((r) => !rows.includes(r)), ...rows])
    } finally {
      setSaving(false)
    }
  }, [refreshResults])

  const handleTypingComplete = useCallback((result) => {
    if (user?.id) {
      saveTyping([{
        user_id: user.id,
        exercise_id: exerciseId,
        result_type: 'dactylographie',
        wpm: result.wpm,
        accuracy: result.accuracy,
        elapsed_sec: result.elapsedSec,
      }])
    }
    onComplete?.()
  }, [user?.id, exerciseId, onComplete, saveTyping])

  // Recommencer la frappe dans le même mode, sans repasser par l'accueil
  // (le chrono repart de zéro : timer et zone de frappe sont remontés).
  const restartTyping = () => {
    setTimeUp(false)
    setTimerStarted(false)
    setAttempt((a) => a + 1)
  }

  const handleRetry = () => {
    clearTimeout(advanceRef.current)
    setPhase('idle')
    setTrainingMode(false)
    setTimerStarted(false)
    setCurrentIndex(0)
    setAnswers({})
    answersRef.current = {}
    setTimeUp(false)
    setQcmResult(null)
  }

  if (isLoading) return <Skeleton className="h-52" />

  // Échec du chargement (réseau coupé, exercice retiré) : message local au
  // lieu de faire tomber toute la leçon dans l'écran d'erreur global.
  if (isError || !exercise) {
    return (
      <div role="alert" className="rounded-lg border border-border bg-card p-5 text-sm">
        <p className="font-medium text-foreground">Impossible de charger cet exercice.</p>
        <p className="mt-1 text-muted-foreground">Vérifiez votre connexion, puis réessayez. Le reste de la leçon reste accessible.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex min-h-11 items-center rounded-md border border-border px-4 font-medium text-foreground transition-colors hover:bg-muted"
        >
          Réessayer
        </button>
      </div>
    )
  }

  const questions = exercise?.questions ?? []
  const currentQuestion = questions[currentIndex]
  const isDactylo = currentQuestion?.type === 'dactylographie'

  /* ── IDLE ── */
  if (phase === 'idle') {
    if (isTypingExercise) {
      return (
        <TypingIdle
          exercise={exercise}
          text={questions.find((q) => q.type === 'dactylographie')?.correct_answer ?? ''}
          best={bestWpm}
          hideTitle={hideTitle}
          intro={typingIntro}
          onStart={(training) => { setTrainingMode(training); setPhase('running') }}
        />
      )
    }
    return (
      <ExerciseIdle
        exercise={exercise}
        questionCount={questions.length}
        hideTitle={hideTitle}
        onStart={() => { setTrainingMode(false); setPhase('running') }}
      />
    )
  }

  /* ── CORRECTION EN COURS ── */
  if (phase === 'grading') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Correction en cours…</p>
      </div>
    )
  }

  /* ── ENVOI IMPOSSIBLE ── */
  if (phase === 'failed') {
    return (
      <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-5">
        <p className="font-medium text-foreground">Vos réponses n’ont pas pu être envoyées.</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Elles sont conservées sur cette page. Vérifiez votre connexion, puis renvoyez-les.
        </p>
        <Button onClick={submitQuiz} className="mt-4">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Renvoyer mes réponses
        </Button>
      </div>
    )
  }

  /* ── RÉSULTATS QCM/VF ── */
  if (phase === 'completed') {
    return (
      <QuizResults
        questions={questions.filter((q) => q.type !== 'dactylographie')}
        qcmResult={qcmResult}
        timeUp={timeUp}
        onRetry={handleRetry}
        onContinue={onContinue}
        continueLabel={continueLabel}
      />
    )
  }

  /* ── RUNNING ── */
  return (
    <div>
      {unsaved.length > 0 && (
        <div role="alert" className="mb-6 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-foreground">
            <span className="font-medium">Votre résultat n’a pas été enregistré.</span>{' '}
            Vérifiez votre connexion, puis réessayez sans quitter cette page.
          </p>
          <Button variant="secondary" onClick={() => saveTyping(unsaved)} loading={saving} className="shrink-0">
            Enregistrer mon résultat
          </Button>
        </div>
      )}

      {/* Header : timer + progression */}
      <div className="mb-6 space-y-3">
        {/* Timer uniquement en mode examen */}
        {!trainingMode && exercise.duration_seconds && (
          <ExerciseTimer
            key={attempt}
            duration={exercise.duration_seconds}
            running={timerStarted}
            onTimeUp={handleTimeUp}
          />
        )}
        {trainingMode && (
          <div className="flex w-fit items-center gap-2 rounded-md border border-border bg-muted px-3 py-1.5 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            Mode entraînement — sans limite de temps
          </div>
        )}
        {questions.length > 1 && !isDactylo && (
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5 flex-1">
              {questions.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i < currentIndex ? 'bg-primary' : i === currentIndex ? 'bg-primary/50' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap font-medium">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>
        )}
      </div>

      {/* Question courante */}
      <div key={currentQuestion?.id}>
        {isDactylo ? (
          <TypingExercise
            key={attempt}
            text={currentQuestion.correct_answer}
            timeUp={timeUp}
            onComplete={handleTypingComplete}
            onStart={() => setTimerStarted(true)}
            onRetry={restartTyping}
            onChangeMode={exercise.duration_seconds ? handleRetry : undefined}
            onContinue={onContinue}
            continueLabel={continueLabel}
            exerciseId={exerciseId}
            userId={user?.id}
            layout={layoutFor(kbType)}
            skipWarmup={attempt > 0}
          />
        ) : currentQuestion?.type === 'qcm' ? (
          <div>
            <p className="mb-2 text-sm text-muted-foreground">
              Question à choix multiple
            </p>
            <QuestionQCM
              question={currentQuestion}
              selected={answers[currentQuestion.id]}
              onSelect={(ans) => handleAnswer(currentQuestion.id, ans)}
              disabled={timeUp}
            />
            <Button
              size="lg"
              onClick={handleNext}
              disabled={!answers[currentQuestion.id]}
              className="mt-5 w-full"
            >
              {currentIndex === questions.length - 1 ? 'Terminer' : 'Question suivante'}
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        ) : currentQuestion?.type === 'vrai_faux' ? (
          <div>
            <p className="mb-2 text-sm text-muted-foreground">
              Vrai ou faux
            </p>
            <QuestionVraiFaux
              question={currentQuestion}
              selected={answers[currentQuestion.id]}
              onSelect={(ans) => {
                handleAnswer(currentQuestion.id, ans)
                clearTimeout(advanceRef.current)
                advanceRef.current = setTimeout(handleNext, 400)
              }}
              disabled={timeUp}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
