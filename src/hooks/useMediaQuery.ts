import { useCallback, useSyncExternalStore } from 'react'

const supported = () => typeof window.matchMedia === 'function'

/** False in prerendered HTML and while hydrating it, then the real answer. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!supported()) return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    [query]
  )
  return useSyncExternalStore(
    subscribe,
    () => supported() && window.matchMedia(query).matches,
    () => false
  )
}

/** Matches Tailwind's `lg` breakpoint, where the desktop layouts and scroll effects start. */
export const DESKTOP_QUERY = '(min-width: 1024px)'
