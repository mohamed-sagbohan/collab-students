import { useState, useEffect, useRef } from 'react'
import { Clock } from 'lucide-react'

export default function ExerciseTimer({ duration, running, onTimeUp }) {
  const [remaining, setRemaining] = useState(duration)

  const deadlineRef = useRef(null)
  const onTimeUpRef = useRef(onTimeUp)
  useEffect(() => {
    onTimeUpRef.current = onTimeUp
  })

  // Le temps restant se calcule sur une heure de fin fixe : un onglet en
  // arrière-plan ou un ordinateur en veille ne rallonge pas l'exercice.
  useEffect(() => {
    if (!running) return
    deadlineRef.current ??= Date.now() + duration * 1000
    let finished = false
    let id = null
    const tick = () => {
      if (finished) return
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        finished = true
        clearInterval(id)
        onTimeUpRef.current?.()
      }
    }
    id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running, duration])

  const pct = (remaining / duration) * 100
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const urgent = running && pct <= 25 && remaining > 0

  return (
    <div className="flex items-center gap-3">
      <div
        role="timer"
        aria-label={`Temps restant : ${mins} minute${mins > 1 ? 's' : ''} et ${secs} seconde${secs > 1 ? 's' : ''}`}
        className="flex shrink-0 items-center gap-1.5 text-base font-semibold tabular-nums text-foreground"
      >
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </div>
      {/* Annonce vocale uniquement aux moments clés (pas chaque seconde) */}
      <span className="sr-only" aria-live="polite">
        {remaining === 0 ? 'Temps écoulé !' : urgent ? 'Attention : il reste peu de temps.' : ''}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-sm bg-muted" aria-hidden="true">
        <div
          className="h-full rounded-sm bg-foreground transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </div>
      {!running && remaining === duration && (
        <span className="text-xs font-medium text-muted-foreground shrink-0">En attente</span>
      )}
      {remaining === 0 && (
        <span className="text-xs font-semibold text-destructive shrink-0">Temps écoulé !</span>
      )}
    </div>
  )
}
