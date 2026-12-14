import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import {
  BookOpen,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Keyboard,
  ListChecks,
  Lock,
  PlayCircle,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { Button, buttonVariants } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { downloadCertificate } from '../../lib/certificate'
import { downloadFiche } from '../../lib/fichePdf'
import { cn } from '../../lib/utils'
import { queryWithDifficulty, isWorkshopExercise } from '../../lib/workshop'
import TypingWorkshop from '../../components/exercises/TypingWorkshop'

function youtubeThumbnail(url) {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
  return m?.[1] ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null
}

function formatDurationMinutes(minutes) {
  if (!minutes || !Number.isFinite(minutes)) return null
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h} h${m ? ` ${m} min` : ''}`
}

export default function CourseDetail() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const toast = useToast()

  const { data: course, isLoading, error } = useQuery({
    queryKey: ['course', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, description, fiche_content, youtube_videos, sequential, level, duration_min, lessons(id, title, order_index)')
        .eq('id', id)
        .single()
      if (error) throw error
      return {
        ...data,
        lessons: data.lessons?.sort((a, b) => a.order_index - b.order_index),
      }
    },
  })

  // Progression de l'apprenant sur ce cours
  const { data: progressList = [] } = useQuery({
    queryKey: ['course-progress', user?.id, id],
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

  // Activités de chaque leçon (frappe, quiz) pour afficher le parcours.
  // Clé distincte de ['course', id], partagée avec LessonReader.
  const { data: activities = {} } = useQuery({
    queryKey: ['course-activities', id],
    queryFn: async () => {
      const { data } = await queryWithDifficulty((withDifficulty) =>
        supabase
          .from('lessons')
          .select(`id, exercises(title, ${withDifficulty ? 'difficulty, ' : ''}questions(type))`)
          .eq('course_id', id)
      )
      return Object.fromEntries(
        (data ?? []).map((l) => {
          const own = (l.exercises ?? []).filter((e) => !isWorkshopExercise(e))
          const types = new Set(own.flatMap((e) => (e.questions ?? []).map((q) => q.type)))
          return [l.id, { typing: types.has('dactylographie'), quiz: types.has('qcm') || types.has('vrai_faux') }]
        })
      )
    },
    enabled: !!course,
  })

  // Map lesson_id → progress
  const progressMap = progressList.reduce((acc, p) => {
    acc[p.lesson_id] = p
    return acc
  }, {})

  const totalLessons = course?.lessons?.length ?? 0
  const completedLessons = progressList.filter((p) => p.completed).length
  const allDone = totalLessons > 0 && completedLessons >= totalLessons
  const pct = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0

  // Date de complétion = la plus récente completed_at
  const lastCompletedAt = progressList
    .filter((p) => p.completed && p.completed_at)
    .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))[0]?.completed_at

  // Prochaine leçon à faire : la première non terminée.
  const nextLesson = course?.lessons?.find((l) => !(progressMap[l.id]?.completed ?? false)) ?? null
  const firstLesson = course?.lessons?.[0] ?? null
  const startLesson = allDone ? firstLesson : nextLesson ?? firstLesson
  const startLabel = allDone
    ? 'Revoir le cours'
    : completedLessons > 0
      ? 'Continuer le cours'
      : 'Commencer le cours'

  function handleDownloadCertificate() {
    downloadCertificate({
      studentName: profile?.name ?? 'Apprenant',
      courseTitle: course?.title ?? 'Cours',
      completedAt: lastCompletedAt ?? new Date().toISOString(),
    }).catch(() => toast.error('Téléchargement impossible. Vérifiez votre connexion et réessayez.'))
  }

  function handleDownloadFiche() {
    downloadFiche({
      courseTitle: course?.title ?? 'Cours',
      ficheContent: course?.fiche_content,
    }).catch(() => toast.error('Téléchargement impossible. Vérifiez votre connexion et réessayez.'))
  }

  const videos = course?.youtube_videos ?? []

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-6 h-8 w-3/4" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-4/5" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-12 text-center">
        <h1 className="type-h2">Cours introuvable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Ce cours n’existe plus ou n’est pas publié.
        </p>
        <Link to="/cours" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-5')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Revenir au catalogue
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link
        to="/cours"
        className="group inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
        Catalogue
      </Link>

      {/* ── En-tête du cours ──────────────────────────────────── */}
      <header className="mt-2 border-b border-border pb-8">
        <p className="eyebrow">Cours</p>
        <h1 className="type-h1 mt-2">{course?.title}</h1>
        {course?.description && (
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {course.description}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {totalLessons} leçon{totalLessons !== 1 ? 's' : ''}
          </span>
          {course?.level && (
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Niveau : {course.level}
            </span>
          )}
          {formatDurationMinutes(course?.duration_min) && (
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Durée : {formatDurationMinutes(course?.duration_min)}
            </span>
          )}
          {course?.sequential && (
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Parcours séquentiel
            </span>
          )}
        </div>

        {user && totalLessons > 0 && startLesson && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/cours/${id}/lecons/${startLesson.id}`}
              className={buttonVariants({ variant: 'primary' })}
            >
              {startLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {allDone && (
              <Button variant="secondary" onClick={handleDownloadCertificate}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Télécharger le certificat
              </Button>
            )}
          </div>
        )}
      </header>

      {/* ── Progression ───────────────────────────────────────── */}
      {user && totalLessons > 0 && (
        <section aria-labelledby="progression" className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="progression" className="text-sm font-medium text-muted-foreground">
              Ma progression
            </h2>
            <p className="text-sm tabular-nums text-muted-foreground">
              {completedLessons} sur {totalLessons} · {pct} %
            </p>
          </div>
          <ProgressBar
            className="mt-3"
            value={completedLessons}
            max={totalLessons}
            label={`Progression du cours ${course?.title}`}
          />
          {allDone && (
            <p className="mt-3 flex items-center gap-2 text-sm text-success">
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
              Toutes les leçons sont terminées.
            </p>
          )}
        </section>
      )}

      {/* ── Ressources ────────────────────────────────────────── */}
      {(course?.fiche_content || videos.length > 0) && (
        <section aria-labelledby="ressources" className="mt-10">
          <h2 id="ressources" className="type-h2">
            Ressources
          </h2>

          <ul className="mt-4 border-t border-border">
            {course?.fiche_content && (
              <li className="flex flex-col gap-4 border-b border-border py-5 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <FileText className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-foreground">Fiche mémo</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                    L’essentiel du cours, à imprimer ou à conserver hors ligne.
                  </span>
                </span>
                <Button variant="secondary" size="sm" onClick={handleDownloadFiche} className="shrink-0">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Télécharger le PDF
                </Button>
              </li>
            )}
          </ul>

          {videos.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-medium text-muted-foreground">Vidéos pour aller plus loin</h3>
              <ul className="mt-3 grid gap-4 sm:grid-cols-2">
                {videos.map((v) => {
                  const thumb = youtubeThumbnail(v.url)
                  return (
                    <li key={v.url}>
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/40"
                      >
                        <span className="relative block aspect-video bg-muted">
                          {thumb && (
                            <img
                              src={thumb}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-md bg-foreground/75">
                            <PlayCircle className="h-4 w-4 text-background" aria-hidden="true" />
                          </span>
                        </span>
                        <span className="block px-3 py-3 text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                          {v.title}
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Programme ─────────────────────────────────────────── */}
      <section aria-labelledby="programme" className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
          <h2 id="programme" className="type-h2">
            Programme
          </h2>
          <p className="text-sm text-muted-foreground">
            {completedLessons} sur {totalLessons} terminée{completedLessons > 1 ? 's' : ''}
          </p>
        </div>

        {totalLessons === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Aucune leçon pour l’instant"
            description="Le formateur prépare le contenu de ce cours. Revenez bientôt."
            className="mt-6"
          />
        ) : (
          <ol className="divide-y divide-border border-b border-border">
            {course?.lessons?.map((lesson, index) => {
              const done = progressMap[lesson.id]?.completed ?? false
              // Cours séquentiel (apprenant) : seule la première leçon non
              // terminée est accessible, les suivantes sont verrouillées.
              const firstTodoIndex = course.sequential
                ? course.lessons.findIndex((l) => !(progressMap[l.id]?.completed ?? false))
                : -1
              const locked =
                course.sequential &&
                profile?.role === 'apprenante' &&
                firstTodoIndex !== -1 &&
                index > firstTodoIndex

              const marker = done ? (
                <CheckCircle className="h-5 w-5 text-success" aria-hidden="true" />
              ) : locked ? (
                <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              ) : (
                <span className="text-sm tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )

              const isNext =
                !done && !locked && index === course.lessons.findIndex((l) => !(progressMap[l.id]?.completed ?? false))
              const act = activities[lesson.id]
              const activityLine = (
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Lecture
                  </span>
                  {act?.typing && (
                    <span className="inline-flex items-center gap-1.5">
                      <Keyboard className="h-3.5 w-3.5" aria-hidden="true" /> Frappe
                    </span>
                  )}
                  {act?.quiz && (
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> Quiz
                    </span>
                  )}
                </span>
              )

              const status = done ? (
                <span className="hidden text-sm text-success sm:block">Terminée</span>
              ) : locked ? (
                <span className="hidden text-sm text-muted-foreground sm:block">
                  Terminez la leçon {firstTodoIndex + 1}
                </span>
              ) : isNext ? (
                <span className="hidden text-sm font-medium text-primary sm:block">À suivre</span>
              ) : (
                <span className="hidden text-sm text-muted-foreground sm:block">À faire</span>
              )

              if (locked) {
                return (
                  <li key={lesson.id}>
                    <div
                      aria-disabled="true"
                      className="flex min-h-16 items-center gap-4 py-3.5 opacity-60"
                    >
                      <span className="flex w-6 shrink-0 justify-center">{marker}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base text-muted-foreground">{lesson.title}</span>
                        {activityLine}
                      </span>
                      {status}
                    </div>
                  </li>
                )
              }

              return (
                <li key={lesson.id}>
                  <Link
                    to={`/cours/${id}/lecons/${lesson.id}`}
                    className="group flex min-h-16 items-center gap-4 py-3.5"
                  >
                    <span className="flex w-6 shrink-0 justify-center">{marker}</span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-base transition-colors group-hover:text-primary ${
                          done ? 'text-muted-foreground' : isNext ? 'font-medium text-foreground' : 'text-foreground'
                        }`}
                      >
                        {lesson.title}
                      </span>
                      {activityLine}
                    </span>
                    {status}
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      {/* ── Atelier de frappe par niveau ───────────────────────── */}
      <TypingWorkshop courseId={id} />
    </div>
  )
}
