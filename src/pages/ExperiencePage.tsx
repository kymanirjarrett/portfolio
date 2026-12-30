import { useState } from 'react'
import ErrorBoundary from '@/components/ErrorBoundary'
import CardSpiral from '@/components/experience/CardSpiral'
import { LOGO, PADDING, STAMP } from '@/components/experience/cardSize'
import Postcard, { type ExperienceStop } from '@/components/experience/Postcard'
import { education } from '@/data/education'
import { experience, type ExperienceItem } from '@/data/experience'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { cn } from '@/lib/utils'

const lastYear = (text: string) => text.match(/\d{4}$/)![0]

const educationStop: ExperienceStop = {
  id: 'education',
  name: education.school,
  href: education.url,
  logo: education.logo,
  tint: education.tint,
  line: education.line,
  caption: 'Education',
  details: [
    ...education.degrees.map((d) => (
      <>
        {d.name}
        {d.track && <span className="block text-[0.75rem] text-ink/70">{d.track}</span>}
      </>
    )),
    education.honors,
    `${education.gpa} GPA, graduating ${education.graduation}`,
  ],
  year: lastYear(education.graduation),
  tagsLabel: "Dean's List",
  tags: education.deansList,
}

function roleStop(item: ExperienceItem): ExperienceStop {
  return {
    id: item.id,
    name: item.company,
    logo: item.logo,
    tint: item.tint,
    line: item.line,
    caption: item.role,
    details: [<span className="font-semibold">{item.role}</span>, item.period],
    year: lastYear(item.period),
    tagsLabel: 'Picked up',
    tags: item.stack,
  }
}

// Education first, then each role, most recent first.
const stops = [educationStop, ...experience.map(roleStop)]

export default function ExperiencePage() {
  const reduced = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const webGL = useWebGL() && !failed
  // Too short to read a whole postcard, such as a phone on its side.
  const short = useMediaQuery('(max-height: 539px), (max-width: 639px) and (max-height: 599px)')

  if (webGL && !reduced && !short)
    return (
      <ErrorBoundary onError={() => setFailed(true)}>
        <CardSpiral stops={stops} />
      </ErrorBoundary>
    )

  const inset = PADDING + (STAMP - LOGO) / 2
  return (
    <main id="main-content" className="with-rail bg-canvas pb-section pt-28 lg:pt-24">
      {/* This list is also the prerendered page. It waits, so most visitors go
          straight to the spiral, but it still shows up if the spiral is slow. */}
      <div className={cn('px-gutter', !short && 'enter-up [--delay:1500ms]')}>
        <h1 className="heading-display text-[clamp(2.75rem,1.6rem+5vw,8rem)] leading-[0.95] tracking-[-0.03em]">
          Experience
        </h1>
        <div className="mt-10 max-w-[760px] space-y-6">
          {stops.map((stop) => (
            <article
              key={stop.id}
              data-exit
              aria-labelledby={`stop-${stop.id}`}
              className="relative rounded-[3px]"
              style={{ backgroundColor: stop.tint }}
            >
              <Postcard stop={stop} />
              <img
                src={stop.logo}
                alt=""
                className="absolute object-contain"
                style={{ top: inset, right: inset, width: LOGO, height: LOGO }}
              />
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
