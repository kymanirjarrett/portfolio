import ProjectList from '@/components/ProjectList'
import { PageHeader } from '@/components/PageLayout'
import { projects } from '@/data/projects'

export default function ProjectsPage() {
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
