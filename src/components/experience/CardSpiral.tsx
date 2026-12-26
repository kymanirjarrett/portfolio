import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLenis } from 'lenis/react'
import { DESKTOP_QUERY } from '@/hooks/useMediaQuery'
import { buildTimeline, clamp, GAP, mix, smooth, spiralAt, type StopTimes } from '@/lib/spiral'
import { cn } from '@/lib/utils'
import { CARD_H, CARD_W, EDGE, FLAT_AT, LOGO, PADDING, STAMP } from './cardSize'
import Postcard, { type ExperienceStop } from './Postcard'
import type { SpiralView } from './SpiralScene'

const SpiralScene = lazy(() => import('./SpiralScene'))

const PHONE_NAV = 64
const PHONE_DOTS = 60
/** The logo is laid out this large and scaled down, so it is never blown up. */
const LOGO_BASE = 160
/** How quickly the page catches up with the scroll. Higher is snappier. */
const FOLLOW = 13

interface Layout extends Omit<SpiralView, 'state'> {
  times: StopTimes[]
  /** Where each open postcard sits. `scale` is below 1 when it is taller than the screen. */
  boxes: { x: number; y: number; w: number; h: number; scale: number }[]
}

const part = (card: HTMLElement, name: string) =>
  card.querySelector<HTMLElement>(`[data-part="${name}"]`)!

/**
 * Pins one screen and turns the spiral as the page scrolls. When a stop reaches
 * the front its 3D card flattens, an HTML card of the same size takes its place
 * and grows into a postcard, and the same plays backwards on the way out.
 *
 * Styles are written straight to the elements, and only transform and opacity
 * change, so the browser never has to redo layout while scrolling.
 */
export default function CardSpiral({ stops }: { stops: ExperienceStop[] }) {
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const aside = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLElement>(null)
  const cards = useRef<(HTMLElement | null)[]>([])
  const labels = useRef<(HTMLElement | null)[]>([])
  const layout = useRef<Layout | null>(null)
  const view = useRef<SpiralView | null>(null)
  const requestFrame = useRef<(() => void) | null>(null)
  const [active, setActive] = useState(0)
  const [entered, setEntered] = useState(false)
  const onEnter = useCallback(() => setEntered(true), [])
  const lenis = useLenis()

  const draw = useCallback((scroll: number) => {
    const l = layout.current!
    const state = spiralAt(l.times, scroll, l.height)
    const { intro, open, position } = state

    aside.current!.style.opacity = String(1 - clamp(intro * 2.5))
    nav.current!.style.opacity = String(clamp(intro * 2 - 1))
    nav.current!.style.pointerEvents = intro > 0.5 ? 'auto' : 'none'

    // Names swell and slide out as their stop comes near, like a dial.
    labels.current.forEach((label, i) => {
      const near = smooth(1 - Math.abs(i * GAP - position) / GAP)
      label!.style.transform = `translateX(${near * 28}px) scale(${1 + near * 0.5})`
    })

    cards.current.forEach((card, i) => {
      if (!card) return
      const taken = open[i] > FLAT_AT
      card.style.opacity = taken ? '1' : '0'
      card.style.pointerEvents = taken ? 'auto' : 'none'
      if (!taken) return
      const grow = smooth((open[i] - FLAT_AT) / (1 - FLAT_AT))
      const box = l.boxes[i]
      const w0 = CARD_W * l.unit
      const h0 = CARD_H * l.unit
      const w = mix(w0, box.w, grow)
      const h = mix(h0, box.h, grow)
      const x = mix(l.centerX - w0 / 2, box.x, grow)
      const y = mix(l.centerY - h0 / 2, box.y, grow)
      part(card, 'paper').style.transform =
        `translate(${x}px, ${y}px) scale(${(w / box.w) * box.scale}, ${(h / box.h) * box.scale})`
      part(card, 'content').style.opacity = String(clamp((grow - 0.6) / 0.4))
      const size = mix(h0 * 0.5, LOGO * box.scale, grow)
      const inset = (EDGE + PADDING + (STAMP - LOGO) / 2) * box.scale
      const logoX = x + mix((w0 - size) / 2, box.w - inset - LOGO * box.scale, grow)
      const logoY = y + mix((h0 - size) / 2, inset, grow)
      part(card, 'logo').style.transform =
        `translate(${logoX}px, ${logoY}px) scale(${size / LOGO_BASE})`
    })

    setActive(clamp(Math.round(position / GAP), 0, l.times.length - 1))
    view.current = { ...l, state }
    requestFrame.current?.()
  }, [])

  useLayoutEffect(() => {
    let frame = 0
    let last = 0
    let current = 0
    const target = () => Math.max(0, -trackRef.current!.getBoundingClientRect().top)

    // Ease towards the scroll position. This rounds off the steps of a mouse
    // wheel or trackpad, and stops by itself once it has caught up.
    function follow(now: number) {
      const to = target()
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      current += (to - current) * (1 - Math.exp(-FOLLOW * dt))
      if (Math.abs(to - current) < 0.3) current = to
      draw(current)
      frame = current === to ? 0 : requestAnimationFrame(follow)
    }
    function onScroll() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(follow)
    }

    function measure() {
      const { clientWidth: width, clientHeight: height } = stageRef.current!
      const wide = window.matchMedia(DESKTOP_QUERY).matches
      const w = wide ? Math.min(760, width * 0.56) : Math.min(560, width - 32)
      const centerX = wide ? Math.min(width * 0.62, width - w / 2 - 40) : width / 2
      const centerY = wide ? height / 2 : (height + PHONE_NAV - PHONE_DOTS) / 2
      const boxes = cards.current.map((card) => {
        const paper = part(card!, 'paper')
        paper.style.width = `${w}px`
        const room = wide ? height - 48 : height - PHONE_NAV - PHONE_DOTS - 16
        const scale = Math.min(1, room / paper.offsetHeight)
        const h = paper.offsetHeight * scale
        return { x: centerX - (w * scale) / 2, y: centerY - h / 2, w: w * scale, h, scale }
      })
      const times = buildTimeline(boxes.length, height)
      const unit = Math.min(height / 3.4, width / 2.1)
      layout.current = { width, height, wide, centerX, centerY, unit, times, boxes }
      trackRef.current!.style.height = `${times[times.length - 1].closing + height}px`
      current = target()
      draw(current)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stageRef.current!)
    window.addEventListener('scroll', onScroll, { passive: true })
    // Late web fonts change how tall the cards are.
    document.fonts.ready.then(() => stageRef.current && measure())
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [draw])

  // Lenis caches the page height, which measuring has just changed.
  useEffect(() => lenis?.resize(), [lenis])

  function goTo(i: number) {
    const top = trackRef.current!.getBoundingClientRect().top + window.scrollY
    const { opened, closing } = layout.current!.times[i]
    const y = top + (opened + closing) / 2
    if (lenis) lenis.scrollTo(y, { duration: 1.6 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  return (
    <main ref={trackRef} id="main-content" data-testid="card-spiral" className="relative bg-canvas">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* The visible title is drawn in the 3D scene, so cards can wind around it. */}
        <h1 className="sr-only">Experience</h1>

        <Suspense fallback={null}>
          <SpiralScene stops={stops} view={view} requestFrame={requestFrame} onEnter={onEnter} />
        </Suspense>

        <div ref={aside} className="absolute right-gutter top-24 lg:top-7">
          {entered && (
            <p className="enter-up max-w-[13rem] text-right font-display text-body leading-snug [--delay:900ms]">
              Two majors, three internships, one spiral.
              <span className="mt-1 block text-muted">Scroll to unwind it.</span>
            </p>
          )}
        </div>

        {stops.map((stop, i) => (
          <article
            key={stop.id}
            ref={(el) => {
              cards.current[i] = el
            }}
            aria-labelledby={`stop-${stop.id}`}
            // Tabbing to a link in a folded card opens that card.
            onFocus={() => active !== i && goTo(i)}
            className="absolute left-0 top-0 opacity-0"
          >
            <div
              data-part="paper"
              className="absolute left-0 top-0 origin-top-left rounded-[3px] border-white shadow-[0_2px_4px_rgb(31_42_36/0.08),0_28px_60px_-12px_rgb(31_42_36/0.35)]"
              style={{ backgroundColor: stop.tint, borderWidth: EDGE }}
            >
              <Postcard stop={stop} />
            </div>
            <img
              data-part="logo"
              src={stop.logo}
              alt=""
              className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left object-contain"
              style={{ width: LOGO_BASE, height: LOGO_BASE }}
            />
          </article>
        ))}

        <nav
          ref={nav}
          aria-label="Experience stops"
          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-canvas/90 opacity-0 focus-within:!opacity-100 lg:bottom-auto lg:left-gutter lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0 lg:bg-transparent"
        >
          <ul className="flex lg:block">
            {stops.map((stop, i) => (
              <li key={stop.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={active === i ? 'step' : undefined}
                  className={cn(
                    'group grid min-h-11 w-11 place-items-center font-display text-small transition-colors duration-300 lg:h-[3.25rem] lg:w-auto lg:place-items-start lg:content-center lg:text-left',
                    active === i ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
                  )}
                >
                  <span
                    ref={(el) => {
                      labels.current[i] = el
                    }}
                    className="sr-only origin-left lg:not-sr-only lg:!block lg:!whitespace-nowrap"
                  >
                    {stop.name}
                    <span
                      className={cn(
                        'block text-[0.625rem] font-normal leading-tight text-muted transition-opacity duration-300',
                        active === i ? 'opacity-100' : 'opacity-0'
                      )}
                    >
                      {stop.caption}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2.5 rounded-full border-2 border-ink transition-transform duration-300 lg:hidden',
                      active === i && 'scale-125 bg-ink'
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
