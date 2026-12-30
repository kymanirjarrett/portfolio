import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

/** When the graph first shows itself, for how long, and how often after that. */
export const PEEK_AT_MS = 2400
export const PEEK_FOR_MS = 1500
export const PEEK_EVERY_MS = 8000

/**
 * Hover, keyboard focus, and tap all switch the name into its graph state.
 *
 * - Mouse or pen: the graph shows while the pointer is over the name.
 * - Keyboard: focus shows it, blur hides it, and Enter or Space toggles it.
 * - Touch: a tap toggles it. Touch also fires pointerenter and focus, so both
 *   are ignored while a touch is in progress or the tap would cancel itself.
 * - Peek: while `peek` is true, the graph flashes by itself every few seconds, so
 *   visitors learn it is there. It holds off while someone is using the name.
 */
export function useNameToggle(peek = false) {
  const [graph, setGraph] = useState(false)
  const pointerActive = useRef(false)
  const lastPointer = useRef<string>('mouse')

  const inUse = useRef(false)

  useEffect(() => {
    if (!peek) return
    let timer = 0
    const show = () => {
      if (!inUse.current && !document.hidden) setGraph(true)
      timer = window.setTimeout(hide, PEEK_FOR_MS)
    }
    const hide = () => {
      if (!inUse.current) setGraph(false)
      timer = window.setTimeout(show, PEEK_EVERY_MS - PEEK_FOR_MS)
    }
    timer = window.setTimeout(show, PEEK_AT_MS)
    return () => window.clearTimeout(timer)
  }, [peek])

  const onPointerDown = useCallback((e: PointerEvent) => {
    inUse.current = true
    pointerActive.current = true
    lastPointer.current = e.pointerType
  }, [])

  const onPointerEnter = useCallback((e: PointerEvent) => {
    inUse.current = true
    lastPointer.current = e.pointerType
    if (e.pointerType !== 'touch') setGraph(true)
  }, [])

  const onPointerLeave = useCallback((e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    inUse.current = false
    setGraph(false)
  }, [])

  const onClick = useCallback(() => {
    pointerActive.current = false
    if (lastPointer.current === 'touch') setGraph((v) => !v)
  }, [])

  const onFocus = useCallback(() => {
    inUse.current = true
    // Focus that arrives with a pointer press is handled by hover or tap.
    if (!pointerActive.current) setGraph(true)
  }, [])

  const onBlur = useCallback(() => {
    inUse.current = false
    pointerActive.current = false
    setGraph(false)
  }, [])

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    setGraph((v) => !v)
  }, [])

  return {
    graph,
    handlers: {
      onPointerDown,
      onPointerEnter,
      onPointerLeave,
      onClick,
      onFocus,
      onBlur,
      onKeyDown,
    },
  }
}
