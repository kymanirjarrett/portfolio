import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import NameBlocks from './NameBlocks'
import { createPalm, NOISE } from './palm'

/*
 * The homepage's beach: the palm, the sand, and the name lying in it, all lit by
 * one sun so the tree's shadow falls across the rest. Loaded lazily, so the text
 * renders first and three.js stays out of the initial bundle.
 */

// Up and behind, to the right: leaves glow and shadows fall toward the viewer.
const SUN = new THREE.Vector3(5.2, 9.5, -4.2).normalize()
const FOV = 27
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const TILT = THREE.MathUtils.degToRad(11)
/** How far the trunk leans toward the cursor. */
const LEAN = 0.5
/** How far over the palm starts before it swings upright on arrival. */
const ARRIVE = 1.5

interface HomeSceneProps {
  /** On screen and the tab visible. When false the render loop stops. */
  active: boolean
  reduced: boolean
  /** Holds the entrance back, for as long as the loading screen covers it. */
  waiting: boolean
  /** Show the contribution graph instead of the name. */
  graph: boolean
  /** Phones get a lighter tree and a smaller shadow. */
  phone: boolean
  /** Called once the scene has drawn, so it can be shown without a blank frame. */
  onReady: () => void
}

export default function HomeScene({
  active,
  reduced,
  waiting,
  graph,
  phone,
  onReady,
}: HomeSceneProps) {
  const [maxDpr, setMaxDpr] = useState(phone ? 1.5 : 1.75)
  // Reduced motion: nothing moves on its own, so render only when state changes.
  const frameloop = !active ? 'never' : reduced ? 'demand' : 'always'
  return (
    <Canvas
      shadows="soft"
      dpr={[Math.min(1, maxDpr), maxDpr]}
      frameloop={frameloop}
      camera={{ fov: FOV, near: 1, far: 80 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      {/* Slower machines draw fewer pixels, so the sway stays smooth. */}
      <PerformanceMonitor
        iterations={4}
        onDecline={({ fps }) => setMaxDpr((dpr) => Math.min(dpr, fps < 20 ? 0.6 : 1))}
      >
        <Frame />
        <Sun size={phone ? 1024 : 2048} />
        <Palm reduced={reduced} waiting={waiting} light={phone} />
        <Sand />
        <NameBlocks graph={graph} reduced={reduced} waiting={waiting} />
        <FirstFrame onDrawn={onReady} />
      </PerformanceMonitor>
    </Canvas>
  )
}

/**
 * Places the camera. From about 9:8 up, distance is fixed, so everything keeps
 * its height on screen and Home.tsx can line text up with percentages. The empty
 * ends of the name's grid may run off the sides. Narrower than that fits the letters.
 */
function Frame() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const { width, height } = useThree((s) => s.size)

  useLayoutEffect(() => {
    const dist = Math.max(22, 5.15 / ((HALF * width) / height) + 3)
    const y = 3.66
    camera.position.set(0, y + Math.sin(TILT) * dist, Math.cos(TILT) * dist)
    camera.lookAt(0, y, 0)
    camera.updateMatrixWorld()
  }, [camera, width, height])

  return null
}

/** The first frame builds every shader and can stall, so the second one counts. */
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0)
  useFrame(({ invalidate }) => {
    if (frames.current > 1) return
    if (++frames.current === 2) onDrawn()
    else invalidate()
  })
  return null
}

function Sun({ size }: { size: number }) {
  return (
    <>
      <directionalLight
        position={SUN.clone().multiplyScalar(20)}
        color="#fff0d6"
        intensity={3.7}
        castShadow
        shadow-mapSize={[size, size]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-radius={5}
      >
        <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 5, 36]} />
      </directionalLight>
      <directionalLight position={[-5, 5, 9]} color="#dff1ff" intensity={0.9} />
      <hemisphereLight args={['#dff3ff', '#d9c49a', 1.7]} />
    </>
  )
}

function Palm({ reduced, waiting, light }: Record<'reduced' | 'waiting' | 'light', boolean>) {
  const palm = useMemo(() => createPalm(SUN, light), [light])
  useEffect(() => () => palm.dispose(), [palm])
  const pointer = useRef(0)
  const lean = useRef(0)
  const age = useRef(0)

  useEffect(() => {
    if (reduced) return
    const onMove = (e: PointerEvent) => {
      pointer.current = THREE.MathUtils.clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduced])

  useFrame(({ camera }, delta) => {
    palm.aim(camera)
    const { time, bend, calm } = palm.uniforms
    calm.value = reduced ? 0.4 : 1
    if (reduced) return
    // Counted in short steps, so a stall or a hidden tab never makes the tree jump.
    const dt = waiting ? 0 : Math.min(delta, 1 / 30)
    const t = (age.current += dt)
    time.value = t
    lean.current = THREE.MathUtils.damp(lean.current, pointer.current * LEAN, 1.7, dt)
    // Slow gusts bend the trunk.
    bend.value =
      0.27 * Math.sin(t * 0.62) +
      0.1 * Math.sin(t * 1.27) +
      lean.current +
      ARRIVE * Math.exp(-2.6 * t) * Math.cos(2.4 * t)
  })

  return <primitive object={palm.group} position-x={-0.25} />
}

/** Rippled sand that melts into the page around it. */
function patchSand(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 spot;')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nspot = (modelMatrix * vec4(position, 1.)).xz;'
    )
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec2 spot;\n${NOISE}`)
    .replace(
      '#include <color_fragment>',
      `float dune = cloud_(spot * vec2(.55, 1.5));
       float ripple = cloud_(spot * vec2(1.4, 6.) + dune * 2.);
       diffuseColor.rgb = mix(vec3(.60, .46, .28), vec3(.82, .70, .50),
                              smoothstep(.2, .8, dune * .5 + ripple * .6));
       diffuseColor.rgb += (hash_(floor(spot * 90.)) - .5) * .16;
       float away = length((spot - vec2(-.4, 1.4)) * vec2(.095, .16));
       diffuseColor.a = smoothstep(1.05, .25, away + (dune - .5) * .22);`
    )
}

function Sand() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[40, 24]} />
      <meshStandardMaterial roughness={1} transparent onBeforeCompile={patchSand} />
    </mesh>
  )
}
