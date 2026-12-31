import { useEffect, useRef } from 'react'
import { animate } from 'motion/react'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { percent } from '@/lib/matchOdds'

/** Counts to a new chance instead of jumping there. */
export default function CountingPercent({
  chance,
  className,
}: {
  chance: number
  className: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(chance)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current!
    if (reduced || shown.current === chance) {
      shown.current = chance
      el.textContent = percent(chance)
      return
    }
    const count = animate(shown.current, chance, {
      duration: 0.35,
      ease: 'easeOut',
      onUpdate: (at) => {
        shown.current = at
        el.textContent = percent(at)
      },
    })
    return () => count.stop()
  }, [chance, reduced])

  return <span ref={ref} className={className} />
}
