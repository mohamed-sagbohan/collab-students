import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { BookOpen, ArrowRight, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { cn } from '../../lib/utils'
import { Skeleton } from '../../components/Skeleton'
import { EmptyState } from '../../components/ui/EmptyState'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { buttonVariants } from '../../components/ui/Button'

const FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'in-progress', label: 'En cours' },
  { id: 'done', label: 'Terminés' },
  { id: 'new', label: 'Nouveaux' },
]

export default function CourseList() {
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('catalog')

  const { data: courses, isLoading, error, refetch } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, description, lessons(count)')
        .eq('published', true)
        .order('created_at', { ascending: true })
      if (error) throw error
      return data
    },
  })

  // Progression de l'apprenant, agrégée par cours côté client (lecture seule)
  const { data: progressRows = [] } = useQuery({
    queryKey: ['my-course-progress', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('progress')
        .select('lesson_id, completed, lessons:lesson_id(course_id)')
        .eq('user_id', user.id)
      return data ?? []
    },
    enabled: !!user,
  })

  const doneByCourse = useMemo(() => {
    const map = {}
    progressRows.forEach((p) => {
      const cid = p.lessons?.course_id
      if (!cid || !p.completed) return
      map[cid] = (map[cid] ?? 0) + 1
    })
    return map
  }, [progressRows])

  const visibleCourses = useMemo(() => {
    let list = courses ?? []
    if (filter !== 'all') {
      list = list.filter((c) => {
        const count = c.lessons?.[0]?.count ?? 0
        const done = doneByCourse[c.id] ?? 0
        if (filter === 'new') return done === 0
        if (filter === 'done') return count > 0 && done >= count
        return done > 0 && done < count // en cours
      })
    }
    if (sort === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    }
    return list
  }, [courses, filter, sort, doneByCourse])

  const totals = useMemo(() => {
    const list = courses ?? []
    return {
      courses: list.length,
      lessons: list.reduce((sum, c) => sum + (c.lessons?.[0]?.count ?? 0), 0),
    }
  }, [courses])

  return (
    <div className="mx-auto max-w-4xl">
      <header className="border-b border-border pb-8">
        <p className="text-sm font-medium text-muted-foreground">Catalogue</p>
        <h1 className="type-h1 mt-2">Les cours</h1>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
          Les cours sont classés dans l’ordre conseillé : le premier ne suppose aucune
          connaissance, les suivants s’appuient sur ce qui précède.
        </p>
        {!isLoading && !error && totals.courses > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            {totals.courses} cours · {totals.lessons} leçons
          </p>
        )}
      </header>

      {/* Filtres + tri (100 % côté client) */}
      {!isLoading && !error && courses?.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filtrer les cours par avancement"
            className="inline-flex w-fit overflow-hidden rounded-lg border border-border bg-card"
          >
            {FILTERS.map((f, index) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  'min-h-11 px-4 text-sm font-medium transition-colors',
                  index > 0 && 'border-l border-border',
                  filter === f.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Trier
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors focus:border-primary focus:outline-none"
            >
              <option value="catalog">Ordre du catalogue</option>
              <option value="title">Titre A → Z</option>
            </select>
          </label>
        </div>
      )}

      {isLoading && (
        <div className="mt-8 space-y-0 border-t border-border" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border-b border-border py-6">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-5 w-2/5" />
              <Skeleton className="mt-2 h-4 w-4/5" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-8 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">Impossible de charger les cours. Vérifiez votre connexion.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'text-foreground')}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Réessayer
          </button>
        </div>
      )}

      {!isLoading && !error && courses?.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title="Aucun cours disponible"
          description="Les formateurs n’ont pas encore publié de cours."
          className="mt-8"
        />
      )}

      {!isLoading && !error && courses?.length > 0 && visibleCourses.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title="Aucun cours dans cette catégorie"
          description="Modifiez le filtre pour voir les autres cours."
          className="mt-8"
          action={
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              Afficher tous les cours
            </button>
          }
        />
      )}

      {!isLoading && !error && visibleCourses.length > 0 && (
        <ul className="mt-8 border-t border-border">
          {visibleCourses.map((course, index) => {
            const count = course.lessons?.[0]?.count ?? 0
            const done = doneByCourse[course.id] ?? 0
            const finished = count > 0 && done >= count
            const pct = count > 0 ? Math.round((done / count) * 100) : 0

            return (
              <li key={course.id} className="border-b border-border">
                <Link
                  to={`/cours/${course.id}`}
                  className="group grid gap-3 py-6 transition-colors sm:grid-cols-[2.5rem_1fr_auto] sm:items-start sm:gap-6"
                >
                  <span className="hidden pt-0.5 text-sm tabular-nums text-muted-foreground sm:block">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span>
                        {count} leçon{count !== 1 ? 's' : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 font-medium',
                          finished ? 'text-success' : done > 0 ? 'text-primary' : 'text-muted-foreground'
                        )}
                      >
                        {finished && <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                        {finished ? 'Terminé' : done > 0 ? `En cours · ${pct} %` : 'Nouveau'}
                      </span>
                    </span>

                    <span className="type-h3 mt-2 block transition-colors group-hover:text-primary">
                      {course.title}
                    </span>

                    {course.description && (
                      <span className="mt-1 block max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        {course.description}
                      </span>
                    )}

                    {done > 0 && !finished && (
                      <span className="mt-4 block max-w-sm">
                        <span className="flex items-baseline justify-between gap-4 text-sm text-muted-foreground">
                          <span>
                            {done} sur {count} terminée{done > 1 ? 's' : ''}
                          </span>
                          <span className="tabular-nums">{pct} %</span>
                        </span>
                        <ProgressBar
                          className="mt-1.5"
                          value={done}
                          max={count}
                          size="sm"
                          label={`Progression du cours ${course.title}`}
                        />
                      </span>
                    )}
                  </span>

                  <span className="flex items-center gap-2 text-sm font-medium text-foreground transition-colors group-hover:text-primary sm:self-center sm:justify-end">
                    {finished ? 'Revoir' : done > 0 ? 'Continuer' : 'Commencer'}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                    <span className="sr-only">— {course.title}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
