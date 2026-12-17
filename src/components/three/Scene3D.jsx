import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../contexts/ThemeContext'
import { cn } from '../../lib/utils'

/**
 * La 3D en direct est réservée aux machines à l'aise : grand écran, souris,
 * au moins 4 cœurs, pas d'économie de données ni de mouvement réduit.
 * Partout ailleurs, l'image fixe montre exactement la même chose.
 */
function canGoLive() {
  const q = (query) => window.matchMedia(query).matches
  return (
    q('(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)') &&
    (navigator.hardwareConcurrency ?? 4) >= 4 &&
    !navigator.connection?.saveData
  )
}

const whenIdle = (fn) => {
  if (!window.requestIdleCallback) {
    const timer = setTimeout(fn, 600)
    return () => clearTimeout(timer)
  }
  const id = window.requestIdleCallback(fn, { timeout: 2500 })
  return () => window.cancelIdleCallback(id)
}

/**
 * Objet 3D d'un espace du site (voir src/three/objects.js). Décoratif : le
 * titre voisin dit toujours où l'on est. L'objet suit doucement le pointeur ;
 * `scrollSpin` le fait en plus pivoter avec le défilement.
 */
export default function Scene3D({ name, wide = false, scrollSpin = 0, eager = false, className }) {
  const { theme } = useTheme()
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas || !canGoLive()) return

    let stage = null
    let cancelled = false
    let cancelIdle = () => {}

    const onPointer = (e) => {
      const r = box.getBoundingClientRect()
      const clamp = (v) => Math.max(-1, Math.min(1, v))
      stage?.point(
        clamp((e.clientX - r.left - r.width / 2) / (window.innerWidth / 2)),
        clamp((e.clientY - r.top - r.height / 2) / (window.innerHeight / 2))
      )
    }
    const onScroll = () => {
      const r = box.getBoundingClientRect()
      const centre = (r.top + r.height / 2) / window.innerHeight - 0.5
      stage?.spin(Math.max(-1, Math.min(1, -centre)) * scrollSpin)
    }
    const listen = (on) => {
      const method = on ? 'addEventListener' : 'removeEventListener'
      window[method]('pointermove', onPointer, { passive: true })
      if (scrollSpin) window[method]('scroll', onScroll, { passive: true })
    }

    const start = async () => {
      try {
        const { createStage } = await import('../../three/stage')
        if (cancelled) return
        stage = createStage(canvas, { name, theme, wide })
        stage.resize(box.clientWidth, box.clientHeight)
        setLive(true)
        stage.hop()
        listen(true)
      } catch {
        // WebGL indisponible ou module non chargé : l'image fixe reste.
      }
    }

    // Rien n'est chargé tant que l'objet n'approche pas de l'écran.
    const seen = new IntersectionObserver(([entry]) => {
      if (stage) {
        listen(entry.isIntersecting)
      } else if (entry.isIntersecting) {
        cancelIdle()
        cancelIdle = whenIdle(() => { if (!stage && !cancelled) start() })
      }
    })
    seen.observe(box)
    const sized = new ResizeObserver(() => stage?.resize(box.clientWidth, box.clientHeight))
    sized.observe(box)

    return () => {
      cancelled = true
      cancelIdle()
      seen.disconnect()
      sized.disconnect()
      listen(false)
      stage?.dispose()
      setLive(false)
    }
  }, [name, theme, wide, scrollSpin])

  const [width, height] = wide ? [1200, 900] : [560, 480]
  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className={cn('pointer-events-none relative select-none', wide ? 'aspect-[4/3]' : 'aspect-[7/6]', className)}
    >
      <img
        src={`/3d/${name}-${theme}.webp`}
        alt=""
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        className={cn('absolute inset-0 h-full w-full object-contain', live && 'invisible')}
      />
      {/* Une clé par thème : un contexte WebGL libéré ne se réutilise pas. */}
      <canvas key={`${name}-${theme}`} ref={canvasRef} className={cn('absolute inset-0 h-full w-full', !live && 'invisible')} />
    </div>
  )
}
