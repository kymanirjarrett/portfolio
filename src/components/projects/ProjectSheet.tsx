import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { usePresence } from 'motion/react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import StackTags from '@/components/StackTags'
import StatusMarker from '@/components/StatusMarker'
import Tooltip from '@/components/Tooltip'
import { projectPath, projects, type Project } from '@/data/projects'
import { projectAt } from '@/lib/wall'
import PictureLoop from './PictureLoop'

/** A rectangle on the screen, in px. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

const OPEN_MS = 820
const CLOSE_MS = 520
const EASE = 'cubic-bezier(0.5, 0, 0.1, 1)'

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

interface ProjectSheetProps {
  project: Project
  /** Plays the motion. Off under reduced motion. */
  animated: boolean
  /** The window it grows out of. Null when the visit starts here. */
  from: { current: Box | null }
  /** Finds the window it shrinks back into. */
  measure: { current: () => Box | null }
}

/**
 * One project over the wall: what it is, how it works, and its pictures. It grows
 * out of the window that was clicked, and shrinks back into it. Each project has
 * its own address, so the back button closes it and a link can point straight at it.
 */
export default function ProjectSheet({ project, animated, from, measure }: ProjectSheetProps) {
  const sheet = useRef<HTMLDivElement>(null)
  const flying = useRef<HTMLImageElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [present, remove] = usePresence()
  const navigate = useNavigate()
  const { state } = useLocation()
  /** The project it opened on. Its pictures are flown in rather than slid in. */
  const [first] = useState(project.id)
  const name = project.shortTitle ?? project.title
  const index = projects.indexOf(project)

  const close = useCallback(() => {
    if (state?.fromWall) navigate(-1)
    else navigate('/projects', { replace: true })
  }, [navigate, state])
  const show = useCallback(
    (step: number) => {
      const next = projects[projectAt(index + step, projects.length)]
      navigate(projectPath(next), { replace: true, state })
    },
    [index, navigate, state]
  )

  // Grow out of the window, with its picture flying to its place in the column.
  useLayoutEffect(() => {
    const box = from.current
    from.current = null
    if (!box || !animated) return
    const el = sheet.current!
    const image = flying.current!
    const own = el.getBoundingClientRect()
    const place = el.querySelector('li > div')!.getBoundingClientRect()
    const timing = { duration: OPEN_MS, easing: EASE }
    const shape = el.animate(
      [{ clipPath: cut(box, own) }, { clipPath: 'inset(0 round 24px 24px 0 0)' }],
      timing
    )
    const flight = image.animate([at(box, own), at(place, own)], timing)
    const fade = image.animate([{ opacity: 1 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], {
      duration: OPEN_MS,
    })
    return () => [shape, flight, fade].forEach((a) => a.cancel())
  }, [animated, from])

  useLayoutEffect(() => {
    if (present) return
    const el = sheet.current!
    const box = animated ? measure.current() : null
    if (!box) {
      // AnimatePresence misses a removal made before it has finished this update.
      const timer = window.setTimeout(remove)
      return () => window.clearTimeout(timer)
    }
    const own = el.getBoundingClientRect()
    const timing = { duration: CLOSE_MS, easing: EASE, fill: 'forwards' as const }
    const shape = el.animate(
      [{ clipPath: 'inset(0 round 24px 24px 0 0)' }, { clipPath: cut(box, own) }],
      timing
    )
    const image = flying.current!
    const hold = image.animate([at(box, own), at(box, own)], timing)
    const fade = image.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }],
      timing
    )
    shape.onfinish = remove
    return () => [shape, hold, fade].forEach((a) => a.cancel())
  }, [present, remove, animated, measure])

  // Everything behind it is out of reach until it closes.
  useEffect(() => {
    if (!present) return
    const nav = document.querySelector<HTMLElement>('#root > header')
    if (nav) nav.inert = true
    return () => {
      if (nav) nav.inert = false
    }
  }, [present])

  // Focus goes to the project, and back to what opened it afterwards.
  const { id } = project
  useEffect(() => {
    title.current!.focus({ preventScroll: true })
    sheet.current!.scrollTop = 0
    return () => {
      requestAnimationFrame(() => {
        if (document.querySelector('[data-project-sheet]')) return
        document.querySelector<HTMLElement>(`[data-opens="${id}"]`)?.focus()
      })
    }
  }, [id])

  useEffect(() => {
    if (!present) return
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      // The command menu can be open on top.
      const dialog = (e.target as Element).closest?.('[role="dialog"]')
      if (dialog && dialog !== sheet.current) return
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') show(-1)
      else if (e.key === 'ArrowRight') show(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [present, close, show])

  const round =
    'grid size-11 place-items-center rounded-full bg-canvas text-ink ring-1 ring-ink/15 transition-colors hover:bg-ink hover:text-canvas'
  return (
    <div
      ref={sheet}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
      data-project-sheet
      data-lenis-prevent
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-canvas lg:inset-x-[clamp(2rem,4.5vw,6rem)] lg:top-5 lg:overflow-hidden lg:rounded-t-panel"
    >
      <div className="grid gap-10 px-gutter pb-16 pt-20 lg:h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-[clamp(2rem,4vw,5rem)] lg:py-0 lg:pl-[clamp(2rem,4vw,5rem)] lg:pr-24">
        <div
          key={id}
          data-scrolls
          className="flex flex-col lg:h-full lg:overflow-y-auto lg:pb-10 lg:pt-[clamp(2rem,6vh,6rem)]"
        >
          <p className="enter-up font-display text-lead font-medium text-muted" style={delay(260)}>
            {project.kind}
          </p>
          <h1
            ref={title}
            id="project-title"
            tabIndex={-1}
            className="enter-up mt-1 font-display text-[clamp(2.5rem,1.6rem+3vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.03em]"
            style={delay(320)}
          >
            {name}
          </h1>
          {project.inDevelopment && (
            <p className="enter-up mt-4" style={delay(380)}>
              <StatusMarker />
            </p>
          )}
          <p className="enter-up mt-5 max-w-[46ch] text-lead leading-normal" style={delay(420)}>
            {project.description}
          </p>
          {(project.liveUrl || project.repoUrl) && (
            <div className="enter-up mt-6 flex flex-wrap gap-3" style={delay(470)}>
              {project.liveUrl && (
                <a
                  className="btn-primary"
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Website
                </a>
              )}
              {project.repoUrl && (
                <a
                  className="btn-quiet"
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Source Code
                </a>
              )}
            </div>
          )}
          <h2 className="enter-up mt-6 font-display font-semibold" style={delay(530)}>
            How it works
          </h2>
          <p className="enter-up mt-1.5 max-w-[58ch] leading-normal text-ink/80" style={delay(570)}>
            {project.how}
          </p>
          <div className="enter-up mt-6" style={delay(630)}>
            <h2 className="font-display font-semibold">Built with</h2>
            <StackTags items={project.stack} label={`${name} stack`} className="mt-2.5" />
          </div>
        </div>
        <PictureLoop
          key={`${id}-pictures`}
          shots={project.shots}
          live={animated}
          arrives={id !== first}
          area={sheet}
        />
      </div>

      <div className="fixed right-4 top-4 lg:absolute lg:right-6 lg:top-6">
        <Tooltip label="Close" align="end">
          <button type="button" aria-label="Close project" onClick={close} className={round}>
            <X size={20} aria-hidden />
          </button>
        </Tooltip>
      </div>
      <div className="flex justify-center gap-3 pb-10 lg:absolute lg:bottom-6 lg:right-6 lg:flex-col lg:pb-0">
        {([-1, 1] as const).map((step) => {
          const next = projects[projectAt(index + step, projects.length)]
          const label = `${step < 0 ? 'Previous' : 'Next'}: ${next.shortTitle ?? next.title}`
          const Arrow = step < 0 ? ArrowLeft : ArrowRight
          return (
            <Tooltip key={step} label={label} align="end">
              <button type="button" aria-label={label} onClick={() => show(step)} className={round}>
                <Arrow size={20} aria-hidden />
              </button>
            </Tooltip>
          )
        })}
      </div>

      {/* Stands in for the window's picture while the sheet opens and closes. */}
      <img
        ref={flying}
        src={project.shots[0].src}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-xl object-cover opacity-0"
      />
    </div>
  )
}

/** Clips the sheet down to a box on the screen. */
const cut = (box: Box, own: DOMRect) =>
  `inset(${box.y - own.y}px ${own.right - box.x - box.width}px ${own.bottom - box.y - box.height}px ${box.x - own.x}px round 12px)`

/** Puts the flying picture over a box on the screen. */
const at = (box: Box, own: DOMRect) => ({
  transform: `translate(${box.x - own.x}px, ${box.y - own.y}px)`,
  width: `${box.width}px`,
  height: `${box.height}px`,
})
