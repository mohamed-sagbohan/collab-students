import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Target, Users, Wifi, WifiOff, Keyboard, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { RESULT_QUERY, RESULT_CSV_HEADERS, resultCsvRow } from '../../lib/results'
import { downloadCsv } from '../../lib/csv'
import { localDay, startOfDay } from '../../lib/dates'
import { LoadError } from '../../components/ui/LoadError'
import { acquireChannel } from '../../lib/realtimeChannel'
import { useOnlineStudents } from '../../hooks/useChat'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { Button } from '../../components/ui/Button'
import { ResultRow } from '../../components/staff/ResultRow'
import { PageHeader } from '../../components/ui/PageHeader'

export default function LiveMonitor() {
  const [connected, setConnected] = useState(false)
  const [newIds, setNewIds] = useState(new Set())
  const queryClient = useQueryClient()
  // Présence réelle (heartbeat < 3 min), rafraîchie par realtime + poll 20 s.
  const { data: onlineCount, isLoading: loadingOnline } = useOnlineStudents()

  const { data: results, isLoading, isError, refetch, isFetching } = useQuery({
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

  // Compté à part : la liste s'arrête aux 100 derniers résultats.
  const { data: todayCount } = useQuery({
    queryKey: ['live-today'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('exercise_results')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', startOfDay().toISOString())
      if (error) throw error
      return count ?? 0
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
          queryClient.setQueryData(['live-monitor'], (old) => [data, ...(old ?? []).filter((r) => r.id !== data.id)].slice(0, 100))
          queryClient.invalidateQueries({ queryKey: ['live-today'] })
        }
      })
    }, (status) => setConnected(status === 'SUBSCRIBED'))

    return () => { handle.remove() }
  }, [queryClient])

  const stats = useMemo(() => {
    const average = (type, field) => {
      const values = (results ?? []).filter((r) => r.result_type === type && r[field] != null).map((r) => r[field])
      return values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : null
    }
    return { avgWpm: average('dactylographie', 'wpm'), avgScore: average('qcm', 'score_pct') }
  }, [results])

  const cards = [
    { label: 'Résultats aujourd’hui', value: todayCount ?? '—', icon: Activity, tone: 'gold' },
    { label: 'Apprenants en ligne', value: loadingOnline ? '—' : onlineCount ?? 0, icon: Users, tone: 'sky' },
    { label: 'Vitesse moyenne (mots/min)', value: stats.avgWpm ?? '—', icon: Keyboard, tone: 'coral' },
    { label: 'Score moyen aux quiz', value: stats.avgScore != null ? `${stats.avgScore} %` : '—', icon: Target, tone: 'green' },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Suivi"
        title="Activité des apprenants"
        scene="live"
        description="Les résultats d’exercices arrivent ici dès qu’ils sont soumis."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => downloadCsv(`learnit-suivi-${localDay(new Date())}.csv`, RESULT_CSV_HEADERS, results.map(resultCsvRow))}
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
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>

      {/* Flux */}
      <section aria-labelledby="flux">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
          <h2 id="flux" className="type-h3">Dernières soumissions</h2>
          <p className="text-sm text-muted-foreground">{results?.length ?? 0} résultat{results?.length > 1 ? 's' : ''}</p>
        </div>

        {isLoading && (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        )}

        {isError && !results && <LoadError what="les résultats" onRetry={refetch} retrying={isFetching} />}

        {!isLoading && results?.length === 0 && (
          <EmptyState
            icon={Activity}
            title="Aucune activité pour l’instant"
            description="Les résultats des apprenants apparaîtront ici dès qu’ils soumettront un exercice."
            className="border-0"
          />
        )}

        {!isLoading && results && results.length > 0 && (
          <ul className="panel-list">
            {results.map((r) => <ResultRow key={r.id} result={r} isNew={newIds.has(r.id)} />)}
          </ul>
        )}
      </section>
    </div>
  )
}
