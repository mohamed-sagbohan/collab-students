import { useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

/**
 * Point d'entrée unique de GSAP. N'importer ce module que depuis des pages
 * chargées en lazy (accueil, guide) : l'espace connecté n'en paie pas le poids.
 */
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

const MOTION_OK = '(prefers-reduced-motion: no-preference)'

export const MEDIA = {
  motion: MOTION_OK,
  // Scène fixe pilotée par le défilement. Doit rester identique à la
  // variante Tailwind `scrolly:` déclarée dans index.css.
  scrolly: `(min-width: 1024px) and (min-height: 640px) and ${MOTION_OK}`,
  // Petit écran : les mêmes scènes se jouent une fois, dans le flux.
  flow: `(max-width: 1023.98px) and ${MOTION_OK}, (max-height: 639.98px) and ${MOTION_OK}`,
}

/** Tween qui trace un tracé SVG de bout en bout (état final : tracé normal). */
export function drawStroke(target, vars) {
  return gsap.fromTo(
    target,
    {
      strokeDasharray: (i, el) => `${el.getTotalLength()} ${el.getTotalLength() * 2}`,
      // Léger dépassement : évite le point laissé par les extrémités arrondies.
      strokeDashoffset: (i, el) => el.getTotalLength() * 1.05 + 1,
    },
    { strokeDashoffset: 0, ease: 'none', ...vars }
  )
}

/**
 * Recalcule les positions de ScrollTrigger quand la hauteur de la page change
 * (programme chargé depuis l'API, question dépliée, image tardive). Le mode
 * « safe » attend la fin du défilement en cours, pour ne pas l'interrompre.
 */
export function useScrollRefresh(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let height = el.offsetHeight
    let timer
    const observer = new ResizeObserver(() => {
      if (el.offsetHeight === height) return
      height = el.offsetHeight
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(true), 150)
    })
    observer.observe(el)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [ref])
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
