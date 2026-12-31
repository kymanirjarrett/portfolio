/*
 * The odds of a football match at any minute, worked out exactly. Each side's remaining
 * goals follow a Poisson distribution: the usual way to count rare events that come at a
 * steady rate. Subspot's engine makes the same assumption.
 */

/** The chance of more goals than this is too small to see. */
const MOST = 20

/** The chances of 0, 1, 2... more goals, when `mean` are expected. */
function poisson(mean: number) {
  const chances = [Math.exp(-mean)]
  for (let n = 1; n <= MOST; n++) chances.push((chances[n - 1] * mean) / n)
  return chances
}

export interface MatchOdds {
  /** Chances of a home win, a draw, and an away win. */
  result: [number, number, number]
  /** The likeliest final score. */
  score: [number, number]
}

/** @param goals Expected over the full 90 minutes, home side first. */
export function matchOdds(
  goals: [number, number],
  minute = 0,
  score: [number, number] = [0, 0]
): MatchOdds {
  const left = (90 - minute) / 90
  const home = poisson(goals[0] * left)
  const away = poisson(goals[1] * left)
  const odds: MatchOdds = { result: [0, 0, 0], score }
  let best = 0
  home.forEach((p, i) =>
    away.forEach((q, j) => {
      const final: [number, number] = [score[0] + i, score[1] + j]
      odds.result[final[0] > final[1] ? 0 : final[0] === final[1] ? 1 : 2] += p * q
      if (p * q <= best) return
      best = p * q
      odds.score = final
    })
  )
  return odds
}

/** The chance of every score from 0-0 up, home side down. The last row and column are 4 or more. */
export function scorelines(goals: [number, number]) {
  const [home, away] = goals.map((mean) => {
    const chances = poisson(mean)
    return [...chances.slice(0, 4), chances.slice(4).reduce((a, b) => a + b)]
  })
  return home.map((p) => away.map((q) => p * q))
}

/** Never claims a chance is 0% or 100% unless it is. */
export function percent(chance: number) {
  if (chance > 0 && chance < 0.005) return '<1%'
  // Adding up hundreds of chances can end a hair away from 1.
  if (chance >= 0.995 && chance < 1 - 1e-9) return '>99%'
  return `${Math.round(chance * 100)}%`
}
