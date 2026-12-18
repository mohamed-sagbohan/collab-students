import { useState } from 'react'
import { ChevronLeft, ChevronRight, Coins, Eye, EyeOff, HandCoins, Wallet } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadError } from '../../components/ui/LoadError'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Skeleton } from '../../components/Skeleton'
import { useToast } from '../../components/ui/Toast'
import { TableShell, Table, THead, TH, TBody, TR, TD, MobileCards } from '../../components/ui/Table'
import {
  DONATIONS_PAGE_SIZE,
  formatFcfa,
  useAdminDonations,
  useDonationTotals,
  useToggleDonorHidden,
} from '../../hooks/useDonations'

const STATUS = {
  SUCCESS: { label: 'Payé', variant: 'success' },
  PENDING: { label: 'En attente', variant: 'warning' },
  FAILED: { label: 'Échoué', variant: 'destructive' },
  CANCELLED: { label: 'Annulé', variant: 'neutral' },
  EXPIRED: { label: 'Expiré', variant: 'neutral' },
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const selectClass =
  'h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:border-muted-foreground/60'

function Visibility({ row, onToggle, pending }) {
  if (row.status !== 'SUCCESS' || !row.show_name) {
    return <span className="text-sm text-muted-foreground">Anonyme</span>
  }
  const Icon = row.hidden ? EyeOff : Eye
  return (
    <button
      type="button"
      onClick={() => onToggle(row)}
      disabled={pending}
      aria-label={row.hidden ? `Réafficher ${row.donor_name} dans la liste publique` : `Masquer ${row.donor_name} de la liste publique`}
      className="-my-2 inline-flex h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {row.hidden ? 'Masqué' : 'Affiché'}
    </button>
  )
}

export default function Donations() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const toast = useToast()
  const { data, isLoading, isError, refetch } = useAdminDonations({ status: status || null, page })
  const { data: totals, isLoading: loadingTotals } = useDonationTotals()
  const toggle = useToggleDonorHidden()

  const rows = data?.rows ?? []
  const total = data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / DONATIONS_PAGE_SIZE))

  const onToggle = (row) =>
    toggle.mutate(
      { id: row.id, hidden: !row.hidden },
      { onError: () => toast.error('Impossible de modifier l’affichage. Réessayez.') }
    )

  return (
    <div>
      <PageHeader
        eyebrow="Soutien"
        title="Dons"
        scene="trophy"
        description="Dons reçus par SasPay. Les montants payés sont confirmés par SasPay."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard icon={HandCoins} label="Dons payés" value={totals?.count ?? 0} loading={loadingTotals} />
        <StatCard icon={Wallet} label="Montant donné" value={formatFcfa(totals?.amount ?? 0)} loading={loadingTotals} />
        <StatCard icon={Coins} label="Reçu après frais" value={formatFcfa(totals?.net ?? 0)} loading={loadingTotals} />
      </div>

      <div className="mb-6">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(0)
          }}
          aria-label="Filtrer par statut"
          className={selectClass}
        >
          <option value="">Tous les dons</option>
          {Object.entries(STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {isError && rows.length === 0 && <LoadError what="les dons" onRetry={refetch} />}

      {!isLoading && !isError && rows.length === 0 && (
        <EmptyState
          icon={HandCoins}
          title={status ? 'Aucun don avec ce statut' : 'Aucun don pour l’instant'}
          description={status ? 'Essayez un autre filtre.' : 'Les dons faits depuis la page « Soutenir LearnIT » apparaîtront ici.'}
        />
      )}

      {rows.length > 0 && (
        <div className="panel overflow-hidden">
          <TableShell stickyHeader>
            <Table>
              <THead sticky>
                <TH>Donateur</TH>
                <TH>Montant</TH>
                <TH>Statut</TH>
                <TH>Date</TH>
                <TH>Liste publique</TH>
              </THead>
              <TBody>
                {rows.map((row) => (
                  <TR key={row.id}>
                    <TD>
                      <p className="font-medium text-foreground">{row.donor_name}</p>
                      <p className="text-sm text-muted-foreground">{row.donor_email}</p>
                      {row.message && <p className="mt-1 max-w-md text-sm text-foreground">« {row.message} »</p>}
                    </TD>
                    <TD className="whitespace-nowrap tabular-nums">
                      {formatFcfa(row.amount)}
                      {row.network && <p className="text-xs text-muted-foreground">{row.network}</p>}
                    </TD>
                    <TD>
                      <StatusBadge variant={STATUS[row.status]?.variant}>{STATUS[row.status]?.label ?? row.status}</StatusBadge>
                    </TD>
                    <TD className="whitespace-nowrap text-sm text-muted-foreground">{dateFmt.format(new Date(row.paid_at ?? row.created_at))}</TD>
                    <TD><Visibility row={row} onToggle={onToggle} pending={toggle.isPending} /></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableShell>

          <MobileCards>
            {rows.map((row) => (
              <div key={row.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{row.donor_name}</p>
                    <p className="truncate text-sm text-muted-foreground">{row.donor_email}</p>
                  </div>
                  <StatusBadge variant={STATUS[row.status]?.variant}>{STATUS[row.status]?.label ?? row.status}</StatusBadge>
                </div>
                <p className="text-sm tabular-nums text-foreground">
                  {formatFcfa(row.amount)} · <span className="text-muted-foreground">{dateFmt.format(new Date(row.paid_at ?? row.created_at))}</span>
                </p>
                {row.message && <p className="text-sm text-foreground">« {row.message} »</p>}
                <Visibility row={row} onToggle={onToggle} pending={toggle.isPending} />
              </div>
            ))}
          </MobileCards>

          {pageCount > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted-foreground">
              <span>Page {page + 1} sur {pageCount}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                  aria-label="Page précédente"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page + 1 >= pageCount}
                  aria-label="Page suivante"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
