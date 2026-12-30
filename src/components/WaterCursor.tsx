import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { MAX_DROPS, WaterTrail } from '@/lib/waterTrail'

/** Room around the water for its shadow, in px. */
const MARGIN = 48

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }`

/*
 * Shaded as one body of water: a dark rim, a clear middle that text reads
 * through, light gathered on the lower side, and a hard white reflection on top.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 drops[${MAX_DROPS}]; // x, y, radius
uniform int count;
uniform vec2 size;
uniform float px;
out vec4 color;

/** Distance to the surface (negative inside), and how the surface leans there. */
vec3 surface(vec2 q) {
  // The lean blends across neighbouring parts, so no crease shows where they meet.
  float melt = 4. * px, sum = 0., near = 1e5;
  vec2 lean = vec2(0);
  for (int i = 0; i < count; i++) {
    vec3 a = drops[max(i - 1, 0)], b = drops[i];
    if (a.z + b.z <= 0.) continue;
    vec2 along = b.xy - a.xy;
    float t = clamp(dot(q - a.xy, along) / max(dot(along, along), 1e-4), 0., 1.);
    vec2 away = q - a.xy - along * t;
    float r = mix(a.z, b.z, t);
    float d = length(away) - r;
    near = min(near, d);
    float w = exp(clamp(-d / melt, -40., 40.));
    sum += w;
    lean += w * away / max(r, px);
  }
  return vec3(near, lean / max(sum, 1e-20));
}

void main() {
  vec2 q = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec3 at = surface(q);
  float shade = smoothstep(9. * px, -9. * px, surface(q - vec2(3, 9) * px).x) * .26;
  vec4 shadow = vec4(vec3(.03, .2, .26) * shade, shade);
  float inside = smoothstep(.7 * px, -.7 * px, at.x);
  if (inside <= 0.) { color = shadow; return; }

  vec2 n = at.yz; // 0 on the centre line, 1 long at the rim
  float side = min(length(n), 1.);

  float rim = smoothstep(.5, 1., side);
  float below = smoothstep(.1, .9, dot(n, normalize(vec2(.3, .95))));
  float above = dot(n, normalize(vec2(-.38, -.92)));
  float streak = smoothstep(.32, .46, above) * smoothstep(.76, .6, above);
  float sheen = smoothstep(.3, .5, below) * smoothstep(.95, .7, side) * .4;

  vec3 water = mix(vec3(.60, .90, .93), vec3(.10, .56, .67), smoothstep(.0, .85, side));
  water = mix(water, vec3(.02, .31, .41), rim * rim);
  water += below * (1. - rim) * vec3(.22, .30, .27) + sheen * .35;
  float solid = mix(.3, .94, smoothstep(.2, .95, side));
  // The point that clicks.
  float dot2 = smoothstep(2. * px, 1.2 * px, length(q - drops[0].xy));
  water = mix(water, vec3(.03, .26, .33), dot2);
  water = mix(water, vec3(1), streak * .95);
  float a = inside * max(max(solid, streak * .97), dot2);
  color = vec4(min(water, 1.) * a, a) + shadow * (1. - a);
}`

/** Compiles the water shader. Null when the browser has no WebGL 2. */
function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const [drops, count, size, px] = ['drops', 'count', 'size', 'px'].map((n) =>
    gl.getUniformLocation(program, n)
  )
  const data = new Float32Array(MAX_DROPS * 3)

  return (trail: WaterTrail, swell: number) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const width = Math.round(window.innerWidth * dpr)
    const height = Math.round(window.innerHeight * dpr)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    const points = trail.drops()
    points.forEach(({ x, y, r }, i) => {
      data.set([x * dpr, y * dpr, r * dpr * swell], i * 3)
    })
    gl.disable(gl.SCISSOR_TEST)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    // Only shade the pixels around the water.
    const xs = points.map((p) => p.x)
    const ys = points.map((p) => p.y)
    const left = Math.max(0, Math.min(...xs) - MARGIN) * dpr
    const top = Math.max(0, Math.min(...ys) - MARGIN) * dpr
    const right = Math.min(width, (Math.max(...xs) + MARGIN) * dpr)
    const bottom = Math.min(height, (Math.max(...ys) + MARGIN) * dpr)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(left, height - bottom, Math.max(0, right - left), Math.max(0, bottom - top))
    gl.uniform3fv(drops, data)
    gl.uniform1i(count, points.length)
    gl.uniform2f(size, width, height)
    gl.uniform1f(px, dpr)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/**
 * Replaces the mouse pointer with sea water. One drop sits exactly on the pointer,
 * with a dot marking the spot that clicks, and pours a stream behind it that
 * stretches, snaps and dries up. Mouse and trackpad only.
 */
export default function WaterCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const on = fine && !reduced

  useEffect(() => {
    if (!on) return
    const canvas = canvasRef.current!
    // Without it the normal pointer stays.
    const paint = createPainter(canvas)
    if (!paint) return
    const root = document.documentElement
    const trail = new WaterTrail()
    let swell = 1
    let size = 1
    let seen = false
    let frame = 0
    let last = 0

    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      size += (swell - size) * (1 - Math.exp(-16 * dt))
      trail.settle(dt)
      paint!(trail, size)
      // Poured away, its shadow goes too.
      if (seen) canvas.style.opacity = String(Math.min(1, size * 3))
      const still = trail.still && Math.abs(swell - size) < 0.005
      frame = still ? 0 : requestAnimationFrame(draw)
    }

    function show(visible: boolean) {
      seen = visible
      canvas.style.opacity = visible ? '1' : '0'
      root.classList.toggle('water-cursor', visible)
    }
    function onMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      if (!seen) trail.start(e.clientX, e.clientY, e.timeStamp)
      // Every point the mouse reported since the last event, so fast bends stay round.
      const steps = e.getCoalescedEvents?.() ?? []
      for (const { clientX, clientY, timeStamp } of steps.length ? steps : [e])
        trail.moveTo(clientX, clientY, timeStamp)
      const target = e.target as Element
      swell = target.closest?.('a, button, [role="button"], [data-clickable]') ? 1.2 : 1
      // The drop pours into the close button (see TideButton).
      if (target.closest?.('[data-drinks]')) swell = 0.001
      if (!seen) show(true)
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    const onOver = (e: PointerEvent) => seen && onMove(e)
    const onLeave = () => show(false)
    const onLost = () => {
      stop()
      show(false)
    }
    function stop() {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerover', onOver)
      root.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    // Also when something new shows up under a mouse that stands still.
    root.addEventListener('pointerover', onOver, { passive: true })
    root.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('webglcontextlost', onLost)
    return () => {
      stop()
      root.classList.remove('water-cursor')
    }
  }, [on])

  if (!on) return null
  return (
    // Above everything, menus included, since it stands in for the pointer.
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] size-full opacity-0"
    />
  )
}
