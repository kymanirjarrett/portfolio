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

/**
 * The progress ring, as an SVG dash pattern for a circle of length 1. One round of
 * pictures draws the circle, and the next one runs it out again from its start, so
 * it never jumps.
 */
export function ringDash(scrolled: number, round: number) {
  const done = wrap(scrolled, round) / round
  return Math.floor(scrolled / round) % 2 === 0 ? `${done} 1` : `0 ${done} ${1 - done} 1`
}
