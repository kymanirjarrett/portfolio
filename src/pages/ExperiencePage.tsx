import CardSpiral from '@/components/experience/CardSpiral'
import StopContent, { type ExperienceStop } from '@/components/experience/StopContent'
import StackTags from '@/components/StackTags'
import { education } from '@/data/education'
import { experience, type ExperienceItem } from '@/data/experience'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'

const educationStop: ExperienceStop = {
  id: 'education',
  name: education.school,
  logo: education.logo,
  header: (
    <>
      <h2 id="stop-education" className="heading-card">
        <a
          href={education.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-accent/40 decoration-2 underline-offset-[0.18em] transition-colors hover:text-accent hover:decoration-accent"
        >
          {education.school}
        </a>
      </h2>
      <p className="mt-1 font-display font-medium text-accent">Education</p>
    </>
  ),
  body: (
    <>
      <ul className="space-y-2 text-lead">
        {education.degrees.map((d) => (
          <li key={d.name}>
            {d.name}
            {d.track && <span className="block text-body text-muted">{d.track} track</span>}
          </li>
        ))}
      </ul>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 sm:max-w-sm">
        <div>
          <dt className="text-small text-muted">Graduating</dt>
          <dd className="font-display text-lead font-semibold">{education.graduation}</dd>
        </div>
        <div>
          <dt className="text-small text-muted">GPA</dt>
          <dd className="font-display text-lead font-semibold tabular-nums">{education.gpa}</dd>
        </div>
      </dl>
      <div className="mt-6">
        <p className="text-small text-muted">Dean's List, {education.deansList.length} semesters</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {education.deansList.map((semester) => (
            <li
              key={semester}
              className="flex items-center gap-2 rounded-md bg-canvas/70 py-1 pl-1 pr-2.5 text-small ring-1 ring-inset ring-ink/10"
            >
              <span aria-hidden="true" className="size-4 rounded-[3px] bg-level-4" />
              {semester}
            </li>
          ))}
        </ul>
      </div>
    </>
  ),
}

function roleStop(item: ExperienceItem): ExperienceStop {
  return {
    id: item.id,
    name: item.company,
    logo: item.logo,
    header: (
      <>
        <h2 id={`stop-${item.id}`} className="heading-card">
          {item.company}
        </h2>
        <p className="mt-1 font-display font-medium text-accent">{item.role}</p>
        <p className="text-small tabular-nums text-muted">{item.period}</p>
      </>
    ),
    body: (
      <>
        <ul className="space-y-3">
          {item.bullets.map((bullet) => (
            <li key={bullet} className="relative pl-5">
              <span aria-hidden className="absolute left-0 top-[0.7em] h-px w-2.5 bg-ink/40" />
              {bullet}
            </li>
          ))}
        </ul>
        <StackTags items={item.stack} label={`${item.company} stack`} className="mt-6" />
      </>
    ),
  }
}

// Story order: education first, then each role from oldest to newest.
const stops = [educationStop, ...[...experience].reverse().map(roleStop)]

export default function ExperiencePage() {
  const reduced = useReducedMotion()
  const webGL = useWebGL()

  if (webGL && !reduced) return <CardSpiral stops={stops} />

  return (
    <main id="main-content" className="bg-canvas px-gutter pb-section pt-28">
      <h1 className="font-display text-[clamp(1.75rem,1.2rem+2vw,3rem)] font-semibold leading-tight tracking-[-0.02em]">
        Experience
      </h1>
      <div className="mt-10 max-w-[680px] space-y-6">
        {stops.map((stop) => (
          <article
            key={stop.id}
            aria-labelledby={`stop-${stop.id}`}
            className="relative rounded-[20px] bg-white"
          >
            <StopContent stop={stop} />
            <img src={stop.logo} alt="" className="absolute left-7 top-7 size-16 object-contain" />
          </article>
        ))}
      </div>
    </main>
  )
}
