import { Link } from 'react-router'
import { cn } from '@/lib/utils'

/**
 * Carte de statistique réutilisée sur les tableaux de bord.
 * Devient un lien si `to` est fourni. Aucun halo, aucune animation :
 * la valeur est affichée immédiatement, même en reduced-motion.
 * L'icône reste neutre — la couleur ne doit pas porter l'information.
 */
export function StatCard({ icon: Icon, label, value, to, loading, trailing, className }) {
  const shown = loading ? '—' : value

  const content = (
    <div
      className={cn(
        'h-full rounded-lg border border-border bg-card p-5 transition-colors',
        to && 'group-hover:border-primary/40',
        className
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-muted">
          <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        </span>
        {trailing}
      </div>
      <p className="type-h2 tabular-nums text-foreground">{shown}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="group block h-full">
        {content}
      </Link>
    )
  }
  return content
}
