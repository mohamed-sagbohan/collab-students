import { useEffect, useState } from 'react'
import { Phone, Video, Search, ChevronLeft, ChevronRight, PhoneIncoming, PhoneOutgoing } from 'lucide-react'
import { useCallContext } from '../../components/calls/callContext'
import { useStaffCalls, STAFF_CALLS_PAGE_SIZE, formatDuration } from '../../hooks/useCalls'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadError } from '../../components/ui/LoadError'
import { Avatar } from '../../components/ui/Avatar'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Skeleton } from '../../components/Skeleton'
import { TableShell, Table, THead, TH, TBody, TR, TD, MobileCards } from '../../components/ui/Table'

// Dérivé de callStatusMeta(call).variant : la couleur gère déjà le cas
// 'ringing' périmé traité comme manqué (voir useCalls.callStatusMeta) —
// on reconstruit juste le libellé texte adapté à une colonne dédiée
// (callStatusMeta mélange libellé et durée, utile pour la pilule du fil
// de chat mais pas pour ce tableau qui a sa propre colonne Durée).
function statusLabel(call, variant) {
  if (variant === 'destructive') {
    if (call.status === 'declined') return 'Refusé'
    if (call.status === 'failed') return 'Échec'
    return 'Manqué'
  }
  if (variant === 'success') return 'Terminé'
  return 'En cours'
}

function statusVariant(status) {
  if (status === 'ended') return 'success'
  if (['declined', 'failed', 'missed'].includes(status)) return 'destructive'
  return 'neutral'
}

function durationLabel(call) {
  if (!call.answered_at || !call.ended_at) return '—'
  const secs = Math.max(0, Math.round((new Date(call.ended_at) - new Date(call.answered_at)) / 1000))
  return formatDuration(secs)
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const selectClass =
  'h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:border-muted-foreground/60'

export default function CallHistory() {
  const { call: activeCall, startCall } = useCallContext()

  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [callType, setCallType] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(id)
  }, [search])

  useEffect(() => setPage(0), [callType, status])

  const { calls, total, isLoading, isError, refetch } = useStaffCalls({
    callType: callType || null,
    status: status || null,
    search: debounced,
    page,
  })
  const pageCount = Math.max(1, Math.ceil(total / STAFF_CALLS_PAGE_SIZE))

  const callBack = (row, type) => {
    if (activeCall.status !== 'idle') return
    startCall({ conversationId: row.conversation_id, callType: type, peerName: row.student_name })
  }

  return (
    <div>
      <PageHeader
        eyebrow="Historique"
        title="Appels"
        scene="phone"
        description={`${isLoading ? '—' : total} appel${total !== 1 ? 's' : ''} au total`}
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative block max-w-sm flex-1">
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
        <select
          value={callType}
          onChange={(e) => setCallType(e.target.value)}
          aria-label="Filtrer par type d'appel"
          className={selectClass}
        >
          <option value="">Tous types</option>
          <option value="audio">Audio</option>
          <option value="video">Vidéo</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filtrer par statut"
          className={selectClass}
        >
          <option value="">Tous statuts</option>
          <option value="ended">Terminé</option>
          <option value="missed">Manqué</option>
          <option value="declined">Refusé</option>
          <option value="failed">Échec</option>
        </select>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {isError && calls.length === 0 && <LoadError what="les appels" onRetry={refetch} />}

      {!isLoading && !isError && calls.length === 0 && (
        <EmptyState
          icon={Phone}
          title={debounced || callType || status ? 'Aucun appel trouvé' : 'Aucun appel pour l’instant'}
          description={debounced || callType || status ? 'Essayez d’autres filtres.' : undefined}
        />
      )}

      {!isLoading && calls.length > 0 && (
        <div className="panel overflow-hidden">

          <TableShell stickyHeader>
            <Table>
              <THead sticky>
                <TH>Apprenant</TH>
                <TH>Type</TH>
                <TH>Sens</TH>
                <TH>Statut</TH>
                <TH>Durée</TH>
                <TH>Date</TH>
                <TH align="right"><span className="sr-only">Actions</span></TH>
              </THead>
              <TBody>
                {calls.map((row) => {
                  const variant = statusVariant(row.status)
                  return (
                    <TR key={row.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <Avatar name={row.student_name} className="w-9 h-9" />
                          <p className="font-medium text-foreground">{row.student_name}</p>
                        </div>
                      </TD>
                      <TD>
                        {row.call_type === 'video'
                          ? <Video className="h-4 w-4 text-muted-foreground" aria-label="Vidéo" />
                          : <Phone className="h-4 w-4 text-muted-foreground" aria-label="Audio" />}
                      </TD>
                      <TD className="text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          {row.caller_is_student
                            ? <PhoneIncoming className="h-4 w-4" aria-hidden="true" />
                            : <PhoneOutgoing className="h-4 w-4" aria-hidden="true" />}
                          {row.caller_is_student ? 'Reçu' : 'Sortant'}
                        </span>
                      </TD>
                      <TD>
                        <StatusBadge variant={variant}>{statusLabel(row, variant)}</StatusBadge>
                      </TD>
                      <TD className="text-sm tabular-nums text-muted-foreground">{durationLabel(row)}</TD>
                      <TD className="text-sm text-muted-foreground">{dateFmt.format(new Date(row.started_at))}</TD>
                      <TD align="right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => callBack(row, 'audio')}
                            disabled={activeCall.status !== 'idle'}
                            aria-label={`Rappeler ${row.student_name} en audio`}
                            className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                          >
                            <Phone className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => callBack(row, 'video')}
                            disabled={activeCall.status !== 'idle'}
                            aria-label={`Rappeler ${row.student_name} en vidéo`}
                            className="-my-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                          >
                            <Video className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>
          </TableShell>

          <MobileCards>
            {calls.map((row) => {
              const variant = statusVariant(row.status)
              return (
                <div key={row.id} className="flex items-center gap-3 p-4">
                  <Avatar name={row.student_name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{row.student_name}</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {row.call_type === 'video' ? 'Vidéo' : 'Audio'} · {statusLabel(row, variant)}
                      {row.status === 'ended' && ` · ${durationLabel(row)}`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{dateFmt.format(new Date(row.started_at))}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => callBack(row, row.call_type)}
                    disabled={activeCall.status !== 'idle'}
                    aria-label={`Rappeler ${row.student_name}`}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                  >
                    {row.call_type === 'video'
                      ? <Video className="h-4 w-4" aria-hidden="true" />
                      : <Phone className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              )
            })}
          </MobileCards>

          {pageCount > 1 && (
            <nav
              aria-label="Pagination des appels"
              className="flex items-center justify-between gap-3 border-t border-border px-4 py-3"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Précédent
              </button>
              <span className="text-sm text-muted-foreground" aria-live="polite">
                Page {page + 1} / {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={page >= pageCount - 1}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              >
                Suivant
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}

        </div>
      )}
    </div>
  )
}
