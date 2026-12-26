import { generateGraph, GRAPH_SEED, GRID_ROWS, LEVEL_COLORS } from '@/lib/nameGrid'

/*
 * Pictures for the cards between stops. Each is drawn in code or loaded from
 * `src`, so a photo can replace a drawing by swapping one entry.
 */

export interface Panel {
  label?: string
  /** Label colour. */
  ink: string
  /** An image in public/, drawn to cover the card on top of `draw`. */
  src?: string
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
}

export const FONT = '"Space Grotesk Variable"'
const INK = '#1F2A24'
const SAND = '#F6E9CF'
const GOLD = '#F2B632'
const GREEN = '#0E6B4F'

function fill(ctx: CanvasRenderingContext2D, color: string, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, w, h)
}

function disc(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

/** Everything below a rolling line. */
function wave(
  ctx: CanvasRenderingContext2D,
  color: string,
  w: number,
  h: number,
  y: number,
  shift: number
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += 8) ctx.lineTo(x, y + Math.sin(x / 62 + shift) * 12)
  ctx.lineTo(w, h)
  ctx.fill()
}

/** One step of a CI run: a rounded box with a tick and a name. */
function job(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  tick: string
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 16)
  ctx.fill()
  const cx = x + 38
  const cy = y + h / 2
  disc(ctx, tick, cx, cy, 20)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(cx - 9, cy)
  ctx.lineTo(cx - 2, cy + 7)
  ctx.lineTo(cx + 9, cy - 7)
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.font = `600 38px ${FONT}`
  ctx.fillText(name, x + 70, cy + 12)
}

export const panels: Panel[] = [
  {
    ink: INK,
    draw(ctx, w, h) {
      fill(ctx, '#BFE6EE', w, h)
      disc(ctx, '#FFF7E3', w * 0.74, h * 0.26, 38)
      const bands = ['#7FCBD6', '#46AFC0', '#1F8FA3', '#E9F7F4', SAND]
      bands.forEach((c, i) => wave(ctx, c, w, h, h * (0.4 + i * 0.115), i * 1.7))
    },
  },
  {
    label: 'Commits',
    ink: INK,
    draw(ctx, w, h) {
      fill(ctx, '#FBF7EE', w, h)
      const levels = generateGraph(GRAPH_SEED)
      const cell = h / 9.5
      for (let i = 0; i < 12 * GRID_ROWS; i++) {
        ctx.fillStyle = LEVEL_COLORS[levels[i + 70]]
        ctx.beginPath()
        ctx.roundRect(
          Math.floor(i / GRID_ROWS) * cell + cell * 0.6,
          (i % GRID_ROWS) * cell + cell * 0.6,
          cell * 0.84,
          cell * 0.84,
          6
        )
        ctx.fill()
      }
    },
  },
  {
    // Stand-in: to be replaced by an internship photo or a project screenshot.
    label: 'Golden hour',
    ink: '#ffffff',
    draw(ctx, w, h) {
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#F7B733')
      sky.addColorStop(0.62, '#F0703C')
      fill(ctx, '#17443A', w, h)
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h * 0.66)
      disc(ctx, '#FFE9B0', w * 0.62, h * 0.5, 64)
      wave(ctx, '#17443A', w, h, h * 0.68, 0.6)
      ctx.fillStyle = '#FFE9B0'
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(w * 0.62 - 52 + i * 9, h * 0.75 + i * 15, 104 - i * 18, 4)
      }
    },
  },
  {
    label: 'Pipelines',
    ink: '#ffffff',
    draw(ctx, w, h) {
      // A finished CI run: every check green, feeding one deploy.
      fill(ctx, '#17211C', w, h)
      const deploy = { x: 362, y: 112, w: 222, h: 96 }
      const middle = deploy.y + deploy.h / 2
      ;['lint', 'test', 'build'].forEach((name, i) => {
        const y = 36 + i * 92
        ctx.lineWidth = 5
        ctx.strokeStyle = '#4CC38A'
        ctx.beginPath()
        ctx.moveTo(236, y + 32)
        ctx.bezierCurveTo(306, y + 32, 292, middle, deploy.x, middle)
        ctx.stroke()
        job(ctx, name, 32, y, 204, 64, '#2B3A32', '#2FA36B')
      })
      job(ctx, 'deploy', deploy.x, deploy.y, deploy.w, deploy.h, '#2FA36B', INK)
    },
  },
  {
    // Stand-in: to be replaced by an internship photo or a project screenshot.
    label: 'Roots',
    ink: '#ffffff',
    draw(ctx, w, h) {
      fill(ctx, GREEN, w, h)
      ctx.lineWidth = 46
      for (let i = -3; i < 8; i++) {
        ctx.strokeStyle = [GOLD, INK, '#1F9A6B'][(i + 3) % 3]
        ctx.beginPath()
        ctx.moveTo(i * 92, h + 40)
        ctx.lineTo(i * 92 + h * 0.9, -40)
        ctx.stroke()
      }
    },
  },
  {
    label: 'Palm',
    ink: INK,
    src: '/palm-poster.webp',
    draw(ctx, w, h) {
      fill(ctx, '#D4ECF2', w, h)
      wave(ctx, SAND, w, h, h * 0.8, 1)
    },
  },
  {
    label: 'Ship it',
    ink: INK,
    draw(ctx, w, h) {
      // A cargo ship, loaded with containers and flying a release.
      fill(ctx, '#FBE7B8', w, h)
      disc(ctx, '#ffffff', w * 0.84, h * 0.2, 34)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(92, 118, 84, 138)
      ctx.fillStyle = INK
      for (let i = 0; i < 3; i++) ctx.fillRect(104 + i * 22, 134, 15, 15)
      ctx.fillStyle = '#D9482B'
      ctx.fillRect(112, 74, 34, 44)
      const stacks = [3, 4, 3, 4, 2]
      const colors = [GREEN, GOLD, '#D9482B', '#1F8FA3', '#4CC38A']
      stacks.forEach((height, column) => {
        for (let row = 0; row < height; row++) {
          ctx.fillStyle = colors[(column * 2 + row * 3) % colors.length]
          ctx.fillRect(190 + column * 66, 218 - row * 42, 62, 38)
          ctx.fillStyle = 'rgb(0 0 0 / 0.16)'
          for (let k = 1; k < 5; k++)
            ctx.fillRect(190 + column * 66 + k * 12, 222 - row * 42, 3, 30)
        }
      })
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.moveTo(58, 256)
      ctx.lineTo(572, 256)
      ctx.lineTo(514, 352)
      ctx.lineTo(96, 352)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = `600 46px ${FONT}`
      ctx.fillText('v1.0', 408, 318)
      wave(ctx, '#46AFC0', w, h, h * 0.77, 0.4)
      wave(ctx, '#BFE6EE', w, h, h * 0.86, 2.4)
    },
  },
]
