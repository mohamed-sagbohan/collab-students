import { useState } from 'react'
import { LayoutDashboard, BookOpen, Search, User } from 'lucide-react'
import { NavItem } from './ui/NavItem'
import { Dialog } from './ui/Dialog'
import SearchOverlay from './SearchOverlay'
import ProfileMenu from './ProfileMenu'
import ChangePasswordDialog from './ChangePasswordDialog'

/**
 * Barre de navigation basse pour mobile (espace apprenant uniquement).
 * Fixée au bord bas, filet supérieur, fond opaque : elle ne flotte pas
 * au-dessus du contenu et ne se superpose jamais à un bouton.
 */
export default function BottomNav() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)

  const actionClass =
    'flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'

  return (
    <>
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto flex h-16 max-w-md items-stretch px-2">
          <NavItem to="/dashboard" icon={LayoutDashboard} label="Accueil" variant="bottom" />
          <NavItem to="/cours" icon={BookOpen} label="Cours" variant="bottom" />
          <button type="button" onClick={() => setSearchOpen(true)} className={actionClass}>
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Recherche</span>
          </button>
          <button type="button" onClick={() => setProfileOpen(true)} className={actionClass}>
            <User className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Profil</span>
          </button>
        </div>
      </nav>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      <Dialog open={profileOpen} onClose={() => setProfileOpen(false)} title="Profil" className="max-w-xs pb-2">
        <div className="-mx-6 border-t border-border sm:-mx-8">
          <ProfileMenu
            onClose={() => setProfileOpen(false)}
            onChangePassword={() => setPwOpen(true)}
            themeAlways
          />
        </div>
      </Dialog>

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  )
}
