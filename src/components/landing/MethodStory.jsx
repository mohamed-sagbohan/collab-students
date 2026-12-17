import { useRef } from 'react'
import { gsap, MEDIA, useGSAP } from '../../lib/gsap'
import { SCENES } from './methodScenes'

/**
 * « La méthode » en récit. Grand écran : une scène fixe (position: sticky)
 * dont le défilement fait avancer les quatre étapes. Petit écran : les étapes
 * s'enchaînent dans le flux et chaque scène se joue une fois. Mouvement
 * réduit : tout est affiché, dans son état final.
 */
export default function MethodStory({ items }) {
  const root = useRef(null)

  useGSAP(
    () => {
      const steps = gsap.utils.toArray('[data-step]', root.current)
      const scenes = steps.map((step) => step.querySelector('[data-scene]'))
      const mm = gsap.matchMedia()

      mm.add(MEDIA.scrolly, () => {
        const bars = gsap.utils.toArray('[data-bar]', root.current)
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
        })
        steps.forEach((step, i) => {
          // Opacité seule (pas de visibility) : les quatre étapes restent
          // lisibles par un lecteur d'écran, quelle que soit la position.
          if (i > 0) tl.fromTo(step, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.14 }, i)
          tl.add(SCENES[i].build(scenes[i]).duration(0.62), i + (i > 0 ? 0.1 : 0.02))
          tl.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: 1 }, i)
          if (i < steps.length - 1) tl.to(step, { opacity: 0, y: -24, duration: 0.12 }, i + 0.88)
        })
      })

      mm.add(MEDIA.flow, () => {
        scenes.forEach((scene, i) => {
          gsap
            .timeline({ scrollTrigger: { trigger: scene, start: 'top 70%', once: true } })
            .add(SCENES[i].build(scene))
        })
      })
    },
    { scope: root }
  )

  return (
    <section id="methode" ref={root} className="border-b border-border scrolly:h-[480vh]">
      <div className="scrolly:sticky scrolly:top-0 scrolly:h-screen scrolly:overflow-hidden">
        <div className="container-page relative py-14 sm:py-20 scrolly:h-full scrolly:py-16">
          <div className="scrolly:w-[38%]">
            <p className="eyebrow">La méthode</p>
            <h2 className="type-h1 mt-2 max-w-sm">Des leçons courtes, concrètes, corrigées.</h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
              LearnIT ne remplace pas un cours en présentiel. C’est un point de départ
              structuré, à suivre seul, avec des repères vérifiables.
            </p>
          </div>

          <ol className="mt-10 space-y-14 scrolly:mt-0 scrolly:space-y-0">
            {items.map((item, index) => {
              const { Scene } = SCENES[index]
              return (
                <li
                  key={item.title}
                  data-step
                  className="grid gap-6 lg:grid-cols-[38%_1fr] lg:gap-16 scrolly:absolute scrolly:inset-x-6 scrolly:inset-y-16"
                >
                  <div className="scrolly:self-end scrolly:pb-12">
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {index + 1} sur {items.length}
                    </span>
                    <h3 className="type-h2 mt-2">{item.title}</h3>
                    <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
                      {item.text}
                    </p>
                  </div>
                  <div data-scene className="max-w-2xl scrolly:self-center">
                    <Scene />
                  </div>
                </li>
              )
            })}
          </ol>

          <div aria-hidden="true" className="absolute bottom-16 left-6 hidden w-[36%] gap-2 scrolly:flex">
            {items.map((item) => (
              <span key={item.title} className="h-1 flex-1 overflow-hidden rounded-sm bg-border">
                <span data-bar className="block h-full origin-left bg-primary" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
