import { describe, expect, it } from 'vitest'
import { LINKS, WaterTube } from '@/lib/waterTube'

describe('WaterTube', () => {
  it('lies along the path the pointer took, around corners', () => {
    const tube = new WaterTube()
    for (let x = 0; x <= 100; x += 10) tube.moveTo(x, 0)
    for (let y = 10; y <= 100; y += 10) tube.moveTo(100, y)
    const line = tube.points()
    expect(line).toHaveLength(LINKS)
    expect(line[0]).toEqual({ x: 100, y: 100 })
    expect(line[LINKS - 1]).toEqual({ x: 0, y: 0 })
    // A tail that cut the corner would pass through the middle.
    for (const { x, y } of line) expect(Math.min(100 - x, y)).toBeLessThan(12)
  })

  it('draws in to a single drop under the pointer once it stops', () => {
    const tube = new WaterTube()
    tube.moveTo(0, 0)
    tube.moveTo(200, 0)
    for (let i = 0; i < 90; i++) tube.settle(1 / 60)
    expect(tube.length).toBe(0)
    for (const point of tube.points()) expect(point).toEqual({ x: 200, y: 0 })
  })
})
