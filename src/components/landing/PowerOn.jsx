import { useRef } from 'react'
import { drawStroke, gsap, MEDIA, useGSAP } from '../../lib/gsap'

const HELLO = 'Bonjour.'

/** L'ordinateur du dernier écran : il se dessine, s'allume et salue. Décoratif. */
export default function PowerOn({ className }) {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MEDIA.motion, () => {
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: 'top 80%', once: true } })
          .add(drawStroke('[data-line]', { duration: 0.9, ease: 'power1.inOut', stagger: 0.12 }), 0)
          .fromTo('[data-led]', { opacity: 0 }, { opacity: 1, duration: 0.15 }, 1.35)
          .fromTo('[data-off]', { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.5)
          .fromTo('[data-letter]', { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.09 }, 2.1)
      })
    },
    { scope: root }
  )

  return (
    <svg ref={root} viewBox="0 0 320 250" aria-hidden="true" className={className}>
      <rect x="11" y="11" width="298" height="188" rx="10" className="fill-background" />
      <text x="160" y="116" textAnchor="middle" fontSize="34" fontWeight="600" letterSpacing="-1" className="fill-foreground">
        {HELLO.split('').map((letter, i) => (
          <tspan key={i} data-letter>{letter}</tspan>
        ))}
      </text>
      {/* Écran éteint, visible seulement au début de l'animation. */}
      <rect data-off x="11" y="11" width="298" height="188" rx="10" fill="#14120f" opacity="0" />
      <g fill="none" className="stroke-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path data-line d="M21 11h278a10 10 0 0 1 10 10v168a10 10 0 0 1-10 10H21a10 10 0 0 1-10-10V21a10 10 0 0 1 10-10z" />
        <path data-line d="M136 199l-6 38" />
        <path data-line d="M184 199l6 38" />
        <path data-line d="M104 238h112" />
      </g>
      <circle data-led cx="290" cy="182" r="4" className="fill-success" />
    </svg>
  )
}
