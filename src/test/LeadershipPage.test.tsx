import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LeadershipPage from '@/pages/LeadershipPage'
import { setAllIntersecting } from './setup'

const env = vi.hoisted(() => ({ reduced: false }))
vi.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => env.reduced }))

const page = () => (
  <MemoryRouter>
    <LeadershipPage />
  </MemoryRouter>
)
const numbers = (root: Element) =>
  [...root.querySelectorAll('[data-count]')].map((el) => el.textContent)
/** Anything the scroll code has moved, faded or hidden. */
const moved = (root: Element) =>
  [...root.querySelectorAll<HTMLElement>('main *')].filter(
    ({ style, dataset }) =>
      style.transform || style.opacity || style.clipPath || dataset.rise === 'wait'
  )

describe('LeadershipPage', () => {
  beforeEach(() => {
    // Everything starts below the screen.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, window.innerHeight + 1, 100, 100)
    )
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('stays as written under reduced motion', () => {
    env.reduced = true
    const { container } = render(page())
    expect(moved(container)).toEqual([])
    expect(numbers(container)).toEqual(['20+', '10+', '30+'])
  })

  it('animates when motion is allowed, and puts everything back afterwards', () => {
    env.reduced = false
    const { container, rerender } = render(page())
    expect(moved(container).length).toBeGreaterThan(0)
    expect(numbers(container)).toEqual(['0+', '0+', '0+'])
    // Screen readers never hear the 0.
    const spoken = [...container.querySelectorAll('[data-count] + .sr-only')]
    expect(spoken.map((el) => el.textContent)).toEqual(['20+', '10+', '30+'])

    env.reduced = true
    rerender(page())
    expect(moved(container)).toEqual([])
    expect(numbers(container)).toEqual(['20+', '10+', '30+'])
    expect(container.querySelector('[data-count] + .sr-only')).toBeNull()
  })

  it('lightens the nav only over the deep water', () => {
    const { unmount } = render(page())
    const light = () => document.documentElement.hasAttribute('data-nav-light')
    expect(light()).toBe(false)
    act(() => setAllIntersecting(true))
    expect(light()).toBe(true)
    act(() => setAllIntersecting(false))
    expect(light()).toBe(false)
    act(() => setAllIntersecting(true))
    unmount()
    expect(light()).toBe(false)
  })
})
