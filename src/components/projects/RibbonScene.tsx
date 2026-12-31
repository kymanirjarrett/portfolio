import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Project } from '@/data/projects'
import { around, bend, BEND_GLSL, EYE, follow, gapAt, locate, project, strain } from '@/lib/ribbon'

/*
 * Project cards on one bent strip that never ends. The opened card leaves a sheet
 * of paper behind that ProjectSheet writes on, and drops into its place as the
 * first picture there. The neighbours wait at the edges. The sheet's pictures are
 * drawn here too, so they can bend as they scroll. Nothing is drawn while nothing
 * moves.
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

/** What PictureLoop tells the scene. */
export interface Column {
  /** How far the pictures still have to go, in px. */
  gap: number
  /** Draws them where they are now. */
  draw?: () => void
}

const ASPECT = 1440 / 820
const GAP = 0.045
/** Corner radius of the cards, on a screen 2 units tall. */
const CORNER = 0.05
const OPEN_S = 0.85
const CLOSE_S = 0.6
/** The sheet's colour. */
export const PAPER = '#fffdf8'
/** Corner radius of the pictures on the sheet, in px. Matches `rounded-lg`. */
const SHOT_CORNER = 8
/** How much of a card shows in the water under it. */
const MIRROR = 0.3
/** How far the pictures bow at full speed. */
const BULGE = 0.26
/** The cards arrive from this many places away. */
const ARRIVE = 1.7

const vertex = (kind: 'face' | 'shadow' | 'mirror') => `
uniform float half_, speed, open_, hover;
uniform bool tall;
uniform vec2 centre, card, flatAt, flatSize, touch;
varying vec2 at;
varying vec3 normal_;
${BEND_GLSL}
vec3 place(vec2 local) {
  vec3 p = bend(centre + local * card, half_, speed, tall);
  // Under the mouse the card swells towards it. The outline stays where it is.
  vec2 rim = 1. - 4. * local * local, from = (local + .5 - touch) * vec2(1.75, 1.);
  p.z += hover * .16 * smoothstep(0., .6, rim.x) * smoothstep(0., .6, rim.y) * exp(-dot(from, from) * 5.);
  return p;
}
void main() {
  vec2 local = position.xy${kind === 'shadow' ? ' * 1.6' : ''};
  at = local + .5;
  ${
    // The ribbon carries on below the card, upside down.
    kind === 'mirror' ? `at.y *= ${MIRROR}; local.y = -.53 - at.y;` : ''
  }
  vec3 bent = place(local);
  normal_ = normalize(cross(place(local + vec2(.01, 0.)) - bent, place(local + vec2(0., .01)) - bent));
  vec3 flat_ = vec3(flatAt + local * flatSize, 0.);
  // The ribbon's wave stays in the edges until the very end.
  float wave = open_ * (1. - open_) * 4.;
  flat_.y += wave * .05 * sin(flat_.x * 2.4 + .6) * sign(local.y);
  flat_.z += wave * -.12 * sin(flat_.x * 1.7);
  vec3 p = mix(bent, flat_, open_);
  ${kind === 'shadow' ? 'p += vec3(.02, -.1, -.1);' : ''}
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`

const EDGE = `
varying vec2 at;
varying vec3 normal_;
uniform float open_, corner;
uniform vec2 card, flatSize;
/** Distance to the card's edge, below 0 inside it. */
float edge() {
  vec2 size = mix(card, flatSize, open_);
  vec2 q = abs(at - .5) * size - size * .5 + corner;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
}`

const FACE = `
uniform sampler2D picture, label;
uniform float cover, alpha, focus;
uniform vec3 paper;
${EDGE}
void main() {
  float d = edge(), aa = fwidth(d), inside = 1. - smoothstep(-aa, aa, d);
  if (inside < .01) discard;
  // Cropped to the card's shape, so it never stretches.
  vec2 size = mix(card, flatSize, open_);
  vec2 fit = min(vec2(size.x / size.y / 1.756, 1.), vec2(1., size.y / size.x * 1.756));
  vec2 uv = (at - .5) * fit + .5;
  // The more it is cropped, the further it moves over to what should stay in view.
  uv.x += clamp(focus - .5, fit.x * .5 - .5, .5 - fit.x * .5);
  vec3 c = texture2D(picture, uv).rgb;
  vec4 name = texture2D(label, uv);
  c = mix(c, name.rgb, name.a * (1. - smoothstep(0., .25, open_)));
  // Darker where the card turns out of the light.
  float light = smoothstep(.62, .9, dot(normalize(normal_), normalize(vec3(.3, .5, 1.))));
  c *= mix(mix(.66, 1., light), 1., open_);
  gl_FragColor = vec4(mix(c, paper, cover), alpha * inside);
}`

/** The foot of the card, faint and blurred, as if on wet sand. */
const REFLECTION = `
uniform sampler2D picture;
${EDGE}
void main() {
  float d = edge(), aa = fwidth(d), deep = at.y / ${MIRROR.toFixed(2)};
  vec3 c = vec3(0.);
  for (float i = -2.; i < 3.; i++)
    c += texture2D(picture, at + vec2(i * .004 * deep, 0.), 2.5).rgb * .2;
  float alpha = .26 * pow(1. - deep, 1.6) * (1. - smoothstep(0., .12, open_));
  gl_FragColor = vec4(c, alpha * (1. - smoothstep(-aa, aa, d)));
}`

const SHADOW = `
uniform float dark;
${EDGE}
void main() {
  gl_FragColor = vec4(.07, .16, .19, 1.) * dark * (1. - smoothstep(-.14, .2, edge()));
}`

/** A picture on the sheet. While the column moves, it bows as one piece. */
const SHOT_VERTEX = `
uniform vec2 centre, size, screen;
uniform float bulge;
varying vec2 at;
varying float slope;
void main() {
  at = uv;
  vec2 p = centre + position.xy * size;
  float t = clamp((p.y - screen.x) / screen.y, -1., 1.);
  slope = bulge * t;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, bulge * (1. - t * t), 1.);
}`
const SHOT_FACE = `
uniform sampler2D picture;
uniform vec2 size, clip;
uniform float alpha, corner;
varying vec2 at;
varying float slope;
void main() {
  if (gl_FragCoord.y < clip.x || gl_FragCoord.y > clip.y) discard;
  vec2 q = abs(at - .5) * size - size * .5 + corner;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner, aa = fwidth(d);
  vec3 c = texture2D(picture, at).rgb * (1. - .5 * abs(slope));
  gl_FragColor = vec4(c, alpha * (1. - smoothstep(-aa, aa, d)));
}`

/** For shaders that move their own points and are drawn far to near (see renderOrder). */
function makeMesh(
  plane: THREE.PlaneGeometry,
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>
) {
  const mesh = new THREE.Mesh(
    plane,
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide,
    })
  )
  // three.js cannot tell whether it is in view.
  mesh.frustumCulled = false
  return mesh
}

const makeShot = (plane: THREE.PlaneGeometry) => {
  const own = {
    picture: { value: null as THREE.Texture | null },
    centre: { value: new THREE.Vector2() },
    size: { value: new THREE.Vector2() },
    /** Middle and half height of the sheet. */
    screen: { value: new THREE.Vector2(0, 1) },
    /** The sheet's bottom and top, in pixels of the canvas. */
    clip: { value: new THREE.Vector2() },
    bulge: { value: 0 },
    alpha: { value: 1 },
    corner: { value: 0 },
  }
  return { mesh: makeMesh(plane, SHOT_VERTEX, SHOT_FACE, own), own }
}

/** The project's name, drawn on a clear card so they bend with it. */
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
  /** The sheet's pictures, as they scroll. */
  column: MutableRefObject<Column>
  /** Shows the ribbon, once `onLoad` has reported its pictures ready. */
  ready: boolean
  onLoad: () => void
  onPick: (project: number, name: NameSpot) => void
}

function Ribbon({ projects, open, view, column, ready, onLoad, onPick }: SceneProps) {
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
    }
    function makeCard() {
      const own = {
        picture: { value: pictures[0] },
        label: { value: labels[0].texture as THREE.Texture },
        centre: { value: new THREE.Vector2() },
        card: { value: new THREE.Vector2() },
        flatAt: { value: new THREE.Vector2() },
        flatSize: { value: new THREE.Vector2(1, 1) },
        touch: { value: new THREE.Vector2(0.5, 0.5) },
        hover: { value: 0 },
        corner: { value: CORNER },
        /** How much of the picture the paper hides. */
        cover: { value: 0 },
        /** What a narrow crop keeps in the middle, from 0 at the left of the picture to 1. */
        focus: { value: 0.5 },
        dark: { value: 0.4 },
        alpha: { value: 1 },
      }
      const uniforms = { ...shared, ...own }
      const mesh = makeMesh(plane, vertex('face'), FACE, uniforms)
      const shadow = makeMesh(plane, vertex('shadow'), SHADOW, uniforms)
      shadow.material.premultipliedAlpha = true
      shadow.material.blendEquation = THREE.MaxEquation
      const mirror = makeMesh(plane, vertex('mirror'), REFLECTION, uniforms)
      return { mesh, shadow, mirror, own }
    }
    const cards = Array.from({ length: total }, (_, i) => {
      const made = makeCard()
      made.own.picture.value = pictures[i % count]
      made.own.label.value = labels[i % count].texture
      return made
    })
    /** The opened card on its way to its place on the sheet, and back. */
    const flyer = makeCard()
    const shots: ReturnType<typeof makeShot>[] = []
    const stage = new THREE.Group()
    for (const { mesh, shadow } of [...cards, flyer]) stage.add(shadow, mesh)
    // Cards in a column stand on each other, not on the water.
    if (!tall) for (const { mirror } of cards) stage.add(mirror)
    return {
      cards,
      flyer,
      shared,
      pictures,
      labels,
      stage,
      shot(i: number) {
        if (!shots[i]) stage.add((shots[i] = makeShot(plane)).mesh)
        return shots[i]
      },
      shots,
      dispose() {
        plane.dispose()
        pictures.forEach((map) => map.dispose())
        labels.forEach((l) => l.texture.dispose())
        for (const { material } of stage.children as THREE.Mesh<never, THREE.Material>[])
          material.dispose()
      },
    }
  }, [projects, count, total, tall, onLoad, invalidate])
  useEffect(() => () => strip.dispose(), [strip])
  // A preview left half faded in would stay that way.
  useEffect(
    () => () => {
      document.querySelector<HTMLElement>('[data-lands="live"]')?.style.removeProperty('opacity')
    },
    []
  )

  const state = useRef({
    /** Where the ribbon is, in places, and how many it passes per second. */
    at: view.current.target,
    speed: 0,
    arrived: false,
    /** How far the opened card has turned into the sheet, in time from 0 to 1. */
    opened: open === null ? 0 : 1,
    /** The opened card, of all of them, and how far stepping to it has come. */
    picked: open ?? 0,
    slide: open ?? 0,
    sheet: { x: 0, y: 0, width: 1, height: 1 },
    /** The picture on the sheet that the card turns into, and whether it is the card's own. */
    first: { x: 0, y: 0, width: 1, height: 1 },
    same: true,
    /** Corner radius of a live preview the card turns into, in px. Null for a picture. */
    live: null as number | null,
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

  // The pictures of the open project. The first one is on its card already.
  const maps = useRef(new Map<string, THREE.Texture | 'loading' | 'failed'>())
  useEffect(() => {
    // They stay until the next project opens, since closing fades them out.
    if (open === null) return
    const own = maps.current
    own.forEach((map) => typeof map !== 'string' && map.dispose())
    own.clear()
    own.set(projects[open].shots[0].src, strip.pictures[open])
  }, [open, projects, strip])
  useEffect(() => {
    const own = maps.current
    return () => own.forEach((map) => typeof map !== 'string' && map.dispose())
  }, [])
  /** Loads one picture. Until it is here, the page shows its own. */
  const load = useCallback(
    (src: string) => {
      const own = maps.current
      own.set(src, 'loading')
      const image = new Image()
      image.src = src
      image.decode().then(
        () => {
          // The project may have been closed since.
          if (own.get(src) !== 'loading') return
          const map = new THREE.Texture(image)
          map.anisotropy = 8
          map.needsUpdate = true
          own.set(src, map)
          invalidate()
        },
        () => void own.set(src, 'failed')
      )
    },
    [invalidate]
  )
  useEffect(() => {
    const own = column.current
    own.draw = () => invalidate()
    return () => void (own.draw = undefined)
  }, [column, invalidate])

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
    // The time this frame is for, not the time this code runs at, which wobbles.
    const now = Number(document.timeline.currentTime)
    // After a rest the first frame has no past to measure from.
    const dt = now - state.last > 300 ? 1 / 60 : (now - state.last) / 1000
    state.last = now
    const { target } = view.current

    ;[state.at, state.speed] = follow(state.at, state.speed, target, dt)
    if (Math.abs(target - state.at) < 0.0004 && Math.abs(state.speed) < 0.004) {
      state.at = target
      state.speed = 0
    }
    const speed = strain((gapAt(state.speed) * step * size.height) / 2)

    if (open !== null) state.opened = Math.min(1, state.opened + dt / OPEN_S)
    else state.opened = Math.max(0, state.opened - dt / CLOSE_S)
    const t = state.opened
    // Opens fast and settles slowly. Closes evenly.
    const flat = open !== null ? 1 - (1 - t) ** 4 : t * t * (3 - 2 * t)

    const { shared, cards, flyer } = strip
    shared.half_.value = half
    shared.speed.value = speed * (1 - flat)
    shared.open_.value = flat

    // Everything on the page is measured, so what is drawn always lands exactly on it.
    const canvas = gl.domElement.getBoundingClientRect()
    const unit = 2 / canvas.height
    const measure = (box: DOMRect, bleed = 0) => ({
      x: (box.left + box.width / 2 - canvas.left) * unit - half,
      y: 1 - (box.top + box.height / 2 - canvas.top) * unit,
      width: box.width * unit + bleed,
      height: box.height * unit + bleed,
    })
    const page = document.querySelector<HTMLElement>('[data-project-sheet]')
    const flying = t > 0 && t < 1
    if (page) {
      const box = page.getBoundingClientRect()
      // A sheet as wide as the screen has no round corners to show.
      state.sheet = measure(box, box.width >= canvas.width ? 0.12 : 0)
      // It lands as the first picture, and lifts off from the one nearest the middle.
      const middle = canvas.top + canvas.height / 2
      const live = page.querySelector<HTMLElement>('[data-lands="live"]')
      const spots = live ? [live] : page.querySelectorAll(open === null ? 'img' : '[data-lands]')
      const [spot] = [...spots]
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .map((it) => ({ ...it, off: Math.abs(it.box.top + it.box.height / 2 - middle) }))
        .sort((a, b) => a.off - b.off)
      state.same = spot?.el.hasAttribute('data-lands') ?? true
      if (spot && t < 1) state.first = measure(spot.box)
      page.toggleAttribute('data-in-flight', t < 1 && state.same && !live)
      // The live preview lies over the card, and fades in once the card is in its place.
      state.live = live && parseFloat(getComputedStyle(live).borderRadius)
      if (live) live.style.opacity = t < 1 ? String(Math.max(0, 1 - (1 - t) * 4)) : ''
      drawShots(page, box)
    } else strip.shots.forEach(({ mesh }) => (mesh.visible = false))

    function drawShots(page: HTMLElement, box: DOMRect) {
      const images = [...page.querySelectorAll<HTMLImageElement>('[data-shot]')]
      const screen = measure(box)
      const { gap } = column.current
      const ratio = gl.domElement.height / canvas.height
      images.forEach((image, i) => {
        const src = image.getAttribute('src')!
        const map = maps.current.get(src)
        const { mesh, own } = strip.shot(i)
        const lands = image.hasAttribute('data-lands')
        const drawn = map !== undefined && typeof map !== 'string'
        mesh.visible =
          drawn && (t === 1 || (open === null && !(lands && page.hasAttribute('data-in-flight'))))
        // One at a time, and not while the card is still on its way.
        if (map === undefined && t === 1 && ![...maps.current.values()].includes('loading'))
          load(src)
        if (!drawn) return
        image.style.opacity = '0'
        const spot = measure(image.getBoundingClientRect())
        own.picture.value = map
        own.centre.value.set(spot.x, spot.y)
        own.size.value.set(spot.width, spot.height)
        own.screen.value.set(screen.y, screen.height / 2)
        own.clip.value.set((canvas.bottom - box.bottom) * ratio, (canvas.bottom - box.top) * ratio)
        own.bulge.value = Math.sign(gap) * strain(gap) * BULGE
        own.corner.value = SHOT_CORNER * unit
        // They come in with the page's own fade, and go before the sheet folds up.
        const entrance = image.closest('.enter-pictures')
        const entered = entrance ? Number(getComputedStyle(entrance).opacity) : 1
        own.alpha.value = entered * Math.max(0, 1 - (1 - t) * 3.7)
        if (entered < 1) invalidate()
        mesh.renderOrder = total + 1
      })
      strip.shots.slice(images.length).forEach(({ mesh }) => (mesh.visible = false))
    }
    const { sheet } = state
    const turn = around(state.picked - state.slide, total)
    state.slide =
      Math.abs(turn) < 0.0004 ? state.picked : state.slide + turn * (1 - 0.9 ** (dt * 60))
    let moving =
      state.at !== target || state.slide !== state.picked || (open === null ? t > 0 : t < 1)
    cards.forEach(({ mesh, shadow, mirror, own }, i) => {
      const along = around(i - state.at, total) * step
      if (tall) own.centre.value.set(0, -along)
      else own.centre.value.set(along, 0)
      own.card.value.copy(card)
      const from = around(i - state.slide, total)
      const beside = Math.min(1, Math.abs(from))
      // Under the flying card there is only paper. The neighbours pale a little.
      own.cover.value =
        flying && i === state.picked
          ? 1
          : THREE.MathUtils.smoothstep(flat, 0.2, 0.85) * (1 - 0.4 * beside)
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
      // On the ribbon the shadows fall behind every card, and on the way to the
      // sheet the opened card's falls on its neighbours.
      const over = flat > 0 && beside < 0.5
      shadow.renderOrder = over ? mesh.renderOrder - 0.5 : -total
      mirror.renderOrder = 0.5 - total
      // Two shadows that meet do not add up to a darker one.
      shadow.material.blending = over ? THREE.NormalBlending : THREE.CustomBlending
    })
    flyer.mesh.visible = flyer.shadow.visible = flying
    if (flying) {
      const { own } = flyer
      own.focus.value = projects[state.picked % count].preview?.focus ?? 0.5
      const { first } = state
      const index = state.picked % count
      own.picture.value = strip.pictures[index]
      own.label.value = strip.labels[index].texture
      own.centre.value.copy(cards[state.picked].own.centre.value)
      own.card.value.copy(card)
      own.flatAt.value.set(first.x, first.y)
      own.flatSize.value.set(first.width, first.height)
      own.corner.value = CORNER + ((state.live ?? SHOT_CORNER) * unit - CORNER) * flat
      // Another picture changes into the card's own on the way.
      own.alpha.value = state.same ? 1 : Math.min(1, (1 - t) * 4)
      own.dark.value = 0.4 * (1 - flat) * own.alpha.value
      flyer.shadow.renderOrder = total + 1
      flyer.mesh.renderOrder = total + 2
    }
    if (moving) invalidate()
  })

  return <primitive object={strip.stage} />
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
