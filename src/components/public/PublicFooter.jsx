import { Link } from 'react-router'
import { GraduationCap } from 'lucide-react'

const COLUMNS = [
  {
    title: 'Apprendre',
    links: [
      { label: 'Le programme', href: '/#programme' },
      { label: 'La méthode', href: '/#methode' },
      { label: 'Guide d’utilisation', to: '/guide' },
      { label: 'Créer un compte', to: '/register' },
    ],
  },
  {
    title: 'LearnIT',
    links: [
      { label: 'À propos', to: '/a-propos' },
      { label: 'Contact', to: '/contact' },
      { label: 'Soutenir LearnIT', to: '/dons' },
      { label: 'Se connecter', to: '/login' },
    ],
  },
  {
    title: 'Informations',
    links: [
      { label: 'Mentions légales', to: '/mentions-legales' },
      { label: 'Politique de confidentialité', to: '/confidentialite' },
      { label: 'Mot de passe oublié', to: '/forgot-password' },
    ],
  },
]

const LINK_CLASS =
  'inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline underline-offset-4'

/**
 * Pied de page public. Quatre colonnes sur grand écran, deux sur mobile.
 * Uniquement des liens réels : pas de réseau social fictif ni de badge.
 */
export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="flex min-h-11 w-fit items-center gap-2.5" aria-label="LearnIT — revenir à l'accueil">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight">LearnIT</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Des cours gratuits pour apprendre à utiliser un ordinateur, écrire un document,
            envoyer un email et tenir un tableau. Sans prérequis.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Aucune publicité. Aucune revente de données.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-medium text-foreground">{column.title}</p>
            <ul className="mt-2">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.to ? (
                    <Link to={link.to} className={LINK_CLASS}>
                      {link.label}
                    </Link>
                  ) : (
                    <a href={link.href} className={LINK_CLASS}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LearnIT — Projet pédagogique gratuit.</p>
          <p>
            Une question ?{' '}
            <Link to="/contact" className="font-medium text-foreground underline underline-offset-4">
              Écrire à l’équipe
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
