import * as THREE from '../../../assets/librerias/three.module.min.js';
import { gather, joined, outlined, repeated, rounded, slab, TAU, turned } from './lobby-kit.js';
import { board } from './lobby-paint.js';

const FACE = 0.1;
const SEAM = -0.02;
const OUTER = [
  [0, 0.4103], [0.11, 0.4092], [0.215, 0.4065], [0.322, 0.4022], [0.3935, 0.39], [0.4627, 0.3702], [0.5239, 0.3349],
  [0.5715, 0.2834], [0.601, 0.2206], [0.6165, 0.1511], [0.626, 0.0793], [0.6322, 0.0066], [0.6354, -0.0663],
  [0.6364, -0.1394], [0.6366, -0.2125], [0.6335, -0.2848], [0.6245, -0.3525], [0.6075, -0.3995], [0.5795, -0.4405], [0.5465, -0.467],
  [0.5062, -0.486], [0.494, -0.488], [0.4819, -0.4854],
];
const INNER = [
  [0, -0.232], [0.11, -0.232], [0.215, -0.233], [0.263, -0.236], [0.297, -0.2415], [0.327, -0.2545], [0.35, -0.2775],
  [0.392, -0.331], [0.43, -0.3935], [0.452, -0.441], [0.4644, -0.4686], [0.4716, -0.4786], [0.4819, -0.4854],
];
const SPINE = [[0, 0.09], [0.16, 0.09], [0.32, 0.066], [0.425, -0.02], [0.485, -0.16], [0.502, -0.27], [0.507, -0.365]];

const LEFT = [-0.378, 0.16];
const RIGHT = [0.1785, -0.044];
const CROSS = [-0.18, -0.051];
const LETTERS = [[0.378, 0.253], [0.283, 0.159], [0.474, 0.159], [0.378, 0.065]];
const SMALL = [[-0.1, 0.159], [0, 0.159], [0.1, 0.159]];
const SHARE = [0, 0.0615];
const PROFILE = [0, -0.1625];
const LOGO = [0, 0.28];
const LIGHTS = [[0, -0.025], [0, -0.05], [0, -0.075]];
const DISH = { from: 0.092, to: 0.149, depth: 0.036, bowl: 0.132, sink: 0.019 };
const ARM = { long: 0.1005, wide: 0.0305 };

const fall = (x, y) => 0.045 * (x / 0.62) ** 2 + 0.85 * Math.max(0, -0.16 - y) ** 2;
const dent = (x, y) => {
  const side = [LEFT, RIGHT].reduce((sum, [a, b]) => {
    const part = THREE.MathUtils.smoothstep(Math.hypot(x - a, y - b), DISH.from, DISH.to);
    return sum + DISH.depth * (1 - part);
  }, 0);
  const far = Math.hypot(x - CROSS[0], y - CROSS[1]) / DISH.bowl;
  return side + (far < 1 ? DISH.sink * (1 - far * far) : 0);
};
const on = ([x, y], up = 0) => [x, y, FACE - fall(x, y) + up];
const leaning = ([x, y], up) => {
  const holder = new THREE.Object3D();
  holder.position.set(...on([x, y], up));
  holder.rotation.set(0, (0.09 * x) / 0.62 ** 2, 0);
  return holder;
};

const mirrored = (points) => [...points.slice(1).map(([x, y]) => [-x, y]).reverse(), ...points];
const COLUMNS = 116;
function curveOf(points, count) {
  const curve = new THREE.SplineCurve(mirrored(points).map((point) => new THREE.Vector2(...point)));
  curve.arcLengthDivisions = 600;
  return Array.from({ length: count + 1 }, (_, i) => curve.getPointAt(i / count - (0.72 * Math.sin((i * TAU) / count)) / TAU));
}

function createShell() {
  const outer = curveOf(OUTER, COLUMNS);
  const inner = curveOf(INNER, COLUMNS);
  const spine = curveOf(SPINE, COLUMNS);
  const edge = [
    ...outer.map((point, i) => [point, spine[i]]),
    ...inner.slice(1, -1).map((point, i) => [point, spine[i + 1]]).reverse(),
  ];
  const total = edge.length;
  const columnOf = (i) => (i <= COLUMNS ? i : 2 * COLUMNS - i);

  function half({ rings, side, reach, height, power, hollow }) {
    const places = [];
    for (let ring = 0; ring <= rings; ring += 1) {
      const part = (ring / rings) ** 1.75;
      edge.forEach(([from, to]) => {
        const long = from.distanceTo(to);
        const across = Math.min(1, (part * long) / Math.min(reach, long * 0.98));
        const round = (1 - (1 - across) ** power) ** (1 / power);
        const [x, y] = [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part];
        places.push(x, y, SEAM + side * height(x, y) * round - fall(x, y));
      });
    }
    const index = [];
    const at = (ring, i) => (ring === rings ? columnOf(i % total) : i % total) + ring * total;
    for (let ring = 0; ring < rings; ring += 1) {
      for (let i = 0; i < total; i += 1) {
        const [a, b, c, d] = [at(ring, i), at(ring, i + 1), at(ring + 1, i), at(ring + 1, i + 1)];
        const faces = c === d ? [a, b, c] : [a, b, c, b, d, c];
        if (side > 0) faces.reverse();
        index.push(...faces);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    if (hollow) {
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count; i += 1) position.setZ(i, position.getZ(i) - dent(position.getX(i), position.getY(i)));
    }
    return geometry;
  }

  const front = half({ rings: 18, side: 1, reach: 0.118, height: () => FACE - SEAM, power: 2.35, hollow: true });
  const back = half({
    rings: 9,
    side: -1,
    reach: 0.135,
    height: (x, y) => (0.125 + 0.2 * THREE.MathUtils.smoothstep(Math.abs(x), 0.22, 0.46) * THREE.MathUtils.smoothstep(-y, -0.25, 0.15)) * (1 - 0.92 * THREE.MathUtils.smoothstep(-y, 0.3, 0.515)),
    power: 3.8,
  });

  return { front, back };
}

const vec = (point) => `vec2(${point.map((value) => value.toFixed(5)).join(', ')})`;
const list = (points) => `vec2[${points.length}](${points.map(vec).join(', ')})`;
const GRAIN = `
  float joint(vec3 spot) {
    float low = max(0.0, -0.16 - spot.y);
    float away = spot.z - ${SEAM.toFixed(3)} + ${(0.045 / 0.62 ** 2).toFixed(5)} * spot.x * spot.x + 0.85 * low * low;
    float span = max(fwidth(away), 0.0001);
    return 1.0 - 0.94 * clamp(0.0042 / span, 0.0, 1.0) * (1.0 - smoothstep(0.0028, 0.0046 + span, abs(away)));
  }
  float speck(vec2 p) {
    p = fract(p * vec2(0.1031, 0.1030));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x);
  }
  vec2 grain(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    vec2 slope = 6.0 * f * (1.0 - f);
    float a = speck(i);
    float b = speck(i + vec2(1.0, 0.0));
    float c = speck(i + vec2(0.0, 1.0));
    float d = speck(i + 1.0);
    return slope * vec2(mix(b - a, d - c, u.y), mix(c - a, d - b, u.x));
  }`;

function detail(material, { name, uniforms = {}, common, relief, cover }) {
  material.customProgramCacheKey = () => name;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nvarying vec3 vFacing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;\nvFacing = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSpot;
        varying vec3 vFacing;
        uniform mat3 normalMatrix;
        ${GRAIN}
        ${common}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 bent = vec3(0.0);
        ${relief}
        normal = normalize(normal - normalize(normalMatrix * vec3(1.0, 0.0, 0.0)) * bent.x - normalize(normalMatrix * vec3(0.0, 1.0, 0.0)) * bent.y - normalize(normalMatrix * vec3(0.0, 0.0, 1.0)) * bent.z);`)
      .replace('#include <opaque_fragment>', `${cover}\n#include <opaque_fragment>`);
  };
  return material;
}

function createPlastic(kit, glow) {
  return detail(kit.metal({ color: '#131216', metalness: 0, roughness: 0.43, envMapIntensity: 0.26 }), {
    name: 'pad-plastic',
    uniforms: { glow },
    common: `
      uniform float glow;
      const vec2 sticks[2] = ${list([LEFT, RIGHT])};
      const vec2 letters[4] = ${list(LETTERS)};
      const vec2 small[3] = ${list(SMALL)};
      const vec2 lights[3] = ${list(LIGHTS)};
      const vec2 pills[2] = ${list([SHARE, PROFILE])};
      const vec2 bowl = ${vec(CROSS)};
      const vec2 logo = ${vec(LOGO)};
      float block(vec2 p, vec2 size, float corner) {
        vec2 q = abs(p) - size + corner;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
      }`,
    relief: `
      float front = max(vFacing.z, 0.0);
      for (int i = 0; i < 2; i += 1) {
        vec2 away = vSpot.xy - sticks[i];
        float far = length(away);
        float part = clamp((far - ${DISH.from}) / ${(DISH.to - DISH.from).toFixed(4)}, 0.0, 1.0);
        bent.xy += away / max(far, 0.0001) * ${((DISH.depth * 6) / (DISH.to - DISH.from)).toFixed(4)} * part * (1.0 - part) * front;
      }
      vec2 inBowl = vSpot.xy - bowl;
      float bowlEdge = length(inBowl) - ${DISH.bowl};
      float soft = max(fwidth(bowlEdge), 0.0006);
      bent.xy += inBowl * ${((2 * DISH.sink) / DISH.bowl ** 2).toFixed(4)} * (1.0 - smoothstep(-soft, soft, bowlEdge)) * front;
      vec2 fine = vSpot.xy / 0.0027;
      float clear = 1.0 - smoothstep(0.35, 1.3, max(fwidth(fine.x), fwidth(fine.y)));
      bent.xy += (grain(fine) + 0.7 * grain(fine.yx * 0.53 + 7.0).yx) * 0.075 * clear * front;`,
    cover: `
      float gap = 1.0;
      float open = 1.0;
      for (int i = 0; i < 2; i += 1) {
        float far = length(vSpot.xy - sticks[i]);
        gap = min(gap, far - 0.09);
        open *= mix(0.3, 1.0, smoothstep(0.088, 0.152, far));
      }
      for (int i = 0; i < 4; i += 1) gap = min(gap, length(vSpot.xy - letters[i]) - 0.0502);
      for (int i = 0; i < 3; i += 1) {
        gap = min(gap, length(vSpot.xy - small[i]) - 0.0357);
        gap = min(gap, length(vSpot.xy - lights[i]) - 0.0082);
      }
      for (int i = 0; i < 2; i += 1) gap = min(gap, block(vSpot.xy - pills[i], vec2(0.0355, 0.0238), 0.0236));
      vec2 arms = abs(vSpot.xy - bowl);
      gap = min(gap, min(block(arms, vec2(0.1135, 0.0435), 0.012), block(arms, vec2(0.0435, 0.1135), 0.012)));
      float ring = length(vSpot.xy - logo);
      float crisp = max(fwidth(gap), 0.0007);
      open *= mix(0.62, 1.0, smoothstep(0.0, 0.017, gap)) * mix(0.02, 1.0, smoothstep(-crisp, crisp, gap));
      open = mix(1.0, open, step(0.0, vSpot.z + 0.2));
      outgoingLight = outgoingLight * open * joint(vSpot) + vec3(0.36, 0.52, 1.0) * glow * exp(-max(ring - 0.056, 0.0) * 52.0) * step(0.0, gap);`,
  });
}

function createGrip(kit) {
  return detail(kit.metal({ color: '#33292a', metalness: 0, roughness: 0.6, envMapIntensity: 0.3 }), {
    name: 'pad-grip',
    common: '',
    relief: `
      vec2 weave = vec2(vSpot.y + vSpot.z, vSpot.y - vSpot.z) * 92.0;
      float woven = (1.0 - smoothstep(0.4, 1.3, max(fwidth(weave.x), fwidth(weave.y)))) * smoothstep(0.17, 0.27, abs(vSpot.x)) * smoothstep(0.008, 0.02, -vSpot.z - 0.045 * vSpot.x * vSpot.x / 0.3844 - 0.85 * pow(max(0.0, -0.16 - vSpot.y), 2.0));
      vec2 ridge = (abs(fract(weave) - 0.5) - 0.25) * 1.5 * woven;
      bent.yz += vec2(ridge.x + ridge.y, ridge.x - ridge.y);`,
    cover: 'outgoingLight *= joint(vSpot);',
  });
}

const CELL = 256;
const PLACES = {
  Y: [0, 0], X: [1, 0], B: [2, 0], A: [3, 0], view: [0, 1], star: [1, 1], menu: [2, 1], share: [3, 1], cross: [0, 2, 2], logo: [2, 2], profile: [3, 2],
};
function draw(context, [column, row, wide = 1], paint) {
  context.save();
  context.beginPath();
  context.rect(column * CELL, row * CELL, wide * CELL, wide * CELL);
  context.clip();
  context.translate((column + wide / 2) * CELL, (row + wide / 2) * CELL);
  context.scale((wide * CELL) / 2, (-wide * CELL) / 2);
  paint(context);
  context.restore();
}
function trace(context, points, closed = false) {
  context.beginPath();
  points.forEach((point, i) => context[i ? 'lineTo' : 'moveTo'](...point));
  if (closed) context.closePath();
}

const STROKES = {
  Y: ['#d3d046', (c) => {
    trace(c, [[-0.36, 0.58], [0, -0.02], [0.36, 0.58]]);
    c.moveTo(0, 0);
    c.lineTo(0, -0.58);
  }],
  X: ['#55a5d8', (c) => {
    trace(c, [[-0.36, 0.58], [0.39, -0.58]]);
    c.moveTo(0.36, 0.58);
    c.lineTo(-0.39, -0.58);
  }],
  B: ['#d94341', (c) => {
    c.beginPath();
    c.moveTo(-0.29, 0.02);
    c.lineTo(0.06, 0.02);
    c.arc(0.06, 0.27, 0.25, -Math.PI / 2, Math.PI / 2);
    c.lineTo(-0.29, 0.52);
    c.lineTo(-0.29, -0.52);
    c.lineTo(0.08, -0.52);
    c.arc(0.08, -0.25, 0.27, -Math.PI / 2, Math.PI / 2);
  }],
  A: ['#58c63c', (c) => {
    trace(c, [[-0.4, -0.58], [-0.045, 0.52], [0.045, 0.52], [0.4, -0.58]]);
    c.moveTo(-0.27, -0.23);
    c.lineTo(0.27, -0.23);
  }],
};

function engrave(context, name) {
  const lines = (width, paths) => {
    context.lineWidth = width;
    paths.forEach(([points, closed]) => {
      trace(context, points, closed);
      context.stroke();
    });
  };
  context.lineCap = 'square';
  context.lineJoin = 'miter';
  if (name === 'view') {
    lines(0.115, [
      [[[0.12, 0.27], [0.12, 0.44], [-0.45, 0.44], [-0.45, 0.02], [-0.3, 0.02]]],
      [[[-0.12, 0.09], [0.46, 0.09], [0.46, -0.36], [-0.12, -0.36]], true],
    ]);
  }
  if (name === 'star') {
    trace(context, Array.from({ length: 10 }, (_, i) => {
      const reach = i % 2 ? 0.27 : 0.63;
      return [Math.sin((i * TAU) / 10) * reach, Math.cos((i * TAU) / 10) * reach + 0.03];
    }), true);
    context.fill();
  }
  if (name === 'menu') lines(0.105, [0.31, 0, -0.31].map((y) => [[[-0.46, y], [0.46, y]]]));
  if (name === 'share') {
    lines(0.085, [[[[-0.42, 0.1], [-0.42, -0.2], [0.42, -0.2], [0.42, 0.1]]], [[[0, -0.06], [0, 0.22]]]]);
    trace(context, [[-0.19, 0.2], [0, 0.4], [0.19, 0.2]], true);
    context.fill();
  }
  if (name === 'profile') {
    lines(0.075, [[-0.36, 0], [-0.18, 0.17], [-0.18, -0.17], [0, 0], [0.18, 0.17], [0.18, -0.17], [0.36, 0]].map(([x, y]) => [[[x - 0.045, y], [x + 0.045, y]]]));
    trace(context, [[-0.045, -0.2], [0.055, -0.2], [0.055, -0.33], [-0.01, -0.33]], true);
    context.fill();
  }
  if (name === 'cross') {
    [0, 1, 2, 3].forEach((i) => {
      context.save();
      context.rotate((i * TAU) / 4);
      lines(0.021, [[[[0, 0.875], [0.195, 0.495], [-0.195, 0.495]], true]]);
      context.restore();
    });
  }
}

function paintLogo(context) {
  const ring = context.createRadialGradient(0, 0, 0.74, 0, 0, 1);
  [[0, '#7f97c4'], [0.1, '#a9c8f6'], [0.32, '#e2f4ff'], [0.6, '#dcf0ff'], [0.86, '#a5c2ff'], [1, '#7c9cf0']].forEach(([at, color]) => ring.addColorStop(at, color));
  context.fillStyle = '#7c9cf0';
  context.fillRect(-1, -1, 2, 2);
  context.fillStyle = ring;
  context.beginPath();
  context.arc(0, 0, 1, 0, TAU);
  context.fill();
  context.beginPath();
  context.arc(0, 0, 0.775, 0, TAU);
  context.clip();
  const disc = context.createLinearGradient(-0.3, 0.8, 0.3, -0.8);
  disc.addColorStop(0, '#cdd0cb');
  disc.addColorStop(1, '#c0c4be');
  context.fillStyle = disc;
  context.fillRect(-1, -1, 2, 2);
  context.scale(0.775, 0.775);
  context.fillStyle = '#242227';
  context.beginPath();
  context.moveTo(0, 0.71);
  context.bezierCurveTo(0.16, 0.79, 0.3, 0.88, 0.45, 0.89);
  context.bezierCurveTo(0.56, 0.89, 0.72, 0.8, 0.8, 0.72);
  context.bezierCurveTo(0.62, 0.74, 0.46, 0.64, 0.29, 0.49);
  context.bezierCurveTo(0.6, 0.2, 0.86, -0.24, 0.9, -0.62);
  context.lineTo(0.75, -0.8);
  context.bezierCurveTo(0.7, -0.42, 0.34, -0.02, 0, 0.25);
  context.bezierCurveTo(-0.34, -0.02, -0.7, -0.42, -0.75, -0.8);
  context.lineTo(-0.9, -0.62);
  context.bezierCurveTo(-0.86, -0.24, -0.6, 0.2, -0.29, 0.49);
  context.bezierCurveTo(-0.46, 0.64, -0.62, 0.74, -0.8, 0.72);
  context.bezierCurveTo(-0.72, 0.8, -0.56, 0.89, -0.45, 0.89);
  context.bezierCurveTo(-0.3, 0.88, -0.16, 0.79, 0, 0.71);
  context.fill();
}

function paintAtlas() {
  const [colors, over] = board(CELL * 4, CELL * 4, '#060507');
  const [heights, under] = board(CELL * 4, CELL * 4, '#ffffff');
  Object.entries(STROKES).forEach(([name, [color, path]]) => draw(over, PLACES[name], (c) => {
    Object.assign(c, { strokeStyle: color, lineWidth: 0.142, lineJoin: 'miter', lineCap: 'butt' });
    c.scale(0.87, 0.95);
    path(c);
    c.stroke();
  }));
  ['view', 'star', 'menu', 'share', 'profile', 'cross'].forEach((name) => {
    draw(over, PLACES[name], (c) => {
      c.fillStyle = name === 'cross' ? '#151418' : '#242328';
      c.fillRect(-1, -1, 2, 2);
      Object.assign(c, { strokeStyle: '#040405', fillStyle: name === 'star' ? '#070609' : '#040405' });
      engrave(c, name);
    });
    draw(under, PLACES[name], (c) => {
      Object.assign(c, { strokeStyle: '#000', fillStyle: '#000', filter: `blur(${name === 'cross' ? 2 : 3.6}px)` });
      engrave(c, name);
    });
  });
  draw(over, PLACES.logo, paintLogo);
  return { colors, heights };
}

function tiled(geometry, name, halfX, halfY = halfX) {
  const [column, row, wide = 1] = PLACES[name];
  const { position } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  const inside = (value) => THREE.MathUtils.clamp(value, -0.985, 0.985);
  for (let i = 0; i < position.count; i += 1) {
    uv[i * 2] = (column + (wide * (inside(position.getX(i) / halfX) + 1)) / 2) / 4;
    uv[i * 2 + 1] = 1 - (row + (wide * (1 - inside(position.getY(i) / halfY))) / 2) / 4;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

const dome = (radius, rise, wall, segments = 40) => {
  const curve = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 0.5;
    return [Math.sin(angle) ** 0.86 * radius, wall + rise * Math.cos(angle) ** 0.9];
  });
  return turned([...curve, [radius, 0]], segments);
};

function crossShape(long, wide, corner) {
  const shape = new THREE.Shape();
  const points = [
    [wide, long], [wide, wide], [long, wide], [long, -wide], [wide, -wide], [wide, -long],
    [-wide, -long], [-wide, -wide], [-long, -wide], [-long, wide], [-wide, wide], [-wide, long],
  ].map((point) => new THREE.Vector2(...point));
  points.forEach((point, i) => {
    const before = points[(i + 11) % 12].clone().sub(point).setLength(corner).add(point);
    const after = points[(i + 1) % 12].clone().sub(point).setLength(corner).add(point);
    if (i) shape.lineTo(before.x, before.y);
    else shape.moveTo(before.x, before.y);
    shape.quadraticCurveTo(point.x, point.y, after.x, after.y);
  });
  shape.closePath();
  return shape;
}

const BUMPER = [
  [0.322, 0.28], [0.322, 0.411], [0.3245, 0.4215], [0.332, 0.4265], [0.35, 0.426], [0.385, 0.4215], [0.425, 0.4115], [0.462, 0.398],
  [0.49, 0.3835], [0.4975, 0.376], [0.499, 0.366], [0.499, 0.28],
];

export const padUnit = (width, height) => Math.min(height * 0.62, width * 0.68, 520);

const once = (make) => {
  let made;
  return () => {
    made ??= make();
    return made;
  };
};
const shell = once(createShell);
const atlas = once(paintAtlas);
const bumperOf = () => slab(outlined(BUMPER), 0.07, 0.013, { segments: 5, curve: 4 });
const triggerOf = () => slab(rounded(0.17, 0.16, 0.05), 0.07, 0.03, { segments: 6, curve: 8 });
const pillOf = () => slab(rounded(0.0645, 0.0412, 0.0205), 0.008, 0.005, { segments: 5, curve: 12 });
function armsOf() {
  const hole = new THREE.Path();
  hole.setFromPoints(Array.from({ length: 44 }, (_, i) => new THREE.Vector2(Math.cos((i * TAU) / 44) * 0.031, -Math.sin((i * TAU) / 44) * 0.031)));
  const arms = crossShape(ARM.long, ARM.wide, 0.0055);
  arms.holes.push(hole);
  return slab(arms, 0.0096, 0.0054, { segments: 6, curve: 10 });
}
export const padPieces = [shell, atlas, bumperOf, triggerOf, pillOf, armsOf];

export function createPad(kit) {
  const thing = gather('juegos', [1.3, 0.96]);
  const { add, root } = thing;
  const glow = { value: 0.1 };
  const plastic = createPlastic(kit, glow);
  const { front, back } = shell();
  add(front, plastic);
  add(back, createGrip(kit));

  const satin = kit.metal({ color: '#0f0e12', metalness: 0, roughness: 0.46, envMapIntensity: 0.24 });
  const bumper = bumperOf().translate(0, 0, -0.048);
  const trigger = triggerOf().rotateX(0.42).translate(0.415, 0.3, -0.165);
  const flipped = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -0.096);
  add(joined([[bumper], [bumper, flipped]]), satin);
  const lip = new THREE.TorusGeometry(0.0915, 0.0026, 6, 48);
  add(joined([[repeated(trigger, [[0, 0], [-0.83, 0]])], [repeated(lip, [LEFT, RIGHT].map((place) => on(place, -DISH.depth)))]]), satin);

  const { colors, heights } = atlas();
  const map = kit.toTexture(colors);
  const relief = { map, bumpMap: kit.toTexture(heights, false) };
  const matt = kit.metal({ color: '#ffffff', metalness: 0, roughness: 0.36, envMapIntensity: 0.26, bumpScale: 1.7, ...relief });

  const glass = kit.shiny({ color: '#ffffff', map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.24 });
  const buttons = ['Y', 'X', 'B', 'A'].map((name, i) => {
    const holder = leaning(LETTERS[i], -0.006);
    root.add(holder);
    return add(tiled(dome(0.047, 0.021, 0.014, 48), name, 0.047), glass, { parent: holder });
  });

  const pill = pillOf();
  add(joined([
    ...['view', 'star', 'menu'].map((name, i) => [tiled(dome(0.033, 0.009, 0.01), name, 0.033), on(SMALL[i], -0.003)]),
    ...[['share', SHARE], ['profile', PROFILE]].map(([name, place]) => [tiled(pill.clone(), name, 0.033), on(place)]),
  ]), matt);
  add(repeated(dome(0.0066, 0.0012, 0.001, 16), LIGHTS.map((place) => on(place, -0.0008))), kit.shiny({ color: '#33353f', roughness: 0.35, envMapIntensity: 0.6 }), { casts: false });

  const lamp = new THREE.MeshBasicMaterial({ map });
  add(tiled(dome(0.0565, 0.005, 0.003, 56), 'logo', 0.0565), lamp, { at: on(LOGO), casts: false });

  const arrows = new THREE.Object3D();
  arrows.position.set(...on(CROSS, 0.004));
  root.add(arrows);
  add(tiled(armsOf(), 'cross', ARM.long), matt, { parent: arrows });
  const dimple = turned([[0, -0.021], [0.0105, -0.02], [0.02, -0.0164], [0.0275, -0.01], [0.0322, -0.0026], [0.034, 0.0018], [0.0355, 0.0034], [0.0385, 0.0034]], 44);
  add(dimple, kit.metal({ color: '#151418', metalness: 0, roughness: 0.32, envMapIntensity: 0.4 }), { parent: arrows, at: [0, 0, 0.0062], casts: false });

  const rubber = kit.shiny({ color: '#7fae0a', roughness: 0.56, clearcoat: 0.2, clearcoatRoughness: 0.42, envMapIntensity: 0.28 });
  const profile = [
    [0, -0.0135], [0.02, -0.0128], [0.038, -0.0102], [0.05, -0.0062], [0.0575, -0.0018], [0.0625, 0.0012], [0.069, 0.0026], [0.077, 0.0021],
    [0.085, -0.0006], [0.0915, -0.0058], [0.0962, -0.0132], [0.0982, -0.0218], [0.0975, -0.0305], [0.0938, -0.0368], [0.088, -0.0392], [0.07, -0.0392],
  ];
  const cap = turned(new THREE.SplineCurve(profile.map((point) => new THREE.Vector2(...point))).getPoints(26).map(({ x, y }) => [x, y]), 60);
  const bump = new THREE.SphereGeometry(0.0072, 10, 4, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const dark = kit.metal({ color: '#0c0b0d', metalness: 0, roughness: 0.4, envMapIntensity: 0.3 });
  const stem = turned([[0.086, -0.0385], [0.084, -0.046], [0.05, -0.052], [0.036, -0.066], [0.035, -0.1], [0.052, -0.118], [0.072, -0.139], [0.082, -0.165]], 44);
  const sticks = [[LEFT, 0.454], [RIGHT, 0.222]].map(([place, start]) => {
    const stick = new THREE.Object3D();
    stick.position.set(...on(place, -0.012));
    const top = new THREE.Object3D();
    top.position.z = 0.152;
    stick.add(top);
    const dots = Array.from({ length: 8 }, (_, i) => {
      const angle = start + (i * TAU) / 8;
      return [Math.cos(angle) * 0.0712, Math.sin(angle) * 0.0712, 0.0008];
    });
    add(joined([[cap], [repeated(bump, dots)]]), rubber, { parent: top });
    add(stem, dark, { parent: top });
    root.add(stick);
    return stick;
  });

  const rest = buttons.map((button) => button.position.z);
  thing.live = (time, level) => {
    sticks.forEach((stick, i) => {
      stick.rotation.set(Math.sin(time * 4 + i * 2) * 0.17 * level, Math.cos(time * 4 + i * 2) * 0.17 * level, 0);
    });
    buttons.forEach((button, i) => {
      button.position.z = rest[i] - 0.013 * level * Math.max(0, Math.sin(time * 6 - i * 1.57)) ** 4;
    });
    arrows.rotation.set(Math.sin(time * 5) * 0.05 * level, Math.cos(time * 3.1) * 0.05 * level, 0);
    const pulse = level * (0.5 + 0.5 * Math.sin(time * 5.2));
    lamp.color.setScalar(1 + pulse * 0.16);
    glow.value = 0.1 + pulse * 0.4;
    root.rotation.z += Math.sin(time * 5.2) * 0.03 * level;
  };
  return thing;
}
