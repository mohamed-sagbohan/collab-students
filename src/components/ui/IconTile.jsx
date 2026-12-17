import { cn } from '@/lib/utils'

const TONES = {
  coral: 'tile-coral',
  sky: 'tile-sky',
  gold: 'tile-gold',
  green: 'tile-green',
  navy: 'tile-navy',
}

/** Icône posée sur une touche de couleur, dans la palette des objets 3D. Décorative. */
export function IconTile({ icon: Icon, tone = 'navy', size = 'md', className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'tile inline-flex shrink-0 items-center justify-center rounded-md',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        TONES[tone] ?? TONES.navy,
        className
      )}
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </span>
  )
}
