import { useState, useId } from 'react'
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import { Dialog } from './ui/Dialog'

/* ══════════════════════════════════════════════════════════════
   Données par type de clavier
══════════════════════════════════════════════════════════════ */
export const KEYBOARDS = {
  azerty_fr: {
    label: 'AZERTY — France',
    code: 'FR',
    desc: 'Clavier standard utilisé en France',
    shortcuts: [
      { chars: 'é',             keys: ['É'],            note: 'Touche directe (à droite du chiffre 2)' },
      { chars: 'è',             keys: ['È'],            note: 'Touche directe (rangée du milieu, à droite)' },
      { chars: 'à',             keys: ['À'],            note: 'Touche directe (à droite du chiffre 0)' },
      { chars: 'ù',             keys: ['Ù'],            note: 'Touche directe' },
      { chars: 'ç',             keys: ['Ç'],            note: 'Touche directe' },
      { chars: 'ê â î ô û',    keys: ['^', '+ voyelle'],  note: 'Touche accent circonflexe [^] puis la voyelle souhaitée' },
      { chars: 'ë ï',          keys: ['¨', '+ voyelle'],  note: 'Touche tréma [¨] puis la voyelle souhaitée' },
      { chars: '@',             keys: ['AltGr', '0'],   note: 'Maintenez AltGr et appuyez sur la touche 0' },
      { chars: '€',             keys: ['AltGr', 'E'],   note: 'Maintenez AltGr et appuyez sur E' },
    ],
  },
  azerty_be: {
    label: 'AZERTY — Belgique',
    code: 'BE',
    desc: 'Clavier belge AZERTY',
    shortcuts: [
      { chars: 'é',             keys: ['É'],            note: 'Touche directe' },
      { chars: 'è',             keys: ['È'],            note: 'Touche directe' },
      { chars: 'à',             keys: ['À'],            note: 'Touche directe' },
      { chars: 'ç',             keys: ['Ç'],            note: 'Touche directe' },
      { chars: 'ê â î ô û',    keys: ['^', '+ voyelle'],  note: 'Touche [^] puis la voyelle' },
      { chars: 'ë ï',          keys: ['¨', '+ voyelle'],  note: 'Touche tréma [¨] puis la voyelle' },
      { chars: '@',             keys: ['AltGr', 'É'],   note: 'AltGr + touche É' },
      { chars: '€',             keys: ['AltGr', 'E'],   note: 'AltGr + touche E' },
    ],
  },
  qwerty_win: {
    label: 'QWERTY — Windows / Linux',
    code: 'WIN',
    desc: 'Clavier QWERTY International (Windows ou Linux)',
    shortcuts: [
      { chars: 'é',             keys: ["'", 'E'],       note: "Apostrophe ['] (touche morte) puis E" },
      { chars: 'è',             keys: ['`', 'E'],       note: 'Accent grave [`] (touche morte) puis E' },
      { chars: 'à',             keys: ['`', 'A'],       note: 'Accent grave [`] puis A' },
      { chars: 'ç',             keys: ['AltGr', ','],   note: 'AltGr maintenu + virgule' },
      { chars: 'ê â î ô û',    keys: ['Maj+6', '+ voyelle'], note: 'Maj+6 produit [^], relâchez, puis la voyelle' },
      { chars: 'ë ï',          keys: ['Maj+\'', '+ voyelle'], note: 'Maj+\' produit ["], relâchez, puis la voyelle' },
      { chars: '@',             keys: ['Maj', '2'],     note: 'Maj + touche 2' },
      { chars: '€',             keys: ['AltGr', '5'],   note: 'AltGr + touche 5 (varie selon le clavier)' },
    ],
  },
  mac: {
    label: 'Mac — tous claviers',
    code: 'MAC',
    desc: 'Apple Mac (AZERTY, QWERTY ou clavier international)',
    shortcuts: [
      { chars: 'é',             keys: ['⌥E', 'E'],      note: 'Option+E (accent aigu mort), relâchez, puis E' },
      { chars: 'è',             keys: ['⌥`', 'E'],      note: 'Option+` (accent grave mort), relâchez, puis E' },
      { chars: 'à',             keys: ['⌥`', 'A'],      note: 'Option+` puis A' },
      { chars: 'ç',             keys: ['⌥C'],           note: 'Option + C directement' },
      { chars: 'ê â î ô û',    keys: ['⌥I', '+ voyelle'], note: 'Option+I (circonflexe mort), relâchez, puis la voyelle' },
      { chars: 'ë ï',          keys: ['⌥U', '+ voyelle'], note: 'Option+U (tréma mort), relâchez, puis la voyelle' },
      { chars: '@',             keys: ['⌥('],           note: 'Option + ( — sur AZERTY Mac. Maj+2 sur QWERTY Mac.' },
      { chars: '€',             keys: ['⌥2'],           note: 'Option + 2 (AZERTY Mac) ou Maj+4 (QWERTY Mac)' },
    ],
  },
}

const LS_KEY = 'learnit_kb'

/* ── Hook ─────────────────────────────────────────────────── */
export function useKeyboardType() {
  const [type, setType] = useState(() => localStorage.getItem(LS_KEY) ?? null)
  const select = (t) => { localStorage.setItem(LS_KEY, t); setType(t) }
  const reset  = ()  => { localStorage.removeItem(LS_KEY); setType(null) }
  return [type, select, reset]
}

/* ── Sélecteur (modal plein écran) ───────────────────────── */
export function KeyboardSelector({ onSelect }) {
  const titleId = useId()

  return (
    <Dialog open onClose={() => {}} labelledBy={titleId} className="max-w-lg">
      {/* Header */}
      <div className="mb-6">
        <h2 id={titleId} className="type-h2">
          Quel est votre type de clavier ?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Cette information nous permet d’afficher les <strong className="font-medium text-foreground">bons raccourcis</strong> pour
          taper les accents et caractères spéciaux pendant vos exercices de dactylographie.
        </p>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Object.entries(KEYBOARDS).map(([key, kb]) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            className="flex min-h-11 items-start gap-3 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-muted-foreground/60"
          >
            <span
              className="mt-0.5 inline-flex h-7 w-9 shrink-0 items-center justify-center rounded border border-border bg-muted text-xs font-medium text-muted-foreground"
              aria-hidden="true"
            >
              {kb.code}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-tight text-foreground">{kb.label}</span>
              <span className="mt-1 block text-sm leading-snug text-muted-foreground">{kb.desc}</span>
            </span>
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Vous pourrez changer ce choix à tout moment depuis la leçon.
      </p>
    </Dialog>
  )
}

/* ── Choix du clavier, intégré à la page (sans bloquer la lecture) ── */
export function KeyboardPicker({ onSelect }) {
  const titleId = useId()
  return (
    <div role="group" aria-labelledby={titleId}>
      <p id={titleId} className="text-base font-medium text-foreground">
        Avant de commencer : quel est votre clavier ?
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Le clavier visuel et le guide des accents s’adaptent à votre choix. Vous pourrez le changer à tout moment.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Object.entries(KEYBOARDS).map(([key, kb]) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            className="flex min-h-11 items-start gap-3 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary"
          >
            <span
              className="mt-0.5 inline-flex h-7 w-9 shrink-0 items-center justify-center rounded border border-border bg-muted text-xs font-medium text-muted-foreground"
              aria-hidden="true"
            >
              {kb.code}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-tight text-foreground">{kb.label}</span>
              <span className="mt-1 block text-sm leading-snug text-muted-foreground">{kb.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ── Fiche de raccourcis (au-dessus des exercices) ───────── */
function KeyBadge({ children }) {
  return (
    <kbd className="inline-flex min-w-[2rem] items-center justify-center rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
      {children}
    </kbd>
  )
}

export function KeyboardCheatSheet({ type, onReset, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  const kb = KEYBOARDS[type]
  if (!kb) return null

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">

      {/* Header cliquable */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-5"
      >
        <span className="flex items-center gap-3">
          <span
            className="inline-flex h-7 w-9 shrink-0 items-center justify-center rounded border border-border bg-muted text-xs font-medium text-muted-foreground"
            aria-hidden="true"
          >
            {kb.code}
          </span>
          <span>
            <span className="block text-sm font-medium leading-none text-foreground">
              Guide de frappe — {kb.label}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Raccourcis pour les caractères spéciaux
            </span>
          </span>
        </span>
        <span className="ml-3 flex shrink-0 items-center gap-2">
          {open
            ? <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            : <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          }
        </span>
      </button>

      {/* Tableau des raccourcis */}
      {open && (
        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="space-y-3">
            {kb.shortcuts.map((s, i) => (
              <div key={i} className="flex items-start gap-3">
                {/* Caractères */}
                <div className="flex min-w-[60px] shrink-0 flex-wrap gap-1">
                  {s.chars.split(' ').map((c) => (
                    <span
                      key={c}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-base font-medium text-foreground"
                    >
                      {c}
                    </span>
                  ))}
                </div>

                {/* Flèche + touches */}
                <div className="mt-1 flex shrink-0 items-center gap-1.5">
                  <span className="text-sm text-muted-foreground" aria-hidden="true">→</span>
                  {s.keys.map((k, j) => (
                    <span key={j} className="flex items-center gap-1">
                      <KeyBadge>{k}</KeyBadge>
                      {j < s.keys.length - 1 && <span className="text-sm text-muted-foreground">+</span>}
                    </span>
                  ))}
                </div>

                {/* Note explicative */}
                <p className="mt-1 hidden text-sm leading-relaxed text-muted-foreground sm:block">{s.note}</p>
              </div>
            ))}
          </div>

          {/* Notes explicatives sur mobile (en dessous) */}
          <div className="mt-3 space-y-1 sm:hidden">
            {kb.shortcuts.map((s, i) => (
              <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                <strong className="font-medium text-foreground">{s.chars} :</strong> {s.note}
              </p>
            ))}
          </div>

          {/* Changer de clavier */}
          <div className="mt-4 border-t border-border pt-4">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Changer de type de clavier
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
