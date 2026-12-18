import { Link, useLocation } from 'react-router'
import { GraduationCap, Heart } from 'lucide-react'
import { ThemeToggle } from '../ThemeToggle'
import { buttonVariants } from '../ui/Button'
import { cn } from '@/lib/utils'

const SECTION_LINKS = [
  { label: 'Le programme', hash: '#programme' },
  { label: 'La méthode', hash: '#methode' },
  { label: 'Questions', hash: '#questions' },
]

/**
 * En-tête public. Statique (non flottant), filet bas, aucune ombre :
 * la navigation reste discrète et ne vole pas l'attention au contenu.
 */
export function PublicHeader() {
  const { pathname } = useLocation()
  const onHome = pathname === '/'
  const href = (hash) => (onHome ? hash : `/${hash}`)

  return (
    <header className="border-b border-border bg-background">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link
          to="/"
          aria-label="LearnIT — revenir à l'accueil"
          className="flex min-h-11 shrink-0 items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">LearnIT</span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-7 md:flex">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.hash}
              href={href(link.hash)}
              className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/guide"
            aria-label="Guide d'utilisation"
            className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Guide
          </Link>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <DonateLink active={pathname.startsWith('/dons')} />
          <Link
            to="/login"
            className="inline-flex h-11 items-center rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:px-3"
          >
            Connexion
          </Link>
          <Link to="/register" className={cn(buttonVariants({ size: 'sm' }), 'whitespace-nowrap')}>
            <span className="sm:hidden">S’inscrire</span>
            <span className="hidden sm:inline">Créer un compte</span>
          </Link>
        </div>
      </div>

      <div className="border-t border-border md:hidden">
        <nav
          aria-label="Navigation de section"
          className="container-page flex h-12 items-center gap-5 overflow-x-auto"
        >
          {SECTION_LINKS.map((link) => (
            <a
              key={link.hash}
              href={href(link.hash)}
              className="inline-flex h-11 shrink-0 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <Link
            to="/guide"
            aria-label="Guide d'utilisation"
            className="inline-flex h-11 shrink-0 items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Guide
          </Link>
          <Link
            to="/dons"
            className="inline-flex h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary"
          >
            <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
            Faire un don
          </Link>
        </nav>
      </div>
    </header>
  )
}

/**
 * Lien vers les dons, mis en avant dans l'en-tête : pastille teintée et cœur
 * plein. Sur téléphone, le cœur seul (le libellé est dans la 2e ligne).
 */
export function DonateLink({ active = false, className, labelClassName = 'hidden sm:inline' }) {
  return (
    <Link
      to="/dons"
      aria-label="Faire un don pour soutenir LearnIT"
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 sm:px-3',
        className
      )}
    >
      <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
      <span className={labelClassName}>Faire un don</span>
    </Link>
  )
}
