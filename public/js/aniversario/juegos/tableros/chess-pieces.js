import { ball, ringPart, TAU, THREE } from '../base/table-set.js';
import { slab } from '../../lobby/lobby-kit.js';
import { FINE } from '../../comun/sharpness.js';
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK } from './rules-chess.js';

const [SIDES, RINGS] = FINE > 2048 ? [72, 108] : [48, 80];
const LEAN = 0.2;
const near = (value, center, width) => Math.exp(-(((value - center) / width) ** 2));
const mix = (from, to, part) => from + (to - from) * part;
const step = (from, to, value) => {
  const part = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return part * part * (3 - 2 * part);
};

function shadeOf(profile) {
  return profile.map(({ x, y }, i) => {
    const [before, after] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const [outX, outY] = [(after.y - before.y) / length, (before.x - after.x) / length];
    let hidden = 0;
    for (let k = 1; k < profile.length; k += 1) {
      const [one, other] = [profile[k - 1], profile[k]];
      const [awayX, awayY] = [(one.x + other.x) / 2 - x, (one.y + other.y) / 2 - y];
      const away = Math.hypot(awayX, awayY);
      if (away < 0.004) continue;
      const ahead = (awayX * outX + awayY * outY) / away;
      if (ahead > 0.05) hidden += (ahead * Math.hypot(other.x - one.x, other.y - one.y)) / (away + 0.02);
    }
    return Math.max(0.2, 1 - hidden * 0.36) * mix(0.62, 1, step(0, 0.09, y));
  });
}

function paint(geometry, shade) {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const value = typeof shade === 'function' ? shade(position.getX(i), position.getY(i), position.getZ(i)) : shade;
    colors.fill(value, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function outlineOf(draw) {
  const path = new THREE.Path();
  draw(path);
  return path.getPoints(6).filter((point, i, all) => !i || point.distanceTo(all[i - 1]) > 1e-4);
}

function woven(rows, spotOf) {
  const [spots, colors, faces] = [[], [], []];
  for (let i = 0; i < rows; i += 1) {
    for (let k = 0; k <= SIDES; k += 1) {
      const [x, y, z, shade] = spotOf(i, (k / SIDES) * TAU);
      spots.push(x, y, z);
      colors.push(shade, shade, shade);
      if (!i || !k) continue;
      const at = i * (SIDES + 1) + k;
      const below = at - SIDES - 1;
      faces.push(below - 1, below, at, below - 1, at, at - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const { normal } = geometry.attributes;
  for (let first = 0; first < normal.count; first += SIDES + 1) {
    const last = first + SIDES;
    const sum = [0, 1, 2].map((k) => normal.array[first * 3 + k] + normal.array[last * 3 + k]);
    const length = Math.hypot(...sum) || 1;
    [first, last].forEach((some) => normal.setXYZ(some, ...sum.map((value) => value / length)));
  }
  return geometry;
}

function turned(draw, carve = (radius, height, turn, shade) => [radius, height, shade]) {
  const profile = outlineOf(draw);
  const shades = shadeOf(profile);
  return woven(profile.length, (i, turn) => {
    const [radius, height, shade] = carve(Math.max(1e-4, profile[i].x), profile[i].y, turn, shades[i]);
    return [Math.cos(turn) * radius, Math.sin(turn) * radius, height, shade];
  });
}

function united(parts) {
  const all = { position: [], normal: [], color: [] };
  parts.forEach((part) => {
    const plain = part.index ? part.toNonIndexed() : part;
    Object.keys(all).forEach((name) => all[name].push(plain.attributes[name].array));
  });
  const geometry = new THREE.BufferGeometry();
  Object.entries(all).forEach(([name, arrays]) => {
    const whole = new Float32Array(arrays.reduce((sum, { length }) => sum + length, 0));
    let from = 0;
    arrays.forEach((array) => {
      whole.set(array, from);
      from += array.length;
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(whole, 3));
  });
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) position.setY(i, position.getY(i) + position.getZ(i) * LEAN);
  return geometry;
}

function foot(path, wide, waist, height) {
  path.moveTo(0, 0);
  path.lineTo(wide - 0.018, 0);
  path.quadraticCurveTo(wide, 0, wide, 0.02);
  path.lineTo(wide, 0.062);
  path.quadraticCurveTo(wide, 0.084, wide - 0.022, 0.087);
  path.lineTo(wide * 0.9, 0.09);
  path.bezierCurveTo(wide * 0.985, 0.1, wide * 0.97, 0.155, wide * 0.86, 0.162);
  path.lineTo(wide * 0.8, 0.165);
  path.bezierCurveTo(wide * 0.72, 0.24, waist + 0.02, 0.26, waist, height);
}
function collar(path, waist, wide, at, thick = 0.042) {
  path.lineTo(waist, at);
  path.lineTo(wide - thick / 2, at + 0.006);
  path.bezierCurveTo(wide + 0.012, at + 0.006, wide + 0.012, at + thick, wide - thick / 2, at + thick);
}

function pawn() {
  return [turned((path) => {
    foot(path, 0.295, 0.102, 0.34);
    collar(path, 0.102, 0.19, 0.36, 0.045);
    path.lineTo(0.11, 0.412);
    path.absarc(0, 0.555, 0.172, -0.86, Math.PI / 2, false);
  })];
}

function rook() {
  const battlements = Array.from({ length: 6 }, (_, i) => paint(
    ringPart(0.186, 0.296, ((i + 0.5) / 6) * TAU + 0.17, ((i + 1.5) / 6) * TAU - 0.17, 0.13, 0.815),
    (x, y, z) => mix(0.5, 1, step(0.75, 0.84, z)) * (Math.hypot(x, y) < 0.2 ? 0.72 : 1),
  ));
  return [turned((path) => {
    foot(path, 0.345, 0.205, 0.48);
    collar(path, 0.198, 0.262, 0.54, 0.04);
    path.lineTo(0.225, 0.585);
    path.quadraticCurveTo(0.23, 0.63, 0.292, 0.65);
    path.quadraticCurveTo(0.302, 0.655, 0.302, 0.668);
    path.lineTo(0.302, 0.765);
    path.quadraticCurveTo(0.302, 0.775, 0.29, 0.775);
    path.lineTo(0.196, 0.775);
    path.quadraticCurveTo(0.186, 0.775, 0.186, 0.765);
    path.lineTo(0.186, 0.66);
    path.lineTo(0, 0.655);
  }), ...battlements];
}

function miter() {
  const outline = outlineOf((path) => {
    path.moveTo(0.122, 0.645);
    path.bezierCurveTo(0.212, 0.69, 0.25, 0.79, 0.2, 0.895);
    path.bezierCurveTo(0.165, 0.965, 0.09, 1.02, 0.034, 1.056);
  });
  const radiusAt = (height) => {
    const i = Math.max(1, outline.findIndex(({ y }) => y >= height));
    const [one, other] = [outline[i - 1], outline[i]];
    return mix(one.x, other.x, Math.min(1, Math.max(0, (height - one.y) / (other.y - one.y))));
  };
  const [low, high, slot, half] = [0.645, 1.056, 0.868, 0.021];
  const inside = [-1, -0.98, -0.5, 0, 0.5, 0.98, 1].map((part) => [slot + part * half, Math.abs(part) < 0.99]);
  const spread = (from, to, count) => Array.from({ length: count }, (_, i) => [mix(from, to, i / (count - 1)), false]);
  const rows = [...spread(low, slot - half - 0.004, 16), ...inside, ...spread(slot + half + 0.004, high, 14)];
  const facing = -0.62;
  return woven(rows.length, (i, turn) => {
    const [middle, isCut] = rows[i];
    const lean = Math.cos(turn - facing) * Math.sin(((middle - low) / (high - low)) * Math.PI) * 0.108;
    const height = middle + lean;
    let radius = radiusAt(height);
    const across = Math.cos(turn - facing) * radius;
    const isDeep = isCut && across > -0.012;
    if (isDeep) radius = Math.min(radius, Math.hypot(Math.sin(turn - facing) * radius, -0.012));
    return [Math.cos(turn) * radius, Math.sin(turn) * radius, height, isDeep ? 0 : mix(0.6, 1, step(low, low + 0.08, height))];
  });
}

function bishop() {
  return [turned((path) => {
    foot(path, 0.33, 0.108, 0.5);
    collar(path, 0.105, 0.212, 0.54, 0.045);
    collar(path, 0.13, 0.168, 0.605, 0.034);
    path.lineTo(0.11, 0.65);
  }), miter(), paint(ball(0.06, [0, 0, 1.096], 22), (x, y, z) => mix(0.6, 1, step(1.05, 1.09, z)))];
}

function crown(count, radius, height, size) {
  return Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * TAU;
    return paint(ball(size, [Math.cos(turn) * radius, Math.sin(turn) * radius, height], 18), (x, y, z) => mix(0.6, 1, step(height - size, height, z)));
  });
}

function queen() {
  const points = 8;
  return [turned((path) => {
    foot(path, 0.37, 0.122, 0.62);
    collar(path, 0.118, 0.236, 0.665, 0.048);
    collar(path, 0.14, 0.182, 0.735, 0.036);
    path.lineTo(0.13, 0.79);
    path.bezierCurveTo(0.14, 0.9, 0.2, 0.98, 0.282, 1.06);
    path.lineTo(0.262, 1.072);
    path.bezierCurveTo(0.22, 1.02, 0.2, 1, 0.172, 0.99);
    path.bezierCurveTo(0.165, 1.07, 0.1, 1.115, 0.05, 1.125);
    path.lineTo(0.04, 1.13);
    path.absarc(0, 1.175, 0.066, -0.9, Math.PI / 2, false);
  }, (radius, height, turn, shade) => {
    const isRim = step(0.93, 1.06, height) * step(0.2, 0.265, radius);
    const wave = 0.5 - 0.5 * Math.cos(turn * points);
    return [radius * (1 - isRim * wave * 0.1), height - isRim * wave * 0.062, shade * mix(1, 0.74, isRim * wave)];
  }), ...crown(points, 0.272, 1.085, 0.043)];
}

function king() {
  const cross = new THREE.Shape();
  const [arm, tip, neck] = [0.165, 0.074, 0.033];
  const corners = [[neck, neck], [tip, arm], [-tip, arm], [-neck, neck], [-arm, tip], [-arm, -tip], [-neck, -neck], [-tip * 0.9, -arm], [tip * 0.9, -arm], [neck, -neck], [arm, -tip], [arm, tip]];
  corners.forEach((corner, i) => cross[i ? 'lineTo' : 'moveTo'](...corner));
  cross.closePath();
  return [turned((path) => {
    foot(path, 0.385, 0.132, 0.68);
    collar(path, 0.128, 0.246, 0.735, 0.05);
    collar(path, 0.15, 0.194, 0.808, 0.038);
    path.lineTo(0.142, 0.865);
    path.bezierCurveTo(0.15, 0.97, 0.2, 1.03, 0.25, 1.1);
    path.quadraticCurveTo(0.262, 1.122, 0.24, 1.132);
    path.lineTo(0.2, 1.138);
    path.bezierCurveTo(0.19, 1.2, 0.1, 1.232, 0.05, 1.24);
    path.lineTo(0, 1.245);
  }, (radius, height, turn, shade) => {
    const isCup = step(0.9, 1, height) * (1 - step(1.09, 1.12, height));
    const flute = (0.5 - 0.5 * Math.cos(turn * 10)) ** 3;
    return [radius * (1 - isCup * flute * 0.07), height, shade * mix(1, 0.66, isCup * flute) * mix(1, 0.6, step(1.125, 1.15, height))];
  }), paint(slab(cross, 0.085, 0.02, { segments: 4, curve: 4 }).rotateX(Math.PI / 2 - 0.42).translate(0, 0.02, 1.385), (x, y, z) => mix(0.5, 1, step(1.23, 1.32, z)))];
}

const PAIRS = [
  [0.205, 0.2, -0.205, 0.2, 0.2],
  [0.232, 0.31, -0.212, 0.29, 0.178],
  [0.25, 0.44, -0.182, 0.38, 0.158],
  [0.242, 0.57, -0.128, 0.465, 0.146],
  [0.206, 0.69, -0.078, 0.53, 0.14],
  [0.14, 0.8, -0.05, 0.58, 0.138],
  [0.05, 0.876, -0.052, 0.59, 0.136],
  [-0.05, 0.875, -0.086, 0.568, 0.132],
  [-0.132, 0.822, -0.142, 0.532, 0.12],
  [-0.208, 0.742, -0.2, 0.502, 0.1],
  [-0.284, 0.66, -0.262, 0.478, 0.087],
  [-0.348, 0.594, -0.32, 0.466, 0.081],
  [-0.386, 0.538, -0.362, 0.482, 0.058],
];
function pairAt(part) {
  const at = part * (PAIRS.length - 1);
  const i = Math.min(PAIRS.length - 2, Math.floor(at));
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => PAIRS[Math.min(PAIRS.length - 1, Math.max(0, i + k))]);
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
}
const toLine = (x, z, [ax, az], [bx, bz]) => {
  const [wide, tall] = [bx - ax, bz - az];
  const part = Math.min(1, Math.max(0, ((x - ax) * wide + (z - az) * tall) / (wide * wide + tall * tall)));
  return Math.hypot(x - ax - wide * part, z - az - tall * part);
};

function horse() {
  return woven(RINGS + 1, (i, turn) => {
    const part = i / RINGS;
    const tip = part > 0.965 ? Math.sqrt(Math.max(0, 1 - ((part - 0.965) / 0.035) ** 2)) : 1;
    const [backX, backZ, frontX, frontZ, thick] = pairAt(part);
    const round = (value) => Math.sign(value) * Math.abs(value) ** 0.86;
    const isMane = step(0.5, 0.82, Math.cos(turn)) * step(0.02, 0.1, part) * (1 - step(0.5, 0.57, part));
    const lock = (part * 13) % 1;
    const along = round(Math.cos(turn)) + isMane * (0.1 + 0.2 * lock) * step(0.86, 1, Math.cos(turn));
    const x = (backX + frontX) / 2 + ((backX - frontX) / 2) * along * tip;
    const z = (backZ + frontZ) / 2 + ((backZ - frontZ) / 2) * along * tip;
    const side = Math.abs(Math.sin(turn));
    const groove = isMane * near((part * 13 + (1 - Math.cos(turn)) * 2.6) % 1, 0.5, 0.17);
    const cheek = near(x, -0.075, 0.09) * near(z, 0.665, 0.085) * side;
    const socket = near(x, -0.135, 0.035) * near(z, 0.735, 0.03) * side;
    const mouth = near(toLine(x, z, [-0.385, 0.524], [-0.262, 0.536]), 0, 0.011) * step(0.3, 0.6, side);
    const nose = near(x, -0.334, 0.03) * near(z, 0.575, 0.024) * side;
    const jaw = near(x, -0.03, 0.05) * near(z, 0.62, 0.05) * side;
    const throat = near(x, -0.1, 0.09) * near(z, 0.47, 0.08);
    const y = round(Math.sin(turn)) * thick * tip * (1 + cheek * 0.16 - socket * 0.2 - groove * 0.14 - mouth * 0.2 + nose * 0.14);
    const shade = (1 - groove * 0.72) * (1 - mouth * 0.86) * (1 - socket * 0.6) * (1 - throat * 0.42) * (1 - jaw * 0.2) * mix(0.5, 1, step(0.2, 0.3, z));
    return [x, y, z, Math.max(0.12, shade)];
  });
}

function knight(body) {
  const both = [-1, 1];
  const ear = (side) => {
    const shape = new THREE.ConeGeometry(0.056, 0.15, 20, 6).rotateX(Math.PI / 2).scale(1, 0.62, 1).rotateY(-0.16).rotateX(side * -0.2);
    return paint(shape.translate(-0.002, side * 0.066, 0.94), (x, y, z) => mix(0.62, 1, step(0.86, 0.95, z)));
  };
  return [
    turned((path) => {
      foot(path, 0.345, 0.25, 0.205);
      path.lineTo(0.246, 0.222);
      path.quadraticCurveTo(0.24, 0.238, 0.22, 0.24);
      path.lineTo(0, 0.24);
    }),
    body,
    ...both.map(ear),
    ...both.map((side) => paint(ball(0.029, [-0.135, side * 0.097, 0.735], 18), 0.3)),
    ...both.map((side) => paint(ball(0.017, [-0.345, side * 0.074, 0.574], 14), 0.14)),
  ];
}

const MODELS = { [PAWN]: pawn, [KNIGHT]: knight, [BISHOP]: bishop, [ROOK]: rook, [QUEEN]: queen, [KING]: king };
export const TALL = { [PAWN]: 0.73, [ROOK]: 0.88, [KNIGHT]: 1.02, [BISHOP]: 1.15, [QUEEN]: 1.24, [KING]: 1.52 };
export const LEANING = LEAN;
const bodyOf = (stage) => stage.model('chess-horse', horse);
export const modelOf = (stage, kind) => stage.model(`chess-${kind}`, () => united(MODELS[kind](kind === KNIGHT ? bodyOf(stage) : undefined)));
export const modelPieces = [bodyOf, ...Object.keys(MODELS).map((kind) => (stage) => modelOf(stage, Number(kind)))];

function carved(material, { edge, glow, deep }) {
  const [rim, haze, pit] = [{ value: new THREE.Color(edge) }, { value: glow }, { value: new THREE.Color(deep) }];
  material.vertexColors = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { rim, haze, pit });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rim;\nuniform float haze;\nuniform vec3 pit;')
      .replace('#include <color_fragment>', '')
      .replace('#include <opaque_fragment>', `float facing = saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight = mix(outgoingLight, rim, haze * pow(1.0 - facing, 2.4));
        outgoingLight *= mix(pit, vec3(1.0), vColor.r);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'carved';
  return material;
}

export function pieceCoats(stage) {
  const { envMap } = stage.coats.ivory;
  const make = ({ edge, glow, deep, ...options }) => stage.keep(carved(stage.kit.shiny({ envMap, ...options }), { edge, glow, deep }));
  return [
    make({ color: '#e6dfd8', emissive: '#fff6f0', emissiveIntensity: 0.33, edge: '#9c8a97', glow: 0.5, deep: '#5a4a54', roughness: 0.42, envMapIntensity: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.24 }),
    make({ color: '#1d1a20', edge: '#9d90a6', glow: 0.5, deep: '#1c1a1e', roughness: 0.34, envMapIntensity: 0.85, clearcoat: 0.9, clearcoatRoughness: 0.14 }),
  ];
}
