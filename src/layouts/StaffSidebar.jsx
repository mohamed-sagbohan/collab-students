import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ChevronsUpDown, GraduationCap, KeyRound, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from 'lucide-react'
import { cn } from '../lib/utils'
import { ROLE_LABEL } from '../lib/roles'
import { useTheme } from '../contexts/ThemeContext'
import { NavItem } from '../components/ui/NavItem'
import { Avatar } from '../components/ui/Avatar'
import { useStaffUnreadTotal } from '../hooks/useChat'
import { navFor } from './staffNav'

/* Trois états :
   - `drawer` : tiroir du téléphone, toujours complet ;
   - `open`   : icônes seules sur tablette, complète à partir de `lg` ;
   - `rail`   : icônes seules partout (réduite par la personne).
   Logo, icônes et avatar partagent le même axe vertical (36 px du bord), dans
   tous les états : rien ne se décale quand on réduit la barre.
   Les libellés masqués restent lus par les lecteurs d'écran. */
const MODES = {
  drawer: {
    label: '',
    wide: '',
    narrow: 'hidden',
    count: 'ml-auto',
    menu: 'inset-x-3 bottom-full mb-1',
  },
  open: {
    label: 'sr-only lg:not-sr-only',
    wide: 'hidden lg:block',
    narrow: 'lg:hidden',
    count: 'absolute right-1 top-1 lg:static lg:ml-auto',
    menu: 'bottom-2 left-full ml-2 w-64 lg:inset-x-3 lg:bottom-full lg:mb-1 lg:ml-0 lg:w-auto',
  },
  rail: {
    label: 'sr-only',
    wide: 'hidden',
    narrow: '',
    count: 'absolute right-1 top-1',
    menu: 'bottom-2 left-full ml-2 w-64',
  },
}

const iconButton =
  'h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground'

function CountBadge({ count, noun, className }) {
  if (!count) return null
  return (
    <span
      className={cn(
        'flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground',
        className
      )}
    >
      <span aria-hidden="true">{count > 9 ? '9+' : count}</span>
      <span className="sr-only">{count} {noun}{count > 1 ? 's' : ''}</span>
    </span>
  )
}

/* Compte : une seule ligne en bas de la barre, qui ouvre thème, mot de passe
   et déconnexion. La navigation garde ainsi toute la hauteur. */
function AccountMenu({ profile, logout, m, onChangePassword }) {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const dark = theme === 'dark'

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      // Échap ferme d'abord ce menu, pas le tiroir qui le contient.
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const items = [
    { icon: dark ? Sun : Moon, label: dark ? 'Passer en mode clair' : 'Passer en mode sombre', run: () => setTheme(dark ? 'light' : 'dark') },
    { icon: KeyRound, label: 'Changer mot de passe', run: onChangePassword },
    { icon: LogOut, label: 'Déconnexion', run: logout },
  ]

  return (
    <div
      ref={rootRef}
      className="relative shrink-0 border-t border-border p-3"
      onBlur={(e) => { if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) setOpen(false) }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={open ? 'menu-compte' : undefined}
        title="Mon compte"
        className={cn(
          'flex min-h-12 w-full items-center gap-3 rounded-lg px-1.5 text-left transition-colors hover:bg-foreground/5',
          open && 'bg-foreground/5'
        )}
      >
        <Avatar name={profile?.name} />
        <span className={cn('min-w-0 flex-1', m.label)}>
          <span className="block truncate text-sm font-medium leading-tight">{profile?.name}</span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{ROLE_LABEL[profile?.role]}</span>
        </span>
        <ChevronsUpDown className={cn('mr-1.5 h-4 w-4 shrink-0 text-muted-foreground', m.wide)} aria-hidden="true" />
      </button>

      {open && (
        <div id="menu-compte" className={cn('absolute z-10 rounded-lg border border-border bg-card p-1.5 shadow-xl', m.menu)}>
          <div className={cn('border-b border-border px-3 pb-2.5 pt-1.5', m.narrow)}>
            <p className="truncate text-sm font-medium">{profile?.name}</p>
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[profile?.role]}</p>
          </div>
          <ul>
            {items.map(({ icon: Icon, label, run }) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => { setOpen(false); run() }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition-colors hover:bg-foreground/5"
                >
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function StaffSidebar({ profile, logout, mode, onClose, onToggle, onChangePassword, missedCallsBadge }) {
  const { root, label: spaceLabel, groups } = navFor(profile?.role)
  // Badge de non-lus : compteur seul (p_limit 0), sans charger la liste.
  const chatUnread = useStaffUnreadTotal()
  const m = MODES[mode]
  const expanded = mode === 'open'

  const badges = {
    live: (
      <span className={cn('h-2 w-2 shrink-0 rounded-full bg-success', m.count, mode === 'drawer' ? 'mr-1.5' : 'm-1.5 lg:mr-1.5')}>
        <span className="sr-only">En direct</span>
      </span>
    ),
    chat: <CountBadge count={chatUnread} noun="non lu" className={m.count} />,
    calls: <CountBadge count={missedCallsBadge} noun="manqué" className={m.count} />,
  }

  return (
    <div className="flex h-full flex-col">
      {/* Marque et réduction */}
      <div className={cn('flex shrink-0 justify-between px-3 py-3', mode === 'rail' ? 'flex-col gap-1' : 'items-center')}>
        <Link to={root} onClick={onClose} title={spaceLabel} className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg px-1.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className={m.label}>
            <span className="block text-base font-semibold leading-tight tracking-tight">LearnIT</span>
            <span className="block text-xs leading-tight text-muted-foreground">{spaceLabel}</span>
          </span>
        </Link>
        {mode === 'drawer' && (
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className={cn('flex', iconButton)}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={expanded ? 'Réduire le menu' : 'Agrandir le menu'}
            title={expanded ? 'Réduire le menu' : 'Agrandir le menu'}
            className={cn('hidden lg:flex', iconButton, mode === 'rail' && 'w-12')}
          >
            {expanded ? <PanelLeftClose className="h-5 w-5" aria-hidden="true" /> : <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Navigation de l’espace" className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-3">
        {groups.map(({ title, links }) => (
          <div key={title ?? 'principal'}>
            {title && (
              <div className="flex h-10 items-end px-3.5 pb-1.5">
                <p className={cn('text-xs font-medium leading-none text-muted-foreground', m.label)}>{title}</p>
                <span aria-hidden="true" className={cn('mb-2 w-full border-t border-border', m.narrow)} />
              </div>
            )}
            <ul className="space-y-0.5">
              {links.map(({ to, icon, label, badge }) => (
                <li key={to}>
                  <NavItem
                    to={to}
                    end={to === root}
                    onClick={onClose}
                    icon={icon}
                    label={label}
                    title={label}
                    variant="pill"
                    labelClassName={cn('truncate', m.label)}
                    badge={badge && badges[badge]}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <AccountMenu
        profile={profile}
        logout={logout}
        m={m}
        onChangePassword={() => {
          onClose?.()
          onChangePassword()
        }}
      />
    </div>
  )
}
