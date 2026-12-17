const CHUNK = 1000

/** Lit toutes les lignes par tranches : le serveur plafonne chaque réponse à
    1 000 lignes. `build()` renvoie une requête neuve, triée de façon stable. */
export async function fetchAll(build) {
  const rows = []
  for (;;) {
    const { data, error } = await build().range(rows.length, rows.length + CHUNK - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < CHUNK) return rows
  }
}

/* Tout ce qui affiche des cours ou des leçons. Les formulaires de l'éditeur
   n'y sont pas : ils relisent la base à chaque ouverture. */
const COURSE_KEYS = [
  'admin-courses', 'admin-stats', 'analytics-global', 'instructor-all-courses',
  'editor-courses', 'editor-lessons',
  'courses', 'course', 'course-activities', 'course-workshop', 'lesson', 'public-program',
]

/** À appeler après toute modification d'un cours ou d'une leçon. */
export const refreshCourses = (queryClient) =>
  queryClient.invalidateQueries({ predicate: (q) => COURSE_KEYS.includes(q.queryKey[0]) })

/** Réglages d'une requête de formulaire : relue à chaque ouverture, jamais
    pendant la saisie (elle écraserait le texte en cours). */
export const FORM_QUERY = { staleTime: Infinity, gcTime: 0 }
