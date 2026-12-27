/*
 * The shape of the water pointer. The pointer pours water as it moves, and the
 * water stays where it lands. Slow movement pours a thick stream and fast
 * movement a thin one. Every part shrinks, thin parts quickest, so a stream
 * necks in the middle, snaps, and leaves a drop behind that closes to nothing.
 */

/** A point along the stream. A radius of 0 is a break in it. */
export interface Drop {
  x: number
  y: number
  r: number
}

/** The most drops that are drawn, the pointer's own included. */
export const MAX_DROPS = 48
export const RADIUS = 23
/** Distance between drops, in px. */
const SPACING = 11
/** The speed, in px per second, that halves how much the stream thins. */
const FAST = 850

export class WaterTrail {
  /** Newest first. */
  private poured: Drop[] = []
  private head: Drop = { x: 0, y: 0, r: RADIUS }
  private last = 0

  /** Puts all the water under the pointer. */
  start(x: number, y: number, now: number) {
    this.poured = []
    this.head = { x, y, r: RADIUS }
    this.last = now
  }

  /** Pours from the last position to this one. `now` is in milliseconds. */
  moveTo(x: number, y: number, now: number) {
    const from = { ...this.head }
    const dt = Math.max(now - this.last, 1) / 1000
    this.last = now
    const speed = Math.hypot(x - from.x, y - from.y) / dt
    const thin = speed ** 2 / (speed ** 2 + FAST ** 2)
    const r = from.r + (RADIUS * (1 - 0.62 * thin) - from.r) * (1 - Math.exp(-14 * dt))
    this.head = { x, y, r }

    const previous = this.poured[0] ?? from
    const far = Math.hypot(x - previous.x, y - previous.y)
    if (!this.poured.length) this.poured.unshift(from)
    for (let at = SPACING; at <= far; at += SPACING) {
      const t = at / far
      this.poured.unshift({
        x: previous.x + (x - previous.x) * t,
        y: previous.y + (y - previous.y) * t,
        r: from.r + (r - from.r) * t,
      })
    }
    this.poured.length = Math.min(this.poured.length, MAX_DROPS - 1)
  }

  /** Lets the water settle for `dt` seconds. */
  settle(dt: number) {
    const { head, poured } = this
    // The pointer's own drop fills up again once it slows down.
    head.r += (RADIUS - head.r) * (1 - Math.exp(-5 * dt))
    const pull = 1 - Math.exp(-7 * dt)
    poured.forEach((drop, i) => {
      if (!drop.r) return
      const before = poured[i - 1] ?? head
      const after = poured[i + 1]
      // Surface tension rounds off corners.
      if (before.r && after?.r) {
        drop.x += ((before.x + after.x) / 2 - drop.x) * pull
        drop.y += ((before.y + after.y) / 2 - drop.y) * pull
      }
      // It also squeezes thin parts harder than thick ones.
      drop.r = Math.max(0, drop.r - (9 + 240 / Math.max(drop.r, 3)) * dt)
      if (drop.r < 1.5) drop.r = 0
    })
    while (poured.length && !poured[poured.length - 1].r) poured.pop()
  }

  /** True when nothing is left but the full drop under the pointer. */
  get still() {
    return !this.poured.length && RADIUS - this.head.r < 0.05
  }

  /** The stream from the pointer backwards. */
  drops(): Drop[] {
    const line = [this.head, ...this.poured].map((drop) => ({ ...drop }))
    // Evens out the jitter in how a mouse reports its position.
    for (let pass = 0; pass < 6; pass++)
      for (let i = 1; i < line.length - 1; i++) {
        const [a, b, c] = [line[i - 1], line[i], line[i + 1]]
        if (!a.r || !b.r || !c.r) continue
        b.x = (a.x + 2 * b.x + c.x) / 4
        b.y = (a.y + 2 * b.y + c.y) / 4
        b.r = (a.r + 2 * b.r + c.r) / 4
      }
    return line
  }
}
