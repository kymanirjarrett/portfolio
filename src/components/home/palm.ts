import * as THREE from 'three'
import { mulberry32 } from '@/lib/nameGrid'

/*
 * A coconut palm: a bent, ringed trunk and a crown of feather fronds, each made
 * of about a hundred folded leaflets. The whole tree moves in the vertex shader,
 * so its shadow, drawn with the same code, always moves with it.
 */

const HEIGHT = 5.75
const TRUNK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(2.0, -0.5, 0),
  new THREE.Vector3(1.75, 0.7, 0),
  new THREE.Vector3(1.2, 2.5, 0),
  new THREE.Vector3(0.62, 4.2, 0),
  new THREE.Vector3(0.12, HEIGHT, 0),
])
const CROWN = TRUNK.getPoint(1)
const UP = new THREE.Vector3(0, 1, 0)

/** Shared by the tree and its shadow. wind = (phase, along the frond, along the leaflet, is frond). */
const WIND = `
uniform float time, bend, calm;
attribute vec4 wind;
vec3 blow(vec3 p) {
  float a = wind.y * wind.y, ph = wind.x;
  float gust = .65 + .35 * sin(time * .43) + .25 * sin(time * .97 + 1.3);
  p.y += (sin(time * 1.35 + ph) * .2 + sin(time * 2.3 + ph * 2.) * .07) * a * gust * wind.w * calm;
  p.x += (sin(time * .95 + ph * .6) * .22 + .12 * gust) * a * wind.w * calm;
  p.z += cos(time * 1.1 + ph * 1.4) * .16 * a * wind.w * calm;
  p.y += sin(time * 4.6 + ph * 7. + wind.y * 15.) * .035 * wind.z * gust * wind.w * calm;
  float h = max(p.y, 0.) / ${HEIGHT.toFixed(1)};
  p.x += bend * h * h;
  p.y -= bend * bend * .09 * h * h;
  return p;
}`

function trunkGeometry() {
  const LONG = 260,
    ROUND = 28
  const g = new THREE.BufferGeometry()
  const pos: number[] = []
  const uv: number[] = []
  const wind: number[] = []
  const index: number[] = []
  const p = new THREE.Vector3(),
    t = new THREE.Vector3(),
    side = new THREE.Vector3(),
    front = new THREE.Vector3()
  for (let i = 0; i <= LONG; i++) {
    const s = i / LONG
    TRUNK.getPointAt(s, p)
    TRUNK.getTangentAt(s, t)
    side.crossVectors(t, new THREE.Vector3(0, 0, 1)).normalize()
    front.crossVectors(side, t).normalize()
    // Old leaf scars: each ring flares, then steps back in.
    const ring = (s * 40 + 0.18 * Math.sin(s * 31)) % 1
    const radius = (0.3 + 0.255 * Math.exp(-s * 9) - 0.0825 * s) * (1 + 0.075 * ring ** 3)
    for (let j = 0; j <= ROUND; j++) {
      const a = (j / ROUND) * Math.PI * 2
      const r = radius * (1 + 0.025 * Math.sin(a * 3 + s * 9) + 0.015 * Math.sin(a * 7 - s * 23))
      pos.push(
        p.x + (side.x * Math.cos(a) + front.x * Math.sin(a)) * r,
        p.y + (side.y * Math.cos(a) + front.y * Math.sin(a)) * r,
        p.z + (side.z * Math.cos(a) + front.z * Math.sin(a)) * r
      )
      uv.push(j / ROUND, s)
      wind.push(0, 0, 0, 0)
      if (i < LONG && j < ROUND) {
        const k = i * (ROUND + 1) + j
        index.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1)
      }
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('wind', new THREE.Float32BufferAttribute(wind, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const YOUNG = new THREE.Color('#6f9440'),
  RIPE = new THREE.Color('#2f6b35'),
  DEEP = new THREE.Color('#17492c')
const DRY = new THREE.Color('#b08a4a'),
  STEM = new THREE.Color('#a9b45a')

function crownGeometry(fronds: number, pairs: number) {
  const rand = mulberry32(11)
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const wind: number[] = []
  const index: number[] = []
  const vert = (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, w: number[]) => {
    pos.push(p.x, p.y, p.z)
    nor.push(n.x, n.y, n.z)
    col.push(c.r, c.g, c.b)
    wind.push(...w)
    return pos.length / 3 - 1
  }
  for (let f = 0; f < fronds; f++) {
    const age = f / (fronds - 1) // 0 is the newest, upright; 1 hangs lowest
    const yaw = f * 2.39996 + (rand() - 0.5) * 0.35
    const lift = THREE.MathUtils.lerp(1.35, 0.02, age ** 0.8) + (rand() - 0.5) * 0.16
    const sag = THREE.MathUtils.lerp(0.95, 1.3, age) + rand() * 0.35
    const long =
      THREE.MathUtils.lerp(3.0, 4.15, Math.sin(Math.min(1, age * 1.5) * Math.PI * 0.5)) *
      (0.92 + rand() * 0.16)
    const swerve = (rand() - 0.5) * 0.5
    const phase = rand() * 6.28
    const dry = f === fronds - 2 ? 0.8 : 0
    // The stem, walked out from the crown while gravity turns it down.
    const N = 40
    const line: THREE.Vector3[] = []
    const tan: THREE.Vector3[] = []
    const p = CROWN.clone().add(
      new THREE.Vector3(Math.cos(yaw) * 0.08, -0.1 + 0.12 * (1 - age), -Math.sin(yaw) * 0.08)
    )
    for (let i = 0; i <= N; i++) {
      const s = i / N,
        e = lift - sag * s ** 1.35,
        y = yaw + swerve * s * s
      const d = new THREE.Vector3(
        Math.cos(e) * Math.cos(y),
        Math.sin(e),
        -Math.cos(e) * Math.sin(y)
      )
      line.push(p.clone())
      tan.push(d)
      p.addScaledVector(d, long / N)
    }
    const at = (s: number) => {
      const x = s * N,
        i = Math.min(N - 1, Math.floor(x))
      return [
        line[i].clone().lerp(line[i + 1], x - i),
        tan[i]
          .clone()
          .lerp(tan[i + 1], x - i)
          .normalize(),
      ] as const
    }
    // Stem: a thin tapering tube, broad where it grips the trunk.
    const stem = STEM.clone().lerp(DRY, dry)
    let last = -1
    for (let i = 0; i <= 24; i++) {
      const s = i / 24,
        [c, t] = at(s)
      const sideways = new THREE.Vector3().crossVectors(t, UP).normalize(),
        above = new THREE.Vector3().crossVectors(sideways, t)
      const r = 0.008 + 0.034 * (1 - s) + 0.05 * Math.exp(-s * 16)
      const first = pos.length / 3
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2
        const n = sideways.clone().multiplyScalar(Math.cos(a)).addScaledVector(above, Math.sin(a))
        vert(c.clone().addScaledVector(n, r), n, stem, [phase, s, 0, 1])
      }
      if (last >= 0)
        for (let j = 0; j < 6; j++) {
          const k = (j + 1) % 6
          index.push(last + j, first + j, last + k, last + k, first + j, first + k)
        }
      last = first
    }
    // Leaflets.
    const twist = (rand() - 0.5) * 0.5
    for (let i = 0; i < pairs; i++)
      for (const s of [1, -1]) {
        const u = 0.13 + ((i + (s > 0 ? 0 : 0.5)) / pairs) * 0.87
        const [c, t] = at(Math.min(u, 0.999))
        const sideways = new THREE.Vector3().crossVectors(t, UP).normalize(),
          above = new THREE.Vector3().crossVectors(sideways, t)
        const size =
          (0.34 + 0.72 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08)) ** 0.8) *
          (0.86 + rand() * 0.28)
        const raise = 0.38 - age * 0.35 + s * twist * 0.5 + (rand() - 0.5) * 0.28
        const d = sideways
          .clone()
          .multiplyScalar(s * Math.cos(raise))
          .addScaledVector(above, Math.sin(raise))
          .addScaledVector(t, 0.42 + u * u * 1.25 + (rand() - 0.5) * 0.16)
          .normalize()
        const droop = 0.55 + age * 0.5 + rand() * 0.55
        const wide = 0.036 + rand() * 0.012
        const base = YOUNG.clone()
          .lerp(RIPE, Math.min(1, age * 2.2 + rand() * 0.25))
          .lerp(DEEP, Math.max(0, age - 0.35) * 0.8 + rand() * 0.2)
        if (rand() < 0.05 + age * 0.05) base.lerp(DRY, 0.45)
        base.lerp(DRY, dry * (0.7 + rand() * 0.4))
        const q = c.clone(),
          dir = d.clone(),
          K = 5
        let prev = -1
        for (let k = 0; k <= K; k++) {
          const v = k / K
          const across = new THREE.Vector3().crossVectors(dir, above).normalize()
          const face = new THREE.Vector3().crossVectors(across, dir).normalize()
          const w = wide * (k === 0 ? 0.45 : Math.sqrt(Math.max(0, 1 - v ** 2.6))) + 0.0015
          const tone = base
            .clone()
            .lerp(YOUNG, v * 0.22)
            .lerp(DRY, v > 0.9 ? 0.5 : 0)
          const W = [phase, u, v, 1]
          // Folded along the midrib, like a shallow V.
          const l = vert(
            q
              .clone()
              .addScaledVector(across, w)
              .addScaledVector(face, w * 0.5),
            face.clone().addScaledVector(across, -0.5).normalize(),
            tone,
            W
          )
          vert(q, face, tone.clone().lerp(STEM, 0.35), W)
          vert(
            q
              .clone()
              .addScaledVector(across, -w)
              .addScaledVector(face, w * 0.5),
            face.clone().addScaledVector(across, 0.5).normalize(),
            tone,
            W
          )
          if (prev >= 0)
            for (const o of [0, 1])
              index.push(prev + o, prev + o + 1, l + o, prev + o + 1, l + o + 1, l + o)
          prev = l
          q.addScaledVector(dir, size / K)
          dir.addScaledVector(UP, (-droop / K) * (0.4 + v * 1.4)).normalize()
        }
      }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('wind', new THREE.Float32BufferAttribute(wind, 4))
  g.setIndex(index)
  return g
}

export const NOISE = `
float hash_(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash_(i), hash_(i + vec2(1, 0)), f.x), mix(hash_(i + vec2(0, 1)), hash_(i + 1.), f.x), f.y); }
float cloud_(vec2 p) { return .55 * noise_(p) + .3 * noise_(p * 2.1 + 7.) + .15 * noise_(p * 4.3 + 3.); }`

/** `light` is the version for phones, with fewer leaves. */
export function createPalm(sun: THREE.Vector3, light: boolean) {
  const uniforms = {
    time: { value: 0 },
    bend: { value: 0 },
    calm: { value: 1 },
    sunView: { value: new THREE.Vector3() },
  }
  const group = new THREE.Group()

  type Shader = THREE.WebGLProgramParametersWithUniforms
  function add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    fragment?: (shader: Shader) => void
  ) {
    const patch = (shader: Shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\n' + WIND + '\nvarying vec2 bark;\nvarying vec3 leafWind;'
        )
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed = blow(position); leafWind = wind.yzw;\n#ifdef BARK\nbark = uv;\n#endif'
        )
      if (fragment) fragment(shader)
    }
    material.onBeforeCompile = patch
    material.customProgramCacheKey = () => material.name
    const depth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      side: THREE.DoubleSide,
    })
    depth.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\n' + WIND)
        .replace('#include <begin_vertex>', 'vec3 transformed = blow(position);')
    }
    const mesh = new THREE.Mesh(geometry, material)
    mesh.customDepthMaterial = depth
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
  }

  add(
    trunkGeometry(),
    new THREE.MeshStandardMaterial({
      name: 'bark',
      color: '#ffffff',
      roughness: 0.95,
      defines: { STANDARD: '', BARK: '' },
    }),
    (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 bark;\n' + NOISE)
        .replace(
          '#include <color_fragment>',
          `
          float s = bark.y, rings = s * 40. + .18 * sin(s * 31.);
          float wob = .22 * (noise_(vec2(bark.x * 9., s * 40.)) - .5);
          float ring = fract(rings + wob);
          float fibre = cloud_(vec2(bark.x * 95., s * 34.));
          float blotch = cloud_(vec2(bark.x * 6. + 2., s * 16.));
          vec3 c = mix(vec3(.30, .225, .16), vec3(.62, .52, .40), smoothstep(.2, .75, fibre * .6 + blotch * .5));
          c = mix(c, vec3(.70, .64, .55), smoothstep(.55, .8, blotch) * .45);       // sun-bleached lichen
          c *= mix(.42, 1., smoothstep(0., .16, ring) * smoothstep(1.02, .93, ring)); // dark scar between rings
          float crack = smoothstep(.70, .82, noise_(vec2(bark.x * 38., rings * .8)));
          c *= 1. - .45 * crack;
          c = mix(c, vec3(.34, .36, .18), smoothstep(.93, 1., s) * .7);
          c *= mix(1., .55, smoothstep(.90, 1., s));                                 // shade under the crown
          diffuseColor.rgb = c;`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          { float h = -fibre * .012 + crack * .016 - smoothstep(0., .16, ring) * .02;
            vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
            vec3 r1 = cross(dy, normal), r2 = cross(normal, dx);
            float det = dot(dx, r1);
            normal = normalize(abs(det) * normal + sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * 1.4); }`
        )
    }
  )

  add(
    crownGeometry(light ? 18 : 23, light ? 46 : 66),
    new THREE.MeshStandardMaterial({
      name: 'leaf',
      vertexColors: true,
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
    (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 sunView; varying vec3 leafWind;'
        )
        // Leaves let sunlight through: the far side glows yellow-green.
        .replace(
          '#include <opaque_fragment>',
          `
          float through = max(0., -dot(normal, sunView));
          float lit = 1.;
          #if NUM_DIR_LIGHT_SHADOWS > 0
            lit = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity,
                            directionalLightShadows[0].shadowBias * 3., directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
          #endif
          outgoingLight += diffuseColor.rgb * vec3(1.35, 1.5, .62) * through * (.12 + .88 * lit) * 1.05;
          // Deep in the crown there is less sky to light it.
          outgoingLight *= mix(.42, 1., smoothstep(0., .42, leafWind.x));
          #include <opaque_fragment>`
        )
    }
  )

  // Coconuts, and the brown fibre they hang from.
  const rand = mulberry32(5)
  const nuts: [THREE.BufferGeometry, THREE.Color][] = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.5,
      low = i % 2
    const g = new THREE.SphereGeometry(0.175 + rand() * 0.03, 22, 16)
    const at = g.attributes.position
    for (let k = 0; k < at.count; k++) {
      // Slightly three-sided and pointed, as a real husk is.
      const x = at.getX(k),
        y = at.getY(k),
        z = at.getZ(k),
        m = 1 + 0.05 * Math.cos(3 * Math.atan2(z, x))
      at.setXYZ(k, x * m, y * 1.2, z * m)
    }
    g.computeVertexNormals()
    g.rotateZ((rand() - 0.5) * 0.7)
    g.translate(
      CROWN.x + Math.cos(a) * (0.36 + low * 0.05),
      CROWN.y - 0.4 - low * 0.24,
      CROWN.z + Math.sin(a) * 0.36
    )
    nuts.push([g, new THREE.Color(['#8a9a3a', '#a58a3c', '#7d6a35'][i % 3])])
  }
  const boss = new THREE.SphereGeometry(0.24, 20, 14)
  boss.scale(1, 1.35, 1)
  boss.translate(CROWN.x, CROWN.y - 0.06, CROWN.z)
  nuts.push([boss, new THREE.Color('#5d4a2a')])
  const pos: number[] = []
  const nor: number[] = []
  const col: number[] = []
  const wind: number[] = []
  for (const [g, c] of nuts) {
    const flat = g.toNonIndexed()
    pos.push(...flat.attributes.position.array)
    nor.push(...flat.attributes.normal.array)
    for (let i = 0; i < flat.attributes.position.count; i++) {
      col.push(c.r, c.g, c.b)
      wind.push(0, 0, 0, 0)
    }
  }
  const fruit = new THREE.BufferGeometry()
  fruit.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  fruit.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  fruit.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  fruit.setAttribute('wind', new THREE.Float32BufferAttribute(wind, 4))
  add(fruit, new THREE.MeshStandardMaterial({ name: 'fruit', vertexColors: true, roughness: 0.55 }))

  return {
    group,
    uniforms,
    /** Tells the leaves where the sun is as seen by the camera. */
    aim(camera: THREE.Camera) {
      uniforms.sunView.value.copy(sun).transformDirection(camera.matrixWorldInverse)
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        o.material.dispose()
        o.customDepthMaterial?.dispose()
      })
    },
  }
}
