import { useEffect, useRef, type RefObject } from 'react'
import type { Shot } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { glide, passing, wrap } from '@/lib/pictureLoop'
import { cn } from '@/lib/utils'

/** Space between pictures, in px. Matches the `pb-6` below. */
const GAP = 24
/** The pictures arrive from this far below, in px. */
const ARRIVE = 260

interface PictureLoopProps {
  shots: Shot[]
  /** Runs the endless column on large screens. Otherwise the pictures are an ordinary stack. */
  live: boolean
  /** Slides the pictures in from below. */
  arrives: boolean
  /** Scrolling anywhere in here moves the pictures. */
  area: RefObject<HTMLElement>
}

/** A project's pictures. On large screens they scroll without end, and drift in their frames. */
export default function PictureLoop({ shots, live, arrives, area }: PictureLoopProps) {
  const ref = useRef<HTMLUListElement>(null)
  // One picture has nothing to loop with.
  const large = useMediaQuery('(min-width: 1024px)')
  const loops = live && large && shots.length > 1

  useEffect(() => {
    if (!loops) return
    const track = ref.current!
    const screen = track.parentElement!
    const sheet = area.current!
    const items = [...track.children] as HTMLElement[]
    const pictures = items.map((item) => item.querySelector('img')!)
    let target = 0
    let at = arrives ? -ARRIVE : 0
    let last = performance.now()
    let frame = requestAnimationFrame(draw)

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const before = at
      at = glide(at, target, dt)
      const settled = Math.abs(target - at) < 0.1
      if (settled) at = target
      // Tilts back with speed, like a strip of film being pulled.
      const tilt = settled || !dt ? 0 : Math.tanh((at - before) / dt / 2600) * 9

      const height = items[0].offsetHeight
      const slide = wrap(at, shots.length * height)
      track.style.transform = `translate3d(0, ${-slide}px, 0)`
      items.forEach((item, i) => {
        const p = passing(i * height - slide, height - GAP, screen.clientHeight)
        item.style.transform = `perspective(1100px) rotateX(${tilt.toFixed(3)}deg)`
        pictures[i].style.transform = `translate3d(0, ${(p * -5).toFixed(3)}%, 0) scale(1.12)`
      })
      frame = settled ? 0 : requestAnimationFrame(draw)
    }
    function move(by: number) {
      target += by
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }

    function onWheel(e: WheelEvent) {
      if (e.ctrlKey) return
      // Text too tall for the screen scrolls by itself first.
      const text = (e.target as Element).closest<HTMLElement>('[data-scrolls]')
      if (text && text.scrollHeight > text.clientHeight) return
      e.preventDefault()
      move(e.deltaY * (e.deltaMode === 1 ? 32 : 1))
    }
    function onKey(e: KeyboardEvent) {
      const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -2, PageDown: 2 }[e.key]
      if (!step || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      move(step * 220)
    }
    let y: number | null = null
    function onDown(e: PointerEvent) {
      if (e.button !== 0) return
      y = e.clientY
      screen.setPointerCapture(e.pointerId)
    }
    function onMove(e: PointerEvent) {
      if (y === null) return
      move((y - e.clientY) * 1.6)
      y = e.clientY
    }
    const onUp = () => (y = null)
    const resize = new ResizeObserver(() => move(0))

    resize.observe(screen)
    sheet.addEventListener('wheel', onWheel, { passive: false })
    sheet.addEventListener('keydown', onKey)
    screen.addEventListener('pointerdown', onDown)
    screen.addEventListener('pointermove', onMove)
    screen.addEventListener('pointerup', onUp)
    screen.addEventListener('pointercancel', onUp)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      sheet.removeEventListener('wheel', onWheel)
      sheet.removeEventListener('keydown', onKey)
      screen.removeEventListener('pointerdown', onDown)
      screen.removeEventListener('pointermove', onMove)
      screen.removeEventListener('pointerup', onUp)
      screen.removeEventListener('pointercancel', onUp)
      for (const el of [track, ...items, ...pictures]) el.style.transform = ''
    }
  }, [loops, arrives, shots, area])

  const picture = ({ src, alt }: Shot, copy: boolean) => (
    <li key={src + copy} aria-hidden={copy || undefined} className="pb-6">
      <div className="aspect-[1440/820] overflow-hidden rounded-xl bg-ink/5 ring-1 ring-ink/10">
        <img src={src} alt={copy ? '' : alt} draggable={false} className="size-full object-cover" />
      </div>
    </li>
  )
  return (
    <div
      className={cn(
        'lg:h-full lg:select-none',
        loops
          ? 'touch-none overflow-hidden'
          : shots.length > 1
            ? !live && 'lg:overflow-y-auto'
            : 'lg:flex lg:items-center'
      )}
    >
      <ul ref={ref} className="w-full">
        {shots.map((shot) => picture(shot, false))}
        {loops && shots.map((shot) => picture(shot, true))}
      </ul>
    </div>
  )
}
