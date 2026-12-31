import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import Icon from './icons'
import { Title } from './parts'
import { TABS } from './tabs'

const HOLD_MS = 500

interface MoreProps {
  pins: string[]
  onOpen: (tab: string) => void
  /** Pins or unpins a tab. The icon is where it flies from. */
  onPin: (tab: string, icon: Element) => void
}

/** Everything that can be pinned to the tab bar. */
export default function More({ pins, onOpen, onPin }: MoreProps) {
  const [holding, setHolding] = useState<string | null>(null)
  const timer = useRef<number>()
  /** The click that ends a long press should not open the screen too. */
  const held = useRef(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function hold(tab: string, icon: Element) {
    held.current = false
    if (pins.includes(tab)) return
    setHolding(tab)
    timer.current = window.setTimeout(() => {
      held.current = true
      setHolding(null)
      onPin(tab, icon)
    }, HOLD_MS)
  }
  function letGo() {
    window.clearTimeout(timer.current)
    setHolding(null)
  }

  return (
    <>
      <Title>More</Title>
      <p className="text-[--quiet]">Press and hold anything to pin it to your tab bar.</p>
      <ul className="mt-3">
        {['whatif', 'club', 'settings', 'home', 'matches', 'season'].map((tab) => {
          const pinned = pins.includes(tab)
          return (
            <li
              key={tab}
              className={cn(
                'flex items-center gap-3 border-b border-[--line] py-2.5 transition-transform duration-500 ease-out motion-reduce:transition-none',
                holding === tab && 'scale-[0.96]'
              )}
            >
              <button
                type="button"
                className="flex flex-1 select-none items-center gap-3 text-left text-[16px] font-medium [-webkit-touch-callout:none]"
                onPointerDown={(e) => hold(tab, e.currentTarget.firstElementChild!)}
                onPointerUp={letGo}
                onPointerLeave={letGo}
                onPointerCancel={letGo}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (!held.current) onOpen(tab)
                  held.current = false
                }}
              >
                <span className="grid size-11 place-items-center rounded-xl bg-[--surface]">
                  <Icon name={tab} />
                </span>
                {TABS[tab]}
              </button>
              <button
                type="button"
                aria-label={`${pinned ? 'Unpin' : 'Pin'} ${TABS[tab]}`}
                disabled={pinned && pins.length === 1}
                className="min-h-11 rounded-full bg-[--surface] px-3.5 font-semibold disabled:opacity-40"
                onClick={(e) =>
                  onPin(tab, e.currentTarget.previousElementSibling!.firstElementChild!)
                }
              >
                {pinned ? 'Unpin' : 'Pin'}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
