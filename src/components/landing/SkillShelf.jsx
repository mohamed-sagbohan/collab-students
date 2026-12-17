import { useRef } from 'react'
import { gsap, MEDIA, useGSAP } from '../../lib/gsap'
import Scene3D from '../three/Scene3D'

/** Ce que l'on sait faire à la fin : un objet par savoir-faire. */
const SKILLS = [
  { scene: 'computer', title: 'Se servir de l’ordinateur', text: 'Allumer, éteindre et retrouver ses fichiers.' },
  { scene: 'document', title: 'Écrire un document', text: 'Une lettre ou un CV dans Word.' },
  { scene: 'chart', title: 'Tenir un budget', text: 'Un tableau simple dans Excel.' },
  { scene: 'envelope', title: 'Envoyer un email', text: 'Avec une pièce jointe, à la bonne personne.' },
  { scene: 'shield', title: 'Déjouer les pièges', text: 'Reconnaître un site ou un message frauduleux.' },
]

export default function SkillShelf({ footnote }) {
  const root = useRef(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MEDIA.motion, () => {
        gsap.from('[data-skill]', {
          opacity: 0,
          y: 56,
          rotateX: -28,
          transformOrigin: '50% 100%',
          transformPerspective: 900,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.1,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: root.current, start: 'top 75%', once: true },
        })
      })
    },
    { scope: root }
  )

  return (
    <section ref={root} aria-labelledby="savoir-faire" className="border-b border-border">
      <div className="container-page py-14 sm:py-20">
        <h2 id="savoir-faire" className="type-h1 max-w-xl">À la fin, vous saurez faire tout ça.</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {SKILLS.map((skill, i) => (
            <li
              key={skill.scene}
              data-skill
              className={`flex items-center gap-4 rounded-lg border border-border bg-card p-5 sm:block ${i < 2 ? 'lg:col-span-3 lg:flex' : 'lg:col-span-2'} ${i === 4 ? 'sm:col-span-2' : ''}`}
            >
              <Scene3D
                name={skill.scene}
                scrollSpin={0.9}
                className={`w-28 shrink-0 sm:mx-auto sm:w-48 ${i < 2 ? 'lg:mx-0 lg:w-56' : ''}`}
              />
              <div className="min-w-0 sm:mt-2 lg:mt-0">
                <h3 className="type-h3">{skill.title}</h3>
                <p className="mt-1 text-base leading-relaxed text-muted-foreground">{skill.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-base text-muted-foreground">{footnote}</p>
      </div>
    </section>
  )
}
