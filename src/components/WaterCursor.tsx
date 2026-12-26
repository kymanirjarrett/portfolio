import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'

const SIZE = 30
/** How quickly the drop catches up with the pointer. Higher is snappier. */
const FOLLOW = 14

/**
 * A drop of sea water that trails the pointer, stretches with speed, and swells
 * over anything clickable. The real cursor stays, so aiming is never affected.
 * Mouse and trackpad only.
 */
export default function WaterCursor() {
  const ref = useRef<HTMLDivElement>(null)
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const on = fine && !reduced

  useEffect(() => {
    if (!on) return
    const drop = ref.current!
    const to = { x: 0, y: 0, size: 1 }
    const at = { x: 0, y: 0, size: 1 }
    let seen = false
    let frame = 0
    let last = 0

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const ease = 1 - Math.exp(-FOLLOW * dt)
      const dx = to.x - at.x
      const dy = to.y - at.y
      at.x += dx * ease
      at.y += dy * ease
      at.size += (to.size - at.size) * ease
      const lag = Math.hypot(dx, dy)
      const stretch = Math.min(lag / 160, 0.6)
      const angle = Math.atan2(dy, dx)
      // Turning back after the stretch keeps the light on top.
      drop.style.transform =
        `translate(${at.x - SIZE / 2}px, ${at.y - SIZE / 2}px) rotate(${angle}rad) ` +
        `scale(${at.size * (1 + stretch)}, ${at.size * (1 - stretch * 0.55)}) rotate(${-angle}rad)`
      const settled = lag < 0.2 && Math.abs(to.size - at.size) < 0.005
      frame = settled ? 0 : requestAnimationFrame(draw)
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      to.x = e.clientX
      to.y = e.clientY
      to.size = (e.target as Element).closest?.('a, button, [role="button"]') ? 1.8 : 1
      if (!seen) Object.assign(at, to)
      seen = true
      drop.style.opacity = '1'
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    function onLeave() {
      seen = false
      drop.style.opacity = '0'
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [on])

  if (!on) return null
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="water-cursor"
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full opacity-0 transition-opacity duration-300"
      style={{
        width: SIZE,
        height: SIZE,
        background:
          'radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.95) 0 9%, transparent 20%), radial-gradient(circle at 68% 78%, rgb(214 250 250 / 0.75), transparent 45%), radial-gradient(circle, rgb(120 210 222 / 0.12), rgb(31 143 163 / 0.45))',
        boxShadow:
          'inset 0 0 0 1px rgb(255 255 255 / 0.55), inset 0 -3px 6px rgb(14 107 128 / 0.35), 0 4px 10px rgb(14 107 128 / 0.22)',
      }}
    />
  )
}
