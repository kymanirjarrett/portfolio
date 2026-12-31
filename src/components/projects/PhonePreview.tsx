import { Suspense, useEffect, useState } from 'react'
import ErrorBoundary from '@/components/ErrorBoundary'
import type { Preview } from '@/data/projects'
import { cn } from '@/lib/utils'

/**
 * A working phone on the sheet, in place of pictures. The opened card lands on it and fades
 * into the live screen (see RibbonScene). A still picture holds its place until the app's
 * code arrives, and stays if it never does.
 */
export default function PhonePreview({ preview, enters }: { preview: Preview; enters: boolean }) {
  const { label, still, App } = preview
  // The prerendered page has the picture, so the first render has to match it.
  const [live, setLive] = useState(false)
  useEffect(() => setLive(true), [])

  const picture = <img {...still} width={786} height={1704} className="w-full" />
  return (
    <div
      className={cn(
        'flex items-center justify-center lg:h-full lg:min-h-0',
        enters && 'enter-pictures [--delay:60ms]'
      )}
    >
      {/* Text stays at its real size on short screens, and the phone gets shorter instead. */}
      <div
        role="group"
        aria-label={label}
        data-lands="live"
        className="relative h-[min(852px,85svh)] w-full max-w-[393px] overflow-hidden rounded-[54px] bg-white shadow-[0_0_0_3px_#0D0D0D] lg:h-[min(852px,calc(100%-3.5rem))]"
      >
        {live ? (
          <ErrorBoundary fallback={picture}>
            <Suspense fallback={picture}>
              <App />
            </Suspense>
          </ErrorBoundary>
        ) : (
          picture
        )}
      </div>
    </div>
  )
}
