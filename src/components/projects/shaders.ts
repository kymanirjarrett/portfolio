/*
 * Shaders for the projects wall. Colours are written out as they should appear on
 * screen, so nothing here goes through three.js colour conversion.
 */

/** The ground is one flat plane: water near the viewer, sand past the shoreline. */
export const GROUND_VERTEX = `
varying vec3 world;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.);
  world = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`

export const GROUND_FRAGMENT = `
varying vec3 world;
uniform float time;
uniform vec2 size;
uniform sampler2D mirror;
uniform vec3 eye;

const vec3 PAGE = vec3(.965, .945, .906);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) {
  float a = .5, sum = 0.;
  for (int i = 0; i < 4; i++) {
    sum += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= .5;
  }
  return sum;
}
/** Height of the water. */
float swell(vec2 p) {
  vec2 q = p + .35 * vec2(cloud(p * .7 + time * .12), cloud(p * .7 + 9. - time * .1));
  return .5 * cloud(q * vec2(.9, 1.7) + vec2(time * .16, time * .32))
       + .3 * cloud(q * vec2(2.1, 3.6) - vec2(time * .22, -time * .3))
       + .12 * sin(q.y * 4.2 + time * 1.1 + q.x * .8);
}
/** The bright web that sunlight draws on a shallow sea floor. */
float web(vec2 p) {
  float t = time * .55, gap = 1.;
  for (int k = 0; k < 2; k++) {
    vec2 i = floor(p), f = fract(p);
    float a = 8., b = 8.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      float n = hash(i + g);
      vec2 c = g + .5 + .42 * sin(t + 6.28 * vec2(n, fract(n * 57.))) - f;
      float d = dot(c, c);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    gap = min(gap, sqrt(b) - sqrt(a));
    p = mat2(.8, .6, -.6, .8) * p * 1.37 + 3.1;
  }
  return pow(1. - smoothstep(0., .32, gap), 2.);
}

void main() {
  vec2 p = world.xz;
  float far = length(world - eye), fade = 1. / (1. + far * far * .012);
  // How far into the water this point is. Below zero is sand.
  float shore = 5.4 + .4 * sin(p.x * .33 + .6) + .18 * sin(p.x * .87 + 2.)
              + .3 * cloud(p * .6) - .012 * p.x * p.x + p.y;
  float in_ = shore + .26 * sin(time * .55) + .1 * sin(time * .9 + p.x * .4);

  float grain = hash(floor(p * 140.)), dune = cloud(p * vec2(.8, 2.6));
  vec3 sand = mix(vec3(.914, .84, .69), vec3(.965, .91, .80), dune + .15);
  sand += (grain - .5) * .05 * fade;
  sand = mix(sand, PAGE, smoothstep(-1.2, -11., shore));
  sand = mix(sand, sand * vec3(.80, .74, .66), smoothstep(-.95, -.1, shore) * .85); // still wet

  float e = .02 + .004 * far, h = swell(p);
  vec2 n = vec2(swell(p + vec2(e, 0)) - h, swell(p + vec2(0, e)) - h) / e * fade;
  float deep = clamp(in_ / 5.4, 0., 1.);
  vec3 water = mix(vec3(.80, .95, .87), vec3(.47, .87, .84), smoothstep(0., .2, deep));
  water = mix(water, vec3(.11, .72, .83), smoothstep(.14, .48, deep));
  water = mix(water, vec3(.015, .47, .70), smoothstep(.45, 1., deep));
  water += (h - .42) * vec3(.20, .34, .30);
  water += web(p * 1.15 + n * .5) * vec3(.40, .44, .36) * mix(.55, .22, deep)
         * smoothstep(0., .08, deep) * (.35 + .65 * fade);

  // Slow ripples bend the reflection, and several samples soften it.
  vec2 r = p * vec2(1.5, 3.4) + time * vec2(.25, .5);
  float r0 = noise(r);
  vec2 bend = vec2(noise(r + vec2(.12, 0)) - r0, noise(r + vec2(0, .12)) - r0) / .12;
  vec2 uv = gl_FragCoord.xy / size + bend * vec2(.011, .012) + n * vec2(.004, .005);
  vec4 seen = vec4(0);
  for (int i = -3; i <= 3; i++) {
    float k = float(i);
    seen += texture2D(mirror, uv + vec2(k * .0011 * sin(k * 2. + p.x * 3.), k * .0042));
  }
  seen /= 7.;
  float graze = pow(1. - clamp(normalize(eye - world).y, 0., 1.), 2.);
  water = mix(water, vec3(.90, .975, .97), graze * .2 * smoothstep(.1, .5, deep));
  water = mix(water, seen.rgb / max(seen.a, .001) * vec3(.86, .99, 1.02) + vec3(0, .05, .07),
              seen.a * (.58 + .22 * graze));

  // Sunlight on the crests, and a few sparkles.
  water += smoothstep(.55, .95, n.y * 1.1 + n.x * .35)
         * smoothstep(.52, .75, cloud(p * vec2(1.2, 5.) + time * .25)) * .75;
  vec2 cell = p * vec2(9., 15.);
  float seed = hash(floor(cell));
  vec2 c = fract(cell) - .5 - (vec2(seed, fract(seed * 91.)) - .5) * .6;
  water += step(.965, seed) * smoothstep(.16, 0., length(c * vec2(1., .55)))
         * pow(max(0., sin(time * 2.2 + seed * 900.)), 6.) * fade * 1.3;

  // Foam: a broken lip at the shore, and a thinner line behind it.
  float lace = cloud(p * vec2(3.2, 5.) + time * .1);
  float lip = smoothstep(.62, .05, in_) * smoothstep(.2, .46, lace + .3 * smoothstep(.3, 0., in_));
  float back = smoothstep(.26, 0., abs(in_ - 1.4 - .3 * lace - .2 * sin(time * .4)))
             * smoothstep(.42, .6, lace);
  float foam = lip * .95 + back * .6 + web(p * 3.6) * .55 * smoothstep(1.1, .1, in_);
  water = mix(water, vec3(1), clamp(foam, 0., 1.));

  vec3 edge = mix(sand * vec3(.86, .93, .88), water, smoothstep(-.1, .75, in_) * .85 + .15);
  edge = mix(edge, vec3(1), lip * .9);
  gl_FragColor = vec4(mix(sand, edge, smoothstep(-.02, .05, in_)), 1);
}`

export interface WallSize {
  radius: number
  /** Angle each window spans. */
  arc: number
  height: number
  /** Gap between the windows and the water. */
  lift: number
  /** How much larger the front window is. */
  grow: number
}

/**
 * The front window hangs flat and larger, and the rest curve with the wall. A
 * window swells as `pop` goes to 1, and flattens to fill the screen as `flat_`
 * does. The mesh reaches past the window's edges to leave room for its shadow.
 */
export const windowVertex = ({ radius, arc, height, lift, grow }: WallSize) => `
uniform float angle, flat_, pop;
uniform vec4 screen; // width, height, centre y, z
varying vec2 at;
varying float light;
void main() {
  at = (uv - .5) * vec2(1.2, 1.35) + .5;
  float bend = smoothstep(0., 1., abs(angle) / ${(Math.PI / 3).toFixed(4)});
  float grown = mix(${grow.toFixed(3)}, 1., bend), size = grown * (1. + .06 * pop);
  float across = (at.x - .5) * ${arc.toFixed(4)} * size, a = angle + across;
  vec2 curved = vec2(sin(a), -cos(a));
  vec2 straight = vec2(sin(angle), -cos(angle)) + across * vec2(cos(angle), sin(angle));
  vec2 on = mix(straight, curved, bend) * ${radius.toFixed(3)};
  vec3 hung = vec3(on.x, ${lift.toFixed(3)} + (.5 * grown + (at.y - .5) * size) * ${height.toFixed(3)}, on.y);
  vec3 facing = vec3((at.x - .5) * screen.x, screen.z + (at.y - .5) * screen.y, screen.w);
  light = mix(1. - .1 * smoothstep(.45, 1.3, abs(a)), 1., flat_);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(hung, facing, flat_), 1);
}`

export const windowFragment = ({ radius, arc, height }: WallSize) => `
uniform sampler2D map;
uniform float flat_, pop, reflected;
varying vec2 at;
varying float light;
void main() {
  // A rounded rectangle with a white frame.
  vec2 box = vec2(${(radius * arc).toFixed(3)}, ${height.toFixed(3)});
  float r = .07 * (1. - flat_);
  vec2 q = abs(at - .5) * box - box * .5 + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float aa = fwidth(d), alpha = 1. - smoothstep(-aa, aa, d);
  // Popping out casts a shadow below.
  vec2 s = abs(at - .5 + vec2(0, .035)) * box - box * .5 + .12;
  float under = length(max(s, 0.)) + min(max(s.x, s.y), 0.) - .12;
  float shadow = smoothstep(.24, -.1, under) * clamp(pop, 0., 1.) * .4 * (1. - flat_);
  float seen = max(alpha, shadow);
  if (seen < .01) discard;
  vec3 c = texture2D(map, clamp(at, 0., 1.)).rgb * light;
  c = mix(c, vec3(1), smoothstep(-.035 - aa, -.03, d) * (1. - flat_) * .9);
  c = mix(vec3(.03, .17, .24), c, alpha / seen);
  gl_FragColor = vec4(c, seen * mix(1., smoothstep(1.05, 0., at.y) * .95, reflected));
}`
