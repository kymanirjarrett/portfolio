import { clubs, matches } from '@/data/subspot'
import { percent } from '@/lib/matchOdds'
import { MatchPanel, ROW, SMALL, Title } from './parts'
import { verdict } from './verdict'

/** One match leads, and the rest stay quiet. */
export default function Matches({
  featured,
  onMatch,
}: {
  featured: number
  onMatch: (match: number) => void
}) {
  return (
    <>
      <Title>Matches</Title>
      <p className="text-[--quiet]">Dec 1 to 3, UK time</p>
      <MatchPanel match={matches[featured]} label="Featured" onOpen={() => onMatch(featured)} />
      <div className="mt-1.5">
        {matches.map((match, i) => {
          if (i === featured) return null
          const { chance, name } = verdict(match)
          return (
            <button key={i} type="button" className={ROW} onClick={() => onMatch(i)}>
              <span>
                {clubs[match.home].name}
                <span className={SMALL}>{clubs[match.away].name}</span>
              </span>
              <span className="text-right">
                <span className="text-[18px] font-semibold">{percent(chance)}</span>
                <span className={SMALL}>{name}</span>
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
