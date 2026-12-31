import { percent } from '@/lib/matchOdds'

/** A home win, a draw, and an away win, side by side. Only the likeliest is orange. */
export default function OddsBar({
  result,
  likeliest,
}: {
  result: [number, number, number]
  likeliest: number
}) {
  return (
    <>
      <div aria-hidden="true" className="mt-3.5 flex h-2.5 gap-[3px]">
        {result.map((chance, i) => (
          <span
            key={i}
            className="min-w-[3px] rounded-[3px] transition-[flex-grow] duration-200 motion-reduce:transition-none"
            style={{
              flex: `${chance} 1 0`,
              background: `var(--${i === likeliest ? 'signal' : i === 1 ? 'draw' : 'other'})`,
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[--quiet]">
        <span>{percent(result[0])}</span>
        <span>Draw {percent(result[1])}</span>
        <span>{percent(result[2])}</span>
      </div>
    </>
  )
}
