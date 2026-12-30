import { describe, expect, it } from 'vitest'
import { outline, pull, ROOM, type Pour } from '@/lib/pour'

const rest: Pour = { width: 120, height: 48, x: 60, swell: 0, fill: 0, time: 0 }
/** Every y in a path. */
const heights = (path: string) => [...path.matchAll(/ (-?[\d.]+)/g)].map((m) => Number(m[1]))

describe('the pill that fills with water', () => {
  it('is its own box at rest, and holds no water', () => {
    const { pill, water } = outline(rest)
    expect(Math.min(...heights(pill))).toBe(ROOM)
    expect(Math.max(...heights(pill))).toBe(ROOM + 48)
    // The water is a flat line along the bottom edge.
    const ys = heights(water)
    expect(ys.slice(0, ys.length / 2)).toEqual(ys.slice(ys.length / 2).reverse())
  })

  it('is all water once it is full', () => {
    const { pill, water } = outline({ ...rest, fill: 1, swell: 1 })
    expect(water).toBe(pill)
  })

  it('swells most under the pointer and stays inside its room', () => {
    const at = { width: 120, x: 30, swell: 1 }
    expect(pull(30, at)).toBe(1)
    expect(pull(90, at)).toBeLessThan(0.2)
    const ys = heights(outline({ ...rest, x: 30, swell: 1.1 }).pill)
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...ys)).toBeLessThanOrEqual(48 + 2 * ROOM)
  })
})
