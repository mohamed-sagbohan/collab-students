import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation } from 'react-router'
import { LayoutDashboard, BookOpen, Users, Activity, LogOut, GraduationCap, Menu, X, BarChart3, PenSquare, MessageCircle, KeyRound, Phone } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { ThemeToggle } from '../components/ThemeToggle'
import ChangePasswordDialog from '../components/ChangePasswordDialog'
import { SkipLink } from '../components/ui/SkipLink'
import { NavItem } from '../components/ui/NavItem'
import { Avatar } from '../components/ui/Avatar'
import { Breadcrumb } from '../components/ui/Breadcrumb'
import { useStaffUnreadTotal, useStaffChatRealtime } from '../hooks/useChat'
import { useStaffCallsRealtime, useStaffMissedCallsBadge, useMarkCallBadgeSeen } from '../hooks/useCalls'

/** Breakpoint `lg` de Tailwind : au-delà, la sidebar est permanente. */
const LG_BREAKPOINT_PX = 1024

const instructorLinks = [
  { to: '/formateur',            icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/formateur/suivi',      icon: Activity,        label: 'Suivi en direct' },
  { to: '/formateur/messagerie', icon: MessageCircle,   label: 'Messagerie' },
  { to: '/formateur/appels',     icon: Phone,           label: 'Historique des appels' },
  { to: '/formateur/editeur',    icon: PenSquare,       label: 'Mes cours' },
]

const adminLinks = [
  { to: '/admin',             icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/admin/utilisateurs',icon: Users,           label: 'Utilisateurs' },
  { to: '/admin/cours',       icon: BookOpen,        label: 'Cours' },
  { to: '/admin/suivi',       icon: Activity,        label: 'Suivi en direct' },
  { to: '/admin/messagerie',  icon: MessageCircle,   label: 'Messagerie' },
  { to: '/admin/appels',      icon: Phone,           label: 'Historique des appels' },
  { to: '/admin/analytics',   icon: BarChart3,       label: 'Analytics' },
  { to: '/admin/editeur',     icon: PenSquare,       label: 'Éditeur' },
]

/* Fil d'Ariane du header de contenu — uniquement pour les pages de premier
   niveau : les pages profondes de l'éditeur affichent le leur. */
function LayoutBreadcrumb({ pathname, isAdmin }) {
  const root = isAdmin ? '/admin' : '/formateur'
  if (pathname === root) return null
  const links = isAdmin ? adminLinks : instructorLinks
  const current = links.find((l) => l.to === pathname)
  if (!current) return null
  return (
    <Breadcrumb
      items={[
        { label: isAdmin ? 'Administration' : 'Espace formateur', to: root },
        { label: current.label },
      ]}
    />
  )
}

function SidebarContent({ profile, logout, onClose, onChangePassword, missedCallsBadge }) {
  const links = profile?.role === 'admin' ? adminLinks : instructorLinks
  // Badge de non-lus : compteur seul (p_limit 0), sans charger la liste.
  const chatUnread = useStaffUnreadTotal()

  return (
    <div className="flex h-full flex-col">
      {/* En-tête de la barre latérale */}
      <div className="border-b border-border p-5">
        <div className="flex items-center justify-between">
          <Link to={profile?.role === 'admin' ? '/admin' : '/formateur'} className="flex min-h-11 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-semibold leading-none tracking-tight">LearnIT</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {profile?.role === 'admin' ? 'Administration' : 'Espace formateur'}
              </span>
            </span>
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le menu"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Profil */}
        <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
          <Avatar name={profile?.name} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{profile?.name}</p>
            <p className="text-xs capitalize text-muted-foreground">{profile?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigation de l’espace" className="flex-1 overflow-y-auto p-3">
        <p className="px-3 py-2 text-xs font-medium text-muted-foreground">Navigation</p>
        <div className="flex flex-col gap-0.5">
          {links.map(({ to, icon, label }) => (
            <NavItem
              key={to}
              to={to}
              end
              onClick={onClose}
              icon={icon}
              label={label}
              variant="pill"
              className="px-3"
              badge={
                label === 'Suivi en direct' ? (
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    <span className="sr-only">En direct</span>
                  </span>
                ) : label === 'Messagerie' && chatUnread > 0 ? (
                  <span
                    className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground"
                    aria-label={`${chatUnread} message${chatUnread > 1 ? 's' : ''} non lu${chatUnread > 1 ? 's' : ''}`}
                  >
                    {chatUnread > 9 ? '9+' : chatUnread}
                  </span>
                ) : label === 'Historique des appels' && missedCallsBadge > 0 ? (
                  <span
                    className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-medium text-destructive-foreground"
                    aria-label={`${missedCallsBadge} appel${missedCallsBadge > 1 ? 's' : ''} manqué${missedCallsBadge > 1 ? 's' : ''}`}
                  >
                    {missedCallsBadge > 9 ? '9+' : missedCallsBadge}
                  </span>
                ) : undefined
              }
            />
          ))}
        </div>
      </nav>

      {/* Pied de la barre latérale */}
      <div className="space-y-1 border-t border-border p-3">
        <div className="px-3 py-1">
          <ThemeToggle />
        </div>
        <button
          type="button"
          onClick={() => {
            onClose?.()
            onChangePassword?.()
          }}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          Modifier mon mot de passe
        </button>
        <button
          type="button"
          onClick={logout}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Déconnexion
        </button>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const { profile, logout } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)

  // Canal realtime unique du chat côté staff (alimente le cache React Query,
  // aucun state React ici — pas de re-render du layout).
  useStaffChatRealtime()
  useStaffCallsRealtime()

  // Badge « appels manqués » : curseur « vu » en base (call_badge_reads,
  // migration 037), marqué à chaque visite de la page /appels.
  const markCallsSeen = useMarkCallBadgeSeen()
  useEffect(() => {
    if (location.pathname === '/formateur/appels' || location.pathname === '/admin/appels') markCallsSeen()
  }, [location.pathname, markCallsSeen])
  const missedCallsBadge = useStaffMissedCallsBadge()

  useEffect(() => {
    const handler = () => { if (window.innerWidth >= LG_BREAKPOINT_PX) setSidebarOpen(false) }
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [sidebarOpen])

  useEffect(() => {
    if (!sidebarOpen) return
    const handler = (e) => { if (e.key === 'Escape') setSidebarOpen(false) }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [sidebarOpen])

  return (
    <div className="min-h-screen flex bg-background">
      <SkipLink />

      {/* Sidebar desktop */}
      <aside className="hidden lg:flex w-64 min-h-screen bg-card border-r border-border flex-col shrink-0 fixed top-0 left-0 bottom-0 z-30">
        <SidebarContent profile={profile} logout={logout} onChangePassword={() => setPwOpen(true)} missedCallsBadge={missedCallsBadge} />
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true">
          <div className="enter-fade absolute inset-0 bg-foreground/25" />
        </div>
      )}
      <aside
        aria-label="Menu de navigation"
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-72 flex-col border-r border-border bg-card transition-transform duration-300 ease-out motion-reduce:transition-none lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
        <SidebarContent
          profile={profile}
          logout={logout}
          onClose={() => setSidebarOpen(false)}
          onChangePassword={() => setPwOpen(true)}
          missedCallsBadge={missedCallsBadge}
        />
      </aside>

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />

      {/* Contenu */}
      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">

        {/* Top bar mobile */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold">LearnIT</span>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 overflow-auto p-4 focus:outline-none sm:p-6 lg:p-10">
          <div key={location.pathname} className="enter-fade mx-auto max-w-6xl">
            <LayoutBreadcrumb pathname={location.pathname} isAdmin={profile?.role === 'admin'} />
            <Outlet />
          </div>
        </main>
      </div>

    </div>
  )
}
