import { describe, expect, it } from 'vitest'
import { MAX_DROPS, RADIUS, WaterTrail } from '@/lib/waterTrail'

/** Slow, then fast, then slow again, over 600 px. */
function flick() {
  const trail = new WaterTrail()
  trail.start(0, 0, 0)
  let x = 0
  for (let ms = 8; ms <= 480; ms += 8) {
    x += ms < 160 || ms > 320 ? 3 : 24
    trail.moveTo(x, 0, ms)
    trail.settle(0.008)
  }
  return { trail, x }
}

describe('WaterTrail', () => {
  it('snaps in the thin middle and leaves a drop where it was poured', () => {
    const { trail, x } = flick()
    let snapped = false
    for (let i = 0; i < 30 && !snapped; i++) {
      trail.settle(1 / 60)
      const drops = trail.drops()
      const gap = drops.findIndex((d) => !d.r)
      snapped = gap > 0 && drops.slice(gap).some((d) => d.r > 3 && d.x < x / 2)
    }
    expect(snapped).toBe(true)
  })

  it('ends as one full drop under the pointer', () => {
    const { trail, x } = flick()
    for (let i = 0; i < 120; i++) trail.settle(1 / 60)
    expect(trail.still).toBe(true)
    expect(trail.drops()).toHaveLength(1)
    expect(trail.drops()[0].x).toBe(x)
    expect(trail.drops()[0].r).toBeCloseTo(RADIUS, 1)
  })

  it('never holds more drops than can be drawn', () => {
    const trail = new WaterTrail()
    trail.start(0, 0, 0)
    trail.moveTo(3000, 0, 16)
    expect(trail.drops().length).toBeLessThanOrEqual(MAX_DROPS)
  })
})
