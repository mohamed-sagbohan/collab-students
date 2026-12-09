import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
}

/**
 * Avatar à initiales. Aplat unique, aucune ombre ni dégradé :
 * il doit rester lisible et discret dans l'en-tête.
 * aria-hidden : le nom est toujours affiché à côté dans l'interface.
 */
export function Avatar({ name, size = 'md', className }) {
  const initials = (name || '?')
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-secondary font-medium text-secondary-foreground select-none shrink-0',
        SIZES[size] ?? SIZES.md,
        className
      )}
    >
      {initials}
    </span>
  )
}
