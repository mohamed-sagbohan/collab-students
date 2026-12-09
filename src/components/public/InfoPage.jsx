import { SkipLink } from './SkipLink'
import { PublicHeader } from './PublicHeader'
import { PublicFooter } from './PublicFooter'

/**
 * Gabarit des pages publiques de contenu (à propos, contact, pages légales).
 * Une seule colonne de lecture, un en-tête simple, le même pied de page.
 */
export function InfoPage({ title, intro, updated, children }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SkipLink />
      <PublicHeader />
      <main id="contenu">
        <header className="border-b border-border">
          <div className="container-page py-12 sm:py-16">
            <p className="text-sm font-medium text-muted-foreground">LearnIT</p>
            <h1 className="type-h1 mt-2 max-w-3xl">{title}</h1>
            {intro && (
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
                {intro}
              </p>
            )}
          </div>
        </header>
        <div className="container-page py-12 sm:py-16">
          <div className="max-w-3xl">
            {children}
            {updated && (
              <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
                Dernière mise à jour : {updated}.
              </p>
            )}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}

/**
 * Section d'un document : titre, texte, liste éventuelle.
 * Le filet supérieur crée le rythme, sans carte ni encadré.
 */
export function ArticleSection({ id, title, children }) {
  return (
    <section id={id} className="border-t border-border py-8 first:border-t-0 first:pt-0">
      <h2 className="type-h2">{title}</h2>
      <div className="mt-3 space-y-4 text-base leading-relaxed text-foreground">{children}</div>
    </section>
  )
}
