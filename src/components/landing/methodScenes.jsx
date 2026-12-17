import { drawStroke, gsap } from '../../lib/gsap'

/*
 * Les quatre scènes de « La méthode ». Le balisage décrit toujours l'état
 * FINAL : sans animation (mouvement réduit), la scène reste compréhensible.
 * Chaque `build` renvoie une timeline qui part de l'état initial et y revient.
 * Scènes décoratives (aria-hidden) : le texte voisin porte l'information.
 */

function Frame({ children }) {
  return (
    <svg
      viewBox="0 0 480 340"
      aria-hidden="true"
      className="block h-auto w-full rounded-lg border border-border bg-card"
    >
      {children}
    </svg>
  )
}

function Pointer({ x, y }) {
  return (
    <g data-a="pointer">
      <path
        d="M0 0v22l5.6-5.2 3.6 8.4 4.2-1.8-3.6-8.2h7.6z"
        transform={`translate(${x} ${y})`}
        className="fill-foreground stroke-card"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </g>
  )
}

const find = (root) => (name) => root.querySelectorAll(`[data-a="${name}"]`)

/* 1 ── Le geste montré (trajet tracé), puis refait (fichier déplacé). */
function FileScene() {
  return (
    <Frame>
      <path
        data-a="path"
        d="M110 100 Q 230 100 350 220"
        fill="none"
        className="stroke-primary"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M292 182a8 8 0 0 1 8-8h32l12 14h56a8 8 0 0 1 8 8v60a8 8 0 0 1-8 8H300a8 8 0 0 1-8-8z"
        className="fill-muted stroke-foreground"
        strokeWidth="2"
      />
      <text x="350" y="292" textAnchor="middle" fontSize="17" className="fill-foreground">Documents</text>
      <g data-a="file">
        <path
          d="M328 190h28l16 16v44h-44z"
          className="fill-card stroke-foreground"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M356 190v16h16M336 220h28M336 230h28M336 240h16" fill="none" className="stroke-foreground" strokeWidth="2" />
      </g>
      <text data-a="filename" x="110" y="156" textAnchor="middle" fontSize="17" className="fill-foreground" opacity="0">
        lettre.docx
      </text>
      <Pointer x={354} y={226} />
      <g fontSize="17" fontWeight="500">
        <text data-a="show" x="32" y="308" className="fill-muted-foreground" opacity="0">On vous montre</text>
        <text data-a="do" x="32" y="308" className="fill-muted-foreground" opacity="0">À vous</text>
        <text data-a="done" x="32" y="308" className="fill-success">Fichier rangé</text>
      </g>
    </Frame>
  )
}

function buildFile(root) {
  const $ = find(root)
  // Le trajet est une parabole : x linéaire + y en power1.in la suit exactement.
  const alongX = { duration: 1, ease: 'none' }
  const alongY = { duration: 1, ease: 'power1.in' }
  return gsap
    .timeline()
    .fromTo($('show'), { opacity: 1 }, { opacity: 0, duration: 0.1 }, 1)
    .fromTo($('filename'), { opacity: 1 }, { opacity: 0, duration: 0.15 }, 1.35)
    .add(drawStroke($('path'), { duration: 0.8 }), 0.1)
    .fromTo($('pointer'), { x: -120, y: 40 }, { x: -240, y: -120, duration: 0.5, ease: 'power2.inOut' }, 0.8)
    .to($('do'), { opacity: 1, duration: 0.1 }, 1.1)
    .fromTo($('file'), { x: -240 }, { x: 0, ...alongX }, 1.4)
    .fromTo($('file'), { y: -120 }, { y: 0, ...alongY }, 1.4)
    .to($('pointer'), { x: 0, ...alongX }, 1.4)
    .to($('pointer'), { y: 0, ...alongY }, 1.4)
    .to($('do'), { opacity: 0, duration: 0.1 }, 2.4)
    .fromTo($('done'), { opacity: 0 }, { opacity: 1, duration: 0.15 }, 2.5)
}

/* 2 ── Une erreur, aussitôt expliquée. */
const ANSWERS = ['Un seul clic', 'Un double-clic', 'La touche Échap']

function QuizScene() {
  return (
    <Frame>
      <text x="32" y="48" fontSize="19" fontWeight="600" className="fill-foreground">
        Comment ouvre-t-on un dossier ?
      </text>
      {ANSWERS.map((label, i) => (
        <g key={label}>
          <rect x="32" y={70 + i * 48} width="416" height="40" rx="8" className="fill-card stroke-input" strokeWidth="1.5" />
          <text x="48" y={96 + i * 48} fontSize="17" className="fill-foreground">{label}</text>
        </g>
      ))}
      <g data-a="wrong" fill="none" className="stroke-destructive" strokeWidth="2.5" strokeLinecap="round">
        <rect x="32" y="70" width="416" height="40" rx="8" strokeWidth="2" />
        <path data-a="cross" d="M418 84l12 12" />
        <path data-a="cross" d="M430 84l-12 12" />
      </g>
      <g data-a="explain">
        <rect x="32" y="226" width="416" height="88" rx="8" className="fill-muted" />
        <text x="48" y="253" fontSize="17" fontWeight="600" className="fill-foreground">Pourquoi ?</text>
        <text fontSize="16" className="fill-foreground">
          <tspan x="48" y="277">Un seul clic sélectionne le dossier.</tspan>
          <tspan x="48" y="299">Il en faut deux, rapprochés, pour l’ouvrir.</tspan>
        </text>
      </g>
      <g fill="none" className="stroke-success" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect data-a="right" x="32" y="118" width="416" height="40" rx="8" strokeWidth="2" />
        <path data-a="check" d="M416 138l6 6 11-12" />
      </g>
      <Pointer x={250} y={92} />
    </Frame>
  )
}

function buildQuiz(root) {
  const $ = find(root)
  return gsap
    .timeline()
    .fromTo($('pointer'), { x: 120, y: 200 }, { x: 0, y: 0, duration: 0.8, ease: 'power2.inOut' }, 0)
    .fromTo($('wrong'), { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.9)
    .add(drawStroke($('cross'), { duration: 0.15, stagger: 0.15 }), 0.95)
    .fromTo($('explain'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, 1.3)
    .add(drawStroke($('right'), { duration: 0.5 }), 1.8)
    .add(drawStroke($('check'), { duration: 0.2 }), 2.25)
}

/* 3 ── La même progression passe de l'ordinateur au téléphone. */
function ResumeScene() {
  return (
    <Frame>
      <g className="stroke-foreground" strokeWidth="2">
        <rect x="32" y="66" width="286" height="178" rx="10" className="fill-background" />
        <path d="M16 262h318l-12-18H28z" className="fill-muted" strokeLinejoin="round" />
      </g>
      <text x="56" y="108" fontSize="18" fontWeight="600" className="fill-foreground">Maîtriser son ordinateur</text>
      <text x="56" y="136" fontSize="16" className="fill-muted-foreground">Leçon 4 sur 8</text>
      <rect x="56" y="158" width="238" height="10" rx="5" className="fill-border" />
      <rect data-a="bar" x="56" y="158" width="119" height="10" rx="5" className="fill-primary" />
      <text data-a="saved" x="56" y="204" fontSize="16" fontWeight="500" className="fill-success">Enregistré</text>
      <g data-a="phone">
        <rect x="346" y="96" width="112" height="196" rx="14" className="fill-background stroke-foreground" strokeWidth="2" />
        <path d="M390 108h24" className="stroke-foreground" strokeWidth="2" strokeLinecap="round" />
        <text x="360" y="146" fontSize="16" fontWeight="600" className="fill-foreground">Reprendre</text>
        <text x="360" y="170" fontSize="15" className="fill-muted-foreground">Leçon 4</text>
        <rect x="360" y="186" width="84" height="8" rx="4" className="fill-border" />
        <rect data-a="phonebar" x="360" y="186" width="42" height="8" rx="4" className="fill-primary" />
        <g data-a="resume">
          <rect x="360" y="236" width="84" height="34" rx="8" className="fill-primary" />
          <text x="402" y="258" textAnchor="middle" fontSize="15" fontWeight="500" className="fill-primary-foreground">Ouvrir</text>
        </g>
      </g>
    </Frame>
  )
}

function buildResume(root) {
  const $ = find(root)
  const empty = { scaleX: 0.02, transformOrigin: '0% 50%' }
  return gsap
    .timeline()
    .fromTo($('bar'), empty, { scaleX: 1, duration: 1, ease: 'power1.inOut' }, 0)
    .fromTo($('saved'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1)
    .fromTo($('phone'), { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power2.out' }, 1.3)
    .fromTo($('phonebar'), empty, { scaleX: 1, duration: 0.4, ease: 'power1.out' }, 1.75)
    .fromTo($('resume'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 2.15)
}

/* 4 ── Le mot technique s'explique là où il apparaît. */
function GlossaryScene() {
  return (
    <Frame>
      <text x="32" y="56" fontSize="16" className="fill-muted-foreground">Envoyer un email</text>
      <text fontSize="22" fontWeight="500" className="fill-foreground">
        <tspan x="32" y="94">Cliquez sur le trombone pour ajouter</tspan>
        <tspan x="32" y="126">une pièce jointe.</tspan>
      </text>
      <path data-a="underline" d="M78 137h116" className="stroke-primary" strokeWidth="3" strokeLinecap="round" />
      <path data-a="link" d="M136 138v40" className="stroke-primary" strokeWidth="2" />
      <g data-a="card">
        <rect x="32" y="178" width="416" height="126" rx="8" className="fill-muted stroke-border" strokeWidth="1.5" />
        <text x="52" y="212" fontSize="19" fontWeight="600" className="fill-foreground">Pièce jointe</text>
        <text fontSize="17" className="fill-foreground">
          <tspan x="52" y="244">Un fichier envoyé avec un email :</tspan>
          <tspan x="52" y="268">une photo, une facture, un CV.</tspan>
        </text>
      </g>
      <Pointer x={176} y={128} />
    </Frame>
  )
}

function buildGlossary(root) {
  const $ = find(root)
  return gsap
    .timeline()
    .fromTo($('pointer'), { x: 190, y: 150 }, { x: 0, y: 0, duration: 0.8, ease: 'power2.inOut' }, 0)
    .add(drawStroke($('underline'), { duration: 0.5 }), 0.7)
    .add(drawStroke($('link'), { duration: 0.2 }), 1.25)
    .fromTo($('card'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 1.4)
}

export const SCENES = [
  { Scene: FileScene, build: buildFile },
  { Scene: QuizScene, build: buildQuiz },
  { Scene: ResumeScene, build: buildResume },
  { Scene: GlossaryScene, build: buildGlossary },
]
