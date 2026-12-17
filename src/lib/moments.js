import { useEffect, useLayoutEffect, useRef } from 'react'

/**
 * « Moments » de l'espace connecté : animations courtes qui accompagnent une
 * réussite (leçon validée, étoiles, badge). GSAP est préchargé en tâche de
 * fond ; s'il manque au moment voulu, l'état final s'affiche sans attendre.
 */
let gsap = null
let loading = null

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** À appeler dans un écran où un moment peut survenir. */
export function usePreloadMoments() {
  useEffect(() => {
    if (gsap || loading || reduced()) return
    const load = () => {
      loading ??= import('gsap')
        .then((mod) => { gsap = mod.gsap })
        .catch(() => { loading = null }) // hors ligne : on s'en passe
    }
    // Safari n'a pas requestIdleCallback.
    if (!window.requestIdleCallback) {
      const timer = setTimeout(load, 1500)
      return () => clearTimeout(timer)
    }
    const id = window.requestIdleCallback(load, { timeout: 4000 })
    return () => window.cancelIdleCallback(id)
  }, [])
}

/**
 * Joue `build(tl)` quand `active` devient vrai. Les sélecteurs sont limités
 * à `ref` ; les styles posés par GSAP sont retirés à la fin.
 */
export function useMoment(ref, active, build) {
  const buildRef = useRef(build)
  useLayoutEffect(() => {
    buildRef.current = build
  })

  useLayoutEffect(() => {
    if (!active || !gsap || !ref.current || reduced()) return
    const ctx = gsap.context(() => {
      buildRef.current(gsap.timeline({ onComplete: () => ctx.revert() }))
    }, ref)
    return () => ctx.revert()
  }, [active, ref])
}
