import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import StaticObject from '../three/StaticObject'

/**
 * Raccourci vers un espace : l'objet 3D de la page visée, un titre, une phrase.
 * L'objet est le même que dans l'en-tête de la page d'arrivée.
 */
export function ActionCard({ to, scene, title, description, live = false }) {
  return (
    <Link
      to={to}
      className="lift group flex h-full items-center gap-4 rounded-lg border border-border bg-card p-5 hover:border-primary/40"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-base font-semibold text-foreground transition-colors group-hover:text-primary">{title}</span>
          {live && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              En direct
            </span>
          )}
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
        <ArrowRight
          className="mt-3 h-4 w-4 text-primary transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
      <StaticObject
        name={scene}
        className="-mr-1 w-24 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-105"
      />
    </Link>
  )
}
