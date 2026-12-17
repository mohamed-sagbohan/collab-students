import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

/**
 * Item de navigation unifié (le pattern actif/inactif était dupliqué
 * entre Navbar et AdminLayout). Trois variantes :
 *  - `tab`    : onglet de la navbar apprenant
 *  - `pill`   : item de la sidebar formateur/admin
 *  - `bottom` : item de la bottom nav mobile (icône + libellé empilés)
 * Toutes les cibles font au moins 44 px de haut.
 */
const BASE = {
  tab: 'relative inline-flex min-h-11 items-center gap-2 px-3 whitespace-nowrap text-sm font-medium transition-colors',
  pill: 'group relative flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors',
  bottom:
    'flex flex-col items-center justify-center gap-1 flex-1 min-h-11 min-w-11 py-1.5 rounded-md text-xs font-medium transition-colors',
}

/* L'état actif est porté par un filet d'accent : sous l'onglet pour `tab`,
   contre le bord de la barre latérale pour `pill`. */
const ACTIVE = {
  tab: 'text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-primary',
  pill: 'bg-foreground/10 text-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-primary',
  bottom: 'text-primary',
}

const INACTIVE = {
  tab: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  pill: 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
  bottom: 'text-muted-foreground hover:text-foreground',
}

const ICON = {
  tab: 'w-4 h-4',
  pill: 'w-5 h-5',
  bottom: 'w-5 h-5',
}

export function NavItem({ to, icon: Icon, label, variant = 'tab', end, badge, onClick, title, className, labelClassName }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      title={title}
      className={({ isActive }) =>
        cn(BASE[variant], isActive ? ACTIVE[variant] : INACTIVE[variant], className)
      }
    >
      {Icon && (
        <Icon
          className={cn(ICON[variant], 'shrink-0', variant === 'pill' && 'group-aria-[current=page]:text-primary')}
          aria-hidden="true"
        />
      )}
      <span className={labelClassName}>{label}</span>
      {badge}
    </NavLink>
  )
}
