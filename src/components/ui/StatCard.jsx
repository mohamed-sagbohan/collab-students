import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { IconTile } from './IconTile'

/**
 * Carte de chiffre clé, commune à tous les espaces. Devient un lien si `to`
 * est fourni : seules les cartes cliquables se soulèvent. `tone` colore la
 * touche de l'icône pour se repérer ; le sens reste porté par le libellé.
 * `children` : complément sous le libellé (barre de progression…).
 */
export function StatCard({ icon, label, value, unit, tone, to, loading, trailing, className, children }) {
  const content = (
    <div
      className={cn(
        'flex h-full flex-col rounded-lg border border-border bg-card p-4 sm:p-5',
        to && 'lift group-hover:border-primary/40',
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between">
        <IconTile icon={icon} tone={tone} />
        {trailing}
      </div>
      <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
        {loading ? '—' : value}
        {unit && !loading && <span className="ml-1.5 text-sm font-normal tracking-normal text-muted-foreground">{unit}</span>}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      {children && <div className="mt-auto pt-3">{children}</div>}
    </div>
  )

  if (!to) return content
  return (
    <Link to={to} className="group block h-full">
      {content}
    </Link>
  )
}
