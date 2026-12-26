import { describe, expect, it } from 'vitest'
import { buildTimeline, clockAt, ENDLESS_GAP, endlessOf, GAP, spiralAt } from '@/lib/spiral'

const SCREEN = 1000
const COUNT = 3
const times = buildTimeline(COUNT, SCREEN)
const endless = endlessOf(times, COUNT, SCREEN)
const at = (scroll: number) => spiralAt(times, scroll, SCREEN)

describe('spiral timeline', () => {
  it('opens one stop at a time, near the front of the spiral', () => {
    times.forEach((t, i) => {
      const { open, position } = at(t.opened)
      expect(open).toEqual(times.map((_, j) => (j === i ? 1 : 0)))
      expect(Math.abs(position - t.front)).toBeLessThan(0.5)
    })
  })

  it('folds every stop away before reaching the next', () => {
    const between = (times[0].closed + times[1].start) / 2
    expect(Math.max(...at(between).open)).toBe(0)
    expect(at(between).position).toBeCloseTo(GAP / 2)
  })

  it('keeps turning the whole way down, with no pause or jump', () => {
    for (let y = 0; y < endless.turn; y += 10) {
      const step = at(y + 10).position - at(y).position
      expect(step, `at ${y}px`).toBeGreaterThan(0)
      expect(step, `at ${y}px`).toBeLessThan(0.2)
    }
  })

  it('looks the same a lap earlier, so the loop can step back unseen', () => {
    for (let y = endless.turn; y < times[COUNT + 1].start; y += 50) {
      expect(at(y).position - at(y - endless.lap).position).toBeCloseTo(ENDLESS_GAP)
      expect(Math.max(...at(y - endless.lap).open)).toBe(0)
    }
  })

  it('has the last real stop right behind after stepping back', () => {
    const { position } = at(endless.turn - endless.lap)
    expect(position).toBeGreaterThan(times[COUNT - 1].front)
    expect(position).toBeLessThan(times[COUNT].front)
  })

  it('rewinds any amount of extra scrolling over the same distance', () => {
    for (const extra of [-900, 0, 1500]) {
      expect(clockAt(endless, endless.bottom, extra)).toBeCloseTo(endless.bottom + extra)
      expect(clockAt(endless, endless.from, extra)).toBe(endless.from)
    }
  })
})
