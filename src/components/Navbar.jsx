import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router'
import { GraduationCap, BookOpen, LayoutDashboard, ChevronDown, ClipboardList } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { ThemeToggle } from './ThemeToggle'
import SearchBar from './SearchBar'
import NotificationBell from './NotificationBell'
import ProfileMenu from './ProfileMenu'
import { ROLE_LABEL } from '../lib/roles'
import ChangePasswordDialog from './ChangePasswordDialog'
import { NavItem } from './ui/NavItem'
import { Avatar } from './ui/Avatar'
import { DonateLink } from './public/PublicHeader'
import { cn } from '../lib/utils'

/**
 * En-tête de l'espace apprenant. Statique, filet bas, fond papier :
 * la navigation reste discrète et le contenu garde la priorité.
 */
export default function Navbar() {
  const { profile } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-4 sm:px-6">

        {/* Marque */}
        <Link
          to="/dashboard"
          aria-label="LearnIT — tableau de bord"
          className="flex min-h-11 shrink-0 items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">LearnIT</span>
        </Link>

        {/* Navigation principale */}
        <nav aria-label="Navigation principale" className="hidden h-16 items-stretch md:flex">
          <NavItem to="/dashboard" icon={LayoutDashboard} label="Tableau de bord" />
          <NavItem to="/cours" icon={BookOpen} label="Cours" />
          <NavItem to="/resultats" icon={ClipboardList} label="Résultats" />
        </nav>

        {/* Recherche */}
        <div className="ml-auto hidden w-full max-w-xs justify-end sm:flex">
          <SearchBar />
        </div>

        {/* Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:ml-0 sm:gap-1">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          <DonateLink labelClassName="hidden lg:inline" />

          <NotificationBell />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Ouvrir le menu du profil"
              className="flex min-h-11 items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-muted"
            >
              <Avatar name={profile?.name} size="sm" />
              <span className="hidden text-left lg:block">
                <span className="block max-w-[10rem] truncate text-sm font-medium leading-none text-foreground">
                  {profile?.name}
                </span>
                <span className="mt-1 block text-xs capitalize leading-none text-muted-foreground">
                  {ROLE_LABEL[profile?.role]}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  'hidden h-4 w-4 text-muted-foreground transition-transform lg:block',
                  menuOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <div className="enter-fade absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-lg border border-border bg-card shadow-card">
                <ProfileMenu
                  onClose={() => setMenuOpen(false)}
                  onChangePassword={() => setPwOpen(true)}
                  searchInMenu
                />
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Hors du dropdown : survit à sa fermeture */}
      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </header>
  )
}
