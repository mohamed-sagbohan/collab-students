import { useQuery } from '@tanstack/react-query'
import { Users, BookOpen, Target, Zap, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { BarChart } from '../../components/ui/BarChart'
import { ProgressBar } from '../../components/ui/ProgressBar'

function exportCSV(rows, filename) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => {
        const v = r[h] ?? ''
        return typeof v === 'string' && v.includes(',') ? `"${v}"` : v
      }).join(',')
    ),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

function MiniBar({ value, max, variant, label }) {
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={value} max={max} variant={variant} size="sm" label={label} className="flex-1" />
      <span className="w-8 shrink-0 text-right text-sm tabular-nums text-foreground">{value}</span>
    </div>
  )
}

export default function AdminAnalytics() {
  // Résultats des 7 derniers jours
  const { data: dailyStats, isLoading: loadingDaily } = useQuery({
    queryKey: ['analytics-daily'],
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 86400000).toISOString()
      const { data } = await supabase
        .from('exercise_results')
        .select('created_at, result_type, wpm, score_pct')
        .gte('created_at', since)
        .order('created_at')

      if (!data) return []
      const byDay = {}
      data.forEach((r) => {
        const day = new Date(r.created_at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
        if (!byDay[day]) byDay[day] = { day, total: 0, dactylo: 0, qcm: 0 }
        byDay[day].total++
        if (r.result_type === 'dactylographie') byDay[day].dactylo++
        else byDay[day].qcm++
      })
      return Object.values(byDay)
    },
  })

  // Stats globales
  const { data: globalStats, isLoading: loadingGlobal } = useQuery({
    queryKey: ['analytics-global'],
    queryFn: async () => {
      const [
        { count: totalUsers },
        { count: totalCourses },
        { count: totalExercises },
        { count: totalResults },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('courses').select('*', { count: 'exact', head: true }).eq('published', true),
        supabase.from('exercise_results').select('*', { count: 'exact', head: true }),
        supabase.from('progress').select('*', { count: 'exact', head: true }).eq('completed', true),
      ])
      return { totalUsers, totalCourses, totalExercises, totalResults }
    },
  })

  // Top cours par leçons complétées
  const { data: topCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['analytics-top-courses'],
    queryFn: async () => {
      const { data } = await supabase
        .from('progress')
        .select('lesson_id, lessons:lesson_id(course_id, courses:course_id(title))')
        .eq('completed', true)

      if (!data) return []
      const byCourse = {}
      data.forEach((p) => {
        const title = p.lessons?.courses?.title
        if (!title) return
        byCourse[title] = (byCourse[title] ?? 0) + 1
      })
      return Object.entries(byCourse)
        .map(([title, count]) => ({ title, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    },
  })

  // Apprenants les plus actifs
  const { data: topStudents = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['analytics-top-students'],
    queryFn: async () => {
      const { data } = await supabase
        .from('exercise_results')
        .select('user_id, profiles:user_id(name)')
        .order('created_at', { ascending: false })
        .limit(500)

      if (!data) return []
      const byUser = {}
      data.forEach((r) => {
        const name = r.profiles?.name ?? 'Inconnu'
        byUser[name] = (byUser[name] ?? 0) + 1
      })
      return Object.entries(byUser)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    },
  })

  async function handleExportAll() {
    const { data } = await supabase
      .from('exercise_results')
      .select(`
        id, result_type, score_pct, wpm, accuracy, elapsed_sec, created_at,
        profiles:user_id(name),
        exercises:exercise_id(title, lessons:lesson_id(title, courses:course_id(title)))
      `)
      .order('created_at', { ascending: false })
      .limit(5000)

    const rows = (data ?? []).map((r) => ({
      date: new Date(r.created_at).toLocaleString('fr-FR'),
      apprenant: r.profiles?.name ?? '',
      type: r.result_type,
      exercice: r.exercises?.title ?? '',
      lecon: r.exercises?.lessons?.title ?? '',
      cours: r.exercises?.lessons?.courses?.title ?? '',
      wpm: r.wpm ?? '',
      precision: r.accuracy ?? '',
      score_pct: r.score_pct ?? '',
      duree_sec: r.elapsed_sec ?? '',
    }))
    exportCSV(rows, `learnit-resultats-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  const maxCourse = topCourses.length ? topCourses[0].count : 1
  const maxStudent = topStudents.length ? topStudents[0].count : 1

  const isLoading = loadingGlobal || loadingDaily || loadingCourses || loadingStudents

  const cards = [
    { label: 'Utilisateurs', value: globalStats?.totalUsers ?? 0, icon: Users, to: '/admin/utilisateurs' },
    { label: 'Cours publiés', value: globalStats?.totalCourses ?? 0, icon: BookOpen, to: '/admin/cours' },
    { label: 'Exercices faits', value: globalStats?.totalExercises ?? 0, icon: Zap },
    { label: 'Leçons terminées', value: globalStats?.totalResults ?? 0, icon: Target },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Statistiques"
        description="L’activité des apprenants, mesurée sur les résultats réellement enregistrés."
        actions={
          <Button variant="secondary" onClick={handleExportAll}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Exporter les résultats
          </Button>
        }
      />

      {/* Chiffres clés */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">Chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>

      {/* Détails */}
      <div className="grid grid-cols-1 gap-x-8 border-t border-border lg:grid-cols-3">
        {/* Activité 7 jours */}
        <section aria-labelledby="activite" className="border-b border-border py-6 lg:border-b-0 lg:pr-8">
          <h2 id="activite" className="type-h3">Activité</h2>
          <p className="mt-1 text-sm text-muted-foreground">Exercices soumis sur 7 jours</p>
          {loadingDaily ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8" />)}
            </div>
          ) : dailyStats?.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucun exercice sur cette période.</p>
          ) : (
            <div className="mt-4">
              <BarChart
                data={dailyStats.map((d) => ({ label: d.day.split(' ')[0], values: [d.dactylo, d.qcm] }))}
                series={[{ variant: 'primary' }, { variant: 'neutral' }]}
                ariaLabel="Nombre d’exercices réalisés par jour sur les 7 derniers jours, dactylographie et QCM empilés"
              />
              <div className="mt-4 flex items-center gap-4 border-t border-border pt-3">
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />
                  Dactylographie
                </span>
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground" aria-hidden="true" />
                  QCM
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Top cours */}
        <section aria-labelledby="top-cours" className="border-b border-border py-6 lg:border-b-0 lg:px-8">
          <h2 id="top-cours" className="type-h3">Cours les plus suivis</h2>
          <p className="mt-1 text-sm text-muted-foreground">Leçons terminées, tous apprenants</p>
          {loadingCourses ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : topCourses.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucune leçon terminée pour l’instant.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {topCourses.map((c, i) => (
                <li key={c.title}>
                  <div className="mb-1.5 flex items-baseline gap-2">
                    <span className="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">{i + 1}.</span>
                    <span className="truncate text-sm text-foreground">{c.title}</span>
                  </div>
                  <MiniBar
                    value={c.count}
                    max={maxCourse}
                    variant="neutral"
                    label={`Leçons terminées pour ${c.title} : ${c.count}`}
                  />
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Top apprenants */}
        <section aria-labelledby="top-apprenants" className="py-6 lg:pl-8">
          <h2 id="top-apprenants" className="type-h3">Apprenants les plus actifs</h2>
          <p className="mt-1 text-sm text-muted-foreground">Exercices soumis, 500 derniers résultats</p>
          {loadingStudents ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : topStudents.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucun résultat enregistré pour l’instant.</p>
          ) : (
            <ol className="mt-4 space-y-4">
              {topStudents.map((s, i) => (
                <li key={s.name}>
                  <div className="mb-1.5 flex items-baseline gap-2">
                    <span className="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">{i + 1}.</span>
                    <span className="truncate text-sm text-foreground">{s.name}</span>
                  </div>
                  <MiniBar
                    value={s.count}
                    max={maxStudent}
                    variant="neutral"
                    label={`Exercices réalisés par ${s.name} : ${s.count}`}
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
