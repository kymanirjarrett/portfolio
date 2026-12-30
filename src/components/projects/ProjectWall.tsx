import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type MutableRefObject,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIsPresent } from 'motion/react'
import { projectPath, type Project } from '@/data/projects'
import { cn } from '@/lib/utils'
import { nearestPlace, projectAt } from '@/lib/wall'
import type { Box } from './ProjectSheet'
import type { WallView } from './WallScene'

const WallScene = lazy(() => import('./WallScene'))

/** Coming back to the page returns to the last window. */
let lastFront = 0
/** Long enough for a project to cover the wall, or for the wall to turn to the next one. */
const COVERED_MS = 1500

interface ProjectWallProps {
  projects: Project[]
  /** The project that covers the wall, if any. */
  open: Project | null
  /** Set to where the clicked window was, for the project to grow from. */
  from: MutableRefObject<Box | null>
  /** Set to a function that finds the front window, for the project to shrink to. */
  measure: MutableRefObject<() => Box | null>
}

/**
 * Projects as windows on a round wall over the sea. A click on a name turns the
 * wall to that project, and the arrow keys step through them. A
 * click on a window opens its project in a sheet (see ProjectSheet).
 */
export default function ProjectWall({ projects, open, from, measure }: ProjectWallProps) {
  const view = useRef<WallView>({
    target: open ? projects.indexOf(open) : lastFront,
    opening: false,
  })
  const [images] = useState(() => projects.map((p) => p.shots[0].src))
  const openRef = useRef(open)
  const wall = useRef<HTMLDivElement>(null)
  const [front, setFront] = useState(lastFront)
  const [paused, setPaused] = useState(false)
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
      view.current.target = place
      view.current.opening = true
    },
    [view]
  )
  const onArrive = useCallback(() => {
    // Already open when the visit started on a project.
    if (openRef.current) return
    from.current = view.current.box?.() ?? null
    const picked = projects[projectAt(view.current.target, projects.length)]
    navigate(projectPath(picked), { state: { fromWall: true } })
  }, [navigate, projects, from])

  // The wall follows the open project, so closing it lands on the right window.
  useEffect(() => {
    openRef.current = open
    wall.current!.inert = Boolean(open)
    view.current.opening = Boolean(open)
    if (!open) return
    const place = nearestPlace(view.current.target, projects.indexOf(open), projects.length)
    view.current.target = place
  }, [open, projects])

  // The water rests once a project has covered it, and wakes to turn to the next one.
  useEffect(() => {
    setPaused(false)
    if (!open || !ready) return
    const timer = setTimeout(() => setPaused(true), COVERED_MS)
    return () => clearTimeout(timer)
  }, [open, ready])

  // Where the project shrinks back to when it closes.
  useEffect(() => {
    measure.current = () => view.current.box?.() ?? null
  }, [measure])

  useEffect(() => {
    if (!present || open) return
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
  }, [present, open])

  function openFront(e: MouseEvent) {
    // Leave "open in a new tab" to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onPick(nearestPlace(view.current.target, front, projects.length))
  }

  return (
    <div
      data-testid="project-wall"
      ref={wall}
      className="relative h-[100svh] overflow-hidden bg-canvas"
    >
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <WallScene
            images={images}
            view={view}
            ready={ready}
            paused={paused}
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
        className="pointer-events-none absolute left-0 top-0 hidden h-72 w-96 bg-[radial-gradient(farthest-side_at_0_0,theme(colors.canvas)_60%,transparent)] lg:block"
      />

      {!open && <h1 className="sr-only">Things I've built</h1>}
      <div
        className={cn(
          'pointer-events-none absolute right-gutter top-24 transition-opacity duration-300 lg:top-7',
          open && 'opacity-0'
        )}
      >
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
          {/* The windows are drawn, not real links, so keyboards and screen readers use this one. */}
          <Link
            to={projectPath(project)}
            onClick={openFront}
            data-opens={project.id}
            className="pointer-events-auto sr-only font-semibold underline underline-offset-4 focus:not-sr-only focus-visible:outline-white"
          >
            Open {project.shortTitle ?? project.title}
          </Link>
        </div>
      </div>
    </div>
  )
}
