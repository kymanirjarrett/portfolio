import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import '@fontsource-variable/inter'
import './subspot.css'
import type { PreviewAppProps } from '@/data/projects'
import { clubs, matches } from '@/data/subspot'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import Club from './Club'
import Home from './Home'
import MatchDetail from './MatchDetail'
import Matches from './Matches'
import More from './More'
import Season, { type Scenario } from './Season'
import Settings from './Settings'
import TabBar from './TabBar'
import { togglePin } from './tabs'
import WhatIf from './WhatIf'

const FEATURED = matches.findIndex((m) => clubs[m.home].name === 'Brentford')

/** A working preview of Subspot's next design, for PhonePreview to show. */
export default function SubspotApp({ screen, onScreen }: PreviewAppProps) {
  const [followed, setFollowed] = useState(0)
  const [club, setClub] = useState(0)
  const [match, setMatch] = useState(FEATURED)
  const [scenario, setScenario] = useState<Scenario>('brentford')
  const [pins, setPins] = useState(['home', 'matches', 'season'])
  const [dark, setDark] = useState(false)
  const app = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  // The button that changed the screen is often gone with the old one. Without this, the
  // focus would leave the phone, and the arrow keys would change the project again.
  const before = useRef(screen)
  useEffect(() => {
    if (before.current === screen) return
    before.current = screen
    if (document.activeElement === document.body) view.current?.focus({ preventScroll: true })
  }, [screen])

  const openMatch = (i: number) => {
    setMatch(i)
    onScreen('match')
  }

  /** The icon lifts out of its row and flies to its new tab. */
  function pin(tab: string, icon: Element) {
    const next = togglePin(pins, tab)
    flushSync(() => setPins(next))
    const bar = app.current?.querySelector<HTMLElement>('.subspot-tabs')
    if (next.length < pins.length || reduced || !bar || !app.current) return
    const root = app.current.getBoundingClientRect()
    const from = icon.getBoundingClientRect()
    // The bar is still growing, so work out where the tab will end up.
    const cell = parseFloat(getComputedStyle(bar).getPropertyValue('--most')) || 80
    const tabs = next.length + 1
    const size = Math.min(cell, (root.width - 34) / tabs)
    const start = [
      from.left - root.left + from.width / 2 - 11,
      from.top - root.top + from.height / 2 - 11,
    ]
    const end = [
      root.width / 2 + (next.indexOf(tab) + 0.5 - tabs / 2) * size - 11,
      bar.querySelector('svg')!.getBoundingClientRect().top - root.top,
    ]
    const flying = document.createElement('span')
    flying.className = 'subspot-flying'
    flying.append(icon.querySelector('svg')!.cloneNode(true))
    app.current.append(flying)
    const at = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`
    flying.animate(
      [
        { transform: at(start[0], start[1], 1.2) },
        { transform: at((start[0] + end[0]) / 2, start[1] - 30, 1.7), offset: 0.35 },
        { transform: at(end[0], end[1], 1) },
      ],
      { duration: 620, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' }
    ).onfinish = () => flying.remove()
  }

  const screens: Record<string, () => JSX.Element> = {
    home: () => (
      <Home
        club={followed}
        onMatch={openMatch}
        onSeason={() => {
          setScenario('brentford')
          onScreen('season')
        }}
        onWhatIf={(i) => {
          setMatch(i)
          onScreen('whatif')
        }}
      />
    ),
    matches: () => <Matches featured={FEATURED} onMatch={openMatch} />,
    match: () => (
      <MatchDetail
        match={matches[match]}
        onBack={() => onScreen('matches')}
        onWhatIf={() => onScreen('whatif')}
      />
    ),
    whatif: () => <WhatIf match={matches[match]} onBack={() => onScreen('match')} />,
    season: () => (
      <Season
        scenario={scenario}
        onScenario={setScenario}
        onClub={(i) => {
          setClub(i)
          onScreen('club')
        }}
      />
    ),
    club: () => <Club club={club} onBack={() => onScreen('season')} />,
    more: () => <More pins={pins} onOpen={onScreen} onPin={pin} />,
    settings: () => (
      <Settings
        club={followed}
        onClub={(i) => {
          setFollowed(i)
          setClub(i)
        }}
        dark={dark}
        onDark={setDark}
        onTabBar={() => onScreen('more')}
      />
    ),
  }

  return (
    <div ref={app} data-dark={dark || undefined} className="subspot relative h-full">
      <div key={screen} ref={view} tabIndex={-1} className="subspot-screen">
        {screens[screen]()}
      </div>
      <TabBar tabs={[...pins, 'more']} screen={screen} onOpen={onScreen} />
    </div>
  )
}
