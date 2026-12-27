import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIsPresent } from 'motion/react'
import type { Project } from '@/data/projects'
import { cn } from '@/lib/utils'
import { nearestPlace, projectAt } from '@/lib/wall'
import type { WallView } from './WallScene'

const WallScene = lazy(() => import('./WallScene'))

/** Coming back from a case study returns to its window. */
let lastFront = 0

// The windows are drawn, not real links, so keyboards and screen readers use this one.
const linkClass =
  'pointer-events-auto sr-only font-semibold underline underline-offset-4 focus:not-sr-only focus-visible:outline-white'

/** The best place to read more: the case study, then the live site, then the code. */
function MoreLink({ project, onOpen }: { project: Project; onOpen: (e: MouseEvent) => void }) {
  if (project.caseStudy)
    return (
      <Link to={project.caseStudy} onClick={onOpen} className={linkClass}>
        Read the case study
      </Link>
    )
  const href = project.liveUrl ?? project.repoUrl
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {project.liveUrl ? 'Visit the live site' : 'View the source'}
    </a>
  )
}

/**
 * Projects as windows on a round wall over the sea. A click on a name turns the
 * wall to that project, and the arrow keys step through them. A
 * click on a window flies into it and on to its case
 * study. Without one, the front window opens the live site or the code instead.
 */
export default function ProjectWall({ projects }: { projects: Project[] }) {
  const view = useRef<WallView>({ target: lastFront, opening: false })
  const [images] = useState(() => projects.map((p) => p.preview))
  const [opens] = useState(() =>
    projects.map((p) => Boolean(p.caseStudy ?? p.liveUrl ?? p.repoUrl))
  )
  const [front, setFront] = useState(lastFront)
  const [opening, setOpening] = useState(false)
  const [ready, setReady] = useState(false)
  const navigate = useNavigate()
  const present = useIsPresent()
  const project = projects[front]

  const onLoad = useCallback(() => setReady(true), [])
  // The names wait for the wall, but not forever if it fails to load.
  useEffect(() => {
    const late = setTimeout(onLoad, 5000)
    return () => clearTimeout(late)
  }, [onLoad])

  const onFront = useCallback((i: number) => setFront((lastFront = i)), [])
  const turnTo = (i: number) => {
    if (view.current.opening) return
    view.current.target = nearestPlace(view.current.target, i, projects.length)
  }
  const onPick = useCallback(
    (place: number) => {
      if (view.current.opening) return
      const wasFront = view.current.target === place
      view.current.target = place
      const { caseStudy, liveUrl, repoUrl } = projects[projectAt(place, projects.length)]
      if (!caseStudy) {
        const href = liveUrl ?? repoUrl
        if (wasFront && href) window.open(href, '_blank', 'noopener')
        return
      }
      view.current.opening = true
      setOpening(true)
    },
    [projects]
  )
  const onArrive = useCallback(() => {
    const { caseStudy } = projects[projectAt(view.current.target, projects.length)]
    navigate(caseStudy!)
  }, [navigate, projects])

  // Going straight back revives this page with a window still open.
  useEffect(() => {
    if (!present) return
    view.current.opening = false
    setOpening(false)
  }, [present])

  useEffect(() => {
    if (!present) return
    function onKey(e: KeyboardEvent) {
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
      if (!step || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      // The command menu has its own use for these keys.
      if ((e.target as Element).closest?.('input, [role="dialog"]')) return
      if (view.current.opening) return
      view.current.target = Math.round(view.current.target) + step
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [present])

  function openFront(e: MouseEvent) {
    // Leave "open in a new tab" to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onPick(nearestPlace(view.current.target, front, projects.length))
  }

  const overlay = cn('transition-opacity duration-300', opening && 'opacity-0')
  return (
    <main
      id="main-content"
      data-testid="project-wall"
      className="relative h-[100svh] overflow-hidden bg-canvas"
    >
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <WallScene
            images={images}
            opens={opens}
            view={view}
            ready={ready}
            onLoad={onLoad}
            onFront={onFront}
            onPick={onPick}
            onArrive={onArrive}
          />
        </Suspense>
      </div>

      {/* Sea haze behind the page links, so they stay readable over a window. */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute left-0 top-0 hidden h-72 w-96 bg-[radial-gradient(farthest-side_at_0_0,theme(colors.canvas)_60%,transparent)] lg:block',
          overlay
        )}
      />

      <h1 className="sr-only">Things I've built</h1>
      <div className={cn('pointer-events-none absolute right-gutter top-24 lg:top-7', overlay)}>
        <p className="enter-up max-w-[17rem] text-right font-display text-body leading-snug [--delay:400ms]">
          I learn by building.
          <span className="mt-1 block text-muted">
            Here are some of the projects I've worked on!
          </span>
        </p>
      </div>

      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#03425F]/80 to-transparent px-4 pb-4 pt-20 text-center font-display text-white lg:pb-6',
          overlay,
          ready ? 'enter-fade' : 'invisible'
        )}
      >
        <ul
          aria-label="Projects"
          className="flex flex-wrap items-center justify-center gap-x-6 lg:gap-x-10"
        >
          {projects.map(({ id, title, shortTitle }, i) => (
            <li
              key={id}
              className={cn(ready && 'enter-up')}
              style={{ '--delay': `${300 + i * 90}ms` } as CSSProperties}
            >
              <button
                type="button"
                onClick={() => turnTo(i)}
                aria-current={front === i ? 'true' : undefined}
                className={cn(
                  'pointer-events-auto min-h-11 text-lead font-semibold decoration-2 underline-offset-8 transition-opacity hover:opacity-100 focus-visible:outline-white',
                  front === i ? 'underline' : 'opacity-80'
                )}
              >
                {shortTitle ?? title}
              </button>
            </li>
          ))}
        </ul>
        <div
          aria-live="polite"
          className={cn(
            'flex min-h-11 flex-wrap items-center justify-center gap-x-4 text-small [--delay:800ms] lg:text-body',
            ready && 'enter-up'
          )}
        >
          <p>{project.kind}</p>
          <MoreLink project={project} onOpen={openFront} />
        </div>
      </div>
    </main>
  )
}
