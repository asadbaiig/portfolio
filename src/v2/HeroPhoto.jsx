import { useEffect, useRef, useState } from 'react';
import { media } from './content.js';
import { bindFullScreen, buildProgram, fullScreen, uniforms } from './gl.js';

// The photo is drawn in square blocks: they build it up on arrival, then part around the pointer.
const fragment = `
precision highp float;
uniform sampler2D photo; uniform vec2 size, image, pointer; uniform float cell, force, built;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 id = floor(at / cell), centre = (id + .5) * cell;
  float turn = (centre.x / size.x * .35 + (1. - centre.y / size.y) * .65) * .75 + hash(id) * .25;
  float show = smoothstep(turn, turn + .16, built * 1.2);
  vec2 inner = abs(at - centre) / cell;
  if (max(inner.x, inner.y) > show * .5 + .001) discard;
  vec2 away = centre - pointer;
  float push = force * exp(-dot(away, away) / (cell * cell * 22.));
  vec2 from = at - away * push * .55 + (hash(id + 3.) - .5) * cell * push * 1.4;
  float fit = max(size.x / image.x, size.y / image.y);
  vec2 uv = vec2((from.x - size.x * .5) / (image.x * fit) + .5, from.y / (image.y * fit));
  vec3 colour = texture2D(photo, clamp(uv, 0., 1.)).rgb;
  float bevel = (at.x - centre.x + centre.y - at.y) / cell;
  gl_FragColor = vec4(colour * (1. + bevel * push * .35 + push * .12 + (1. - show) * .4), 1.);
}`;

async function paintBlocks(canvas, image, ready) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) throw new Error('No WebGL');
  const program = await buildProgram(gl, fullScreen, fragment);
  bindFullScreen(gl, program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const at = uniforms(gl, program, ['size', 'image', 'pointer', 'cell', 'force', 'built']);

  let frame = 0, start = 0, last = 0, built = 0, force = 0, wanted = 0, scale = 1;
  const aim = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
  const draw = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    start ||= now;
    built = Math.min(1, (now - start) / 1500);
    const eased = 1 - (1 - built) ** 2;
    force += (wanted - force) * Math.min(1, dt * (wanted > force ? 9 : 2.6));
    wanted *= Math.exp(-1.4 * dt); // a resting pointer lets the photo close again
    pointer.x += (aim.x - pointer.x) * Math.min(1, dt * 12);
    pointer.y += (aim.y - pointer.y) * Math.min(1, dt * 12);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform2f(at.image, image.naturalWidth, image.naturalHeight);
    gl.uniform2f(at.pointer, pointer.x * scale, pointer.y * scale);
    gl.uniform1f(at.cell, (canvas.clientWidth < 500 ? 22 : 30) * scale);
    gl.uniform1f(at.force, force);
    gl.uniform1f(at.built, eased);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = built < 1 || force > 0.004 || wanted > 0.004 ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const resize = () => {
    scale = Math.min(devicePixelRatio, innerWidth < 760 ? 1 : 1.5);
    canvas.width = canvas.clientWidth * scale; canvas.height = canvas.clientHeight * scale;
    wake();
  };
  const move = event => {
    if (event.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    const x = event.clientX - r.left, y = event.clientY - r.top;
    if (x < -60 || y > r.height) return;
    if (force < 0.02) { pointer.x = x; pointer.y = y; }
    aim.x = x; aim.y = y; wanted = 1; wake();
  };
  const hero = canvas.closest('.hero');
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  hero.addEventListener('pointermove', move);
  ready();
  return () => { cancelAnimationFrame(frame); observer.disconnect(); hero.removeEventListener('pointermove', move); };
}

export default function HeroPhoto() {
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const [state, setState] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'still' : 'waiting'));
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop, gone = false;
    const image = imageRef.current;
    image.decode()
      .then(() => (gone ? null : paintBlocks(canvasRef.current, image, () => { if (!gone) setState('live'); })))
      .then(end => { if (gone) end?.(); else stop = end; })
      .catch(() => { if (!gone) setState('still'); });
    return () => { gone = true; stop?.(); };
  }, []);
  return (
    <div className="hero-photo" data-state={state}>
      <img ref={imageRef} src={media('asad-mountains.webp')} width="900" height="1600" fetchPriority="high" alt="Asad in a cream cable-knit sweater, looking across a pine valley below snowy mountains" />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
