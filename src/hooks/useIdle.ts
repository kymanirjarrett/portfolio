import { useEffect, useState } from 'react'

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

/**
 * True once the browser has had a quiet moment after first paint, so heavy work (here,
 * creating the WebGL context and compiling shaders) does not block input.
 */
export function useIdle(enabled: boolean): boolean {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const w = window as IdleWindow
    if (w.requestIdleCallback && w.cancelIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 1500 })
      return () => w.cancelIdleCallback!(id)
    }
    const id = window.setTimeout(() => setIdle(true), 200)
    return () => window.clearTimeout(id)
  }, [enabled])

  return idle
}
