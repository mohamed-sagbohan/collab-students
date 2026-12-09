/**
 * Lien d'évitement clavier, visible uniquement au focus.
 * Permet d'aller directement au contenu sans traverser l'en-tête.
 */
export function SkipLink() {
  return (
    <a
      href="#contenu"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-card focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-foreground"
    >
      Aller au contenu
    </a>
  )
}
