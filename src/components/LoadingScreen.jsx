import { GraduationCap } from 'lucide-react'

/**
 * Écran de chargement plein écran. Aucune animation en boucle :
 * une simple apparition, puis l'emblème reste fixe.
 */
export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="enter-fade flex flex-col items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-card">
          <GraduationCap className="h-7 w-7 text-foreground" aria-hidden="true" />
        </span>
        <p className="text-sm text-muted-foreground">Chargement…</p>
      </div>
    </div>
  )
}
