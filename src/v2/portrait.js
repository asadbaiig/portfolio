import { buildProgram, uniforms } from './gl.js';

// Grains of light circle a dark disc. When the section settles they spiral in and become Asad.
// Every grain takes its colour from the photo, so the picture is sharp at any size.
const CROP = { x: 150, y: 560, w: 700, h: 875 }; // head and shoulders in the 900 by 1600 photo
const RATIO = CROP.w / CROP.h;
const GATHER = 4; // seconds

// Distances are in portrait heights, measured from the middle of the portrait.
const vertex = `
attribute vec2 home; attribute vec4 tint; attribute vec3 rnd;
uniform vec2 size, mid, pointer;
uniform float tall, gap, dot1, open, formed, clock, push, clear;
varying vec4 vTint; varying float vSoft, vSolid;
const float RING = .36, PHOTO = .9; // the ring is also the edge of the portrait
void main() {
  vec2 spot = (home - .5) * vec2(${RATIO.toFixed(4)}, 1.) * PHOTO;
  float reach = length(spot) / RING + (rnd.z - .5) * .05;
  bool dust = tint.a < .5 || reach > 1.; // grains outside the ring stay in orbit and frame the picture
  float lum = dot(tint.rgb, vec3(.299, .587, .114));

  // Circling: crowded and quick at the rim, sparse and slow further out.
  float far = 1. + (tint.a < .5 ? pow(rnd.x, 1.6) * 2.6 : pow(rnd.x, 2.6) * 1.1);
  float turn = rnd.y * 6.2832 + clock * .62 / pow(far, 1.5);
  float lean = mix(.2, 1., open);
  vec2 orbit = vec2(cos(turn), sin(turn) * lean) * RING * far;
  float c = cos(-.32 * (1. - open)), s = sin(-.32 * (1. - open));
  orbit = mat2(c, s, -s, c) * orbit;
  orbit.y += (rnd.z - .5) * .05 * far * (1. - open * .7);
  float glow = .16 + 1.1 * exp(-(far - 1.) * 4.);
  // The near side of the ring is brighter while it lies flat.
  glow *= 1. + sin(turn) * .45 * (1. - open);

  // Gathering: the face first, then outwards, each grain curving in from its orbit.
  float t = dust ? 0. : clamp(formed * 2.4 - .25 - rnd.z * .55 - length(spot - vec2(0., -.12)) * .8, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec2 at = mix(orbit, spot, t);
  float bend = t * (1. - t) * 3.4;
  at = mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * at;

  at += vec2(sin(clock * .5 + rnd.y * 40.), cos(clock * .4 + rnd.z * 23.)) * t * .0007;

  // The pointer stirs the grains round itself.
  vec2 away = at - pointer;
  float near = push * exp(-dot(away, away) * 110.);
  at += (away * .3 + vec2(-away.y, away.x) * .4) * near;

  float fall = fract(clock * .1) * 2.4 - 1.2;
  float ray = t * exp(-pow((at.y + at.x * .35 - fall) * 7., 2.));
  vec3 warm = mix(vec3(1., .95, .87), tint.rgb, dust ? 0. : .12);
  vec3 lit = tint.rgb * (1.16 + ray * .4 + near * .5) + vec3(.05, .035, .015) * ray;
  vec2 px = mid + at * tall;
  vec2 ndc = vec2(px.x / size.x * 2. - 1., 1. - px.y / size.y * 2.);
  float shade = glow * (dust ? mix(1., .6, formed) : 1.);
  // Dust thins out behind the words.
  shade *= mix(1., smoothstep(-.35, .35, ndc.x), clear);
  vTint = vec4(mix(warm, lit, t), mix(min(shade, 1.), 1., t) * mix(smoothstep(-1., -.72, ndc.y), 1., clear));
  vSolid = t;

  float wide = mix(dot1 * (1.1 + rnd.z * .9), gap * (.5 + .95 * sqrt(lum)) * (1. + ray * .12), t);
  vSoft = 1.5 / max(wide, 1.5);
  gl_PointSize = wide + 1.;
  gl_Position = (wide < .45 || vTint.a < .02) ? vec4(2., 2., 2., 1.) : vec4(ndc, 0., 1.);
}`;
const fragment = `
precision mediump float;
varying vec4 vTint; varying float vSoft, vSolid;
void main() {
  float a = vTint.a * (1. - smoothstep(1. - vSoft, 1., length(gl_PointCoord - .5) * 2.));
  if (a < .01) discard;
  gl_FragColor = vec4(vTint.rgb * a, a * vSolid); // circling grains add up to a glow, settled ones cover each other
}`;

export default async function createPortrait(canvas, image, still) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) throw new Error('No WebGL');
  await image.decode();
  const program = await buildProgram(gl, vertex, fragment);

  const phone = innerWidth < 700;
  const cols = phone ? 170 : 250, rows = Math.round(cols / RATIO), grains = cols * rows;
  const total = grains + (phone ? 4000 : 12000);
  await new Promise(done => setTimeout(done));
  const small = document.createElement('canvas');
  small.width = cols; small.height = rows;
  const ink = small.getContext('2d', { willReadFrequently: true });
  ink.imageSmoothingQuality = 'high';
  ink.drawImage(image, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, cols, rows);
  const pixels = ink.getImageData(0, 0, cols, rows).data;

  // 24 bytes a grain: place, three random numbers, colour. Shuffled, so a slow machine can draw only the first part.
  const floats = new Float32Array(total * 6), bytes = new Uint8Array(floats.buffer);
  // Stepping by a prime visits every grain once, in an order that looks random.
  for (let n = 0; n < total; n++) {
    if (n % 8000 === 7999) await new Promise(done => setTimeout(done)); // let the page breathe
    const i = (n * 48611) % total, at = n * 6;
    if (i < grains) {
      const c = i % cols, r = (i / cols) | 0;
      floats[at] = (c + 0.25 + (r % 2) / 2) / cols; // staggered rows pack tighter
      floats[at + 1] = (r + 0.5) / rows;
      const to = at * 4 + 20, from = i * 4;
      bytes[to] = pixels[from]; bytes[to + 1] = pixels[from + 1]; bytes[to + 2] = pixels[from + 2]; bytes[to + 3] = 255;
    }
    floats[at + 2] = Math.random(); floats[at + 3] = Math.random(); floats[at + 4] = Math.random();
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STATIC_DRAW);
  [['home', 2, gl.FLOAT, 0], ['rnd', 3, gl.FLOAT, 8], ['tint', 4, gl.UNSIGNED_BYTE, 20]].forEach(([name, n, type, offset]) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, n, type, type === gl.UNSIGNED_BYTE, 24, offset);
  });
  const u = uniforms(gl, program, ['size', 'mid', 'pointer', 'tall', 'gap', 'dot1', 'open', 'formed', 'clock', 'push', 'clear']);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const section = canvas.closest('section');
  let frame = 0, last = 0, clock = 0, formed = still ? 1 : 0, open = still ? 1 : 0, seen = false, moving = !still, push = 0, share = 1, slow = 0;
  let box = { x: 0, y: 0, tall: 1, ratio: 1 }; // the portrait inside the canvas, in CSS pixels
  const pointer = { x: 0, y: 0 }, aim = { x: 0, y: 0, on: 0 };

  const draw = now => {
    frame = 0;
    const gapNow = now - last, dt = Math.min(0.05, Math.max(0, gapNow / 1000)); last = now;
    slow = gapNow > 30 && gapNow < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 12 && share > 0.3) { share *= 0.7; slow = 0; }
    if (moving) {
      clock += dt;
      const top = section.getBoundingClientRect().top / innerHeight;
      open += (Math.min(1, Math.max(0, 1 - top)) - open) * Math.min(1, dt * 4);
      if (top > 0.9) formed = 0; // gone back above: play it again next time
      else if (top < 0.1 || formed) formed = Math.min(1, formed + dt / GATHER);
    } else { formed = 1; open = 1; }
    push += ((moving ? aim.on : 0) - push) * Math.min(1, dt * 5);
    pointer.x += (aim.x - pointer.x) * Math.min(1, dt * 9); pointer.y += (aim.y - pointer.y) * Math.min(1, dt * 9);
    const tall = box.tall * box.ratio;
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform2f(u.mid, box.x * box.ratio, box.y * box.ratio);
    gl.uniform2f(u.pointer, pointer.x, pointer.y);
    gl.uniform1f(u.tall, tall);
    gl.uniform1f(u.gap, tall * 0.9 / rows / Math.sqrt(share));
    gl.uniform1f(u.dot1, Math.max(1, box.ratio));
    gl.uniform1f(u.open, open * open * (3 - 2 * open));
    gl.uniform1f(u.formed, formed); gl.uniform1f(u.clock, clock); gl.uniform1f(u.push, push);
    gl.uniform1f(u.clear, box.side ? 1 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, Math.round(total * share));
    if (seen && moving) frame = requestAnimationFrame(draw);
  };
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio, innerWidth < 760 ? 1.25 : 1.75);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const side = innerWidth > 900; // beside the words, or above them
    const head = side ? 72 : 0, tall = side ? Math.min(h - head, w * 0.6 / RATIO) : h;
    box = { side, ratio, tall, x: side ? Math.min(w, w / 2 + 700) - tall * RATIO / 2 : w / 2, y: head + (h - head) / 2 };
    wake();
  };
  const move = event => {
    if (event.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    aim.x = (event.clientX - r.left - box.x) / box.tall; aim.y = (event.clientY - r.top - box.y) / box.tall; aim.on = 1;
  };
  const leave = () => { aim.on = 0; };
  const size = new ResizeObserver(resize);
  const view = new IntersectionObserver(entries => {
    seen = entries.at(-1).isIntersecting;
    if (seen) wake(); else { cancelAnimationFrame(frame); frame = 0; }
  });
  size.observe(canvas); view.observe(canvas);
  section.addEventListener('pointermove', move);
  section.addEventListener('pointerleave', leave);
  return {
    move(on) { moving = on; wake(); },
    destroy() {
      cancelAnimationFrame(frame); size.disconnect(); view.disconnect();
      section.removeEventListener('pointermove', move); section.removeEventListener('pointerleave', leave);
    },
  };
}
