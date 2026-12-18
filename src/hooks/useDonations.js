import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

export const DONATION_PRESETS = [500, 1000, 2000, 5000]
export const DONATION_MIN = 200

export const formatFcfa = (n) => `${Number(n).toLocaleString('fr-FR')} FCFA`

/** Appelle l'Edge Function « donations » et remonte son message d'erreur. */
async function callDonations(body) {
  const { data, error } = await supabase.functions.invoke('donations', { body })
  if (error) {
    const payload = await error.context?.json?.().catch(() => null)
    throw new Error(payload?.error ?? 'Le service de dons ne répond pas. Réessayez dans quelques minutes.')
  }
  return data
}

/** Nombre de dons reçus et prénoms des donateurs qui ont accepté d'apparaître. */
export function usePublicDonors() {
  return useQuery({
    queryKey: ['public-donors'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_public_donors')
      if (error) throw error
      return data ?? { count: 0, donors: [] }
    },
    staleTime: 60_000,
  })
}

/** Crée le don et la page de paiement SasPay ; renvoie { id, checkoutUrl }. */
export function useCreateDonation() {
  return useMutation({ mutationFn: (form) => callDonations({ action: 'create', ...form }) })
}

/** Statut d'un don, revérifié auprès de SasPay tant qu'il est en attente
    (toutes les 4 s pendant 2 min, puis on laisse la main au visiteur). */
export function useDonationStatus(id) {
  return useQuery({
    queryKey: ['donation-status', id],
    queryFn: () => callDonations({ action: 'status', id }),
    enabled: !!id,
    retry: 1,
    refetchInterval: (query) => {
      const pending = query.state.data?.status === 'PENDING'
      const young = query.state.dataUpdateCount < 30
      return pending && young ? 4000 : false
    },
  })
}

export const DONATIONS_PAGE_SIZE = 25

/** Liste des dons pour l'admin (lecture directe, protégée par RLS). */
export function useAdminDonations({ status, page }) {
  return useQuery({
    queryKey: ['admin-donations', status, page],
    queryFn: async () => {
      let query = supabase
        .from('donations')
        .select('id, donor_name, donor_email, show_name, hidden, message, amount, currency, status, net_amount, network, created_at, paid_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * DONATIONS_PAGE_SIZE, page * DONATIONS_PAGE_SIZE + DONATIONS_PAGE_SIZE - 1)
      if (status) query = query.eq('status', status)
      const { data, error, count } = await query
      if (error) throw error
      return { rows: data ?? [], total: count ?? 0 }
    },
    placeholderData: (previous) => previous,
  })
}

/** Total des dons reçus (montants payés) pour l'admin. */
export function useDonationTotals() {
  return useQuery({
    queryKey: ['admin-donations-totals'],
    queryFn: async () => {
      const { data, error } = await supabase.from('donations').select('amount, net_amount').eq('status', 'SUCCESS')
      if (error) throw error
      const rows = data ?? []
      return {
        count: rows.length,
        amount: rows.reduce((sum, r) => sum + r.amount, 0),
        net: rows.reduce((sum, r) => sum + Number(r.net_amount ?? r.amount), 0),
      }
    },
  })
}

/** Masquer ou réafficher un donateur sur la page publique. */
export function useToggleDonorHidden() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, hidden }) => {
      const { error } = await supabase.from('donations').update({ hidden }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-donations'] })
      queryClient.invalidateQueries({ queryKey: ['public-donors'] })
    },
  })
}
