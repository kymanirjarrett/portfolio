import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIsPresent } from 'motion/react'
import { projectPath, type Project } from '@/data/projects'
import { around } from '@/lib/ribbon'
import { cn } from '@/lib/utils'
import type { Column, NameSpot, RibbonView } from './RibbonScene'

const RibbonScene = lazy(() => import('./RibbonScene'))

/** Coming back to the page returns to the last project. */
let last = 0

interface ProjectRibbonProps {
  projects: Project[]
  /** The project that is open, if any. */
  open: Project | null
  /** Set to where the clicked card's name was, for the sheet's title to fly from. */
  from: MutableRefObject<NameSpot | null>
  /** Set to find where that name will be once the card is back on the ribbon. */
  home: MutableRefObject<() => NameSpot | null>
  /** The sheet's pictures, which the ribbon draws. */
  column: MutableRefObject<Column>
  /** The ribbon can be seen, so the opened card can be the sheet's paper. */
  onDrawn: () => void
}

/**
 * Projects as cards on a bent ribbon, with sand above it and the sea below. The wheel, a
 * drag, and the arrow keys move it. A click on a card opens it, and Enter opens
 * the one in front (see ProjectSheet).
 */
export default function ProjectRibbon({
  projects,
  open,
  from,
  home,
  column,
  onDrawn,
}: ProjectRibbonProps) {
  const opened = open ? projects.indexOf(open) : null
  const page = useRef<HTMLDivElement>(null)
  const view = useRef<RibbonView>({ target: opened ?? last })
  const [ready, setReady] = useState(false)
  const navigate = useNavigate()
  const present = useIsPresent()

  const onLoad = useCallback(() => setReady(true), [])
  // Show it even if a picture never arrives.
  useEffect(() => {
    const late = setTimeout(onLoad, 5000)
    return () => clearTimeout(late)
  }, [onLoad])

  useEffect(() => {
    if (!ready) return
    // By now it has faded in.
    const timer = setTimeout(onDrawn, 600)
    return () => clearTimeout(timer)
  }, [ready, onDrawn])
  useEffect(() => {
    home.current = () => view.current.frontName?.() ?? null
    return () => void (home.current = () => null)
  }, [home])

  const onPick = useCallback(
    (i: number, name: NameSpot | null) => {
      from.current = name
      navigate(projectPath(projects[i]), { state: { fromRibbon: true } })
    },
    [from, navigate, projects]
  )

  useEffect(() => {
    page.current!.inert = opened !== null
    if (opened !== null) last = opened
  }, [opened])

  useEffect(() => {
    if (!present || opened !== null) return
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      // The command menu has its own use for these keys.
      if ((e.target as Element).closest?.('input, [role="dialog"]')) return
      if (e.key === 'Enter') {
        if ((e.target as Element).closest?.('a, button')) return
        const { length } = projects
        onPick(((Math.round(view.current.target) % length) + length) % length, home.current())
        return
      }
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
      if (!step) return
      view.current.target = Math.round(view.current.target) + step
      view.current.wake?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [present, opened, projects, home, onPick])

  function bringUp(i: number) {
    view.current.target = Math.round(
      view.current.target + around(i - view.current.target, projects.length)
    )
    view.current.wake?.()
  }

  return (
    <div
      ref={page}
      data-testid="project-ribbon"
      data-ready={ready || undefined}
      className="relative h-[100svh] overflow-hidden"
    >
      <div aria-hidden="true" className="sea-below enter-fade absolute inset-0" />
      <div className={cn('absolute inset-0', !open && 'below-intro')}>
        <Suspense fallback={null}>
          <RibbonScene
            projects={projects}
            open={opened}
            view={view}
            column={column}
            ready={ready}
            onLoad={onLoad}
            onPick={onPick}
          />
        </Suspense>
      </div>

      {opened === null && <h1 className="sr-only">Things I've built</h1>}
      <div
        className={cn(
          'pointer-events-none absolute right-gutter top-24 transition-opacity duration-300 lg:top-7',
          open && 'opacity-0'
        )}
      >
        <p className="enter-up max-w-[17rem] text-right font-display text-body leading-snug [--delay:400ms]">
          I learn by building.
          <span className="mt-1 block">Here are some of the projects I've worked on!</span>
        </p>
      </div>

      {/* The cards are drawn, not real links, so keyboards and screen readers use these. */}
      <ul
        aria-label="Projects"
        className="pointer-events-none absolute inset-x-0 bottom-8 text-center"
      >
        {projects.map((project, i) => (
          <li key={project.id} className="inline">
            <Link
              to={projectPath(project)}
              state={{ fromRibbon: true }}
              onFocus={() => bringUp(i)}
              onClick={() => (from.current = home.current())}
              data-opens={project.id}
              className="pointer-events-auto sr-only rounded-full bg-canvas px-5 py-2.5 font-display font-semibold focus-visible:not-sr-only focus-visible:inline-block focus-visible:px-5 focus-visible:py-2.5"
            >
              Open {project.shortTitle ?? project.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
