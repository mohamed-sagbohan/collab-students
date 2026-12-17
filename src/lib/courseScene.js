/** Objet 3D d'un cours, déduit de son titre : le même au catalogue et sur sa page. */
const RULES = [
  [/s[ée]curit/i, 'shield'],
  [/dactylo|clavier/i, 'keys'],
  [/internet|navigation/i, 'live'],
  [/messagerie|e-?mail/i, 'envelope'],
  [/excel|tableur/i, 'chart'],
  [/powerpoint|pr[ée]sentation/i, 'dashboard'],
  [/word|traitement de texte/i, 'document'],
  [/google|workspace/i, 'folder'],
  [/quotidien|t[ée]l[ée]phone/i, 'phone'],
  [/ordinateur|windows/i, 'computer'],
]

export const courseScene = (title) => RULES.find(([re]) => re.test(title ?? ''))?.[1] ?? 'books'
