import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, BookOpen, Target, Zap, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { BarChart } from '../../components/ui/BarChart'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { LoadError } from '../../components/ui/LoadError'
import { useToast } from '../../components/ui/Toast'
import { downloadCsv } from '../../lib/csv'
import { localDay, startOfDay } from '../../lib/dates'
import { fetchAll } from '../../lib/queries'
import { RESULT_QUERY, RESULT_CSV_HEADERS, resultCsvRow } from '../../lib/results'

function MiniBar({ value, max, variant, label }) {
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={value} max={max} variant={variant} size="sm" label={label} className="flex-1" />
      <span className="w-8 shrink-0 text-right text-sm tabular-nums text-foreground">{value}</span>
    </div>
  )
}

export default function AdminAnalytics() {
  const toast = useToast()
  const [exporting, setExporting] = useState(false)

  // Résultats des 7 derniers jours
  const { data: dailyStats = [], isLoading: loadingDaily, isError: e1, refetch: r1 } = useQuery({
    queryKey: ['analytics-daily'],
    queryFn: async () => {
      // Sept jours entiers, aujourd'hui compris ; un jour vide reste visible.
      const days = Array.from({ length: 7 }, (_, i) => {
        const date = startOfDay(6 - i)
        return { key: localDay(date), day: date.toLocaleDateString('fr-FR', { weekday: 'short' }), total: 0, dactylo: 0, qcm: 0 }
      })
      const byKey = new Map(days.map((d) => [d.key, d]))
      const rows = await fetchAll(() =>
        supabase
          .from('exercise_results')
          .select('id, created_at, result_type')
          .gte('created_at', startOfDay(6).toISOString())
          .order('created_at')
          .order('id')
      )
      for (const r of rows) {
        const d = byKey.get(localDay(r.created_at))
        if (!d) continue
        d.total += 1
        d[r.result_type === 'dactylographie' ? 'dactylo' : 'qcm'] += 1
      }
      return rows.length ? days : []
    },
  })

  // Stats globales
  const { data: globalStats, isLoading: loadingGlobal, isError: e2, refetch: r2 } = useQuery({
    queryKey: ['analytics-global'],
    queryFn: async () => {
      const counts = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('courses').select('*', { count: 'exact', head: true }).eq('published', true),
        supabase.from('exercise_results').select('*', { count: 'exact', head: true }),
        supabase.from('progress').select('*', { count: 'exact', head: true }).eq('completed', true),
      ])
      const failed = counts.find((c) => c.error)
      if (failed) throw failed.error
      const [totalUsers, totalCourses, totalExercises, totalResults] = counts.map((c) => c.count ?? 0)
      return { totalUsers, totalCourses, totalExercises, totalResults }
    },
  })

  // Top cours par leçons complétées
  const { data: topCourses = [], isLoading: loadingCourses, isError: e3, refetch: r3 } = useQuery({
    queryKey: ['analytics-top-courses'],
    queryFn: async () => {
      const rows = await fetchAll(() =>
        supabase
          .from('progress')
          .select('id, lessons:lesson_id(course_id, courses:course_id(title))')
          .eq('completed', true)
          .order('id')
      )
      const byCourse = {}
      for (const { lessons } of rows) {
        if (!lessons?.courses?.title) continue
        byCourse[lessons.course_id] ??= { id: lessons.course_id, title: lessons.courses.title, count: 0 }
        byCourse[lessons.course_id].count += 1
      }
      return Object.values(byCourse)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    },
  })

  // Apprenants les plus actifs
  const { data: topStudents = [], isLoading: loadingStudents, isError: e4, refetch: r4 } = useQuery({
    queryKey: ['analytics-top-students'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_results')
        .select('user_id, profiles:user_id(name)')
        .order('created_at', { ascending: false })
        .limit(500)

      if (error) throw error
      // Regroupé par compte : deux personnes peuvent porter le même nom.
      const byUser = {}
      for (const r of data) {
        byUser[r.user_id] ??= { id: r.user_id, name: r.profiles?.name ?? 'Inconnu', count: 0 }
        byUser[r.user_id].count += 1
      }
      return Object.values(byUser)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
    },
  })

  async function handleExportAll() {
    setExporting(true)
    try {
      const rows = await fetchAll(() =>
        supabase.from('exercise_results').select(RESULT_QUERY).order('created_at', { ascending: false }).order('id')
      )
      if (!rows.length) toast.error('Aucun résultat à exporter pour l’instant.')
      else downloadCsv(`learnit-resultats-${localDay(new Date())}.csv`, RESULT_CSV_HEADERS, rows.map(resultCsvRow))
    } catch {
      toast.error('Export impossible. Vérifiez votre connexion et réessayez.')
    } finally {
      setExporting(false)
    }
  }

  const maxCourse = topCourses.length ? topCourses[0].count : 1
  const maxStudent = topStudents.length ? topStudents[0].count : 1

  const isLoading = loadingGlobal || loadingDaily || loadingCourses || loadingStudents

  const cards = [
    { label: 'Utilisateurs', value: globalStats?.totalUsers ?? 0, icon: Users, tone: 'sky', to: '/admin/utilisateurs' },
    { label: 'Cours publiés', value: globalStats?.totalCourses ?? 0, icon: BookOpen, tone: 'coral', to: '/admin/cours' },
    { label: 'Exercices faits', value: globalStats?.totalExercises ?? 0, icon: Zap, tone: 'gold' },
    { label: 'Leçons terminées', value: globalStats?.totalResults ?? 0, icon: Target, tone: 'green' },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Statistiques"
        scene="chart"
        description="L’activité des apprenants, mesurée sur les résultats réellement enregistrés."
        actions={
          <Button variant="secondary" onClick={handleExportAll} loading={exporting}>
            {!exporting && <Download className="h-4 w-4" aria-hidden="true" />}
            Exporter les résultats
          </Button>
        }
      />

      {(e1 || e2 || e3 || e4) && (
        <div className="mb-8">
          <LoadError
            what="toutes les statistiques"
            onRetry={() => { if (e1) r1(); if (e2) r2(); if (e3) r3(); if (e4) r4() }}
          />
        </div>
      )}

      {/* Chiffres clés */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">Chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>

      {/* Détails */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Activité 7 jours */}
        <section aria-labelledby="activite" className="panel p-5 sm:p-6">
          <h2 id="activite" className="type-h3">Activité</h2>
          <p className="mt-1 text-sm text-muted-foreground">Exercices soumis sur 7 jours</p>
          {loadingDaily ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8" />)}
            </div>
          ) : dailyStats.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucun exercice sur cette période.</p>
          ) : (
            <div className="mt-4">
              <BarChart
                data={dailyStats.map((d) => ({ label: d.day, values: [d.dactylo, d.qcm] }))}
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
        <section aria-labelledby="top-cours" className="panel p-5 sm:p-6">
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
                <li key={c.id}>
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
        <section aria-labelledby="top-apprenants" className="panel p-5 sm:p-6">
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
                <li key={s.id}>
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
