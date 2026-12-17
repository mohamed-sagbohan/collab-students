import { Link } from 'react-router'
import { courseScene } from '../../lib/courseScene'
import StaticObject from '../three/StaticObject'

/**
 * Carte de cours, la même au catalogue, à l'éditeur et sur le tableau de bord
 * formateur. `to` rend toute la carte cliquable ; `titleTo` ne lie que le titre,
 * pour les cartes qui portent leurs propres boutons dans `footer`.
 */
export function CourseCard({ to, titleTo, title, description, meta, children, footer }) {
  const body = (
    <>
      <span className="flex flex-1 items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">{meta}</span>
          {titleTo ? (
            <Link to={titleTo} className="type-h3 mt-1 inline-flex min-h-11 items-center transition-colors hover:text-primary">
              {title}
            </Link>
          ) : (
            <span className="type-h3 mt-2 block transition-colors group-hover:text-primary">{title}</span>
          )}
          {description && (
            <span className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{description}</span>
          )}
        </span>
        <StaticObject
          name={courseScene(title)}
          className="-mr-2 -mt-2 w-24 transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-105 sm:w-32"
        />
      </span>
      {children}
      {footer}
    </>
  )
  const shared = 'group flex h-full flex-col rounded-lg border border-border bg-card p-5 sm:p-6'
  if (to) return <Link to={to} className={`lift ${shared} hover:border-primary/40`}>{body}</Link>
  return <div className={shared}>{body}</div>
}
