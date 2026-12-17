import { cn } from '@/lib/utils'

const PADDINGS = {
  none: '',
  sm: 'p-4',
  md: 'p-4 sm:p-6',
  lg: 'p-6 sm:p-8',
}

/**
 * Carte de base — posée sur la page : tranche et ombre communes.
 * `interactive` la soulève au survol.
 */
export function Card({ as: Tag = 'div', interactive = false, padding = 'md', className, children, ...props }) {
  return (
    <Tag
      className={cn(
        'bg-card border border-border rounded-lg shadow-card',
        PADDINGS[padding] ?? PADDINGS.md,
        interactive && 'lift hover:border-primary/40',
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}
