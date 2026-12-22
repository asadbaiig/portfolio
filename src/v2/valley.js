import { bindFullScreen, buildProgram, fullScreen, uniforms } from './gl.js';

// A mountain valley drawn in one fragment shader, lit for any hour of the day.
const fragment = `
precision highp float;
uniform vec2 size, sun, moon; uniform float clock, night, lift;
uniform vec3 high, low, light;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
// Sharp crests: noise folded at its middle.
float crest(float x) {
  float sum = 0., a = .5;
  for (int i = 0; i < 6; i++) { float n = 1. - abs(noise(x) * 2. - 1.); sum += a * n * n; x = x * 2.07 + 13.7; a *= .46; }
  return sum;
}
float rock(vec2 p) {
  float sum = 0., a = .5;
  for (int i = 0; i < 5; i++) { float n = 1. - abs(noise2(p) * 2. - 1.); sum += a * n; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return sum;
}
float cloud(vec2 p) { return noise2(p) * .5 + noise2(p * 2.1 + 4.) * .28 + noise2(p * 4.3 + 9.) * .15 + noise2(p * 8.7) * .07; }

// How far inside a row of pines the point is; trees differ in height, width and lean.
float pines(vec2 p, float ground, float scale, float seed) {
  float hit = step(p.y, ground), x = p.x * scale, id = floor(x);
  for (float k = -1.; k <= 1.; k += 1.) {
    float n = id + k, r = hash(n + seed), r2 = hash(n * 1.7 + seed + 4.);
    float foot = ground - .012, tall = (.75 + r * 1.5) / scale * 1.9;
    float v = (p.y - foot) / tall;
    if (v > 0. && v < 1.) {
      float at = x - (n + .5 + (r2 - .5) * .7);
      float tier = fract(v * (6. + r * 3.) + r2);
      float wide = (1. - v) * (.34 + r * .2) * (.62 + .5 * (1. - tier)) + .015;
      hit = max(hit, step(abs(at + (noise(v * 40. + n * 9.) - .5) * .07), wide));
    }
  }
  return hit;
}

void main() {
  vec2 p = gl_FragCoord.xy / size.y;
  float wide = size.x / size.y;
  vec2 s = vec2(sun.x * wide, sun.y), m = vec2(moon.x * wide, moon.y);
  float up = clamp((p.y - .34) / .62, 0., 1.);
  vec3 sky = mix(low, high, pow(up, .75));

  float ds = distance(p, s);
  float shining = 1. - night;
  sky += light * (exp(-ds * 4.) * .2 + exp(-ds * 15.) * .24) * shining;
  sky = mix(sky, mix(light, vec3(1., .98, .84), .72), smoothstep(.046, .043, ds) * shining);

  vec2 grid = p * 62.; vec2 cell = floor(grid); float r = hash2(cell);
  vec2 star = cell + .5 + (vec2(hash2(cell + 3.), hash2(cell + 8.)) - .5) * .7;
  float twinkle = .65 + .35 * sin(clock * (1. + r * 2.) + r * 40.);
  sky += vec3(.9, .95, 1.) * step(.9, r) * smoothstep(.11, .0, distance(grid, star)) * twinkle * night * smoothstep(.35, .7, p.y) * 1.2;
  float dm = distance(p, m);
  sky += vec3(.5, .65, .8) * exp(-dm * 7.) * .22 * night;
  float disc = smoothstep(.036, .034, dm) * smoothstep(.030, .034, distance(p, m + vec2(.016, .010)));
  sky = mix(sky, vec3(.96, .97, .92), disc * night);

  float c = cloud(vec2(p.x * 1.7 + clock * .006, p.y * 6.5 + 2.));
  c = smoothstep(.52, .86, c) * smoothstep(.4, .6, p.y) * (1. - smoothstep(.86, 1., p.y));
  sky = mix(sky, mix(low, vec3(1.), .55 * shining) + light * .1 * shining, c * mix(.62, .12, night));

  vec3 colour = sky;
  vec2 from = night > .5 ? m : s;
  // Find the nearest range covering this point, then shade only that one. Further ranges are hazier.
  float n = -1., below = 0.;
  for (int i = 0; i < 4; i++) {
    float k = float(i), close = k / 3.;
    float top = mix(.365, .175, close) + crest(p.x * mix(1.15, 2.3, close) + 3.7 + k * 11.3) * mix(.30, .17, close) - lift * mix(.05, .16, close);
    if (p.y < top) { n = k; below = top - p.y; }
  }
  if (n >= 0.) {
    float near = n / 3., scale = mix(1.15, 2.3, near), drop = lift * mix(.05, .16, near);
    float x = p.x * scale + 3.7 + n * 11.3;
    vec2 q = vec2(p.x * scale * 5. + below * 3. * (noise(x * 6.) - .5), (p.y + drop) * 7. + n * 5.);
    q += (noise2(q * .8) - .5) * .9;
    vec2 ray = normalize(vec2((from.x - p.x) * 1.2, .55));
    float here = rock(q);
    float lit = clamp(.5 + (here - rock(q + ray * .16)) * 4.2, 0., 1.);
    vec3 stone = mix(vec3(.20, .27, .30), vec3(.13, .26, .20), near);
    vec3 ground = stone * (mix(high, vec3(.8), .45) * .75 + .12) * (.55 + lit * .5) + light * stone * lit * lit * 1.5 * mix(1., .16, night);
    float line = mix(.425, .60, near) - drop + (here - .5) * .16;
    float snow = smoothstep(line, line + .035, p.y) * smoothstep(.22, .5, lit + .12) * (1. - near);
    vec3 white = mix(high * .55 + .22, vec3(.97) * mix(vec3(1.), light * 1.15, .5), lit) * mix(1., .52, night);
    ground = mix(ground, white, snow * .92);
    float haze = mix(.60, .14, near) + smoothstep(.16, .0, p.y - mix(.26, .06, near)) * .22;
    colour = mix(ground, mix(low, high, .25) * mix(1., .75, night) + light * .05 * shining, haze);
  }
  vec3 wood = vec3(.085, .215, .165) * (mix(high, vec3(.7), .5) * 1.15 + .1);
  float g1 = .165 + noise(p.x * 2.6 + 4.) * .075 - lift * .2;
  if (pines(p, g1, 26., 3.) > .5) colour = mix(wood * 1.35, mix(low, high, .3), .20) + light * .045 * smoothstep(.1, .28, p.y) * shining;
  float g2 = .100 + noise(p.x * 2.1 + 19.) * .055 - lift * .26;
  if (pines(p, g2, 15., 11.) > .5) colour = mix(vec3(.035, .098, .075), vec3(.055, .15, .115), shining);
  colour += (hash2(gl_FragCoord.xy) - .5) / 160.; // hides banding in the sky
  gl_FragColor = vec4(colour, 1.);
}`;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// hour, upper sky, horizon, direct light, how much it is night
const SKY = [
  [0, [10, 24, 42], [33, 62, 82], [120, 150, 190], 1],
  [4.6, [12, 28, 48], [44, 74, 94], [140, 150, 180], 1],
  [6, [122, 164, 194], [255, 190, 140], [255, 160, 96], 0.1],
  [7.6, [143, 194, 232], [226, 233, 228], [255, 226, 180], 0],
  [12, [140, 196, 240], [216, 234, 245], [255, 246, 226], 0],
  [16, [146, 196, 232], [230, 234, 226], [255, 228, 180], 0],
  [18.1, [126, 160, 186], [255, 172, 112], [255, 138, 70], 0.04],
  [19.4, [38, 66, 96], [196, 116, 92], [220, 110, 80], 0.65],
  [20.6, [12, 28, 48], [40, 70, 92], [130, 150, 185], 1],
  [24, [10, 24, 42], [33, 62, 82], [120, 150, 190], 1],
];
const at = hour => {
  let i = 1;
  while (i < SKY.length - 1 && hour > SKY[i][0]) i++;
  const a = SKY[i - 1], b = SKY[i], k = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  const blend = n => a[n].map((v, j) => v + (b[n][j] - v) * k);
  return { high: blend(1), low: blend(2), light: blend(3), night: a[4] + (b[4] - a[4]) * k };
};
export const RISE = 5.4, SET = 18.9;
export const sunAt = hour => {
  const f = (hour - RISE) / (SET - RISE);
  return { x: 0.08 + f * 0.84, y: 0.36 + Math.sin(clamp(f, -0.08, 1.08) * Math.PI) * 0.5 };
};
const luminance = rgb => rgb.reduce((sum, v, i) => { const c = v / 255; return sum + (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]; }, 0);
// Dark or white text, whichever reads better on this sky.
export const darkText = hour => {
  const { high, low } = at(hour), l = luminance(high.map((v, i) => v * 0.65 + low[i] * 0.35));
  return (l + 0.05) / 0.066 > 1.05 / (l + 0.05);
};

export default async function createValley(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false });
  if (!gl) throw new Error('No WebGL');
  const program = await buildProgram(gl, fullScreen, fragment);
  bindFullScreen(gl, program);
  const u = uniforms(gl, program, ['size', 'sun', 'moon', 'clock', 'night', 'lift', 'high', 'low', 'light']);
  return {
    // `detail` drops below 1 on machines that cannot keep up.
    resize(detail) {
      const ratio = Math.min(devicePixelRatio, innerWidth < 760 ? 0.8 : 1.25) * detail; // the sky is soft, so phones can draw fewer pixels
      canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(hour, clock, lift) {
      const sky = at(hour), sun = sunAt(hour);
      const late = ((hour + 24 - SET) % 24) / (24 - SET + RISE);
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform2f(u.sun, sun.x, sun.y);
      gl.uniform2f(u.moon, 0.55 + late * 0.35, 0.62 + Math.sin(clamp(late, 0, 1) * Math.PI) * 0.27);
      gl.uniform1f(u.clock, clock); gl.uniform1f(u.night, sky.night); gl.uniform1f(u.lift, lift);
      gl.uniform3fv(u.high, sky.high.map(v => v / 255)); gl.uniform3fv(u.low, sky.low.map(v => v / 255)); gl.uniform3fv(u.light, sky.light.map(v => v / 255));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
