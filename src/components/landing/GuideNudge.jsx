import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BookOpen, X } from 'lucide-react'
import { buttonVariants } from '../ui/Button'

const KEY = 'learnit_guide_nudge_seen'

/**
 * Rappel de première visite : petite note sobre en bas à droite de
 * l'accueil qui oriente les nouveaux visiteurs vers le guide d'utilisation.
 * Ne s'affiche qu'une seule fois (localStorage), se ferme d'un clic, et
 * disparaît définitivement une fois le guide ouvert.
 */
export default function GuideNudge() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let seen = false
    try {
      seen = !!localStorage.getItem(KEY)
    } catch {
      seen = true // stockage indisponible (navigation privée stricte) : ne pas insister
    }
    if (seen) return
    const t = setTimeout(() => setVisible(true), 1800)
    return () => clearTimeout(t)
  }, [])

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      /* tant pis, le nudge reviendra */
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <aside aria-label="Découvrir le guide d'utilisation" className="fixed bottom-4 right-4 z-50 max-w-[19rem]">
      <div className="relative rounded-lg border border-border bg-card p-4 pr-12 shadow-card">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="absolute right-2.5 top-2.5 inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
            <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Première fois ici ?</p>
            <p className="mb-3 mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Laissez-vous guider pas à pas, de l'inscription à votre premier certificat.
            </p>
            <Link to="/guide" onClick={dismiss} className={buttonVariants({ size: 'sm' })}>
              Voir le guide d'utilisation
            </Link>
          </div>
        </div>
      </div>
    </aside>
  )
}
