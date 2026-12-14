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
  pill: 'flex items-center gap-3 px-3 min-h-11 rounded-md text-sm font-medium border border-transparent transition-colors',
  bottom:
    'flex flex-col items-center justify-center gap-1 flex-1 min-h-11 min-w-11 py-1.5 rounded-md text-xs font-medium transition-colors',
}

/* `tab` : l'état actif est porté par un filet d'accent sous l'onglet, pas
   par une pastille teintée — le repère reste net sur le papier. */
const ACTIVE = {
  tab: 'text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-primary',
  pill: 'bg-primary/10 text-primary border-primary/20',
  bottom: 'text-primary',
}

const INACTIVE = {
  tab: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  pill: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  bottom: 'text-muted-foreground hover:text-foreground',
}

const ICON = {
  tab: 'w-4 h-4',
  pill: 'w-4 h-4',
  bottom: 'w-5 h-5',
}

export function NavItem({ to, icon: Icon, label, variant = 'tab', end, badge, onClick, className, labelClassName }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(BASE[variant], isActive ? ACTIVE[variant] : INACTIVE[variant], className)
      }
    >
      {Icon && <Icon className={cn(ICON[variant], 'shrink-0')} aria-hidden="true" />}
      <span className={labelClassName}>{label}</span>
      {badge}
    </NavLink>
  )
}
