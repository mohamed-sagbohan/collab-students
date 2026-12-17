import { useRef } from 'react'
import { gsap, MEDIA, useGSAP } from '../../lib/gsap'

/* Zones de la capture, en pixels de l'image source (1200 × 920).
   À remesurer si /captures/tableau-de-bord.webp est refaite. */
const IMAGE = { width: 1200, height: 920 }
const STOPS = [
  {
    title: 'La leçon à reprendre, en premier',
    text: 'Un seul bouton, « Continuer », ramène là où vous vous êtes arrêté.',
    zone: { x: 140, y: 305, w: 860, h: 134 },
    scale: 1.25,
  },
  {
    title: 'La progression, d’un coup d’œil',
    text: 'Leçons terminées, progression, jours d’affilée et vitesse : quatre cartes, quatre réponses.',
    zone: { x: 140, y: 465, w: 860, h: 150 },
    scale: 1.3,
  },
  {
    title: 'La vitesse de frappe, session après session',
    text: 'Chaque barre est une session : les bons jours comme les moins bons.',
    zone: { x: 140, y: 635, w: 504, h: 255 },
    scale: 1.6,
  },
]

const zoneStyle = ({ x, y, w, h }) => ({
  left: `${(x / IMAGE.width) * 100}%`,
  top: `${(y / IMAGE.height) * 100}%`,
  width: `${(w / IMAGE.width) * 100}%`,
  height: `${(h / IMAGE.height) * 100}%`,
})

/** Cadrage centré sur la zone, sans jamais découvrir le bord de l'image. */
function camera({ zone, scale }) {
  const offset = (start, size, total) =>
    gsap.utils.clamp(1 - scale, 0, 0.5 - ((start + size / 2) / total) * scale) * 100
  return {
    scale,
    xPercent: offset(zone.x, zone.w, IMAGE.width),
    yPercent: offset(zone.y, zone.h, IMAGE.height),
  }
}

/** Visite du tableau de bord : le défilement déplace le cadre sur la capture. */
export default function InterfaceTour() {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MEDIA.scrolly, () => {
        const bars = gsap.utils.toArray('[data-bar]', root.current)
        const tl = gsap.timeline({
          defaults: { ease: 'power1.inOut', duration: 0.4 },
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
        })
        gsap.set('[data-camera]', { transformOrigin: '0 0' })
        tl.fromTo('[data-spot]', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.2)
        STOPS.forEach((stop, i) => {
          const at = i + 0.15
          tl.to('[data-camera]', camera(stop), at)
          if (i > 0) tl.to('[data-spot]', zoneStyle(stop.zone), at)
          tl.fromTo(bars[i], { scaleY: 0 }, { scaleY: 1, duration: 0.85, ease: 'none' }, at)
        })
        // Retour à la vue d'ensemble avant de quitter la scène.
        tl.to('[data-spot]', { opacity: 0, duration: 0.3 }, STOPS.length + 0.1)
        tl.to('[data-camera]', { scale: 1, xPercent: 0, yPercent: 0 }, STOPS.length + 0.1)
      })
    },
    { scope: root }
  )

  return (
    <section id="apercu" ref={root} className="border-b border-border bg-card scrolly:h-[360vh]">
      <div className="scrolly:sticky scrolly:top-0 scrolly:flex scrolly:h-screen scrolly:items-center">
        <div className="container-page py-14 sm:py-20 scrolly:py-8">
          <p className="eyebrow">L’interface</p>
          <h2 className="type-h1 mt-3 max-w-xl">Une page qui dit toujours quoi faire ensuite.</h2>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_17rem] lg:items-center lg:gap-12 scrolly:mt-8">
            <figure>
              <div className="relative overflow-hidden rounded-lg border border-border">
                <div data-camera className="relative">
                  <img
                    src="/captures/tableau-de-bord.webp"
                    alt="Tableau de bord LearnIT : carte « Reprendre où vous en étiez » avec la prochaine leçon, 2 leçons terminées sur 22, 6 jours d’affilée, courbe de vitesse de frappe et liste des badges."
                    width={IMAGE.width}
                    height={IMAGE.height}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full"
                  />
                  {/* L'ombre portée démesurée assombrit tout sauf la zone. */}
                  <div
                    data-spot
                    aria-hidden="true"
                    style={zoneStyle(STOPS[0].zone)}
                    className="absolute hidden rounded-lg shadow-[0_0_0_200vmax_rgb(15_23_34/0.55)] scrolly:block"
                  />
                </div>
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                Le tableau de bord, tel qu’il apparaît après quelques leçons.
              </figcaption>
            </figure>

            <ol className="space-y-6">
              {STOPS.map((stop) => (
                <li key={stop.title} className="relative pl-5">
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-border">
                    <span data-bar className="hidden h-full w-full origin-top bg-primary scrolly:block" />
                  </span>
                  <h3 className="type-h3">{stop.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{stop.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
