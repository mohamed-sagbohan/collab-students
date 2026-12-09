import { cn } from '@/lib/utils'

/** État vide réutilisable — icône + titre + description + action optionnelle. */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('bg-card rounded-lg border border-dashed border-border p-10 sm:p-12 text-center', className)}>
      {Icon && (
        <div className="w-14 h-14 bg-muted border border-border rounded-lg flex items-center justify-center mx-auto mb-5">
          <Icon className="w-6 h-6 text-muted-foreground" aria-hidden="true" />
        </div>
      )}
      <p className="type-h3 text-foreground mb-1">{title}</p>
      {description && (
        <p className="type-small text-muted-foreground max-w-sm mx-auto">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
