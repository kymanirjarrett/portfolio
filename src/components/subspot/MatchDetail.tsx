import { clubs, type Match } from '@/data/subspot'
import { percent, scorelines } from '@/lib/matchOdds'
import OddsBar from './OddsBar'
import { Back, BIG } from './parts'
import { verdict } from './verdict'

const GOALS = ['0', '1', '2', '3', '4+']

/** Orange over white, stronger the likelier it is. Black or white text always reads on it. */
function shade(strength: number) {
  const t = 0.06 + 0.94 * strength
  const mixed = [212, 65, 11].map((c) => Math.round(255 - (255 - c) * t))
  return { background: `rgb(${mixed.join()})`, color: t > 0.93 ? '#fff' : '#0D0D0D' }
}

/** Every scoreline of a match, and how likely it is. */
export default function MatchDetail({
  match,
  onBack,
  onWhatIf,
}: {
  match: Match
  onBack: () => void
  onWhatIf: () => void
}) {
  const { chance, likeliest, name, result, score } = verdict(match)
  const [home, away] = [clubs[match.home].name, clubs[match.away].name]
  const grid = scorelines(match.goals)
  const most = Math.max(...grid.flat())
  return (
    <>
      <Back to="Matches" onClick={onBack} />
      <h2 className="text-[30px] font-semibold leading-[1.18] tracking-[-0.02em]">
        {home}
        <br />
        {away}
      </h2>
      <div className="mt-3.5 flex items-end justify-between gap-3">
        <span className={BIG}>{percent(chance)}</span>
        <p className="text-right text-[--quiet]">
          {name}
          <br />
          Expected goals {match.goals.map((g) => g.toFixed(1)).join(' to ')}
        </p>
      </div>
      <OddsBar result={result} likeliest={likeliest} />

      <div className="mt-5 flex items-baseline justify-between">
        <h3 className="text-[16px] font-semibold">Every scoreline</h3>
        <span className="text-[--quiet]">Likeliest {score.join('-')}</span>
      </div>
      <table className="mt-2 w-full table-fixed border-separate border-spacing-1 text-center text-[12px]">
        <caption className="text-left text-[13px] text-[--quiet]">
          Down: {home}. Across: {away}.
        </caption>
        <thead className="text-[--quiet]">
          <tr>
            <td className="w-5" />
            {GOALS.map((n) => (
              <th key={n} scope="col" className="font-normal">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, i) => (
            <tr key={i}>
              <th scope="row" className="font-normal text-[--quiet]">
                {GOALS[i]}
              </th>
              {row.map((p, j) => (
                <td
                  key={j}
                  className="h-10 rounded-[7px]"
                  style={{
                    ...shade(p / most),
                    boxShadow:
                      i === score[0] && j === score[1] ? '0 0 0 2.5px var(--text)' : undefined,
                  }}
                >
                  {percent(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        onClick={onWhatIf}
        className="mt-4 min-h-12 w-full rounded-full bg-[--text] text-[15px] font-semibold text-[--screen]"
      >
        What if?
      </button>
    </>
  )
}
