import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BookOpen, CheckCircle } from 'lucide-react'
import { cn } from '../../lib/utils'
import { courseScene } from '../../lib/courseScene'
import StaticObject from '../three/StaticObject'

function lessonLabel(count) {
  return `${count} leçon${count !== 1 ? 's' : ''}`
}

/**
 * Sélecteur de cours réel : chips + aperçu, sans donnée décorative.
 * Les titres de leçons, descriptions et volumes viennent de `courses`.
 */
export default function CourseSpotlight({ courses = [] }) {
  const [activeId, setActiveId] = useState(null)

  if (courses.length === 0) return null

  const active = courses.find((course) => course.id === activeId) ?? courses[0]
  const lessonTitles = active.lessonTitles ?? []
  const hiddenCount = Math.max(0, (active.lessonCount ?? 0) - lessonTitles.length)

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
      {/* Sélecteur */}
      <div
        className="flex snap-x gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
        role="group"
        aria-label="Choisir un cours à prévisualiser"
      >
        {courses.map((course) => {
          const selected = course.id === active.id
          return (
            <button
              key={course.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActiveId(course.id)}
              className={cn(
                'min-w-[13rem] shrink-0 snap-start rounded-lg border px-4 py-3 text-left transition-colors lg:w-full lg:min-w-0',
                selected
                  ? 'border-foreground bg-muted text-foreground'
                  : 'border-border bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground'
              )}
            >
              <span className="block text-sm font-semibold leading-snug">{course.title}</span>
              <span className="mt-1 block text-xs">{lessonLabel(course.lessonCount ?? 0)}</span>
            </button>
          )
        })}
      </div>

      {/* Aperçu */}
      <article className="rounded-lg border border-border bg-background p-5 sm:p-6" aria-live="polite">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Cours sélectionné
            </p>
            <h3 className="type-h3 mt-3 text-foreground">{active.title}</h3>
            {active.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{active.description}</p>
            )}
          </div>
          <StaticObject key={active.id} name={courseScene(active.title)} className="enter-fade w-28 sm:w-40" />
        </div>

        <p className="mt-4 text-sm font-medium text-foreground">{lessonLabel(active.lessonCount ?? 0)}</p>

        {lessonTitles.length > 0 && (
          <div className="mt-5 border-t border-border pt-5">
            <p className="text-sm font-medium text-foreground">Programme</p>
            <ul className="mt-3 space-y-2.5">
              {lessonTitles.map((lessonTitle) => (
                <li key={lessonTitle} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                  <span>{lessonTitle}</span>
                </li>
              ))}
            </ul>
            {hiddenCount > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                + {hiddenCount} autre{hiddenCount !== 1 ? 's' : ''} leçon{hiddenCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        )}

        <Link
          to="/register"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          Créer un compte gratuit pour ce cours
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </article>
    </div>
  )
}
