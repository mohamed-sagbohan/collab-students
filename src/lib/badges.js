import { supabase } from './supabase'

/** Requêtes partagées par « Mes badges » et l'annonce d'un badge débloqué. */
export const badgesQuery = () => ({
  queryKey: ['badges-all'],
  queryFn: async () => {
    const { data, error } = await supabase.from('badges').select('*').order('created_at')
    if (error) throw error
    return data
  },
})

export const userBadgesQuery = (userId) => ({
  queryKey: ['user-badges', userId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('user_badges')
      .select('badge_id, awarded_at, course_id')
      .eq('user_id', userId)
    if (error) throw error
    return data
  },
  enabled: !!userId,
})
