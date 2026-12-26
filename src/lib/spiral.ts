/*
 * The experience page's scroll timeline, kept free of three.js and the DOM.
 * Scroll position is the clock: every value on screen is worked out from it, so
 * scrolling back plays the page backwards for free.
 */

/** Cards from one stop to the next. The ones between are plain filler. */
export const GAP = 5

// Lengths of each phase, in screens of scroll.
const INTRO = 1
const OPEN = 0.55
const HOLD = 0.6
const WALK = 0.9

export interface StopTimes {
  /** Starts opening, is fully open, starts closing, is closed again (px of scroll). */
  start: number
  opened: number
  closing: number
  closed: number
  /** Height of card content that does not fit and is scrolled through while open. */
  overflow: number
}

export interface SpiralState {
  /** 0 on the title screen, 1 once the camera has moved in. */
  intro: number
  /** The card at the front of the spiral. Fractional while walking between stops. */
  position: number
  /** How open each stop is, 0 to 1. */
  open: number[]
  /** How far each stop's overflowing content has moved, in px. */
  pan: number[]
}

export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}

/** Lays the stops out along the scroll. The last one stays open, so the page ends on it. */
export function buildTimeline(overflows: number[], screen: number): StopTimes[] {
  let at = INTRO * screen
  return overflows.map((overflow, i) => {
    const start = at
    const opened = start + OPEN * screen
    const closing = opened + HOLD * screen + overflow * 1.3
    const closed = i < overflows.length - 1 ? closing + OPEN * screen : closing
    at = closed + WALK * screen
    return { start, opened, closing, closed, overflow }
  })
}

export function spiralAt(times: StopTimes[], scroll: number, screen: number): SpiralState {
  const intro = smooth(scroll / (INTRO * screen))
  let position = mix(-3.5, 0, intro)
  const open: number[] = []
  const pan: number[] = []

  times.forEach((t, i) => {
    const next = times[i + 1]
    if (scroll < t.opened) open.push(clamp((scroll - t.start) / (t.opened - t.start)))
    else if (next && scroll > t.closing)
      open.push(1 - clamp((scroll - t.closing) / (t.closed - t.closing)))
    else open.push(1)

    // Rest at both ends of the hold, so the first and last lines can be read.
    const rest = HOLD * screen * 0.3
    pan.push(t.overflow * clamp((scroll - t.opened - rest) / (t.closing - t.opened - rest * 2)))

    if (scroll >= t.start) {
      const walked =
        next && scroll > t.closed ? smooth((scroll - t.closed) / (next.start - t.closed)) : 0
      position = (i + walked) * GAP
    }
  })

  return { intro, position, open, pan }
}
