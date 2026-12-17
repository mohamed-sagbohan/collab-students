import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { MessageCircle, Search, ArrowLeft, SquarePen, Archive, ArchiveRestore, ChevronLeft, ChevronRight, Phone, Video } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { cn, timeAgo } from '../../lib/utils'
import { useCallContext } from '../../components/calls/callContext'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/Skeleton'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { useToast } from '../../components/ui/Toast'
import ChatThread from '../../components/chat/ChatThread'
import { StatusBadge } from '../../components/ui/StatusBadge'
import {
  useStaffConversations,
  STAFF_CONVERSATIONS_PAGE_SIZE,
  useChatMessages,
  useSendMessage,
  useConversationChannel,
  useChatPresence,
  useStudentsDirectory,
  useStartConversation,
  useSetConversationArchived,
  useDeleteMessage,
  useEditMessage,
  useConversationReads,
  useToggleReaction,
} from '../../hooks/useChat'

export default function Messaging() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [activeId, setActiveId] = useState(null)
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(0)
  const [tab, setTab] = useState('active') // 'active' | 'archived'
  // Nouveau message initié par le staff
  const [newMsgOpen, setNewMsgOpen] = useState(false)
  const [studentSearch, setStudentSearch] = useState('')
  // Fil fraîchement créé, pas encore dans la liste (masquée tant
  // qu'aucun message n'existe) — sert de secours à `active`.
  const [draft, setDraft] = useState(null)

  // Recherche CÔTÉ SERVEUR, débouncée ; changer d'onglet ou de recherche
  // ramène à la première page.
  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(id)
  }, [search])

  function selectTab(next) {
    setTab(next)
    setPage(0)
  }

  const { data, isLoading, isError, isFetching } = useStaffConversations({
    archived: tab === 'archived',
    search: debounced,
    page,
  })
  const conversations = useMemo(() => data?.conversations ?? [], [data])
  const activeCount = data?.active_count ?? 0
  const archivedCount = data?.archived_count ?? 0
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / STAFF_CONVERSATIONS_PAGE_SIZE))

  // Le staff se signale en ligne (seul le staff occupe ce canal depuis la
  // migration 030) : le widget apprenante affiche « équipe en ligne ».
  // Les pastilles des apprenantes viennent du RPC (heartbeat en base).
  useChatPresence({ trackSelf: true })

  const { data: students = [], isLoading: loadingStudents } = useStudentsDirectory(newMsgOpen)
  const startConversation = useStartConversation()
  const setArchived = useSetConversationArchived()
  const { call: activeCall, startCall } = useCallContext()

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase()
    if (!q) return students
    return students.filter((s) => (s.name ?? '').toLowerCase().includes(q))
  }, [students, studentSearch])

  // Fil ouvert, gardé même s'il quitte la liste (archivé, autre recherche) :
  // sans cela il se fermait, et sur téléphone il n'y avait plus de retour.
  const [opened, setOpened] = useState(null)
  const active =
    conversations.find((c) => c.id === activeId) ??
    [opened, draft].find((c) => c && c.id === activeId) ??
    null
  // Boîte vraiment vide ; une recherche ou un onglet vide garde ses commandes.
  const inboxEmpty = !debounced && tab === 'active' && activeCount === 0 && archivedCount === 0 && !draft

  // Le fil fraîchement créé apparaît en tête de liste tant que la liste
  // serveur ne le connaît pas (elle masque les conversations sans message).
  const listItems = useMemo(() => {
    if (tab === 'active' && draft && !conversations.some((c) => c.id === draft.id)) {
      return [draft, ...conversations]
    }
    return conversations
  }, [draft, conversations, tab])

  async function toggleArchive(conv) {
    const next = !conv.archived
    try {
      await setArchived.mutateAsync({ conversationId: conv.id, archived: next })
      setOpened({ ...conv, archived: next })
      toast.success(next ? 'Conversation archivée.' : 'Conversation réactivée.')
    } catch {
      /* toast d'erreur déjà géré par le hook */
    }
  }

  const { messages, isLoading: loadingMessages, isError: errorMessages, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useChatMessages(activeId)
  const sendMessage = useSendMessage(activeId)
  const deleteMessage = useDeleteMessage(activeId)
  const editMessage = useEditMessage(activeId)
  const toggleReaction = useToggleReaction(activeId)
  // Canal de la conversation ouverte : typing uniquement (les INSERT arrivent
  // déjà par le canal global chat-staff monté dans AdminLayout).
  const { sendTyping, peerTyping } = useConversationChannel({ conversationId: activeId, withPostgres: false })

  // « Vu » : seul le curseur de l'apprenante compte (pas ceux des collègues).
  const reads = useConversationReads(activeId)
  const peerLastReadAt = useMemo(
    () => reads.find((r) => r.user_id === active?.student_id)?.last_read_at ?? null,
    [reads, active?.student_id]
  )

  const markStaffRead = useCallback(
    async (convId) => {
      if (!convId || !user) return
      await supabase.from('chat_reads').upsert(
        { conversation_id: convId, user_id: user.id, last_read_at: new Date().toISOString() },
        { onConflict: 'conversation_id,user_id' }
      )
      // Compteurs recalculés côté serveur (liste paginée + badge sidebar).
      queryClient.invalidateQueries({ queryKey: ['staff-conversations'] })
    },
    [user, queryClient]
  )

  function openConversation(conv) {
    setActiveId(conv.id)
    setOpened(conv)
    markStaffRead(conv.id)
  }

  async function startWith(student) {
    try {
      const convId = await startConversation.mutateAsync(student.id)
      const fresh = {
        id: convId,
        student_id: student.id,
        student_name: student.name,
        last_message: null,
        last_message_at: null,
        unread_count: 0,
        archived: false,
        online: student.online ?? false,
      }
      setDraft(fresh)
      setNewMsgOpen(false)
      setStudentSearch('')
      selectTab('active')
      openConversation(conversations.find((c) => c.id === convId) ?? fresh)
    } catch {
      toast.error("Impossible d'ouvrir ce fil. Réessayez.")
    }
  }

  // Si des messages arrivent dans le fil qu'on est en train de lire,
  // on garde le compteur à zéro (la liste est ré-invalidée par chat-staff).
  useEffect(() => {
    if (!activeId) return
    const conv = conversations.find((c) => c.id === activeId)
    if (conv?.unread_count > 0 && document.hasFocus()) {
      markStaffRead(activeId)
    }
  }, [conversations, activeId, markStaffRead])

  return (
    <div>
      <PageHeader
        eyebrow="Messagerie"
        eyebrowIcon={MessageCircle}
        title="Questions des apprenants"
        scene="messages"
        description="Répondez en direct — chaque apprenant a un fil de discussion unique, partagé par toute l'équipe."
        actions={
          <Button variant="secondary" onClick={() => setNewMsgOpen(true)}>
            <SquarePen className="h-4 w-4" aria-hidden="true" />
            Nouveau message
          </Button>
        }
      />

      {isError && (
        <EmptyState
          icon={MessageCircle}
          title="Impossible de charger la messagerie"
          description="Vérifiez votre connexion puis rechargez la page. Si le problème persiste, la migration 017 n'est peut-être pas appliquée."
        />
      )}

      {!isError && !isLoading && inboxEmpty && (
        <EmptyState
          icon={MessageCircle}
          title="Aucune conversation pour l'instant"
          description="Dès qu'un apprenant posera une question depuis son espace, elle apparaîtra ici en temps réel. Vous pouvez aussi écrire en premier."
          action={
            <Button variant="secondary" onClick={() => setNewMsgOpen(true)}>
              <SquarePen className="h-4 w-4" aria-hidden="true" />
              Écrire à un apprenant
            </Button>
          }
        />
      )}

      {!isError && (isLoading || !inboxEmpty) && (
        <div className="flex h-[min(44rem,calc(100dvh-13rem))] min-h-[24rem] panel overflow-hidden">

          {/* ── Liste des conversations ── */}
          <div
            className={cn(
              'w-full sm:w-80 sm:border-r border-border flex-col shrink-0 min-h-0',
              activeId ? 'hidden sm:flex' : 'flex'
            )}
          >
            <div className="shrink-0 space-y-3 border-b border-border p-3">
              {/* Actives / Archivées */}
              <div className="flex gap-4 border-b border-border" role="tablist" aria-label="Filtrer les conversations">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'active'}
                  onClick={() => selectTab('active')}
                  className={cn(
                    '-mb-px flex-1 border-b-2 pb-2 text-sm transition-colors',
                    tab === 'active'
                      ? 'border-foreground font-medium text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  Actives{activeCount > 0 ? ` (${activeCount})` : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'archived'}
                  onClick={() => selectTab('archived')}
                  className={cn(
                    '-mb-px flex-1 border-b-2 pb-2 text-sm transition-colors',
                    tab === 'archived'
                      ? 'border-foreground font-medium text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  Archivées{archivedCount > 0 ? ` (${archivedCount})` : ''}
                </button>
              </div>

              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un apprenant…"
                  aria-label="Rechercher un apprenant"
                  className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-muted-foreground"
                />
              </label>
            </div>

            <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
              {isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-3">
                    <Skeleton className="h-14" />
                  </div>
                ))}

              {!isLoading && listItems.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {search.trim()
                    ? 'Aucun apprenant ne correspond à cette recherche.'
                    : tab === 'archived'
                      ? 'Aucune conversation archivée.'
                      : 'Aucune conversation active.'}
                </p>
              )}

              {!isLoading &&
                listItems.map((conv) => {
                  const isActive = conv.id === activeId
                  const isOnline = !!conv.online
                  const previewBody =
                    conv.last_message?.body ??
                    (conv.last_message?.image_path
                      ? 'Photo'
                      : conv.last_message?.audio_path
                        ? 'Note vocale'
                        : '')
                  const preview = conv.last_message
                    ? `${conv.last_message.sender_id === user?.id ? 'Vous : ' : ''}${previewBody}`
                    : ''
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => openConversation(conv)}
                      aria-current={isActive ? 'true' : undefined}
                      className={cn(
                        'flex min-h-16 w-full items-center gap-3 border-l-2 px-3.5 py-3 text-left transition-colors',
                        isActive ? 'border-foreground bg-muted' : 'border-transparent hover:bg-muted/60'
                      )}
                    >
                      <span className="relative shrink-0">
                        <Avatar name={conv.student_name} size="lg" />
                        {isOnline && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-success border-2 border-card"
                            title="En ligne"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium text-foreground">
                            {conv.student_name}
                            {isOnline && <span className="sr-only"> (en ligne)</span>}
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {timeAgo(conv.last_message_at)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center justify-between gap-2">
                          <span className="truncate text-sm text-muted-foreground">{preview}</span>
                          {conv.unread_count > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-medium text-background">
                              {conv.unread_count > 9 ? '9+' : conv.unread_count}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  )
                })}
            </div>

            {/* Pagination (au-delà de 30 conversations) */}
            {pageCount > 1 && (
              <nav
                aria-label="Pagination des conversations"
                className="flex items-center justify-between gap-2 px-3 py-2 border-t border-border shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0 || isFetching}
                  aria-label="Page précédente"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-sm text-muted-foreground" aria-live="polite">
                  Page {page + 1} / {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={page >= pageCount - 1 || isFetching}
                  aria-label="Page suivante"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>

          {/* ── Fil de discussion ── */}
          <div className={cn('flex-1 flex-col min-w-0 min-h-0', activeId ? 'flex' : 'hidden sm:flex')}>
            {!active ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <MessageCircle className="mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />
                <p className="text-base font-medium text-foreground">Sélectionnez une conversation</p>
                <p className="mt-1 max-w-[18rem] text-sm leading-relaxed text-muted-foreground">
                  Choisissez un apprenant dans la liste pour lire sa question et lui répondre.
                </p>
              </div>
            ) : (
              <div
                key={active.id}
                className="flex h-full min-h-0 flex-col"
              >
                {/* En-tête du fil */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    aria-label="Revenir à la liste des conversations"
                    className="sm:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <Avatar name={active.student_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{active.student_name}</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {active.online ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
                          En ligne
                        </>
                      ) : (
                        'Hors ligne — il recevra une notification'
                      )}
                    </p>
                  </div>
                  {active.archived && (
                    <StatusBadge variant="neutral" className="shrink-0 hidden sm:inline-flex">
                      Archivée
                    </StatusBadge>
                  )}
                  <button
                    type="button"
                    onClick={() => startCall({ conversationId: active.id, callType: 'audio', peerName: active.student_name })}
                    disabled={activeCall.status !== 'idle' || !active.online}
                    aria-label={`Appel audio avec ${active.student_name}`}
                    title={active.online ? 'Appel audio' : 'Apprenant hors ligne'}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startCall({ conversationId: active.id, callType: 'video', peerName: active.student_name })}
                    disabled={activeCall.status !== 'idle' || !active.online}
                    aria-label={`Appel vidéo avec ${active.student_name}`}
                    title={active.online ? 'Appel vidéo' : 'Apprenant hors ligne'}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Video className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleArchive(active)}
                    disabled={setArchived.isPending}
                    aria-label={active.archived ? 'Désarchiver la conversation' : 'Archiver la conversation'}
                    title={active.archived ? 'Désarchiver' : 'Archiver'}
                    className="inline-flex items-center justify-center w-11 h-11 -my-1 -mr-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 disabled:opacity-50"
                  >
                    {active.archived ? (
                      <ArchiveRestore className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Archive className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <ChatThread
                  key={active.id}
                  messages={messages}
                  isLoading={loadingMessages}
                  isError={errorMessages}
                  hasNextPage={hasNextPage}
                  fetchNextPage={fetchNextPage}
                  isFetchingNextPage={isFetchingNextPage}
                  currentUserId={user?.id}
                  onSend={(vars) => sendMessage.mutateAsync(vars)}
                  sending={sendMessage.isPending}
                  onDelete={(m) =>
                    deleteMessage.mutate({ messageId: m.id, audioPath: m.audio_path ?? null, imagePath: m.image_path ?? null })
                  }
                  onEdit={(id, body) => editMessage.mutateAsync({ messageId: id, body })}
                  onToggleReaction={(m, emoji, active) => toggleReaction.mutate({ messageId: m.id, emoji, active })}
                  sendTyping={sendTyping}
                  peerTyping={peerTyping}
                  peerLastReadAt={peerLastReadAt}
                  showSenderInfo
                  emptyTitle="Aucun message dans ce fil"
                  emptyDescription="Écrivez le premier message ci-dessous."
                  composerPlaceholder="Répondez à l'apprenant…"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Choix de l'apprenant pour un nouveau message ── */}
      <Dialog
        open={newMsgOpen}
        onClose={() => {
          setNewMsgOpen(false)
          setStudentSearch('')
        }}
        title="Nouveau message"
        description="Choisissez l'apprenant à qui écrire — son fil de discussion s'ouvrira."
      >
        <label className="relative mb-3 block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Rechercher un apprenant…"
            aria-label="Rechercher un apprenant"
            className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-muted-foreground"
          />
        </label>

        <div className="-mx-1 max-h-72 space-y-1 overflow-y-auto px-1">
          {loadingStudents &&
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="mb-1 h-12" />)}

          {!loadingStudents && filteredStudents.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aucun apprenant trouvé.
            </p>
          )}

          {!loadingStudents &&
            filteredStudents.map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() => startWith(student)}
                disabled={startConversation.isPending}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted disabled:opacity-50"
              >
                <span className="relative shrink-0">
                  <Avatar name={student.name} />
                  {student.online && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-success border-2 border-card"
                      title="En ligne"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="flex-1 text-sm font-medium text-foreground truncate">
                  {student.name}
                  {student.online && <span className="sr-only"> (en ligne)</span>}
                </span>
              </button>
            ))}
        </div>
      </Dialog>
    </div>
  )
}
