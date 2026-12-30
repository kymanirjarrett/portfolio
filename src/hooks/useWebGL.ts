import { useLayoutEffect, useState } from 'react'

export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function useWebGL(): boolean {
  const [supported, setSupported] = useState(false)

  // Before paint, so pages do not flash their fallback first.
  useLayoutEffect(() => setSupported(supportsWebGL()), [])

  return supported
}
