import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { projectAt } from '@/lib/wall'
import {
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  windowFragment,
  windowVertex,
  type WallSize,
} from './shaders'

/*
 * The visitor stands in shallow water, facing a beach, with project windows
 * hanging around them on a round wall. It only draws and reports what was
 * touched: ProjectWall decides where to turn and what opens.
 */

export interface WallView {
  /** The place at the centre. A whole number once the wall is at rest. */
  target: number
  /** True from the click on a window until its project is closed again. */
  opening: boolean
  /** Where the front window is on the screen, in px. Set by the scene. */
  box?: () => { x: number; y: number; width: number; height: number }
}

const STEP = Math.PI / 3
const WALL: WallSize = { radius: 4.6, arc: STEP * 0.9, height: 2.46, lift: 0.2, grow: 1.1 }
const EYE = new THREE.Vector3(0, 1.62, -0.75)
/** Two windows on either side of the front one cover everything in view. */
const SLOTS = [-2, -1, 0, 1, 2]
const SHIFT = 0.045 // nudges the view down, for more water
/** How far the wall swings in from when the page opens, in places. */
const SWING = 0.7
/** How briskly the wall glides to where it is sent. */
const GLIDE = 7
/** The front window pops out this often, for this long, in seconds, to invite a click. */
const POP_EVERY = 3.5
const POP_FOR = 0.45
/** How far the view turns towards the mouse, in radians. */
const LOOK = 0.018

interface SceneProps {
  images: string[]
  view: MutableRefObject<WallView>
  /** Called with the project at the centre whenever it changes. */
  onFront: (project: number) => void
  /** Called with the place of a window that was clicked. */
  onPick: (place: number) => void
  /** Called once the opened window is at the front. */
  onArrive: () => void
}

function createWall(images: string[], onLoad: () => void) {
  const loading = new THREE.LoadingManager(onLoad)
  const loader = new THREE.TextureLoader(loading)
  const maps = images.map((src) => {
    const map = loader.load(src)
    map.anisotropy = 8
    return map
  })
  const mirror = new THREE.WebGLRenderTarget(4, 4)
  const above = new THREE.Scene()
  const below = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 200)

  const water = {
    time: { value: 0 },
    size: { value: new THREE.Vector2() },
    mirror: { value: mirror.texture },
    eye: { value: EYE },
  }
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.ShaderMaterial({
      vertexShader: GROUND_VERTEX,
      fragmentShader: GROUND_FRAGMENT,
      uniforms: water,
    })
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.z = -60
  above.add(ground)

  const plane = new THREE.PlaneGeometry(1, 1, 64, 1)
  const windows = SLOTS.map((slot) => {
    const uniforms = {
      map: { value: maps[0] },
      angle: { value: 0 },
      pop: { value: 0 },
    }
    const mesh = (reflected: number) => {
      const m = new THREE.Mesh(
        plane,
        new THREE.ShaderMaterial({
          vertexShader: windowVertex(WALL),
          fragmentShader: windowFragment(WALL),
          transparent: true,
          side: THREE.DoubleSide,
          uniforms: { ...uniforms, reflected: { value: reflected } },
        })
      )
      // The shader moves it, so three.js cannot tell whether it is in view.
      m.frustumCulled = false
      return m
    }
    const front = mesh(0)
    const reflection = mesh(1)
    reflection.scale.y = -1
    above.add(front)
    below.add(reflection)
    return { slot, uniforms, front, reflection, popSpeed: 0 }
  })

  return {
    above,
    below,
    camera,
    maps,
    mirror,
    water,
    windows,
    resize(width: number, height: number, dpr: number) {
      const aspect = width / height
      mirror.setSize((width * dpr) / 1.5, (height * dpr) / 1.5)
      water.size.value.set(width * dpr, height * dpr)
      // Tall screens need more distance to fit the whole window.
      EYE.z = aspect < 1 ? 0.35 : -0.75
      camera.position.copy(EYE)
      // Fit the front window to the width, with its neighbours peeking in when there is room.
      const across = Math.tan(((aspect < 1 ? 55 : 97) * Math.PI) / 360)
      camera.fov = (Math.atan(Math.min(across / aspect, 1.15)) * 360) / Math.PI
      camera.aspect = aspect
      camera.setViewOffset(width, height, 0, height * SHIFT, width, height)
    },
    dispose() {
      for (const map of maps) map.dispose()
      mirror.dispose()
      plane.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      for (const { front, reflection } of windows) {
        front.material.dispose()
        reflection.material.dispose()
      }
    },
  }
}

function Wall({
  images,
  view,
  onFront,
  onPick,
  onArrive,
  onLoad,
}: SceneProps & { onLoad: () => void }) {
  const { gl, size, viewport } = useThree()
  const wall = useMemo(() => createWall(images, onLoad), [images, onLoad])
  useEffect(() => () => wall.dispose(), [wall])
  useEffect(
    () => wall.resize(size.width, size.height, viewport.dpr),
    [wall, size.width, size.height, viewport.dpr]
  )

  const place = useRef(view.current.target - SWING)
  /** Places per second. */
  const speed = useRef(0)
  /** Where the mouse is across and down the screen, from -1 to 1. */
  const mouse = useRef({ x: 0, y: 0 })
  /** Whether the opened window has been reported. */
  const arrived = useRef(false)
  /** Seconds the wall has been at rest. */
  const rested = useRef(0)
  const front = useRef(-1)
  /** The place under the mouse, or null. */
  const hover = useRef<number | null>(null)

  useEffect(() => {
    const canvas = gl.domElement
    const ray = new THREE.Raycaster()
    let drag: { x: number; from: number; moved: boolean } | null = null
    let settle = 0

    function windowAt(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      ray.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          1 - ((e.clientY - box.top) / box.height) * 2
        ),
        wall.camera
      )
      const { origin: o, direction: d } = ray.ray
      // The flat window at the front, when the wall is still.
      const front = Math.round(place.current)
      if (d.z < 0 && Math.abs(place.current - front) < 0.05) {
        const s = (-WALL.radius - o.z) / d.z
        const up = (o.y + d.y * s - WALL.lift) / WALL.height
        const across = Math.abs(o.x + d.x * s) / (WALL.radius * WALL.arc)
        if (up > 0 && up < WALL.grow && across < WALL.grow / 2) return front
      }
      // Where the ray leaves the round wall.
      const a = d.x * d.x + d.z * d.z
      const b = o.x * d.x + o.z * d.z
      const c = o.x * o.x + o.z * o.z - WALL.radius ** 2
      const t = (-b + Math.sqrt(b * b - a * c)) / a
      const y = o.y + d.y * t
      if (y < WALL.lift || y > WALL.lift + WALL.height) return null
      const at = Math.atan2(o.x + d.x * t, -(o.z + d.z * t)) / STEP + place.current
      return Math.abs(at - Math.round(at)) < WALL.arc / STEP / 2 ? Math.round(at) : null
    }
    const rest = () => (view.current.target = Math.round(view.current.target))

    function onDown(e: PointerEvent) {
      if (view.current.opening || e.button !== 0) return
      canvas.setPointerCapture(e.pointerId)
      drag = { x: e.clientX, from: view.current.target, moved: false }
    }
    function onMove(e: PointerEvent) {
      if (drag) {
        const across = (e.clientX - drag.x) / canvas.clientWidth
        if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true
        if (drag.moved) view.current.target = drag.from - across * 1.6
      }
      hover.current = view.current.opening || e.pointerType === 'touch' ? null : windowAt(e)
      canvas.toggleAttribute('data-clickable', hover.current !== null)
      if (e.pointerType !== 'touch')
        mouse.current = {
          x: (e.clientX / window.innerWidth) * 2 - 1,
          y: (e.clientY / window.innerHeight) * 2 - 1,
        }
    }
    function onUp(e: PointerEvent) {
      if (!drag) return
      const { moved } = drag
      drag = null
      if (moved) return rest()
      const picked = windowAt(e)
      if (picked !== null) onPick(picked)
    }
    function onCancel() {
      drag = null
      rest()
    }
    const onLeave = () => (hover.current = null)
    function onWheel(e: WheelEvent) {
      if (view.current.opening || e.ctrlKey) return
      view.current.target += (e.deltaX + e.deltaY) * 0.001
      window.clearTimeout(settle)
      settle = window.setTimeout(rest, 170)
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onCancel)
    canvas.addEventListener('pointerleave', onLeave)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.clearTimeout(settle)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('wheel', onWheel)
    }
  }, [gl, wall, view, onPick])

  useEffect(() => {
    view.current.box = () => {
      const { left, top, width, height } = gl.domElement.getBoundingClientRect()
      const pop = 1 + 0.06 * wall.windows[2].uniforms.pop.value
      const w = (WALL.radius * WALL.arc * WALL.grow * pop) / 2
      const h = (WALL.height * WALL.grow) / 2
      const corner = (x: number, y: number) => {
        const at = new THREE.Vector3(x, WALL.lift + h + y * pop, -WALL.radius).project(wall.camera)
        return { x: left + ((at.x + 1) / 2) * width, y: top + ((1 - at.y) / 2) * height }
      }
      const a = corner(-w, h)
      const b = corner(w, -h)
      return { ...a, width: b.x - a.x, height: b.y - a.y }
    }
  }, [gl, wall, view])

  // A priority above 0 hands the drawing over to this callback.
  useFrame((_, delta) => {
    // Long frames count in full, so a slow machine still turns on time.
    const dt = Math.min(delta, 0.25)
    const { target, opening } = view.current
    // A spring that never overshoots: it eases in as well as out.
    const gap = place.current - target
    const pull = speed.current + GLIDE * gap
    const left = Math.exp(-GLIDE * dt)
    place.current = target + (gap + pull * dt) * left
    speed.current = (speed.current - GLIDE * pull * dt) * left
    const centre = Math.round(place.current)

    if (!opening) arrived.current = false
    else if (!arrived.current && Math.abs(target - place.current) < 0.01) {
      arrived.current = true
      onArrive()
    }

    // The view leans towards the mouse, slowly enough to feel heavy.
    const { rotation } = wall.camera
    const lean = 1 - Math.exp(-2.5 * dt)
    rotation.y += (-LOOK * mouse.current.x - rotation.y) * lean
    rotation.x += (-LOOK * 0.4 * mouse.current.y - rotation.x) * lean

    const resting = !opening && Math.abs(target - place.current) < 0.01
    rested.current = resting ? rested.current + dt : 0
    // The first pop comes a second after the wall stops.
    const invite = resting && (rested.current + POP_EVERY - 1) % POP_EVERY < POP_FOR

    const showing = projectAt(centre, images.length)
    if (showing !== front.current) onFront((front.current = showing))

    for (const window of wall.windows) {
      const { slot, uniforms } = window
      const at = centre + slot
      uniforms.map.value = wall.maps[projectAt(at, images.length)]
      uniforms.angle.value = (at - place.current) * STEP
      const out = hover.current === at || (slot === 0 && invite)
      // A springy pop, in steps small enough to stay steady on a slow machine.
      const steps = Math.ceil(dt * 120)
      for (let i = 0; i < steps; i++) {
        const pull = (Number(out) - uniforms.pop.value) * 320 - window.popSpeed * 17
        window.popSpeed += (pull * dt) / steps
        uniforms.pop.value += (window.popSpeed * dt) / steps
      }
    }
    wall.water.time.value += dt

    gl.setRenderTarget(wall.mirror)
    gl.clear()
    gl.render(wall.below, wall.camera)
    gl.setRenderTarget(null)
    gl.render(wall.above, wall.camera)
  }, 1)

  return null
}

interface WallSceneProps extends SceneProps {
  /** Stops the drawing while a project covers the wall. */
  paused: boolean
  /** Shows the wall, once `onLoad` has reported its pictures ready. */
  ready: boolean
  onLoad: () => void
}

export default function WallScene({ ready, paused, ...props }: WallSceneProps) {
  // Water shades every pixel, so slower machines draw fewer of them. Without a
  // graphics card that means a soft picture, which beats one that barely moves.
  const [maxDpr, setMaxDpr] = useState(1.75)
  return (
    <Canvas
      aria-hidden="true"
      flat
      linear
      frameloop={paused ? 'never' : 'always'}
      dpr={[Math.min(1, maxDpr), maxDpr]}
      className={`touch-pan-y transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
    >
      <PerformanceMonitor
        iterations={4}
        onDecline={({ fps }) => setMaxDpr((dpr) => Math.min(dpr, fps < 20 ? 0.5 : 1))}
      >
        <Wall {...props} />
      </PerformanceMonitor>
    </Canvas>
  )
}
