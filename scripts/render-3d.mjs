/**
 * Génère les images fixes des objets 3D : public/3d/<objet>-<thème>.webp
 * À relancer après toute modification de src/three : npm run render:3d
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const server = await createServer({ server: { port: 5188 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
await page.goto('http://localhost:5188/robots.txt')
mkdirSync('public/3d', { recursive: true })

const names = await page.evaluate(async () => (await import('/src/three/objects.js')).OBJECT_NAMES)
const only = process.argv.slice(2)
for (const name of names.filter((n) => !only.length || only.includes(n))) {
  for (const theme of ['light', 'dark']) {
    const data = await page.evaluate(async ([name, theme]) => {
      const { createStage } = await import('/src/three/stage.js')
      const wide = name === 'desk'
      const [w, h] = wide ? [1200, 900] : [560, 480]
      const canvas = document.createElement('canvas')
      const stage = createStage(canvas, { name, theme, wide })
      stage.resize(w, h, 1)
      const url = canvas.toDataURL('image/webp', 0.86)
      stage.dispose()
      return url
    }, [name, theme])
    const file = Buffer.from(data.split(',')[1], 'base64')
    writeFileSync(`public/3d/${name}-${theme}.webp`, file)
    console.log(`${name}-${theme}`, `${Math.round(file.length / 1024)} Ko`)
  }
}
await browser.close()
await server.close()
process.exit(0)
