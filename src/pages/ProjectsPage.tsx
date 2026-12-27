import ProjectList from '@/components/ProjectList'
import { PageHeader } from '@/components/PageLayout'
import ProjectWall from '@/components/projects/ProjectWall'
import { projects } from '@/data/projects'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useWebGL } from '@/hooks/useWebGL'

export default function ProjectsPage() {
  const reduced = useReducedMotion()
  const webGL = useWebGL()
  // Too short for the windows and the names, such as a phone on its side.
  const short = useMediaQuery('(max-height: 479px)')

  if (webGL && !reduced && !short) return <ProjectWall projects={projects} />

  // This list is also the prerendered page.
  return (
    <main id="main-content" className="with-rail">
      <PageHeader
        title="Things I've built"
        back={{ label: 'Back to home', to: '/' }}
        enter="drop"
      />
      <div className="page-grid enter-up overflow-x-clip pb-section [--delay:420ms]">
        <ProjectList projects={projects} headingLevel="h2" />
      </div>
    </main>
  )
}
