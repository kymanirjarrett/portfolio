import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePresence } from 'motion/react'
import { useLenis } from 'lenis/react'
import { useReducedMotion } from '@/hooks/useReducedMotion'

const EXIT_MS = 380

/**
 * Plays a page out before the next one mounts (inside AnimatePresence). Whatever
 * is on screen, at any scroll position, becomes a card that shrinks and drops
 * away. Entrances belong to the pages themselves.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [present, remove] = usePresence()
  const reduced = useReducedMotion()
  const lenis = useLenis()

  useLayoutEffect(() => {
    if (present) return
    const el = ref.current!
    const done = () => {
      // The page is invisible by now, so nobody sees the jump to the top.
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
      else window.scrollTo(0, 0)
      remove()
    }
    if (reduced || !el.animate) {
      // AnimatePresence misses a removal made before it has finished this update.
      const timer = window.setTimeout(done)
      return () => window.clearTimeout(timer)
    }

    lenis?.stop()
    el.inert = true
    // Crop to the part on screen, and shrink around its middle.
    const top = window.scrollY
    const bottom = Math.max(0, el.offsetHeight - top - window.innerHeight)
    el.style.transformOrigin = `50% ${top + window.innerHeight / 2}px`
    const exit = el.animate(
      [
        { clipPath: `inset(${top}px 0 ${bottom}px round 0px)`, transform: 'none', opacity: 1 },
        { opacity: 1, offset: 0.45 },
        {
          clipPath: `inset(${top}px 0 ${bottom}px round 40px)`,
          transform: 'translateY(5vh) scale(0.8) rotate(-2.5deg)',
          opacity: 0,
        },
      ],
      { duration: EXIT_MS, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' }
    )
    exit.onfinish = done
    return () => {
      // Also runs when the visitor comes straight back, which revives this page.
      exit.cancel()
      el.inert = false
      lenis?.start()
    }
  }, [present, remove, reduced, lenis])

  return <div ref={ref}>{children}</div>
}
