import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import Icon from './icons'
import { TABS, tabFor } from './tabs'

/** Floats over the screen. The pill behind the current tab slides to whichever is chosen. */
export default function TabBar({
  tabs,
  screen,
  onOpen,
}: {
  tabs: string[]
  screen: string
  onOpen: (tab: string) => void
}) {
  const current = tabFor(screen, tabs)
  return (
    <nav
      aria-label="App tabs"
      className="subspot-tabs"
      style={{ '--tabs': tabs.length, '--at': tabs.indexOf(current) } as CSSProperties}
    >
      <span aria-hidden="true" className="subspot-pill" />
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          data-tab={tab}
          aria-current={tab === current ? 'page' : undefined}
          onClick={() => onOpen(tab)}
          className={cn(
            'relative grid h-[54px] min-w-0 flex-1 content-center justify-items-center gap-[3px] rounded-full text-[11px] font-semibold leading-tight transition-colors',
            tab !== current && 'text-[--quiet]'
          )}
        >
          <Icon name={tab} />
          {TABS[tab]}
        </button>
      ))}
    </nav>
  )
}
