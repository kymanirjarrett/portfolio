import { useEffect, useMemo, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GAP, mix, smooth, type SpiralState } from '@/lib/spiral'
import { CARD_H, CARD_W, FLAT_AT } from './cardSize'

/*
 * The spiral itself. It only draws: scroll and layout live in CardSpiral, which
 * writes a SpiralView and asks for a frame. Nothing renders while nothing moves.
 */

export interface SpiralView {
  state: SpiralState
  width: number
  height: number
  /** Where the front card's centre sits on screen, in px. */
  centerX: number
  centerY: number
  /** Screen px per scene unit at the front card. */
  unit: number
}

const FOV = 35
const RADIUS = 1.7
const TURN = Math.PI / 3 // six cards per turn
const RISE = 0.3
const TILT = -0.2
const EXTRA = 7 // filler cards before the first stop and after the last
const FILLERS = ['#A7E3C4', '#E8E3D6', '#4CC38A', '#D4ECF2', '#1F9A6B', '#E8E3D6']

const Z_AXIS = new THREE.Vector3(0, 0, 1)
const Y_AXIS = new THREE.Vector3(0, 1, 0)
const FLAT = new THREE.Quaternion()

interface Card {
  index: number
  /** Which stop this card carries, or -1 for filler. */
  stop: number
  group: THREE.Group
  geometry: THREE.PlaneGeometry
  front: THREE.MeshBasicMaterial
  back: THREE.MeshBasicMaterial
  flatX: number[]
  bend: number
}

function makeCards(stopCount: number): Card[] {
  const last = (stopCount - 1) * GAP
  return Array.from({ length: last + EXTRA * 2 + 1 }, (_, n) => {
    const index = n - EXTRA
    const stop = index >= 0 && index <= last && index % GAP === 0 ? index / GAP : -1
    const color = stop >= 0 ? '#ffffff' : FILLERS[n % FILLERS.length]
    const geometry = new THREE.PlaneGeometry(CARD_W, CARD_H, 24, 1)
    const front = new THREE.MeshBasicMaterial({ color })
    const back = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
    const group = new THREE.Group()
    group.add(new THREE.Mesh(geometry, front), new THREE.Mesh(geometry, back))
    const position = geometry.attributes.position
    const flatX = Array.from({ length: position.count }, (_, k) => position.getX(k))
    return { index, stop, group, geometry, front, back, flatX, bend: 0 }
  })
}

/** Wraps a flat card around the spiral: 1 is fully curved, 0 is flat. */
function bendCard(card: Card, bend: number) {
  if (card.bend === bend) return
  card.bend = bend
  const r = RADIUS / Math.max(bend, 1e-4)
  const position = card.geometry.attributes.position
  card.flatX.forEach((x, k) => {
    position.setX(k, Math.sin(x / r) * r)
    position.setZ(k, (Math.cos(x / r) - 1) * r)
  })
  position.needsUpdate = true
}

/** A white card with the logo in the middle, at half the card's height. */
function drawLogo(image: HTMLImageElement): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round((1024 * CARD_H) / CARD_W)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const scale = (canvas.height * 0.5) / Math.max(image.naturalWidth, image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

interface SpiralSceneProps {
  logos: string[]
  view: MutableRefObject<SpiralView | null>
  /** Filled in with a function that asks for one new frame. */
  requestFrame: MutableRefObject<(() => void) | null>
}

function Cards({ logos, view, requestFrame }: SpiralSceneProps) {
  const invalidate = useThree((s) => s.invalidate)
  const cards = useMemo(() => makeCards(logos.length), [logos.length])

  useEffect(() => {
    requestFrame.current = () => invalidate()
    invalidate()
    return () => {
      requestFrame.current = null
    }
  }, [invalidate, requestFrame])

  useEffect(() => {
    let live = true
    cards.forEach(({ stop, front }) => {
      if (stop < 0) return
      const image = new Image()
      image.onload = () => {
        if (!live) return
        front.map = drawLogo(image)
        front.needsUpdate = true
        invalidate()
      }
      image.src = logos[stop]
    })
    return () => {
      live = false
      cards.forEach(({ geometry, front, back }) => {
        front.map?.dispose()
        front.dispose()
        back.dispose()
        geometry.dispose()
      })
    }
  }, [cards, logos, invalidate])

  const tilt = useMemo(() => new THREE.Quaternion(), [])
  const yaw = useMemo(() => new THREE.Quaternion(), [])

  useFrame(({ camera, scene }) => {
    const v = view.current
    if (!v) return
    const { intro, position, open } = v.state

    // Start far back behind the big title, then move in and lean the spiral over.
    const halfFov = THREE.MathUtils.degToRad(FOV / 2)
    const near = v.height / v.unit / (2 * Math.tan(halfFov)) + RADIUS
    const distance = mix(near * 1.95, near, intro)
    camera.position.set(0, 0, distance)
    ;(camera as THREE.PerspectiveCamera).setViewOffset(
      v.width,
      v.height,
      v.width / 2 - mix(v.width / 2, v.centerX, intro),
      mix(v.height * 0.09, v.height / 2 - v.centerY, intro),
      v.width,
      v.height
    )
    const fog = scene.fog as THREE.Fog
    fog.near = distance - RADIUS * 0.6
    fog.far = distance + RADIUS * 2.2

    tilt.setFromAxisAngle(Z_AXIS, TILT * intro)
    for (const card of cards) {
      const steps = card.index - position
      const opened = card.stop < 0 ? 0 : open[card.stop]
      // Past FLAT_AT the HTML card has taken over.
      card.group.visible = Math.abs(steps * RISE) < 4.5 && opened <= FLAT_AT
      if (!card.group.visible) continue
      const flat = smooth(opened / FLAT_AT)
      const angle = steps * TURN
      bendCard(card, 1 - flat)
      card.group.position
        .set(Math.sin(angle) * RADIUS, -steps * RISE, Math.cos(angle) * RADIUS)
        .applyQuaternion(tilt)
      card.group.quaternion
        .copy(tilt)
        .multiply(yaw.setFromAxisAngle(Y_AXIS, angle))
        .slerp(FLAT, flat)
    }
  })

  return (
    <>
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
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ fov: FOV, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#F6F1E7', 1, 9]} />
      <Cards {...props} />
    </Canvas>
  )
}
