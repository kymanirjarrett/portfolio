import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import NameGrid2D from '@/components/home/NameGrid2D'
import { useIdleStage } from '@/hooks/useIdleStage'
import { useInViewport } from '@/hooks/useInViewport'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useNameToggle } from '@/hooks/useNameToggle'
import { usePageVisible } from '@/hooks/usePageVisible'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { sceneDrawn, siteOpen } from '@/lib/firstLoad'
import { cn } from '@/lib/utils'

// One lazy chunk holds three.js and the scene.
const HomeScene = lazy(() => import('@/components/home/HomeScene'))

const linkClass =
  'font-medium text-ink underline decoration-accent/50 decoration-2 underline-offset-[0.2em] transition-colors hover:text-accent hover:decoration-accent'

const textClass = 'space-y-3 [text-wrap:pretty] xl:pointer-events-auto xl:w-[min(21vw,300px)]'

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
    </a>
  )
}

function Internal({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={linkClass}>
      {children}
    </Link>
  )
}

export default function Home() {
  const stageRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const webGL = useWebGL()
  const phone = !useMediaQuery('(min-width: 640px)')
  const onScreen = useInViewport(stageRef)
  const visible = usePageVisible()
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => {
    setReady(true)
    sceneDrawn()
  }, [])
  // The palm and the name make their entrance once the loading screen is out of the way.
  const [open, setOpen] = useState(false)
  useEffect(() => void siteOpen.then(() => setOpen(true)), [])
  const { graph, handlers } = useNameToggle(!reduced && open && (ready || !webGL))
  const idle = useIdleStage(1, webGL) > 0

  return (
    <main id="main-content" className="relative isolate overflow-hidden sm:pt-6">
      {/* The palm and the name. The scene keeps its proportions at every size (see
          Frame in HomeScene), so the heading and the name control sit on it with
          plain percentages. */}
      <div
        ref={stageRef}
        className="relative h-[144vw] sm:h-[max(560px,min(82svh,88vw))] xl:h-[max(680px,min(100svh-24px,88vw))]"
      >
        <div
          aria-hidden="true"
          className="enter-fade absolute inset-0 -z-10 sm:-top-6 bg-gradient-to-b from-sky-deep from-0% via-sky via-45% to-canvas to-80%"
        />
        <div
          aria-hidden="true"
          data-exit="bottom"
          className="absolute inset-0 max-xl:[mask-image:linear-gradient(#000_95%,transparent)]"
        >
          {!webGL && (
            <img
              src="/palm-poster.webp"
              alt=""
              decoding="async"
              className="enter-fallback absolute left-1/2 top-0 h-full max-w-none -translate-x-1/2 [mask-image:linear-gradient(90deg,transparent,#000_20%,#000_80%,transparent)] max-sm:scale-[0.65]"
            />
          )}
          {idle && (
            <Suspense fallback={null}>
              <div
                className={cn(
                  'absolute inset-0 transition-opacity duration-700',
                  !ready && 'opacity-0'
                )}
              >
                <HomeScene
                  active={onScreen && visible}
                  reduced={reduced}
                  waiting={!open}
                  graph={graph}
                  phone={phone}
                  onReady={onReady}
                />
              </div>
            </Suspense>
          )}
        </div>

        <h1
          id="home-heading"
          className="enter-up absolute left-gutter top-[57%] sm:top-[62%] z-10 font-display text-[clamp(2rem,1.2rem+2.6vw,3.6rem)] font-semibold leading-none tracking-[-0.03em]"
        >
          Hey, I'm<span className="sr-only"> Kymani Jarrett</span>
        </h1>

        {/* The name in blocks. Decorative for screen readers (the h1 carries the
            name), but a real control: hover, focus, or tap plays the graph. */}
        <div
          role="button"
          tabIndex={0}
          aria-pressed={graph}
          aria-label="Show the name as a contribution graph"
          className="absolute left-1/2 top-[65.5%] z-10 h-[14%] w-full sm:aspect-[23/3] sm:h-[22%] sm:max-w-full sm:top-[75.5%] sm:w-auto -translate-x-1/2 cursor-pointer touch-manipulation select-none rounded-lg"
          {...handlers}
        >
          {!webGL && (
            <NameGrid2D
              graph={graph}
              reduced={reduced}
              className="enter-fallback absolute inset-x-0 top-1/2 -translate-y-1/2"
            />
          )}
        </div>
      </div>

      {/* Beside the trunk on large screens, under the scene on smaller ones. */}
      <section
        aria-labelledby="home-heading"
        className="relative z-10 grid gap-x-10 gap-y-3 px-gutter pb-12 pt-3 text-body max-sm:-mt-[18vw] sm:grid-cols-2 xl:pointer-events-none xl:absolute xl:inset-x-0 xl:top-[30%] xl:flex xl:justify-between xl:p-0 xl:px-gutter"
      >
        <div className={textClass}>
          <p className="enter-up [--delay:250ms]">
            A software engineer studying IT and Cybersecurity at the{' '}
            <External href="https://www.uc.edu">University of Cincinnati</External>.
          </p>
          <p className="enter-up [--delay:360ms]">
            Previously a Software Engineer Intern at{' '}
            <External href="https://www.jmsmucker.com">The J.M. Smucker Co.</External>, I shipped
            keyless CI/CD and data pipelines on AWS.
          </p>
        </div>
        <div className={textClass}>
          <p className="enter-up [--delay:470ms]">
            Before that, I built full-stack apps for Fortune 500 clients at the{' '}
            <External href="https://www.cech.uc.edu/Academics/school-of-information-technology/centers/itsolutionscenter.html">
              UC IT Solutions Center
            </External>
            .
          </p>
          <p className="enter-up [--delay:580ms]">
            Outside of work, I'm building <Internal to="/projects">projects</Internal> that improve
            the lives of those around me, and leading organizations like{' '}
            <External href="https://www.colorstack.org">ColorStack@UC</External> and{' '}
            <Internal to="/leadership">Bearcat Buddies</Internal>.
          </p>
        </div>
      </section>
    </main>
  )
}
