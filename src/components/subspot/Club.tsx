import { clubs, expectedPoints, places } from '@/data/subspot'
import { percent } from '@/lib/matchOdds'
import { Back, BIG, ClubOdds, PANEL, Title } from './parts'

const endings: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' }
const rules = new Intl.PluralRules('en', { type: 'ordinal' })
const ordinal = (n: number) => `${n}${endings[rules.select(n)] ?? 'th'}`

/** All the places a club could still finish. */
export default function Club({ club, onBack }: { club: number; onBack: () => void }) {
  const chances = places[club]
  const most = Math.max(...chances)
  const likeliest = chances.indexOf(most)
  return (
    <>
      <Back to="Season" onClick={onBack} />
      <Title>{clubs[club].name}</Title>
      <div className="mt-4 flex items-end justify-between gap-3">
        <span className={BIG}>{ordinal(likeliest + 1)}</span>
        <p className="text-right text-[--quiet]">
          Likeliest finish
          <br />
          {percent(most)} of simulated seasons
        </p>
      </div>
      <h3 className="mt-6 text-[16px] font-semibold">Where they could finish</h3>
      <div
        role="img"
        aria-label={`Chance of each final place, highest at ${ordinal(likeliest + 1)}`}
        className="mt-3.5 flex h-[120px] items-end gap-[3px]"
      >
        {chances.map((chance, i) => (
          <span
            key={i}
            className="min-h-0.5 flex-1 rounded-t-[3px]"
            style={{
              height: `${(chance / most) * 100}%`,
              background: `var(--${i === likeliest ? 'signal' : 'draw'})`,
            }}
          />
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-[--quiet]">
        <span>1st</span>
        <span>20th</span>
      </div>
      <ClubOdds club={club} />
      <p className={PANEL}>
        <span className="text-[--quiet]">Expected final points</span>
        <span className="block text-[28px] font-semibold leading-snug">
          {Math.round(expectedPoints[club])}
        </span>
      </p>
    </>
  )
}
