/** Lien "Aller au contenu" pour la navigation clavier — invisible sauf au focus. */
export function SkipLink({ targetId = 'main-content' }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:bg-primary focus:text-primary-foreground focus:px-4 focus:py-2.5 focus:rounded-lg focus:text-sm focus:font-medium"
    >
      Aller au contenu principal
    </a>
  )
}
