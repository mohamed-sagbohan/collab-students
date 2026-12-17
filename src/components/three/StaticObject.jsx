import { useTheme } from '../../contexts/ThemeContext'
import { cn } from '../../lib/utils'

/** Objet 3D en image fixe, pour les listes : aucun moteur 3D à charger. Décoratif. */
export default function StaticObject({ name, className }) {
  const { theme } = useTheme()
  return (
    <img
      src={`/3d/${name}-${theme}.webp`}
      alt=""
      width={560}
      height={480}
      loading="lazy"
      decoding="async"
      className={cn('h-auto shrink-0 select-none', className)}
    />
  )
}
