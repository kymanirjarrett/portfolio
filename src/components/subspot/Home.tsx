import { clubs, matches } from '@/data/subspot'
import { ClubOdds, MatchPanel, ROW, SMALL, Title } from './parts'

interface HomeProps {
  club: number
  onMatch: (match: number) => void
  onSeason: () => void
  onWhatIf: (match: number) => void
}

/** The club you follow: how its season looks, and its next match. */
export default function Home({ club, onMatch, onSeason, onWhatIf }: HomeProps) {
  const { name, points, played } = clubs[club]
  const next = matches.findIndex((m) => m.home === club || m.away === club)
  return (
    <>
      <Title>{name}</Title>
      <p className="text-[--quiet]">
        {points} points from {played} matches
      </p>
      <ClubOdds club={club} />
      <MatchPanel match={matches[next]} label="Next match" onOpen={() => onMatch(next)} />
      <h3 className="mt-6 text-[16px] font-semibold">Try a what if</h3>
      <button type="button" className={ROW} onClick={onSeason}>
        <span>
          Brentford beat Arsenal
          <span className={SMALL}>See the title race change</span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
      <button type="button" className={ROW} onClick={() => onWhatIf(next)}>
        <span>
          Score first, then hold on
          <span className={SMALL}>Set the score and the minute</span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    </>
  )
}
