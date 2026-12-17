import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { CheckCircle, ArrowLeft, ArrowRight, Clock, HelpCircle, Lock, Check, Circle, Flag } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { sanitizeLessonHtml } from '../../lib/sanitizeHtml'
import { injectHeadingIds, extractHeadings, readingTimeMinutes } from '../../lib/lessonContent'
import { Skeleton } from '../../components/Skeleton'
import { Button, buttonVariants } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { useChatWidget } from '../../components/chat/ChatWidget'
import ExerciseRunner from '../../components/exercises/ExerciseRunner'
import { useKeyboardType, KeyboardPicker, KeyboardCheatSheet } from '../../components/KeyboardSetup'
import Scene3D from '../../components/three/Scene3D'
import LessonComments from '../../components/LessonComments'
import { cn } from '../../lib/utils'
import { useMoment } from '../../lib/moments'
import { STROKE_HIDDEN } from '../../lib/strokeHidden'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { queryWithDifficulty, isWorkshopExercise } from '../../lib/workshop'

const isTypingEx = (ex) => ex.questions?.some((q) => q.type === 'dactylographie')

// Titre affiché dans la carte d'étape : les titres génériques sont remplacés
// par une consigne, les titres spécifiques (« Niveau 1 — … ») sont gardés.
function stepTitle(ex) {
  if (isTypingEx(ex)) {
    return /^(pratique de frappe|exercice de dactylographie)/i.test(ex.title)
      ? 'Recopiez l’essentiel de la leçon'
      : ex.title
  }
  return /^quiz\b/i.test(ex.title) ? 'Testez vos connaissances' : ex.title
}

const CONTINUE_LABELS = {
  typing: 'pratique de frappe',
  quiz: 'passer au quiz',
  validation: 'valider la leçon',
}

function StepDot({ n, done, active }) {
  return (
    <span
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums',
        done && 'border-success bg-success text-success-foreground',
        !done && active && 'border-primary bg-primary text-primary-foreground',
        !done && !active && 'border-border bg-card text-muted-foreground'
      )}
      aria-hidden="true"
    >
      {done ? <Check className="h-4 w-4" /> : n}
    </span>
  )
}

function StepStatus({ done, active }) {
  if (done) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-success/40 bg-success/5 px-2 py-1 text-sm font-medium text-success">
        <Check className="h-4 w-4" aria-hidden="true" /> Terminé
      </span>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-sm',
        active ? 'border-primary/40 bg-primary/5 font-medium text-primary' : 'border-border text-muted-foreground'
      )}
    >
      <Circle className="h-3.5 w-3.5" aria-hidden="true" /> {active ? 'À faire maintenant' : 'À faire'}
    </span>
  )
}

export default function LessonReader() {
  const { courseId, lessonId } = useParams()
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const chat = useChatWidget()
  const [kbType, selectKb, resetKb] = useKeyboardType()
  const [readProgress, setReadProgress] = useState(0)
  const [readDone, setReadDone] = useState(false)
  const readEndRef = useRef(null)
  const validationRef = useRef(null)
  // Vrai seulement si la leçon vient d'être validée ici (pas à la relecture).
  const [justCompleted, setJustCompleted] = useState(false)

  useEffect(() => {
    // Repart en haut de page quand on change de leçon (nav précédente/suivante)
    window.scrollTo({ top: 0, behavior: 'instant' })
    setReadDone(false)
    const onScroll = () => {
      const el = document.documentElement
      const scrollable = el.scrollHeight - el.clientHeight
      setReadProgress(scrollable > 0 ? Math.min(100, (el.scrollTop / scrollable) * 100) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [lessonId])

  const { data: lesson, isLoading, error } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: async () => {
      const { data, error } = await queryWithDifficulty((withDifficulty) =>
        supabase
          .from('lessons')
          .select(`id, title, content, exercises(id, title, ${withDifficulty ? 'difficulty, ' : ''}questions(type))`)
          .eq('id', lessonId)
          .single()
      )
      if (error) throw error
      // Les exercices de l'atelier du cours ne font pas partie de la leçon.
      return { ...data, exercises: (data.exercises ?? []).filter((ex) => !isWorkshopExercise(ex)) }
    },
  })

  const { data: progress } = useQuery({
    queryKey: ['progress', user?.id, lessonId],
    queryFn: async () => {
      const { data } = await supabase
        .from('progress')
        .select('completed')
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId)
        .maybeSingle()
      return data
    },
    enabled: !!user,
  })

  // Leçons sœurs pour la navigation précédente/suivante — même clé et même
  // requête que CourseDetail : servie depuis le cache React Query quand on
  // arrive depuis la page du cours.
  const { data: course, isPending: coursePending } = useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, description, fiche_content, youtube_videos, sequential, level, duration_min, lessons(id, title, order_index)')
        .eq('id', courseId)
        .single()
      if (error) throw error
      return {
        ...data,
        lessons: data.lessons?.sort((a, b) => a.order_index - b.order_index),
      }
    },
  })

  // Progression sur tout le cours (même clé/requête que CourseDetail :
  // servie depuis le cache) — sert au verrouillage séquentiel.
  const { data: courseProgress = [], isSuccess: progressKnown, isPending: progressPending } = useQuery({
    queryKey: ['course-progress', user?.id, courseId],
    queryFn: async () => {
      const lessonIds = course?.lessons?.map((l) => l.id) ?? []
      if (!lessonIds.length) return []
      const { data, error } = await supabase
        .from('progress')
        .select('lesson_id, completed, completed_at')
        .eq('user_id', user.id)
        .in('lesson_id', lessonIds)
      if (error) throw error
      return data ?? []
    },
    enabled: !!user && !!course,
  })

  // Mes résultats sur les exercices de la leçon — mêmes règles que le
  // trigger serveur (migration 029) : quiz >= 60 %, dactylo faite.
  const { data: myResults = [] } = useQuery({
    queryKey: ['my-exercise-results', user?.id, lessonId],
    queryFn: async () => {
      const ids = lesson?.exercises?.map((e) => e.id) ?? []
      if (!ids.length) return []
      const { data } = await supabase
        .from('exercise_results')
        .select('exercise_id, result_type, score_pct')
        .eq('user_id', user.id)
        .in('exercise_id', ids)
      return data ?? []
    },
    enabled: !!user && !!lesson?.exercises?.length,
  })

  const siblings = course?.lessons ?? []
  const lessonIndex = siblings.findIndex((l) => l.id === lessonId)
  const prevLesson = lessonIndex > 0 ? siblings[lessonIndex - 1] : null
  const nextLesson = lessonIndex >= 0 && lessonIndex < siblings.length - 1 ? siblings[lessonIndex + 1] : null

  // HTML sanitizé + ids d'ancres pour le sommaire, temps de lecture estimé
  const html = useMemo(() => injectHeadingIds(sanitizeLessonHtml(lesson?.content)), [lesson?.content])
  const headings = useMemo(() => extractHeadings(html), [html])
  const readMinutes = useMemo(() => readingTimeMinutes(html), [html])

  const markComplete = useMutation({
    mutationFn: async () => {
      // Clé (apprenant, leçon) : revalider depuis un autre onglet met la ligne
      // à jour au lieu d'échouer sur un doublon.
      const { error } = await supabase.from('progress').upsert({
        user_id: user.id,
        lesson_id: lessonId,
        completed: true,
        completed_at: new Date().toISOString(),
      }, { onConflict: 'user_id,lesson_id' })
      if (error) throw error
    },
    onSuccess: () => {
      setJustCompleted(true)
      queryClient.invalidateQueries({ queryKey: ['progress'] })
      queryClient.invalidateQueries({ queryKey: ['progress-stats'] })
      queryClient.invalidateQueries({ queryKey: ['course-progress'] })
      queryClient.invalidateQueries({ queryKey: ['my-course-progress'] })
      queryClient.invalidateQueries({ queryKey: ['last-activity'] })
      queryClient.invalidateQueries({ queryKey: ['activity-streak'] })
      // Valider une leçon peut débloquer un badge (trigger de la migration 008).
      queryClient.invalidateQueries({ queryKey: ['user-badges'] })
    },
    onError: (err) => {
      // Le trigger serveur (migration 029) est la vérité : on traduit ses refus.
      const msg = err?.message ?? ''
      if (msg.includes('QUIZ_REQUIS')) {
        toast.error('Réussissez le quiz de la leçon (60 % minimum) pour la valider.')
      } else if (msg.includes('DACTYLO_REQUISE')) {
        toast.error("Terminez l'exercice de frappe pour valider la leçon.")
      } else if (msg.includes('ORDRE_REQUIS')) {
        toast.error("Terminez d'abord les leçons précédentes de ce cours.")
      } else {
        toast.error("Impossible d'enregistrer votre progression. Vérifiez votre connexion et réessayez.")
      }
    },
  })

  // Vérifie si la leçon contient au moins un exercice de dactylographie
  const hasDactylo = lesson?.exercises?.some((ex) =>
    ex.questions?.some((q) => q.type === 'dactylographie')
  )
  const hasQuiz = lesson?.exercises?.some((ex) =>
    ex.questions?.some((q) => q.type === 'qcm' || q.type === 'vrai_faux')
  )

  // Éligibilité à la validation — miroir exact du trigger serveur.
  const quizPassed = !hasQuiz || myResults.some((r) => r.result_type === 'qcm' && r.score_pct >= 60)
  const dactyloDone = !hasDactylo || myResults.some((r) => r.result_type === 'dactylographie')
  const canComplete = quizPassed && dactyloDone
  const missingSteps = [
    !quizPassed && 'réussir le quiz (60 % minimum)',
    !dactyloDone && "terminer l'exercice de frappe",
  ].filter(Boolean)

  // Verrouillage séquentiel : la première leçon non terminée est accessible,
  // les suivantes attendent leur tour.
  const doneSet = new Set(courseProgress.filter((p) => p.completed).map((p) => p.lesson_id))
  const firstTodoIndex = siblings.findIndex((l) => !doneSet.has(l.id))
  const followsOrder = !!course?.sequential && profile?.role === 'apprenante'
  // Tant que la progression n'est pas connue, on n'affiche ni la leçon ni le
  // verrou ; si elle ne charge pas, le serveur reste le garde-fou.
  const lockPending = coursePending || (followsOrder && progressPending)
  const isLocked =
    followsOrder &&
    progressKnown &&
    firstTodoIndex !== -1 &&
    lessonIndex > firstTodoIndex

  // ── Parcours de la leçon : lire → pratiquer (frappe puis quiz) → valider ──
  const exercises = useMemo(() => {
    const list = lesson?.exercises ?? []
    return [...list].sort((a, b) => Number(isTypingEx(b)) - Number(isTypingEx(a)))
  }, [lesson?.exercises])

  const steps = [
    {
      id: 'etape-lecture',
      kind: 'reading',
      label: 'Lire la leçon',
      done: readDone || !!progress?.completed || myResults.length > 0,
    },
    ...exercises.map((ex) => {
      const typing = isTypingEx(ex)
      return {
        id: `etape-${ex.id}`,
        kind: typing ? 'typing' : 'quiz',
        label: typing ? 'Pratique de frappe' : 'Quiz',
        ex,
        done: typing
          ? myResults.some((r) => r.exercise_id === ex.id && r.result_type === 'dactylographie')
          : myResults.some((r) => r.exercise_id === ex.id && r.result_type === 'qcm' && r.score_pct >= 60),
      }
    }),
    { id: 'etape-validation', kind: 'validation', label: 'Valider la leçon', done: !!progress?.completed },
  ]
  const activeStep = steps.findIndex((st) => !st.done)

  // Leçons terminées dans ce cours, celle-ci comprise dès sa validation.
  const courseDone = new Set(siblings.filter((l) => doneSet.has(l.id)).map((l) => l.id))
  if (progress?.completed && lessonIndex >= 0) courseDone.add(lessonId)

  const celebrate = justCompleted && !!progress?.completed
  useMoment(validationRef, celebrate, (tl) => {
    tl.from('[data-dot]', { scale: 0.6, duration: 0.45, ease: 'back.out(2.5)' }, 0)
      .fromTo('[data-dot] svg path', STROKE_HIDDEN, { strokeDashoffset: 0, duration: 0.35, ease: 'power1.out' }, 0.15)
      .from('[data-course-progress] [role="progressbar"] > div', {
        scaleX: (courseDone.size - 1) / Math.max(1, courseDone.size),
        transformOrigin: '0 50%',
        duration: 0.7,
        ease: 'power2.inOut',
      }, 0.4)
      .from('[data-next]', { opacity: 0, y: 8, duration: 0.35, ease: 'power2.out' }, 0.8)
  })
  useEffect(() => {
    // Le bouton cliqué vient de disparaître : le focus passe au titre, ce qui
    // annonce aussi la réussite aux lecteurs d'écran.
    if (celebrate) validationRef.current?.querySelector('[data-step-title]')?.focus({ preventScroll: true })
  }, [celebrate])

  const goToStep = useCallback((id) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.querySelector('[data-step-title]')?.focus({ preventScroll: true })
  }, [])

  // La lecture compte comme faite quand la fin de l'article a été vue.
  useEffect(() => {
    const el = readEndRef.current
    if (!el || readDone) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setReadDone(true)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [readDone, lesson?.id, isLocked, isLoading, lockPending])

  if (isLoading || (lockPending && !error)) {
    return (
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-6 h-8 w-2/3" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <h1 className="type-h2">Leçon introuvable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Cette leçon n’existe plus ou n’est pas publiée.
        </p>
        <Link
          to={`/cours/${courseId}`}
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-5')}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour au cours
        </Link>
      </div>
    )
  }

  // Cours séquentiel : cette leçon n'est pas encore débloquée.
  if (isLocked) {
    const firstTodo = siblings[firstTodoIndex]
    return (
      <div className="mx-auto max-w-md py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-muted">
          <Lock className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        </span>
        <h1 className="type-h2 mt-5">Leçon verrouillée</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Ce cours se suit dans l’ordre. Terminez d’abord la leçon
          {' '}<span className="font-medium text-foreground">« {firstTodo.title} »</span> pour débloquer celle-ci.
        </p>
        <Link
          to={`/cours/${courseId}/lecons/${firstTodo.id}`}
          className={cn(buttonVariants({ variant: 'primary' }), 'mt-6')}
        >
          Reprendre là où j’en suis
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  return (
    <div className="xl:mx-auto xl:grid xl:max-w-[61rem] xl:grid-cols-[minmax(0,48rem)_13rem] xl:justify-center xl:gap-10">
      {/* Barre de progression de lecture */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(readProgress)}
        aria-label="Progression de lecture"
        className="pointer-events-none fixed left-0 right-0 top-14 z-30 h-0.5 bg-transparent sm:top-16"
      >
        <div
          className="h-full bg-primary transition-[width] duration-150 ease-out motion-reduce:transition-none"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="min-w-0">
        <Link
          to={`/cours/${courseId}`}
          className="group inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          Retour au cours
        </Link>

        {/* ── En-tête ───────────────────────────────────────────── */}
        <header className="mt-2 border-b border-border pb-8">
          <div className="flex items-center justify-between gap-6">
          <div className="min-w-0">
          {course?.title && (
            <p className="text-sm font-medium text-muted-foreground">{course.title}</p>
          )}
          <h1 className="type-h1 mt-2">{lesson?.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Environ {readMinutes} min de lecture
            </span>
            {lessonIndex >= 0 && siblings.length > 0 && (
              <span className="tabular-nums">
                Leçon {lessonIndex + 1} sur {siblings.length}
              </span>
            )}
            {progress?.completed && (
              <span className="inline-flex items-center gap-2 text-success">
                <CheckCircle className="h-4 w-4" aria-hidden="true" />
                Terminée
              </span>
            )}
          </p>
          </div>
          <Scene3D name="keys" eager className="-my-2 hidden w-44 shrink-0 sm:block md:w-52" />
          </div>

          {/* Parcours de la leçon */}
          <nav aria-label="Parcours de la leçon" className="mt-6">
            <ol className="grid grid-cols-2 gap-2 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
              {steps.map((st, i) => {
                const active = i === activeStep
                return (
                  <li key={st.id}>
                    <a
                      href={`#${st.id}`}
                      onClick={(e) => { e.preventDefault(); goToStep(st.id) }}
                      aria-current={active ? 'step' : undefined}
                      className={cn(
                        'flex h-full min-h-11 items-center gap-3 rounded-lg border p-3 transition-colors',
                        active ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-muted-foreground/60'
                      )}
                    >
                      <StepDot n={i + 1} done={st.done} active={active} />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-tight text-foreground">{st.label}</span>
                        <span className={cn('mt-0.5 block text-sm leading-tight', st.done ? 'text-success' : active ? 'text-primary' : 'text-muted-foreground')}>
                          {st.done ? 'Terminé' : active ? 'En cours' : 'À venir'}
                        </span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>
        </header>

        {/* ── Étape 1 : contenu de la leçon ─────────────────────── */}
        <article id="etape-lecture" className="mt-8 max-w-[68ch] scroll-mt-24">
          <div className="lesson-content" dangerouslySetInnerHTML={{ __html: html }} />
        </article>

        {/* Fin de lecture → passage à la pratique */}
        <div
          ref={readEndRef}
          className="mt-10 flex flex-col gap-4 rounded-lg border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <StepDot n={1} done active={false} />
            <div>
              <p className="text-sm font-medium text-foreground">Lecture terminée</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Étape suivante : {steps[1]?.label.toLowerCase()}.
              </p>
            </div>
          </div>
          {steps[1] && (
            <Button variant="secondary" onClick={() => goToStep(steps[1].id)} className="w-full shrink-0 sm:w-auto">
              {steps[1].kind === 'validation' ? 'Valider la leçon' : 'Passer à la pratique'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* ── Étapes de pratique ───────────────────────────────── */}
        {exercises.length > 0 && (
          <section aria-labelledby="pratique" className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
              <h2 id="pratique" className="type-h2">Mettre en pratique</h2>
              <p className="text-sm text-muted-foreground">
                {exercises.length} étape{exercises.length > 1 ? 's' : ''}
              </p>
            </div>

            <div className="mt-5 space-y-6">
              {steps.map((st, i) => {
                if (!st.ex) return null
                const next = steps[i + 1]
                const active = i === activeStep
                return (
                  <section
                    key={st.id}
                    id={st.id}
                    aria-labelledby={`${st.id}-titre`}
                    className={cn(
                      'scroll-mt-24 rounded-lg border bg-card p-5 sm:p-6',
                      active ? 'border-primary/50' : 'border-border'
                    )}
                  >
                    <div className="mb-5 flex items-start gap-4 border-b border-border pb-4">
                      <StepDot n={i + 1} done={st.done} active={active} />
                      <div className="min-w-0 flex-1">
                        <p className="eyebrow">Étape {i + 1} · {st.label}</p>
                        <h3
                          id={`${st.id}-titre`}
                          data-step-title
                          tabIndex={-1}
                          className="type-h3 mt-1 outline-none"
                        >
                          {stepTitle(st.ex)}
                        </h3>
                      </div>
                      <div className="hidden sm:block">
                        <StepStatus done={st.done} active={active} />
                      </div>
                    </div>

                    {st.kind === 'typing' && !kbType ? (
                      <KeyboardPicker onSelect={selectKb} />
                    ) : (
                      <ExerciseRunner
                        exerciseId={st.ex.id}
                        hideTitle
                        kbType={kbType}
                        onContinue={next ? () => goToStep(next.id) : undefined}
                        continueLabel={next ? CONTINUE_LABELS[next.kind] : undefined}
                      />
                    )}

                    {st.kind === 'typing' && kbType && (
                      <div className="mt-6">
                        <KeyboardCheatSheet type={kbType} onReset={resetKb} defaultOpen={false} />
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </section>
        )}

        {/* ── Dernière étape : validation ──────────────────────── */}
        <section
          ref={validationRef}
          id="etape-validation"
          aria-labelledby="etape-validation-titre"
          className={cn(
            'mt-6 scroll-mt-24 rounded-lg border p-5 sm:p-6',
            progress?.completed ? 'border-success/40 bg-success/5' : 'border-border bg-card'
          )}
        >
          <div className="flex items-start gap-4">
            <span data-dot className="shrink-0">
              <StepDot n={steps.length} done={!!progress?.completed} active={activeStep === steps.length - 1} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Étape {steps.length} · Validation</p>
              <h3
                id="etape-validation-titre"
                data-step-title
                tabIndex={-1}
                className="type-h3 mt-1 outline-none"
              >
                {progress?.completed ? 'Leçon terminée, bravo !' : 'Validez la leçon'}
              </h3>

              {progress?.completed ? (
                <>
                  <p className="mt-1 text-base leading-relaxed text-muted-foreground">
                    Votre progression est enregistrée.
                    {nextLesson ? ' La suite vous attend.' : ' C’était la dernière leçon de ce cours.'}
                  </p>
                  {siblings.length > 0 && (
                    <div data-course-progress className="mt-4 max-w-sm">
                      <p className="text-sm tabular-nums text-foreground">
                        {courseDone.size} leçon{courseDone.size > 1 ? 's' : ''} sur {siblings.length} dans ce cours
                      </p>
                      <ProgressBar
                        className="mt-2"
                        value={courseDone.size}
                        max={siblings.length}
                        variant="success"
                        label="Progression dans le cours"
                      />
                    </div>
                  )}
                  <div data-next className="mt-5 flex flex-col gap-3 sm:flex-row">
                    {nextLesson ? (
                      <Link
                        to={`/cours/${courseId}/lecons/${nextLesson.id}`}
                        className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'h-auto min-h-12 whitespace-normal py-3 text-left')}
                      >
                        <span>Leçon suivante : {nextLesson.title}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <Link to={`/cours/${courseId}`} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                        <Flag className="h-4 w-4" aria-hidden="true" />
                        Voir le bilan du cours
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <ul className="mt-3 space-y-2">
                    {steps.slice(0, -1).map((st) => (
                      <li key={st.id} className="flex items-center gap-2 text-sm">
                        {st.done
                          ? <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                          : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                        <span className={st.done ? 'text-foreground' : 'text-muted-foreground'}>
                          {st.kind === 'quiz' ? 'Réussir le quiz (60 % minimum)' : st.kind === 'typing' ? 'Terminer la pratique de frappe' : st.label}
                          <span className="sr-only">{st.done ? ' : fait' : ' : à faire'}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    size="lg"
                    onClick={() => markComplete.mutate()}
                    loading={markComplete.isPending}
                    disabled={!canComplete}
                    className="mt-5 w-full sm:w-auto"
                  >
                    {!markComplete.isPending &&
                      (canComplete
                        ? <CheckCircle className="h-4 w-4" aria-hidden="true" />
                        : <Lock className="h-4 w-4" aria-hidden="true" />)}
                    {markComplete.isPending ? 'Enregistrement…' : 'Marquer la leçon comme terminée'}
                  </Button>
                  {!canComplete && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Pour valider : {missingSteps.join(' et ')}.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── Besoin d'aide ─────────────────────────────────────── */}
        {profile?.role === 'apprenante' && chat && (
          <div className="mt-6">
            <Button
              variant="secondary"
              onClick={() => chat.openChat({ lesson: { id: lessonId, title: lesson?.title } })}
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              Je n’ai pas compris, poser une question
            </Button>
          </div>
        )}

        {/* ── Navigation entre leçons ───────────────────────────── */}
        {(prevLesson || nextLesson) && (
          <nav
            aria-label="Navigation entre les leçons"
            className="mt-10 flex items-start justify-between gap-6 border-t border-border pt-5"
          >
            {prevLesson ? (
              <Link
                to={`/cours/${courseId}/lecons/${prevLesson.id}`}
                className="group flex min-w-0 flex-1 flex-col justify-center"
              >
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowLeft
                    className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                  Leçon précédente
                </span>
                <span className="mt-1 truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {prevLesson.title}
                </span>
              </Link>
            ) : (
              <span aria-hidden="true" />
            )}
            {nextLesson && (
              <Link
                to={`/cours/${courseId}/lecons/${nextLesson.id}`}
                className="group flex min-w-0 flex-1 flex-col justify-center text-right"
              >
                <span className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
                  Leçon suivante
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {nextLesson.title}
                </span>
              </Link>
            )}
          </nav>
        )}

        {/* ── Commentaires ──────────────────────────────────────── */}
        <div className="mt-10 border-t border-border pt-8">
          <LessonComments lessonId={lessonId} />
        </div>
      </div>

      {/* ── Sommaire (desktop large) ────────────────────────────── */}
      {headings.length > 1 && (
        <aside className="hidden xl:block">
          <nav aria-label="Sommaire de la leçon" className="sticky top-24">
            <p className="mb-3 text-xs font-medium text-muted-foreground">Sommaire</p>
            <ul className="border-l border-border">
              {headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={cn(
                      '-ml-px flex min-h-11 items-center border-l-2 border-transparent py-1.5 pr-2 text-sm leading-snug text-muted-foreground transition-colors hover:border-primary hover:text-foreground',
                      h.level === 2 ? 'pl-3' : 'pl-6'
                    )}
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      )}
    </div>
  )
}
