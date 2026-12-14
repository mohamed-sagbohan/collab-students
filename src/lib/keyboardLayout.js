// Dispositions de clavier (AZERTY / QWERTY) pour la pratique de frappe :
// où se trouve chaque caractère, quel doigt l'utilise, faut-il Maj ou AltGr.

// Objectifs affichés au bilan : la précision passe avant la vitesse.
export const TARGET_ACCURACY = 90
export const TARGET_WPM = 15

export const FINGER_LABELS = {
  lp: 'Auriculaire gauche',
  lr: 'Annulaire gauche',
  lm: 'Majeur gauche',
  li: 'Index gauche',
  ri: 'Index droit',
  rm: 'Majeur droit',
  rr: 'Annulaire droit',
  rp: 'Auriculaire droit',
  th: 'Pouce',
}

// [base, maj] par touche ; doigts alignés sur chaque rangée.
const AZERTY = {
  rows: [
    {
      keys: [['²', ''], ['&', '1'], ['é', '2'], ['"', '3'], ["'", '4'], ['(', '5'], ['-', '6'], ['è', '7'], ['_', '8'], ['ç', '9'], ['à', '0'], [')', '°'], ['=', '+']],
      fingers: ['lp', 'lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
      indent: 0,
    },
    {
      keys: [['a', 'A'], ['z', 'Z'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['^', '¨'], ['$', '£']],
      fingers: ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
      indent: 1,
    },
    {
      keys: [['q', 'Q'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], ['m', 'M'], ['ù', '%'], ['*', 'µ']],
      fingers: ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
      indent: 2,
      bumps: ['f', 'j'],
    },
    {
      keys: [['<', '>'], ['w', 'W'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], [',', '?'], [';', '.'], [':', '/'], ['!', '§']],
      fingers: ['lp', 'lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp'],
      indent: 1,
    },
  ],
  altGr: { '@': 'à', '€': 'e', '#': '"', '~': 'é', '{': "'", '[': '(', '|': '-', '\\': '_', ']': ')', '}': '=' },
}

const QWERTY = {
  rows: [
    {
      keys: [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+']],
      fingers: ['lp', 'lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
      indent: 0,
    },
    {
      keys: [['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['[', '{'], [']', '}']],
      fingers: ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp', 'rp'],
      indent: 1,
    },
    {
      keys: [['a', 'A'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], [';', ':'], ["'", '"']],
      fingers: ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp', 'rp'],
      indent: 2,
      bumps: ['f', 'j'],
    },
    {
      keys: [['z', 'Z'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], ['m', 'M'], [',', '<'], ['.', '>'], ['/', '?']],
      fingers: ['lp', 'lr', 'lm', 'li', 'li', 'ri', 'ri', 'rm', 'rr', 'rp'],
      indent: 3,
    },
  ],
  altGr: {},
}

/** Disposition à partir du type de clavier choisi (KeyboardSetup). */
export function layoutFor(kbType) {
  return kbType === 'qwerty_win' ? 'qwerty' : 'azerty'
}

export function layoutData(layout) {
  return layout === 'qwerty' ? QWERTY : AZERTY
}

/**
 * Où trouver un caractère : { row, col, finger, shift, altGr } ou null.
 * Les lettres accentuées absentes de la disposition renvoient null.
 */
export function locateChar(char, layout) {
  if (char == null) return null
  if (char === ' ') return { space: true, finger: 'th', shift: false, altGr: false }
  const data = layoutData(layout)
  for (let r = 0; r < data.rows.length; r++) {
    const row = data.rows[r]
    for (let c = 0; c < row.keys.length; c++) {
      const [base, shifted] = row.keys[c]
      if (base === char) return { row: r, col: c, finger: row.fingers[c], shift: false, altGr: false }
      if (shifted === char) return { row: r, col: c, finger: row.fingers[c], shift: true, altGr: false }
    }
  }
  const altBase = data.altGr[char]
  if (altBase) {
    const pos = locateChar(altBase, layout)
    if (pos) return { ...pos, shift: false, altGr: true }
  }
  return null
}

/** Phrase d'aide : « Touche A · Auriculaire gauche · avec Maj droite ». */
export function describeNextKey(char, layout) {
  const pos = locateChar(char, layout)
  if (!pos) return null
  const keyName = char === ' ' ? 'Espace' : char
  const parts = [FINGER_LABELS[pos.finger]]
  if (pos.shift) parts.push(pos.finger.startsWith('l') ? 'avec Maj droite' : 'avec Maj gauche')
  if (pos.altGr) parts.push('avec AltGr')
  return { keyName, hint: parts.join(' · ') }
}
