import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useIsPresent } from 'motion/react'
import { useLenis } from 'lenis/react'
import { anotherLine } from '@/data/foundLines'
import { DESKTOP_QUERY } from '@/hooks/useMediaQuery'
import {
  buildTimeline,
  clamp,
  clockAt,
  endlessOf,
  GAP,
  mix,
  smooth,
  spiralAt,
  type Endless,
  type StopTimes,
} from '@/lib/spiral'
import { cn } from '@/lib/utils'
import { CARD_H, CARD_W, EDGE, FLAT_AT, LOGO, PADDING, STAMP } from './cardSize'
import FoundCard from './FoundCard'
import Postcard, { type ExperienceStop } from './Postcard'
import type { CardFace, SpiralView } from './SpiralScene'

const SpiralScene = lazy(() => import('./SpiralScene'))

const PHONE_NAV = 64
const PHONE_DOTS = 60
/** The logo is laid out this large and scaled down, so it is never blown up. */
const LOGO_BASE = 160
/** How quickly the page catches up with the scroll. Higher is snappier. */
const FOLLOW = 13

const FOUND: CardFace = { logo: '/mystery.svg', tint: '#FCEFCB' }
/** How fast a found card folds away when the visitor turns back, per second. */
const FOLD = 2.4

const PAPER =
  'absolute left-0 top-0 origin-top-left rounded-[3px] border-white shadow-[0_2px_4px_rgb(31_42_36/0.08),0_28px_60px_-12px_rgb(31_42_36/0.35)]'
const paper = (tint: string) => ({ backgroundColor: tint, borderWidth: EDGE })
const LOGO_IMG =
  'pointer-events-none absolute left-0 top-0 max-w-none origin-top-left object-contain'
const LOGO_SIZE = { width: LOGO_BASE, height: LOGO_BASE }

interface Layout extends Omit<SpiralView, 'state' | 'found' | 'leavingAt'> {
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
  /** Keeps the spiral going once the page has run out of scroll. */
  const push = useRef<(delta: number) => void>(() => {})
  const leavingAt = useRef(0)
  const present = useIsPresent()
  const [active, setActive] = useState(0)
  const [line, setLine] = useState(() => anotherLine(0))
  const [entered, setEntered] = useState(false)
  const onEnter = useCallback(() => setEntered(true), [])
  const lenis = useLenis()

  useLayoutEffect(() => {
    leavingAt.current = present ? 0 : performance.now()
    if (view.current) view.current.leavingAt = leavingAt.current
    requestFrame.current?.()
  }, [present])

  /** `found` is 1 while found cards may open, and falls to 0 as they fold away and leave. */
  const draw = useCallback((clock: number, found: number) => {
    const l = layout.current!
    const state = spiralAt(l.times, clock, l.height)
    const { intro, position } = state
    const count = cards.current.length - 1
    // First the card folds shut, then its 3D twin shrinks out of the spiral.
    state.open[count] *= clamp((found - 0.4) / 0.6)
    const { open } = state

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

    setActive(clamp(Math.round(position / GAP), 0, count - 1))
    view.current = { ...l, state, found: clamp(found / 0.4), leavingAt: leavingAt.current }
    requestFrame.current?.()
  }, [])

  useLayoutEffect(() => {
    let frame = 0
    let last = 0
    let current = 0
    let extra = 0
    let endless: Endless = { from: 0, bottom: 0, turn: 0, lap: 0 }
    let lastScroll = 0
    let turnedBack = false
    let found = 1
    /** A found card has been seen, so the next one needs a new line. */
    let used = false
    const target = () => Math.max(0, -trackRef.current!.getBoundingClientRect().top)

    // Ease towards the scroll position. This rounds off the steps of a mouse
    // wheel or trackpad, and stops by itself once it has caught up.
    function follow(now: number) {
      const scroll = target()
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const { from, bottom, turn, lap } = endless
      if (scroll < lastScroll && !turnedBack) {
        turnedBack = true
        // Start back from what is on screen, not from where the spiral was heading.
        const left = (scroll - from) / (bottom - from)
        if (left > 0.5) extra = Math.min(extra, from + (current - from) / left - bottom)
      } else if (scroll > lastScroll) turnedBack = false
      lastScroll = scroll
      if (scroll <= from) extra = 0

      let to = clockAt(endless, scroll, extra)
      current += (to - current) * (1 - Math.exp(-FOLLOW * dt))
      if (Math.abs(to - current) < 0.3) current = to
      while (current >= turn) {
        current -= lap
        to -= lap
        extra -= lap
      }
      const wanted = turnedBack ? 0 : 1
      const step = FOLD * dt
      found = Math.abs(wanted - found) <= step ? wanted : found + Math.sign(wanted - found) * step

      if (current > bottom) used = true
      else if (used) {
        used = false
        setLine(anotherLine)
      }
      draw(current, found)
      frame = current === to && found === wanted ? 0 : requestAnimationFrame(follow)
    }
    function onScroll() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(follow)
    }

    push.current = (delta) => {
      // Never let a hard flick queue up more than a couple of screens of spinning.
      const limit = current - endless.bottom + stageRef.current!.clientHeight * 2
      turnedBack = false
      extra = Math.min(extra + delta, limit)
      onScroll()
    }

    function measure() {
      const { clientWidth: width, clientHeight: height } = stageRef.current!
      const wide = window.matchMedia(DESKTOP_QUERY).matches
      const w = wide ? Math.min(760, width * 0.56) : Math.min(560, width - 32)
      const centerX = wide ? Math.min(width * 0.62, width - w / 2 - 40) : width / 2
      const centerY = wide ? height / 2 : (height + PHONE_NAV - PHONE_DOTS) / 2
      const count = cards.current.length - 1
      let lastHeight = 0
      const boxes = cards.current.map((card, i) => {
        const paper = part(card!, 'paper')
        paper.style.width = `${w}px`
        // Found cards have little to say, so they borrow the last stop's height.
        if (i === count) paper.style.height = `${lastHeight}px`
        lastHeight = paper.offsetHeight
        const room = wide ? height - 48 : height - PHONE_NAV - PHONE_DOTS - 16
        const scale = Math.min(1, room / paper.offsetHeight)
        const h = paper.offsetHeight * scale
        return { x: centerX - (w * scale) / 2, y: centerY - h / 2, w: w * scale, h, scale }
      })
      const times = buildTimeline(count, height)
      endless = endlessOf(times, count, height)
      const unit = Math.min(height / 3.4, width / 2.1)
      layout.current = { width, height, wide, centerX, centerY, unit, times, boxes }
      trackRef.current!.style.height = `${endless.bottom + height}px`
      extra = 0
      current = lastScroll = target()
      draw(current, found)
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

  useEffect(() => {
    if (!lenis) return
    // Stops the page bouncing on phones while the spiral keeps turning.
    const root = document.documentElement
    root.style.overscrollBehaviorY = 'none'
    const off = lenis.on('virtual-scroll', ({ deltaY, event }) => {
      const atEnd = lenis.targetScroll >= lenis.limit - 1
      if (deltaY <= 0 || !atEnd || lenis.isStopped || ('ctrlKey' in event && event.ctrlKey)) return
      // Lifting a finger carries on for a moment, like a normal flick.
      push.current(event.type === 'touchend' ? deltaY * 12 : deltaY)
    })
    return () => {
      off()
      root.style.overscrollBehaviorY = ''
    }
  }, [lenis])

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
        <div aria-hidden="true" className="sea-behind enter-fade absolute inset-0" />
        {/* The visible title is drawn in the 3D scene, so cards can wind around it. */}
        <h1 className="sr-only">Experience</h1>

        <Suspense fallback={null}>
          <SpiralScene
            stops={stops}
            found={FOUND}
            view={view}
            requestFrame={requestFrame}
            onEnter={onEnter}
          />
        </Suspense>

        <div ref={aside} className="absolute right-gutter top-24 lg:top-7">
          {entered && (
            <p className="enter-up max-w-[17rem] text-right font-display text-body leading-snug [--delay:900ms]">
              I've picked up a thing or two.
              <span className="mt-1 block text-muted">Scroll to unwind my journey.</span>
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
            data-exit
            // Tabbing to a link in a folded card opens that card.
            onFocus={() => active !== i && goTo(i)}
            className="absolute left-0 top-0 opacity-0"
          >
            <div data-part="paper" className={PAPER} style={paper(stop.tint)}>
              <Postcard stop={stop} />
            </div>
            <img data-part="logo" src={stop.logo} alt="" className={LOGO_IMG} style={LOGO_SIZE} />
          </article>
        ))}

        <div
          ref={(el) => {
            cards.current[stops.length] = el
          }}
          data-testid="found-card"
          data-exit
          className="absolute left-0 top-0 opacity-0"
        >
          <div data-part="paper" className={PAPER} style={paper(FOUND.tint)}>
            <FoundCard line={line} />
          </div>
          <img data-part="logo" src={FOUND.logo} alt="" className={LOGO_IMG} style={LOGO_SIZE} />
        </div>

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
