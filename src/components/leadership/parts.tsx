import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** The first screen's photos, in the order they pop in. */
const OPENING = ['ubsa-classroom', 'kymani', 'caribbean-board', 'ra-staff']

interface PhotoProps {
  src: string
  alt: string
  className?: string
  /** Share of the scroll it drifts by. Further from 0 looks closer to you. */
  speed?: number
  /** How far it leans away from the pointer, in px. */
  lean?: number
  /** Shows the entire photo. It then can't slide inside its frame. */
  whole?: boolean
}

/** A photo a little taller than its frame, so it can slide inside it. */
export function Photo({ src, alt, className, speed, lean, whole }: PhotoProps) {
  const turn = OPENING.indexOf(src)
  const opening = turn >= 0
  return (
    <figure
      data-frame={whole ? undefined : ''}
      data-speed={speed}
      data-lean={lean}
      className={cn(
        'overflow-hidden rounded-[14px] shadow-[0_30px_50px_-30px_rgb(13_68_80/0.55)]',
        opening && 'pop-in',
        className ?? 'relative'
      )}
      style={opening ? ({ '--delay': `${100 + turn * 110}ms` } as CSSProperties) : undefined}
    >
      <img
        src={`/leadership/${src}.webp`}
        alt={alt}
        loading={opening ? 'eager' : 'lazy'}
        decoding="async"
        className={cn(
          'absolute left-0 w-full max-w-none object-cover',
          whole ? 'top-0 h-full' : 'top-[-11%] h-[122%]'
        )}
      />
    </figure>
  )
}

/** Heading lines that climb out from behind their own edge when they come on screen. */
export function Lines({ lines }: { lines: string[] }) {
  return (
    <span data-rise="" className="block">
      {lines.map((line, i) => (
        <span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
          <span
            className="rise-line block"
            style={{ '--delay': `${150 + i * 100}ms` } as CSSProperties}
          >
            {/* The space keeps the lines apart when the heading is read as one string. */}
            {line}{' '}
          </span>
        </span>
      ))}
    </span>
  )
}

export function Org({ name, role }: { name: string; role: string }) {
  return (
    <p className="mb-4 font-semibold">
      {name} <span className="font-normal">· {role}</span>
    </p>
  )
}

export function Story({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h3 className="heading-card">{title}</h3>
      <p className="mt-3 max-w-[44ch]">{children}</p>
    </>
  )
}

function wave(height: number, y: number) {
  let d = `M0 ${y}`
  for (let x = 0; x < 2880; x += 360) {
    d += `Q${x + 90} ${y - height} ${x + 180} ${y}T${x + 360} ${y}`
  }
  return `${d}V150H0Z`
}
const BACK = wave(46, 60)
const FRONT = wave(34, 92)

/** Two waves in the next section's colour, so one stretch of water washes into the next. */
export function Wave({ fill }: { fill: string }) {
  return (
    <div
      data-wave
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-[clamp(60px,9vw,150px)] overflow-hidden"
    >
      {[BACK, FRONT].map((d, i) => (
        <svg
          key={d}
          viewBox="0 0 2880 150"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-full w-[200%] max-w-none"
        >
          <path d={d} fill={fill} opacity={i ? 1 : 0.55} />
        </svg>
      ))}
    </div>
  )
}
