import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLenis } from 'lenis/react'
import { buildTimeline, clamp, GAP, mix, smooth, spiralAt, type StopTimes } from '@/lib/spiral'
import { cn } from '@/lib/utils'
import { CARD_H, CARD_W, FLAT_AT } from './cardSize'
import type { SpiralView } from './SpiralScene'
import StopContent, { CARD_PADDING, LOGO_SIZE, type ExperienceStop } from './StopContent'

const SpiralScene = lazy(() => import('./SpiralScene'))

const NAV_HEIGHT = 64
const WIDE = 900

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Layout {
  width: number
  height: number
  centerX: number
  centerY: number
  unit: number
  times: StopTimes[]
  boxes: Box[]
}

const part = (plate: HTMLElement, name: string) =>
  plate.querySelector<HTMLElement>(`[data-part="${name}"]`)!

/**
 * Pins one screen and turns the spiral as the page scrolls. When a stop reaches
 * the front its 3D card flattens, an HTML card of the same size takes its place
 * and grows into the description, and the same plays backwards on the way out.
 *
 * Styles are written straight to the elements: a React render on every scroll
 * event would cost far more than the few properties that change.
 */
export default function CardSpiral({ stops }: { stops: ExperienceStop[] }) {
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const plates = useRef<(HTMLElement | null)[]>([])
  const layout = useRef<Layout | null>(null)
  const view = useRef<SpiralView | null>(null)
  const requestFrame = useRef<(() => void) | null>(null)
  const [active, setActive] = useState(0)
  const lenis = useLenis()
  const logos = useMemo(() => stops.map((s) => s.logo), [stops])

  const draw = useCallback(() => {
    const l = layout.current
    if (!l) return
    const scroll = Math.max(0, -trackRef.current!.getBoundingClientRect().top)
    const state = spiralAt(l.times, scroll, l.height)
    const { intro, open, pan, position } = state

    titleRef.current!.style.transform = `translateY(${-intro * l.height * 0.5}px)`
    titleRef.current!.style.opacity = String(1 - clamp(intro * 1.8))
    navRef.current!.style.opacity = String(clamp(intro * 2 - 1))
    navRef.current!.style.pointerEvents = intro > 0.5 ? 'auto' : 'none'

    plates.current.forEach((plate, i) => {
      if (!plate) return
      const taken = open[i] > FLAT_AT
      plate.style.opacity = taken ? '1' : '0'
      plate.style.pointerEvents = taken ? 'auto' : 'none'
      if (!taken) return
      const grow = smooth((open[i] - FLAT_AT) / (1 - FLAT_AT))
      const box = l.boxes[i]
      const w0 = CARD_W * l.unit
      const h0 = CARD_H * l.unit
      const logo0 = h0 * 0.5
      const x = mix(l.centerX - w0 / 2, box.x, grow)
      const y = mix(l.centerY - h0 / 2, box.y, grow)
      plate.style.transform = `translate(${x}px, ${y}px)`
      plate.style.width = `${mix(w0, box.w, grow)}px`
      plate.style.height = `${mix(h0, box.h, grow)}px`
      plate.style.borderRadius = `${20 * grow}px`
      const logoX = mix((w0 - logo0) / 2, CARD_PADDING, grow)
      const logoY = mix((h0 - logo0) / 2, CARD_PADDING, grow)
      const logoScale = mix(logo0, LOGO_SIZE, grow) / LOGO_SIZE
      part(plate, 'logo').style.transform = `translate(${logoX}px, ${logoY}px) scale(${logoScale})`
      part(plate, 'content').style.opacity = String(clamp((grow - 0.55) / 0.4))
      part(plate, 'pan').style.transform = `translateY(${-pan[i]}px)`
    })

    setActive(clamp(Math.round(position / GAP), 0, l.times.length - 1))
    view.current = { state, ...l }
    requestFrame.current?.()
  }, [])

  const measure = useCallback(() => {
    const { clientWidth: width, clientHeight: height } = stageRef.current!
    const wide = width >= WIDE
    const centerX = wide ? width * 0.62 : width / 2
    const centerY = (height + NAV_HEIGHT) / 2
    // Wide screens keep a margin right of the list; phones leave room for the dots.
    const w = wide ? Math.min(660, width * 0.54) : width - 62
    const maxH = height - NAV_HEIGHT - (wide ? 48 : 32)
    const boxes: Box[] = []
    const overflows = plates.current.map((plate) => {
      const content = part(plate!, 'content')
      const windowEl = part(plate!, 'window')
      content.style.width = `${w}px`
      windowEl.style.height = 'auto'
      const full = content.offsetHeight
      const h = Math.min(full, maxH)
      const overflow = full - h
      if (overflow > 0) windowEl.style.height = `${windowEl.offsetHeight - overflow}px`
      boxes.push({ x: wide ? centerX - w / 2 : 16, y: centerY - h / 2, w, h })
      return overflow
    })
    const times = buildTimeline(overflows, height)
    const unit = Math.min((height - NAV_HEIGHT) / 3.3, width / 2.1)
    layout.current = { width, height, centerX, centerY, unit, times, boxes }
    trackRef.current!.style.height = `${times[times.length - 1].closing + height}px`
    draw()
  }, [draw])

  useLayoutEffect(() => {
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stageRef.current!)
    window.addEventListener('scroll', draw, { passive: true })
    // Late web fonts change how tall the cards are.
    document.fonts?.ready.then(() => stageRef.current && measure())
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', draw)
    }
  }, [draw, measure])

  // Lenis caches the page height, which measure() has just changed.
  useEffect(() => lenis?.resize(), [lenis])

  function goTo(i: number) {
    const top = trackRef.current!.getBoundingClientRect().top + window.scrollY
    const y = top + layout.current!.times[i].opened + 2
    if (lenis) lenis.scrollTo(y, { duration: 1.6 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  return (
    <main ref={trackRef} id="main-content" data-testid="card-spiral" className="relative bg-canvas">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <h1
          ref={titleRef}
          className="absolute inset-x-0 bottom-[2vh] whitespace-nowrap text-center font-display text-[18.5vw] font-medium leading-none tracking-[-0.05em]"
        >
          Experience
        </h1>

        <Suspense fallback={null}>
          <SpiralScene logos={logos} view={view} requestFrame={requestFrame} />
        </Suspense>

        {stops.map((stop, i) => (
          <article
            key={stop.id}
            ref={(el) => {
              plates.current[i] = el
            }}
            aria-labelledby={`stop-${stop.id}`}
            // Tabbing to a link in a folded card opens that card.
            onFocus={() => active !== i && goTo(i)}
            className="absolute left-0 top-0 overflow-hidden bg-white opacity-0 shadow-[0_18px_50px_rgb(31_42_36/0.16)]"
          >
            <StopContent stop={stop} />
            <img
              data-part="logo"
              src={stop.logo}
              alt=""
              className="absolute left-0 top-0 size-16 origin-top-left object-contain"
            />
          </article>
        ))}

        <nav
          ref={navRef}
          aria-label="Experience stops"
          className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 focus-within:!opacity-100 min-[900px]:left-gutter min-[900px]:right-auto"
        >
          <ul>
            {stops.map((stop, i) => (
              <li key={stop.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={active === i ? 'step' : undefined}
                  className={cn(
                    'grid min-h-11 w-11 place-items-center transition-[transform,color] duration-200 ease-out-expo min-[900px]:w-auto min-[900px]:place-items-center min-[900px]:text-left',
                    active === i
                      ? 'font-semibold text-ink min-[900px]:translate-x-3.5'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  <span className="sr-only min-[900px]:not-sr-only">{stop.name}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2.5 rounded-full border-2 border-ink min-[900px]:hidden',
                      active === i && 'bg-ink'
                    )}
                  />
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  )
}
