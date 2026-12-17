import { supabase } from './supabase'

export const RESULT_QUERY = `
  id, result_type, score_pct, wpm, accuracy, elapsed_sec, created_at,
  profiles:user_id (name),
  exercises:exercise_id (
    title,
    lessons:lesson_id (title, courses:course_id (title))
  )
`

export const RESULT_CSV_HEADERS = ['Date', 'Apprenant', 'Type', 'Exercice', 'Leçon', 'Cours', 'Mots/min', 'Précision (%)', 'Score (%)', 'Durée (s)']

export const resultCsvRow = (r) => [
  new Date(r.created_at).toLocaleString('fr-FR'),
  r.profiles?.name ?? '',
  r.result_type === 'dactylographie' ? 'Dactylographie' : 'Quiz',
  r.exercises?.title ?? '',
  r.exercises?.lessons?.title ?? '',
  r.exercises?.lessons?.courses?.title ?? '',
  r.wpm,
  r.accuracy,
  r.score_pct,
  r.elapsed_sec,
]

/** Derniers résultats d'exercices, tous apprenants (tableaux de bord de l'équipe). */
export const recentResultsQuery = (limit = 6) => ({
  queryKey: ['recent-results', limit],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('exercise_results')
      .select(RESULT_QUERY)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data ?? []
  },
})

export function timeAgo(dateStr) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000))
  if (s < 60) return `il y a ${s} s`
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  return `il y a ${Math.floor(s / 86400)} j`
}
