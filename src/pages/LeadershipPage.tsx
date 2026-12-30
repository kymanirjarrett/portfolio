import LeadershipList from '@/components/LeadershipList'
import { PageHeader } from '@/components/PageLayout'
import { leadership } from '@/data/leadership'

export default function LeadershipPage() {
  return (
    <main id="main-content" className="with-rail enter-ripple relative isolate">
      <div aria-hidden="true" className="sea-beside enter-fade absolute inset-0 -z-10" />
      <PageHeader title="Outside of code" back={{ label: 'Back to home', to: '/' }} />
      <div className="page-grid pb-section">
        <LeadershipList items={leadership} headingLevel="h2" />
      </div>
    </main>
  )
}
