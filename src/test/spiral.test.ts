import { describe, expect, it } from 'vitest'
import { buildTimeline, GAP, spiralAt } from '@/lib/spiral'

const SCREEN = 1000
const times = buildTimeline([0, 400, 0], SCREEN)
const at = (scroll: number) => spiralAt(times, scroll, SCREEN)

describe('spiral timeline', () => {
  it('opens one stop at a time, with its card at the front', () => {
    times.forEach((t, i) => {
      const { open, position } = at(t.opened)
      expect(open).toEqual(times.map((_, j) => (j === i ? 1 : 0)))
      expect(position).toBe(i * GAP)
    })
  })

  it('folds every stop away before walking to the next', () => {
    const between = (times[0].closed + times[1].start) / 2
    expect(at(between).open).toEqual([0, 0, 0])
    expect(at(between).position).toBeCloseTo(GAP / 2)
  })

  it('scrolls all of a long card into view before closing it', () => {
    expect(at(times[1].opened).pan[1]).toBe(0)
    expect(at(times[1].closing).pan[1]).toBe(400)
  })

  it('ends with the last stop open', () => {
    expect(at(times[2].closing).open[2]).toBe(1)
    expect(at(times[2].closing + SCREEN).open[2]).toBe(1)
  })
})
