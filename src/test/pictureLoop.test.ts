import { describe, expect, it } from 'vitest'
import { glide, ringDash, wrap } from '@/lib/pictureLoop'

describe('the endless column of pictures', () => {
  it('starts over after a full round, in both directions', () => {
    expect([0, 250, 1000, 1250, -250].map((y) => wrap(y, 1000))).toEqual([0, 250, 0, 250, 750])
  })

  it('glides equally far at 60 and 120 frames a second', () => {
    const fast = glide(glide(0, 100, 1 / 120), 100, 1 / 120)
    expect(fast).toBeCloseTo(glide(0, 100, 1 / 60))
    expect(fast).toBeCloseTo(8.5)
  })

  it('draws the ring in one round and runs it out in the next, in both directions', () => {
    expect([0, 250, 1000, 1250, 2250, -250].map((y) => ringDash(y, 1000))).toEqual([
      '0 1',
      '0.25 1',
      '0 0 1 1',
      '0 0.25 0.75 1',
      '0.25 1',
      '0 0.75 0.25 1',
    ])
  })
})
