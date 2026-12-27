import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useIsPresent } from 'motion/react'
import SeaBackdrop from '@/components/case/SeaBackdrop'
import StackTags from '@/components/StackTags'
import StatusMarker from '@/components/StatusMarker'
import { caseStudies, type CaseSection } from '@/data/caseStudies'
import { projects, type Project } from '@/data/projects'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { cn } from '@/lib/utils'

const CaseSphere = lazy(() => import('@/components/case/CaseSphere'))

function Flow({ steps }: { steps: NonNullable<CaseSection['flow']> }) {
  return (
    <ol className="mt-8 flex flex-col gap-10 lg:mt-14">
      {steps.map(({ name, does, via }) => (
        <li key={name} className="relative flex-1 rounded-2xl bg-white p-4 text-small">
          {via && (
            <span className="absolute bottom-full left-7 flex h-10 items-center border-l-[3px] border-ink pl-3 font-semibold text-accent">
              {via}
            </span>
          )}
          <span className="block text-lead font-semibold leading-tight">{name}</span>
          {does}
        </li>
      ))}
    </ol>
  )
}

function Scores({ scores }: { scores: NonNullable<CaseSection['scores']> }) {
  return (
    <div className="mt-7 text-body">
      <dl>
        {scores.map(({ name, value, own }) => (
          <div
            key={name}
            className={cn(
              'grid grid-cols-[6.6em_1fr_3em] items-center gap-3 py-2',
              own && 'font-bold'
            )}
          >
            <dt>{name}</dt>
            <span aria-hidden="true" className="relative h-[3px] bg-ink/25">
              <span
                className={cn(
                  'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full',
                  own ? 'h-7 w-7 bg-accent' : 'h-4 w-4 bg-ink/80'
                )}
                style={{ left: `${((value - 0.94) / 0.05) * 100}%` }}
              />
            </span>
            <dd>{value.toFixed(3)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-small">
        Log loss. Further left is better. The scale runs from 0.94 to 0.99.
      </p>
    </div>
  )
}

/** One part of the story, on the right or the left. Pictures run off that side of the page. */
function Section({ section, left }: { section: CaseSection; left: boolean }) {
  const { title, text, picture, flow, scores } = section
  const ref = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  // Once in view the text drops in, and it stays.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return setSeen(true)
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), {
      rootMargin: '0px 0px -22% 0px',
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  const drop = cn('drop', seen && 'dropped')
  return (
    <section
      ref={ref}
      className={cn(
        'relative w-[92vw] pb-[6vh] pt-[7vh] lg:w-[57vw]',
        picture ? 'lg:pb-[29vh] lg:pt-[14vh]' : 'lg:pb-[24vh] lg:pt-[20vh]',
        !left && 'ml-auto'
      )}
    >
      {picture && (
        <img
          src={picture.src}
          alt={picture.alt}
          loading="lazy"
          width={1800}
          height={1125}
          className={cn(
            'aspect-[16/10] w-full bg-white object-cover shadow-[0_34px_70px_-34px_rgb(3_50_72/0.75)]',
            left ? 'rounded-r-2xl' : 'rounded-l-2xl'
          )}
          style={{ objectPosition: picture.focus ?? '50% 0' }}
        />
      )}
      <h2
        className={cn(
          drop,
          'relative z-20 font-display font-bold tracking-[-0.035em]',
          picture
            ? 'mt-[-0.8em] text-[clamp(1.9rem,4.5vw,5.1rem)] leading-[1.16] text-white lg:mt-[-0.95em]'
            : 'text-[clamp(2.1rem,4.5vw,5.1rem)] leading-[1.1]',
          picture && (left ? 'text-right lg:-mr-[4.5vw]' : '-ml-[3vw] lg:-ml-[4.5vw]'),
          !picture && (left ? 'ml-gutter lg:ml-[max(16vw,14rem)]' : 'ml-3 lg:ml-[5vw]')
        )}
      >
        <span className={cn(picture && 'case-title')}>{title}</span>
      </h2>
      <div
        className={cn(
          drop,
          'relative z-20 mt-6 max-w-[35em] text-lead [transition-delay:140ms]',
          left ? 'ml-gutter mr-3 lg:ml-[max(16vw,14rem)] lg:mr-0' : 'ml-3 mr-gutter lg:ml-[5vw]'
        )}
      >
        <p>{text}</p>
        {flow && <Flow steps={flow} />}
        {scores && <Scores scores={scores} />}
      </div>
    </section>
  )
}

/** The next project's window. A click opens it to fill the screen, then moves on. */
function NextProject({ project }: { project: Project }) {
  const navigate = useNavigate()
  const present = useIsPresent()
  const reduced = useReducedMotion()
  const picture = useRef<HTMLImageElement>(null)
  const src = caseStudies[project.id][0].picture?.src ?? project.preview
  const cover = useRef<HTMLDivElement>(null)
  const opening = useRef<Animation | null>(null)

  // Going straight back revives this page with the window still open.
  useEffect(() => {
    if (!present) return
    opening.current?.cancel()
    opening.current = null
  }, [present])

  function open(e: MouseEvent) {
    // Leave "open in a new tab" to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduced || !cover.current!.animate)
      return
    e.preventDefault()
    if (opening.current) return
    const { left, top, width, height } = picture.current!.getBoundingClientRect()
    const { innerWidth, innerHeight } = window
    opening.current = cover.current!.animate(
      [
        {
          visibility: 'visible',
          clipPath: `inset(${top}px ${innerWidth - left - width}px ${innerHeight - top - height}px ${left}px)`,
        },
        { visibility: 'visible', clipPath: 'inset(0px 0px 0px 0px)' },
      ],
      { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.2, 1)', fill: 'forwards' }
    )
    opening.current.onfinish = () => navigate(project.caseStudy)
  }

  return (
    <>
      <Link
        to={project.caseStudy}
        onClick={open}
        className="group relative z-20 mt-[8vh] block h-[min(64vh,37.5rem)] overflow-hidden bg-[#03425F] text-white focus-visible:outline-offset-[-6px] focus-visible:outline-white"
      >
        <img
          ref={picture}
          src={src}
          alt=""
          loading="lazy"
          className="absolute right-0 top-0 h-full w-[62%] object-cover object-left-top transition-transform duration-700 ease-out-expo group-hover:scale-105"
        />
        <span className="absolute inset-0 bg-[linear-gradient(90deg,#03425F_44%,transparent_80%)]" />
        <span className="absolute left-gutter top-[28%] font-display lg:left-[max(16vw,14rem)]">
          <span className="block text-lead">Next project</span>
          <span className="block max-w-[5em] text-[clamp(2.5rem,7vw,7.5rem)] font-bold leading-none tracking-[-0.035em]">
            {project.shortTitle ?? project.title}
          </span>
        </span>
      </Link>
      <div
        ref={cover}
        aria-hidden="true"
        className="invisible fixed inset-0 z-30 bg-cover bg-top"
        style={{ backgroundImage: `url(${src})` }}
      />
    </>
  )
}

export default function CaseStudyPage() {
  const { pathname } = useLocation()
  const at = projects.findIndex((p) => p.caseStudy === pathname)
  const project = projects[at]
  const story = caseStudies[project.id]
  const [uses] = useState(() => story.map((s) => s.uses))
  const page = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const sphere = useWebGL() && !reduced
  const { shortTitle, title, kind, description, liveUrl, repoUrl, stack, inDevelopment } = project
  const name = shortTitle ?? title

  return (
    <main id="main-content" ref={page} className="relative overflow-x-clip">
      <SeaBackdrop />

      {/* Haze behind the page links, so they stay readable over a picture. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-10 hidden h-72 w-96 bg-[radial-gradient(farthest-side_at_0_0,theme(colors.canvas)_60%,transparent)] lg:block"
      />

      <header className="relative z-20 px-gutter pt-28 lg:min-h-[96svh] lg:w-[57vw] lg:pb-10 lg:pl-[max(16vw,14rem)] lg:pr-0 lg:pt-[clamp(8rem,19vh,13rem)]">
        <h1 className="enter-wipe -ml-[0.05em] font-display text-[clamp(3.25rem,8.6vw,9.75rem)] font-bold leading-[0.92] tracking-[-0.04em]">
          {name}
        </h1>
        <div className="enter-up [--delay:250ms]">
          <p className="mt-5 flex flex-wrap items-center gap-4 font-display text-lead font-semibold text-muted">
            {kind}
            {inDevelopment && <StatusMarker />}
          </p>
          <p className="mt-3 max-w-[33em] text-lead">{description}</p>
        </div>
        {(liveUrl || repoUrl) && (
          <div className="enter-up mt-8 flex flex-wrap gap-3 [--delay:400ms]">
            {liveUrl && (
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="btn-tide">
                <span>Website</span>
              </a>
            )}
            {repoUrl && (
              <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="btn-tide">
                <span>Source Code</span>
              </a>
            )}
          </div>
        )}
        {/* The sphere says this in 3D. Without it, and to screen readers, it is a list. */}
        <StackTags
          items={stack}
          label={`${name} stack`}
          className={sphere ? 'sr-only' : 'mt-8 max-w-[36rem]'}
        />
      </header>

      {sphere && (
        <div
          ref={box}
          className="pointer-events-none mx-auto aspect-square w-[94vw] max-w-lg lg:fixed lg:left-0 lg:top-0 lg:w-[min(43vw,92vh)] lg:max-w-none"
        >
          <Suspense fallback={null}>
            <CaseSphere names={stack} uses={uses} page={page} box={box} />
          </Suspense>
        </div>
      )}

      <div className="relative">
        {story.map((section, i) => (
          <Section key={section.title} section={section} left={i % 2 === 1} />
        ))}
        <NextProject project={projects[(at + 1) % projects.length]} />
      </div>
    </main>
  )
}
