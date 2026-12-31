export const TABS: Record<string, string> = {
  home: 'Home',
  matches: 'Matches',
  season: 'Season',
  whatif: 'What if',
  club: 'Club',
  settings: 'Settings',
  more: 'More',
}

/** More is always there too. */
export const MOST_PINS = 4

/** A fifth pin takes the place of the last one, and at least one stays. */
export function togglePin(pins: string[], tab: string) {
  if (!pins.includes(tab)) return [...pins.slice(0, MOST_PINS - 1), tab]
  return pins.length > 1 ? pins.filter((p) => p !== tab) : pins
}

/** Which tab lights up for a screen. A screen without its own belongs to the one it opens from. */
export function tabFor(screen: string, tabs: string[]) {
  const parent: Record<string, string> = { match: 'matches', whatif: 'matches', club: 'season' }
  return [screen, parent[screen]].find((tab) => tabs.includes(tab)) ?? 'more'
}
