/*
 * The sphere's way down a case study. It waits beside each section, on the side
 * its text leaves free, and crosses the page in the gaps between them.
 */

export interface Stop {
  /** Where the section's middle is, in pixels down the page. */
  y: number
  /** -1 for the left of the page, 1 for the right. */
  side: number
}

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
/** The share of the way between two stops that it spends waiting at each end. */
const WAIT = 0.22

/** Where the sphere belongs when `centre` is in the middle of the screen. */
export function spherePlace(centre: number, stops: Stop[]) {
  let i = 0
  while (i < stops.length - 1 && centre > stops[i + 1].y) i++
  const from = stops[i]
  const to = stops[i + 1] ?? from
  const way = to === from ? 0 : (centre - from.y) / (to.y - from.y)
  const t = smooth(Math.min(1, Math.max(0, (way - WAIT) / (1 - 2 * WAIT))))
  const cross = Math.sin(Math.PI * t)
  return {
    side: from.side + (to.side - from.side) * t,
    /** Swings below the middle on one crossing and above it on the next. */
    dip: cross * (i % 2 ? -1 : 1),
    scale: 1 - 0.34 * cross,
  }
}
