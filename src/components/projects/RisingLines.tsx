import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'

const STAGGER_MS = 65
const RISE_MS = 900

interface RisingLinesProps {
  text: string
  /** When the first line starts, in ms. Null shows the text at once. */
  delay: number | null
  className?: string
}

/** Text whose lines rise into place one after the other, each out from behind its own edge. */
export default function RisingLines({ text, delay, className }: RisingLinesProps) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [lines, setLines] = useState<string[] | null>(null)

  // Only the browser knows where the lines break, so read that before the first paint.
  useLayoutEffect(() => {
    if (delay === null) return
    const words = text.split(' ')
    const node = ref.current!.firstChild!
    const range = document.createRange()
    const found: string[] = []
    let start = 0
    let top = -Infinity
    for (const word of words) {
      range.setStart(node, start)
      range.setEnd(node, start + word.length)
      const y = range.getBoundingClientRect().top
      if (y - top > 4) found.push(word)
      else found[found.length - 1] += ` ${word}`
      top = Math.max(top, y)
      start += word.length + 1
    }
    setLines(found)
    // Back to plain text afterwards, so it wraps again when the window changes.
    const done = window.setTimeout(
      () => setLines(null),
      delay + found.length * STAGGER_MS + RISE_MS
    )
    return () => window.clearTimeout(done)
  }, [text, delay])

  return (
    <p ref={ref} className={className}>
      {lines
        ? lines.map((line, i) => (
            <span
              key={i}
              className="-mb-[0.15em] block overflow-hidden whitespace-nowrap pb-[0.15em]"
            >
              <span
                className="rise-line block"
                style={{ '--delay': `${delay! + i * STAGGER_MS}ms` } as CSSProperties}
              >
                {line}{' '}
              </span>
            </span>
          ))
        : text}
    </p>
  )
}
