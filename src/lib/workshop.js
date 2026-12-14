// Atelier de frappe par niveau (migration 046).
// Un exercice d'atelier a exercises.difficulty renseigné (1 à 3) ; il est
// rattaché techniquement à la première leçon du cours mais ne fait pas
// partie du parcours de la leçon.

export const WORKSHOP_LEVELS = {
  1: {
    label: 'Débutant',
    desc: 'Les mots du cours, en minuscules et sans ponctuation.',
  },
  2: {
    label: 'Intermédiaire',
    desc: 'Des phrases complètes avec majuscules et ponctuation.',
  },
  3: {
    label: 'Avancé',
    desc: 'Un texte long avec chiffres, symboles et raccourcis.',
  },
}

export const isWorkshopExercise = (ex) => ex?.difficulty != null || /^atelier de frappe/i.test(ex?.title ?? '')

/** Colonne exercises.difficulty absente (migration 046 pas encore appliquée). */
export function isMissingDifficulty(error) {
  return !!error && (error.code === '42703' || /difficulty/i.test(error.message ?? ''))
}

/**
 * Exécute une requête qui lit exercises.difficulty, et la rejoue sans cette
 * colonne si la base n'a pas encore la migration 046.
 * `build(withDifficulty)` doit renvoyer la requête Supabase.
 */
export async function queryWithDifficulty(build) {
  const res = await build(true)
  if (isMissingDifficulty(res.error)) return build(false)
  return res
}
