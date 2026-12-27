import { PageHeader } from '@/components/PageLayout'

export default function NotFoundPage() {
  return (
    <main id="main-content" className="with-rail min-h-screen">
      <PageHeader title="Nothing here" back={{ label: 'Back to home', to: '/' }}>
        <p className="col-span-12 max-w-measure text-lead">
          This page does not exist, or it moved.
        </p>
      </PageHeader>
    </main>
  )
}
