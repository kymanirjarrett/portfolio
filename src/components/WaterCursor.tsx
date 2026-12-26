import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'

const SIZE = 24
/** The tail is a chain of points, each chasing the one before it. */
const LINKS = 14
/** How quickly each link catches up. Lower leaves a longer tail. */
const CHASE = 34

/**
 * Replaces the mouse pointer with a drop of sea water. The drop sits exactly on
 * the pointer, with a dot marking the spot that clicks, and a tail of water
 * flows after it until it catches up. Mouse and trackpad only.
 */
export default function WaterCursor() {
  const dropRef = useRef<HTMLDivElement>(null)
  const tailRef = useRef<HTMLCanvasElement>(null)
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const on = fine && !reduced

  useEffect(() => {
    if (!on) return
    const drop = dropRef.current!
    const tail = tailRef.current!
    const ctx = tail.getContext('2d')
    if (!ctx) return
    const root = document.documentElement
    const chain = Array.from({ length: LINKS }, () => ({ x: 0, y: 0 }))
    let swell = 1
    let size = 1
    let seen = false
    let frame = 0
    let last = 0

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      tail.width = window.innerWidth * dpr
      tail.height = window.innerHeight * dpr
      ctx!.scale(dpr, dpr)
      ctx!.lineCap = 'round'
      ctx!.strokeStyle = '#3BA5B9'
    }

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const ease = 1 - Math.exp(-CHASE * dt)
      size += (swell - size) * (1 - Math.exp(-16 * dt))
      ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight)
      for (let i = 1; i < LINKS; i++) {
        const before = chain[i - 1]
        const link = chain[i]
        link.x += (before.x - link.x) * ease
        link.y += (before.y - link.y) * ease
        // Opaque strokes on a see-through canvas, so overlaps never show.
        ctx!.lineWidth = SIZE * 0.95 * (1 - i / LINKS) + 2
        ctx!.beginPath()
        ctx!.moveTo(before.x, before.y)
        ctx!.lineTo(link.x, link.y)
        ctx!.stroke()
      }
      const [head] = chain
      const end = chain[LINKS - 1]
      drop.style.transform = `translate(${head.x - SIZE / 2}px, ${head.y - SIZE / 2}px) scale(${size})`
      const caughtUp = Math.hypot(head.x - end.x, head.y - end.y) < 0.5
      if (caughtUp) ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight)
      frame = caughtUp && Math.abs(swell - size) < 0.005 ? 0 : requestAnimationFrame(draw)
    }

    function show(visible: boolean) {
      seen = visible
      drop.style.opacity = visible ? '1' : '0'
      root.classList.toggle('water-cursor', visible)
    }
    function onMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      const at = { x: e.clientX, y: e.clientY }
      if (!seen) chain.forEach((link) => Object.assign(link, at))
      Object.assign(chain[0], at)
      const target = e.target as Element
      swell = target.closest?.('a, button, [role="button"]') ? 1.6 : 1
      if (!seen) show(true)
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    const onLeave = () => show(false)

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    root.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      root.classList.remove('water-cursor')
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
    }
  }, [on])

  if (!on) return null
  return (
    // Above everything, menus included, since it stands in for the pointer.
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60]">
      <canvas ref={tailRef} className="absolute inset-0 size-full opacity-45" />
      <div
        ref={dropRef}
        className="absolute left-0 top-0 rounded-full opacity-0"
        style={{
          width: SIZE,
          height: SIZE,
          background:
            'radial-gradient(circle, #0B4F5F 0 1.5px, transparent 2.2px), radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.95) 0 9%, transparent 20%), radial-gradient(circle at 68% 78%, rgb(214 250 250 / 0.7), transparent 45%), radial-gradient(circle, rgb(120 210 222 / 0.25), rgb(31 143 163 / 0.65))',
          boxShadow:
            'inset 0 0 0 1px rgb(255 255 255 / 0.6), inset 0 -3px 6px rgb(14 107 128 / 0.35), 0 3px 8px rgb(14 107 128 / 0.25)',
        }}
      />
    </div>
  )
}
