import { generateGraph, GRAPH_SEED, GRID_ROWS, LEVEL_COLORS } from '@/lib/nameGrid'

/*
 * Pictures for the cards between stops. Each is drawn in code or loaded from
 * `src`, so a photo can replace a drawing by swapping one entry.
 */

export interface Panel {
  label: string
  /** Label colour. */
  ink: string
  /** An image in public/, drawn to cover the card on top of `draw`. */
  src?: string
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
}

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

export const panels: Panel[] = [
  {
    label: 'Low tide',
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
      fill(ctx, INK, w, h)
      const rows = [0.24, 0.48, 0.7]
      ctx.lineWidth = 5
      ctx.strokeStyle = '#4CC38A'
      rows.forEach((y) => {
        ctx.beginPath()
        ctx.moveTo(w * 0.2, h * y)
        ctx.bezierCurveTo(w * 0.36, h * y, w * 0.36, h * 0.48, w * 0.52, h * 0.48)
        ctx.lineTo(w * 0.84, h * 0.48)
        ctx.stroke()
        disc(ctx, '#A7E3C4', w * 0.2, h * y, 15)
      })
      disc(ctx, GOLD, w * 0.52, h * 0.48, 26)
      disc(ctx, '#ffffff', w * 0.84, h * 0.48, 18)
    },
  },
  {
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
      fill(ctx, GOLD, w, h)
      const lines = [
        [0, 150, 70],
        [1, 90, 170],
        [2, 210, 60],
        [2, 120, 0],
        [1, 60, 120],
      ]
      lines.forEach(([indent, a, b], i) => {
        const y = 44 + i * 42
        const x = 44 + indent * 34
        ctx.fillStyle = INK
        ctx.beginPath()
        ctx.roundRect(x, y, a, 18, 9)
        ctx.fill()
        if (!b) return
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.roundRect(x + a + 14, y, b, 18, 9)
        ctx.fill()
      })
    },
  },
]
