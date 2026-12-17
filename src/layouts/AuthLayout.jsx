import { Outlet, Link, useLocation } from 'react-router'
import { GraduationCap, Check } from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import { SkipLink } from '../components/ui/SkipLink'
import Scene3D from '../components/three/Scene3D'

const highlights = [
  'Cours conçus pour les vrais débutants',
  'Exercices avec correction instantanée',
  'Progression sauvegardée automatiquement',
  'Accès gratuit, sans publicité',
]

// Même marque que la barre de navigation et l'en-tête public :
// toque de diplômé sur pastille brique.
function BrandMark({ compact = false }) {
  return (
    <Link
      to="/"
      aria-label="LearnIT — revenir à l'accueil"
      className="inline-flex min-h-11 shrink-0 items-center gap-2.5"
    >
      <span
        className={`flex shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground ${
          compact ? 'h-8 w-8' : 'h-9 w-9'
        }`}
      >
        <GraduationCap className={compact ? 'h-4 w-4' : 'h-5 w-5'} aria-hidden="true" />
      </span>
      <span className={`font-semibold tracking-tight text-foreground ${compact ? 'text-base' : 'text-lg'}`}>LearnIT</span>
    </Link>
  )
}

const SCENES = {
  '/register': 'card',
  '/forgot-password': 'envelope',
}

export default function AuthLayout() {
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-background">
      <SkipLink />

      {/* Panneau gauche — contexte produit, pas habillage décoratif */}
      <aside className="hidden w-[42%] shrink-0 flex-col justify-between gap-6 border-r border-border bg-card p-12 lg:flex">
        <BrandMark />

        <Scene3D
          key={location.pathname}
          name={SCENES[location.pathname] ?? 'padlock'}
          eager
          className="enter-fade mx-auto w-full max-w-sm"
        />

        <div className="max-w-lg">
          <p className="type-h2 mb-8 text-foreground">
            Apprendre l'informatique,
            <br />
            c'est apprendre à penser autrement.
          </p>
          <ul className="space-y-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Check className="h-3 w-3 text-foreground" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} LearnIT</p>
      </aside>

      {/* Panneau droit — formulaire */}
      <div className="flex min-h-screen flex-1 flex-col bg-background">
        <div className="flex items-center justify-between px-5 pt-5 lg:hidden">
          <BrandMark compact />
          <ThemeToggle />
        </div>

        <main id="main-content" tabIndex={-1} className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-12 focus:outline-none">
          <div key={location.pathname} className="enter-fade w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
