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
import { ArrowLeft, ArrowRight } from 'lucide-react'
import StackTags from '@/components/StackTags'
import StatusMarker from '@/components/StatusMarker'
import Tooltip from '@/components/Tooltip'
import { projectPath, projects, type Project } from '@/data/projects'
import { cn } from '@/lib/utils'
import PictureLoop from './PictureLoop'
import type { NameSpot } from './RibbonScene'
import RisingLines from './RisingLines'
import TideButton from './TideButton'

/** The ribbon scene takes this long to fold the sheet back into a card. */
const CLOSE_MS = 600

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

interface ProjectSheetProps {
  project: Project
  /** Plays the motion. Off under reduced motion. */
  animated: boolean
  /** The ribbon draws the paper. Without it the sheet has its own. */
  drawn: boolean
  /** The name on the card that was clicked. Null when the visit starts here. */
  from: { current: NameSpot | null }
  /** Finds that name again on the way back. */
  home: { current: () => NameSpot | null }
}

/**
 * One project: what it is, how it works, and its pictures. The card that was
 * clicked straightens out into the paper behind it (see RibbonScene), and its
 * name flies up to become the title. Each project has its own address, so the
 * back button closes it and a link can point straight at it.
 */
export default function ProjectSheet({ project, animated, drawn, from, home }: ProjectSheetProps) {
  const { id } = project
  const sheet = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [present, remove] = usePresence()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [start] = useState(() => ({ id, name: from.current }))
  const flies = animated && id === start.id && start.name !== null
  // A visit that starts here shows everything at once.
  const enters = animated && (id !== start.id || start.name !== null)
  /** Opening waits for the card to flatten. Stepping between projects does not. */
  const wait = flies ? 330 : 120
  const enter = enters ? 'enter-up' : ''
  const index = projects.indexOf(project)
  const beside = (step: number) => projects[(index + step + projects.length) % projects.length]

  const close = useCallback(() => {
    if (state?.fromRibbon) navigate(-1)
    else navigate('/projects', { replace: true })
  }, [navigate, state])
  const show = useCallback(
    (step: number) => {
      const next = projects[(index + step + projects.length) % projects.length]
      navigate(projectPath(next), { replace: true, state })
    },
    [index, navigate, state]
  )

  useLayoutEffect(() => {
    const { name } = start
    from.current = null
    if (!name || !animated) return
    return fly(title.current!, name, {
      duration: 620,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    })
  }, [start, animated, from])

  useLayoutEffect(() => {
    if (present) return
    const name = animated && drawn ? home.current() : null
    // AnimatePresence misses a removal made before it has finished this update.
    const timer = window.setTimeout(remove, name ? CLOSE_MS : 0)
    if (!name) return () => window.clearTimeout(timer)
    const fades = [...sheet.current!.querySelectorAll('[data-fades]')].map((el) =>
      el.animate({ opacity: 0 }, { duration: 160, fill: 'forwards' })
    )
    const land = fly(title.current!, name, {
      duration: CLOSE_MS,
      easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      direction: 'reverse',
      fill: 'forwards',
    })
    return () => {
      window.clearTimeout(timer)
      fades.forEach((a) => a.cancel())
      land()
    }
  }, [present, remove, animated, drawn, home])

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

  return (
    <div
      ref={sheet}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
      data-project-sheet
      data-lenis-prevent
      className={cn(
        'fixed inset-0 z-50 overflow-y-auto overscroll-contain lg:inset-x-[clamp(2.5rem,4.5vw,6rem)] lg:inset-y-4 lg:overflow-hidden lg:rounded-panel',
        !drawn && 'bg-paper',
        !present && 'pointer-events-none'
      )}
    >
      <div className="grid gap-10 px-gutter pb-16 pt-20 lg:h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-[clamp(2rem,4vw,5rem)] lg:py-0 lg:pl-[clamp(1.75rem,2.6vw,3.5rem)] lg:pr-[5.75rem]">
        <div
          key={id}
          data-scrolls
          className="flex flex-col gap-8 lg:h-full lg:overflow-y-auto lg:py-[clamp(1.5rem,2.6vw,3rem)]"
        >
          <div>
            <h1
              ref={title}
              id="project-title"
              tabIndex={-1}
              className={cn(
                'w-fit origin-top-left font-display text-[clamp(2.5rem,1.6rem+2.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.03em]',
                !flies && enter
              )}
            >
              {project.shortTitle ?? project.title}
            </h1>
            <div data-fades>
              {project.inDevelopment && (
                <p className={cn('mt-4', enter)} style={delay(wait)}>
                  <StatusMarker />
                </p>
              )}
              <RisingLines
                text={project.description}
                delay={enters ? wait : null}
                className="mt-5 max-w-[42ch] text-lead leading-snug"
              />
              {(project.liveUrl || project.repoUrl) && (
                <div className={cn('mt-6 flex flex-wrap gap-3', enter)} style={delay(wait + 300)}>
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
            </div>
          </div>
          {/* Sits at the foot of the sheet, with the empty space above it. */}
          <div data-fades className="lg:mt-auto">
            <h2 className={cn('font-display font-semibold', enter)} style={delay(wait + 220)}>
              How it works
            </h2>
            <RisingLines
              text={project.how}
              delay={enters ? wait + 260 : null}
              className="mt-1.5 max-w-[58ch] leading-normal text-ink/80"
            />
            <div className={cn('mt-5', enter)} style={delay(wait + 420)}>
              <StackTags items={project.stack} label="Built with" />
            </div>
          </div>
        </div>
        <div
          key={`${id}-pictures`}
          data-fades
          className={cn('min-h-0', enters && 'enter-pictures')}
          style={delay(flies ? 180 : 60)}
        >
          <PictureLoop shots={project.shots} live={animated} area={sheet} />
        </div>
      </div>

      <div data-fades className="fixed right-4 top-4 z-10 lg:absolute lg:right-6 lg:top-6">
        <div className={enter} style={delay(wait + 380)}>
          <TideButton label="Close project" onClick={close} />
        </div>
      </div>

      {/* The neighbours show at both sides on large screens, and are buttons there. */}
      <div data-fades className="flex justify-center gap-3 pb-10">
        {([-1, 1] as const).map((step) => {
          const next = beside(step)
          const label = `${step < 0 ? 'Previous' : 'Next'}: ${next.shortTitle ?? next.title}`
          const Arrow = step < 0 ? ArrowLeft : ArrowRight
          return (
            <Tooltip
              key={step}
              label={label}
              align={step < 0 ? 'start' : 'end'}
              className={cn(
                'lg:!fixed lg:top-1/2 lg:w-[clamp(2.5rem,4.5vw,6rem)] lg:-translate-y-1/2 lg:justify-center',
                step < 0 ? 'lg:left-0' : 'lg:right-0'
              )}
            >
              <button
                type="button"
                aria-label={label}
                onClick={() => show(step)}
                className="group grid size-11 place-items-center rounded-full text-ink ring-1 ring-ink/15 lg:h-[70vh] lg:w-full lg:rounded-none lg:ring-0"
              >
                <Arrow
                  size={20}
                  aria-hidden
                  className={cn(
                    'transition-transform duration-300 ease-out-expo',
                    step < 0 ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                  )}
                />
              </button>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}

/** Moves the title between the name on the card and its own place. Returns a way to stop it. */
function fly(title: HTMLElement, name: NameSpot, timing: KeyframeAnimationOptions) {
  const own = title.getBoundingClientRect()
  const size = parseFloat(getComputedStyle(title).fontSize)
  // The text's baseline sits 0.836 of its size below the top of the heading.
  const y = name.y - 0.836 * name.size - own.y
  const flight = title.animate(
    [
      {
        transform: `translate(${name.x - own.x}px, ${y}px) scale(${name.size / size})`,
        color: '#fff',
      },
      { color: '#1F2A24', offset: 0.45 },
      { transform: 'none', color: '#1F2A24' },
    ],
    timing
  )
  // On its way it leaves the column, which would cut it off.
  const column = title.closest<HTMLElement>('[data-scrolls]')!
  column.style.overflow = 'visible'
  const free = () => (column.style.overflow = '')
  if (timing.fill !== 'forwards') flight.onfinish = free
  return () => {
    flight.cancel()
    free()
  }
}
