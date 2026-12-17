import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { MessageCircle, X, Phone, Video } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../ui/Toast'
import { useCallContext } from '../calls/callContext'
import ChatThread from './ChatThread'
import {
  useMyConversation,
  useChatMessages,
  useSendMessage,
  useDeleteMessage,
  useEditMessage,
  useConversationChannel,
  useChatPresence,
  useMyUnread,
  useConversationReads,
  useToggleReaction,
  fetchFullMessage,
  appendToCache,
} from '../../hooks/useChat'

/**
 * Widget de chat flottant de l'apprenante + son contexte d'ouverture.
 *
 * Deux contextes séparés pour éviter les re-renders en cascade :
 *  - ChatApiContext : callbacks stables (openChat/closeChat) — consommé par
 *    LessonReader et n'importe quelle page, ne change jamais.
 *  - ChatStateContext : état open/lessonContext — consommé UNIQUEMENT par
 *    le widget lui-même.
 */
const ChatApiContext = createContext(null)
const ChatStateContext = createContext(null)

export function useChatWidget() {
  return useContext(ChatApiContext)
}

/** Panneau de chat ouvert ? (pour les autres boutons flottants) */
export function useChatOpen() {
  return useContext(ChatStateContext)?.open ?? false
}

export function ChatWidgetProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [lessonContext, setLessonContext] = useState(null)

  const openChat = useCallback((opts) => {
    if (opts?.lesson) setLessonContext(opts.lesson)
    setOpen(true)
  }, [])
  const closeChat = useCallback(() => setOpen(false), [])

  const api = useMemo(() => ({ openChat, closeChat }), [openChat, closeChat])
  const state = useMemo(
    () => ({ open, setOpen, lessonContext, setLessonContext, openChat, closeChat }),
    [open, lessonContext, openChat, closeChat]
  )

  return (
    <ChatApiContext.Provider value={api}>
      <ChatStateContext.Provider value={state}>{children}</ChatStateContext.Provider>
    </ChatApiContext.Provider>
  )
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export default function ChatWidget() {
  const { profile } = useAuth()
  // Réservé à l'espace apprenante ; le staff a sa page Messagerie.
  if (profile?.role !== 'apprenante') return null
  return <ChatWidgetInner />
}

function ChatWidgetInner() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const { open, lessonContext, setLessonContext, openChat, closeChat } = useContext(ChatStateContext)
  const [searchParams, setSearchParams] = useSearchParams()
  const [everOpened, setEverOpened] = useState(false)

  const { conversationId, ensureConversation, ensuring } = useMyConversation()
  const { unread, markRead } = useMyUnread(conversationId)

  const openRef = useRef(open)
  openRef.current = open
  const markReadRef = useRef(markRead)
  markReadRef.current = markRead

  // Réception d'un message : append au fil + non-lus ou lecture immédiate.
  const onInsert = useCallback(
    (row) => {
      if (row.sender_id === user.id) return
      fetchFullMessage(row.id).then((full) => {
        if (full) appendToCache(queryClient, row.conversation_id, full)
      }).catch((err) => {
        // Le message sera récupéré au prochain refetch du fil.
        console.warn('Chargement du message reçu :', err?.message ?? err)
      })
      if (openRef.current && document.hasFocus()) {
        markReadRef.current()
      } else {
        queryClient.invalidateQueries({ queryKey: ['chat-unread', row.conversation_id] })
      }
    },
    [user.id, queryClient]
  )

  const { sendTyping, peerTyping } = useConversationChannel({
    conversationId,
    withPostgres: true,
    onInsert,
  })

  // Présence : seul le STAFF se signale sur ce canal (migration 030) —
  // on le lit pour l'en-tête du panneau. La présence de l'apprenante
  // passe par le heartbeat en base (useStudentHeartbeat dans AppLayout).
  const online = useChatPresence()
  const staffOnline = useMemo(
    () => [...online.values()].some((m) => m.role === 'staff'),
    [online]
  )

  const { call: activeCall, startCall } = useCallContext()
  const canCall = staffOnline && activeCall.status === 'idle' && !!conversationId

  // Les messages ne sont chargés qu'à partir de la première ouverture.
  const { messages, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useChatMessages(
    everOpened ? conversationId : null
  )
  const sendMessage = useSendMessage(conversationId)
  const deleteMessage = useDeleteMessage(conversationId)
  const editMessage = useEditMessage(conversationId)
  const toggleReaction = useToggleReaction(conversationId)

  // « Vu » : mon message est lu dès qu'un membre du staff (n'importe
  // lequel, le fil est partagé) a un curseur postérieur à son envoi.
  const reads = useConversationReads(everOpened ? conversationId : null)
  const peerLastReadAt = useMemo(() => {
    let max = null
    for (const r of reads) {
      if (r.user_id !== user.id && (!max || r.last_read_at > max)) max = r.last_read_at
    }
    return max
  }, [reads, user.id])

  // Première ouverture : créer la conversation si besoin.
  useEffect(() => {
    if (!open) return
    setEverOpened(true)
    if (!conversationId && !ensuring) {
      ensureConversation().catch(() =>
        toast.error('Impossible d’ouvrir la discussion. Vérifiez votre connexion et réessayez.')
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, conversationId])

  // Lecture : à l'ouverture, puis au retour de focus tant que c'est ouvert.
  useEffect(() => {
    if (!open || !conversationId) return
    markReadRef.current()
    const onFocus = () => {
      if (document.visibilityState === 'visible') markReadRef.current()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [open, conversationId])

  // Deep-link ?chat=ouvert (lien des notifications) — consommé puis retiré.
  useEffect(() => {
    if (searchParams.get('chat') === 'ouvert') {
      openChat()
      const next = new URLSearchParams(searchParams)
      next.delete('chat')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, openChat, setSearchParams])

  // Focus trap + Échap (pattern du Dialog maison) quand le panneau est ouvert.
  const panelRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement
    const getFocusable = () => Array.from(panelRef.current?.querySelectorAll(FOCUSABLE) ?? [])
    const textarea = panelRef.current?.querySelector('textarea')
    ;(textarea ?? getFocusable()[0])?.focus()

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeChat()
        return
      }
      if (e.key !== 'Tab') return
      const items = getFocusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      previouslyFocused?.focus?.()
    }
  }, [open, closeChat])

  // Verrou du scroll du body uniquement en plein écran mobile.
  useEffect(() => {
    if (!open) return
    const mq = window.matchMedia('(max-width: 639px)')
    const apply = () => {
      document.body.style.overflow = mq.matches ? 'hidden' : ''
    }
    apply()
    mq.addEventListener('change', apply)
    return () => {
      mq.removeEventListener('change', apply)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      {/* Bouton flottant */}
      <button
        type="button"
        onClick={() => (open ? closeChat() : openChat())}
        aria-label={open ? 'Fermer la discussion' : 'Ouvrir la discussion avec le support'}
        aria-expanded={open}
        className="floating-button fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-card transition-colors hover:bg-primary-hover lg:bottom-6 lg:right-6"
      >
        {open ? <X className="h-6 w-6" aria-hidden="true" /> : <MessageCircle className="h-6 w-6" aria-hidden="true" />}
        {!open && unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-destructive px-1 text-xs font-medium text-destructive-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Panneau */}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Discussion avec le support"
          className="enter-fade fixed inset-0 z-50 flex flex-col overflow-hidden bg-card pb-[env(safe-area-inset-bottom)] sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(32rem,calc(100dvh-8rem))] sm:w-[380px] sm:rounded-lg sm:border sm:border-border sm:pb-0 sm:shadow-card"
        >
          {/* En-tête */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
              <MessageCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Support LearnIT</p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {staffOnline && (
                  <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
                )}
                {staffOnline ? 'Un membre de l’équipe est en ligne' : 'Nous vous répondrons dès que possible'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startCall({ conversationId, callType: 'audio', peerName: 'Support LearnIT' })}
              disabled={!canCall}
              aria-label="Appel audio avec le support"
              title={staffOnline ? 'Appel audio' : 'Aucun membre de l’équipe en ligne'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => startCall({ conversationId, callType: 'video', peerName: 'Support LearnIT' })}
              disabled={!canCall}
              aria-label="Appel vidéo avec le support"
              title={staffOnline ? 'Appel vidéo' : 'Aucun membre de l’équipe en ligne'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              <Video className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Fermer la discussion"
              className="inline-flex items-center justify-center w-11 h-11 -my-1 -mr-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <ChatThread
            key={conversationId ?? 'nouvelle'}
            messages={messages}
            isLoading={everOpened && !!conversationId && isLoading}
            isError={isError}
            hasNextPage={hasNextPage}
            fetchNextPage={fetchNextPage}
            isFetchingNextPage={isFetchingNextPage}
            currentUserId={user.id}
            onSend={(vars) => sendMessage.mutateAsync(vars)}
            sending={sendMessage.isPending}
            onDelete={(m) =>
              deleteMessage.mutate({ messageId: m.id, audioPath: m.audio_path ?? null, imagePath: m.image_path ?? null })
            }
            onEdit={(id, body) => editMessage.mutateAsync({ messageId: id, body })}
            onToggleReaction={(m, emoji, active) => toggleReaction.mutate({ messageId: m.id, emoji, active })}
            disabled={!conversationId || ensuring}
            sendTyping={sendTyping}
            peerTyping={peerTyping}
            peerLastReadAt={peerLastReadAt}
            lessonContext={lessonContext}
            onClearLessonContext={() => setLessonContext(null)}
            showSenderInfo
            emptyTitle="Posez votre première question !"
            emptyDescription="Un formateur vous répondra ici. N'hésitez pas : il n'y a pas de mauvaise question."
            composerPlaceholder="Posez votre question…"
          />
        </div>
      )}
    </>
  )
}
