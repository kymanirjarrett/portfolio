import { clubs, expectedPoints, season } from '@/data/subspot'
import { percent } from '@/lib/matchOdds'
import { cn } from '@/lib/utils'
import { CHIP, Title } from './parts'

export type Scenario = keyof typeof season

const RESULTS: [scenario: Scenario, name: string, score: string][] = [
  ['brentford', 'Brentford win', 'Brentford 2-1 Arsenal'],
  ['draw', 'Draw', 'Brentford 1-1 Arsenal'],
  ['arsenal', 'Arsenal win', 'Brentford 1-2 Arsenal'],
]
const ORDER = clubs.map((_, i) => i).sort((a, b) => expectedPoints[b] - expectedPoints[a])

/** The difference between the two numbers as shown, so they always add up. */
const change = (from: number, to: number) => Math.round(to * 100) - Math.round(from * 100)

/** The whole table, and how one result would change it. */
export default function Season({
  scenario,
  onScenario,
  onClub,
}: {
  scenario: Scenario
  onScenario: (scenario: Scenario) => void
  onClub: (club: number) => void
}) {
  const score = RESULTS.find(([id]) => id === scenario)?.[2]
  return (
    <>
      <Title>Season</Title>
      <div className="mt-3 flex min-h-[68px] items-center justify-between rounded-3xl bg-[--surface] px-4 py-3">
        <p>
          <span className="text-[--quiet]">{score ? 'What if' : 'As it stands'}</span>
          <br />
          <span className="text-[16px] font-semibold">{score ?? 'Results as of Nov 29'}</span>
        </p>
        {score && (
          <button
            type="button"
            className="min-h-11 pl-4 font-medium text-[--quiet]"
            onClick={() => onScenario('now')}
          >
            Reset
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {RESULTS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-pressed={scenario === id}
            onClick={() => onScenario(id)}
            className={cn(CHIP, scenario === id ? 'bg-[--text] text-[--screen]' : 'bg-[--surface]')}
          >
            {name}
          </button>
        ))}
      </div>
      <table className="mt-3 w-full table-fixed">
        <thead className="text-[--quiet]">
          <tr>
            <th scope="col" className="text-left font-normal">
              Club
            </th>
            {['Title', 'Top 4', 'Down'].map((name) => (
              <th key={name} scope="col" className="w-[58px] text-right font-normal">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ORDER.map((club) => (
            // The button's own click bubbles up to here, so the whole row works.
            <tr
              key={club}
              onClick={() => onClub(club)}
              className="cursor-pointer border-b border-[--line] text-[16px] font-medium"
            >
              <th scope="row" className="text-left font-medium">
                <button type="button" className="min-h-[56px] w-full text-left">
                  {clubs[club].name}
                </button>
              </th>
              {season[scenario][club].map((chance, i) => {
                const by = change(season.now[club][i], chance)
                return (
                  <td key={i} className="text-right leading-tight">
                    {percent(chance)}
                    <span className="block h-4 text-[13px] font-semibold text-[--signal]">
                      {by !== 0 && `${by > 0 ? '+' : '−'}${Math.abs(by)}`}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
