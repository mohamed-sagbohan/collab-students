import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Zap, Target, Users, Clock, Wifi, WifiOff, Keyboard, CheckCircle, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { acquireChannel } from '../../lib/realtimeChannel'
import { useOnlineStudents } from '../../hooks/useChat'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { PageHeader } from '../../components/ui/PageHeader'

function exportResultsCSV(results) {
  if (!results?.length) return
  const headers = ['date', 'apprenant', 'type', 'exercice', 'lecon', 'cours', 'wpm', 'precision', 'score_pct', 'duree_sec']
  const rows = results.map((r) => [
    new Date(r.created_at).toLocaleString('fr-FR'),
    r.profiles?.name ?? '',
    r.result_type,
    r.exercises?.title ?? '',
    r.exercises?.lessons?.title ?? '',
    r.exercises?.lessons?.courses?.title ?? '',
    r.wpm ?? '',
    r.accuracy ?? '',
    r.score_pct ?? '',
    r.elapsed_sec ?? '',
  ])
  const csv = [headers, ...rows].map((r) => r.map((v) => (String(v).includes(',') ? `"${v}"` : v)).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `learnit-suivi-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
  URL.revokeObjectURL(url)
}

const RESULT_QUERY = `
  id, result_type, score_pct, wpm, accuracy, elapsed_sec, created_at,
  profiles:user_id (name),
  exercises:exercise_id (
    title,
    lessons:lesson_id (title, courses:course_id (title))
  )
`

function ScoreBadge({ result }) {
  if (result.result_type === 'dactylographie') {
    const wpm = result.wpm ?? 0
    const variant = wpm >= 50 ? 'success' : wpm >= 30 ? 'primary' : wpm >= 15 ? 'warning' : 'destructive'
    return (
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge variant={variant} icon={Zap}>
          {wpm} wpm
        </StatusBadge>
        <span className="text-sm tabular-nums text-muted-foreground">{result.accuracy ?? 0} %</span>
      </div>
    )
  }
  const score = result.score_pct ?? 0
  const variant = score >= 80 ? 'success' : score >= 50 ? 'warning' : 'destructive'
  return (
    <StatusBadge variant={variant} icon={Target} className="shrink-0">
      {score} %
    </StatusBadge>
  )
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return `il y a ${s} s`
  const m = Math.floor(s / 60)
  if (m < 60) return `il y a ${m} min`
  const h = Math.floor(m / 60)
  return `il y a ${h} h`
}

export default function LiveMonitor() {
  const [connected, setConnected] = useState(false)
  const [newIds, setNewIds] = useState(new Set())
  const queryClient = useQueryClient()
  // Présence réelle (heartbeat < 3 min), rafraîchie par realtime + poll 20 s.
  const { data: onlineCount, isLoading: loadingOnline } = useOnlineStudents()

  const { data: results, isLoading } = useQuery({
    queryKey: ['live-monitor'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_results')
        .select(RESULT_QUERY)
        .order('created_at', { ascending: false })
        .limit(100)
      if (error) throw error
      return data ?? []
    },
    refetchInterval: 30_000,
  })

  // Realtime subscription
  useEffect(() => {
    const handle = acquireChannel('live-monitor', undefined, (channel) => {
      channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'exercise_results' }, async (payload) => {
        const { data } = await supabase
          .from('exercise_results')
          .select(RESULT_QUERY)
          .eq('id', payload.new.id)
          .single()
        if (data) {
          setNewIds((prev) => new Set([...prev, data.id]))
          setTimeout(() => setNewIds((prev) => { const s = new Set(prev); s.delete(data.id); return s }), 3000)
          queryClient.setQueryData(['live-monitor'], (old) => old ? [data, ...old].slice(0, 100) : [data])
        }
      })
    }, (status) => setConnected(status === 'SUBSCRIBED'))

    return () => { handle.remove() }
  }, [queryClient])

  const stats = useMemo(() => {
    if (!results?.length) return { total: 0, todayCount: 0, avgWpm: 0, avgScore: 0 }
    const today = new Date().toDateString()
    const todayResults = results.filter((r) => new Date(r.created_at).toDateString() === today)
    const dactyloResults = results.filter((r) => r.result_type === 'dactylographie' && r.wpm)
    const qcmResults = results.filter((r) => r.result_type === 'qcm' && r.score_pct !== null)
    const avgWpm = dactyloResults.length ? Math.round(dactyloResults.reduce((s, r) => s + r.wpm, 0) / dactyloResults.length) : 0
    const avgScore = qcmResults.length ? Math.round(qcmResults.reduce((s, r) => s + r.score_pct, 0) / qcmResults.length) : 0
    return { total: results.length, todayCount: todayResults.length, avgWpm, avgScore }
  }, [results])

  const cards = [
    { label: 'Résultats aujourd’hui', value: stats.todayCount, icon: Activity },
    { label: 'Apprenants en ligne', value: loadingOnline ? '—' : onlineCount ?? 0, icon: Users },
    { label: 'WPM moyen (dactylo)', value: stats.avgWpm || '—', icon: Keyboard },
    { label: 'Score moyen (QCM)', value: stats.avgScore ? `${stats.avgScore} %` : '—', icon: Target },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Suivi"
        title="Activité des apprenants"
        description="Les résultats d’exercices arrivent ici dès qu’ils sont soumis."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => exportResultsCSV(results)}
              disabled={!results?.length}
              aria-label="Exporter les résultats en CSV"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Exporter CSV</span>
            </Button>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              {connected ? (
                <>
                  <Wifi className="h-4 w-4" aria-hidden="true" />
                  En direct
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                  Reconnexion…
                </>
              )}
            </p>
          </>
        }
      />

      {/* Chiffres */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">Chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>

      {/* Flux */}
      <section aria-labelledby="flux">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
          <h2 id="flux" className="type-h3">Dernières soumissions</h2>
          <p className="text-sm text-muted-foreground">{results?.length ?? 0} résultats</p>
        </div>

        {isLoading && (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        )}

        {!isLoading && (!results || results.length === 0) && (
          <EmptyState
            icon={Activity}
            title="Aucune activité pour l’instant"
            description="Les résultats des apprenants apparaîtront ici dès qu’ils soumettront un exercice."
            className="border-0"
          />
        )}

        {!isLoading && results && results.length > 0 && (
          <ul className="divide-y divide-border border-b border-border">
            {results.map((result) => {
              const isNew = newIds.has(result.id)
              const courseName = result.exercises?.lessons?.courses?.title
              const exerciseName = result.exercises?.title

              return (
                <li
                  key={result.id}
                  className={`flex items-center gap-3 border-l-2 py-4 pl-3 transition-colors sm:pl-4 ${
                    isNew ? 'border-foreground bg-muted' : 'border-transparent'
                  }`}
                >
                  <Avatar name={result.profiles?.name} />

                  <div className="min-w-0 flex-1">
                    <div className="mb-0.5 flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {result.profiles?.name ?? 'Apprenant'}
                      </span>
                      {isNew && (
                        <span className="shrink-0 text-xs font-medium text-foreground">Nouveau</span>
                      )}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {result.result_type === 'dactylographie'
                        ? <><Keyboard className="mr-1 inline h-4 w-4" aria-hidden="true" />Dactylo</>
                        : <><CheckCircle className="mr-1 inline h-4 w-4" aria-hidden="true" />QCM</>
                      }
                      {exerciseName && <> · <span className="text-foreground">{exerciseName}</span></>}
                      {courseName && <> · <span className="hidden sm:inline">{courseName}</span></>}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <ScoreBadge result={result} />
                    <span className="hidden items-center gap-1 text-sm text-muted-foreground sm:inline-flex">
                      <Clock className="h-4 w-4" aria-hidden="true" /> {timeAgo(result.created_at)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
