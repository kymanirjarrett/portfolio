import { describe, expect, it } from 'vitest'
import { drift, landed, lit } from '@/lib/parallax'

describe('parallax', () => {
  it('never slides a photo past the spare 11% of its frame', () => {
    for (const from of [-5000, -400, 0, 400, 5000]) {
      expect(Math.abs(drift(from, 600, 900))).toBeLessThan(600 * 0.11)
    }
    expect(drift(0, 600, 900)).toBeCloseTo(0)
    // It moves against the scroll.
    expect(drift(-400, 600, 900)).toBeGreaterThan(0)
    expect(drift(400, 600, 900)).toBeLessThan(0)
  })

  it('lands flyers in order, and all of them by the end', () => {
    const at = (p: number) => [0, 1, 2, 3, 4].map((i) => landed(p, i, 5))
    expect(at(0)).toEqual([0, 0, 0, 0, 0])
    expect(at(1)).toEqual([1, 1, 1, 1, 1])
    const half = at(0.5)
    expect(half).toEqual([...half].sort((a, b) => b - a))
  })

  it('lights every window by the end, and none before the start', () => {
    const count = (p: number) =>
      Array.from({ length: 30 }, (_, i) => lit(p, i, 30)).filter(Boolean).length
    expect(count(-1)).toBe(0)
    expect(count(0.5)).toBe(15)
    expect(count(2)).toBe(30)
  })
})
