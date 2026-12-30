import { useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Project } from '@/data/projects'
import { around, bend, BEND_GLSL, EYE, locate, project, strain } from '@/lib/ribbon'

/*
 * Project cards on one bent strip that never ends. The opened card straightens
 * out into the sheet that ProjectSheet writes on, and its neighbours wait at the
 * edges. Nothing is drawn while nothing moves.
 */

/** Where a card's name is on the screen, in px, for the sheet's title to fly from. */
export interface NameSpot {
  x: number
  y: number
  size: number
}

export interface RibbonView {
  /** The place the ribbon glides to. Place 0 shows the first project, and so on, round and round. */
  target: number
  /** Asks for new frames after `target` was changed from outside. */
  wake?: () => void
  /** Where the name of the card in front is, at rest. */
  frontName?: () => NameSpot
}

const ASPECT = 1440 / 820
const GAP = 0.045
const OPEN_S = 0.85
const CLOSE_S = 0.6
/** The sheet's colour, and the sea that far cards fade into. */
export const PAPER = '#fffdf8'
const SEA = '#8fd0df'
/** The cards arrive from this many places away. */
const ARRIVE = 1.7

const VERTEX = `
uniform float half_, speed, open_, hover;
uniform bool tall;
uniform vec2 centre, card, flatAt, flatSize, touch;
varying vec2 at;
varying float depth, lean;
${BEND_GLSL}
void main() {
  at = uv;
  vec2 local = position.xy;
  vec3 bent = bend(centre + local * card, half_, speed, tall);
  // Under the mouse the card swells towards it. The outline stays where it is.
  vec2 rim = 1. - 4. * local * local, from = (uv - touch) * vec2(1.75, 1.);
  bent.z += hover * .16 * smoothstep(0., .6, rim.x) * smoothstep(0., .6, rim.y) * exp(-dot(from, from) * 5.);
  depth = bent.z;
  lean = cos(3.14159 * bent.x / half_) * exp(-bent.x * bent.x / (half_ * half_));
  vec3 flat_ = vec3(flatAt + local * flatSize, 0.);
  // The ribbon's wave stays in the edges until the very end.
  float wave = open_ * (1. - open_) * 4.;
  flat_.y += wave * .05 * sin(flat_.x * 2.4 + .6) * sign(local.y);
  flat_.z += wave * -.12 * sin(flat_.x * 1.7);
  vec3 p = mix(bent, flat_, open_);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`

const FRAGMENT = `
uniform sampler2D picture, label;
uniform float open_, half_, whole;
uniform vec2 centre, card, flatSize;
uniform vec3 paper, sea;
varying vec2 at;
varying float depth, lean;
void main() {
  vec2 size = mix(card, flatSize, open_);
  float r = .05;
  vec2 q = abs(at - .5) * size - size * .5 + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float aa = fwidth(d), alpha = 1. - smoothstep(-aa, aa, d);
  if (alpha < .01) discard;
  // Cropped to the card's shape, so it never stretches.
  vec2 fit = min(vec2(size.x / size.y / 1.756, 1.), vec2(1., size.y / size.x * 1.756));
  vec2 uv = (at - .5) * fit + .5;
  // The picture drifts inside its frame as the card passes by.
  float drift = clamp(centre.x / half_, -1.2, 1.2) * .03 * (1. - open_);
  vec3 c = texture2D(picture, (uv - .5) * .93 + .5 + vec2(drift, 0.)).rgb;
  vec4 name = texture2D(label, uv);
  c = mix(c, name.rgb, name.a * (1. - smoothstep(0., .25, open_)));
  c *= 1. + .07 * lean * (1. - open_);
  c = mix(c, sea, clamp(-depth * .75, 0., .5) * (1. - open_));
  c = mix(c, mix(sea, paper, whole), smoothstep(.2, .85, open_) * mix(.35, 1., whole));
  gl_FragColor = vec4(c, alpha);
}`

/** The project's name and an arrow, drawn on a clear card so they bend with it. */
function drawLabel(name: string, big: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 820
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  const { font, inset } = labelSize(big)
  const draw = () => {
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 1440, 820)
    const shade = ctx.createLinearGradient(0, 480, 0, 820)
    shade.addColorStop(0, 'rgb(3 34 50 / 0)')
    shade.addColorStop(1, 'rgb(3 34 50 / 0.72)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 480, 1440, 340)
    ctx.fillStyle = '#fff'
    ctx.font = `600 ${font}px "Space Grotesk Variable", sans-serif`
    ctx.fillText(name, inset, 820 - inset)
    const r = font * 0.62
    const [x, y] = [1440 - inset - r, 820 - inset - font * 0.34]
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1F2A24'
    ctx.lineWidth = r * 0.13
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x - r * 0.36, y)
    ctx.lineTo(x + r * 0.36, y)
    ctx.moveTo(x + r * 0.06, y - r * 0.3)
    ctx.lineTo(x + r * 0.36, y)
    ctx.lineTo(x + r * 0.06, y + r * 0.3)
    ctx.stroke()
    texture.needsUpdate = true
  }
  draw()
  return { texture, draw }
}
const labelSize = (big: boolean) => ({ font: big ? 92 : 58, inset: big ? 60 : 52 })

interface SceneProps {
  projects: Project[]
  /** Which project is open, or null. */
  open: number | null
  view: MutableRefObject<RibbonView>
  /** Shows the ribbon, once `onLoad` has reported its pictures ready. */
  ready: boolean
  onLoad: () => void
  onPick: (project: number, name: NameSpot) => void
}

function Ribbon({ projects, open, view, ready, onLoad, onPick }: SceneProps) {
  const { gl, size, invalidate, camera } = useThree()
  const half = size.width / size.height
  const tall = half < 0.9
  const card = useMemo(() => {
    const width = tall ? 1.74 * half : Math.min(0.92 * ASPECT, 1.5 * half)
    return new THREE.Vector2(width, width / ASPECT)
  }, [tall, half])
  const step = (tall ? card.y : card.x) + GAP
  const count = projects.length
  // Twice round, so a card never has to jump while it can be seen.
  const total = count * 2

  const strip = useMemo(() => {
    const loader = new THREE.TextureLoader(new THREE.LoadingManager(onLoad))
    const pictures = projects.map((p) => {
      const map = loader.load(p.shots[0].src, () => invalidate())
      map.anisotropy = 8
      return map
    })
    const labels = projects.map((p) => drawLabel(p.shortTitle ?? p.title, tall))
    void document.fonts.load('600 58px "Space Grotesk Variable"').then(() => {
      labels.forEach((l) => l.draw())
      invalidate()
    })
    const plane = new THREE.PlaneGeometry(1, 1, 40, 14)
    const shared = {
      half_: { value: 1 },
      speed: { value: 0 },
      open_: { value: 0 },
      tall: { value: tall },
      // The page mixes colours as they are written, and so does this.
      paper: { value: new THREE.Color(PAPER).convertLinearToSRGB() },
      sea: { value: new THREE.Color(SEA).convertLinearToSRGB() },
    }
    const cards = Array.from({ length: total }, (_, i) => {
      const own = {
        picture: { value: pictures[i % count] },
        label: { value: labels[i % count].texture },
        centre: { value: new THREE.Vector2() },
        card: { value: new THREE.Vector2() },
        flatAt: { value: new THREE.Vector2() },
        flatSize: { value: new THREE.Vector2(1, 1) },
        touch: { value: new THREE.Vector2(0.5, 0.5) },
        hover: { value: 0 },
        /** 1 for the card that is the sheet, 0 for its neighbours. */
        whole: { value: 0 },
      }
      const mesh = new THREE.Mesh(
        plane,
        new THREE.ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          uniforms: { ...shared, ...own },
          transparent: true,
          // Drawn far to near instead (see renderOrder).
          depthTest: false,
          side: THREE.DoubleSide,
        })
      )
      // The shader moves it, so three.js cannot tell whether it is in view.
      mesh.frustumCulled = false
      return { mesh, own }
    })
    return {
      cards,
      shared,
      dispose() {
        plane.dispose()
        pictures.forEach((map) => map.dispose())
        labels.forEach((l) => l.texture.dispose())
        cards.forEach(({ mesh }) => mesh.material.dispose())
      },
    }
  }, [projects, count, total, tall, onLoad, invalidate])
  useEffect(() => () => strip.dispose(), [strip])

  const state = useRef({
    /** Where the ribbon is, in places. */
    at: view.current.target,
    arrived: false,
    /** How far the opened card has turned into the sheet, in time from 0 to 1. */
    opened: open === null ? 0 : 1,
    /** The opened card, of all of them, and how far stepping to it has come. */
    picked: open ?? 0,
    slide: open ?? 0,
    sheet: { x: 0, y: 0, width: 1, height: 1 },
    hover: -1,
    last: 0,
  }).current

  useLayoutEffect(() => {
    const lens = camera as THREE.PerspectiveCamera
    lens.fov = (Math.atan(1 / EYE) * 360) / Math.PI
    lens.position.set(0, 0, EYE)
    lens.updateProjectionMatrix()
    invalidate()
  }, [camera, half, invalidate])

  // The cards come in with the ribbon already moving, so it rears up and settles.
  useEffect(() => {
    if (!ready || state.arrived) return
    state.arrived = true
    if (open === null) state.at = view.current.target - ARRIVE
    invalidate()
  }, [ready, open, state, view, invalidate])

  // Opened from outside, by a link or by stepping to the next project.
  useEffect(() => {
    if (open !== null && state.picked % count !== open) {
      state.picked =
        ((Math.round(state.at + around(open - state.at, count)) % total) + total) % total
    }
    if (state.opened === 0) state.slide = state.picked
    if (open !== null) view.current.target = state.at + around(state.picked - state.at, total)
    invalidate()
  }, [open, state, view, count, total, invalidate])

  useEffect(() => {
    const canvas = gl.domElement
    /** Where the name is on a card this far along the ribbon. */
    function nameAt(centre: number): NameSpot {
      const { font, inset } = labelSize(tall)
      const x = (inset / 1440 - 0.5) * card.x + (tall ? 0 : centre)
      const y = (inset / 820 - 0.5) * card.y - (tall ? centre : 0)
      const [sx, sy] = project(bend(x, y, half, 0, tall))
      const box = canvas.getBoundingClientRect()
      return {
        x: box.left + ((sx / half + 1) / 2) * box.width,
        y: box.top + ((1 - sy) / 2) * box.height,
        size: (font / 820) * card.y * (box.height / 2),
      }
    }
    view.current.wake = () => invalidate()
    view.current.frontName = () => nameAt(0)
    if (open !== null) return
    let drag: {
      x: number
      y: number
      last: number
      time: number
      flick: number
      moved: boolean
    } | null = null
    /** Places per px. */
    const pace = 2 / size.height / step

    function under(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      const [x, y] = locate(
        (((e.clientX - box.left) / box.width) * 2 - 1) * half,
        1 - ((e.clientY - box.top) / box.height) * 2,
        half,
        tall
      )
      const along = tall ? -y : x
      const place = Math.round(state.at + along / step)
      const u = tall ? x / card.x + 0.5 : (x - (place - state.at) * step) / card.x + 0.5
      const v = tall ? (y + (place - state.at) * step) / card.y + 0.5 : y / card.y + 0.5
      if (u < 0 || u > 1 || v < 0 || v > 1) return null
      return { index: ((place % total) + total) % total, place, u, v }
    }
    function onDown(e: PointerEvent) {
      if (e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      const along = tall ? e.clientY : e.clientX
      drag = { x: e.clientX, y: e.clientY, last: along, time: e.timeStamp, flick: 0, moved: false }
    }
    function onMove(e: PointerEvent) {
      if (drag) {
        const along = tall ? e.clientY : e.clientX
        const by = drag.last - along
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true
        if (drag.moved) {
          view.current.target += by * pace * 1.5
          const dt = Math.max(1, e.timeStamp - drag.time)
          drag.flick = 0.6 * drag.flick + 0.4 * (by / dt)
        }
        drag.last = along
        drag.time = e.timeStamp
      }
      const over = e.pointerType === 'touch' || drag?.moved ? null : under(e)
      state.hover = over?.index ?? -1
      if (over) strip.cards[over.index].own.touch.value.set(over.u, over.v)
      canvas.toggleAttribute('data-clickable', over !== null)
      invalidate()
    }
    function onUp(e: PointerEvent) {
      if (!drag) return
      const { moved, flick } = drag
      drag = null
      if (moved) {
        view.current.target += flick * pace * 260
        return invalidate()
      }
      const over = under(e)
      if (!over) return
      state.picked = over.index
      onPick(over.index % count, nameAt((over.place - state.at) * step))
    }
    const onCancel = () => (drag = null)
    const onLeave = () => {
      state.hover = -1
      invalidate()
    }
    function onWheel(e: WheelEvent) {
      if (e.ctrlKey) return
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const far = (tall ? 2 : 2 * half) / step
      const next = view.current.target + by * (e.deltaMode === 1 ? 32 : 1) * pace
      // Never more than a screen ahead, so a hard scroll still ends soon.
      view.current.target = Math.max(state.at - far, Math.min(state.at + far, next))
      invalidate()
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onCancel)
    canvas.addEventListener('pointerleave', onLeave)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      state.hover = -1
      canvas.removeAttribute('data-clickable')
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('wheel', onWheel)
    }
  }, [
    gl,
    open,
    view,
    state,
    strip,
    onPick,
    half,
    tall,
    card,
    step,
    count,
    total,
    size.height,
    invalidate,
  ])

  useFrame(() => {
    const now = performance.now()
    // After a rest the first frame has no past to measure from.
    const dt = now - state.last > 300 ? 1 / 60 : (now - state.last) / 1000
    state.last = now
    const { target } = view.current

    // Every 60th of a second covers a tenth of what is left.
    const gap = target - state.at
    state.at = Math.abs(gap) < 0.0004 ? target : target - gap * 0.9 ** (dt * 60)
    const speed = strain(((target - state.at) * step * size.height) / 2)

    if (open !== null) state.opened = Math.min(1, state.opened + dt / OPEN_S)
    else state.opened = Math.max(0, state.opened - dt / CLOSE_S)
    const t = state.opened
    // Opens fast and settles slowly. Closes evenly.
    const flat = open !== null ? 1 - (1 - t) ** 4 : t * t * (3 - 2 * t)

    const { shared, cards } = strip
    shared.half_.value = half
    shared.speed.value = speed * (1 - flat)
    shared.open_.value = flat

    // The sheet's own box, so the card always lands exactly under it.
    const canvas = gl.domElement.getBoundingClientRect()
    const box = document.querySelector('[data-project-sheet]')?.getBoundingClientRect()
    if (box) {
      const unit = 2 / canvas.height
      // A sheet as wide as the screen has no round corners to show.
      const bleed = box.width >= canvas.width ? 0.12 : 0
      state.sheet = {
        x: (box.left + box.width / 2 - canvas.left) * unit - half,
        y: 1 - (box.top + box.height / 2 - canvas.top) * unit,
        width: box.width * unit + bleed,
        height: box.height * unit + bleed,
      }
    }
    const { sheet } = state
    const turn = around(state.picked - state.slide, total)
    state.slide =
      Math.abs(turn) < 0.0004 ? state.picked : state.slide + turn * (1 - 0.9 ** (dt * 60))
    let moving =
      state.at !== target || state.slide !== state.picked || (open === null ? t > 0 : t < 1)
    cards.forEach(({ mesh, own }, i) => {
      const along = around(i - state.at, total) * step
      if (tall) own.centre.value.set(0, -along)
      else own.centre.value.set(along, 0)
      own.card.value.copy(card)
      const from = around(i - state.slide, total)
      const beside = Math.min(1, Math.abs(from))
      own.whole.value = 1 - beside
      const next = sheet.width / 2 + 0.03 + card.x / 2
      own.flatAt.value.set(
        sheet.x +
          Math.sign(from) * (beside * next + Math.max(0, Math.abs(from) - 1) * (card.x + GAP)),
        sheet.y
      )
      own.flatSize.value.set(
        sheet.width + (card.x - sheet.width) * beside,
        sheet.height * (1 - 0.24 * beside)
      )
      const goal = state.hover === i && open === null ? 1 : 0
      const left = goal - own.hover.value
      own.hover.value = Math.abs(left) < 0.002 ? goal : goal - left * Math.exp(-7 * dt)
      moving ||= own.hover.value !== goal
      // Far cards first.
      mesh.renderOrder = flat > 0 ? total - Math.abs(from) : -around(i - state.at, total)
    })
    if (moving) invalidate()
  })

  return (
    <>
      {strip.cards.map(({ mesh }, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </>
  )
}

export default function RibbonScene(props: SceneProps) {
  return (
    <Canvas
      aria-hidden="true"
      flat
      linear
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      className={`touch-none transition-opacity duration-500 ${props.ready ? 'opacity-100' : 'opacity-0'}`}
    >
      <Ribbon {...props} />
    </Canvas>
  )
}
