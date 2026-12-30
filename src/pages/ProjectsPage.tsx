import { useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import ProjectList from '@/components/ProjectList'
import { PageHeader } from '@/components/PageLayout'
import ProjectSheet, { type Box } from '@/components/projects/ProjectSheet'
import ProjectWall from '@/components/projects/ProjectWall'
import { projectPath, projects } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { cn } from '@/lib/utils'

export default function ProjectsPage() {
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const webGL = useWebGL()
  // Too short for the windows and the names, such as a phone on its side.
  const short = useMediaQuery('(max-height: 479px)')
  const open = projects.find((p) => projectPath(p) === pathname) ?? null
  const from = useRef<Box | null>(null)
  const measure = useRef<() => Box | null>(() => null)

  return (
    <main id="main-content">
      {webGL && !reduced && !short ? (
        <ProjectWall projects={projects} open={open} from={from} measure={measure} />
      ) : (
        // This list is also the prerendered page. It waits, so most visitors go
        // straight to the wall, but it still shows up if the wall is slow.
        !open && (
          <div className={cn('with-rail', !short && 'enter-up [--delay:1500ms]')}>
            <PageHeader title="Things I've built" back={{ label: 'Back to home', to: '/' }} />
            <div className="page-grid overflow-x-clip pb-section">
              <ProjectList projects={projects} headingLevel="h2" />
            </div>
          </div>
        )
      )}
      <AnimatePresence initial={false}>
        {open && (
          <ProjectSheet
            key="sheet"
            project={open}
            animated={!reduced}
            from={from}
            measure={measure}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
