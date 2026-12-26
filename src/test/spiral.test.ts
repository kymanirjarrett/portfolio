import { describe, expect, it } from 'vitest'
import { buildTimeline, GAP, spiralAt } from '@/lib/spiral'

const SCREEN = 1000
const times = buildTimeline(3, SCREEN)
const at = (scroll: number) => spiralAt(times, scroll, SCREEN)

describe('spiral timeline', () => {
  it('opens one stop at a time, near the front of the spiral', () => {
    times.forEach((t, i) => {
      const { open, position } = at(t.opened)
      expect(open).toEqual(times.map((_, j) => (j === i ? 1 : 0)))
      expect(Math.abs(position - i * GAP)).toBeLessThan(0.5)
    })
  })

  it('folds every stop away before reaching the next', () => {
    const between = (times[0].closed + times[1].start) / 2
    expect(at(between).open).toEqual([0, 0, 0])
    expect(at(between).position).toBeCloseTo(GAP / 2)
  })

  it('keeps turning the whole way down, with no pause or jump', () => {
    const end = times[2].closing
    for (let y = 0; y < end; y += 10) {
      const step = at(y + 10).position - at(y).position
      expect(step, `at ${y}px`).toBeGreaterThan(0)
      expect(step, `at ${y}px`).toBeLessThan(0.15)
    }
  })

  it('ends with the last stop open', () => {
    expect(at(times[2].closing).open[2]).toBe(1)
    expect(at(times[2].closing + SCREEN).open[2]).toBe(1)
  })
})
