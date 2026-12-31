import { useId, useState, type CSSProperties } from 'react'
import Tooltip from '@/components/Tooltip'
import { clubs, type Match } from '@/data/subspot'
import { matchOdds, percent } from '@/lib/matchOdds'
import CountingPercent from './CountingPercent'
import OddsBar from './OddsBar'

type Score = [number, number]
interface Moment {
  minute: number
  score: Score
}

const MOMENTS: [name: string, moment: Moment][] = [
  ['1-0 up at 60', { minute: 60, score: [1, 0] }],
  ['0-1 down at 75', { minute: 75, score: [0, 1] }],
  ['Kickoff', { minute: 0, score: [0, 0] }],
]
const MOST_GOALS = 9

const round = 'grid size-11 place-items-center rounded-full bg-[--surface] text-[22px] leading-none'

/** Set a score and a minute, and see how likely each result is from there. */
export default function WhatIf({ match }: { match: Match }) {
  const [{ minute, score }, setMoment] = useState(MOMENTS[0][1])
  /** Read out after a button press. The slider reads its own value. */
  const [said, setSaid] = useState('')
  const slider = useId()
  const teams = [clubs[match.home].name, clubs[match.away].name]

  const answer = (at: Moment) => {
    const odds = matchOdds(match.goals, at.minute, at.score)
    const likeliest = odds.result.indexOf(Math.max(...odds.result))
    const name = ['', 'Draw', ''][likeliest] || `${teams[likeliest / 2]} win`
    return { ...odds, likeliest, name, chance: odds.result[likeliest] }
  }
  const now = answer({ minute, score })
  const kickoff = matchOdds(match.goals).result[now.likeliest]

  function press(next: Moment) {
    setMoment(next)
    const { name, chance } = answer(next)
    setSaid(`${next.score.join('-')}, minute ${next.minute}. ${name} ${percent(chance)}`)
  }
  function addGoal(side: number, by: number) {
    const goals = Math.max(0, Math.min(MOST_GOALS, score[side] + by))
    press({ minute, score: side ? [score[0], goals] : [goals, score[1]] })
  }

  return (
    <>
      <h2 className="text-[28px] font-[650] leading-tight tracking-[-0.02em]">What if</h2>
      <p className="mt-0.5 text-[--quiet]">Data from Nov 29, 2026</p>

      {teams.map((team, side) => (
        <div key={team} className="mt-4 flex items-center justify-between gap-3">
          <span className="text-[22px] font-semibold tracking-[-0.02em]">{team}</span>
          <span className="flex items-center gap-3">
            <Tooltip label="Remove goal">
              <button
                type="button"
                aria-label={`One goal fewer for ${team}`}
                className={round}
                onClick={() => addGoal(side, -1)}
              >
                −
              </button>
            </Tooltip>
            <span className="w-[34px] text-center text-[40px] font-semibold leading-none">
              {score[side]}
            </span>
            <Tooltip label="Add goal" align="end">
              <button
                type="button"
                aria-label={`One goal more for ${team}`}
                className={round}
                onClick={() => addGoal(side, 1)}
              >
                +
              </button>
            </Tooltip>
          </span>
        </div>
      ))}

      <div className="mt-6 flex items-center justify-between">
        <label htmlFor={slider} className="text-[--quiet]">
          Minute
        </label>
        <span className="text-[18px] font-semibold">
          {minute === 90 ? 'Full time' : `${minute}'`}
        </span>
      </div>
      <input
        id={slider}
        type="range"
        min={0}
        max={90}
        value={minute}
        aria-valuetext={`Minute ${minute}. ${now.name} ${percent(now.chance)}`}
        className="subspot-slider"
        style={{ '--done': `${(minute / 90) * 100}%` } as CSSProperties}
        onChange={(e) => setMoment({ minute: Number(e.target.value), score })}
      />

      <div className="mt-3 flex items-end justify-between gap-3">
        <CountingPercent
          chance={now.chance}
          className="text-[76px] font-semibold leading-none tracking-[-0.05em] text-[--signal]"
        />
        <p className="text-right text-[--quiet]">
          {now.name}
          <br />
          was {percent(kickoff)} at kickoff
        </p>
      </div>
      <OddsBar result={now.result} likeliest={now.likeliest} />
      <p className="mt-3.5 text-[--quiet]">Likeliest final score {now.score.join('-')}</p>

      <div className="mt-3.5 flex flex-wrap gap-2">
        {MOMENTS.map(([name, moment]) => (
          <button
            key={name}
            type="button"
            className="min-h-11 rounded-full bg-[--surface] px-[15px] text-[14px] font-medium"
            onClick={() => press(moment)}
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </>
  )
}
