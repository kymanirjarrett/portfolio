import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
// Self-hosted variable fonts: Space Grotesk for everything, JetBrains Mono for tiny labels.
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/jetbrains-mono'
import 'lenis/dist/lenis.css'
import './index.css'
import App, { loadPage } from './App'
import { recover } from './lib/recover'

// Vite's signal that a code file did not load.
window.addEventListener('vite:preloadError', () => void recover())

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
