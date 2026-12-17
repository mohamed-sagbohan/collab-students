import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './Button'

/** Chargement impossible : dit ce qui manque et propose de réessayer. */
export function LoadError({ what, onRetry, retrying = false }) {
  return (
    <div role="alert" className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-3 text-sm leading-relaxed text-foreground">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <span>Impossible de charger {what}. Vérifiez votre connexion, puis réessayez.</span>
      </p>
      <Button variant="secondary" onClick={() => onRetry()} loading={retrying} className="shrink-0">
        {!retrying && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
        Réessayer
      </Button>
    </div>
  )
}
