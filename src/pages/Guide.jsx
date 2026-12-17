import { useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowLeft, ArrowRight, UserPlus, LogIn, LayoutDashboard,
  BookOpen, Zap, TrendingUp, MessageCircle, Settings, Lightbulb, Check,
} from 'lucide-react'
import { ThemeToggle } from '../components/ThemeToggle'
import Reveal from '../components/Reveal'
import { buttonVariants } from '../components/ui/Button'
import { gsap, ScrollTrigger, useGSAP, useScrollRefresh } from '../lib/gsap'
import { cn } from '../lib/utils'

/* ────────────────────────────────────────────────────────────────
   Contenu du guide — MODIFIEZ ICI les étapes et astuces :
   le rendu (liste numérotée, sections, encadrés) est généré dessous.
──────────────────────────────────────────────────────────────── */
const SECTIONS = [
  {
    id: 'compte',
    icon: UserPlus,
    title: 'Créez votre compte',
    intro: "L'inscription est gratuite et prend moins d'une minute. Aucune carte bancaire n'est demandée.",
    steps: [
      "Depuis la page d'accueil, cliquez sur le bouton « S'inscrire ».",
      'Renseignez votre nom, votre adresse email et choisissez un mot de passe.',
      'Ouvrez votre boîte mail : un message de confirmation vous a été envoyé.',
      'Cliquez sur le lien contenu dans ce message — votre compte est activé.',
    ],
    tip: "Pas de mail reçu ? Vérifiez votre dossier « spam » ou « courrier indésirable », il s'y cache parfois.",
    shot: { src: '/guide/compte.png', alt: "Formulaire d'inscription de LearnIT : nom, adresse email et mot de passe" },
  },
  {
    id: 'connexion',
    icon: LogIn,
    title: 'Connectez-vous',
    intro: 'Une fois votre compte activé, vous pouvez ouvrir votre espace personnel à tout moment.',
    steps: [
      'Cliquez sur « Connexion » puis saisissez votre email et votre mot de passe.',
      'Vous arrivez directement sur votre tableau de bord.',
    ],
    tip: 'Mot de passe oublié ? Cliquez sur « Mot de passe oublié » sur la page de connexion : vous recevrez un lien par email pour en choisir un nouveau.',
    shot: { src: '/guide/connexion.png', alt: 'Page de connexion de LearnIT avec les champs email et mot de passe' },
  },
  {
    id: 'tableau-de-bord',
    icon: LayoutDashboard,
    title: 'Découvrez votre tableau de bord',
    intro: "C'est votre page d'accueil personnelle : elle résume où vous en êtes et vous remet dans votre apprentissage en un clic.",
    steps: [
      'En haut, la carte « Reprendre où vous en étiez » vous ramène directement à votre prochaine leçon.',
      'Juste en dessous : votre progression globale (leçons terminées sur le total).',
      'Votre série de jours d’activité, affichée à côté du titre, vous encourage à revenir chaque jour.',
      'Plus bas : votre progression en vitesse de frappe et vos badges.',
    ],
    tip: 'À votre première visite, un petit guide de bienvenue vous présente la plateforme écran par écran.',
    shot: { src: '/guide/tableau-de-bord.png', alt: "Tableau de bord d'une apprenante : reprise du cours en cours, progression et badges" },
  },
  {
    id: 'cours',
    icon: BookOpen,
    title: 'Suivez un cours',
    intro: 'Les cours sont composés de leçons courtes, à suivre à votre rythme, étape par étape.',
    steps: [
      'Ouvrez le menu « Cours » pour parcourir le catalogue complet.',
      'Cliquez sur un cours : son programme indique pour chaque leçon ce qui vous attend (lecture, frappe, quiz) et signale la leçon « À suivre ».',
      'Dans une leçon, suivez le parcours affiché en haut : lire la leçon, pratiquer la frappe, répondre au quiz, puis valider.',
      'La dernière étape « Valider la leçon » indique ce qu\'il reste à faire ; une fois la leçon validée, un bouton vous emmène à la suivante.',
      'Certains cours se suivent dans l\'ordre : la leçon suivante se déverrouille quand la précédente est validée.',
    ],
    tip: 'Vous pouvez relire une leçon déjà terminée autant de fois que vous le souhaitez.',
    shot: { src: '/guide/cours.png', alt: "Page d'un cours : le programme des leçons avec leurs activités (lecture, frappe, quiz), puis l'atelier de frappe" },
  },
  {
    id: 'exercices',
    icon: Zap,
    title: 'Entraînez-vous avec les exercices',
    intro: 'Chaque exercice est corrigé instantanément : vous savez tout de suite ce qui est acquis.',
    steps: [
      'Pratique de frappe : choisissez le mode Entraînement (sans limite de temps) ou Chrono, puis recopiez le texte qui résume la leçon.',
      'Un échauffement sur les mots clés précède le texte ; pendant la frappe, votre vitesse, votre précision et vos fautes s\'affichent en direct.',
      'Le clavier à l\'écran montre la touche suivante et le doigt à utiliser ; le bilan donne vos étoiles, votre record et les touches à retravailler.',
      'Quiz : choisissez vos réponses ; la correction s\'affiche à la fin avec une explication pour chaque erreur (60 % pour réussir).',
      'Sur la page de chaque cours, l\'atelier de frappe propose 3 niveaux (Débutant, Intermédiaire, Avancé) à débloquer l\'un après l\'autre.',
    ],
    tip: 'Au premier exercice de frappe, indiquez votre type de clavier (AZERTY, QWERTY, Mac) : le clavier à l\'écran et le guide des accents s\'y adaptent.',
    shot: { src: '/guide/exercices.png', alt: 'Pratique de frappe en cours : vitesse et précision en direct, texte à recopier et clavier qui indique la touche suivante' },
  },
  {
    id: 'progres',
    icon: TrendingUp,
    title: 'Suivez vos progrès',
    intro: 'Tout ce que vous faites est enregistré pour que vous puissiez mesurer le chemin parcouru.',
    steps: [
      'La page « Résultats » regroupe l\'historique de tous vos exercices et vos moyennes.',
      'Des badges se débloquent au fil de vos réussites (premiers exercices, vitesse de frappe, cours terminé, atelier de frappe réussi…).',
      'Quand toutes les leçons d\'un cours sont terminées, téléchargez votre certificat de réussite en PDF.',
    ],
    tip: 'Le graphique de vitesse de frappe sur le tableau de bord montre vos 10 dernières sessions : idéal pour voir vos progrès.',
    shot: { src: '/guide/progres.png', alt: 'Page Mes résultats : quiz réussis, exercices à retravailler et record de frappe' },
  },
  {
    id: 'aide',
    icon: MessageCircle,
    title: 'Posez vos questions aux formateurs',
    intro: 'Vous n\'êtes jamais seul·e : une messagerie d\'aide est intégrée à la plateforme.',
    steps: [
      'Cliquez sur le bouton de discussion en bas à droite de l\'écran, sur n\'importe quelle page.',
      'Écrivez votre question — vous pouvez aussi joindre une photo ou une capture d\'écran.',
      'Un formateur vous répond directement dans la discussion ; la cloche vous prévient des nouvelles réponses.',
    ],
    tip: 'Aucune question n\'est « bête » : les formateurs sont là précisément pour accompagner les débutants.',
    shot: { src: '/guide/aide.png', alt: 'Fenêtre de discussion avec le support ouverte en bas à droite du tableau de bord' },
  },
  {
    id: 'personnalisation',
    icon: Settings,
    title: 'Personnalisez votre expérience',
    intro: 'Quelques réglages pour que la plateforme s\'adapte à vous — et pas l\'inverse.',
    steps: [
      'Basculez entre thème clair et sombre avec le bouton soleil / lune, en haut de l\'écran.',
      'Utilisez la barre de recherche pour retrouver un cours ou une leçon en quelques lettres.',
      'Changez votre mot de passe à tout moment depuis votre menu profil (votre avatar, en haut à droite).',
      'Sur téléphone ou tablette, tout fonctionne aussi : la navigation se place en bas de l\'écran.',
    ],
    tip: 'Votre type de clavier peut être modifié à tout moment depuis une leçon de frappe si vous changez d\'ordinateur.',
    shot: { src: '/guide/personnalisation.png', alt: 'Menu profil ouvert : Mes résultats, emails de relance, modifier le mot de passe et déconnexion' },
  },
]

/** Capture d'écran encadrée, sans chrome de navigateur décoratif. */
function Screenshot({ src, alt }) {
  return (
    <figure className="mb-6 mt-6 max-w-3xl overflow-hidden rounded-lg border border-border bg-card">
      {/* Dimensions fixées (1200×750) : pas de saut de mise en page au chargement */}
      <img src={src} alt={alt} width={1200} height={750} loading="lazy" decoding="async" className="block h-auto w-full" />
    </figure>
  )
}

/* ── Rendu ─────────────────────────────────────────────────── */
export default function Guide() {
  const root = useRef(null)
  const stepsRef = useRef(null)
  const [current, setCurrent] = useState(-1)
  useScrollRefresh(stepsRef)

  // Repère de lecture, pas décoration : il suit directement le défilement,
  // y compris quand les animations sont réduites.
  useGSAP(
    () => {
      gsap.fromTo(
        '[data-progress]',
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: stepsRef.current, start: 'top 50%', end: 'bottom 50%', scrub: true },
        }
      )
      gsap.utils.toArray('[data-guide-step]').forEach((section, i) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 50%',
          end: 'bottom 50%',
          onEnter: () => setCurrent(i),
          onEnterBack: () => setCurrent(i),
          onLeaveBack: () => i === 0 && setCurrent(-1),
        })
      })
    },
    { scope: root }
  )

  return (
    <div ref={root} className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link to="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-muted">
              <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold text-foreground">LearnIT</span>
          </Link>
          {current >= 0 && (
            <p aria-hidden="true" className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground md:block">
              Étape {current + 1} sur {SECTIONS.length} · {SECTIONS[current].title}
            </p>
          )}
          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle />
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Retour à l'accueil</span>
              <span className="sm:hidden">Accueil</span>
            </Link>
          </div>
        </div>
        <div data-progress aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-primary" />
      </header>

      <main id="main-content" className="flex-1" tabIndex={-1}>
        <section className="container-page pb-10 pt-14 sm:pb-12 sm:pt-20">
          <p className="eyebrow mb-4">Guide d'utilisation</p>
          <h1 className="type-h1 max-w-3xl text-foreground">Bien démarrer sur LearnIT</h1>
          <p className="prose-width mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            De la création de votre compte à votre premier certificat : suivez ces
            {' '}{SECTIONS.length} étapes pour profiter de toute la plateforme, sans rien connaître à l'avance.
          </p>
        </section>

        {/* ── Sommaire ── */}
        <nav aria-label="Sommaire du guide" className="container-page mb-10">
          <ol className="divide-y divide-border border-y border-border">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="group flex min-h-11 items-center gap-3 py-3 text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs text-muted-foreground"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{s.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* ── Étapes ── */}
        <div ref={stepsRef} className="container-page pb-10">
          {SECTIONS.map(({ id, icon: Icon, title, intro, steps, tip, shot }, i) => (
            <section key={id} id={id} data-guide-step className="scroll-mt-24 border-t border-border py-10">
              <Reveal>
                <p className="eyebrow mb-2">
                  Étape {i + 1} sur {SECTIONS.length}
                </p>
                <h2 className="type-h2 mb-3 flex items-center gap-3 text-foreground">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted" aria-hidden="true">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </span>
                  {title}
                </h2>
                <p className="prose-width mb-6 text-base leading-relaxed text-muted-foreground">{intro}</p>

                {shot && <Screenshot src={shot.src} alt={shot.alt} />}

                <ol className="prose-width space-y-3">
                  {steps.map((step, j) => (
                    <li key={j} className="flex items-start gap-3 text-base leading-relaxed text-foreground">
                      <span
                        className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs text-muted-foreground"
                        aria-hidden="true"
                      >
                        {j + 1}
                      </span>
                      <span className="min-w-0 flex-1">{step}</span>
                    </li>
                  ))}
                </ol>

                {tip && (
                  <div className="prose-width mt-6 flex items-start gap-3 rounded-md border border-border bg-muted p-4">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm leading-relaxed text-foreground">
                      <strong className="font-semibold">Bon à savoir :</strong> {tip}
                    </p>
                  </div>
                )}
              </Reveal>
            </section>
          ))}
        </div>

        {/* ── CTA final ── */}
        <section className="container-page pb-16 pt-8 sm:pb-24">
          <div className="max-w-3xl border-t border-border pt-10">
            <p className="eyebrow mb-3">Prêt à commencer</p>
            <h2 className="type-h2 mb-3 text-foreground">Prêt à vous lancer ?</h2>
            <p className="prose-width mb-6 text-base leading-relaxed text-muted-foreground">
              Vous savez maintenant tout ce qu'il faut. La première étape ne prend qu'une minute.
            </p>
            <div className="flex flex-col justify-start gap-3 sm:flex-row">
              <Link to="/register" className={cn(buttonVariants({ size: 'lg' }))}>
                Créer mon compte <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/login" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
                <Check className="h-4 w-4" aria-hidden="true" />
                J'ai déjà un compte
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-8 sm:px-6">
        <div className="container-page flex flex-col items-center justify-between gap-2 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} LearnIT — Plateforme d'initiation à l'informatique</p>
          <Link to="/" className="inline-flex min-h-11 items-center hover:text-foreground transition-colors">Retour à l'accueil</Link>
        </div>
      </footer>
    </div>
  )
}
