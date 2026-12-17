import { Phone, Video } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useCallContext } from './callContext'

const TYPES = [
  { type: 'audio', label: 'Appel audio', Icon: Phone },
  { type: 'video', label: 'Appel vidéo', Icon: Video },
]

/**
 * Boutons d'appel audio et vidéo. Ils répondent toujours au clic : si l'appel
 * est impossible, `onCall` dit pourquoi. Un bouton grisé et muet passerait
 * pour une panne. `dimmed` : personne n'est en ligne en face.
 */
export default function CallButtons({ withWhom, onCall, dimmed = false, hint }) {
  const { call } = useCallContext()
  return TYPES.map(({ type, label, Icon }) => (
    <button
      key={type}
      type="button"
      onClick={() => onCall(type)}
      disabled={call.status !== 'idle'}
      aria-label={`${label} avec ${withWhom}`}
      title={hint ? `${label} — ${hint}` : label}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-muted disabled:opacity-40',
        dimmed ? 'text-muted-foreground/70 hover:text-foreground' : 'text-primary'
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  ))
}
