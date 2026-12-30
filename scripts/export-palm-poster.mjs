// Renders the palm's resting pose, without the name blocks, and saves it as
// public/palm-poster.webp: shown while the scene loads and when WebGL is unavailable.
//
// Usage: npm run build && npm run preview -- --port 4173
//        node scripts/export-palm-poster.mjs [baseURL]
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const baseURL = process.argv[2] ?? 'http://localhost:4173'
const out = new URL('../public/palm-poster.webp', import.meta.url)

const browser = await chromium.launch()
// Reduced motion freezes the palm in its resting pose (no sway, no lean).
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
})
// three.js announces every scene to this object, meant for its browser devtools.
// Leaving the name out here means the page needs no special mode for the export.
await page.addInitScript(() => {
  globalThis.__THREE_DEVTOOLS__ = new EventTarget()
  globalThis.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
    if (!detail.isScene) return
    detail.onBeforeRender = () =>
      detail.traverse((o) => {
        if (o.isInstancedMesh) o.visible = false
      })
  })
})
await page.goto(baseURL, { waitUntil: 'networkidle' })
await page.waitForSelector('#main-content canvas')
// Transparent page, nothing but the canvas, so the image has an alpha channel.
await page.addStyleTag({
  content: `html, body, main { background: transparent !important; }
            header, h1, section, img, [role="button"], main [aria-hidden]:not(:has(canvas), canvas) { visibility: hidden !important; }`,
})
// A new size makes the still scene draw again.
await page.setViewportSize({ width: 1441, height: 900 })
await page.waitForTimeout(4000)

const box = await page.locator('#main-content canvas').boundingBox()
if (!box) throw new Error('Scene not found')
const width = Math.round(box.height * 1.2)
const png = await page.screenshot({
  clip: { x: box.x + (box.width - width) / 2, y: box.y, width, height: box.height },
  omitBackground: true,
})

// Encode to WebP with the browser's own encoder: no image dependency needed.
const webp = await page.evaluate(async (b64) => {
  const img = new Image()
  img.src = `data:image/png;base64,${b64}`
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  canvas.getContext('2d').drawImage(img, 0, 0)
  return canvas.toDataURL('image/webp', 0.8).split(',')[1]
}, png.toString('base64'))

await writeFile(out, Buffer.from(webp, 'base64'))
console.log(`Wrote ${out.pathname} (${Math.round((webp.length * 3) / 4 / 1024)} KB)`)
await browser.close()
