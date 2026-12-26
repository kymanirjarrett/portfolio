/** Past the last stop the spiral never ends, and keeps finding one of these. */
export const FOUND_LINES = [
  "That's the last one, I promise.",
  "There's nothing else, really.",
  'Still scrolling? At this point, just email me.',
]

/** Any line but the one just shown. */
export const anotherLine = (line: number) =>
  (line + 1 + Math.floor(Math.random() * (FOUND_LINES.length - 1))) % FOUND_LINES.length
