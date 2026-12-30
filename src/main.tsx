import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
// Self-hosted variable fonts: Space Grotesk for everything, JetBrains Mono for tiny labels.
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
import 'lenis/dist/lenis.css'
import './index.css'
import App, { loadPage } from './App'
import { savesData } from './lib/utils'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Builds ship prerendered pages. The dev server ships an empty root.
if (root.firstElementChild) {
  // If the page's code fails to load, App's own lazy import tries again.
  loadPage(window.location.pathname)
    .catch(() => {})
    .then(() => hydrateRoot(root, app))
} else createRoot(root).render(app)

/**
 * Downloads the code of the other pages and scenes (listed by scripts/prerender.mjs), so opening
 * them later is quick. It is only stored: running it now could make this page stutter. Safari
 * ignores <link rel="prefetch">, so this uses fetch.
 */
async function fetchRest() {
  const list = document.querySelector<HTMLMetaElement>('meta[name="later"]')?.content
  if (!list || savesData()) return
  for (const file of list.split(' ')) {
    await fetch(file, { priority: 'low' })
      .then((response) => response.arrayBuffer())
      .catch(() => {})
  }
}
window.addEventListener('load', () => void fetchRest())
