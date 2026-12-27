import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clamp, ENDLESS_GAP, frontsOf, mix, smooth, type SpiralState } from '@/lib/spiral'
import { CARD_H, CARD_W, FLAT_AT } from './cardSize'
import { FONT, panels } from './panelArt'

/*
 * The spiral and the title it winds through. It only draws: scroll and layout
 * live in CardSpiral, which writes a SpiralView and asks for a frame. Once the
 * entrance has played, nothing renders while nothing moves.
 */

/** What a stop's 3D card shows. */
export interface CardFace {
  logo: string
  tint: string
}

export interface SpiralView {
  state: SpiralState
  width: number
  height: number
  wide: boolean
  /** Where the front card's centre sits on screen, in px. */
  centerX: number
  centerY: number
  /** How present the found cards are. They leave when the visitor turns back. */
  found: number
  /** When the page started leaving (performance.now()), or 0. */
  leavingAt: number
  /** Screen px per scene unit at the front card. */
  unit: number
}

const FOV = 42 // wide enough that near cards loom
const RADIUS = 1.75
const TURN = Math.PI / 3 // six cards per turn
const RISE = 0.3
const LEAN = [-0.24, -0.34] // sideways, on the title screen and after it
const PITCH = 0.3 // looking down into the coil
const EXTRA = 14 // scenery cards before the first stop and after the last
const ENTER_SECONDS = 1.7
const LEAVE_MS = 340

const Z_AXIS = new THREE.Vector3(0, 0, 1)
const Y_AXIS = new THREE.Vector3(0, 1, 0)
const X_AXIS = new THREE.Vector3(1, 0, 0)
const FACING = new THREE.Quaternion()
/** How far a card comes forward as it flattens, so its neighbours cannot cut through it. */
const LIFT = 1.4
const FRONT = new THREE.Vector3(0, 0, RADIUS + LIFT)
const TEXTURE_W = 640
const TEXTURE_H = Math.round((TEXTURE_W * CARD_H) / CARD_W)

const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 4

/** A plane that can wrap around the spiral. Remembers where its points lie when flat. */
class BendyPlane extends THREE.PlaneGeometry {
  private flatX: number[]
  private bend = 0

  constructor(width: number, height: number) {
    super(width, height, 20, 1)
    const p = this.attributes.position
    this.flatX = Array.from({ length: p.count }, (_, k) => p.getX(k))
    this.setAttribute('color', new THREE.Float32BufferAttribute(p.count * 3, 3))
  }

  /** 1 is fully curved, 0 is flat. */
  wrap(bend: number) {
    if (this.bend === bend) return
    this.bend = bend
    const r = RADIUS / Math.max(bend, 1e-4)
    const p = this.attributes.position
    this.flatX.forEach((x, k) => {
      p.setX(k, Math.sin(x / r) * r)
      p.setZ(k, (Math.cos(x / r) - 1) * r)
    })
    p.needsUpdate = true
  }

  /** Darkens points as they turn away from the viewer, which is what makes the curve read. */
  shade(angle: number) {
    const c = this.attributes.color
    this.flatX.forEach((x, k) => {
      const facing = Math.cos(angle + (x / RADIUS) * this.bend)
      const light = mix(1, 0.74 + 0.26 * Math.max(0, facing), this.bend)
      c.setXYZ(k, light, light, light)
    })
    c.needsUpdate = true
  }
}

interface Card {
  index: number
  /** Which stop this card carries, found cards included, or -1 for scenery. */
  stop: number
  group: THREE.Group
  face: BendyPlane
  shadow: BendyPlane
  material: THREE.MeshBasicMaterial
}

function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  paint(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A soft dark rectangle, used under every card. */
function shadowTexture() {
  return canvasTexture(256, 192, (ctx) => {
    ctx.shadowColor = 'rgb(31 42 36 / 0.9)'
    ctx.shadowBlur = 34
    // Draw the shape off canvas so only its blur lands on it.
    ctx.shadowOffsetX = 1000
    ctx.fillRect(38 - 1000, 38, 180, 116)
  })
}

function loadImage(src: string) {
  const image = new Image()
  image.src = src
  return image.decode().then(() => image)
}

const BORDER = 12

function stopTexture(stop: CardFace, image: HTMLImageElement) {
  return canvasTexture(TEXTURE_W, TEXTURE_H, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, TEXTURE_W, TEXTURE_H)
    ctx.fillStyle = stop.tint
    ctx.fillRect(BORDER, BORDER, TEXTURE_W - BORDER * 2, TEXTURE_H - BORDER * 2)
    // The logo sits in the middle at half the card's height, as in CardSpiral.
    const scale = (TEXTURE_H * 0.5) / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    ctx.drawImage(image, (TEXTURE_W - w) / 2, (TEXTURE_H - h) / 2, w, h)
  })
}

function panelTexture(n: number, image?: HTMLImageElement) {
  const panel = panels[n]
  return canvasTexture(TEXTURE_W, TEXTURE_H, (ctx) => {
    const w = TEXTURE_W - BORDER * 2
    const h = TEXTURE_H - BORDER * 2
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, TEXTURE_W, TEXTURE_H)
    ctx.translate(BORDER, BORDER)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    panel.draw(ctx, w, h)
    if (image) {
      const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight)
      const iw = image.naturalWidth * scale
      const ih = image.naturalHeight * scale
      ctx.drawImage(image, (w - iw) / 2, (h - ih) * 0.12, iw, ih)
    }
    ctx.fillStyle = panel.ink
    ctx.font = `500 40px ${FONT}`
    if (panel.label) ctx.fillText(panel.label, 24, h - 24)
  })
}

function makeCards(stopCount: number, shadowMap: THREE.Texture): Card[] {
  const fronts = frontsOf(stopCount)
  const last = fronts[fronts.length - 1]
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  })
  return Array.from({ length: last + EXTRA * 2 + 1 }, (_, n) => {
    const index = n - EXTRA
    const stop = fronts.indexOf(index)
    const face = new BendyPlane(CARD_W, CARD_H)
    const shadow = new BendyPlane(CARD_W * 1.42, CARD_H * 1.65)
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    const under = new THREE.Mesh(shadow, shadowMaterial)
    under.position.set(0.03, -0.12, -0.09)
    const group = new THREE.Group()
    group.add(under, new THREE.Mesh(face, material))
    return { index, stop, group, face, shadow, material }
  })
}

/** The page title, set to span the screen. Two lines on phones, where one would be small. */
function titleTexture(width: number, wide: boolean) {
  const lines = wide ? ['Experience'] : ['Exper', 'ience']
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = `600 100px ${FONT}`
  const widest = Math.max(...lines.map((l) => probe.measureText(l).width))
  const size = ((width * (wide ? 0.95 : 0.9)) / widest) * 100
  const lineHeight = size * 0.86
  const height = lineHeight * lines.length + size * 0.26
  const texture = canvasTexture(Math.round(width * dpr), Math.round(height * dpr), (ctx) => {
    ctx.scale(dpr, dpr)
    ctx.font = `600 ${size}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillStyle = '#1F2A24'
    lines.forEach((line, i) => ctx.fillText(line, width / 2, lineHeight * (i + 1) - size * 0.08))
  })
  return { texture, height }
}

interface SpiralSceneProps {
  stops: CardFace[]
  /** The face shared by every card found after the last stop. */
  found: CardFace
  view: MutableRefObject<SpiralView | null>
  /** Filled in with a function that asks for one new frame. */
  requestFrame: MutableRefObject<(() => void) | null>
  /** Called once the pictures are ready and the entrance starts. */
  onEnter: () => void
}

function Spiral({ stops, found, view, requestFrame, onEnter }: SpiralSceneProps) {
  const invalidate = useThree((s) => s.invalidate)
  const width = useThree((s) => s.size.width)
  const shadowMap = useMemo(shadowTexture, [])
  const cards = useMemo(() => makeCards(stops.length, shadowMap), [stops.length, shadowMap])
  const title = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null)
  const titleHeight = useRef(0)
  /** Seconds since the entrance began. Negative until everything has loaded. */
  const entered = useRef(-1)

  useEffect(() => {
    requestFrame.current = () => invalidate()
    return () => {
      requestFrame.current = null
    }
  }, [invalidate, requestFrame])

  useEffect(() => {
    let live = true
    const textures: THREE.Texture[] = []
    // A picture that fails to load leaves a plain card rather than no page.
    const load = (src?: string) => (src ? loadImage(src).catch(() => undefined) : undefined)
    Promise.all([
      Promise.all([...stops, found].map((s) => load(s.logo))),
      Promise.all(panels.map((p) => load(p.src))),
      document.fonts.load(`600 100px ${FONT}`),
    ]).then(([logos, pictures]) => {
      if (!live) return
      const art = pictures.map((image, n) => panelTexture(n, image))
      const faces = logos.map((image, i) => (image ? stopTexture(stops[i] ?? found, image) : null))
      textures.push(...art, ...faces.filter((t) => t !== null))
      cards.forEach(({ index, stop, material }) => {
        // Scenery repeats every ENDLESS_GAP cards, which is what lets the end loop.
        material.map =
          stop >= 0
            ? faces[Math.min(stop, stops.length)]
            : art[((index + ENDLESS_GAP * 2) % ENDLESS_GAP) % art.length]
        material.needsUpdate = true
      })
      entered.current = Math.max(0, entered.current)
      onEnter()
      invalidate()
    })
    return () => {
      live = false
      textures.forEach((t) => t.dispose())
    }
  }, [cards, stops, found, invalidate, onEnter])

  useEffect(
    () => () => {
      cards.forEach(({ face, shadow, material }) => {
        face.dispose()
        shadow.dispose()
        material.dispose()
      })
      shadowMap.dispose()
    },
    [cards, shadowMap]
  )

  useEffect(() => {
    let texture: THREE.Texture | undefined
    let live = true
    document.fonts.load(`600 100px ${FONT}`).then(() => {
      if (!live || !title.current || !view.current) return
      const made = titleTexture(width, view.current.wide)
      texture = made.texture
      titleHeight.current = made.height
      title.current.material.map = made.texture
      title.current.material.needsUpdate = true
      invalidate()
    })
    return () => {
      live = false
      texture?.dispose()
    }
  }, [width, view, invalidate])

  const coil = useMemo(() => new THREE.Quaternion(), [])
  const turn = useMemo(() => new THREE.Quaternion(), [])

  useFrame(({ camera, scene }, delta) => {
    const v = view.current
    const label = title.current
    if (!v || !label) return
    const ready = entered.current >= 0
    if (ready && entered.current < ENTER_SECONDS) {
      entered.current += Math.min(delta, 1 / 30)
      invalidate()
    }
    const left = v.leavingAt ? performance.now() - v.leavingAt : 0
    if (left && left < LEAVE_MS * 1.5) invalidate()
    const enter = ready ? clamp(entered.current / ENTER_SECONDS) : 0
    const { intro, open } = v.state
    // The spiral spins up into place as it enters.
    const position = v.state.position - (1 - easeOut(enter)) * 5

    // Start far back behind the title, then move in.
    const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const near = v.height / v.unit / (2 * halfTan) + RADIUS
    const distance = mix(near * 1.75, near, intro)
    const originX = mix(v.width * 0.5, v.centerX, intro)
    const originY = mix(v.height * 0.44, v.centerY, intro)
    camera.position.set(0, 0, distance)
    ;(camera as THREE.PerspectiveCamera).setViewOffset(
      v.width,
      v.height,
      v.width / 2 - originX,
      v.height / 2 - originY,
      v.width,
      v.height
    )
    const fog = scene.fog as THREE.Fog
    fog.near = distance - RADIUS * 0.75
    fog.far = distance + RADIUS * 1.9

    // The title stands on the spiral's axis, so cards pass in front of and behind it.
    const perPx = (2 * halfTan * distance) / v.height
    const top = v.height - titleHeight.current - intro * v.height * 0.55
    const hidden = (1 - easeOut(enter * 1.5)) * titleHeight.current * 1.1
    label.visible = ready && intro < 0.7
    const leave = clamp(left / LEAVE_MS) ** 2
    const shrink = 1 - leave * 0.25
    label.scale.set(v.width * perPx * shrink, titleHeight.current * perPx * shrink, 1)
    label.position.set(
      (v.width / 2 - originX) * perPx,
      (originY - top - hidden - titleHeight.current / 2) * perPx,
      0
    )
    label.material.opacity = (1 - clamp(intro / 0.6)) * (1 - leave)

    coil.setFromAxisAngle(Z_AXIS, mix(LEAN[0], LEAN[1], intro))
    coil.multiply(turn.setFromAxisAngle(X_AXIS, PITCH))
    // On phones the coil is short until the scroll begins, so it leaves the title readable.
    const above = mix(v.wide ? 3.6 : 1.3, 3.6, intro)
    const below = mix(v.wide ? 3.6 : 1.65, 3.6, intro)
    for (const card of cards) {
      const steps = card.index - position
      const opened = card.stop < 0 ? 0 : open[card.stop]
      // Lower cards arrive first, so the coil builds upwards.
      const pop = easeOut(enter * 2.2 - clamp(0.5 - (steps * RISE) / 6) * 1.1)
      // Past FLAT_AT the HTML card has taken over.
      // On the way out each card shrinks where it is, nearest first.
      const gone = clamp((left - Math.min(Math.abs(steps) * 12, 120)) / LEAVE_MS) ** 2
      const size = (1 - gone) * (card.stop >= stops.length ? v.found : 1)
      card.group.visible =
        pop > 0 && size > 0.01 && steps * RISE > -above && steps * RISE < below && opened <= FLAT_AT
      if (!card.group.visible) continue
      const flat = smooth(opened / FLAT_AT)
      const angle = steps * TURN
      card.face.wrap(1 - flat)
      card.face.shade(angle)
      card.shadow.wrap(1 - flat)
      // Shrinks as it comes forward, so it stays the same size on screen.
      card.group.scale.setScalar(size * mix(0.6, 1, pop) * (1 - (flat * LIFT) / (near - RADIUS)))
      card.group.position
        .set(Math.sin(angle) * RADIUS, -steps * RISE - (1 - pop) * 1.4, Math.cos(angle) * RADIUS)
        .applyQuaternion(coil)
        .lerp(FRONT, flat)
      card.group.quaternion
        .copy(coil)
        .multiply(turn.setFromAxisAngle(Y_AXIS, angle))
        .slerp(FACING, flat)
    }
  })

  return (
    <>
      <mesh ref={title} visible={false}>
        <planeGeometry />
        <meshBasicMaterial transparent depthWrite={false} fog={false} />
      </mesh>
      {cards.map((card) => (
        <primitive key={card.index} object={card.group} />
      ))}
    </>
  )
}

export default function SpiralScene(props: SpiralSceneProps) {
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop="demand"
      camera={{ fov: FOV, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#F6F1E7', 1, 9]} />
      <Spiral {...props} />
    </Canvas>
  )
}
