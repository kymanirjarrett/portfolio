import type { ReactNode } from 'react'
import { PADDING, STAMP } from './cardSize'

export interface ExperienceStop {
  id: string
  name: string
  href?: string
  logo: string
  /** Paper colour. */
  tint: string
  /** The message: one line that says why this stop mattered. */
  line: string
  /** Shown under the active name in the list of stops. */
  caption: string
  /** The address lines on the right. */
  details: ReactNode[]
  /** Year on the postmark. */
  year: string
  tagsLabel: string
  tags: string[]
}

/** Perforated edge: a row of holes punched along every side. */
const PERFORATED = {
  width: STAMP,
  height: STAMP,
  padding: 6,
  background:
    'radial-gradient(circle at 5.5px 5.5px, transparent 3px, #fff 3.4px) -5.5px -5.5px / 11px 11px',
}

export function Stamp({ year }: { year: string }) {
  return (
    <div
      aria-hidden="true"
      className="absolute drop-shadow-[0_2px_3px_rgb(31_42_36/0.18)]"
      style={{ top: PADDING, right: PADDING }}
    >
      <div style={PERFORATED}>
        <div className="size-full bg-white" />
      </div>
      {/* The postmark runs off the stamp as sea waves. */}
      <svg
        viewBox="0 0 150 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="absolute -left-[92px] top-9 w-[140px] -rotate-6 text-ink/45"
      >
        <circle cx="116" cy="32" r="29" />
        <circle cx="116" cy="32" r="22" strokeWidth="1" />
        {[16, 26, 36, 46].map((y) => (
          <path key={y} className="max-sm:hidden" d={`M0 ${y}q7-7 14 0t14 0 14 0 14 0 14 0 14 0`} />
        ))}
        <text
          x="116"
          y="37"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          className="font-mono text-[13px]"
        >
          {year}
        </text>
      </svg>
    </div>
  )
}

export function AirmailEdge() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-2 bg-[repeating-linear-gradient(-55deg,#0E6B4F_0_16px,transparent_16px_26px,#F2B632_26px_42px,transparent_42px_52px)]"
    />
  )
}

/** A stop written as a postcard: the message on the left, stamp and address on the right. */
export default function Postcard({ stop }: { stop: ExperienceStop }) {
  return (
    <div data-part="content" className="relative" style={{ padding: PADDING }}>
      <Stamp year={stop.year} />
      <div className="sm:grid sm:grid-cols-[1.55fr_1fr] sm:gap-x-8">
        <div className="flex flex-col">
          <h2
            id={`stop-${stop.id}`}
            className="flex min-h-[88px] flex-col pr-[104px] font-display text-lead font-semibold leading-tight sm:min-h-0 sm:pr-0"
          >
            {stop.href ? (
              <a
                href={stop.href}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start underline decoration-accent/40 decoration-2 underline-offset-[0.2em] transition-colors hover:text-accent hover:decoration-accent"
              >
                {stop.name}
              </a>
            ) : (
              stop.name
            )}
          </h2>
          <p className="mt-6 font-display text-[clamp(1.375rem,1rem+1.5vw,2.25rem)] font-medium leading-[1.14] tracking-[-0.02em] sm:mt-8">
            {stop.line}
          </p>
        </div>
        <ul className="mt-6 self-end border-ink/15 text-small sm:mt-0 sm:border-l sm:pl-6 sm:pt-32">
          {stop.details.map((detail, i) => (
            <li key={i} className="border-b border-ink/15 py-2">
              {detail}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-small">
        <span className="mr-1.5 text-ink/70">{stop.tagsLabel}</span>
        <ul aria-label={`${stop.name}: ${stop.tagsLabel}`} className="contents">
          {stop.tags.map((tag) => (
            <li key={tag} className="rounded-tag bg-white/70 px-2 py-0.5">
              {tag}
            </li>
          ))}
        </ul>
      </div>
      <AirmailEdge />
    </div>
  )
}
