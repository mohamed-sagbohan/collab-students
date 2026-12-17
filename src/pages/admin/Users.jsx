import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { Trash2, Users, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_LABEL } from '../../lib/roles'
import { Skeleton } from '../../components/Skeleton'
import { useConfirm } from '../../components/ui/ConfirmDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { Avatar } from '../../components/ui/Avatar'
import { useToast } from '../../components/ui/Toast'
import { PageHeader } from '../../components/ui/PageHeader'
import { LoadError } from '../../components/ui/LoadError'
import { TableShell, Table, THead, TH, TBody, TR, TD, MobileCards } from '../../components/ui/Table'

const ROLES = ['apprenante', 'formateur', 'admin']
const PAGE_SIZE = 25

export default function AdminUsers() {
  const queryClient = useQueryClient()
  const confirm = useConfirm()
  const toast = useToast()
  const { user: currentUser } = useAuth()

  // Pagination + recherche CÔTÉ SERVEUR : la page reste rapide
  // quel que soit le nombre d'inscrits.
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')

  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(id)
  }, [search])

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['admin-users', page, debounced],
    queryFn: async () => {
      let q = supabase
        .from('profiles')
        .select('id, name, role, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
      if (debounced) q = q.ilike('name', `%${debounced.replace(/[%_]/g, '\\$&')}%`)
      const { data: rows, error, count } = await q
      if (error) throw error
      return { users: rows ?? [], count: count ?? 0 }
    },
    placeholderData: keepPreviousData,
  })

  const users = data?.users
  const totalCount = data?.count ?? 0
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  // Dernière personne de la dernière page supprimée : on recule d'une page.
  useEffect(() => {
    if (data && page > pageCount - 1) setPage(pageCount - 1)
  }, [data, page, pageCount])

  const refreshUsers = () => {
    for (const key of ['admin-users', 'admin-stats', 'admin-newcomers', 'analytics-global', 'students-directory']) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }

  const updateRole = useMutation({
    mutationFn: async ({ id, role }) => {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      refreshUsers()
      toast.success(`Rôle mis à jour : ${ROLE_LABEL[variables.role] ?? variables.role}.`)
    },
    onError: () => toast.error('Impossible de modifier le rôle. Réessayez.'),
  })

  const deleteUser = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.functions.invoke('delete-user', { body: { userId: id } })
      if (error) {
        const body = await error.context?.json?.().catch(() => null)
        throw new Error(body?.error ?? error.message)
      }
    },
    onSuccess: () => {
      refreshUsers()
      toast.success('Utilisateur supprimé.')
    },
    onError: () => toast.error("Impossible de supprimer l'utilisateur. Réessayez."),
  })

  const handleRole = async (target, role) => {
    if (role === 'admin') {
      const ok = await confirm({
        title: 'Donner tous les droits ?',
        description: `${target.name} pourra gérer les comptes, les cours et les messages de toute la plateforme.`,
        confirmLabel: 'Nommer administrateur',
      })
      if (!ok) return
    }
    updateRole.mutate({ id: target.id, role })
  }

  const handleDelete = async (id, name) => {
    const ok = await confirm({
      title: 'Supprimer cet utilisateur ?',
      description: `Le compte de "${name}" sera définitivement supprimé (profil, progression, résultats). Cette action est irréversible.`,
      confirmLabel: 'Supprimer',
      danger: true,
    })
    if (ok) deleteUser.mutate(id)
  }

  return (
    <div>

      <PageHeader
        eyebrow="Administration"
        title="Utilisateurs"
        scene="people"
        description={data ? `${totalCount} compte${totalCount !== 1 ? 's' : ''} inscrit${totalCount !== 1 ? 's' : ''}` : '—'}
      />

      {deleteUser.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">Erreur : {deleteUser.error?.message}</p>
      )}

      <label className="relative mb-6 block max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un utilisateur…"
          aria-label="Rechercher un utilisateur par nom"
          className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-muted-foreground"
        />
      </label>

      {isError && !data && <LoadError what="les comptes" onRetry={refetch} retrying={isFetching} />}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      )}

      {!isLoading && users?.length === 0 && (
        <EmptyState
          icon={Users}
          title={debounced ? 'Aucun utilisateur trouvé' : 'Aucun utilisateur'}
          description={debounced ? 'Essayez un autre nom.' : undefined}
        />
      )}

      {!isLoading && users?.length > 0 && (
        <div className="panel overflow-hidden">

          {/* Table desktop */}
          <TableShell stickyHeader>
            <Table>
              <THead sticky>
                <TH>Utilisateur</TH>
                <TH>Inscription</TH>
                <TH>Rôle</TH>
                <TH align="right"><span className="sr-only">Actions</span></TH>
              </THead>
              <TBody>
                {users.map((user) => {
                  const isSelf = user.id === currentUser?.id
                  return (
                    <TR key={user.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <Avatar name={user.name} className="w-9 h-9" />
                          <div>
                            <p className="font-medium text-foreground">{user.name}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">{user.id.slice(0, 8)}…</p>
                          </div>
                        </div>
                      </TD>
                      <TD className="text-sm text-muted-foreground">
                        {new Date(user.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </TD>
                      <TD>
                        <select
                          value={user.role}
                          onChange={(e) => handleRole(user, e.target.value)}
                          disabled={isSelf || updateRole.isPending}
                          title={isSelf ? 'Vous ne pouvez pas changer votre propre rôle' : undefined}
                          aria-label={`Rôle de ${user.name}`}
                          className="h-11 cursor-pointer rounded-lg border border-border bg-card px-3 text-sm text-foreground transition-colors hover:border-muted-foreground/60"
                        >
                          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] ?? r}</option>)}
                        </select>
                      </TD>
                      <TD align="right">
                        <button
                          onClick={() => handleDelete(user.id, user.name)}
                          disabled={isSelf}
                          aria-label={`Supprimer l'utilisateur ${user.name}`}
                          title={isSelf ? 'Vous ne pouvez pas supprimer votre propre compte' : undefined}
                          className="inline-flex items-center justify-center w-11 h-11 -my-2 text-muted-foreground hover:text-destructive transition-colors rounded-lg hover:bg-destructive/10 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </TD>
                    </TR>
                  )
                })}
              </TBody>
            </Table>
          </TableShell>

          {/* Cards mobile */}
          <MobileCards>
            {users.map((user) => {
              const isSelf = user.id === currentUser?.id
              return (
                <div key={user.id} className="flex items-center gap-3 p-4">
                  <Avatar name={user.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <select
                    value={user.role}
                    onChange={(e) => handleRole(user, e.target.value)}
                          disabled={isSelf || updateRole.isPending}
                          title={isSelf ? 'Vous ne pouvez pas changer votre propre rôle' : undefined}
                    aria-label={`Rôle de ${user.name}`}
                    className="h-11 shrink-0 cursor-pointer rounded-lg border border-border bg-card px-2 text-sm text-foreground"
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] ?? r}</option>)}
                  </select>
                  <button
                    onClick={() => handleDelete(user.id, user.name)}
                    disabled={isSelf}
                    aria-label={`Supprimer l'utilisateur ${user.name}`}
                    className="inline-flex items-center justify-center w-11 h-11 -mx-1.5 text-muted-foreground hover:text-destructive transition-colors rounded-lg hover:bg-destructive/10 shrink-0 disabled:opacity-30 disabled:pointer-events-none"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </MobileCards>

          {/* Pagination */}
          {pageCount > 1 && (
            <nav
              aria-label="Pagination des utilisateurs"
              className="flex items-center justify-between gap-3 px-4 py-3 border-t border-border"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || isFetching}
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
                disabled={page >= pageCount - 1 || isFetching}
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
