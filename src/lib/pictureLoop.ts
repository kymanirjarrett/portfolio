/*
 * A column of pictures that never ends. Everything is worked out from one number,
 * the distance scrolled, so it runs the same forwards and backwards.
 */

/** How much of the gap to the target each 60 Hz frame closes. */
const FOLLOW = 0.085

/** Moves `at` towards `target`, equally fast at any frame rate. */
export const glide = (at: number, target: number, dt: number) =>
  target + (at - target) * (1 - FOLLOW) ** (dt * 60)

/** How far to slide the column up. It jumps back by one full round, which looks the same. */
export const wrap = (scrolled: number, round: number) => ((scrolled % round) + round) % round

/** Where a picture is on its way through the screen: 1 below, 0 in the middle, -1 above. */
export function passing(top: number, height: number, screen: number) {
  const at = (top + height / 2 - screen / 2) / ((screen + height) / 2)
  return Math.max(-1, Math.min(1, at))
}
