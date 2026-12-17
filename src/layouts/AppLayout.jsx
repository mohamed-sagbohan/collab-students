import { Outlet, useLocation } from 'react-router'
import Navbar from '../components/Navbar'
import BottomNav from '../components/BottomNav'
import BadgeUnlock from '../components/BadgeUnlock'
import ChatWidget, { ChatWidgetProvider } from '../components/chat/ChatWidget'
import CallHistoryWidget from '../components/calls/CallHistoryWidget'
import { SkipLink } from '../components/ui/SkipLink'
import { useStudentHeartbeat } from '../hooks/useChat'

export default function AppLayout() {
  const location = useLocation()
  // Pastilles « en ligne » côté staff : simple heartbeat en base (migration 030).
  useStudentHeartbeat()

  return (
    <ChatWidgetProvider>
      <div className="min-h-screen bg-background">
        <SkipLink />
        <Navbar />
        {/* Marges réservées aux boutons flottants (discussion, appels) :
            - en bas : la fin de page remonte au-dessus des boutons (et de la
              bottom nav mobile) ;
            - à droite, de lg à 1400 px : la colonne de contenu toucherait
              le coin des boutons, on la raccourcit d'autant. Au-delà, les
              boutons tiennent dans la marge. */}
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 pb-48 focus:outline-none sm:px-6 sm:py-10 sm:pb-48 lg:pb-36 lg:pr-24 min-[1400px]:pr-6">
          <div key={location.pathname} className="enter-fade">
            <Outlet />
          </div>
        </main>
        <BottomNav />
        <BadgeUnlock />
        <ChatWidget />
        <CallHistoryWidget />
      </div>
    </ChatWidgetProvider>
  )
}
