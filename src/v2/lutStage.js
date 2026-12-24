// Draws the LUT card's picture on the graphics card, where every pixel looks up its new colour in the table.
// It shows the photo with its divider, or the photo's pixels laid out in the colour cube. It draws only when something changes.
import gsap from 'gsap';
import { buildProgram, uniforms } from './gl.js';
import { applyLut, buildLut } from './lut.js';

const SIZE = 33; // grid points along each side of the table
const DOTS = [320, 180]; // how many of the photo's pixels fly into the cube, across and down
const FRONT = 0.55; // the angle at which the cube comes to rest

const calm = matchMedia('(prefers-reduced-motion: reduce)');

const readTable = `
uniform highp sampler3D table;
vec3 graded(vec3 c) { return clamp(texture(table, (c * ${SIZE - 1}. + .5) / ${SIZE}.).rgb / 255., 0., 1.); }`;

// Where a colour sits in the cube, which stands on its black corner with white at the top, so up is brighter.
const place = `
uniform vec2 size; uniform float yaw;
vec4 place(vec3 c) {
  c -= .5;
  vec3 p = vec3((c.r - c.g) * .7071, (c.r + c.g + c.b) * .5774, (c.r + c.g - 2. * c.b) * .4082);
  p.xz = vec2(p.x * cos(yaw) + p.z * sin(yaw), p.z * cos(yaw) - p.x * sin(yaw));
  p.yz = vec2(p.y * .97 - p.z * .24, p.z * .97 + p.y * .24); // seen from a little above
  float w = 1. - p.z * .22, aside = size.x > size.y * 1.5 ? .2 : 0.; // on a wide picture, leave room for the note
  return vec4(p.x * size.y / size.x + aside * w, p.y, -p.z * .5, w);
}`;

const photoShader = [`#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  uv = vec2(p.x + 1., 1. - p.y) * .5;
  gl_Position = vec4(p, 0., 1.);
}`, `#version 300 es
precision highp float;
uniform sampler2D photo; uniform float split;${readTable}
in vec2 uv; out vec4 color;
void main() {
  vec3 c = texture(photo, uv).rgb;
  color = vec4(uv.x < split ? c : graded(c), 1.);
}`];

const dotShader = [`#version 300 es
precision highp float;
uniform sampler2D photo; uniform float split, flight, moved, dot;${readTable}${place}
flat out vec3 shade;
void main() {
  vec2 grid = vec2(${DOTS}), uv = (vec2(gl_VertexID % ${DOTS[0]}, gl_VertexID / ${DOTS[0]}) + .5) / grid;
  vec3 c = textureLod(photo, uv, 0.).rgb;
  // The dots leave from the top down, each a little out of step with its neighbours.
  float late = uv.y * .45 + fract(sin(float(gl_VertexID) * 12.9898) * 43758.5) * .25;
  float t = smoothstep(0., 1., flight * 1.7 - late);
  shade = mix(c, graded(c), mix(step(split, uv.x), moved, t));
  vec4 there = place(shade);
  vec2 here = vec2(uv.x * 2. - 1., 1. - uv.y * 2.) * there.w;
  gl_Position = vec4(mix(here, there.xy, t), there.zw);
  gl_PointSize = mix(ceil(max(size.x / grid.x, size.y / grid.y)) + 1., dot / there.w, t);
}`, `#version 300 es
precision mediump float;
flat in vec3 shade; out vec4 color;
void main() { color = vec4(shade, 1.); }`];

// The cube's edges, then the look's colour pairs: a small dot, a line, and a larger dot where that colour ends up.
const markShader = [`#version 300 es
precision highp float;
layout(location = 0) in vec3 at; uniform float dot, solid; uniform bool pairs;${place}
flat out vec4 shade; flat out float ring;
void main() {
  bool end = gl_VertexID % 2 == 1;
  gl_Position = place(at);
  gl_PointSize = dot * (end ? 6. : 3.6);
  ring = end ? .72 : .6;
  shade = vec4(pairs ? at : mix(vec3(.45), at, .8), 1.) * solid;
}`, `#version 300 es
precision mediump float;
uniform bool round;
flat in vec4 shade; flat in float ring; out vec4 color;
void main() {
  float r = round ? length(gl_PointCoord - .5) * 2. : 0.;
  if (r > 1.) discard;
  color = r > ring ? vec4(shade.a) : shade;
}`];

const edges = [0, 1, 2].flatMap(axis => [[0, 0], [0, 1], [1, 0], [1, 1]].flatMap(corner => [0, 1].flatMap(end => [...corner.slice(0, axis), end, ...corner.slice(axis)])));

export default async function createStage(canvas) {
  const gl = canvas.getContext('webgl2');
  if (!gl) return plainStage(canvas);
  const [photo, dots, marks] = await Promise.all([photoShader, dotShader, markShader].map(async ([vertex, fragment]) => {
    const program = await buildProgram(gl, vertex, fragment);
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'table'), 1);
    return { program, ...uniforms(gl, program, ['size', 'split', 'flight', 'moved', 'yaw', 'dot', 'solid', 'pairs', 'round']) };
  }));
  [gl.TEXTURE_2D, gl.TEXTURE_3D].forEach((target, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(target, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, filter, gl.LINEAR);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // flight: 0 is the photo, 1 the cube. moved: how far the dots have gone from their old colour to their new one.
  // worn: how far the table has gone from the last look to this one.
  const state = { split: 0.5, flight: 0, moved: 0, yaw: FRONT, worn: 1 };
  let pairs = [], from, to, table, written = -1, ready = false, frame = 0;

  const render = () => {
    frame = 0;
    if (!ready || gl.isContextLost()) return;
    if (written !== state.worn) {
      written = state.worn;
      for (let i = 0; i < table.length; i++) table[i] = from[i] + (to[i] - from[i]) * written;
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB16F, SIZE, SIZE, SIZE, 0, gl.RGB, gl.FLOAT, table);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!state.flight) {
      gl.useProgram(photo.program);
      gl.uniform1f(photo.split, state.split);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    const dot = 2.2 * canvas.width / canvas.clientWidth;
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(dots.program);
    gl.uniform2f(dots.size, canvas.width, canvas.height);
    for (const name of ['split', 'flight', 'moved', 'yaw']) gl.uniform1f(dots[name], state[name]);
    gl.uniform1f(dots.dot, dot);
    gl.drawArrays(gl.POINTS, 0, DOTS[0] * DOTS[1]);
    // The cube itself fades in as the dots arrive.
    const ends = pairs.flatMap(([a, b]) => [...a, ...a.map((v, i) => v + (b[i] - v) * state.moved * state.worn)]).map(v => v / 255);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...edges, ...ends]), gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.useProgram(marks.program);
    gl.uniform2f(marks.size, canvas.width, canvas.height);
    gl.uniform1f(marks.yaw, state.yaw);
    gl.uniform1f(marks.dot, dot);
    gl.uniform1f(marks.solid, Math.max(0, state.flight * 2.5 - 1.5));
    gl.uniform1i(marks.pairs, 0);
    gl.uniform1i(marks.round, 0);
    gl.drawArrays(gl.LINES, 0, 24);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(marks.pairs, 1);
    gl.drawArrays(gl.LINES, 24, pairs.length * 2);
    gl.uniform1i(marks.round, 1);
    gl.drawArrays(gl.POINTS, 24, pairs.length * 2);
    gl.disable(gl.BLEND);
  };
  const draw = () => { frame ||= requestAnimationFrame(render); };
  const go = (values, duration, ease = 'power2.inOut', delay = 0) => {
    gsap.killTweensOf(state, Object.keys(values).join());
    if (calm.matches || !duration) { Object.assign(state, values); draw(); } else gsap.to(state, { ...values, duration, ease, delay, onUpdate: draw });
  };

  return {
    photo(bitmap) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.activeTexture(gl.TEXTURE1);
      bitmap.close();
      ready = true;
      render();
    },
    size(width, height) {
      canvas.width = width;
      canvas.height = height;
      render();
    },
    look(next, seconds) {
      pairs = next;
      to = buildLut(pairs, SIZE);
      from = table?.slice() ?? to;
      table ??= to.slice();
      written = -1;
      state.worn = 0;
      go({ worn: 1 }, seconds);
    },
    split(value) { state.split = value; draw(); },
    turn(angle) { go({ yaw: FRONT + angle }, 0.5, 'power3.out'); },
    cube(on) {
      if (on) {
        if (!state.flight) Object.assign(state, { moved: 0, yaw: FRONT - 1.5 });
        go({ flight: 1, yaw: FRONT }, 1.8);
        go({ moved: 1 }, 1.2, 'power2.inOut', 2); // once every dot has landed, the look moves them
      } else {
        go({ flight: 0 }, 1.2);
        go({ moved: 1 }, 0.3);
      }
    },
  };
}

// For browsers without WebGL 2: the same photo and divider on an ordinary canvas, without the cube.
function plainStage(canvas) {
  const context = canvas.getContext('2d'), after = document.createElement('canvas');
  let photo, pairs, split = 0.5;
  const draw = () => {
    if (!photo) return;
    const edge = Math.round(split * canvas.width);
    context.drawImage(after, 0, 0, canvas.width, canvas.height);
    if (edge) context.drawImage(photo, 0, 0, split * photo.width, photo.height, 0, 0, edge, canvas.height);
  };
  const grade = () => {
    if (!photo) return;
    after.width = photo.width;
    after.height = photo.height;
    const paint = after.getContext('2d', { willReadFrequently: true });
    paint.drawImage(photo, 0, 0);
    const pixels = paint.getImageData(0, 0, photo.width, photo.height);
    applyLut(pixels.data, pixels.data, buildLut(pairs));
    paint.putImageData(pixels, 0, 0);
    draw();
  };
  return {
    photo(bitmap) { photo = bitmap; grade(); },
    size(width, height) { canvas.width = width; canvas.height = height; draw(); },
    look(next) { pairs = next; grade(); },
    split(value) { split = value; draw(); },
  };
}
