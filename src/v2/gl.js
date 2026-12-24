// Builds a shader program without freezing the page: the driver compiles on its own thread while we wait.
export async function buildProgram(gl, vertex, fragment) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (parallel) {
    while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(done => setTimeout(done, 16));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'WebGL context lost');
  gl.useProgram(program);
  return program;
}

// Starts compiling shaders and waits without freezing the page. Building the same shaders afterwards is then quick.
export async function warmUp(gl, pairs) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (!parallel) return;
  const programs = pairs.map(([vertex, fragment, setup]) => {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); gl.deleteShader(shader);
    });
    setup?.(program);
    gl.linkProgram(program);
    return program;
  });
  while (!gl.isContextLost() && programs.some(program => !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) await new Promise(done => setTimeout(done, 16));
  programs.forEach(program => gl.deleteProgram(program));
}

// Runs once the page has loaded, its first picture is out, and the browser has gone quiet.
export function whenSettled(run) {
  let gone = false;
  const go = () => { if (!gone) run(); };
  const idle = () => { if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 500); };
  const loaded = () => requestAnimationFrame(() => requestAnimationFrame(idle));
  if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded, { once: true });
  return () => { gone = true; };
}

// Fast screens gain nothing from redrawing a slow background on every refresh.
export const MIN_FRAME_MS = 12;

// One triangle that covers the whole canvas.
export const fullScreen = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
export function bindFullScreen(gl, program) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
}
export const uniforms = (gl, program, names) => Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
