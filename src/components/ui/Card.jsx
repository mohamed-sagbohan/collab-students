import { cn } from '@/lib/utils'

const PADDINGS = {
  none: '',
  sm: 'p-4',
  md: 'p-4 sm:p-6',
  lg: 'p-6 sm:p-8',
}

/**
 * Carte de base — filet 1 px, rayon 8 px, ombre unique très basse.
 * `interactive` change le filet au survol, sans déplacement ni zoom.
 */
export function Card({ as: Tag = 'div', interactive = false, padding = 'md', className, children, ...props }) {
  return (
    <Tag
      className={cn(
        'bg-card border border-border rounded-lg shadow-card',
        PADDINGS[padding] ?? PADDINGS.md,
        interactive && 'transition-colors hover:border-primary/40',
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}
