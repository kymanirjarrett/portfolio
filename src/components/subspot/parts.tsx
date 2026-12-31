import type { ReactNode } from 'react'
import { clubs, season, type Match } from '@/data/subspot'
import { percent } from '@/lib/matchOdds'
import OddsBar from './OddsBar'
import { verdict } from './verdict'

export const Title = ({ children }: { children: ReactNode }) => (
  <h2 className="text-[28px] font-[650] leading-tight tracking-[-0.02em]">{children}</h2>
)

export const Back = ({ to, onClick }: { to: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="-mt-3 min-h-11 pr-4 text-[--quiet]">
    ‹ {to}
  </button>
)

/** The model's answer, large. */
export const BIG = 'text-[60px] font-semibold leading-none tracking-[-0.05em] text-[--signal]'
export const ROW =
  'flex min-h-11 w-full items-center justify-between gap-3 border-b border-[--line] py-3 text-left text-[16px] font-medium leading-[1.3]'
export const SMALL = 'block text-[13px] font-normal text-[--quiet]'
export const PANEL = 'mt-4 block w-full rounded-3xl bg-[--surface] p-[18px] text-left'
export const CHIP = 'min-h-11 rounded-full px-[15px] text-[14px] font-medium'

/** One match, with room for its odds. */
export function MatchPanel({
  match,
  label,
  onOpen,
}: {
  match: Match
  label: string
  onOpen: () => void
}) {
  const { chance, likeliest, name, result } = verdict(match)
  return (
    <button type="button" onClick={onOpen} className={PANEL}>
      <span className="text-[--quiet]">
        {label}, {match.kickoff}
      </span>
      <span className="mt-2 block text-[24px] font-semibold leading-[1.18] tracking-[-0.02em]">
        {clubs[match.home].name}
        <br />
        {clubs[match.away].name}
      </span>
      <span className="mt-3 flex items-end justify-between gap-3">
        <span className={BIG}>{percent(chance)}</span>
        <span className="text-right text-[--quiet]">{name}</span>
      </span>
      <OddsBar result={result} likeliest={likeliest} />
    </button>
  )
}

/** A club's title, top four and relegation odds. */
export function ClubOdds({ club }: { club: number }) {
  return (
    <dl className="mt-3.5 flex justify-between">
      {['Title', 'Top 4', 'Down'].map((name, i) => (
        <div key={name}>
          <dt className="text-[--quiet]">{name}</dt>
          <dd className="text-[28px] font-semibold leading-snug tracking-[-0.03em]">
            {percent(season.now[club][i])}
          </dd>
        </div>
      ))}
    </dl>
  )
}
