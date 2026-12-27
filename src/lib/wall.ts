/*
 * The projects hang on a round wall that never ends: place 0 shows the first
 * project, place 1 the second, and after the last one the list starts again,
 * in both directions.
 */

/** Which project hangs at a place. */
export const projectAt = (place: number, count: number) => ((place % count) + count) % count

/** The place nearest to `from` where a project hangs, so the wall turns the short way. */
export function nearestPlace(from: number, project: number, count: number) {
  const ahead = projectAt(project - Math.round(from), count)
  return Math.round(from) + (ahead > count / 2 ? ahead - count : ahead)
}
