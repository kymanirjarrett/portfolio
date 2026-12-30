/** Holds a value between 0 and 1. */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * How far a photo slides inside its frame, in px. The photo is 22% taller than the frame
 * (11% spare on each side), so this stays under 11% of the frame and never shows an edge.
 */
export function drift(fromCenter: number, frame: number, screen: number): number {
  return Math.min(0.5, Math.max(-0.5, -fromCenter / (screen + frame))) * frame * 0.2
}

/** How far a flyer has landed on the pile, 0 to 1. They land one after the other, easing out. */
export function landed(progress: number, index: number, count: number): number {
  return 1 - (1 - clamp01(clamp01(progress) * (count + 0.2) - index)) ** 3
}

/** Whether a window is lit. They light in a scattered order, and `count` must not divide by 7. */
export function lit(progress: number, index: number, count: number): boolean {
  return (index * 7) % count < clamp01(progress) * count
}
