import { cn } from '@/lib/utils'

/** État vide réutilisable — icône + titre + description + action optionnelle. */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-8 text-center sm:p-10', className)}>
      {Icon && (
        <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-muted">
          <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        </span>
      )}
      <p className="type-h3 text-foreground">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
