import ProjectList from '@/components/ProjectList'
import { PageHeader } from '@/components/PageLayout'
import ProjectWall from '@/components/projects/ProjectWall'
import { projects } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'
import { cn } from '@/lib/utils'

export default function ProjectsPage() {
  const reduced = useReducedMotion()
  const webGL = useWebGL()
  // Too short for the windows and the names, such as a phone on its side.
  const short = useMediaQuery('(max-height: 479px)')

  if (webGL && !reduced && !short) return <ProjectWall projects={projects} />

  // This list is also the prerendered page. It waits, so most visitors go
  // straight to the wall, but it still shows up if the wall is slow.
  return (
    <main id="main-content" className="with-rail">
      <div className={cn(!short && 'enter-up [--delay:1500ms]')}>
        <PageHeader title="Things I've built" back={{ label: 'Back to home', to: '/' }} />
        <div className="page-grid overflow-x-clip pb-section">
          <ProjectList projects={projects} headingLevel="h2" />
        </div>
      </div>
    </main>
  )
}
