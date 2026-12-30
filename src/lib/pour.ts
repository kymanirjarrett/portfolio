/*
 * The shape of a pill that swells towards the pointer and fills with water. It is
 * worked out from a few numbers, so PourLink can redraw it on every frame.
 */

/** How far the pill may grow past its own box, in px. */
export const ROOM = 8

export interface Pour {
  width: number
  height: number
  /** Where the pointer is along the pill, in px. */
  x: number
  /** How swollen the pill is: 0 at rest, 1 under the pointer. */
  swell: number
  /** How full of water it is, from 0 to 1. */
  fill: number
  /** Moves the waves along. */
  time: number
}

/** How strongly the pointer pulls at a place along the pill: 1 right under it. */
export const pull = (at: number, { x, width, swell }: Pick<Pour, 'x' | 'width' | 'swell'>) =>
  swell * Math.exp(-(((at - x) / (width * 0.38)) ** 2))

/** The pill's outline, and the part of it that is under water, as CSS paths. */
export function outline(pour: Pour) {
  const { width, height, fill, time } = pour
  const r = height / 2
  // Close together round the ends, further apart along the straight middle.
  const ends = Array.from({ length: 9 }, (_, i) => r * (1 - Math.cos((i / 8) * (Math.PI / 2))))
  const middle = Array.from({ length: 15 }, (_, i) => r + ((i + 1) / 16) * (width - 2 * r))
  const along = [...ends, ...middle, ...ends.map((x) => width - x).reverse()]

  const wave = 14 * fill * (1 - fill)
  const line = (x: number) =>
    ROOM + height + 6 - (height + 12) * fill + wave * Math.sin(x * 0.05 + time * 9)

  const top: string[] = []
  const surface: string[] = []
  const bottom: string[] = []
  for (const x of along) {
    const round = Math.min(x, width - x, r)
    const half = Math.sqrt(r * r - (r - round) ** 2)
    const near = pull(x, pour)
    // Everything near the pointer also moves away from it a little.
    const px = (ROOM + x + near * (x - pour.x) * 0.08).toFixed(2)
    const high = ROOM + r - half * (1 + near * 0.24)
    const low = ROOM + r + half * (1 + near * 0.2)
    top.push(`${px} ${high.toFixed(2)}`)
    surface.push(`${px} ${Math.min(low, Math.max(high, line(x))).toFixed(2)}`)
    bottom.unshift(`${px} ${low.toFixed(2)}`)
  }
  const path = (edge: string[]) => `path("M${[...edge, ...bottom].join('L')}Z")`
  return { pill: path(top), water: path(surface) }
}
