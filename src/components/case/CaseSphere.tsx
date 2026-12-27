import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { techLogos, type TechLogo } from '@/data/techLogos'
import { spherePlace } from '@/lib/casePath'
import { fibonacci3D } from '@/lib/utils'

/*
 * A project's technologies as solid logos on a turning sphere. It crosses the
 * page as the visitor scrolls, and the technologies behind the section being
 * read come to the front.
 */

const RADIUS = 2
const INK = '#1F2A24'
const INK_SIDE = '#86A8A0'
/** How fast logos move to a new place, and the sphere to its place on the page. */
const GLIDE = 5
const FOLLOW = 7

const { clamp, lerp, smoothstep } = THREE.MathUtils

/** The logo cut out of a thick sheet. */
function solidLogo({ path, size, color }: TechLogo) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${path}"/></svg>`
  const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p))
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: size * 0.13,
    bevelThickness: size * 0.012,
    bevelSize: size * 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  })
  geometry.center()
  // SVG counts down the page, three.js counts up.
  geometry.rotateX(Math.PI)
  geometry.scale(0.94 / size, 0.94 / size, 0.94 / size)
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.38, transparent: true })
  return new THREE.Mesh(geometry, material)
}

/** The name on a clear card, or on a few in a row when it stands in for a logo. */
function nameCards(name: string, standsIn: boolean) {
  const lines = standsIn ? name.split(' ') : [name]
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const pen = canvas.getContext('2d')!
  let px = !standsIn ? 60 : lines.length > 2 ? 78 : 104
  const setFont = () => (pen.font = `700 ${px}px "Space Grotesk Variable", sans-serif`)
  setFont()
  const widest = Math.max(...lines.map((line) => pen.measureText(line).width))
  px *= Math.min(1, 480 / widest)
  setFont()
  pen.textAlign = 'center'
  pen.fillStyle = '#ffffff'
  lines.forEach((line, i) =>
    pen.fillText(line, 256, 128 + px * 0.35 + (i - (lines.length - 1) / 2) * px)
  )
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const geometry = new THREE.PlaneGeometry(1.5, 0.75)
  return Array.from({ length: standsIn ? 7 : 1 }, (_, i) => {
    const front = i === 0
    const material = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      color: front ? INK : INK_SIDE,
    })
    // The cards behind the first give the letters their thickness.
    const card = new THREE.Mesh(geometry, material)
    card.position.set(0, standsIn ? 0 : -0.72, 0.1 - i * 0.02)
    card.renderOrder = 7 - i
    return card
  })
}

function createSphere(names: string[]) {
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight('#ffffff', 2.6)
  sun.position.set(-3, 5, 6)
  scene.add(new THREE.HemisphereLight('#ffffff', '#bfe8e6', 2.1), sun)
  const size = names.length > 10 ? 0.74 : names.length > 6 ? 0.9 : 1.15
  const points = fibonacci3D(names.length)
  const logos = names.map((name, i) => {
    const logo = techLogos[name]
    const parts = [...(logo ? [solidLogo(logo)] : []), ...nameCards(name, !logo)]
    const group = new THREE.Group()
    group.add(...parts)
    group.scale.setScalar(size)
    const home = new THREE.Vector3(...points[i])
    group.position.copy(home).multiplyScalar(RADIUS)
    return { name, home, group, parts, size, speed: new THREE.Vector3(), glow: 1 }
  })
  scene.add(...logos.map((l) => l.group))
  return {
    scene,
    logos,
    dispose() {
      for (const { parts } of logos)
        for (const { geometry, material } of parts) {
          material.map?.dispose()
          material.dispose()
          geometry.dispose()
        }
    },
  }
}

interface CaseSphereProps {
  names: string[]
  /** The technologies behind each section, in page order. */
  uses: string[][]
  /** Holds the page's header and sections. */
  page: RefObject<HTMLElement | null>
  /** The box that travels. */
  box: RefObject<HTMLElement | null>
}

function Sphere({ names, uses, page, box }: CaseSphereProps) {
  const { gl, camera } = useThree()
  const sphere = useMemo(() => createSphere(names), [names])
  useEffect(() => () => sphere.dispose(), [sphere])

  const spin = useRef(new THREE.Quaternion())
  const clock = useRef(0)
  const place = useRef<ReturnType<typeof spherePlace> | null>(null)
  const temp = useMemo(
    () => ({
      to: new THREE.Vector3(),
      turn: new THREE.Quaternion(),
      tilt: new THREE.Euler(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    []
  )

  // A priority above 0 hands the drawing over to this callback.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const el = box.current
    const header = page.current?.querySelector('header')
    if (!el || !header) return
    const sections = [...page.current!.querySelectorAll('section')].map((s) =>
      s.getBoundingClientRect()
    )
    const { innerWidth: width, innerHeight: height } = window
    const travels = getComputedStyle(el).position === 'fixed'
    let lit: string[] = []
    let roll = 0

    if (travels) {
      const middle = (r: DOMRect) => r.top + r.height / 2
      const to = spherePlace(height / 2, [
        {
          y: Math.min(height / 2 - window.scrollY, middle(header.getBoundingClientRect())),
          side: 1,
        },
        ...sections.map((r, i) => ({ y: middle(r), side: i % 2 ? 1 : -1 })),
      ])
      const now = (place.current ??= to)
      const k = 1 - Math.exp(-FOLLOW * dt)
      const next = {
        side: lerp(now.side, to.side, k),
        dip: lerp(now.dip, to.dip, k),
        scale: lerp(now.scale, to.scale, k),
      }
      // It rolls the way it travels.
      roll = (next.side - now.side) * 2.4
      place.current = next
      const x = width * (0.5 + next.side * 0.285) - el.offsetWidth / 2
      const y = height * (0.5 + next.dip * 0.1) - el.offsetHeight / 2
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${next.scale})`
      sections.forEach((r, i) => {
        if (r.top < height * 0.55 && r.bottom > height * 0.3) lit = uses[i]
      })
    } else {
      el.style.transform = ''
      const { top, bottom } = el.getBoundingClientRect()
      if (bottom < 0 || top > height) return
    }

    const { to, turn, tilt, up } = temp
    clock.current += dt
    spin.current.premultiply(turn.setFromAxisAngle(up, roll + dt * 0.3))
    const glide = Math.exp(-GLIDE * dt)
    for (const logo of sphere.logos) {
      const { group, home, speed, parts } = logo
      const at = group.position
      to.copy(home).applyQuaternion(spin.current).multiplyScalar(RADIUS)
      let size = logo.size * (0.84 + 0.09 * to.z)
      const i = lit.indexOf(logo.name)
      if (i >= 0) {
        // One sits in the middle, two side by side, three in a triangle.
        const n = lit.length
        const angle = (i / n) * Math.PI * 2 + (n === 2 ? 0.45 : Math.PI / 2)
        const reach = n === 1 ? 0 : n === 2 ? 0.95 : 1
        const bob = Math.sin(clock.current * 1.4 + i * 2) * 0.05
        to.set(Math.cos(angle) * reach, Math.sin(angle) * reach + bob, 1.7)
        size = n > 2 ? 1 : 1.3
      } else if (lit.length) {
        to.set(to.x * 1.12, to.y * 1.12, to.z * 0.5 - 1.6)
        size = logo.size * 0.66
      }

      // A spring that never overshoots, so logos ease in as well as out.
      for (const axis of ['x', 'y', 'z'] as const) {
        const gap = at[axis] - to[axis]
        const pull = speed[axis] + GLIDE * gap
        at[axis] = to[axis] + (gap + pull * dt) * glide
        speed[axis] = (speed[axis] - GLIDE * pull * dt) * glide
      }
      group.scale.setScalar(lerp(size, group.scale.x, glide))

      // Logos lean outwards at the back and sides, and look at the visitor in front.
      const lean = 1 - smoothstep(at.z, -0.4, 1.1)
      group.lookAt(camera.position)
      tilt.set((-at.y / RADIUS) * 0.6 * lean, (at.x / RADIUS) * 0.95 * lean, 0)
      group.quaternion.multiply(turn.setFromEuler(tilt))

      logo.glow = lerp(lit.length && i < 0 ? 0.22 : 1, logo.glow, glide)
      const near = 0.3 + 0.7 * clamp((at.z + RADIUS) / 2.4, 0, 1)
      for (const { material } of parts) material.opacity = logo.glow * near
      // Draw from back to front, so faded logos blend over the ones behind.
      group.renderOrder = at.z
    }
    gl.render(sphere.scene, camera)
  }, 1)

  return null
}

export default function CaseSphere(props: CaseSphereProps) {
  return (
    <Canvas
      aria-hidden="true"
      flat
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 9], fov: 32 }}
      // The box is scaled as it travels, which must not count as a resize.
      resize={{ offsetSize: true, scroll: false }}
      className="enter-fade"
    >
      <Sphere {...props} />
    </Canvas>
  )
}
