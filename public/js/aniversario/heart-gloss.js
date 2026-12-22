// Real reflections for the enamel button. The button is a candy capsule inside
// the padlock's studio: every pixel bounces its line of sight on the surface
// and looks up which softbox it hits, so the lights slide and bend along it
// when the padlock turns. Without WebGL the painted CSS version stays.

const vertexShader = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

const fragmentShader = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec2 turn;
out vec4 result;

const float EYE = 15.0;
const float ROOM = 5.0;

float panel(vec2 point, vec2 from, vec2 to, float corner) {
  vec2 q = abs(point - (from + to) * 0.5) - (to - from) * 0.5 + corner;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
}

// Crisp core and the bloom around it, as in the heart
void lit(inout vec3 color, float gap, float strength) {
  float soft = clamp(fwidth(gap), 0.02, 0.6);
  color = mix(color, vec3(1.0, 0.59, 0.96), exp(-max(gap, 0.0) * 1.5) * 0.5 * strength);
  color = mix(color, vec3(1.0), (1.0 - smoothstep(-soft, soft, gap)) * strength);
}

void main() {
  // Units: the capsule is one tall from its middle to the edge.
  vec2 p = (gl_FragCoord.xy * 2.0 - size) / size.y;
  float run = size.x / size.y - 1.0;
  vec2 across = vec2(p.x - clamp(p.x, -run, run), p.y);
  float d = length(across);
  float pixel = 2.0 / size.y;
  float cover = clamp((1.0 - d) / pixel + 0.5, 0.0, 1.0);
  if (cover <= 0.0) { result = vec4(0.0); return; }

  vec3 rest = vec3(across, sqrt(max(0.0, 1.0 - d * d)));
  rest /= max(length(rest), 1.0);
  float cy = cos(turn.y), sy = sin(turn.y), cx = cos(turn.x), sx = sin(turn.x);
  vec3 n = vec3(rest.x * cy + rest.z * sy, rest.y, rest.z * cy - rest.x * sy);
  n = vec3(n.x, n.y * cx - n.z * sx, n.y * sx + n.z * cx);

  // Enamel: the same body as the heart, a little deeper where the word goes
  float fall = clamp(0.5 - 0.5 * (p.y - turn.x * 0.5), 0.0, 1.0);
  vec3 color = mix(vec3(1.0, 0.19, 0.84), vec3(0.94, 0.0, 0.69), smoothstep(0.0, 0.28, fall));
  color = mix(color, vec3(0.855, 0.0, 0.59), smoothstep(0.26, 0.6, fall));
  color = mix(color, vec3(1.0, 0.05, 0.64), smoothstep(0.66, 1.0, fall));
  color = mix(color, vec3(1.0, 0.0, 0.3), smoothstep(0.35, 1.0, d) * smoothstep(0.1, 0.95, -n.x) * 0.7);

  vec3 spot = vec3(p, rest.z);
  vec3 ray = reflect(normalize(spot - vec3(0.0, 0.0, EYE)), n);
  float inner = 1.0 - smoothstep(0.93, 0.985, d);

  // Pink floor
  if (ray.y < -0.02) {
    vec3 hit = spot + ray * ((-ROOM - spot.y) / ray.y);
    float gap = panel(hit.xz, vec2(-run * 1.7, -2.6), vec2(run * 1.5, 1.7), 0.6);
    color = mix(color, vec3(1.0, 0.36, 0.84), (1.0 - smoothstep(-0.5, 0.5, gap)) * 0.7 * inner);
  }
  // Two softboxes on the ceiling
  if (ray.y > 0.02) {
    vec3 hit = spot + ray * ((ROOM - spot.y) / ray.y);
    float left = panel(hit.xz, vec2(-run * 1.12, -0.7), vec2(run * 0.16, 1.9), 0.55);
    float right = panel(hit.xz, vec2(run * 0.36, -0.5), vec2(run * 0.62, 1.5), 0.5);
    lit(color, min(left, right), inner);
  }
  // One window on each side wall
  if (ray.x < -0.02) {
    vec3 hit = spot + ray * ((-run - ROOM - spot.x) / ray.x);
    lit(color, panel(hit.zy, vec2(-1.1, -1.3), vec2(2.3, 3.6), 0.8), inner);
  }
  if (ray.x > 0.02) {
    vec3 hit = spot + ray * ((run + ROOM - spot.x) / ray.x);
    float low = panel(hit.zy, vec2(-1.0, -3.6), vec2(2.1, 0.7), 0.8);
    float high = panel(hit.zy, vec2(-1.1, 1.9), vec2(-0.1, 3.4), 0.4);
    lit(color, min(low, high), inner);
  }

  // Pale refraction along the silhouette
  color = mix(color, vec3(1.0, 0.54, 0.89), pow(1.0 - rest.z, 3.0) * 0.75);
  color = mix(color, vec3(1.0, 0.77, 0.96), smoothstep(1.0 - pixel * 3.5, 1.0 - pixel, d) * 0.8);
  result = vec4(color * cover, cover);
}`;

function buildProgram(gl) {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

// Returns turn(x, y), which takes the angle of the padlock in radians.
export function mountGloss(button) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
  const program = gl && buildProgram(gl);
  if (!program) return () => {};

  canvas.className = 'gloss';
  canvas.setAttribute('aria-hidden', 'true');
  button.prepend(canvas);

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size');
  const turned = gl.getUniformLocation(program, 'turn');

  let x = 0;
  let y = 0;
  function draw() {
    if (!canvas.width || !button.classList.contains('has-gloss')) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform2f(turned, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  new ResizeObserver(() => {
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * density);
    const height = Math.round(canvas.clientHeight * density);
    if (!width || !height) return;
    canvas.width = width;
    canvas.height = height;
    button.classList.add('has-gloss');
    draw();
  }).observe(canvas);

  canvas.addEventListener('webglcontextlost', () => {
    button.classList.remove('has-gloss');
    canvas.remove();
  });

  return (nextX, nextY) => {
    if (Math.abs(nextX - x) + Math.abs(nextY - y) < 0.0008) return;
    x = nextX;
    y = nextY;
    draw();
  };
}
