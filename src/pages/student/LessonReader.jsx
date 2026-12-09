import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { CheckCircle, ArrowLeft, ArrowRight, Clock, HelpCircle, Lock } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { sanitizeLessonHtml } from '../../lib/sanitizeHtml'
import { injectHeadingIds, extractHeadings, readingTimeMinutes } from '../../lib/lessonContent'
import { Skeleton } from '../../components/Skeleton'
import { Button, buttonVariants } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { useChatWidget } from '../../components/chat/ChatWidget'
import ExerciseRunner from '../../components/exercises/ExerciseRunner'
import { useKeyboardType, KeyboardSelector, KeyboardCheatSheet } from '../../components/KeyboardSetup'
import LessonComments from '../../components/LessonComments'
import { cn } from '../../lib/utils'

export default function LessonReader() {
  const { courseId, lessonId } = useParams()
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const chat = useChatWidget()
  const [kbType, selectKb, resetKb] = useKeyboardType()
  const [readProgress, setReadProgress] = useState(0)

  useEffect(() => {
    // Repart en haut de page quand on change de leçon (nav précédente/suivante)
    window.scrollTo({ top: 0, behavior: 'instant' })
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
      const { data, error } = await supabase
        .from('lessons')
        .select('id, title, content, exercises(id, title, questions(type))')
        .eq('id', lessonId)
        .single()
      if (error) throw error
      return data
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
  const { data: course } = useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, description, fiche_content, youtube_videos, sequential, lessons(id, title, order_index)')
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
  const { data: courseProgress = [] } = useQuery({
    queryKey: ['course-progress', user?.id, courseId],
    queryFn: async () => {
      const lessonIds = course?.lessons?.map((l) => l.id) ?? []
      if (!lessonIds.length) return []
      const { data } = await supabase
        .from('progress')
        .select('lesson_id, completed, completed_at')
        .eq('user_id', user.id)
        .in('lesson_id', lessonIds)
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
      const { error } = await supabase.from('progress').upsert({
        user_id: user.id,
        lesson_id: lessonId,
        completed: true,
        completed_at: new Date().toISOString(),
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress'] })
      queryClient.invalidateQueries({ queryKey: ['progress-stats'] })
      queryClient.invalidateQueries({ queryKey: ['course-progress'] })
      queryClient.invalidateQueries({ queryKey: ['my-course-progress'] })
      queryClient.invalidateQueries({ queryKey: ['last-activity'] })
      queryClient.invalidateQueries({ queryKey: ['activity-streak'] })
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
  const isLocked =
    !!course?.sequential &&
    profile?.role === 'apprenante' &&
    firstTodoIndex !== -1 &&
    lessonIndex > firstTodoIndex

  if (isLoading) {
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

  // Sélecteur de clavier (modal, bloque l'accès si dactylo et pas encore choisi)
  if (hasDactylo && !kbType) {
    return (
      <>
        {/* Fond visible derrière le modal */}
        <div className="mx-auto max-w-3xl select-none opacity-30 pointer-events-none" aria-hidden>
          <h1 className="type-h1">{lesson?.title}</h1>
          <div className="mt-6 h-40 rounded-lg border border-border bg-card" />
        </div>
        <KeyboardSelector onSelect={selectKb} />
      </>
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
        </header>

        {/* ── Contenu de la leçon ───────────────────────────────── */}
        <article className="mt-8 max-w-[68ch]">
          <div className="lesson-content" dangerouslySetInnerHTML={{ __html: html }} />
        </article>

        {/* ── Validation ────────────────────────────────────────── */}
        <section
          aria-label="Validation de la leçon"
          className="mt-10 rounded-lg border border-border bg-card p-5 sm:p-6"
        >
          {progress?.completed ? (
            <div className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-foreground">Leçon terminée</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  Votre progression a été enregistrée.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Vous avez terminé cette leçon ?</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  {canComplete
                    ? 'Validez pour enregistrer votre progression.'
                    : `Pour valider : ${missingSteps.join(' et ')}.`}
                </p>
              </div>
              <Button
                onClick={() => markComplete.mutate()}
                loading={markComplete.isPending}
                disabled={!canComplete}
                title={canComplete ? undefined : `Pour valider : ${missingSteps.join(' et ')}.`}
                className="w-full shrink-0 sm:w-auto"
              >
                {!markComplete.isPending &&
                  (canComplete ? (
                    <CheckCircle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  ))}
                {markComplete.isPending ? 'Enregistrement…' : 'Marquer comme terminée'}
              </Button>
            </div>
          )}
        </section>

        {/* ── Exercices ─────────────────────────────────────────── */}
        {lesson?.exercises?.length > 0 && (
          <section aria-labelledby="exercices" className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
              <h2 id="exercices" className="type-h2">
                Exercice{lesson.exercises.length > 1 ? 's' : ''} de la leçon
              </h2>
              <p className="text-sm text-muted-foreground">
                {lesson.exercises.length} exercice{lesson.exercises.length > 1 ? 's' : ''}
              </p>
            </div>

            {/* Fiche de raccourcis clavier si dactylo */}
            {hasDactylo && kbType && (
              <div className="mt-5">
                <KeyboardCheatSheet type={kbType} onReset={resetKb} />
              </div>
            )}

            <div className="mt-5 space-y-6">
              {lesson.exercises.map((ex) => (
                <div key={ex.id} className="rounded-lg border border-border bg-card p-5 sm:p-6">
                  <ExerciseRunner exerciseId={ex.id} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Besoin d'aide ─────────────────────────────────────── */}
        {profile?.role === 'apprenante' && chat && (
          <div className="mt-8 flex justify-center">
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
          <nav aria-label="Navigation entre les leçons" className="mt-10 grid grid-cols-1 gap-px border-t border-border pt-2 sm:grid-cols-2">
            {prevLesson && (
              <Link
                to={`/cours/${courseId}/lecons/${prevLesson.id}`}
                className="group flex min-h-16 flex-col justify-center py-3 pr-4"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Leçon précédente
                </span>
                <span className="mt-1 truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {prevLesson.title}
                </span>
              </Link>
            )}
            {nextLesson && (
              <Link
                to={`/cours/${courseId}/lecons/${nextLesson.id}`}
                className="group flex min-h-16 flex-col justify-center py-3 sm:items-end sm:border-l sm:border-border sm:pl-6 sm:text-right"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  Leçon suivante
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="mt-1 max-w-full truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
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
