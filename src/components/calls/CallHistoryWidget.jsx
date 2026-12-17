import { useEffect, useMemo, useState } from 'react'
import { useChatOpen } from '../chat/ChatWidget'
import { useSearchParams } from 'react-router'
import { Phone, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useCallContext } from './callContext'
import { useConversationCalls, useConversationCallsRealtime, isMissedCall, useCallBadgeSeenAt, useMarkCallBadgeSeen } from '../../hooks/useCalls'
import { useMyConversation, useChatPresence } from '../../hooks/useChat'
import CallHistoryList from './CallHistoryList'

/**
 * Widget flottant dédié à l'historique des appels, distinct du widget de
 * chat (le fil de discussion ne doit plus rien afficher des appels — voir
 * [[feedback-ui-inline-content-density]]). Réservé à l'apprenante ; le
 * staff a sa propre page dédiée (/formateur/appels, /admin/appels).
 */
export default function CallHistoryWidget() {
  const { profile } = useAuth()
  if (profile?.role !== 'apprenante') return null
  return <CallHistoryWidgetInner />
}

function CallHistoryWidgetInner() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()

  // Les deux panneaux flottants occupent le même coin : quand la discussion
  // s'ouvre, l'historique se ferme et son bouton s'efface (il recouvrait le
  // bouton d'envoi du message).
  const chatOpen = useChatOpen()
  useEffect(() => {
    if (chatOpen) setOpen(false)
  }, [chatOpen])

  // Deep-link ?appels=ouvert (lien de la notification « Appel manqué »,
  // même pattern que ?chat=ouvert dans ChatWidget) — consommé puis retiré.
  useEffect(() => {
    if (searchParams.get('appels') === 'ouvert') {
      setOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('appels')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  // Passif : ne crée jamais la conversation (contrairement à ChatWidget) —
  // sans conversation, il n'y a de toute façon aucun appel à lister.
  const { conversationId } = useMyConversation()
  // Chargé même bouton fermé : nécessaire pour le badge d'appels manqués.
  const { calls } = useConversationCalls(conversationId)
  // Topic dédié conv-calls-<id> : le topic du chat appartient au widget
  // de chat (un topic = un canal depuis supabase-js 2.110).
  useConversationCallsRealtime(conversationId)

  const online = useChatPresence()
  const staffOnline = useMemo(
    () => [...online.values()].some((m) => m.role === 'staff'),
    [online]
  )
  const { call: activeCall, startCall } = useCallContext()
  const canCall = staffOnline && activeCall.status === 'idle' && !!conversationId
  const onCallBack = canCall ? (callType) => startCall({ conversationId, callType, peerName: 'Support LearnIT' }) : undefined

  // Badge « appels manqués » : curseur « vu » en base (call_badge_reads,
  // migration 037), marqué à chaque ouverture du panneau.
  const seenAt = useCallBadgeSeenAt()
  const markSeen = useMarkCallBadgeSeen()
  useEffect(() => {
    if (open) markSeen()
  }, [open, markSeen])
  const missedCount = calls.filter(
    (c) => c.caller_id !== user.id && isMissedCall(c) && (!seenAt || new Date(c.started_at) > new Date(seenAt))
  ).length

  return (
    <>
      {/* Bouton flottant — empilé au-dessus de celui du chat. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Fermer l’historique des appels' : 'Voir l’historique des appels'}
        aria-expanded={open}
        hidden={chatOpen}
        className="floating-button fixed bottom-40 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-card transition-colors hover:bg-muted lg:bottom-24 lg:right-6"
      >
        {open ? <X className="w-5 h-5" aria-hidden="true" /> : <Phone className="w-5 h-5" aria-hidden="true" />}
        {!open && missedCount > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-destructive px-1 text-xs font-medium text-destructive-foreground"
            aria-label={`${missedCount} appel${missedCount > 1 ? 's' : ''} manqué${missedCount > 1 ? 's' : ''}`}
          >
            {missedCount > 9 ? '9+' : missedCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Historique des appels"
          className="enter-fade fixed inset-0 z-50 flex flex-col overflow-hidden bg-card pb-[env(safe-area-inset-bottom)] sm:inset-auto sm:bottom-[9.5rem] sm:right-6 sm:h-[min(28rem,calc(100dvh-13rem))] sm:w-[340px] sm:border sm:border-border sm:rounded-lg sm:shadow-card sm:pb-0"
        >
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
              <Phone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="flex-1 text-sm font-semibold text-foreground">Appels</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer l’historique des appels"
              className="inline-flex items-center justify-center w-11 h-11 -my-1 -mr-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <CallHistoryList calls={calls} currentUserId={user.id} onCallBack={onCallBack} />
          </div>
        </div>
      )}
    </>
  )
}
