import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { ClipboardList, ChevronRight, RotateCcw } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { EmptyState } from '../../components/ui/EmptyState'
import { cn } from '../../lib/utils'

/** Seuil de réussite d'un quiz — aligné sur le trigger de la migration 029. */
const PASS_PCT = 60

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })

function scoreTone(pct) {
  if (pct >= 80) return 'text-success'
  if (pct >= PASS_PCT) return 'text-foreground'
  return 'text-destructive'
}

function scoreLabel(pct) {
  if (pct >= 80) return 'Acquis'
  if (pct >= PASS_PCT) return 'Validé'
  return 'À retravailler'
}

export default function MyResults() {
  const { user } = useAuth()

  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: ['my-results', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_results')
        .select(`
          exercise_id, result_type, score_pct, wpm, accuracy, created_at,
          exercises:exercise_id (title, lesson_id, lessons:lesson_id (title, course_id))
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(500)
      if (error) throw error
      return data ?? []
    },
    enabled: !!user,
  })

  // Agrégation par exercice : meilleur score / meilleur WPM + nb de tentatives.
  const { quizzes, typing, bestWpm } = useMemo(() => {
    const quizMap = new Map()
    const typingMap = new Map()
    let maxWpm = 0

    for (const r of rows) {
      const ex = r.exercises
      if (!ex) continue
      const base = {
        exerciseId: r.exercise_id,
        title: ex.title,
        lessonId: ex.lesson_id,
        lessonTitle: /^atelier de frappe/i.test(ex.title ?? '') ? 'Atelier de frappe du cours' : ex.lessons?.title,
        courseId: ex.lessons?.course_id,
        href: /^atelier de frappe/i.test(ex.title ?? '')
          ? `/cours/${ex.lessons?.course_id}#atelier`
          : `/cours/${ex.lessons?.course_id}/lecons/${ex.lesson_id}`,
      }
      if (r.result_type === 'qcm') {
        const entry = quizMap.get(r.exercise_id) ?? { ...base, best: 0, attempts: 0, lastAt: r.created_at }
        entry.attempts += 1
        entry.best = Math.max(entry.best, r.score_pct ?? 0)
        quizMap.set(r.exercise_id, entry)
      } else if (r.result_type === 'dactylographie') {
        const entry = typingMap.get(r.exercise_id) ?? { ...base, bestWpm: 0, bestAccuracy: 0, sessions: 0 }
        entry.sessions += 1
        entry.bestWpm = Math.max(entry.bestWpm, r.wpm ?? 0)
        entry.bestAccuracy = Math.max(entry.bestAccuracy, r.accuracy ?? 0)
        typingMap.set(r.exercise_id, entry)
        maxWpm = Math.max(maxWpm, r.wpm ?? 0)
      }
    }
    return { quizzes: [...quizMap.values()], typing: [...typingMap.values()], bestWpm: maxWpm }
  }, [rows])

  const passed = quizzes.filter((q) => q.best >= PASS_PCT)
  const toRetry = quizzes.filter((q) => q.best < PASS_PCT)

  if (isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-4 h-4 w-80" />
        <Skeleton className="mt-8 h-20 w-full" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <header className="border-b border-border pb-8">
        <p className="eyebrow">Progression</p>
        <h1 className="type-h1 mt-2">Mes résultats</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Vos scores aux quiz et vos performances de frappe, exercice par exercice.
        </p>
      </header>

      {isError && (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm leading-relaxed text-destructive"
        >
          Impossible de charger vos résultats. Vérifiez votre connexion puis rechargez la page.
        </div>
      )}

      {!isError && rows.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title="Aucun résultat pour l’instant"
          description="Faites les exercices des leçons : vos scores apparaîtront ici automatiquement."
          className="mt-8"
        />
      )}

      {!isError && rows.length > 0 && (
        <>
          {/* Vue d'ensemble — lignes chiffrées séparées par des filets */}
          <dl className="grid grid-cols-1 divide-y divide-border border-b border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="py-5 sm:px-5 sm:first:pl-0">
              <dt className="text-sm text-muted-foreground">Quiz réussis</dt>
              <dd className="mt-1 text-2xl font-medium tabular-nums text-foreground">
                {passed.length}
                <span className="text-base font-normal text-muted-foreground"> / {quizzes.length}</span>
              </dd>
            </div>
            <div className="py-5 sm:px-5">
              <dt className="text-sm text-muted-foreground">À retravailler</dt>
              <dd
                className={cn(
                  'mt-1 text-2xl font-medium tabular-nums',
                  toRetry.length > 0 ? 'text-destructive' : 'text-foreground'
                )}
              >
                {toRetry.length}
              </dd>
            </div>
            <div className="py-5 sm:px-5 sm:last:pr-0">
              <dt className="text-sm text-muted-foreground">Record de frappe</dt>
              <dd className="mt-1 text-2xl font-medium tabular-nums text-foreground">
                {bestWpm ? (
                  <>
                    {bestWpm}
                    <span className="text-base font-normal text-muted-foreground"> mots/min</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>

          {/* Quiz à retravailler */}
          {toRetry.length > 0 && (
            <section aria-labelledby="retry-title" className="mt-10">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <RotateCcw className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <h2 id="retry-title" className="type-h3">
                  À retravailler
                </h2>
              </div>
              <ul className="divide-y divide-border border-b border-border">
                {toRetry.map((q) => (
                  <li key={q.exerciseId}>
                    <Link
                      to={`/cours/${q.courseId}/lecons/${q.lessonId}`}
                      className="group flex min-h-16 items-center gap-4 py-4"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-medium text-foreground transition-colors group-hover:text-primary">
                          {q.title}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                          {q.lessonTitle} · meilleur score {q.best} % — objectif {PASS_PCT} %
                        </span>
                      </span>
                      <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-primary sm:flex">
                        Refaire le quiz
                        <ChevronRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Tous les quiz */}
          {quizzes.length > 0 && (
            <section aria-labelledby="quiz-title" className="mt-10">
              <div className="flex items-baseline justify-between gap-2 border-b border-border pb-3">
                <h2 id="quiz-title" className="type-h3">
                  Mes quiz
                </h2>
                <p className="text-sm text-muted-foreground">
                  {quizzes.length} quiz
                </p>
              </div>
              <ul className="divide-y divide-border border-b border-border">
                {quizzes.map((q) => (
                  <li key={q.exerciseId}>
                    <Link
                      to={`/cours/${q.courseId}/lecons/${q.lessonId}`}
                      className="group flex min-h-16 items-center gap-4 py-4"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-medium text-foreground transition-colors group-hover:text-primary">
                          {q.title}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                          {q.lessonTitle} · {q.attempts} tentative{q.attempts > 1 ? 's' : ''} · dernière le{' '}
                          {dateFmt.format(new Date(q.lastAt))}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-baseline gap-2 text-right">
                        <span className="hidden text-sm text-muted-foreground sm:inline">
                          {scoreLabel(q.best)}
                        </span>
                        <span className={cn('text-base font-medium tabular-nums', scoreTone(q.best))}>
                          {q.best} %
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Dactylographie */}
          {typing.length > 0 && (
            <section aria-labelledby="typing-title" className="mt-10">
              <div className="flex items-baseline justify-between gap-2 border-b border-border pb-3">
                <h2 id="typing-title" className="type-h3">
                  Dactylographie
                </h2>
                <p className="text-sm text-muted-foreground">
                  {typing.length} exercice{typing.length > 1 ? 's' : ''}
                </p>
              </div>
              <ul className="divide-y divide-border border-b border-border">
                {typing.map((t) => (
                  <li key={t.exerciseId}>
                    <Link
                      to={t.href}
                      className="group flex min-h-16 items-center gap-4 py-4"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-medium text-foreground transition-colors group-hover:text-primary">
                          {t.title}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                          {t.lessonTitle} · {t.sessions} session{t.sessions > 1 ? 's' : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-base font-medium tabular-nums text-foreground">
                          {t.bestWpm} mots/min
                        </span>
                        <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">
                          {t.bestAccuracy} % de précision
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
