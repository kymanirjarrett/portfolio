// Draws the coconut of the loading screen and saves it as public/coconut.webp.
// The hole at its exact centre is see-through: the site opens through it.
//
// Usage: node scripts/export-coconut.mjs
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const SIZE = 680
const FRAGMENT = `
precision highp float;
const float R = .47;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
// Fibres run away from the pole. Bent by noise, in strands of a few sizes.
float fibre(vec2 polar) {
  vec2 q = polar + vec2(.05 * (cloud(polar * vec2(2.5, 3.)) - .5), 0);
  float thick = noise(vec2(q.x * 26., q.y * 3.2)), fine = noise(vec2(q.x * 74., q.y * 6.)), hair = noise(vec2(q.x * 120., q.y * 9.));
  return thick * .42 + fine * .34 + hair * .24;
}
const vec3 POLE = vec3(0, .3146, .9492); // tilted so that the lowest pore faces the viewer
float height(vec3 n, out float strands, out float eyes, out float hole, out vec2 polar) {
  vec3 right = vec3(1, 0, 0), up = cross(POLE, right);
  float theta = acos(clamp(dot(n, POLE), -1., 1.)), phi = atan(dot(n, up), dot(n, right));
  polar = vec2(phi, theta);
  // Sampled twice so the strands meet at the back of the seam.
  strands = mix(fibre(polar), fibre(vec2(phi + 6.2832, theta)), smoothstep(2.6, 3.1416, phi));
  strands = mix(.47, strands, smoothstep(.05, .6, theta)); // too fine to see where they meet
  float ridge = pow(.5 + .5 * cos(3. * (phi - 1.5708)), 3.) * smoothstep(.12, .5, theta) * smoothstep(1.7, .6, theta);
  vec3 e1 = normalize(vec3(-.262, .47, .85)), e2 = normalize(vec3(.262, .47, .85));
  float rag = .018 * (noise(polar * vec2(14., 30.)) - .5);
  eyes = min(acos(dot(n, e1)), acos(dot(n, e2))) + rag;
  hole = acos(clamp(n.z, -1., 1.)) + .014 * (noise(vec2(atan(n.y, n.x) * 9., 3.)) - .5);
  float dent = .055 * (1. - smoothstep(.07, .125, eyes));
  float lip = .012 * (smoothstep(.10, .135, eyes) - smoothstep(.135, .21, eyes)) + .014 * (smoothstep(.15, .175, hole) - smoothstep(.175, .27, hole));
  return strands * .019 + ridge * .022 + lip - dent;
}
void main() {
  vec2 p = gl_FragCoord.xy / ${SIZE}. - .5;
  float around = atan(p.y, p.x);
  float fuzz = .010 * noise(vec2(around * 60., 1.)) + .007 * noise(vec2(around * 170., 7.));
  float r = length(p) / R, edge = 1. - .018 + fuzz;
  if (r > edge + .004) { gl_FragColor = vec4(0); return; }
  vec3 n = vec3(p / R, sqrt(max(0., 1. - r * r)));
  float s, e, h, a, b, c; vec2 polar, t;
  float here = height(n, s, e, h, polar);
  vec3 tx = normalize(cross(vec3(0, 1, 0), n)), ty = cross(n, tx);
  float d = .0035;
  float gx = (height(normalize(n + tx * d), a, b, c, t) - here) / d, gy = (height(normalize(n + ty * d), a, b, c, t) - here) / d;
  vec3 m = normalize(n - 1.15 * (tx * gx + ty * gy));

  vec3 sun = normalize(vec3(-.5, .72, .62));
  float light = max(0., dot(m, sun)), sky = .5 + .5 * m.y;
  float patchy = cloud(polar * vec2(2.2, 3.) + 4.);
  vec3 husk = mix(vec3(.17, .085, .04), vec3(.66, .43, .235), smoothstep(.25, .78, s));
  husk = mix(husk, vec3(.80, .61, .39), smoothstep(.62, .85, s) * .55);
  husk *= .72 + .55 * patchy;
  husk *= mix(1., .62, smoothstep(.62, .1, polar.y));             // worn smooth and darker near the pores
  vec3 col = husk * (light * vec3(1.55, 1.42, 1.2) + sky * vec3(.30, .36, .40) + (1. - sky) * vec3(.22, .40, .42));
  float socket = 1. - smoothstep(.075, .115, e);
  col = mix(col, vec3(.055, .028, .016) + .05 * light, socket * .93);
  float tunnel = 1. - smoothstep(.145, .175, h);
  col = mix(col, vec3(.045, .024, .014), tunnel);
  col *= mix(.55, 1., smoothstep(1., .8, r));
  col = pow(clamp(col, 0., 1.), vec3(1. / 1.25));
  float alpha = smoothstep(edge + .004, edge - .004, r) * smoothstep(.118, .128, h);
  gl_FragColor = vec4(col * alpha, alpha);
}`

const browser = await chromium.launch()
const page = await browser.newPage()
const webp = await page.evaluate(
  ({ SIZE, FRAGMENT }) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true })
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, 'attribute vec2 at; void main() { gl_Position = vec4(at, 0, 1); }'],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, 'at')
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'at'), 2, gl.FLOAT, false, 0, 0)
    gl.viewport(0, 0, SIZE, SIZE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    return canvas.toDataURL('image/webp', 0.62).split(',')[1]
  },
  { SIZE, FRAGMENT }
)
const out = new URL('../public/coconut.webp', import.meta.url)
await writeFile(out, Buffer.from(webp, 'base64'))
console.log(`Wrote ${out.pathname} (${Math.round((webp.length * 3) / 4 / 1024)} KB)`)
await browser.close()
