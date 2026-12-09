import { useQuery } from '@tanstack/react-query'
import { Award, Lock } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Skeleton } from './Skeleton'
import { cn } from '../lib/utils'

function BadgeCard({ badge, earned, earnedAt }) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-lg border bg-card p-4',
        earned ? 'border-border' : 'border-dashed border-border'
      )}
    >
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-md border',
          earned
            ? 'border-primary/20 bg-primary/10 text-primary'
            : 'border-border bg-muted text-muted-foreground'
        )}
      >
        {earned ? (
          <Award className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Lock className="h-4 w-4" aria-hidden="true" />
        )}
      </span>

      <div>
        <p className={cn('text-sm font-medium', earned ? 'text-foreground' : 'text-muted-foreground')}>
          {badge.name}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{badge.description}</p>
      </div>

      <p className="mt-auto text-sm text-muted-foreground">
        {earned && earnedAt
          ? `Obtenu le ${new Date(earnedAt).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
            })}`
          : 'À débloquer'}
      </p>
    </li>
  )
}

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
        .select('badge_id, awarded_at')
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

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    )
  }

  if (allBadges.length === 0) return null

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="type-h3">Mes badges</h2>
        <p className="text-sm text-muted-foreground">
          {earnedCount} sur {allBadges.length} obtenus
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {allBadges.map((badge) => (
          <BadgeCard
            key={badge.id}
            badge={badge}
            earned={!!earnedMap[badge.id]}
            earnedAt={earnedMap[badge.id]}
          />
        ))}
      </ul>
    </div>
  )
}
