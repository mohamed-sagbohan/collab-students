import { Outlet, useLocation } from 'react-router'
import Navbar from '../components/Navbar'
import BottomNav from '../components/BottomNav'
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
        {/* pb-24 : laisse la place à la bottom nav mobile */}
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 pb-28 focus:outline-none sm:px-6 sm:py-10 lg:pb-10">
          <div key={location.pathname} className="enter-fade">
            <Outlet />
          </div>
        </main>
        <BottomNav />
        <ChatWidget />
        <CallHistoryWidget />
      </div>
    </ChatWidgetProvider>
  )
}
