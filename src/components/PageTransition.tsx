import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePresence } from 'motion/react'
import { useLenis } from 'lenis/react'
import { useReducedMotion } from '@/hooks/useReducedMotion'

const SHRINK_MS = 340
/** Pieces lower on the screen leave up to this much later. */
const STAGGER_MS = 120

/** What counts as one piece of a page. The outermost match wins. */
const PIECES = 'h1, h2, h3, p, li, a, img, svg, nav, [role="button"], [data-exit]'

/**
 * Plays a page out before the next one mounts (inside AnimatePresence). Each
 * piece on screen shrinks into itself while the page's background only fades, so
 * one page's colour blends into the next. Entrances belong to the pages, and the
 * experience spiral shrinks its own 3D cards (see SpiralScene).
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [present, remove] = usePresence()
  const reduced = useReducedMotion()
  const lenis = useLenis()

  useLayoutEffect(() => {
    if (present) return
    const page = ref.current!
    const done = () => {
      // The page is invisible by now, so nobody sees the jump to the top.
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
      else window.scrollTo(0, 0)
      remove()
    }
    if (reduced || !page.animate) {
      // AnimatePresence misses a removal made before it has finished this update.
      const timer = window.setTimeout(done)
      return () => window.clearTimeout(timer)
    }

    lenis?.stop()
    page.inert = true

    const pieces = [...page.querySelectorAll<HTMLElement>(PIECES)].flatMap((el) => {
      const outer = el.parentElement!.closest(PIECES)
      if (outer && page.contains(outer)) return []
      const own = el.getBoundingClientRect()
      // Spiral cards are zero-size anchors. Their first child is what shows.
      const box = own.width ? own : (el.firstElementChild?.getBoundingClientRect() ?? own)
      const seen = box.width > 0 && box.bottom > 0 && box.top < window.innerHeight
      return seen ? [{ el, own, box }] : []
    })
    const shrinks = pieces.map(({ el, own, box }) => {
      // Art that runs off the screen names the corner it must stay attached to.
      el.style.transformOrigin =
        el.dataset.exit ||
        `${box.left + box.width / 2 - own.left}px ${box.top + box.height / 2 - own.top}px`
      // `scale` stacks on top of any transform the piece already has.
      return el.animate(
        { scale: '0.7', opacity: 0 },
        {
          duration: SHRINK_MS,
          delay: Math.min(1, Math.max(0, box.top / window.innerHeight)) * STAGGER_MS,
          easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)',
          fill: 'forwards',
        }
      )
    })
    const fade = page.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
      duration: SHRINK_MS + STAGGER_MS,
      fill: 'forwards',
    })
    fade.onfinish = done

    return () => {
      // Also runs when the visitor comes straight back, which revives this page.
      for (const animation of [fade, ...shrinks]) animation.cancel()
      for (const { el } of pieces) el.style.transformOrigin = ''
      page.inert = false
      lenis?.start()
    }
  }, [present, remove, reduced, lenis])

  return <div ref={ref}>{children}</div>
}
