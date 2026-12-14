import { useQuery } from '@tanstack/react-query'
import { Award, Check, Lock } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Skeleton } from './Skeleton'
import { cn } from '../lib/utils'

function BadgeRow({ badge, earned, earnedAt, courseCount }) {
  return (
    <li className="flex gap-3 py-3.5">
      <span
        className={cn(
          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border',
          earned
            ? 'border-primary/20 bg-primary/10 text-primary'
            : 'border-border bg-muted text-muted-foreground'
        )}
      >
        {earned ? (
          <Award className="h-4.5 w-4.5" aria-hidden="true" />
        ) : (
          <Lock className="h-4 w-4" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn('min-w-0 truncate text-sm font-medium', earned ? 'text-foreground' : 'text-muted-foreground')}>
            {badge.name}
          </p>
          <span className="shrink-0 text-sm text-muted-foreground">
            {earned ? (
              <span className="inline-flex items-center gap-1 text-success">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Obtenu{courseCount > 1 ? ` · ${courseCount} cours` : ''}
              </span>
            ) : (
              'À débloquer'
            )}
          </span>
        </div>
        <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{badge.description}</p>
        {earned && earnedAt && (
          <p className="mt-1 text-sm text-muted-foreground">
            Le{' '}
            {new Date(earnedAt).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
            })}
          </p>
        )}
      </div>
    </li>
  )
}

/**
 * Badges de l'apprenant. Présenté comme un panneau latéral à filets :
 * une ligne par badge, l'état est porté par un libellé, pas par la couleur.
 */
export default function BadgeGrid() {
  const { user } = useAuth()

  const { data: allBadges = [], isLoading: loadingBadges } = useQuery({
    queryKey: ['badges-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('created_at')
      if (error) throw error
      return data
    },
  })

  const { data: earned = [], isLoading: loadingEarned } = useQuery({
    queryKey: ['user-badges', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('badge_id, awarded_at, course_id')
        .eq('user_id', user.id)
      if (error) throw error
      return data
    },
    enabled: !!user,
  })

  const isLoading = loadingBadges || loadingEarned

  // Map badge_id → earliest awarded_at (certains badges sont obtenus plusieurs fois)
  const earnedMap = earned.reduce((acc, ub) => {
    if (!acc[ub.badge_id] || ub.awarded_at < acc[ub.badge_id]) {
      acc[ub.badge_id] = ub.awarded_at
    }
    return acc
  }, {})

  const earnedCount = Object.keys(earnedMap).length

  // Badges par cours (Diplômé, Atelier terminé…) : nombre de cours distincts
  const coursesByBadge = earned.reduce((acc, ub) => {
    if (ub.course_id) (acc[ub.badge_id] ??= new Set()).add(ub.course_id)
    return acc
  }, {})

  if (isLoading) {
    return (
      <aside aria-hidden="true" className="rounded-lg border border-border bg-card p-5">
        <Skeleton className="h-5 w-32" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside
      aria-labelledby="badges"
      className="rounded-lg border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="badges" className="type-h3">
          Mes badges
        </h2>
        <p className="text-sm tabular-nums text-muted-foreground">
          {earnedCount} sur {allBadges.length}
        </p>
      </div>

      {allBadges.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Les badges apparaîtront ici dès que le programme en proposera.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {allBadges.map((badge) => (
            <BadgeRow
              key={badge.id}
              badge={badge}
              earned={!!earnedMap[badge.id]}
              earnedAt={earnedMap[badge.id]}
              courseCount={coursesByBadge[badge.id]?.size ?? 0}
            />
          ))}
        </ul>
      )}
    </aside>
  )
}
