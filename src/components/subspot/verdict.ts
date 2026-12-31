import { clubs, type Match } from '@/data/subspot'
import { matchOdds } from '@/lib/matchOdds'

/** A match's odds, with its likeliest result put into words. */
export function verdict(match: Match, minute = 0, score: [number, number] = [0, 0]) {
  const odds = matchOdds(match.goals, minute, score)
  const likeliest = odds.result.indexOf(Math.max(...odds.result))
  const winner = [clubs[match.home].name, null, clubs[match.away].name][likeliest]
  return {
    ...odds,
    likeliest,
    name: winner ? `${winner} win` : 'Draw',
    chance: odds.result[likeliest],
  }
}
