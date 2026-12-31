import { describe, expect, it } from 'vitest'
import { clubs, expectedPoints, matches, places, season } from '@/data/subspot'
import { matchOdds, percent, scorelines } from '@/lib/matchOdds'

const match = matches.find((m) => clubs[m.home].name === 'Brentford')!

describe("Subspot's live odds", () => {
  // From its C++ engine, for Brentford v Arsenal.
  it.each([
    [0, [0, 0], ['32%', '27%', '41%']],
    [60, [1, 0], ['74%', '21%', '5%']],
    [60, [0, 0], ['22%', '52%', '26%']],
    [75, [0, 1], ['1%', '13%', '86%']],
    [90, [1, 0], ['100%', '0%', '0%']],
  ] as const)('match the engine at minute %i with the score %j', (minute, score, expected) => {
    expect(matchOdds(match.goals, minute, [...score]).result.map(percent)).toEqual(expected)
  })

  it('add up to 1, and name the likeliest score', () => {
    const { result, score } = matchOdds(match.goals)
    expect(result.reduce((a, b) => a + b)).toBeCloseTo(1, 9)
    expect(score).toEqual([1, 1])
    expect(matchOdds(match.goals, 90, [2, 3]).score).toEqual([2, 3])
  })

  it('cover every scoreline', () => {
    const grid = scorelines(match.goals)
    expect(grid.flat().reduce((a, b) => a + b)).toBeCloseTo(1, 9)
    expect(grid[1].map(percent)).toEqual(['10%', '13%', '8%', '4%', '2%'])
  })

  it('only call something certain when it is', () => {
    expect([0, 0.004, 0.005, 0.995, 0.996, 1 - 1e-12, 1].map(percent)).toEqual([
      '0%',
      '<1%',
      '1%',
      '>99%',
      '>99%',
      '100%',
      '100%',
    ])
  })
})

describe("Subspot's season", () => {
  it('has one champion, four in the top four, and three going down', () => {
    for (const odds of Object.values(season)) {
      expect(odds).toHaveLength(clubs.length)
      const sums = [0, 1, 2].map((i) => odds.reduce((sum, club) => sum + club[i], 0))
      ;[1, 4, 3].forEach((n, i) => expect(sums[i]).toBeCloseTo(n, 2))
    }
  })

  it('gives every club a chance of each place, in line with its odds', () => {
    expect(places).toHaveLength(clubs.length)
    expect(expectedPoints).toHaveLength(clubs.length)
    places.forEach((chances, club) => {
      expect(chances).toHaveLength(clubs.length)
      expect(chances.reduce((a, b) => a + b)).toBeCloseTo(1, 2)
      expect(chances[0]).toBeCloseTo(season.now[club][0], 3)
    })
  })
})
