// Last step of `npm run build`: writes every page to dist/ as finished HTML, so
// crawlers that do not run JavaScript can read it. The browser then hydrates it.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

process.env.NODE_ENV = 'production'
const { headFor, llmsTxt, notFound, pages, render, sitemap } = await import(
  '../node_modules/.prerender/entry-server.js'
)

const dist = new URL('../dist/', import.meta.url)
const template = await readFile(new URL('index.html', dist), 'utf8')
for (const slot of ['<title>Kymani Jarrett</title>', '<div id="root"></div>'])
  if (!template.includes(slot)) throw new Error(`index.html has lost its ${slot}`)

for (const page of [...pages, notFound]) {
  const body = await render(page.path)
  const headings = body.match(/<h1[\s>]/g)?.length ?? 0
  if (headings !== 1) throw new Error(`${page.path} has ${headings} <h1> elements, expected 1`)

  const file = new URL(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, dist)
  await mkdir(dirname(file.pathname), { recursive: true })
  await writeFile(
    file,
    template
      .replace('<title>Kymani Jarrett</title>', () => headFor(page))
      .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  )
  console.log(`prerendered ${page.path}`)
}

await writeFile(new URL('sitemap.xml', dist), sitemap)
await writeFile(new URL('llms.txt', dist), llmsTxt)
