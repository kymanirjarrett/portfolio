import { useEffect, useRef } from 'react'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { outline, pull } from '@/lib/pour'

/**
 * A link that swells towards the pointer while water rises in it. The label is
 * there twice: dark on the pill, and light inside the water, so each letter changes
 * colour just where the water has reached it. Letters near the pointer grow, and the
 * light ones split into colours at their edges, like something seen through water.
 */
export default function PourLink({ href, children }: { href: string; children: string }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const link = ref.current!
    const [skin, water] = link.querySelectorAll<HTMLElement>('i')
    const labels = [...link.querySelectorAll<HTMLElement>('b')].map(
      (label) => [...label.children] as HTMLElement[]
    )
    let on = false
    let goal = 0
    let x = 0
    let swell = 0
    let speed = 0
    let fill = 0
    let last = 0
    let frame = 0

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      x += (goal - x) * (1 - Math.exp(-14 * dt))
      // A spring that overshoots a little.
      speed += (((on ? 1 : 0) - swell) * 260 - speed * 22) * dt
      swell += speed * dt
      fill += ((on ? 1 : 0) - fill) * (1 - Math.exp(-(on ? 7 : 10) * dt))
      const still = Math.abs(speed) < 0.01 && Math.abs(goal - x) < 0.1
      if (still && Math.abs((on ? 1 : 0) - fill) < 0.004) {
        fill = swell = on ? 1 : 0
        frame = 0
      } else frame = requestAnimationFrame(draw)

      const { offsetWidth: width, offsetHeight: height } = link
      const shape = outline({ width, height, x, swell, fill, time: now / 1000 })
      skin.style.clipPath = shape.pill
      water.style.clipPath = shape.water
      link.style.setProperty('--split', `${(swell * 1.3).toFixed(2)}px`)
      for (const letters of labels)
        for (const letter of letters) {
          const at = Number(letter.dataset.at)
          const near = pull(at, { x, width, swell })
          letter.style.transform = `translateX(${(near * (at - x) * 0.14).toFixed(2)}px) scale(${(1 + near * 0.2).toFixed(3)})`
        }
    }
    function start() {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    function pour(clientX: number | null) {
      const box = link.getBoundingClientRect()
      goal = clientX === null ? box.width / 2 : clientX - box.left
      if (!on && swell < 0.05) x = goal
      if (!on)
        for (const letters of labels)
          for (const letter of letters)
            letter.dataset.at = String(
              letter.offsetLeft + letter.offsetWidth / 2 + letter.parentElement!.offsetLeft
            )
      on = true
      start()
    }
    function drain() {
      if (link.matches(':focus-visible')) return pour(null)
      on = false
      start()
    }
    const onMove = (e: PointerEvent) => e.pointerType !== 'touch' && pour(e.clientX)
    const onFocus = () => link.matches(':focus-visible') && pour(null)
    const onBlur = () => !link.matches(':hover') && drain()

    link.addEventListener('pointermove', onMove)
    link.addEventListener('pointerleave', drain)
    link.addEventListener('focus', onFocus)
    link.addEventListener('blur', onBlur)
    return () => {
      cancelAnimationFrame(frame)
      link.removeEventListener('pointermove', onMove)
      link.removeEventListener('pointerleave', drain)
      link.removeEventListener('focus', onFocus)
      link.removeEventListener('blur', onBlur)
      for (const el of [skin, water]) el.style.clipPath = ''
    }
  }, [reduced])

  const letters = [...children].map((letter, i) => <span key={i}>{letter}</span>)
  return (
    <span data-drinks className="-m-1.5 block p-1.5">
      <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" className="pour">
        <span className="sr-only">{children}</span>
        <i aria-hidden="true" />
        <b aria-hidden="true">{letters}</b>
        <i aria-hidden="true">
          <b>{letters}</b>
        </i>
      </a>
    </span>
  )
}
