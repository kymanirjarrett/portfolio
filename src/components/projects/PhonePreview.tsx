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
  const { label, still, screens, start, App } = preview
  const [screen, setScreen] = useState(start)
  // The prerendered page has the picture, so the first render has to match it.
  const [live, setLive] = useState(false)
  useEffect(() => setLive(true), [])

  const picture = <img {...still} width={786} height={1704} className="w-full" />
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col items-center gap-6 lg:h-full lg:min-h-0 lg:flex-row lg:justify-center xl:justify-start xl:gap-8',
        enters && 'enter-pictures [--delay:60ms]'
      )}
    >
      {/* Text stays at its real size on short screens, and the phone gets shorter instead. */}
      <div
        role="group"
        aria-label={label}
        data-lands="live"
        className="relative h-[min(852px,85svh)] w-full max-w-[393px] shrink-0 overflow-hidden rounded-[54px] bg-white shadow-[0_0_0_3px_#0D0D0D] lg:h-[min(852px,calc(100%-3.5rem))]"
      >
        {live ? (
          <ErrorBoundary fallback={picture}>
            <Suspense fallback={picture}>
              <App screen={screen} onScreen={setScreen} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          picture
        )}
      </div>
      {live && (
        <ul className="flex w-full gap-1 overflow-x-auto p-1 lg:hidden xl:flex xl:w-auto xl:flex-1 xl:flex-col xl:overflow-visible">
          {screens.map(({ id, name, line }) => (
            <li key={id} className="shrink-0">
              <button
                type="button"
                aria-current={id === screen || undefined}
                onClick={() => setScreen(id)}
                className={cn(
                  'min-h-11 whitespace-nowrap rounded-xl px-3.5 py-2 text-left font-medium transition-colors xl:w-full xl:max-w-[18rem] xl:whitespace-normal',
                  id === screen ? 'bg-ink/[0.06]' : 'text-muted hover:text-ink'
                )}
              >
                {name}
                {id === screen && (
                  <span className="hidden text-small font-normal xl:block">{line}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
