import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useRef,
  type ComponentType,
  type MutableRefObject,
} from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { ReactLenis } from 'lenis/react'
import Home from './pages/Home'
import NotFoundPage from './pages/NotFoundPage'
import ErrorBoundary from './components/ErrorBoundary'
import Nav from './components/Nav'
import PageTransition from './components/PageTransition'
import WaterCursor from './components/WaterCursor'
import { fetchOpening } from './components/leadership/photos'
import { CommandMenuProvider } from './contexts/CommandMenuContext'
import { notFound, pages } from './data/pages'
import { projectPath, projects } from './data/projects'

type Load = () => Promise<{ default: ComponentType }>

const loadProjects: Load = () => import('./pages/ProjectsPage')
const load: Record<string, Load> = {
  '/experience': () => import('./pages/ExperiencePage'),
  '/leadership': () => import('./pages/LeadershipPage'),
  '/projects': loadProjects,
  // The same page with a project open, so going between them keeps the scene running.
  ...Object.fromEntries(projects.map((p) => [projectPath(p), loadProjects])),
}
const lazyPages = new Map([...new Set(Object.values(load))].map((get) => [get, lazy(get)]))

/** The page the visit starts on, loaded up front so it renders without a loading state. */
const first: { get?: Load; Page?: ComponentType } = {}

// eslint-disable-next-line react-refresh/only-export-components
export async function loadPage(path: string) {
  const get = load[path]
  if (get) Object.assign(first, { get, Page: (await get()).default })
}

function PageLoader() {
  return <div className="min-h-screen bg-canvas" aria-busy="true" />
}

function LoadError() {
  return (
    <main id="main-content" className="with-rail min-h-screen bg-canvas pt-32">
      <div className="px-gutter">
        <h1 className="heading-display text-h3">This page didn't load</h1>
        <p className="mt-4">
          Check your connection, then{' '}
          {/* A full load, since a file that failed once is not asked for again. */}
          <a href="" className="link-inline">
            try again
          </a>
          .
        </p>
      </div>
    </main>
  )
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
    load[pathname]?.().catch(() => {})
    if (pathname === '/leadership') fetchOpening()
  }, [pathname])

  useEffect(() => {
    document.title = (pages.find((p) => p.path === pathname) ?? notFound).title
  }, [pathname])

  // Opening a project is not a page change.
  const page = load[pathname] === loadProjects ? '/projects' : pathname

  // A page that is already here must not wait inside Suspense: on the first visit React would
  // build it a second time, and that fetches every lazy photo at once.
  const here = !load[pathname] || load[pathname] === first.get
  const Wait = here ? Fragment : Suspense

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={page}>
          <ErrorBoundary fallback={<LoadError />}>
            <Wait {...(!here && { fallback: <PageLoader /> })}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                {Object.entries(load).map(([path, get]) => {
                  const Ready = get === first.get ? first.Page! : lazyPages.get(get)!
                  return <Route key={path} path={path} element={<Ready />} />
                })}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
              <FocusHeading navigated={navigated} />
            </Wait>
          </ErrorBoundary>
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
