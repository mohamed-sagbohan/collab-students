import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle, ArrowRight, Flame, PlayCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { buttonVariants } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { BarChart } from '../../components/ui/BarChart'
import BadgeGrid from '../../components/BadgeGrid'
import OnboardingModal from '../../components/OnboardingModal'
import { cn } from '../../lib/utils'

function calcStreak(results) {
  if (!results?.length) return 0
  const days = [...new Set(results.map((r) => r.created_at.slice(0, 10)))].sort((a, b) => b.localeCompare(a))
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  if (days[0] !== today && days[0] !== yesterday) return 0
  let streak = 1
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1])
    const curr = new Date(days[i])
    if (Math.round((prev - curr) / 86400000) === 1) streak++
    else break
  }
  return streak
}

export default function StudentDashboard() {
  const { user, profile } = useAuth()

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir'
  const firstName = profile?.name?.trim().split(/\s+/)[0]

  // Dénominateur = TOUTES les leçons visibles (cours publiés, via RLS),
  // pas seulement celles déjà marquées : le taux reflète le vrai parcours.
  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: ['progress-stats', user?.id],
    queryFn: async () => {
      const [lessonsRes, progressRes] = await Promise.all([
        supabase.from('lessons').select('id', { count: 'exact', head: true }),
        supabase.from('progress').select('id, completed').eq('user_id', user.id),
      ])
      return {
        totalLessons: lessonsRes.count ?? 0,
        completed: progressRes.data?.filter((p) => p.completed).length ?? 0,
      }
    },
    enabled: !!user,
  })

  // La flamme compte toute activité : exercices ET leçons complétées.
  const { data: activityData } = useQuery({
    queryKey: ['activity-streak', user?.id],
    queryFn: async () => {
      const [exRes, progRes] = await Promise.all([
        supabase
          .from('exercise_results')
          .select('created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('progress')
          .select('completed_at')
          .eq('user_id', user.id)
          .eq('completed', true)
          .not('completed_at', 'is', null),
      ])
      return [
        ...(exRes.data ?? []),
        ...(progRes.data ?? []).map((p) => ({ created_at: p.completed_at })),
      ]
    },
    enabled: !!user,
  })

  const { data: wpmHistory } = useQuery({
    queryKey: ['wpm-dashboard', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('wpm, created_at')
        .eq('user_id', user.id)
        .eq('result_type', 'dactylographie')
        .not('wpm', 'is', null)
        .order('created_at', { ascending: false })
        .limit(10)
      return (data ?? []).reverse()
    },
    enabled: !!user,
  })

  // Carte « Reprendre » : pointe la PROCHAINE leçon à faire du dernier
  // cours travaillé (pas la dernière terminée — on avance, on ne relit pas).
  const { data: resume } = useQuery({
    queryKey: ['last-activity', user?.id],
    queryFn: async () => {
      const { data: last } = await supabase
        .from('progress')
        .select('lesson_id, completed_at, lessons:lesson_id(id, title, course_id, courses:course_id(title))')
        .eq('user_id', user.id)
        .eq('completed', true)
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      const courseId = last?.lessons?.course_id
      if (!courseId) return null

      const [lessonsRes, progRes] = await Promise.all([
        supabase.from('lessons').select('id, title, order_index').eq('course_id', courseId).order('order_index'),
        supabase.from('progress').select('lesson_id, completed').eq('user_id', user.id),
      ])
      const doneSet = new Set((progRes.data ?? []).filter((p) => p.completed).map((p) => p.lesson_id))
      const nextLesson = (lessonsRes.data ?? []).find((l) => !doneSet.has(l.id)) ?? null

      return {
        courseId,
        courseTitle: last.lessons.courses?.title,
        nextLesson, // null = cours terminé
      }
    },
    enabled: !!user,
  })

  const streak = calcStreak(activityData)
  const total = stats?.totalLessons ?? 0
  const completed = stats?.completed ?? 0
  const pct = total ? Math.round((completed / total) * 100) : 0

  return (
    <div className="mx-auto max-w-4xl">
      <OnboardingModal />

      {/* ── En-tête ───────────────────────────────────────────── */}
      <header className="border-b border-border pb-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Tableau de bord</p>
            <h1 className="type-h1 mt-2">
              {greeting}{firstName ? `, ${firstName}` : ''}.
            </h1>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-muted-foreground">
              Reprenez votre parcours, consultez votre progression et choisissez la prochaine leçon.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {streak > 0 && (
              <span className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-foreground">
                <Flame className="h-4 w-4 text-primary" aria-hidden="true" />
                {streak} jour{streak > 1 ? 's' : ''} d’affilée
              </span>
            )}
            <Link to="/cours" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
              Voir le catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {isError && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">Impossible de charger vos statistiques. Vérifiez votre connexion.</span>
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

      {/* ── Reprendre ─────────────────────────────────────────── */}
      {resume && (
        <section aria-labelledby="reprise" className="mt-8">
          <h2 id="reprise" className="text-sm font-medium text-muted-foreground">
            Reprendre
          </h2>
          <Link
            to={
              resume.nextLesson
                ? `/cours/${resume.courseId}/lecons/${resume.nextLesson.id}`
                : '/cours'
            }
            className="group mt-3 flex items-center gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/40"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-muted-foreground">
                {resume.nextLesson ? 'Continuer là où vous en étiez' : 'Cours terminé'}
              </span>
              <span className="mt-1 block truncate text-base font-medium text-foreground">
                {resume.courseTitle}
              </span>
              <span className="mt-1 block truncate text-sm text-muted-foreground">
                {resume.nextLesson
                  ? `Prochaine leçon : ${resume.nextLesson.title}`
                  : 'Choisissez votre prochain cours dans le catalogue.'}
              </span>
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </section>
      )}

      {/* ── Progression ───────────────────────────────────────── */}
      <section aria-labelledby="progression" className="mt-8">
        <h2 id="progression" className="text-sm font-medium text-muted-foreground">
          Progression
        </h2>

        {isLoading ? (
          <Skeleton className="mt-3 h-40 w-full" />
        ) : (
          <div className="mt-3 rounded-lg border border-border bg-card">
            <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="flex items-baseline justify-between gap-4 px-4 py-4 sm:block sm:px-6 sm:py-5">
                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Leçons au programme</span>
                </dt>
                <dd className="text-2xl font-semibold tabular-nums sm:mt-2">{total}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-4 sm:block sm:px-6 sm:py-5">
                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Terminées</span>
                </dt>
                <dd className="text-2xl font-semibold tabular-nums text-success sm:mt-2">{completed}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-4 sm:block sm:px-6 sm:py-5">
                <dt className="text-sm text-muted-foreground">Progression</dt>
                <dd className="text-2xl font-semibold tabular-nums sm:mt-2">{pct}%</dd>
              </div>
            </dl>

            <div className="border-t border-border px-4 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm text-foreground">Parcours global</p>
                <p className="text-sm tabular-nums text-muted-foreground">
                  {completed} sur {total} leçon{total > 1 ? 's' : ''}
                </p>
              </div>
              <ProgressBar
                className="mt-2"
                value={completed}
                max={total || 1}
                label="Progression globale du parcours"
              />
            </div>
          </div>
        )}
      </section>

      {/* ── Première leçon ────────────────────────────────────── */}
      {!isLoading && !isError && completed === 0 && (
        <section aria-labelledby="premiere-lecon" className="mt-8 rounded-lg border border-dashed border-border bg-card p-6 sm:p-8">
          <h2 id="premiere-lecon" className="type-h2">
            Votre première leçon
          </h2>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            Le catalogue commence par les gestes de base : allumer un ordinateur, utiliser la
            souris, retrouver un fichier. Choisissez un cours pour démarrer.
          </p>
          <Link to="/cours" className={cn(buttonVariants({ size: 'md' }), 'mt-5')}>
            Explorer les cours
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* ── Dactylographie ────────────────────────────────────── */}
      {wpmHistory?.length > 0 && (
        <section aria-labelledby="dactylographie" className="mt-8 rounded-lg border border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="dactylographie" className="type-h3">
              Vitesse de frappe
            </h2>
            <p className="text-sm text-muted-foreground">
              {wpmHistory.length} session{wpmHistory.length > 1 ? 's' : ''}
            </p>
          </div>
          <BarChart
            data={wpmHistory.map((s) => ({ label: '', values: [s.wpm] }))}
            highlightLast
            ariaLabel="Progression en dactylographie, en mots par minute, de la plus ancienne à la plus récente session"
          />
          <p className="mt-2 text-center text-sm text-muted-foreground">
            De la plus ancienne à la plus récente · mots par minute
          </p>
        </section>
      )}

      {/* ── Badges ────────────────────────────────────────────── */}
      <section className="mt-10 border-t border-border pt-8">
        <BadgeGrid />
      </section>
    </div>
  )
}
