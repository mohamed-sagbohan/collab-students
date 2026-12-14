import DOMPurify from 'dompurify'

// Le contenu des leçons autorise les balises de mise en forme de base
// utilisées par LessonEditor, plus l'iframe YouTube généré par le bouton "Vidéo".
DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    const src = node.getAttribute('src') || ''
    if (!/^https:\/\/www\.youtube-nocookie\.com\/embed\//.test(src)) {
      node.remove()
    }
  }
})

// Tout lien ouvert dans un nouvel onglet doit avoir rel="noopener noreferrer"
// (protection contre le reverse tabnabbing), même si tapé à la main en HTML brut.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer')
  }
})

// ── Anciens contenus : styles en ligne → classes du design system ──
// Les premières leçons (migrations 004-005) décrivent leurs encadrés avec
// des couleurs en dur (style="background:#eff6ff;border-left:…"). L'attribut
// style n'est pas autorisé : on le traduit en classe AVANT qu'il soit retiré,
// pour que ces encadrés gardent leur sens, en clair comme en sombre.
const STYLE_TO_CLASS = [
  // Encadrés : on reconnaît la couleur de la bordure gauche
  [/border-left:[^;]*#4f46e5/i, 'callout callout-info'],
  [/border-left:[^;]*#22c55e/i, 'callout callout-success'],
  [/border-left:[^;]*#f59e0b/i, 'callout callout-warning'],
  [/border-left:[^;]*#ef4444/i, 'callout callout-danger'],
  // Panneaux neutres (rangée de touches, liste de mots, code)
  [/background:\s*#f8fafc.*font-family:\s*monospace/i, 'lesson-box lesson-box-mono'],
  [/background:\s*#f8fafc/i, 'lesson-box'],
  // Texte secondaire et mises en couleur ponctuelles
  [/^\s*color:\s*#(6b7280|64748b)/i, 'lesson-note'],
  [/^\s*color:\s*#4f46e5/i, 'lesson-accent'],
  [/^\s*color:\s*#059669/i, 'lesson-accent-alt'],
]

DOMPurify.addHook('beforeSanitizeAttributes', (node) => {
  const style = node.getAttribute?.('style')
  if (!style) return
  const match = STYLE_TO_CLASS.find(([re]) => re.test(style))
  if (match) node.setAttribute('class', `${node.getAttribute('class') ?? ''} ${match[1]}`.trim())
})

// Emojis décoratifs (💡, ✅, ⚠️…) retirés : le design system n'utilise pas
// d'emoji comme icône, le libellé (« Astuce : ») porte déjà le sens.
// Les symboles texte utiles (☐, ○, →, ©) ne sont pas concernés.
const EMOJI = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️)️?\s?/gu
DOMPurify.addHook('uponSanitizeElement', (node) => {
  if (node.nodeType === 3 && EMOJI.test(node.data)) {
    EMOJI.lastIndex = 0
    node.data = node.data.replace(EMOJI, '')
  }
  EMOJI.lastIndex = 0
})

const CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'strong', 'em', 'code', 'pre',
    'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'img',
    'table', 'thead', 'tbody', 'tr', 'th', 'td', 'blockquote',
    'div', 'span', 'iframe',
  ],
  ALLOWED_ATTR: [
    'href', 'src', 'alt', 'title', 'class',
    'target', 'rel',
    'frameborder', 'allow', 'allowfullscreen', 'loading',
  ],
}

export function sanitizeLessonHtml(html) {
  return DOMPurify.sanitize(html ?? '', CONFIG)
}
