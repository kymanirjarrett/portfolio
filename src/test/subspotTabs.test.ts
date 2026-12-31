import { describe, expect, it } from 'vitest'
import { tabFor, togglePin } from '@/components/subspot/tabs'

describe("Subspot's tab bar", () => {
  it('holds up to four pins, and a fifth takes the place of the last', () => {
    expect(togglePin(['home', 'matches', 'season'], 'whatif')).toHaveLength(4)
    expect(togglePin(['home', 'matches', 'season', 'whatif'], 'club')).toEqual([
      'home',
      'matches',
      'season',
      'club',
    ])
  })

  it('always keeps one pin', () => {
    expect(togglePin(['home', 'club'], 'home')).toEqual(['club'])
    expect(togglePin(['club'], 'club')).toEqual(['club'])
  })

  it('lights up the tab a screen belongs to', () => {
    expect(tabFor('whatif', ['home', 'matches', 'more'])).toBe('matches')
    expect(tabFor('whatif', ['matches', 'whatif', 'more'])).toBe('whatif')
    expect(tabFor('club', ['home', 'more'])).toBe('more')
  })
})
