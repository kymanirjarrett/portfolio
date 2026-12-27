import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App, { loadPage } from './App'

export { notFound, pages } from './data/pages'
export { headFor, llmsTxt, sitemap } from './lib/seo'

/** Renders one route to HTML. Used by scripts/prerender.mjs at build time. */
export async function render(path: string): Promise<string> {
  await loadPage(path)
  return renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>
  )
}
