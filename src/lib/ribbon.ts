/*
 * The shape of the projects ribbon. Cards do not animate: they pass through a
 * curve that stays still, so where a point is depends only on where it is along
 * the ribbon and how fast the ribbon moves. The screen is 2 units tall, and x
 * runs to `half` at its right edge. The shader in RibbonScene bends the cards
 * with BEND_GLSL, and `bend` is the same sum for finding what the mouse is over.
 */

/** Distance from the camera to the screen. */
export const EYE = 3.4
/** Depth of the S, in screen half-widths. */
const DEPTH = 0.3
/** How far the ribbon leans on the slope of the S, in radians. */
const BANK = 0.17
/** The whole ribbon is turned like a door, and climbs to the right. */
const TURN = 0.13
const CLIMB = 0.035
/** With speed the left side rears up, and the ends wring in opposite directions. */
const LIFT = 0.12
const REAR = 0.62
const WRING = 1.15

export type Point = [x: number, y: number, z: number]

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Where a point of the flat ribbon ends up. `tall` is the phone layout, a column that arches. */
export function bend(x: number, y: number, half: number, speed: number, tall: boolean): Point {
  if (tall) return [x, y, -(0.16 + 0.5 * speed) * y * y]
  const q = x / half
  const bell = Math.exp(-q * q)
  const left = smooth(0.1, -1, q)
  const angle =
    -BANK * Math.cos(Math.PI * q) * bell +
    speed * WRING * Math.sign(q) * smooth(0.35, 1.2, Math.abs(q))
  return [
    x,
    y * Math.cos(angle) + CLIMB * x + speed * LIFT * left,
    y * Math.sin(angle) -
      DEPTH * half * Math.sin(Math.PI * q) * bell -
      TURN * x +
      speed * REAR * left,
  ]
}

const f = (n: number) => n.toFixed(4)
export const BEND_GLSL = `
vec3 bend(vec2 p, float half_, float speed, bool tall) {
  if (tall) return vec3(p, -(.16 + .5 * speed) * p.y * p.y);
  float q = p.x / half_, bell = exp(-q * q), left = 1. - smoothstep(-1., .1, q);
  float angle = -${f(BANK)} * cos(3.14159 * q) * bell + speed * ${f(WRING)} * sign(q) * smoothstep(.35, 1.2, abs(q));
  return vec3(p.x, p.y * cos(angle) + ${f(CLIMB)} * p.x + speed * ${f(LIFT)} * left,
    p.y * sin(angle) - ${f(DEPTH)} * half_ * sin(3.14159 * q) * bell - ${f(TURN)} * p.x + speed * ${f(REAR)} * left);
}`

/** Where a point shows on the screen, in the same units. */
export const project = ([x, y, z]: Point): [number, number] => {
  const near = EYE / (EYE - z)
  return [x * near, y * near]
}

/** The point of the resting ribbon that shows at a place on the screen. */
export function locate(sx: number, sy: number, half: number, tall: boolean): [number, number] {
  const solve = (hit: (v: number) => number, goal: number) => {
    let [low, high] = [-half - 4, half + 4]
    for (let i = 0; i < 26; i++) {
      const mid = (low + high) / 2
      if (hit(mid) < goal) low = mid
      else high = mid
    }
    return (low + high) / 2
  }
  // Height changes where a point is across the screen a little, so go round a few times.
  let [x, y] = [sx, sy]
  for (let i = 0; i < 4; i++) {
    x = solve((v) => project(bend(v, y, half, 0, tall))[0], sx)
    y = solve((v) => (tall && Math.abs(v) > 2 ? v : project(bend(x, v, half, 0, tall))[1]), sy)
  }
  return [x, y]
}

/** How strongly the ribbon reacts to a gap to its target, in px: from 0 to 1, levelling off. */
export const strain = (gap: number) => Math.tanh(Math.abs(gap) / 550) ** 2

/** `n` moved into the range from -count/2 up to count/2, going round in a circle. */
export const around = (n: number, count: number) => {
  const m = ((n % count) + count) % count
  return m >= count / 2 ? m - count : m
}

/** How fast the ribbon catches up with its target, per second. */
const CATCH_UP = 8.5

/**
 * Moves `at` to `target` like a weight on a spring that never overshoots. Speed only
 * ever changes gradually, so a click of the wheel starts a glide and not a jolt.
 */
export function follow(at: number, speed: number, target: number, dt: number): [number, number] {
  const gap = at - target
  const push = (speed + CATCH_UP * gap) * dt
  const fade = Math.exp(-CATCH_UP * dt)
  return [target + (gap + push) * fade, (speed - CATCH_UP * push) * fade]
}
/** The gap to a target that a glide at this speed started from. */
export const gapAt = (speed: number) => (speed * Math.E) / CATCH_UP
