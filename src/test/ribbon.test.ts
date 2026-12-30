import { describe, expect, it } from 'vitest'
import { around, bend, follow, gapAt, locate, project, strain } from '@/lib/ribbon'

describe('the projects ribbon', () => {
  it('goes round in both directions', () => {
    expect([0, 2, 3, 5, -1, -4].map((n) => around(n, 5))).toEqual([0, 2, -2, 0, -1, 1])
  })

  it('is nearer on the left than on the right', () => {
    expect(bend(-0.8, 0, 1.78, 0, false)[2]).toBeGreaterThan(0)
    expect(bend(0.8, 0, 1.78, 0, false)[2]).toBeLessThan(0)
  })

  it('finds the point under the mouse', () => {
    for (const [x, y, half, tall] of [
      [0.4, 0.2, 1.78, false],
      [-1.4, -0.35, 1.78, false],
      [0.1, 0.7, 0.46, true],
    ] as const) {
      const [sx, sy] = project(bend(x, y, half, 0, tall))
      const found = locate(sx, sy, half, tall)
      expect(found[0]).toBeCloseTo(x, 2)
      expect(found[1]).toBeCloseTo(y, 2)
    }
  })

  it('levels off instead of tearing on a hard scroll', () => {
    expect(strain(0)).toBe(0)
    expect(strain(60)).toBeLessThan(0.02)
    expect(strain(-5000)).toBeCloseTo(1)
  })

  it('glides to its target the same way at any frame rate, and never past it', () => {
    const run = (fps: number, seconds: number) => {
      let [at, speed] = [0, 0]
      for (let i = 0; i < fps * seconds; i++) [at, speed] = follow(at, speed, 1, 1 / fps)
      return at
    }
    expect(run(120, 0.2)).toBeCloseTo(run(60, 0.2))
    expect(run(60, 0.2)).toBeLessThan(1)
    expect(run(60, 2)).toBeCloseTo(1)
  })

  it('starts gently, and at its fastest reports the gap it started from', () => {
    let [at, speed, top] = [0, 0, 0]
    for (let i = 0; i < 600; i++) {
      ;[at, speed] = follow(at, speed, 1, 1 / 600)
      if (i === 0) expect(at).toBeLessThan(0.001)
      top = Math.max(top, gapAt(speed))
    }
    expect(top).toBeCloseTo(1, 2)
  })
})
