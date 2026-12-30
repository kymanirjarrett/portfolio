import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react'
import type { Shot } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { glide, ringDash, wrap } from '@/lib/pictureLoop'
import { cn } from '@/lib/utils'
import type { Column } from './RibbonScene'

/** Rounds of pictures in the column. Three also fill a tall, narrow screen. */
const ROUNDS = [0, 1, 2]

interface PictureLoopProps {
  shots: Shot[]
  /** Runs the endless column on large screens. Otherwise the pictures are an ordinary stack. */
  live: boolean
  /** Scrolling anywhere in here moves the pictures. */
  area: RefObject<HTMLElement>
  /** Set when the ribbon draws the pictures, so they can bend. See RibbonScene. */
  column: MutableRefObject<Column> | null
  /** Which pictures slide in: all of them, or the rest while a card lands as the first. */
  entrance: 'all' | 'rest' | null
}

/**
 * A project's pictures, whole and all one size. On large screens they
 * scroll without end, and a ring shows how far round they are.
 */
export default function PictureLoop({ shots, live, area, column, entrance }: PictureLoopProps) {
  const ref = useRef<HTMLUListElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  // One picture has nothing to loop with.
  const large = useMediaQuery('(min-width: 1024px)')
  const loops = live && large && shots.length > 1

  useEffect(() => {
    if (!loops) return
    const track = ref.current!
    const screen = track.parentElement!
    const sheet = area.current!
    const drawn = column?.current
    const items = [...track.children] as HTMLElement[]
    let target = 0
    let at = 0
    let last = performance.now()
    let frame = requestAnimationFrame(draw)

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      at = glide(at, target, dt)
      const settled = Math.abs(target - at) < 0.1
      if (settled) at = target

      const round = items[shots.length].offsetTop - items[0].offsetTop
      track.style.transform = `translate3d(0, ${-wrap(at, round)}px, 0)`
      ring.current!.style.strokeDasharray = ringDash(at, round)
      if (drawn) {
        drawn.gap = target - at
        drawn.draw?.()
      }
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
      track.style.transform = ''
      if (drawn) drawn.gap = 0
      // The ribbon hides the pictures it draws, and may be gone by now.
      for (const image of track.querySelectorAll('img')) image.style.opacity = ''
    }
  }, [loops, shots, area, column])

  const slides = 'enter-pictures [--delay:60ms]'
  return (
    <div
      data-fades
      className={cn(
        'min-h-0 lg:h-full lg:select-none',
        loops
          ? 'touch-none overflow-hidden'
          : shots.length > 1
            ? !live && 'lg:overflow-y-auto'
            : 'lg:flex lg:items-center',
        entrance === 'all' && slides
      )}
    >
      <ul
        ref={ref}
        className={cn('relative w-full', shots.length > 1 && 'lg:pt-[clamp(1.5rem,2.6vw,3rem)]')}
      >
        {(loops ? ROUNDS : [0]).map((round) =>
          shots.map(({ src, alt }, i) => (
            <li
              key={src + round}
              aria-hidden={round > 0 || undefined}
              className={cn(
                shots.length > 1 && 'pb-10 lg:pb-[4.5rem]',
                entrance === 'rest' && i + round > 0 && slides
              )}
            >
              <img
                src={src}
                alt={round ? '' : alt}
                width={2160}
                height={1230}
                draggable={false}
                data-lands={i === 0 || undefined}
                data-shot={(loops && column !== null) || undefined}
                className="h-auto w-full rounded-lg"
              />
            </li>
          ))
        )}
      </ul>
      {loops && (
        <svg
          aria-hidden="true"
          viewBox="0 0 36 36"
          className="absolute bottom-6 right-8 size-8 -rotate-90 fill-none"
        >
          <circle cx="18" cy="18" r="16" className="stroke-ink/10" strokeWidth="2.5" />
          <circle
            ref={ring}
            cx="18"
            cy="18"
            r="16"
            pathLength="1"
            strokeDasharray="0 1"
            className="stroke-ink"
            strokeWidth="2.5"
          />
        </svg>
      )}
    </div>
  )
}
