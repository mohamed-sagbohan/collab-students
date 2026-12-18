/**
 * Captures réelles du parcours de don (public/dons/*.webp) et zones à
 * surligner (src/components/donate/walkthroughShots.json).
 *
 *   npm run build && npx vite preview --port 4179
 *   node scripts/capture-dons.mjs <adresse d'une page de paiement SasPay non payée>
 *
 * La page de paiement vient d'un don d'exemple créé exprès, jamais payé :
 * supprimez ensuite sa ligne dans la table donations.
 */
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'

const SITE = process.env.SITE ?? 'http://localhost:4179'
const checkoutUrl = process.argv[2]
if (!checkoutUrl) throw new Error('Indiquez l’adresse de la page de paiement SasPay.')

const PAD = 16
const browser = await chromium.launch()
const shots = {}

/** Encode une capture PNG en WebP avec le moteur du navigateur. */
async function toWebp(png, file) {
  const page = await browser.newPage()
  const data = await page.evaluate(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height })
    canvas.getContext('2d').drawImage(img, 0, 0)
    return canvas.toDataURL('image/webp', 0.86).split(',')[1]
  }, png.toString('base64'))
  writeFileSync(`public/dons/${file}.webp`, Buffer.from(data, 'base64'))
  await page.close()
}

const box = async (locator, origin = { x: 0, y: 0 }) => {
  const b = await locator.boundingBox()
  return {
    x: Math.round(b.x - origin.x - 6),
    y: Math.round(b.y - origin.y - 6),
    w: Math.round(b.width + 12),
    h: Math.round(b.height + 12),
  }
}

const context = await browser.newContext({
  viewport: { width: 1200, height: 900 },
  colorScheme: 'light',
  reducedMotion: 'reduce',
  locale: 'fr-FR',
  serviceWorkers: 'block',
})

// 1. Le formulaire de LearnIT, rempli comme par un visiteur.
{
  const page = await context.newPage()
  await page.route('**/rest/v1/rpc/get_public_donors', (r) => r.fulfill({ json: { count: 0, donors: [] } }))
  await page.goto(`${SITE}/dons`, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  await page.getByText('1 000 FCFA', { exact: true }).click()
  await page.getByLabel('Votre nom').fill('Aïcha Dossou')
  await page.getByLabel('Votre adresse e-mail').fill('aicha.dossou@example.com')
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  const form = page.locator('[data-tour="formulaire"]')
  await form.scrollIntoViewIfNeeded()
  const f = await form.boundingBox()
  const clip = { x: f.x - PAD, y: f.y - PAD, width: f.width + PAD * 2, height: f.height + PAD * 2 }
  const origin = { x: clip.x, y: clip.y }
  shots.formulaire = {
    src: '/dons/formulaire.webp',
    alt: 'Formulaire de don de LearnIT : montant de 1 000 FCFA choisi, nom et adresse e-mail remplis, bouton « Donner 1 000 FCFA ».',
    width: Math.round(clip.width),
    height: Math.round(clip.height),
    zones: {
      montant: await box(page.locator('[data-tour="montant"]'), origin),
      identite: await box(page.locator('[data-tour="identite"]'), origin),
      bouton: await box(page.locator('[data-tour="bouton"] button'), origin),
    },
  }
  await toWebp(await page.screenshot({ clip }), 'formulaire')
  await page.close()
}

// 2. La vraie page de paiement SasPay.
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, locale: 'fr-FR' })
  await page.goto(checkoutUrl, { waitUntil: 'load' })
  await page.waitForTimeout(5000)
  const methods = page.getByRole('button', { name: /Moov/ })
  const crypto = page.getByRole('button', { name: /Crypto/ })
  const label = page.getByText('Moyen de paiement', { exact: true })
  const a = await label.boundingBox()
  const c = await crypto.boundingBox()
  const m = await methods.boundingBox()
  const phone = await page.getByText('Numéro de téléphone', { exact: true }).boundingBox()
  const pay = await page.getByRole('button', { name: /^Payer/ }).boundingBox()
  shots.saspay = {
    src: '/dons/saspay.webp',
    alt: 'Page de paiement SasPay pour un don de 1 000 XOF : Bénin choisi, opérateurs Moov, MTN et Celtiis avec leurs frais, numéro de téléphone, total à payer et bouton « Payer ».',
    width: 1200,
    height: 750,
    zones: {
      operateur: { x: Math.round(m.x - 8), y: Math.round(a.y - 8), w: Math.round(c.x + c.width - m.x + 16), h: Math.round(c.y + c.height - a.y + 16) },
      payer: { x: Math.round(m.x - 8), y: Math.round(phone.y - 8), w: Math.round(c.x + c.width - m.x + 16), h: Math.round(pay.y + pay.height - phone.y + 16) },
    },
  }
  await toWebp(await page.screenshot(), 'saspay')
  await page.close()
}

// 3. Le retour sur LearnIT, don confirmé (réponse du serveur simulée).
{
  const page = await context.newPage()
  await page.setViewportSize({ width: 1200, height: 750 })
  await page.route('**/functions/v1/donations', (r) =>
    r.request().method() === 'OPTIONS'
      ? r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } })
      : r.fulfill({ json: { status: 'SUCCESS', firstName: 'Aïcha', amount: 1000 }, headers: { 'Access-Control-Allow-Origin': '*' } })
  )
  await page.goto(`${SITE}/dons/merci?don=exemple`, { waitUntil: 'load' })
  await page.getByText('est bien reçu').waitFor()
  await page.waitForTimeout(800)
  const section = page.locator('[data-tour="message"]').locator('xpath=..')
  shots.merci = {
    src: '/dons/merci.webp',
    alt: 'Page « Votre don » de LearnIT : « Merci Aïcha ! Votre don de 1 000 FCFA est bien reçu. »',
    width: 1200,
    height: 750,
    zones: { message: await box(section) },
  }
  await toWebp(await page.screenshot(), 'merci')
  await page.close()
}

writeFileSync('src/components/donate/walkthroughShots.json', `${JSON.stringify(shots, null, 2)}\n`)
console.log(JSON.stringify(shots, null, 1))
await browser.close()
