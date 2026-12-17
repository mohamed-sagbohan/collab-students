import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Award, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { badgesQuery, userBadgesQuery } from '../lib/badges'
import { useMoment, usePreloadMoments } from '../lib/moments'
import { STROKE_HIDDEN } from '../lib/strokeHidden'

const keyOf = (row) => `${row.badge_id}:${row.course_id ?? ''}`

function BadgeCard({ badge, onClose }) {
  const ref = useRef(null)

  useMoment(ref, true, (tl) => {
    tl.from(ref.current, { opacity: 0, y: -12, duration: 0.3, ease: 'power2.out' })
      .fromTo('[data-ring]', STROKE_HIDDEN, { strokeDashoffset: 0, duration: 0.6, ease: 'power1.inOut' }, 0.15)
      .from('[data-medal]', { opacity: 0, scale: 0.5, duration: 0.45, ease: 'back.out(2)' }, 0.5)
  })

  return (
    <div
      ref={ref}
      className="pointer-events-auto relative flex items-start gap-4 rounded-lg border border-primary/40 bg-card p-4 pr-12 shadow-card"
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center text-primary" aria-hidden="true">
        <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
          <circle data-ring cx="24" cy="24" r="22.5" fill="none" className="stroke-primary" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span data-medal>
          <Award className="h-6 w-6" />
        </span>
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">Badge débloqué</p>
        <p className="type-h3 text-foreground">{badge.name}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{badge.description}</p>
        <Link to="/dashboard" className="doc-link inline-flex min-h-11 items-center text-sm">
          Voir mes badges
        </Link>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={`Fermer l’annonce du badge ${badge.name}`}
        className="absolute right-1 top-1 inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

/**
 * Annonce les badges obtenus pendant la visite. Le premier chargement sert de
 * référence : seuls les badges apparus ensuite sont annoncés. La carte reste
 * jusqu'à sa fermeture ou au changement de page (pas de délai imposé).
 */
export default function BadgeUnlock() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const knownRef = useRef(null)
  const [fresh, setFresh] = useState([])
  usePreloadMoments()

  const { data: badges } = useQuery(badgesQuery())
  const { data: earned } = useQuery(userBadgesQuery(user?.id))

  useEffect(() => {
    knownRef.current = null
    setFresh([])
  }, [user?.id])

  useEffect(() => {
    if (!earned) return
    const known = knownRef.current
    knownRef.current = new Set(earned.map(keyOf))
    if (!known) return
    const added = earned.filter((row) => !known.has(keyOf(row)))
    if (added.length) setFresh((list) => [...list, ...added].slice(-3))
  }, [earned])

  useEffect(() => {
    setFresh([])
  }, [pathname])

  const cards = fresh
    .map((row) => ({ key: keyOf(row), badge: badges?.find((b) => b.id === row.badge_id) }))
    .filter((c) => c.badge)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-18 z-[110] flex flex-col gap-2 sm:left-auto sm:right-6 sm:top-20 sm:w-96"
    >
      {cards.map(({ key, badge }) => (
        <BadgeCard
          key={key}
          badge={badge}
          onClose={() => setFresh((list) => list.filter((row) => keyOf(row) !== key))}
        />
      ))}
    </div>
  )
}
