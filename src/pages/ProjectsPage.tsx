import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import ErrorBoundary from '@/components/ErrorBoundary'
import ProjectList from '@/components/ProjectList'
import { PageHeader } from '@/components/PageLayout'
import ProjectRibbon from '@/components/projects/ProjectRibbon'
import ProjectSheet from '@/components/projects/ProjectSheet'
import type { Column, NameSpot } from '@/components/projects/RibbonScene'
import { projectPath, projects } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { cn } from '@/lib/utils'

export default function ProjectsPage() {
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const webGL = useWebGL() && !failed
  // Too short for the ribbon and the text, such as a phone on its side.
  const short = useMediaQuery('(max-height: 479px)')
  const open = projects.find((p) => projectPath(p) === pathname) ?? null
  const ribbon = webGL && !reduced && !short
  const [drawn, setDrawn] = useState(false)
  const onDrawn = useCallback(() => setDrawn(true), [])
  // A ribbon that comes back has to draw itself again first.
  useEffect(() => {
    if (!ribbon) setDrawn(false)
  }, [ribbon])
  const from = useRef<NameSpot | null>(null)
  const home = useRef<() => NameSpot | null>(() => null)
  const column = useRef<Column>({ gap: 0 })

  return (
    <main id="main-content">
      {ribbon ? (
        <ErrorBoundary onError={() => setFailed(true)}>
          <ProjectRibbon
            projects={projects}
            open={open}
            from={from}
            home={home}
            column={column}
            onDrawn={onDrawn}
          />
        </ErrorBoundary>
      ) : (
        // This list is also the prerendered page. It waits, so most visitors go
        // straight to the ribbon, but it still shows up if the ribbon is slow.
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
            drawn={ribbon && drawn}
            from={from}
            home={home}
            column={column}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
