import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'

const RADIUS = 12
/** The tail is a chain of points, each chasing the one before it. */
const LINKS = 22
/** How quickly each link catches up. Lower leaves a longer tail. */
const CHASE = 52

/** The water, painted from its rim inwards: how much of the radius, and which colour. */
const WATER: [number, string][] = [
  [1, '#F4FDFD'],
  [0.91, '#1F8FA3'],
  [0.8, '#3BA5B9'],
  [0.68, '#62BCCB'],
  [0.55, '#8ED2DB'],
  [0.4, '#B6E4E9'],
]

interface Point {
  x: number
  y: number
}

/**
 * Paints the whole drop, tail included, in one opaque colour. `width` is a share
 * of its radius, and `dx`, `dy` shift it off centre by the same measure.
 */
function paint(
  ctx: CanvasRenderingContext2D,
  chain: Point[],
  head: number,
  color: string,
  width: number,
  dx = 0,
  dy = 0
) {
  ctx.fillStyle = color
  const at = chain.map(({ x, y }, i) => {
    const r = head * (1 - i / LINKS) ** 0.8
    return { x: x + dx * r, y: y + dy * r, r: r * width }
  })
  at.forEach(({ x, y, r }, i) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    if (i === 0) return
    // Joined by a tapering piece as wide as the circle at each end.
    const from = at[i - 1]
    const length = Math.hypot(x - from.x, y - from.y) || 1
    const nx = (y - from.y) / length
    const ny = (from.x - x) / length
    ctx.beginPath()
    ctx.moveTo(from.x + nx * from.r, from.y + ny * from.r)
    ctx.lineTo(x + nx * r, y + ny * r)
    ctx.lineTo(x - nx * r, y - ny * r)
    ctx.lineTo(from.x - nx * from.r, from.y - ny * from.r)
    ctx.fill()
  })
}

/**
 * Replaces the mouse pointer with a drop of sea water. The drop sits exactly on
 * the pointer, with a dot marking the spot that clicks, and a tail of the same
 * water flows after it until it catches up. Mouse and trackpad only.
 */
export default function WaterCursor() {
  const boxRef = useRef<HTMLDivElement>(null)
  const waterRef = useRef<HTMLCanvasElement>(null)
  const lightRef = useRef<HTMLCanvasElement>(null)
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const on = fine && !reduced

  useEffect(() => {
    if (!on) return
    const box = boxRef.current!
    // Each layer is painted opaque and made see-through as a whole, so the
    // overlapping pieces of the tail never show.
    const water = waterRef.current!.getContext('2d')
    const light = lightRef.current!.getContext('2d')
    if (!water || !light) return
    const layers = [water, light]
    const root = document.documentElement
    const chain: Point[] = Array.from({ length: LINKS }, () => ({ x: 0, y: 0 }))
    let swell = 1
    let size = 1
    let seen = false
    let frame = 0
    let last = 0

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      for (const { canvas } of layers) {
        canvas.width = window.innerWidth * dpr
        canvas.height = window.innerHeight * dpr
      }
      for (const ctx of layers) ctx.scale(dpr, dpr)
    }

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const ease = 1 - Math.exp(-CHASE * dt)
      size += (swell - size) * (1 - Math.exp(-16 * dt))
      for (let i = 1; i < LINKS; i++) {
        chain[i].x += (chain[i - 1].x - chain[i].x) * ease
        chain[i].y += (chain[i - 1].y - chain[i].y) * ease
      }

      const r = RADIUS * size
      const [head] = chain
      const end = chain[LINKS - 1]
      for (const ctx of layers) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      for (const [width, color] of WATER) paint(water!, chain, r, color, width)
      paint(water!, chain, r, '#DDF7F7', 0.24, 0.3, 0.42)
      // Lit from the top left, all the way down the tail.
      paint(light!, chain, r, '#ffffff', 0.15, -0.36, -0.46)
      light!.fillStyle = '#0B4F5F'
      light!.beginPath()
      light!.arc(head.x, head.y, 1.6, 0, Math.PI * 2)
      light!.fill()

      const caughtUp = Math.hypot(head.x - end.x, head.y - end.y) < 0.3
      frame = caughtUp && Math.abs(swell - size) < 0.005 ? 0 : requestAnimationFrame(draw)
    }

    function show(visible: boolean) {
      seen = visible
      box.style.opacity = visible ? '1' : '0'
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
    <div
      ref={boxRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] opacity-0"
    >
      <canvas ref={waterRef} className="absolute inset-0 size-full opacity-65" />
      <canvas ref={lightRef} className="absolute inset-0 size-full opacity-95" />
    </div>
  )
}
