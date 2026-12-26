/*
 * The experience page's scroll timeline, kept free of three.js and the DOM.
 * Scroll position is the clock: every value on screen is worked out from it, so
 * scrolling back plays the page backwards for free.
 */

/** Cards from one stop to the next. The ones between are scenery. */
export const GAP = 5

/**
 * After the last stop the spiral keeps going, with a "found" card every
 * ENDLESS_GAP cards. Its scenery repeats at the same rate, so once a found card
 * is out of sight the clock can step back a lap unseen. That makes it turn
 * forever, and means the last real stop is always the one just behind.
 */
export const ENDLESS_GAP = 10
/** One found card, plus the next one coming into view. */
const FOUND = 2
/** A found card this many cards past the front is behind the spiral. */
const BEHIND = 4

// Lengths of each phase, in screens of scroll.
const INTRO = 0.9
const OPEN = 0.5
const HOLD = 0.5
const WALK = 0.85
const ENDLESS_WALK = 1.15

/**
 * The spiral never stops: while a stop is open the other cards keep drifting,
 * this many cards either side of it. A full stop reads as the scroll sticking.
 */
const DRIFT = 0.3

export interface StopTimes {
  /** The card this stop sits on. */
  front: number
  /** Starts opening, is fully open, starts closing, is closed again (px of scroll). */
  start: number
  opened: number
  closing: number
  closed: number
}

export interface SpiralState {
  /** 0 on the title screen, 1 once the camera has moved in. */
  intro: number
  /** The card at the front of the spiral. Fractional between cards. */
  position: number
  /** How open each stop is, 0 to 1. Found cards come after the real stops. */
  open: number[]
}

export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}

/** A curve from a to b that leaves at slope ma and arrives at slope mb (cubic Hermite). */
function glide(a: number, b: number, ma: number, mb: number, t: number) {
  const t2 = t * t
  const t3 = t2 * t
  return a * (2 * t3 - 3 * t2 + 1) + ma * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + mb * (t3 - t2)
}

/** The card each stop sits on: the real ones, then the found ones. */
export const frontsOf = (count: number) => [
  ...Array.from({ length: count }, (_, i) => i * GAP),
  ...Array.from({ length: FOUND }, (_, i) => (count - 1) * GAP + (i + 1) * ENDLESS_GAP),
]

/** Lays the stops out along the scroll. */
export function buildTimeline(count: number, screen: number): StopTimes[] {
  let at = INTRO * screen
  return frontsOf(count).map((front, i) => {
    if (i > 0) at += (i < count ? WALK : ENDLESS_WALK) * screen
    const start = at
    const opened = start + OPEN * screen
    const closing = opened + HOLD * screen
    at = closing + OPEN * screen
    return { front, start, opened, closing, closed: at }
  })
}

export interface Endless {
  /** The last real stop has just closed. */
  from: number
  /** The page ends here, as the first found card arrives. */
  bottom: number
  /** Where the clock steps back, and by how much. */
  turn: number
  lap: number
}

export function endlessOf(times: StopTimes[], count: number, screen: number): Endless {
  const lap = times[count + 1].start - times[count].start
  const behind = times[count].front + BEHIND
  let turn = times[count].closed
  while (spiralAt(times, turn, screen).position < behind) turn += screen / 100
  return { from: times[count - 1].closed, bottom: times[count].start, turn, lap }
}

/**
 * The timeline position for a scroll position. `extra` is how far the clock has
 * moved from the bottom of the page since it was reached. Scrolling back up
 * always spreads the way back over the same stretch.
 */
export function clockAt({ from, bottom }: Endless, scroll: number, extra: number) {
  return scroll <= from ? scroll : mix(from, bottom + extra, (scroll - from) / (bottom - from))
}

export function spiralAt(times: StopTimes[], scroll: number, screen: number): SpiralState {
  /** Cards per px while stop i is at the front. */
  const drift = (i: number) => (2 * DRIFT) / (times[i].closed - times[i].start)
  const introLength = INTRO * screen
  let position = glide(-3.5, -DRIFT, 3, drift(0) * introLength, clamp(scroll / introLength))

  const open = times.map((t, i) => {
    const next = times[i + 1]
    if (scroll >= t.start) {
      const { front } = t
      if (next && scroll > t.closed) {
        const length = next.start - t.closed
        position = glide(
          front + DRIFT,
          next.front - DRIFT,
          drift(i) * length,
          drift(i + 1) * length,
          clamp((scroll - t.closed) / length)
        )
      } else {
        position = front - DRIFT + drift(i) * (Math.min(scroll, t.closed) - t.start)
      }
    }
    if (scroll < t.opened) return clamp((scroll - t.start) / (t.opened - t.start))
    if (next && scroll > t.closing) return 1 - clamp((scroll - t.closing) / (t.closed - t.closing))
    return 1
  })

  return { intro: smooth(scroll / introLength), position, open }
}
