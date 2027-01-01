import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, rod, surface, TAU } from '../aventura/shapes.js';
import { along, luck, many, mix, tinted, tube } from './place-kit.js';

const bump = (x, y, z, seed, rough) => 1 + rough * (Math.sin(x * 2.7 + seed * 1.9) + Math.sin(y * 3.3 + seed * 3.1 + x) + Math.sin(z * 2.9 + seed * 2.3 - y)) * 0.6;

export function boulder(seed, wide = 11, tall = 8, rough = 0.16) {
  const shape = new THREE.SphereGeometry(1, wide, tall);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const size = bump(x, y, z, seed, rough);
    position.setXYZ(i, x * size, y * size, z * size);
  }
  shape.computeVertexNormals();
  return shape;
}

export function palm([x, y, z], { tall = 2, leanX = 0, leanZ = 0, seed = 1, fronds = 11, reach = 0.8, trunk = ['#b9a38c', '#a58d76'], greens = ['#5fae6c', '#7cc27a', '#4b9a60'], nuts = 3, wide = 0.055, sway = 0.12 } = {}) {
  const more = { sway };
  const bend = (t) => [x + leanX * t * t, y + tall * (t - 0.06 * Math.abs(leanX) * t * t), z + leanZ * t * t];
  const rings = Math.round(tall * 7);
  const crown = bend(1);
  const leaves = many(fronds, (i) => {
    const turn = (i / fronds) * TAU + seed * 1.7;
    const [long, drop, rise] = [reach * (0.82 + luck(seed + i * 3.1) * 0.34), 0.34 + luck(seed * 2 + i) * 0.4, 0.34 + luck(i * 5 + seed) * 0.3];
    const spine = (t) => [crown[0] + Math.sin(turn) * long * t * (1 - 0.12 * t), crown[1] + long * (rise * Math.sin(t * 2.3) - drop * t * t * 1.25) + 0.02, crown[2] + Math.cos(turn) * long * t * (1 - 0.12 * t)];
    const [side, ahead] = [[Math.cos(turn), -Math.sin(turn)], [Math.sin(turn), Math.cos(turn)]];
    const spots = [];
    const leaflets = 13;
    for (let n = 0; n < leaflets; n += 1) {
      const t = 0.1 + (n / leaflets) * 0.9;
      const [a, b] = [spine(t), spine(Math.min(1, t + 0.085))];
      const size = long * 0.36 * Math.sin(Math.min(1, 0.22 + t * 0.86) * Math.PI) ** 0.7 + 0.02;
      [-1, 1].forEach((way) => {
        const tip = [b[0] + side[0] * way * size + ahead[0] * size * 0.55, b[1] - size * (0.42 + t * 0.4), b[2] + side[1] * way * size + ahead[1] * size * 0.55];
        const [one, two] = way > 0 ? [a, b] : [b, a];
        spots.push(...one, ...tip, ...two, ...one, ...two, ...tip);
      });
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
    shape.computeVertexNormals();
    const { normal } = shape.attributes;
    for (let n = 0; n < normal.count; n += 1) {
      const up = normal.getY(n) < 0 ? -0.25 : 1;
      const [a, b, c] = [normal.getX(n) * 0.5, Math.abs(normal.getY(n)) * 0.5 + 0.5 * up, normal.getZ(n) * 0.5 + 0.2];
      const size = Math.hypot(a, b, c);
      normal.setXYZ(n, a / size, b / size, c / size);
    }
    return [[shape, greens[i % greens.length], [], [], 1, more], [tube([0, 0.25, 0.5, 0.75, 1].map(spine), 0.011, { sides: 4, segments: 9, thin: 0.3 }), tinted(greens[i % greens.length], 0.28), [], [], 1, more]];
  });
  return [
    ...many(rings, (i) => {
      const [from, to] = [bend(i / rings), bend((i + 1) / rings)];
      const size = wide * mix(1.12, 0.66, i / rings);
      return [along(from, [to[0], to[1] + 0.012, to[2]], size * 0.92, trunk[i % 2], { sides: 9, thin: size, more })];
    }),
    [ball(wide * 1.25, 10, 7), tinted(trunk[1], -0.12), crown, [], [1, 0.8, 1], more], ...leaves,
    ...many(nuts, (i) => [[ball(wide * 0.95, 9, 7), ['#8a9a4c', '#c98f4a'][i % 2], [crown[0] + Math.sin(i * 2.2 + seed) * wide * 1.5, crown[1] - wide * 1.1, crown[2] + Math.cos(i * 2.2 + seed) * wide * 1.5], [], [1, 1.16, 1], more]]),
  ];
}

export function bush([x, y, z], size, seed, colors = ['#7fbf7a', '#6bae70', '#98cf87'], { lumps = 6, tall = 0.9, more = { sway: 0.5 } } = {}) {
  return [
    [ball(size * 0.72, 11, 8), colors[0], [x, y + size * 0.5 * tall, z], [0, seed, 0], [1.1, tall, 1], more],
    ...many(lumps, (i) => {
      const turn = (i / lumps) * TAU + seed;
      const own = size * (0.36 + luck(seed + i) * 0.2);
      const at = [x + Math.sin(turn) * size * 0.62, y + size * tall * (0.36 + luck(seed * 3 + i) * 0.62), z + Math.cos(turn) * size * 0.5];
      return [[boulder(seed + i, 9, 7, 0.2), colors[i % colors.length], at, [], own, more], ...foliage(at, [own, own, own], 18, size * 0.26, seed + i, colors, more, { lump: seed + i, rough: 0.2 })];
    }),
  ];
}

export function broadleaf(turn, { long, wide, rise = 0.5, drop = 0.6, high = 0, split = 0, steps = split ? 16 : 9 }) {
  const [spots, up] = [[], [Math.sin(turn), Math.cos(turn)]];
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const half = wide * Math.sin(Math.min(1, 0.06 + t * 0.95) * Math.PI) ** 0.62 * (split && i % 2 && t > 0.14 && t < 0.92 ? 1 - split : 1);
    const [far, y] = [long * (0.1 + t * 0.9), high + long * (rise * Math.sin(t * 1.9) - drop * t * t)];
    return [-1, 0, 1].map((side) => [up[0] * far + up[1] * half * side, y - Math.abs(side) * half * 0.34 * (0.4 + t * 0.6), up[1] * far - up[0] * half * side]);
  });
  rows.slice(1).forEach((row, i) => [0, 1].forEach((k) => {
    const [a, b, c, d] = [rows[i][k], rows[i][k + 1], row[k], row[k + 1]];
    spots.push(...a, ...d, ...b, ...a, ...c, ...d, ...a, ...b, ...d, ...a, ...d, ...c);
  }));
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.computeVertexNormals();
  return shape;
}

export function tuft([x, y, z], size, seed, colors = ['#8fce7e', '#74ba6f'], count = 6, { sway = 2.4, steps = 6 } = {}) {
  return many(count, (i) => {
    const turn = (i / count) * TAU + seed;
    return [[broadleaf(turn, { long: size * (0.7 + luck(seed + i) * 0.5), wide: size * 0.075, rise: 1.5, drop: 0.95, steps }), colors[i % colors.length], [x, y, z], [], 1, { sway }]];
  });
}

export function flower([x, y, z], size, color, { eye = '#ffd45c', petals = 5, stem = 0, green = '#6fae66', turn = 0 } = {}) {
  return [
    ...(stem ? [[rod(size * 0.09, stem, 5), green, [x, y - stem / 2, z]]] : []),
    ...many(petals, (i) => {
      const way = (i / petals) * TAU + turn;
      return [[ball(size * 0.34, 7, 5), color, [x + Math.sin(way) * size * 0.4, y, z + Math.cos(way) * size * 0.4], [0, way, 0], [0.8, 0.36, 1.15]]];
    }),
    [ball(size * 0.22, 7, 5), eye, [x, y + size * 0.09, z]],
  ];
}

const LEAF = new THREE.BufferGeometry();
LEAF.setAttribute('position', new THREE.Float32BufferAttribute([
  0, 0, 0, 0, 0.5, 0.035, -0.31, 0.4, 0.12, 0, 0, 0, 0.31, 0.4, 0.12, 0, 0.5, 0.035,
  -0.31, 0.4, 0.12, 0, 0.5, 0.035, 0, 1, 0.02, 0.31, 0.4, 0.12, 0, 1, 0.02, 0, 0.5, 0.035,
], 3));
LEAF.setAttribute('normal', new THREE.Float32BufferAttribute([
  0, 0, 1, 0, 0, 1, -0.45, 0, 0.9, 0, 0, 1, 0.45, 0, 0.9, 0, 0, 1,
  -0.45, 0, 0.9, 0, 0, 1, 0, 0.4, 0.92, 0.45, 0, 0.9, 0, 0.4, 0.92, 0, 0, 1,
], 3));
const axes = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Euler()];
const UP = new THREE.Vector3(0, 1, 0);
export function foliage([x, y, z], [wide, tall, deep], count, size, seed, greens, more, { lump = 0, rough = 0, turn = 0 } = {}) {
  const [side, long, out, frame, tilt] = axes;
  return many(count, (i) => {
    const [round, high] = [i * 2.4 + seed, 1 - ((i + 0.5) / count) * 1.72];
    const flat = Math.sqrt(Math.max(0, 1 - high * high));
    const way = [Math.sin(round) * flat, high, Math.cos(round) * flat];
    const reach = bump(...way, lump, rough) * 0.97;
    const at = out.set(way[0] * reach * wide, way[1] * reach * tall, way[2] * reach * deep).applyAxisAngle(UP, turn).toArray();
    out.set(way[0] / wide, way[1] / tall, way[2] / deep).normalize().applyAxisAngle(UP, turn);
    long.set((luck(i + seed) - 0.5) * 1.5, -0.75 + high * 0.3, (luck(i + seed + 8) - 0.5) * 1.5);
    long.addScaledVector(out, -long.dot(out)).normalize().addScaledVector(out, 0.3 + luck(i + seed + 4) * 0.42).normalize();
    side.crossVectors(long, out).normalize();
    out.crossVectors(side, long);
    tilt.setFromRotationMatrix(frame.makeBasis(side, long, out));
    return [[LEAF, tinted(greens[i % greens.length], luck(i * 3 + seed) * 0.13), [x + at[0], y + at[1], z + at[2]], [tilt.x, tilt.y, tilt.z], size * (0.75 + luck(i + seed + 2) * 0.5), more]];
  });
}

export function tree([x, y, z], { tall = 1.3, leanX = 0, leanZ = 0, crown = 0.46, squat = 0.72, seed = 1, wide = 0.05, bark = '#cdc3b3', moss = '#8d8676', greens = ['#5fae5f', '#77c06c', '#4d9a57', '#93cf7c'], lumps = 10, leaf = 0.092, sway = 0.12 } = {}) {
  const more = { sway };
  const bend = (t) => [x + leanX * t + Math.sin(t * 5 + seed) * wide * 0.5 * t, y + tall * t, z + leanZ * t + Math.cos(t * 4 + seed) * wide * 0.4 * t];
  const top = bend(1);
  const spots = many(lumps, (i) => {
    const [turn, part] = [i * 2.4 + seed, (i + 0.5) / lumps];
    const reach = crown * 0.86 * Math.sqrt(1 - (part * 2 - 1) ** 2 * 0.72);
    return [[top[0] + Math.sin(turn) * reach, top[1] + crown * squat * (part * 1.7 - 0.62), top[2] + Math.cos(turn) * reach * 0.8]];
  });
  return [
    [tube([0, 0.2, 0.45, 0.7, 1].map(bend), wide, { sides: 9, segments: 14, thin: 0.55 }), bark, [], [], 1, more], ...many(4, (i) => [along([x, y + 0.06, z], [x + Math.sin(i * 1.6 + seed) * wide * 2.3, y - 0.03, z + Math.cos(i * 1.6 + seed) * wide * 2.3], wide * 0.5, bark, { sides: 6, thin: wide * 0.72 })]),
    ...many(7, (i) => {
      const at = bend(0.1 + i * 0.12);
      return [[ball(wide * 0.42, 7, 5), moss, [at[0] + Math.sin(i * 2.3 + seed) * wide * 0.62, at[1], at[2] + Math.abs(Math.cos(i * 2.3 + seed)) * wide * 0.66], [], [1, 1.5, 0.7], more]];
    }),
    ...spots.filter((_, i) => i % 2 === 0).map((spot, i) => along(bend(0.62 + (i % 4) * 0.08), spot, wide * 0.3, bark, { sides: 5, thin: wide * 0.5, more })),
    [boulder(seed, 12, 9, 0.18), greens[0], [top[0], top[1] + crown * 0.1, top[2]], [0, seed, 0], [crown * 0.86, crown * squat, crown * 0.74], more],
    ...spots.flatMap((spot, i) => {
      const own = crown * (0.34 + luck(seed + i * 3) * 0.17);
      return [[boulder(seed + i * 1.7, 9, 7, 0.24), greens[i % greens.length], spot, [0, i, 0], own, more], ...foliage(spot, [own, own, own], 46, leaf * 1.16, seed + i, [greens[i % greens.length], greens[(i + 1) % greens.length]], more, { lump: seed + i * 1.7, rough: 0.24, turn: i })];
    }),
  ];
}

export function bamboo([x, y, z], { count = 14, spread = 0.34, tall = 1.7, seed = 1, greens = ['#5f9e4c', '#79b356', '#4c8a48'], leaves = ['#74bd5e', '#8fcf6e', '#5aa554'], flare = 0.34, deep = 0.5 } = {}) {
  return many(count, (i) => {
    const [turn, near] = [i * 2.4 + seed, Math.sqrt((i + 0.5) / count)];
    const [dx, dz] = [Math.sin(turn) * near, Math.cos(turn) * near * deep];
    const from = [x + dx * spread, y, z + dz * spread];
    const high = tall * (0.74 + luck(seed + i * 1.9) * 0.36);
    const at = (t) => [from[0] + dx * flare * t * t, from[1] + high * t, from[2] + dz * flare * t * t];
    const [color, joints, size] = [greens[i % greens.length], 6, 0.0165 + luck(i + seed) * 0.006];
    const more = { sway: 0.16 };
    return [
      ...many(joints, (k) => [along(at(k / joints), at((k + 1) / joints), size, color, { sides: 6, thin: size * 0.92, more }), [rod(size * 1.22, 0.012, 7), tinted(color, 0.3), at((k + 1) / joints), [], 1, more]]),
      ...many(7, (k) => {
        const spot = at(0.5 + (k / 7) * 0.5);
        return [[broadleaf(turn + k * 2.1, { long: 0.2 + luck(i * 5 + k) * 0.12, wide: 0.021, rise: 0.4, drop: 0.95, steps: 4 }), leaves[(i + k) % leaves.length], spot, [], 1, more]];
      }),
    ];
  });
}

const DRY = surface([[[0, 0.004, -1], [0, 0.004, -1]], [[-0.46, 0.18, -0.2], [0.46, 0.18, -0.2]], [[-0.34, 0.1, 0.42], [0.34, 0.1, 0.42]], [[0, 0.24, 1], [0, 0.24, 1]]]);
export const dryLeaf = (at, size, seed, colors = ['#c98a55', '#b56f42', '#dba66b', '#a55f3c']) => [DRY, colors[Math.floor(luck(seed * 3.7) * colors.length)], at, [luck(seed) * 0.5 - 0.25, seed * 2.4, luck(seed + 7) * 0.5 - 0.25], size];
