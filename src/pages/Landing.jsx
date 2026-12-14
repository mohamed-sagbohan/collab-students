import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Plus, RefreshCw, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { buttonVariants } from '../components/ui/Button'
import { SkipLink } from '../components/public/SkipLink'
import { PublicHeader } from '../components/public/PublicHeader'
import { PublicFooter } from '../components/public/PublicFooter'
import { Skeleton } from '../components/Skeleton'
import Reveal from '../components/Reveal'
import CourseSpotlight from '../components/public/CourseSpotlight'
import { cn } from '../lib/utils'

const OUTCOMES = [
  'Allumer, éteindre et retrouver ses fichiers',
  'Écrire une lettre ou un CV dans Word',
  'Tenir un budget simple dans Excel',
  'Envoyer un email avec une pièce jointe',
  'Reconnaître un site ou un message frauduleux',
]

const METHOD = [
  {
    title: 'On montre le geste, puis on le fait faire.',
    text: 'Chaque leçon tient sur un écran et se termine par une action précise. Pas de chapitre théorique à mémoriser avant de commencer.',
  },
  {
    title: 'La correction arrive tout de suite.',
    text: 'QCM, vrai ou faux, exercices de frappe : la réponse est expliquée, pas seulement validée. Vous savez pourquoi c’est juste ou faux.',
  },
  {
    title: 'La progression est enregistrée.',
    text: 'Vous reprenez exactement où vous vous êtes arrêté, sur ordinateur comme sur téléphone. Les leçons déjà terminées restent accessibles.',
  },
  {
    title: 'Aucun jargon supposé connu.',
    text: 'Les termes techniques sont définis au moment où ils apparaissent. « Dossier », « navigateur » ou « pièce jointe » sont expliqués simplement.',
  },
]

const FAQ = [
  {
    question: 'Faut-il déjà savoir utiliser un ordinateur ?',
    answer:
      'Non. Le premier cours part de l’allumage, de la souris et du clavier. Si vous savez lire et cliquer, vous pouvez commencer. Les leçons suivantes supposent seulement ce qui a été vu avant.',
  },
  {
    question: 'Combien de temps dure une leçon ?',
    answer:
      'La plupart des leçons se lisent en 5 à 15 minutes. Les exercices de frappe peuvent prendre un peu plus de temps. Rien n’est chronométré : vous pouvez fermer et reprendre plus tard.',
  },
  {
    question: 'Est-ce vraiment gratuit ?',
    answer:
      'Oui. L’inscription, les cours, les exercices et le suivi de progression sont accessibles sans paiement. Il n’y a ni carte bancaire, ni publicité, ni offre premium cachée.',
  },
  {
    question: 'Y a-t-il un certificat ?',
    answer:
      'Une attestation de suivi peut être obtenue à la fin d’un cours. Ce n’est pas un diplôme reconnu par l’État et cela ne remplace pas une formation certifiante. Nous préférons le dire clairement.',
  },
  {
    question: 'Sur quels appareils peut-on suivre les cours ?',
    answer:
      'Le site fonctionne sur ordinateur, tablette et téléphone. Un ordinateur reste préférable pour les exercices de souris, de clavier et de frappe, car ce sont les gestes que l’on apprend.',
  },
  {
    question: 'Que faites-vous de mes données ?',
    answer:
      'Le compte sert à enregistrer votre progression et vos résultats. Les données ne sont ni vendues ni utilisées pour de la publicité. Vous pouvez demander la suppression de votre compte et des données associées.',
  },
]

async function fetchProgram() {
  const { data, error } = await supabase
    .from('courses')
    .select('id, title, description, lessons(id, title, order_index)')
    .eq('published', true)
    .order('created_at', { ascending: true })

  if (error) throw error

  return (data ?? []).map((course) => {
    const lessons = [...(course.lessons ?? [])].sort(
      (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
    )
    return {
      id: course.id,
      title: course.title,
      description: course.description,
      lessonCount: lessons.length,
      lessonTitles: lessons
        .map((lesson) => lesson.title)
        .filter(Boolean)
        .slice(0, 4),
    }
  })
}

function ProgramSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="border-t border-border py-6">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="mt-3 h-4 w-4/5" />
        </div>
      ))}
    </div>
  )
}

export default function Landing() {
  const { hash } = useLocation()
  const [programQuery, setProgramQuery] = useState('')
  const { data: program, isPending, isError, refetch } = useQuery({
    queryKey: ['public-program'],
    queryFn: fetchProgram,
    staleTime: 5 * 60 * 1000,
  })

  // Le navigateur tente de rejoindre l'ancre avant que React ait rendu la
  // page. On refait le défilement une fois le contenu monté.
  useEffect(() => {
    if (!hash) return
    const id = decodeURIComponent(hash.slice(1))
    let frame
    let attempts = 0
    const run = () => {
      const target = document.getElementById(id)
      if (target) {
        target.scrollIntoView({ block: 'start' })
        return
      }
      if (attempts < 30) {
        attempts += 1
        frame = requestAnimationFrame(run)
      }
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [hash])

  const courseCount = program?.length ?? 0
  const lessonCount = (program ?? []).reduce((total, course) => total + course.lessonCount, 0)
  const countsReady = !isPending && !isError

  const filteredProgram = useMemo(() => {
    const q = programQuery.trim().toLowerCase()
    const list = program ?? []
    if (!q) return list
    return list.filter((course) =>
      `${course.title} ${course.description ?? ''}`.toLowerCase().includes(q)
    )
  }, [program, programQuery])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SkipLink />
      <PublicHeader />

      <main id="contenu">
        {/* ── HERO ─────────────────────────────────────────────── */}
        <section className="border-b border-border">
          <div className="container-page grid gap-12 py-14 sm:py-20 lg:grid-cols-[1fr_21rem] lg:gap-20 lg:py-24">
            <Reveal>
              <p className="eyebrow">
                Formation gratuite · Initiation à l’informatique
              </p>
              <h1 className="type-display mt-5 max-w-2xl">
                L’informatique, expliquée depuis le début.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
                Des cours courts et des exercices corrigés immédiatement, pour apprendre à
                utiliser un ordinateur, écrire un document, envoyer un email et tenir un tableau.
                Sans prérequis.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={cn(buttonVariants({ size: 'lg' }), 'group w-full sm:w-auto')}>
                  Commencer gratuitement
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                </Link>
                <a
                  href="#programme"
                  className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
                >
                  Voir le programme
                </a>
              </div>

              <p className="mt-6 text-sm text-muted-foreground">
                Inscription sans carte bancaire. Aucune publicité, aucune revente de données.
              </p>
            </Reveal>

            <aside aria-labelledby="hero-resultats" className="border-t border-border pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <h2 id="hero-resultats" className="eyebrow">
                À la fin, vous saurez
              </h2>
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {OUTCOMES.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-3 py-3">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-sm leading-relaxed text-foreground">{outcome}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                {countsReady
                  ? `${courseCount} cours · ${lessonCount} leçons, du premier clic à la bureautique.`
                  : 'Programme en cours de chargement.'}
              </p>
            </aside>
          </div>
        </section>

        {/* ── CHIFFRES RÉELS ───────────────────────────────────── */}
        <section aria-label="Le programme en chiffres" className="border-b border-border">
          <Reveal as="dl" className="container-page grid grid-cols-3">
            {[
              { label: 'Cours publiés', value: countsReady ? String(courseCount) : '—' },
              { label: 'Leçons', value: countsReady ? String(lessonCount) : '—' },
              { label: 'Accès', value: 'Gratuit' },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className={cn('py-6 sm:py-8', index > 0 && 'border-l border-border pl-6 sm:pl-10')}
              >
                <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums sm:text-4xl">{stat.value}</dd>
              </div>
            ))}
          </Reveal>
        </section>

        {/* ── APERÇU RÉEL DE L'INTERFACE ───────────────────────── */}
        <section id="apercu" className="scroll-mt-8 border-b border-border bg-card">
          <div className="container-page py-14 sm:py-20">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
              <div>
                <p className="eyebrow">L’interface</p>
                <h2 className="type-h1 mt-3 max-w-xl">
                  Une page qui dit toujours quoi faire ensuite.
                </h2>
              </div>
              <p className="max-w-md text-base leading-relaxed text-muted-foreground">
                La leçon à reprendre passe avant les chiffres, la progression est lisible d’un
                coup d’œil et la vitesse de frappe est suivie session après session.
              </p>
            </div>

            <figure className="mt-10">
              <img
                src="/captures/tableau-de-bord.webp"
                alt="Tableau de bord LearnIT : carte « Reprendre où vous en étiez » avec la prochaine leçon, progression de 4 leçons sur 42, série de 3 jours, courbe de vitesse de frappe et liste des badges."
                width="1200"
                height="856"
                loading="lazy"
                decoding="async"
                className="w-full rounded-lg border border-border"
              />
              <figcaption className="mt-3 text-sm text-muted-foreground">
                Le tableau de bord, tel qu’il apparaît après quelques leçons.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ── MÉTHODE ──────────────────────────────────────────── */}
        <section id="methode" className="scroll-mt-8 border-b border-border">
          <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="eyebrow">La méthode</p>
              <h2 className="type-h1 mt-2 max-w-sm">Des leçons courtes, concrètes, corrigées.</h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
                LearnIT ne remplace pas un cours en présentiel. C’est un point de départ
                structuré, à suivre seul, avec des repères vérifiables.
              </p>
            </div>

            <Reveal as="ol" className="border-t border-border">
              {METHOD.map((item, index) => (
                <li
                  key={item.title}
                  className="grid gap-2 border-b border-border py-6 sm:grid-cols-[3rem_1fr] sm:gap-6"
                >
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="type-h3">{item.title}</h3>
                    <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                      {item.text}
                    </p>
                  </div>
                </li>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ── PROGRAMME ────────────────────────────────────────── */}
        <section id="programme" className="scroll-mt-8 border-b border-border bg-card">
          <div className="container-page py-14 sm:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Le programme</p>
                <h2 className="type-h1 mt-2">Le programme, dans un ordre explicite.</h2>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
                  Créez un compte gratuit pour ouvrir un cours et suivre votre progression.
                  Chaque cours indique son nombre de leçons et son contenu réel.
                </p>
              </div>
              {countsReady && (
                <p className="shrink-0 text-sm text-muted-foreground">
                  {courseCount} cours · {lessonCount} leçons
                </p>
              )}
            </div>

            {countsReady && courseCount > 0 && (
              <label className="relative mt-8 block max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Rechercher un cours</span>
                <input
                  type="search"
                  value={programQuery}
                  onChange={(e) => setProgramQuery(e.target.value)}
                  placeholder="Rechercher un cours…"
                  className="h-11 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-muted-foreground"
                />
              </label>
            )}

            <div className="mt-10" aria-busy={isPending || undefined}>
              {isPending && <ProgramSkeleton />}

              {isError && (
                <div className="border-t border-border py-8">
                  <p className="text-base font-medium text-foreground">
                    Le programme n’a pas pu être chargé.
                  </p>
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                    Vérifiez votre connexion, puis réessayez. Les cours restent accessibles
                    une fois le compte créé.
                  </p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-4')}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Réessayer
                  </button>
                </div>
              )}

              {!isPending && !isError && program?.length === 0 && (
                <div className="border-t border-border py-8">
                  <p className="text-base font-medium text-foreground">
                    Les cours seront publiés prochainement.
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Créez un compte pour être prévenu dès la mise en ligne.
                  </p>
                </div>
              )}

              {!isPending && !isError && program?.length > 0 && filteredProgram.length === 0 && (
                <div className="border-t border-border py-8">
                  <p className="text-base font-medium text-foreground">Aucun cours trouvé.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Modifiez votre recherche ou effacez le filtre pour revoir tout le programme.
                  </p>
                </div>
              )}

              {!isPending && !isError && program?.length > 0 && filteredProgram.length > 0 && (
                <Reveal>
                  <CourseSpotlight courses={filteredProgram} />
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* ── GRATUITÉ ─────────────────────────────────────────── */}
        <section id="gratuite" className="scroll-mt-8 border-b border-border">
          <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="eyebrow">Gratuité</p>
              <h2 className="type-h1 mt-2 max-w-sm">Gratuit, et dit franchement.</h2>
            </div>
            <div className="max-w-xl space-y-5 text-base leading-relaxed text-foreground">
              <p>
                LearnIT est un projet pédagogique, pas une entreprise de formation. L’accès aux
                cours ne dépend d’aucun paiement, d’aucun abonnement et d’aucune carte bancaire.
              </p>
              <p>
                Le site ne diffuse pas de publicité et ne revend pas les données des apprenants.
                Les comptes servent uniquement à enregistrer la progression et à permettre les
                échanges avec l’équipe.
              </p>
              <div className="border-l-2 border-border pl-5">
                <p className="text-sm font-medium text-foreground">Ce que nous ne promettons pas</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Un diplôme reconnu par l’État, un emploi garanti ou un accompagnement
                  individuel. Les attestations délivrées sont des attestations de suivi.
                  LearnIT est un point de départ, pas une certification professionnelle.
                </p>
              </div>
              <p className="text-sm">
                <Link to="/a-propos" className="doc-link">
                  En savoir plus sur le projet
                </Link>
                <span className="text-muted-foreground"> · </span>
                <Link to="/confidentialite" className="doc-link">
                  Politique de confidentialité
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* ── QUESTIONS ────────────────────────────────────────── */}
        <section id="questions" className="scroll-mt-8 border-b border-border">
          <div className="container-page grid gap-10 py-14 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="eyebrow">Questions fréquentes</p>
              <h2 className="type-h1 mt-2 max-w-sm">Avant de commencer.</h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
                Une autre question ? L’équipe répond via la messagerie du site, une fois le
                compte créé.
              </p>
            </div>

            <div className="border-t border-border">
              {FAQ.map((item) => (
                <details key={item.question} className="group border-b border-border">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold text-foreground">
                    {item.question}
                    <Plus
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="max-w-xl pb-5 text-base leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── DERNIER PAS ──────────────────────────────────────── */}
        <section className="bg-card">
          <div className="container-page flex flex-col gap-8 py-14 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">Premier cours</p>
              <h2 className="type-h1 mt-2 max-w-xl">
                Tout commence par allumer un ordinateur.
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
                Créez un compte gratuit pour ouvrir le premier cours et enregistrer votre
                progression dès la première leçon.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Link to="/register" className={cn(buttonVariants({ size: 'lg' }), 'group w-full sm:w-auto')}>
                Créer mon compte
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'w-full sm:w-auto')}
              >
                J’ai déjà un compte
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  )
}
