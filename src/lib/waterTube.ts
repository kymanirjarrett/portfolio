/*
 * The shape of the water pointer. The tube lies along the path the pointer took,
 * so it bends exactly where the hand did. It grows with speed, keeps the same
 * thickness from end to end, and draws itself in once the pointer stops.
 */

export interface Point {
  x: number
  y: number
}

/** Points along the tube, head first. */
export const LINKS = 22
const MAX_LENGTH = 270
/** How fast the tail comes in, per second. Lower makes a longer tube. */
const PULL = 5.5

export class WaterTube {
  /** Where the pointer has been, newest first. */
  private path: Point[] = []
  length = 0

  moveTo(x: number, y: number) {
    const [head] = this.path
    if (head) this.length += Math.hypot(x - head.x, y - head.y)
    this.length = Math.min(this.length, MAX_LENGTH)
    this.path.unshift({ x, y })
  }

  reset() {
    this.path = []
    this.length = 0
  }

  /** Lets the tail catch up for `dt` seconds. */
  settle(dt: number) {
    // The steady part ends the last few pixels, which would otherwise take forever.
    this.length = Math.max(0, this.length * Math.exp(-PULL * dt) - 12 * dt)
  }

  /** The tube's centre line: evenly spaced points, with the corners rounded off. */
  points(): Point[] {
    const line = this.walk()
    for (let pass = 0; pass < 4; pass++)
      for (let i = 1; i < LINKS - 1; i++) {
        line[i].x = (line[i - 1].x + 2 * line[i].x + line[i + 1].x) / 4
        line[i].y = (line[i - 1].y + 2 * line[i].y + line[i + 1].y) / 4
      }
    return line
  }

  private walk(): Point[] {
    const { path } = this
    const line: Point[] = []
    let i = 0
    let passed = 0
    for (let n = 0; n < LINKS; n++) {
      const want = (this.length * n) / (LINKS - 1)
      let step = 0
      while (i < path.length - 1) {
        step = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y)
        if (passed + step >= want) break
        passed += step
        i++
      }
      const from = path[i]
      const to = path[i + 1] ?? from
      const t = step ? Math.min(1, Math.max(0, (want - passed) / step)) : 0
      line.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t })
    }
    // Whatever the tail has already passed is never needed again.
    path.length = Math.min(path.length, i + 2)
    return line
  }
}
