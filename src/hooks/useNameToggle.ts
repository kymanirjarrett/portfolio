import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

/** When the graph shows itself after the name appears, and for how long. */
export const PEEK_AT_MS = 900
export const PEEK_FOR_MS = 1500

/**
 * Hover, keyboard focus, and tap all switch the name into its graph state.
 *
 * - Mouse or pen: the graph shows while the pointer is over the name.
 * - Keyboard: focus shows it, blur hides it, and Enter or Space toggles it.
 * - Touch: a tap toggles it. Touch also fires pointerenter and focus, so both
 *   are ignored while a touch is in progress or the tap would cancel itself.
 * - Peek: once `peek` turns true, the graph shows briefly by itself, so visitors
 *   learn it is there. Any interaction cancels it.
 */
export function useNameToggle(peek = false) {
  const [graph, setGraph] = useState(false)
  const pointerActive = useRef(false)
  const lastPointer = useRef<string>('mouse')

  const touched = useRef(false)

  useEffect(() => {
    if (!peek) return
    const set = (on: boolean) => () => !touched.current && setGraph(on)
    const show = window.setTimeout(set(true), PEEK_AT_MS)
    const hide = window.setTimeout(set(false), PEEK_AT_MS + PEEK_FOR_MS)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [peek])

  const onPointerDown = useCallback((e: PointerEvent) => {
    touched.current = true
    pointerActive.current = true
    lastPointer.current = e.pointerType
  }, [])

  const onPointerEnter = useCallback((e: PointerEvent) => {
    touched.current = true
    lastPointer.current = e.pointerType
    if (e.pointerType !== 'touch') setGraph(true)
  }, [])

  const onPointerLeave = useCallback((e: PointerEvent) => {
    if (e.pointerType !== 'touch') setGraph(false)
  }, [])

  const onClick = useCallback(() => {
    pointerActive.current = false
    if (lastPointer.current === 'touch') setGraph((v) => !v)
  }, [])

  const onFocus = useCallback(() => {
    touched.current = true
    // Focus that arrives with a pointer press is handled by hover or tap.
    if (!pointerActive.current) setGraph(true)
  }, [])

  const onBlur = useCallback(() => {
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
