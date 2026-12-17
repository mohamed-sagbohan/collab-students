import { cn } from '@/lib/utils'
import Scene3D from '../three/Scene3D'

/**
 * En-tête de page, commun à tous les espaces : le texte à gauche, l'objet 3D
 * de la page à droite. L'objet est toujours au même endroit : d'une page à
 * l'autre, il dit d'un coup d'œil où l'on est.
 *
 * `scene` : nom de l'objet (src/three/objects.js). `children` : contenu
 * propre à la page, sous la description (repères, boutons…).
 */
export function PageHeader({ eyebrow, eyebrowIcon: Icon, title, description, actions, scene, children, className }) {
  return (
    <header
      className={cn(
        'mb-6 flex items-center justify-between gap-4 border-b border-border pb-6 sm:mb-8 sm:gap-8',
        scene && 'sm:pb-6',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <p className="eyebrow mb-2 flex items-center gap-2">
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {eyebrow}
          </p>
        )}
        <h1 className="type-h1 text-foreground">{title}</h1>
        {description && <p className="type-body mt-3 max-w-2xl text-muted-foreground">{description}</p>}
        {children}
        {actions && <div className="mt-5 flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {scene && <Scene3D name={scene} eager className="-my-2 hidden w-44 shrink-0 sm:block md:w-56 lg:w-64" />}
    </header>
  )
}
