import { useState, useRef, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { XCircle, CheckCircle, Play, RotateCcw, ChevronRight, AlertCircle, AlertTriangle, BookOpen, Lightbulb, Clock, Keyboard, Check, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { Skeleton } from '../Skeleton'
import { Button } from '../ui/Button'
import { useToast } from '../ui/Toast'
import { ProgressBar } from '../ui/ProgressBar'
import ExerciseTimer from '../ExerciseTimer'
import TypingExercise from './TypingExercise'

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
function QuizResults({ questions, qcmResult, timeUp, onRetry }) {
  if (!qcmResult) return <Skeleton className="h-52" />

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
      : pct >= 50
        ? 'C’est en bonne voie. Relisez les points manqués, puis réessayez.'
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
      <div className="border-b border-border pb-6">
        <p className="text-sm text-muted-foreground">Fiche de résultats</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className={`type-h1 tabular-nums ${scoreColor}`}>{pct} %</p>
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
      <ol className="divide-y divide-border border-b border-border">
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

      <Button size="lg" onClick={onRetry} className="w-full sm:w-auto">
        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Réessayer
      </Button>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Écran d'accueil de l'exercice
══════════════════════════════════════════════════════════════ */
function ExerciseIdle({ exercise, questionCount, onStart, onStartTraining }) {
  const hasDactylo = exercise.questions?.some((q) => q.type === 'dactylographie')

  return (
    <div>
      <h3 className="text-lg font-medium text-foreground">{exercise.title}</h3>
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>
          {questionCount} question{questionCount !== 1 ? 's' : ''}
        </span>
        {exercise.duration_seconds && (
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden="true" />
            {Math.floor(exercise.duration_seconds / 60) > 0
              ? `${Math.floor(exercise.duration_seconds / 60)} min`
              : ''}{' '}
            {exercise.duration_seconds % 60 > 0 ? `${exercise.duration_seconds % 60} sec` : ''}
          </span>
        )}
        {hasDactylo && (
          <span className="flex items-center gap-1.5">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            Exercice de frappe
          </span>
        )}
      </p>

      {exercise.duration_seconds && !hasDactylo && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Soumission automatique à la fin du temps imparti.
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={onStart}>
          <Play className="h-4 w-4" aria-hidden="true" />
          {hasDactylo ? 'Mode examen' : 'Commencer l’exercice'}
        </Button>
        {hasDactylo && (
          <Button size="lg" variant="secondary" onClick={onStartTraining}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Mode entraînement
          </Button>
        )}
      </div>

      {hasDactylo && (
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
          Mode entraînement : sans chronomètre, à votre rythme. Résultats et progression enregistrés dans les deux modes.
        </p>
      )}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Orchestrateur principal
══════════════════════════════════════════════════════════════ */
export default function ExerciseRunner({ exerciseId, onComplete }) {
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  // Un nouveau résultat peut débloquer la validation de la leçon
  // (règles de la migration 029) et alimente le dashboard.
  const refreshResults = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['my-exercise-results'] })
    queryClient.invalidateQueries({ queryKey: ['activity-streak'] })
    queryClient.invalidateQueries({ queryKey: ['wpm-dashboard'] })
  }, [queryClient])
  const [phase, setPhase] = useState('idle')
  const [trainingMode, setTrainingMode] = useState(false)
  const [timerStarted, setTimerStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [timeUp, setTimeUp] = useState(false)
  const [qcmResult, setQcmResult] = useState(null)
  const answersRef = useRef({})

  const { data: exercise, isLoading } = useQuery({
    queryKey: ['exercise-full', exerciseId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_exercise_attempt', { p_exercise_id: exerciseId })
      if (error) throw error
      return {
        ...data,
        questions: (data.questions ?? []).slice().sort((a, b) => a.order_index - b.order_index),
      }
    },
  })

  const submitQcm = useCallback(async (finalAnswers) => {
    if (!user?.id) return
    const qcmQuestions = exercise?.questions?.filter((q) => q.type !== 'dactylographie') ?? []
    if (qcmQuestions.length === 0) return
    const { data, error } = await supabase.rpc('submit_qcm_result', {
      p_exercise_id: exerciseId,
      p_answers: finalAnswers,
    })
    if (error) {
      console.warn('submit_qcm_result:', error.message)
      toast.error("Impossible d'enregistrer vos réponses. Vérifiez votre connexion et réessayez.")
      return
    }
    setQcmResult(data)
    refreshResults()
  }, [user?.id, exerciseId, exercise?.questions, toast, refreshResults])

  const handleAnswer = (questionId, answer) => {
    if (!timerStarted) setTimerStarted(true)
    const updated = { ...answersRef.current, [questionId]: answer }
    answersRef.current = updated
    setAnswers({ ...updated })
  }

  const handleTimeUp = useCallback(() => {
    setTimeUp(true)
    const hasDactylo = exercise?.questions?.some((q) => q.type === 'dactylographie')
    if (!hasDactylo) {
      setPhase('grading')
      submitQcm(answersRef.current).finally(() => setPhase('completed'))
    }
  }, [exercise, submitQcm])

  const handleNext = async () => {
    const questions = exercise?.questions ?? []
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1)
    } else {
      setPhase('grading')
      await submitQcm(answersRef.current)
      setPhase('completed')
    }
  }

  const handleTypingComplete = useCallback((result) => {
    if (user?.id) {
      supabase.from('exercise_results').insert({
        user_id: user.id,
        exercise_id: exerciseId,
        result_type: 'dactylographie',
        wpm: result.wpm,
        accuracy: result.accuracy,
        elapsed_sec: result.elapsedSec,
      }).then(({ error }) => {
        if (error) {
          console.warn('exercise_results insert:', error.message)
          toast.error("Votre résultat n'a pas pu être enregistré. Vérifiez votre connexion.")
        } else {
          refreshResults()
        }
      }).catch((err) => {
        console.warn('exercise_results insert:', err?.message ?? err)
        toast.error("Votre résultat n'a pas pu être enregistré. Vérifiez votre connexion.")
      })
    }
    onComplete?.()
  }, [user?.id, exerciseId, onComplete, toast, refreshResults])

  const handleRetry = () => {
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

  const questions = exercise?.questions ?? []
  const currentQuestion = questions[currentIndex]
  const isDactylo = currentQuestion?.type === 'dactylographie'

  /* ── IDLE ── */
  if (phase === 'idle') {
    return (
      <ExerciseIdle
        exercise={exercise}
        questionCount={questions.length}
        onStart={() => { setTrainingMode(false); setPhase('running') }}
        onStartTraining={() => { setTrainingMode(true); setPhase('running') }}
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

  /* ── RÉSULTATS QCM/VF ── */
  if (phase === 'completed') {
    return (
      <QuizResults
        questions={questions.filter((q) => q.type !== 'dactylographie')}
        qcmResult={qcmResult}
        timeUp={timeUp}
        onRetry={handleRetry}
      />
    )
  }

  /* ── RUNNING ── */
  return (
    <div>
      {/* Header : timer + progression */}
      <div className="mb-6 space-y-3">
        {/* Timer uniquement en mode examen */}
        {!trainingMode && exercise.duration_seconds && (
          <ExerciseTimer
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
          <div>
            <p className="mb-1 text-sm text-muted-foreground">
              Exercice de dactylographie
            </p>
            <p className="mb-4 text-base font-medium text-foreground">{currentQuestion.question}</p>
            <TypingExercise
              text={currentQuestion.correct_answer}
              timeUp={timeUp}
              onComplete={handleTypingComplete}
              onStart={() => setTimerStarted(true)}
              exerciseId={exerciseId}
              userId={user?.id}
            />
          </div>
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
                setTimeout(handleNext, 400)
              }}
              disabled={timeUp}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}
