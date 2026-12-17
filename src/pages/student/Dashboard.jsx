import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle, ArrowRight, Flame, Keyboard, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatCard } from '../../components/ui/StatCard'
import { ActionCard } from '../../components/ui/ActionCard'
import StaticObject from '../../components/three/StaticObject'
import { courseScene } from '../../lib/courseScene'
import { buttonVariants } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { BarChart } from '../../components/ui/BarChart'
import BadgeGrid from '../../components/BadgeGrid'
import OnboardingModal from '../../components/OnboardingModal'
import { cn } from '../../lib/utils'
import { localDay, startOfDay } from '../../lib/dates'

function calcStreak(results) {
  if (!results?.length) return 0
  const days = [...new Set(results.map((r) => localDay(r.created_at)))].sort((a, b) => b.localeCompare(a))
  const today = localDay(startOfDay())
  const yesterday = localDay(startOfDay(1))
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
      // Sans quoi une coupure réseau afficherait « 0 leçon terminée ».
      if (lessonsRes.error || progressRes.error) throw lessonsRes.error ?? progressRes.error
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
      const lessons = lessonsRes.data ?? []
      const nextLesson = lessons.find((l) => !doneSet.has(l.id)) ?? null
      const nextIndex = nextLesson ? lessons.findIndex((l) => l.id === nextLesson.id) + 1 : lessons.length

      return {
        courseId,
        courseTitle: last.lessons.courses?.title,
        nextLesson, // null = cours terminé
        nextIndex,
        lessonTotal: lessons.length,
      }
    },
    enabled: !!user,
  })

  const streak = calcStreak(activityData)
  const total = stats?.totalLessons ?? 0
  const completed = stats?.completed ?? 0
  const pct = total ? Math.min(100, Math.round((completed / total) * 100)) : 0

  const wpmValues = (wpmHistory ?? []).map((s) => s.wpm)
  const wpmLast = wpmValues.length ? wpmValues[wpmValues.length - 1] : 0
  const wpmAvg = wpmValues.length
    ? Math.round(wpmValues.reduce((sum, v) => sum + v, 0) / wpmValues.length)
    : 0
  const wpmDelta = wpmValues.length > 1 ? wpmLast - wpmValues[0] : 0

  return (
    <div>
      <OnboardingModal />

      {/* ── En-tête ───────────────────────────────────────────── */}
      <PageHeader
        scene="dashboard"
        eyebrow="Tableau de bord"
        title={`${greeting}${firstName ? `, ${firstName}` : ''}.`}
        description="Reprenez votre parcours, consultez votre progression et choisissez la prochaine leçon."
        actions={
          <Link to="/cours" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Voir le catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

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

      {/* ── Reprendre : l'action utile passe avant les chiffres ── */}
      {resume && (
        <section aria-labelledby="reprise" className="mt-8">
          <Link
            to={
              resume.nextLesson
                ? `/cours/${resume.courseId}/lecons/${resume.nextLesson.id}`
                : '/cours'
            }
            className="group lift block rounded-lg border border-primary/35 bg-card p-5 hover:border-primary/60 sm:p-7"
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
              <StaticObject
                name={courseScene(resume.courseTitle)}
                className="-my-3 hidden w-32 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 sm:block"
              />

              <div className="min-w-0 flex-1">
                <p id="reprise" className="text-sm text-muted-foreground">
                  {resume.nextLesson ? 'Reprendre où vous en étiez' : 'Cours terminé'}
                </p>
                <p className="type-h3 mt-1.5 truncate text-foreground">{resume.courseTitle}</p>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {resume.nextLesson
                    ? `Prochaine leçon : ${resume.nextLesson.title}`
                    : 'Choisissez votre prochain cours dans le catalogue.'}
                </p>
                {resume.nextLesson && resume.lessonTotal > 0 && (
                  <p className="mt-2 text-sm tabular-nums text-muted-foreground">
                    Leçon {resume.nextIndex} sur {resume.lessonTotal}
                  </p>
                )}
              </div>

              <span className="inline-flex min-h-11 key key-primary shrink-0 items-center gap-2 self-start rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground group-hover:bg-primary-hover sm:self-center">
                {resume.nextLesson ? 'Continuer' : 'Voir les cours'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </section>
      )}

      {/* ── Chiffres clés ─────────────────────────────────────── */}
      <section aria-labelledby="chiffres" className="mt-8">
        <h2 id="chiffres" className="sr-only">Mes chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard icon={CheckCircle} tone="green" label="Leçons terminées" value={completed} unit={`sur ${total}`} loading={isLoading || isError} />
          <StatCard icon={TrendingUp} tone="sky" label="Progression globale" value={`${pct} %`} loading={isLoading || isError}>
            <ProgressBar value={completed} max={total || 1} size="sm" label="Progression globale du parcours" />
          </StatCard>
          <StatCard icon={Flame} tone="coral" label="D’affilée" value={streak} unit={streak > 1 ? 'jours' : 'jour'} />
          <StatCard icon={Keyboard} tone="gold" label="Dernière vitesse de frappe" value={wpmLast || '—'} unit={wpmLast ? 'mots/min' : undefined} />
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 space-y-6">
          {/* ── Première leçon ──────────────────────────────────── */}
          {!isLoading && !isError && completed === 0 && (
            <section aria-labelledby="premiere-lecon" className="rounded-lg border border-border bg-card p-6 sm:p-8">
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

          {/* ── Dactylographie ──────────────────────────────────── */}
          {wpmHistory?.length > 0 && (
            <section aria-labelledby="dactylographie" className="rounded-lg border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="dactylographie" className="type-h3">
                  Vitesse de frappe
                </h2>
                <p className="text-sm text-muted-foreground">
                  {wpmHistory.length} session{wpmHistory.length > 1 ? 's' : ''}
                </p>
              </div>

              <div className="mt-5 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <BarChart
                  data={wpmHistory.map((s) => ({ label: '', values: [s.wpm] }))}
                  highlightLast
                  ariaLabel="Progression en dactylographie, en mots par minute, de la plus ancienne à la plus récente session"
                />

                <dl className="flex items-end gap-8 sm:flex-col sm:items-end sm:gap-4">
                  <div className="text-right">
                    <dt className="text-sm text-muted-foreground">Dernière</dt>
                    <dd className="text-2xl font-semibold tabular-nums">
                      {wpmLast}
                      <span className="ml-1 text-sm font-normal text-muted-foreground">mots/min</span>
                    </dd>
                  </div>
                  <div className="text-right">
                    <dt className="text-sm text-muted-foreground">Moyenne</dt>
                    <dd className="text-lg font-medium tabular-nums text-muted-foreground">{wpmAvg}</dd>
                  </div>
                </dl>
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                De la plus ancienne à la plus récente
                {wpmDelta !== 0 && (
                  <>
                    {' · '}
                    <span className={wpmDelta > 0 ? 'text-success' : 'text-foreground'}>
                      {Math.abs(wpmDelta)} mots/min {wpmDelta > 0 ? 'de plus' : 'de moins'} depuis la
                      première session
                    </span>
                  </>
                )}
              </p>
            </section>
          )}

          {/* ── Raccourcis ──────────────────────────────────────── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <ActionCard to="/cours" scene="folder" title="Les cours" description="Tout le catalogue, dans l’ordre conseillé." />
            <ActionCard to="/resultats" scene="trophy" title="Mes résultats" description="Vos scores et vos records." />
          </div>
        </div>

        {/* ── Rail : badges ─────────────────────────────────────── */}
        <BadgeGrid />
      </div>
    </div>
  )
}
