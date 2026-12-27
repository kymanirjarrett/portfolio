import { describe, expect, it } from 'vitest'
import { nearestPlace, projectAt } from '@/lib/wall'

describe('the projects wall', () => {
  it('repeats the projects in both directions', () => {
    expect([-1, 0, 4, 5, 11].map((place) => projectAt(place, 5))).toEqual([4, 0, 4, 0, 1])
  })

  it('turns the short way to a project, wherever the wall is', () => {
    expect(nearestPlace(0, 4, 5)).toBe(-1)
    expect(nearestPlace(0, 2, 5)).toBe(2)
    expect(nearestPlace(7.2, 2, 5)).toBe(7)
    expect(nearestPlace(-6, 0, 5)).toBe(-5)
    expect(nearestPlace(0, 2, 4)).toBe(2)
  })
})
