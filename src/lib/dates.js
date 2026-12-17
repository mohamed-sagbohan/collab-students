/** Jour calendaire de la personne (AAAA-MM-JJ), dans son fuseau horaire. */
export function localDay(date) {
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Minuit, heure locale, il y a `n` jours (0 = aujourd'hui). */
export function startOfDay(n = 0) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}
