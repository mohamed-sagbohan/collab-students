import { cn } from '@/lib/utils'

/**
 * En-tête de page standard : surtitre optionnel + titre + sous-titre,
 * avec zone d'actions à droite. Le surtitre est du texte simple, pas
 * une pastille : la hiérarchie vient de la typographie.
 * `hero` ajoute un filet bas, sans carte flottante.
 */
export function PageHeader({ eyebrow, eyebrowIcon: Icon, title, description, actions, hero = false, className }) {
  const content = (
    <>
      <div>
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
            {eyebrow}
          </p>
        )}
        <h1 className="type-h1 text-foreground">{title}</h1>
        {description && <p className="type-body mt-2 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </>
  )

  return (
    <div
      className={cn(
        'mb-6 sm:mb-8',
        hero && 'border-b border-border pb-6 sm:pb-8',
        actions && 'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between',
        className
      )}
    >
      {content}
    </div>
  )
}
