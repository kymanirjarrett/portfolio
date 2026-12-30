import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { buildCells, CELL_COUNT, GRID_COLS, GRID_ROWS, LEVEL_COLORS } from '@/lib/nameGrid'

// Block heights in cell units. Name cells sit slightly raised at rest; in the
// graph, height rises with level like GitHub Skyline.
const EMPTY_H = 0.16
const NAME_H = 0.75
const LEVEL_H = [EMPTY_H, 0.7, 1.2, 1.8, 2.5]
const BLOCK = 0.86 // block footprint; the rest of each cell is the gap

// Per-column spring. Stiffness and damping give a slight overshoot that settles
// in about half a second; the left-to-right stagger adds about 0.3 s on top.
const STIFFNESS = 170
const DAMPING = 20
const STAGGER_S = 0.3

// On arrival the columns rise out of the sand, left to right.
const RISE_S = 0.7
const RISE_STAGGER_S = 0.6

// The grid leans back in the sand, in front of the palm.
const CELL = 0.292 // size of a cell in the scene
const LEAN = THREE.MathUtils.degToRad(38)

interface NameBlocksProps {
  graph: boolean
  reduced: boolean
  /** Holds the entrance back. */
  waiting: boolean
}

export default function NameBlocks({ graph, reduced, waiting }: NameBlocksProps) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const cells = useMemo(() => buildCells(), [])
  const geometry = useMemo(() => new RoundedBoxGeometry(BLOCK, 1, BLOCK, 3, 0.1), [])
  const invalidate = useThree((s) => s.invalidate)

  // Animation state per column: position (0 = name, 1 = graph), velocity, and
  // the clock time at which that column starts moving toward the new target.
  const sim = useRef({
    x: new Float32Array(GRID_COLS),
    v: new Float32Array(GRID_COLS),
    start: new Float32Array(GRID_COLS),
    target: 0,
    settled: false,
    age: reduced ? Infinity : 0,
  })

  const colors = useMemo(() => {
    const rest = cells.map((c) => new THREE.Color(LEVEL_COLORS[c.name ? 4 : 0]))
    const graphColors = cells.map((c) => new THREE.Color(LEVEL_COLORS[c.level]))
    return { rest, graph: graphColors }
  }, [cells])

  const clock = useThree((s) => s.clock)
  useEffect(() => {
    const s = sim.current
    s.target = graph ? 1 : 0
    s.settled = false
    const now = clock.getElapsedTime()
    for (let col = 0; col < GRID_COLS; col++) {
      s.start[col] = reduced ? now : now + (col / (GRID_COLS - 1)) * STAGGER_S
      if (reduced) {
        s.x[col] = s.target
        s.v[col] = 0
      }
    }
    invalidate()
  }, [graph, reduced, clock, invalidate])

  const matrix = useMemo(() => new THREE.Matrix4(), [])
  const color = useMemo(() => new THREE.Color(), [])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const scale = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const quat = useMemo(() => new THREE.Quaternion(), [])

  function writeInstances() {
    const m = mesh.current
    if (!m) return
    const { x, age } = sim.current
    for (let i = 0; i < CELL_COUNT; i++) {
      const cell = cells[i]
      const p = x[cell.col]
      const restH = cell.name ? NAME_H : EMPTY_H
      const wait = (cell.col / (GRID_COLS - 1)) * RISE_STAGGER_S
      const risen = 1 - (1 - THREE.MathUtils.clamp((age - wait) / RISE_S, 0, 1)) ** 3
      const h = Math.max(0.04, restH + (LEVEL_H[cell.level] - restH) * p) * Math.max(risen, 0.01)
      pos.set(cell.col - (GRID_COLS - 1) / 2, h / 2, cell.row - (GRID_ROWS - 1) / 2)
      scale.set(1, h, 1)
      matrix.compose(pos, quat, scale)
      m.setMatrixAt(i, matrix)
      color.copy(colors.rest[i]).lerp(colors.graph[i], THREE.MathUtils.clamp(p, 0, 1))
      m.setColorAt(i, color)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }

  useLayoutEffect(writeInstances)

  useFrame((state, delta) => {
    const s = sim.current
    if (s.settled || (waiting && s.age === 0)) return
    const dt = Math.min(delta, 1 / 30)
    const now = state.clock.getElapsedTime()
    s.age += dt
    let moving = s.age < RISE_S + RISE_STAGGER_S
    for (let col = 0; col < GRID_COLS; col++) {
      if (now < s.start[col]) {
        moving = true
        continue
      }
      const force = STIFFNESS * (s.target - s.x[col]) - DAMPING * s.v[col]
      s.v[col] += force * dt
      s.x[col] += s.v[col] * dt
      if (Math.abs(s.target - s.x[col]) > 0.001 || Math.abs(s.v[col]) > 0.001) moving = true
      else {
        s.x[col] = s.target
        s.v[col] = 0
      }
    }
    writeInstances()
    if (moving) state.invalidate()
    else s.settled = true
  })

  return (
    <group position={[0, 0.72, 3.1]} rotation-x={LEAN} scale={CELL}>
      <instancedMesh
        ref={mesh}
        args={[geometry, undefined, CELL_COUNT]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.62} />
      </instancedMesh>
    </group>
  )
}
