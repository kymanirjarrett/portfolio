import { lazy, Suspense, useEffect, useRef, type ComponentType, type MutableRefObject } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { ReactLenis } from 'lenis/react'
import Home from './pages/Home'
import NotFoundPage from './pages/NotFoundPage'
import Nav from './components/Nav'
import PageTransition from './components/PageTransition'
import WaterCursor from './components/WaterCursor'
import { CommandMenuProvider } from './contexts/CommandMenuContext'
import { notFound, pages } from './data/pages'

const caseStudy = () => import('./pages/CaseStudyPage')
const load = {
  '/projects/vigil': caseStudy,
  '/projects/clausify': caseStudy,
  '/projects/waypoint': caseStudy,
  '/projects/subspot': caseStudy,
  '/projects/bearcat-buddies': caseStudy,
  '/experience': () => import('./pages/ExperiencePage'),
  '/leadership': () => import('./pages/LeadershipPage'),
  '/projects': () => import('./pages/ProjectsPage'),
}
type LazyPath = keyof typeof load
const lazyPages = Object.entries(load).map(([path, get]) => ({ path, Page: lazy(get) }))

/** The page the visit starts on, loaded up front so it renders without a loading state. */
const first: { path?: string; Page?: ComponentType } = {}

// eslint-disable-next-line react-refresh/only-export-components
export async function loadPage(path: string) {
  const page = await load[path as LazyPath]?.()
  if (page) Object.assign(first, { path, Page: page.default })
}

function PageLoader() {
  return <div className="min-h-screen bg-canvas" aria-busy="true" />
}

/**
 * Moves focus to the page's main heading, so screen readers announce the new page
 * and Tab carries on from its top. Sits inside Suspense, so it waits for the page.
 * The first page is left alone: browsers already announce a fresh load.
 */
function FocusHeading({ navigated }: { navigated: MutableRefObject<boolean> }) {
  useEffect(() => {
    if (navigated.current) {
      const heading = document.querySelector<HTMLElement>('main h1')
      if (heading) {
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
      }
    }
    navigated.current = true
  }, [navigated])
  return null
}

function Pages() {
  const navigated = useRef(false)
  const location = useLocation()
  const { pathname } = location

  // Every page opens at the top, and going back must not move the page that is leaving.
  useEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  // Fetch the next page while the current one plays out.
  useEffect(() => {
    load[pathname as LazyPath]?.().catch(() => {})
  }, [pathname])

  useEffect(() => {
    document.title = (pages.find((p) => p.path === pathname) ?? notFound).title
  }, [pathname])

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={pathname}>
          <Suspense fallback={<PageLoader />}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              {lazyPages.map(({ path, Page }) => {
                const Ready = path === first.path ? first.Page! : Page
                return <Route key={path} path={path} element={<Ready />} />
              })}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <FocusHeading navigated={navigated} />
          </Suspense>
        </PageTransition>
      </AnimatePresence>
      {/* Reading pages only: on the homepage the pointer already plays with the name. */}
      {pathname !== '/' && <WaterCursor />}
    </>
  )
}

export default function App() {
  return (
    // Lenis smooths wheel scrolling but keeps native scroll, so position: sticky
    // and Motion's useScroll keep working. It turns itself off under
    // prefers-reduced-motion (respectReducedMotion defaults to true).
    <ReactLenis root options={{ autoRaf: true }}>
      <CommandMenuProvider>
        <a
          href="#main-content"
          className="sr-only z-50 rounded-full bg-ink px-5 py-2.5 font-display font-semibold text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Nav />
        <Pages />
      </CommandMenuProvider>
    </ReactLenis>
  )
}
