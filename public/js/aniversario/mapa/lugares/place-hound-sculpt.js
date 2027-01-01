import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, ring, TAU } from '../aventura/shapes.js';

export const JOINTS = {
  hips: [null, [0, 0.188, -0.105]],
  chest: ['hips', [0, 0.184, 0.02]],
  neck: ['chest', [0, 0.214, 0.1]],
  head: ['neck', [0, 0.3, 0.152]],
  jaw: ['head', [0, 0.302, 0.188]],
  tongue: ['jaw', [0, 0.3025, 0.212]],
  lick: ['tongue', [0, 0.3025, 0.231]],
  lidL: ['head'],
  lidR: ['head'],
  earL: ['head', [0.0325, 0.338, 0.156]],
  earR: ['head', [-0.0325, 0.338, 0.156]],
  bell: ['neck', [0, 0.227, 0.169]],
  tail0: ['hips', [0, 0.222, -0.146]],
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`tail${n}`, [`tail${n - 1}`, [0, 0.222 - n * 0.0055, -0.146 - n * 0.0238]]])),
  ...Object.fromEntries([['L', 1], ['R', -1]].flatMap(([name, side]) => [
    [`arm${name}`, [null, [side * 0.034, 0.17, 0.088]]], [`fore${name}`, [`arm${name}`, [side * 0.042, 0.112, 0.07]]], [`paw${name}`, [`fore${name}`, [side * 0.04, 0.034, 0.078]]],
    [`thigh${name}`, [null, [side * 0.034, 0.176, -0.104]]], [`shin${name}`, [`thigh${name}`, [side * 0.046, 0.116, -0.076]]], [`hock${name}`, [`shin${name}`, [side * 0.042, 0.06, -0.13]]], [`foot${name}`, [`hock${name}`, [side * 0.042, 0.02, -0.118]]],
  ])),
};
export const NAMES = Object.keys(JOINTS);
const OWN = Object.fromEntries(NAMES.map((name, i) => [name, i]));
const SPREAD = 0.0065;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;

const limb = (from, to, [thick, thin], bones, k = 0.02, squash = 1) => ({ isLimb: true, from, way: to.map((value, i) => value - from[i]), thick, thin, bones: [bones].flat(), k, squash, isPair: Math.abs(from[0]) + Math.abs(to[0]) > 0 });
const hole = (own) => ({ ...own, isHole: true });
const lump = (at, size, bones, k = 0.02, tilt = 0) => ({ at, size, bones: [bones].flat(), k, sin: Math.sin(tilt), cos: Math.cos(tilt), isPair: at[0] !== 0 });

const BODY = [
  lump([0, 0.176, 0.046], [0.0555, 0.066, 0.083], 'chest', 0.02),
  limb([0, 0.1875, -0.098], [0, 0.1815, 0.02], [0.056, 0.0602], ['hips', 'chest'], 0.05, 0.94),
  lump([0, 0.187, -0.106], [0.05, 0.053, 0.053], 'hips', 0.036),
  lump([0, 0.168, 0.106], [0.036, 0.036, 0.034], 'chest', 0.035),
  limb([0, 0.196, 0.082], [0, 0.248, 0.124], [0.049, 0.041], ['chest', 'neck'], 0.035, 0.94),
  limb([0, 0.248, 0.124], [0, 0.302, 0.15], [0.041, 0.037], ['neck', 'head'], 0.02, 0.96),
  lump([0.029, 0.172, 0.084], [0.029, 0.046, 0.036], ['chest'], 0.024, 0.35),
  limb([0.036, 0.164, 0.09], [0.0435, 0.114, 0.072], [0.026, 0.0178], 'arm', 0.022),
  limb([0.0435, 0.112, 0.07], [0.0405, 0.036, 0.078], [0.0162, 0.0103], 'fore', 0.014),
  limb([0.0405, 0.036, 0.078], [0.041, 0.016, 0.086], [0.0105, 0.0112], 'paw', 0.01),
  lump([0.041, 0.0118, 0.0905], [0.0142, 0.0108, 0.0148], 'paw', 0.01),
  lump([0.03, 0.166, -0.104], [0.03, 0.05, 0.045], ['thigh', 'hips'], 0.026, -0.2),
  limb([0.036, 0.158, -0.1], [0.0455, 0.119, -0.081], [0.034, 0.0215], 'thigh', 0.022, 0.86),
  limb([0.0455, 0.117, -0.079], [0.042, 0.064, -0.125], [0.0195, 0.0098], 'shin', 0.016),
  limb([0.042, 0.06, -0.1295], [0.042, 0.019, -0.117], [0.0102, 0.0102], 'hock', 0.01),
  lump([0.042, 0.0115, -0.108], [0.0138, 0.0105, 0.0158], 'foot', 0.01),
  limb([0, 0.222, -0.138], [0, 0.2145, -0.176], [0.0155, 0.009], ['tail0', 'tail0'], 0.02),
  lump([0, 0.3285, 0.164], [0.041, 0.035, 0.0415], 'head', 0.014),
  lump([0, 0.3385, 0.1815], [0.031, 0.0275, 0.0285], 'head', 0.012),
  lump([0.0235, 0.307, 0.17], [0.0175, 0.019, 0.025], 'head', 0.016),
  lump([0.0215, 0.3405, 0.1925], [0.0098, 0.0062, 0.0075], 'head', 0.012),
  lump([0.0325, 0.3345, 0.1545], [0.0105, 0.0125, 0.0115], 'head', 0.014),
  limb([0, 0.3125, 0.198], [0, 0.3105, 0.2345], [0.0192, 0.0136], 'head', 0.009, 0.98),
  lump([0.0092, 0.3062, 0.2265], [0.0106, 0.0096, 0.0196], 'head', 0.009),
];
const JAW = [
  limb([0, 0.2985, 0.186], [0, 0.298, 0.2285], [0.0165, 0.0088], 'jaw', 0.012),
  lump([0, 0.2968, 0.2355], [0.0086, 0.0066, 0.0086], 'jaw', 0.012),
];
const NOSE = [
  lump([0, 0.3122, 0.2452], [0.0102, 0.0076, 0.0076], 'head', 0.004),
  lump([0.006, 0.31, 0.2456], [0.0055, 0.0061, 0.0062], 'head', 0.005),
  hole(lump([0.0066, 0.3096, 0.2522], [0.0023, 0.003, 0.0036], 'head', 0.0016)),
  hole(limb([0, 0.3, 0.2536], [0, 0.3135, 0.2544], [0.0011, 0.0006], 'head', 0.002)),
];

function gapTo(own, x, y, z) {
  if (own.isLimb) {
    const { from: [fx, fy, fz], way: [wx, wy, wz], thick, thin, squash } = own;
    const [px, py, pz] = [x - fx, y - fy, z - fz];
    const t = Math.min(1, Math.max(0, (px * wx + py * wy + pz * wz) / (wx * wx + wy * wy + wz * wz)));
    own.t = t;
    const [dx, dy, dz] = [(px - t * wx) / squash, py - t * wy, pz - t * wz];
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - thick - (thin - thick) * t;
  }
  const { at, size, sin, cos } = own;
  const [px, fy, fz] = [x - at[0], y - at[1], z - at[2]];
  const [py, pz] = [fy * cos + fz * sin, fz * cos - fy * sin];
  const [a, b, c] = [px / size[0], py / size[1], pz / size[2]];
  const near = Math.sqrt(a * a + b * b + c * c);
  const slope = Math.sqrt((a * a) / (size[0] * size[0]) + (b * b) / (size[1] * size[1]) + (c * c) / (size[2] * size[2]));
  return slope < 1e-6 ? -Math.min(...size) : (near * (near - 1)) / slope;
}

function gapOf(lumps, x, y, z) {
  const side = Math.abs(x);
  let gap = 1;
  for (let i = 0; i < lumps.length; i += 1) {
    const own = lumps[i];
    const next = gapTo(own, side, y, z);
    if (own.isHole) {
      const near = Math.max(0, own.k - Math.abs(gap + next)) / own.k;
      gap = Math.max(gap, -next) + near * near * own.k * 0.25;
      continue;
    }
    const soft = Math.max(0, own.k - Math.abs(gap - next)) / own.k;
    gap = Math.min(gap, next) - soft * soft * own.k * 0.25;
  }
  return gap;
}

function slopeOf(lumps, x, y, z, out) {
  const e = 0.0006;
  const [a, b, c, d] = [gapOf(lumps, x + e, y - e, z - e), gapOf(lumps, x - e, y - e, z + e), gapOf(lumps, x - e, y + e, z - e), gapOf(lumps, x + e, y + e, z + e)];
  return out.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize();
}

const pulls = new Float32Array(NAMES.length);
function holdsOf(lumps, x, y, z) {
  pulls.fill(0);
  lumps.forEach((own) => {
    (own.isPair ? [1, -1] : [0]).forEach((side) => {
      const pull = Math.exp(-Math.max(0, gapTo(own, side ? x * side : Math.abs(x), y, z)) / SPREAD);
      const names = own.bones.map((name) => OWN[name] ?? OWN[`${name}${side > 0 ? 'L' : 'R'}`]);
      const t = names.length > 1 ? (own.isLimb ? ease(own.t) : 0.5) : 0;
      pulls[names[0]] += pull * (1 - t);
      if (t) pulls[names[1]] += pull * t;
    });
  });
  const most = [...pulls.keys()].sort((a, b) => pulls[b] - pulls[a]).slice(0, 4);
  const sum = most.reduce((all, i) => all + pulls[i], 0);
  return most.map((i) => [i, pulls[i] / sum]);
}

const [side, spot] = [new THREE.Vector3(), new THREE.Vector3()];
const CORNERS = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
const EDGES = CORNERS.flatMap((_, i) => [1, 2, 4].filter((bit) => !(i & bit)).map((bit) => [i, i | bit]));

function rows(low, high, stepAt) {
  const all = [low];
  while (all.at(-1) < high || (all.length - 1) % 4) all.push(all.at(-1) + stepAt(all.at(-1)));
  return all;
}
const both = (half) => [...half.slice(1).reverse().map((value) => -value), ...half];

function skinOf(lumps, [xs, ys, zs]) {
  const [wide, tall, deep] = [xs.length, ys.length, zs.length];
  const at = (i, j, k) => i + wide * (j + tall * k);
  const gaps = new Float32Array(wide * tall * deep).fill(NaN);
  const blocks = [];
  for (let k = 0; k < deep - 1; k += 4) for (let j = 0; j < tall - 1; j += 4) for (let i = 0; i < wide - 1; i += 4) {
    const ends = [xs, ys, zs].map((list, n) => [list[[i, j, k][n]], list[[i, j, k][n] + 4]]);
    const middle = gapOf(lumps, ...ends.map(([from, to]) => (from + to) / 2));
    if (Math.abs(middle) > Math.hypot(...ends.map(([from, to]) => to - from)) * 0.8) continue;
    blocks.push([i, j, k]);
    for (let c = k; c <= k + 4; c += 1) for (let b = j; b <= j + 4; b += 1) for (let a = i; a <= i + 4; a += 1) {
      const own = at(a, b, c);
      if (Number.isNaN(gaps[own])) gaps[own] = gapOf(lumps, xs[a], ys[b], zs[c]);
    }
  }
  const owners = new Map();
  const [position, normal, index] = [[], [], []];
  blocks.forEach(([bi, bj, bk]) => {
    for (let k = bk; k < bk + 4; k += 1) for (let j = bj; j < bj + 4; j += 1) for (let i = bi; i < bi + 4; i += 1) {
      const own = CORNERS.map(([a, b, c]) => gaps[at(i + a, j + b, k + c)]);
      const inside = own.reduce((sum, gap) => sum + (gap < 0 ? 1 : 0), 0);
      if (!inside || inside === 8) continue;
      let [x, y, z, hits] = [0, 0, 0, 0];
      EDGES.forEach(([p, q]) => {
        if ((own[p] < 0) === (own[q] < 0)) return;
        const t = own[p] / (own[p] - own[q]);
        x += mix(CORNERS[p][0], CORNERS[q][0], t);
        y += mix(CORNERS[p][1], CORNERS[q][1], t);
        z += mix(CORNERS[p][2], CORNERS[q][2], t);
        hits += 1;
      });
      spot.set(mix(xs[i], xs[i + 1], x / hits), mix(ys[j], ys[j + 1], y / hits), mix(zs[k], zs[k + 1], z / hits));
      for (let n = 0; n < 2; n += 1) spot.addScaledVector(slopeOf(lumps, spot.x, spot.y, spot.z, side), -gapOf(lumps, spot.x, spot.y, spot.z));
      slopeOf(lumps, spot.x, spot.y, spot.z, side);
      owners.set(at(i, j, k), position.length / 3);
      position.push(spot.x, spot.y, spot.z);
      normal.push(side.x, side.y, side.z);
    }
  });
  const AXES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
  blocks.forEach(([bi, bj, bk]) => {
    for (let k = bk; k < bk + 4; k += 1) for (let j = bj; j < bj + 4; j += 1) for (let i = bi; i < bi + 4; i += 1) {
      const from = gaps[at(i, j, k)];
      AXES.forEach(([along, u, v]) => {
        const to = gaps[at(i + along[0], j + along[1], k + along[2])];
        if (Number.isNaN(to) || (from < 0) === (to < 0)) return;
        const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => owners.get(at(i - p * u[0] - q * v[0], j - p * u[1] - q * v[1], k - p * u[2] - q * v[2])));
        if ([a, b, c, d].includes(undefined)) return;
        index.push(...(from < 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
      });
    }
  });
  return { position, normal, index };
}

function loft(shape, rows, sides, { isThin = false } = {}) {
  const [position, normal, index, places] = [[], [], [], []];
  const [a, b, c, east, north] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const middleOf = (u) => {
    const middle = new THREE.Vector3();
    for (let k = 0; k < 12; k += 1) middle.add(a.set(...shape(u, (k / 12) * TAU)));
    return middle.divideScalar(12);
  };
  const turns = [];
  let sign = 0;
  for (let i = 0; i <= rows; i += 1) {
    const u = i / rows;
    const middle = middleOf(u);
    for (let k = 0; k <= sides; k += 1) {
      const v = (k / sides) * TAU;
      c.set(...shape(u, v));
      const near = clamp(u, 0.012, 0.988);
      east.set(...shape(near + 0.004, v)).sub(a.set(...shape(near - 0.004, v)));
      north.set(...shape(near, v + 0.02)).sub(b.set(...shape(near, v - 0.02)));
      const turn = new THREE.Vector3().crossVectors(east, north);
      const isPole = c.distanceTo(middle) < 1e-5;
      if (isPole) turn.copy(c).sub(middleOf(u < 0.5 ? 0.04 : 0.96));
      else if (i > 0 && i < rows) sign += turn.dot(isThin ? b.copy(c).sub(a.set(...shape(u, -v))) : b.copy(c).sub(middle));
      turns.push({ turn: turn.normalize(), isPole });
      position.push(c.x, c.y, c.z);
      places.push([u, v]);
      if (i < rows && k < sides) {
        const own = i * (sides + 1) + k;
        index.push([own, own + sides + 1, own + 1], [own + 1, own + sides + 1, own + sides + 2]);
      }
    }
  }
  const way = Math.sign(sign) || 1;
  turns.forEach(({ turn, isPole }) => normal.push(...turn.multiplyScalar(isPole ? 1 : way).toArray()));
  return { position, normal, index: index.flatMap(([p, q, r]) => (way > 0 ? [p, q, r] : [p, r, q])), places };
}

export const KIND = { coat: 0, plain: 1, ear: 2, web: 3, plaid: 4, eye: 5 };
const ink = new THREE.Color();

function gather() {
  const all = { position: [], normal: [], color: [], fur: [], owners: [], shares: [], index: [] };
  const add = ({ position, normal, index, places }, { color = '#ffffff', kind = KIND.coat, gloss = 0, holds, fur }) => {
    const first = all.position.length / 3;
    const { r, g, b } = ink.set(color);
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
      all.position.push(x, y, z);
      all.normal.push(normal[i], normal[i + 1], normal[i + 2]);
      all.color.push(r, g, b);
      all.fur.push(...(fur ? fur(places?.[i / 3], x, y, z) : [0, 0]), kind, gloss);
      const own = typeof holds === 'string' ? [[OWN[holds], 1]] : holds(x, y, z, places?.[i / 3]);
      let left = 255;
      for (let n = 0; n < 4; n += 1) {
        const share = own[n] ? (n === own.length - 1 || n === 3 ? left : Math.min(left, Math.round(own[n][1] * 255))) : 0;
        all.owners.push(own[n]?.[0] ?? 0);
        all.shares.push(share);
        left -= share;
      }
    }
    index.forEach((i) => all.index.push(first + i));
  };
  return { all, add };
}

const seat = new THREE.Object3D();
function put(shape, at, turn = [0, 0, 0], size = 1) {
  seat.position.set(...at);
  seat.rotation.set(...turn);
  seat.scale.set(...(Array.isArray(size) ? size : [size, size, size]));
  seat.updateMatrix();
  const own = shape.clone().applyMatrix4(seat.matrix);
  return { position: [...own.attributes.position.array], normal: [...own.attributes.normal.array], index: own.index ? [...own.index.array] : [...own.attributes.position.array.keys()].slice(0, own.attributes.position.count) };
}

const EAR = { long: 0.079, wide: 0.0232, thick: 0.0015, deep: 0.0095 };
function earShape(way) {
  const up = new THREE.Vector3(way * 0.62, 0.78, -0.1).normalize();
  const face = new THREE.Vector3(way * 0.46, 0, 0.88);
  face.addScaledVector(up, -face.dot(up)).normalize();
  const across = new THREE.Vector3().crossVectors(up, face).multiplyScalar(way);
  const root = new THREE.Vector3(...JOINTS[way > 0 ? 'earL' : 'earR'][1]);
  return (t, v) => {
    const u = 0.5 - 0.5 * Math.cos(t * Math.PI);
    const [aside, out] = [Math.cos(v), Math.sin(v)];
    const long = clamp((u - 0.3) / 0.7);
    const broad = u < 0.3 ? mix(0.42, 1, ease(u / 0.3)) : Math.max(0, 1 - long ** 2.1) ** 0.6;
    const cup = mix(0.0175, 0.0045, ease(clamp(u * 1.25))) * Math.min(1, broad * 1.2);
    const thick = EAR.thick * Math.min(1, broad * 1.8) * (1 - 0.55 * aside ** 4);
    const pocket = aside < 0 ? Math.max(0, 1 - Math.abs(u - 0.12) / 0.12) * -aside : 0;
    const high = u * EAR.long - (1 - aside * aside) * 0.002 * u - pocket * 0.003 - EAR.deep;
    const fore = cup * (aside * aside - 0.3) + out * thick - 0.009 * u * u + pocket * 0.002;
    const wide = aside * EAR.wide * broad * (aside < 0 ? 1.06 : 0.92) - Math.sin(u * Math.PI) * 0.0016 + 0.009 * (1 - ease(clamp(u / 0.36)));
    return root.clone().addScaledVector(up, high).addScaledVector(across, wide).addScaledVector(face, fore).toArray();
  };
}

function tailShape(u, v) {
  const [from, until] = [JOINTS.tail0[1], [0, 0.19, -0.287]];
  const round = u > 0.94 ? Math.sqrt(Math.max(0, 1 - ((u - 0.94) / 0.06) ** 2)) : 1;
  const thick = mix(0.0118, 0.0036, u ** 0.72) * round;
  return [Math.cos(v) * thick, mix(from[1], until[1], u) + Math.sin(v) * thick, mix(from[2], until[2], u) - Math.sin(v) * thick * 0.2];
}
function tailHolds(x, y, z, [u]) {
  const at = clamp(u * 6 - 0.5, 0, 5);
  const low = Math.min(4, Math.floor(at));
  return [[OWN.tail0 + low, 1 - ease(at - low)], [OWN.tail0 + low + 1, ease(at - low)]];
}

function collarOf(add, holds, isSatin) {
  const middle = new THREE.Vector3(0, 0.256, 0.128);
  const up = new THREE.Vector3(0, 0.88, 0.475);
  const front = new THREE.Vector3(0, -0.475, 0.88);
  const out = new THREE.Vector3();
  const wayOf = (turn) => out.set(Math.sin(turn), 0, 0).addScaledVector(front, Math.cos(turn));
  const LIFTS = [-0.0054, 0, 0.0054];
  const radii = LIFTS.map((lift) => Array.from({ length: 48 }, (_, i) => {
    const way = wayOf((i / 48) * TAU).clone();
    let [low, high] = [0.01, 0.08];
    for (let n = 0; n < 16; n += 1) {
      const far = (low + high) / 2;
      spot.copy(middle).addScaledVector(up, lift).addScaledVector(way, far);
      if (gapOf(BODY, spot.x, spot.y, spot.z) < 0) low = far;
      else high = far;
    }
    return low;
  }));
  const farOf = (turn, lift) => {
    const at = (((turn / TAU) % 1) + 1) % 1 * 48;
    const [low, tall] = [Math.floor(at), clamp(lift / 0.0054, -1, 1) + 1];
    const [under, over] = [0, 1].map((n) => radii[Math.min(2, Math.floor(tall) + n)]).map((list) => mix(list[low % 48], list[(low + 1) % 48], at - low));
    return mix(under, over, tall - Math.floor(tall));
  };
  const place = (turn, lift, off) => spot.copy(middle).addScaledVector(up, lift).addScaledVector(wayOf(turn), farOf(turn, lift) + off).toArray();
  const strap = (u, v) => {
    const [a, b] = [Math.cos(v), Math.sin(v)];
    return place(u * TAU, Math.sign(a) * Math.abs(a) ** 0.35 * 0.0054, 0.0012 + Math.sign(b) * Math.abs(b) ** 0.5 * 0.0012);
  };
  add(loft(strap, 44, 8), { color: '#f581b1', kind: KIND.web, gloss: 0.1, holds, fur: ([u, v]) => [u * 190, Math.cos(v)] });
  const frame = (turn) => {
    const way = wayOf(turn).clone();
    const aside = new THREE.Vector3().crossVectors(up, way).normalize();
    return new THREE.Matrix4().makeBasis(aside, up, way).setPosition(...place(turn, 0, 0.0022));
  };
  const seated = (turn, shape, turnBy) => {
    const own = typeof shape === 'function' ? loft(shape, 14, 20, turnBy) : shape;
    const to = frame(turn);
    const sides = new THREE.Matrix3().getNormalMatrix(to);
    for (let i = 0; i < own.position.length; i += 3) {
      spot.fromArray(own.position, i).applyMatrix4(to).toArray(own.position, i);
      spot.fromArray(own.normal, i).applyMatrix3(sides).normalize().toArray(own.normal, i);
    }
    return own;
  };
  const BOW = isSatin ? -0.86 : -0.62;
  const LOOP = isSatin ? { long: 0.027, tall: 0.0195, fold: 0.0026, hug: 0.009 } : { long: 0.0245, tall: 0.0136, fold: 0.0016, hug: 0.0078 };
  const bowHolds = () => [[OWN.neck, 1]];
  [1, -1].forEach((way) => {
    const loop = (u, v) => {
      const [a, b] = [Math.cos(v), Math.sin(v)];
      const tall = mix(0.0036, LOOP.tall, u ** 0.75) * (u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2 * 0.5)) : 1);
      const puff = 0.0052 * Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI) ** 0.7 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.9) / 0.1) ** 2));
      const fold = Math.sin(a * (isSatin ? 9 : 6.4) + 0.5) * LOOP.fold * (1 - u * 0.75) * Math.min(1, u * 5);
      return [way * (0.002 + u * LOOP.long - (1 - a * a) * 0.0035 * u * u), a * tall, 0.0048 + b * puff + fold - u * u * LOOP.hug];
    };
    add(seated(BOW, loop, { isThin: true }), { color: isSatin ? '#f58fb2' : '#ffaecb', kind: isSatin ? KIND.plain : KIND.plaid, gloss: 0.12, holds: bowHolds, fur: ([u, v]) => [u * 0.0255, Math.cos(v) * mix(0.0036, LOOP.tall, u ** 0.75)] });
  });
  add(seated(BOW, put(ball(1, 12, 9), [0, 0, 0.0064], [0, 0, 0], isSatin ? [0.0056, 0.0068, 0.0046] : [0.0045, 0.0054, 0.0042])), { color: '#f78fb9', kind: KIND.plain, gloss: 0.14, holds: bowHolds });
  const buckle = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.0105, -0.0062], [0.0105, -0.0062], [0.0105, 0.0062], [-0.0105, 0.0062]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0011, bevelSize: 0.0011, bevelSegments: 2 });
  add(seated(1.02, put(buckle, [0, 0, -0.0012])), { color: '#f2709f', kind: KIND.plain, gloss: 0.34, holds });
  [-0.0078, 0.0078].forEach((x) => add(seated(1.02, put(ball(1, 6, 5), [x, 0, 0.0015], [0, 0, 0], [0.0011, 0.0044, 0.0008])), { color: '#8a2b50', kind: KIND.plain, holds }));
  const hang = new THREE.Vector3(...place(0.06, -0.0058, 0.0042));
  add(put(ring(0.0052, 0.0008, 5, 16), hang.toArray(), [0.35, 0, 0]), { color: '#cfd2d8', kind: KIND.plain, gloss: 0.9, holds: 'neck' });
  const low = hang.clone().add(new THREE.Vector3(0, -0.0138, 0.001));
  for (let n = 0; n < 60 && gapOf(BODY, low.x, low.y, low.z) < 0.0078; n += 1) low.z += 0.0005;
  const bits = [
    [ring(0.0028, 0.0006, 4, 10), [0, 0.0084, 0], [0, 1.2, 0], 1, '#cfd2d8', 0.9], [ball(1, 14, 11), [0, 0, 0], [0, 0, 0], 0.0066, '#e77fa4', 0.9], [ring(0.00665, 0.0005, 4, 20), [0, 0, 0], [Math.PI / 2, 0, 0], 1, '#c95c86', 0.6],
    ...[0, Math.PI / 2].map((turn) => [ball(1, 7, 5), [0, -0.0026, 0.0052], [0.45, 0, turn], [0.0007, 0.0036, 0.0012], '#4b1a2c', 0]), [ball(1, 6, 5), [0, -0.0044, 0.0045], [0, 0, 0], 0.0013, '#4b1a2c', 0],
  ];
  bits.forEach(([shape, [x, y, z], turn, size, color, gloss]) => add(put(shape, [low.x + x, low.y + y, low.z + z], turn, size), { color, kind: KIND.plain, gloss, holds: 'bell' }));
  return hang.toArray();
}

const memory = {};
const even = (step) => () => step;
function skins() {
  memory.body ??= skinOf(BODY, [
    both(rows(0, 0.074, even(0.0064))),
    rows(-0.006, 0.376, (y) => (y < 0.125 ? 0.0074 : y < 0.262 ? 0.0112 : 0.0058)),
    rows(-0.196, 0.262, (z) => (z < 0.112 ? 0.0088 : 0.0058)),
  ]);
  memory.jaw ??= skinOf(JAW, [both(rows(0, 0.022, even(0.0044))), rows(0.276, 0.32, even(0.0044)), rows(0.164, 0.256, even(0.0056))]);
  memory.nose ??= skinOf(NOSE, [both(rows(0, 0.0135, even(0.0021))), rows(0.3, 0.3215, even(0.0022)), rows(0.235, 0.2575, even(0.0022))]);
  return memory;
}

const EYE = { from: [0.006, 0.3252, 0.1715], way: [0.62, 0.03, 0.784], size: 0.0118, deep: 0.5 };
function eyeSpot() {
  let [near, far] = [0, 0.06];
  for (let n = 0; n < 24; n += 1) {
    const half = (near + far) / 2;
    if (gapOf(BODY, ...EYE.from.map((value, i) => value + EYE.way[i] * half)) < 0) near = half;
    else far = half;
  }
  return EYE.from.map((value, i) => value + EYE.way[i] * (near - EYE.size * EYE.deep));
}

export function sculptHound({ collar } = {}) {
  const { all, add } = gather();
  const { body, jaw, nose } = skins();
  const eye = eyeSpot();
  const holds = (x, y, z) => holdsOf(BODY, x, y, z);
  add(body, { holds });
  add(jaw, { holds: 'jaw' });
  add(loft(tailShape, 26, 10), { holds: tailHolds });
  [1, -1].forEach((way) => {
    const name = way > 0 ? 'L' : 'R';
    const ear = earShape(way);
    add(loft(ear, 16, 16, { isThin: true }), { kind: KIND.ear, holds: `ear${name}`, fur: ([t, v]) => [Math.cos(v), (0.5 - 0.5 * Math.cos(t * Math.PI)) * (Math.sin(v) >= 0 ? 1 : -1) - (Math.sin(v) >= 0 ? 0 : 1)] });
    const [ex, ey, ez] = [way * eye[0], eye[1], eye[2]];
    const turn = way * Math.atan2(EYE.way[0], EYE.way[2]);
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const onEye = (aside, high) => {
      const fore = Math.sqrt(EYE.size ** 2 - aside ** 2 - high ** 2) * 1.004;
      return [ex + cos * aside + sin * fore, ey + high, ez - sin * aside + cos * fore];
    };
    add(put(ball(1, 18, 12), [ex, ey, ez], [Math.PI / 2, 0, 0], EYE.size), { color: '#1a0f0c', kind: KIND.eye, gloss: 1, holds: 'head', fur: (_, x, y, z) => [Math.acos(clamp(((x - ex) * sin + (z - ez) * cos) / EYE.size, -1, 1)), 0] });
    add(put(ring(EYE.size * Math.sqrt(1 - EYE.deep ** 2), 0.00095, 5, 24), [ex + sin * EYE.size * EYE.deep, ey, ez + cos * EYE.size * EYE.deep], [0, turn, 0]), { color: '#241d1f', kind: KIND.plain, gloss: 0.18, holds: 'head' });
    add(put(ball(1, 12, 8), onEye(-0.0026, 0.0036), [-0.32, turn, 0], [0.0017, 0.0019, 0.0005]), { color: '#ffffff', kind: KIND.plain, holds: 'head' });
    add(put(ball(1, 8, 6), onEye(0.003, -0.0034), [0.3, turn, 0], [0.0009, 0.001, 0.0004]), { color: '#8d8894', kind: KIND.plain, holds: 'head' });
    add(put(new THREE.SphereGeometry(EYE.size * 1.05, 16, 6, 0, TAU, 0, 1.25).rotateX(Math.PI / 2), [ex, ey, ez], [0, turn, 0]), { color: '#3a3336', kind: KIND.plain, gloss: 0.06, holds: `lid${name}` });
    const claw = (u, v) => {
      const [bend, thick] = [u * 1.05, 0.0021 * (1 - u) ** 0.55];
      return [Math.cos(v) * thick, 0.0098 * (Math.cos(bend) - 1) + Math.sin(v) * thick * Math.cos(bend), 0.0098 * Math.sin(bend) + Math.sin(v) * thick * Math.sin(bend)];
    };
    const nail = (at, [tilt, turnBy, roll], size, holds) => {
      const own = loft(claw, 5, 6);
      seat.position.set(...at);
      seat.rotation.set(tilt, turnBy, roll, 'YXZ');
      seat.scale.setScalar(size);
      seat.updateMatrix();
      for (let i = 0; i < own.position.length; i += 3) {
        spot.fromArray(own.position, i).applyMatrix4(seat.matrix).toArray(own.position, i);
        spot.fromArray(own.normal, i).applyQuaternion(seat.quaternion).toArray(own.normal, i);
      }
      add(own, { color: '#262124', kind: KIND.plain, gloss: 0.5, holds });
    };
    [['paw', 0.041, 0.0905], ['foot', 0.042, -0.108]].forEach(([bone, x, z]) => {
      [-1.5, -0.5, 0.5, 1.5].forEach((n) => {
        const inner = Math.abs(n) < 1;
        const [tx, tz] = [way * x + n * 0.0061, z + (inner ? 0.0112 : 0.0062)];
        add(put(ball(1, 9, 7), [tx, 0.0078, tz - 0.0015], [0.32, n * 0.12, 0], [0.0043, 0.0062, 0.0112]), { holds: `${bone}${name}` });
        nail([tx + n * 0.0008, 0.0078, tz + 0.0068], [0.3, n * 0.14, 0], 1, `${bone}${name}`);
      });
    });
    nail([way * 0.0292, 0.036, 0.0835], [1.0, way * -0.25, 0], 1, `paw${name}`);
    add(put(ball(1, 7, 5), [way * 0.0066, 0.3096, 0.2485], [0, way * 0.4, 0], [0.0024, 0.0031, 0.0014]), { color: '#040304', kind: KIND.plain, holds: 'head' });
    [[0.0155, 0.3075, 0.232, 0.5, 0.1], [0.0165, 0.304, 0.229, 0.35, -0.15], [0.0162, 0.3005, 0.233, 0.5, -0.4], [0.0165, 0.3095, 0.222, 0.15, 0.25], [0.017, 0.3025, 0.2215, 0.1, -0.3]].forEach(([x, y, z, fore, high]) => {
      const aim = new THREE.Vector3(way, high, fore - 0.5).normalize();
      const whisker = new THREE.ConeGeometry(0.00036, 0.021, 3);
      whisker.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim));
      add(put(whisker, [way * x + aim.x * 0.0095, y + aim.y * 0.0095, z + aim.z * 0.0095]), { color: '#8f8580', kind: KIND.plain, holds: 'head' });
    });
  });
  add(nose, { color: '#2a2527', kind: KIND.plain, gloss: 0.42, holds: 'head' });
  add(put(ball(1, 10, 6), [0, 0.3022, 0.216], [0, 0, 0], [0.0084, 0.003, 0.0205]), { color: '#6d2b38', kind: KIND.plain, holds: 'jaw' });
  add(put(ball(1, 10, 6), [0, 0.301, 0.216], [0, 0, 0], [0.0084, 0.003, 0.0195]), { color: '#4d1e2a', kind: KIND.plain, holds: 'head' });
  [-0.0045, -0.0016, 0.0016, 0.0045].forEach((x) => add(put(ball(1, 5, 4), [x, 0.3012, 0.2432 - Math.abs(x) * 0.3], [0, 0, 0], [0.0012, 0.0021, 0.001]), { color: '#f4ead8', kind: KIND.plain, gloss: 0.3, holds: 'jaw' }));
  const tongue = (u, v) => {
    const broad = mix(0.0062, 0.0072, Math.sin(u * Math.PI * 0.6)) * (u > 0.72 ? Math.sqrt(Math.max(0, 1 - ((u - 0.72) / 0.28) ** 2)) : 1);
    return [Math.cos(v) * broad, 0.3035 + Math.sin(v) * 0.0016 * Math.min(1, broad * 300) - (1 - Math.cos(v) ** 2) * 0.0008, mix(0.212, 0.25, u)];
  };
  add(loft(tongue, 14, 12), { color: '#ea7f92', kind: KIND.plain, gloss: 0.35, holds: (x, y, z, [u]) => [[OWN.tongue, 1 - ease(clamp((u - 0.3) / 0.4))], [OWN.lick, ease(clamp((u - 0.3) / 0.4))]] });
  const hang = collar ? collarOf(add, holds, collar === 'satin') : undefined;
  const many = all.position.length / 3;
  const packed = (list, size, most, Kind) => Kind.from({ length: many * 4 }, (_, i) => (i % 4 < size ? Math.round(clamp(list[Math.floor(i / 4) * size + (i % 4)], -1, 1) * most) : 0));
  return {
    isHound: true,
    spots: { lidL: eye, lidR: [-eye[0], eye[1], eye[2]], ...(hang && { bell: hang }) },
    position: new Float32Array(all.position),
    normal: packed(all.normal, 3, 127, Int8Array),
    color: packed(all.color, 3, 65535, Uint16Array),
    fur: new Float32Array(all.fur),
    skinIndex: new Uint8Array(all.owners),
    skinWeight: new Uint8Array(all.shares),
    index: new (many > 65535 ? Uint32Array : Uint16Array)(all.index),
  };
}
