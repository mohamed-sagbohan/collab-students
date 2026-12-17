import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { GraduationCap, Menu } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { cn } from '../lib/utils'
import ChangePasswordDialog from '../components/ChangePasswordDialog'
import { SkipLink } from '../components/ui/SkipLink'
import { Breadcrumb } from '../components/ui/Breadcrumb'
import { useChatPresence, useStaffChatRealtime } from '../hooks/useChat'
import { useStaffCallsRealtime, useStaffMissedCallsBadge, useMarkCallBadgeSeen } from '../hooks/useCalls'
import StaffSidebar from './StaffSidebar'
import { navFor } from './staffNav'

/** Breakpoint `md` de Tailwind : au-delà, la barre latérale est permanente. */
const MD_BREAKPOINT_PX = 768

const COLLAPSED_KEY = 'learnit_sidebar_collapsed'

/* Fil d'Ariane du header de contenu — uniquement pour les pages de premier
   niveau : les pages profondes de l'éditeur affichent le leur. */
function LayoutBreadcrumb({ pathname, isAdmin }) {
  const { root, label, groups } = navFor(isAdmin ? 'admin' : 'formateur')
  if (pathname === root) return null
  const current = groups.flatMap((g) => g.links).find((l) => l.to === pathname)
  if (!current) return null
  return (
    <Breadcrumb
      items={[
        { label, to: root },
        { label: current.label },
      ]}
    />
  )
}

/** Signale l'équipe en ligne sur toutes ses pages, pas seulement la Messagerie :
    un appel sonne partout, l'apprenant doit donc pouvoir appeler. Composant à
    part pour ne pas redessiner le layout à chaque arrivée ou départ. */
function StaffPresence() {
  useChatPresence({ trackSelf: true })
  return null
}

export default function AdminLayout() {
  const { profile, logout } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSED_KEY) === '1' } catch { return false }
  })
  const toggleCollapsed = () => {
    setCollapsed(!collapsed)
    try { localStorage.setItem(COLLAPSED_KEY, collapsed ? '0' : '1') } catch { /* stockage indisponible */ }
  }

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
    const handler = () => { if (window.innerWidth >= MD_BREAKPOINT_PX) setSidebarOpen(false) }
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
      <StaffPresence />
      <SkipLink />

      {/* Barre latérale : toujours bleu nuit, dans les deux thèmes */}
      <aside
        className={cn(
          'sidebar dark fixed inset-y-0 left-0 z-30 hidden w-[4.5rem] flex-col text-foreground transition-[width] duration-200 motion-reduce:transition-none md:flex',
          !collapsed && 'lg:w-64'
        )}
      >
        <StaffSidebar
          mode={collapsed ? 'rail' : 'open'}
          profile={profile}
          logout={logout}
          onToggle={toggleCollapsed}
          onChangePassword={() => setPwOpen(true)}
          missedCallsBadge={missedCallsBadge}
        />
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true">
          <div className="enter-fade absolute inset-0 bg-foreground/25" />
        </div>
      )}
      <aside
        aria-label="Menu de navigation"
        className={cn(
          'sidebar dark fixed inset-y-0 left-0 z-50 flex w-72 flex-col text-foreground transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none md:hidden',
          sidebarOpen ? 'translate-x-0' : 'invisible -translate-x-full'
        )}
      >
        <StaffSidebar
          mode="drawer"
          profile={profile}
          logout={logout}
          onClose={() => setSidebarOpen(false)}
          onChangePassword={() => setPwOpen(true)}
          missedCallsBadge={missedCallsBadge}
        />
      </aside>

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />

      {/* Contenu */}
      <div className={cn('flex min-w-0 flex-1 flex-col transition-[margin] duration-200 motion-reduce:transition-none md:ml-[4.5rem]', !collapsed && 'lg:ml-64')}>

        {/* Top bar mobile */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background px-4 md:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Ouvrir le menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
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
