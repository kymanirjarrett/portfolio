import { useEffect, useLayoutEffect, type RefObject } from 'react'
import { useLenis } from 'lenis/react'
import { animate } from 'motion/react'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { clamp01, drift, landed, lit } from '@/lib/parallax'

/** Called with the box's distance from the top of the screen, and from its middle to the screen's. */
type Draw = (top: number, fromCenter: number, height: number, screen: number) => void

/** Distance from the top of the page, ignoring transforms. */
function pageTop(el: HTMLElement | null) {
  let top = 0
  for (; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop
  return top
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Moves everything on the leadership page from one scroll value. The markup is the finished
 * page, so without JavaScript or with reduced motion it simply stays as written.
 *
 * - data-speed: drifts by this share of the scroll. data-lean: px it leans from the pointer
 * - data-frame: the photo inside slides against its frame
 * - data-row: a line of giant words slides in, and its pill opens. data-wave: two waves cross
 * - data-words, data-windows, data-pile: words, windows, and flyers arrive one by one
 * - data-rise: lines climb out from behind their own edge, once. data-count: a number counts up, once
 */
export function useParallax(ref: RefObject<HTMLElement>) {
  const reduced = useReducedMotion()
  const lenis = useLenis()

  // Browsers fetch lazy photos well before they are on screen. These wait for the opening ones,
  // unless you scroll first.
  useBrowserLayoutEffect(() => {
    const root = ref.current!
    const left = new Set(
      [...root.querySelectorAll<HTMLImageElement>('[data-opening] img')].filter(
        (img) => img.loading === 'eager' && !img.complete
      )
    )
    if (!left.size || window.scrollY > 0) return
    root.toggleAttribute('data-opening-first', true)
    const done = new AbortController()
    const stop = () => {
      root.removeAttribute('data-opening-first')
      done.abort()
    }
    const settle = (event: Event) => {
      left.delete(event.target as HTMLImageElement)
      if (!left.size) stop()
    }
    for (const img of left) {
      img.addEventListener('load', settle, { signal: done.signal })
      img.addEventListener('error', settle, { signal: done.signal })
    }
    window.addEventListener('scroll', stop, { signal: done.signal })
    return stop
  }, [ref])

  useBrowserLayoutEffect(() => {
    if (reduced) return
    const below = (selector: string) =>
      [...ref.current!.querySelectorAll<HTMLElement>(selector)].filter(
        (el) => el.getBoundingClientRect().top > window.innerHeight
      )
    const lines = below('[data-rise]')
    const numbers = new Map(below('[data-count]').map((el) => [el, el.textContent!]))
    const counting: { stop: () => void }[] = []
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          const el = target as HTMLElement
          seen.unobserve(el)
          const number = numbers.get(el)
          if (!number) el.dataset.rise = ''
          else {
            counting.push(
              animate(0, parseInt(number), {
                duration: 1.8,
                ease: [0.16, 1, 0.3, 1],
                onUpdate: (n) => (el.textContent = `${Math.round(n)}+`),
              })
            )
          }
        }
      },
      { threshold: 0.25 }
    )
    for (const el of lines) {
      el.dataset.rise = 'wait'
      seen.observe(el)
    }
    // Screen readers get the real number while the visible one counts.
    const spoken = [...numbers].map(([el, number]) => {
      const copy = document.createElement('span')
      copy.className = 'sr-only'
      copy.textContent = number
      el.after(copy)
      el.ariaHidden = 'true'
      el.textContent = '0+'
      seen.observe(el)
      return copy
    })
    return () => {
      seen.disconnect()
      for (const run of counting) run.stop()
      for (const el of lines) el.dataset.rise = ''
      for (const copy of spoken) copy.remove()
      for (const [el, number] of numbers) {
        el.textContent = number
        el.ariaHidden = null
      }
    }
  }, [ref, reduced])

  useEffect(() => {
    if (reduced) return
    const root = ref.current!
    const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)]
    const items: { box: HTMLElement; draw: Draw; top: number; height: number }[] = []
    const add = (box: HTMLElement, draw: Draw) => items.push({ box, draw, top: 0, height: 0 })
    const touched = new Set<HTMLElement>()
    const set = (el: HTMLElement, name: string, value: string) => {
      el.style.setProperty(name, value)
      touched.add(el)
    }

    // Small screens get smaller moves, so photos stay clear of the text.
    const small = window.matchMedia('(max-width: 767px)')
    const pointer = { x: 0, y: 0, toX: 0, toY: 0 }
    let screen = window.innerHeight

    for (const el of all('[data-speed]')) {
      const speed = Number(el.dataset.speed)
      const lean = Number(el.dataset.lean ?? 0)
      // On the first screen photos start exactly where they were placed.
      const opening = el.closest('[data-opening]') !== null
      add(el, (_, fromCenter) => {
        const y = (opening ? lastScroll : fromCenter) * speed * (small.matches ? 0.6 : 1)
        const x = -pointer.x * lean
        set(el, 'transform', `translate3d(${x}px, ${y - pointer.y * lean * 0.7}px, 0)`)
      })
    }
    for (const el of all('[data-frame]')) {
      const img = el.querySelector('img')!
      add(el, (_, fromCenter, height) =>
        set(img, 'transform', `translate3d(0, ${drift(fromCenter, height, screen)}px, 0)`)
      )
    }
    for (const el of all('[data-row]')) {
      const from = Number(el.dataset.row)
      const pill = el.querySelector<HTMLElement>('[data-pill]')
      add(el, (top) => {
        const left = 1 - clamp01((screen * 0.95 - top) / (screen * 0.5))
        set(el, 'transform', `translate3d(${left * from * 100}vw, 0, 0)`)
        if (pill) set(pill, 'clip-path', `inset(0 ${left * 50}% round 99px)`)
      })
    }
    for (const el of all('[data-wave]')) {
      const [back, front] = el.children as unknown as HTMLElement[]
      add(el, (top) => {
        const k = top / screen
        set(back, 'transform', `translate3d(${-25 + k * 14}%, 0, 0)`)
        set(front, 'transform', `translate3d(${-25 - k * 18}%, 0, 0)`)
      })
    }
    for (const el of all('[data-words]')) {
      const words = [...el.children] as HTMLElement[]
      add(el, (top, _, height) => {
        const read = clamp01((screen * 0.88 - top) / (screen * 0.5 + height * 0.4))
        words.forEach((word, i) =>
          set(word, 'opacity', `${0.2 + 0.8 * clamp01((read * (words.length + 3) - i) / 3)}`)
        )
      })
    }
    for (const el of all('[data-windows]')) {
      const windows = [...el.children] as HTMLElement[]
      add(el, (top) => {
        const progress = (screen * 0.95 - top) / (screen * 0.6)
        windows.forEach((w, i) => set(w, '--on', lit(progress, i, windows.length) ? '1' : '0'))
      })
    }
    for (const el of all('[data-pile]')) {
      const flyers = [...el.querySelectorAll<HTMLImageElement>('[data-flyer]')]
      add(el, (top, _, height) => {
        // They wait below the edge, where the browser would only fetch them mid-flight.
        if (flyers[0].loading === 'lazy') flyers.forEach((f) => (f.loading = 'eager'))
        // The finished pile holds still for a moment before the page moves on.
        const progress = (screen * 0.25 - top) / (height - screen * 1.2)
        flyers.forEach((f, i) => set(f, '--in', `${landed(progress, i, flyers.length)}`))
      })
    }

    let lastScroll = 0
    const draw = () => {
      lastScroll = lenis?.scroll ?? window.scrollY
      for (const { draw: move, top, height } of items) {
        const y = top - lastScroll
        if (y > screen * 1.6 || y + height < -screen * 0.6) continue
        move(y, y + height / 2 - screen / 2, height, screen)
      }
    }
    // Positions are read once per resize, never while scrolling.
    const measure = () => {
      screen = window.innerHeight
      for (const item of items) {
        item.top = pageTop(item.box)
        item.height = item.box.offsetHeight
      }
      draw()
    }

    // The pointer's pull eases in, and the loop stops once it has caught up.
    let frame = 0
    let last = 0
    const ease = (now: number) => {
      const near = 1 - Math.exp(-2 * Math.min(0.1, (now - last) / 1000))
      last = now
      pointer.x += (pointer.toX - pointer.x) * near
      pointer.y += (pointer.toY - pointer.y) * near
      draw()
      const away = Math.abs(pointer.toX - pointer.x) + Math.abs(pointer.toY - pointer.y)
      frame = away > 0.002 ? requestAnimationFrame(ease) : 0
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || lastScroll > screen * 2) return
      pointer.toX = (e.clientX / window.innerWidth) * 2 - 1
      pointer.toY = (e.clientY / screen) * 2 - 1
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(ease)
    }

    const resized = new ResizeObserver(measure)
    resized.observe(root)
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('pointermove', onPointer, { passive: true })
    // Lenis reports the new position in the same frame. The browser's event comes a frame later.
    const stop = lenis?.on('scroll', draw)
    if (!lenis) window.addEventListener('scroll', draw, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      resized.disconnect()
      stop?.()
      window.removeEventListener('resize', measure)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', draw)
      for (const el of touched) {
        for (const name of ['transform', 'clip-path', 'opacity', '--on', '--in']) {
          el.style.removeProperty(name)
        }
      }
    }
  }, [ref, reduced, lenis])

  // The nav rail turns light while it sits over the deep water.
  useEffect(() => {
    const deep = ref.current!.querySelector('[data-deep]')!
    const html = document.documentElement
    const over = new IntersectionObserver(
      ([entry]) => html.toggleAttribute('data-nav-light', entry.isIntersecting),
      { rootMargin: '-12% 0px -88% 0px' }
    )
    over.observe(deep)
    return () => {
      over.disconnect()
      html.removeAttribute('data-nav-light')
    }
  }, [ref])
}
