import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { cn } from '../../lib/utils'
import SHOTS from './walkthroughShots.json'

/* Captures réelles (public/dons/) : le formulaire de LearnIT, la page de
   paiement SasPay, la page de remerciement. Les zones sont mesurées sur la
   page au moment de la capture (scripts/capture-dons.mjs) : à refaire
   ensemble si l'une des pages change. */
const STEPS = [
  {
    shot: 'formulaire',
    zone: 'montant',
    title: 'Choisissez un montant',
    text: 'Un montant proposé, ou « Autre montant » pour donner ce que vous voulez, à partir de 200 FCFA.',
  },
  {
    shot: 'formulaire',
    zone: 'identite',
    title: 'Indiquez votre nom et votre e-mail',
    text: 'Aucun compte n’est nécessaire. Si vous êtes connecté à LearnIT, ces deux champs sont déjà remplis.',
  },
  {
    shot: 'formulaire',
    zone: 'bouton',
    title: 'Cliquez sur « Donner »',
    text: 'Vous êtes conduit vers la page de paiement sécurisée de SasPay.',
  },
  {
    shot: 'saspay',
    zone: 'operateur',
    title: 'Choisissez votre opérateur',
    text: 'Le Bénin est déjà choisi. Touchez Moov, MTN ou Celtiis : les frais de l’opérateur s’affichent tout de suite.',
  },
  {
    shot: 'saspay',
    zone: 'payer',
    title: 'Entrez votre numéro et payez',
    text: 'Vérifiez le total, cliquez sur « Payer », puis validez sur votre téléphone avec votre code secret Mobile Money.',
  },
  {
    shot: 'merci',
    zone: 'message',
    title: 'C’est fait, merci !',
    text: 'Vous revenez sur LearnIT, qui vous confirme que le don est bien reçu.',
  },
]

const DURATION = 5500

/**
 * Cadrage de la capture dans le cadre (en px) : l'image entière d'abord,
 * puis un zoom qui centre la zone de l'étape, plus fort sur téléphone,
 * sans jamais découvrir un bord vide quand l'image déborde.
 */
function camera(shot, zone, frame) {
  if (!frame.w) return { scale: 0, x: 0, y: 0 }
  const base = Math.min(frame.w / shot.width, frame.h / shot.height)
  const maxZoom = frame.w < 640 ? 2.4 : 1.6
  const zoom = Math.max(1, Math.min(maxZoom, (frame.w * 0.88) / (zone.w * base), (frame.h * 0.88) / (zone.h * base)))
  const scale = base * zoom
  const place = (size, start, length, total) => {
    const shown = total * scale
    if (shown <= size) return (size - shown) / 2
    return Math.min(0, Math.max(size - shown, size / 2 - (start + length / 2) * scale))
  }
  return {
    scale,
    x: place(frame.w, zone.x, zone.w, shot.width),
    y: place(frame.h, zone.y, zone.h, shot.height),
  }
}

/**
 * Le parcours d'un don, étape par étape, sur de vraies captures.
 * Défile seul quand il est à l'écran ; il s'arrête au survol, au clavier,
 * sur demande, et ne démarre pas seul si l'animation est réduite.
 */
export default function DonationWalkthrough() {
  const root = useRef(null)
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(!reduced)
  const [visible, setVisible] = useState(false)
  const [held, setHeld] = useState(false)
  const running = playing && visible && !held
  const frameRef = useRef(null)
  const [frame, setFrame] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) =>
      setFrame({ w: entry.contentRect.width, h: entry.contentRect.height })
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setCurrent((c) => (c + 1) % STEPS.length), DURATION)
    return () => clearTimeout(timer)
  }, [running, current])

  const go = (index) => setCurrent((index + STEPS.length) % STEPS.length)
  const step = STEPS[current]

  return (
    <div
      ref={root}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      className="grid gap-8 lg:grid-cols-[1fr_19rem] lg:items-start lg:gap-10"
    >
      <figure>
        <div className="panel relative overflow-hidden bg-muted/40">
          {/* Même rapport pour toutes les captures : la page ne saute pas. */}
          <div ref={frameRef} className="relative aspect-[4/3] sm:aspect-[16/10]">
            {Object.entries(SHOTS).map(([key, shot]) => {
              const active = key === step.shot
              // Une capture inactive garde le cadrage de sa première étape.
              const target = active ? step : STEPS.find((s) => s.shot === key)
              const zone = shot.zones[target.zone]
              const cam = camera(shot, zone, frame)
              return (
                <div
                  key={key}
                  aria-hidden={!active}
                  className={cn(
                    'absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none',
                    active ? 'opacity-100' : 'opacity-0'
                  )}
                >
                  <div
                    className="absolute left-0 top-0 origin-top-left transition-transform duration-700 ease-out motion-reduce:transition-none"
                    style={{
                      width: shot.width,
                      height: shot.height,
                      transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`,
                    }}
                  >
                    <img
                      src={shot.src}
                      alt={shot.alt}
                      width={shot.width}
                      height={shot.height}
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full max-w-none"
                    />
                    {active && (
                      <div
                        aria-hidden="true"
                        style={{
                          left: zone.x,
                          top: zone.y,
                          width: zone.w,
                          height: zone.h,
                          outlineWidth: cam.scale ? 2.5 / cam.scale : 0,
                        }}
                        className="absolute rounded-lg outline outline-primary shadow-[0_0_0_4000px_rgb(15_23_34/0.4)] transition-all duration-700 ease-out motion-reduce:transition-none"
                      />
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <figcaption className="mt-4 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Étape {current + 1} sur {STEPS.length} : {step.title}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label="Étape précédente"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Mettre l’animation en pause' : 'Lancer l’animation'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label="Étape suivante"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </figcaption>
      </figure>

      <ol className="space-y-1">
        {STEPS.map((s, i) => {
          const active = i === current
          return (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'relative flex w-full gap-3 overflow-hidden rounded-lg px-3 py-3 text-left transition-colors',
                  active ? 'bg-primary/10' : 'hover:bg-muted'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums',
                    active || i < current ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className={cn('block text-sm font-semibold', active ? 'text-foreground' : 'text-muted-foreground')}>
                    {s.title}
                  </span>
                  {active && <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{s.text}</span>}
                </span>
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full bg-primary/15">
                    <span
                      key={`${current}-${running}`}
                      className="block h-full origin-left bg-primary"
                      style={running ? { animation: `walkthrough-progress ${DURATION}ms linear forwards` } : { transform: 'scaleX(0)' }}
                    />
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
