import { describe, expect, it } from 'vitest'
import { glide, passing, wrap } from '@/lib/pictureLoop'

describe('the endless column of pictures', () => {
  it('starts over after a full round, in both directions', () => {
    expect([0, 250, 1000, 1250, -250].map((y) => wrap(y, 1000))).toEqual([0, 250, 0, 250, 750])
  })

  it('glides equally far at 60 and 120 frames a second', () => {
    const fast = glide(glide(0, 100, 1 / 120), 100, 1 / 120)
    expect(fast).toBeCloseTo(glide(0, 100, 1 / 60))
    expect(fast).toBeCloseTo(8.5)
  })

  it('knows where a picture is on the screen', () => {
    expect(passing(300, 400, 1000)).toBe(0)
    expect(passing(1000, 400, 1000)).toBe(1)
    expect(passing(-400, 400, 1000)).toBe(-1)
  })
})
