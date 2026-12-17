import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Activity, ArrowRight } from 'lucide-react'
import { recentResultsQuery } from '../../lib/results'
import { Skeleton } from '../Skeleton'
import { EmptyState } from '../ui/EmptyState'
import { ResultRow } from './ResultRow'

/** Derniers exercices rendus, avec le lien vers le suivi complet. */
export default function RecentResults({ to }) {
  const { data, isLoading, isError } = useQuery(recentResultsQuery())
  return (
    <section aria-labelledby="activite-recente" className="min-w-0">
      <div className="flex items-center justify-between gap-3 pb-2">
        <h2 id="activite-recente" className="type-h3">Activité récente</h2>
        <Link to={to} className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary">
          Tout voir
          <span className="sr-only">: suivi en direct</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
      {isLoading ? (
        <Skeleton className="h-72" />
      ) : isError ? (
        <p role="alert" className="panel p-5 text-sm text-destructive">Impossible de charger l’activité. Rechargez la page.</p>
      ) : data.length === 0 ? (
        <EmptyState icon={Activity} title="Aucune activité pour l’instant" description="Les exercices rendus apparaîtront ici." />
      ) : (
        <ul className="panel-list">
          {data.map((r) => <ResultRow key={r.id} result={r} compact />)}
        </ul>
      )}
    </section>
  )
}
