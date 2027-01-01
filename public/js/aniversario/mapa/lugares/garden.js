import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createWaker, luck, many, mix, pad, placed, smooth, span, terrain, tube } from './place-kit.js';
import { boulder, broadleaf, bush, dryLeaf, flower, foliage, palm, tree, tuft } from './place-nature.js';
import { createHound } from './place-hound.js';
import { sculptHound } from './place-hound-sculpt.js';

const LAWN = ['#9fcb68', '#aed477', '#90bf5c', '#bada85'];
const CLAY = ['#c99a80', '#bf8f77', '#d3a78d'];
const PANEL = ['#d9dad8', '#cfd1d0', '#e3e3e0'];
const LICHEN = ['#d9dcd6', '#c3cbbf', '#eef0ea'];
const TRUNK = '#a3968d';
const MIST = ['#6f9f86', '#7fae93', '#61907a'];
const GIANT = ['#4f9f4c', '#5fb257', '#418c44', '#74c266'];
const CROTON = ['#8f2f45', '#5d3a44', '#c9523f', '#e0a13d', '#4d6b3f'];
const WALL = { z: -0.78, high: 0.5 };

const SEAT = { x: 0.78, z: 0.6, free: 0.25 };
const MOUND = { x: -0.42, z: 0.52, wide: 0.6, deep: 0.34, high: 0.26 };
function landAt(x, z) {
  const back = clamp((0.9 - z) / 2.1);
  return 0.02 + back * 0.2 + span(x, 0.4, 2.0) * 0.12 * back + Math.sin(x * 2.9 + z * 2.1) * 0.013 + Math.sin(x * 6.1 - z * 3.7) * 0.006;
}
function groundAt(x, z) {
  const r = Math.hypot((x - MOUND.x) / MOUND.wide, (z - MOUND.z) / MOUND.deep);
  return landAt(x, z) + MOUND.high * smooth(clamp(1.12 - r)) * (0.94 + Math.sin(x * 14) * 0.05);
}
const on = (x, z, lift = 0) => [x, groundAt(x, z) + lift, z];
function toneAt(x, z) {
  const seed = Math.round(x * 19) + Math.round(z * 19) * 43;
  const pick = (list) => list[Math.floor(luck(seed) * list.length)];
  const worn = Math.sin(x * 2.7 + z * 1.9 + 1) + Math.sin(z * 5.1 - x * 3.3) * 0.7 + (luck(seed + 9) - 0.5) * 0.34;
  const path = Math.abs(z - 0.02 - Math.sin(x * 1.6) * 0.16) < 0.1 + Math.sin(x * 5) * 0.04 && x > -0.9;
  return worn > 0.98 || (path && worn > -0.7) ? pick(CLAY) : pick(LAWN);
}

function wall() {
  const bays = 8;
  const x = (i) => mix(-2.14, 2.14, i / bays);
  return [
    ...many(bays, (i) => {
      const [middle, floor] = [(x(i) + x(i + 1)) / 2, landAt((x(i) + x(i + 1)) / 2, WALL.z) - 0.03];
      const wide = x(i + 1) - x(i) - 0.02;
      return [
        ...many(4, (k) => [[pad(wide, 0.122, 0.032, 0.006), PANEL[(i + k * 2) % 3], [middle, floor + 0.064 + k * 0.126, WALL.z]]]), [box(wide, 0.5, 0.018), '#b3b6b6', [middle, floor + 0.25, WALL.z]],
        ...many(3, (k) => [[ball(1, 9, 5), ['#b9c0b2', '#c3bdb4', '#aab39f'][k], [middle + (luck(i * 5 + k) - 0.5) * wide * 0.7, floor + 0.06 + luck(i + k * 7) * 0.34, WALL.z + 0.0155], [], [0.05 + luck(i + k) * 0.06, 0.02 + luck(k + i * 3) * 0.03, 0.0022]]]),
      ];
    }),
    ...many(bays + 1, (i) => {
      const floor = landAt(clamp(x(i), -2.1, 2.1), WALL.z) - 0.04;
      return [[pad(0.048, 0.57, 0.06, 0.006), PANEL[i % 3], [x(i), floor + 0.285, WALL.z]]];
    }),
  ];
}

function beyond() {
  return [
    ...tree([-1.66, 0.14, -1.02], { tall: 1.0, crown: 0.42, squat: 0.62, seed: 2, greens: MIST, bark: '#7d857f', lumps: 8 }), ...tree([-0.72, 0.14, -1.06], { tall: 1.26, crown: 0.38, squat: 0.5, seed: 6, greens: ['#7fae93', '#8dbba0', '#719f86'], bark: '#7d857f', lumps: 8 }), ...tree([0.28, 0.14, -1.04], { tall: 0.94, crown: 0.42, squat: 0.6, seed: 9, greens: MIST, bark: '#7d857f', lumps: 8 }), ...tree([1.16, 0.18, -1.05], { tall: 1.12, crown: 0.4, squat: 0.62, seed: 13, greens: ['#7fae93', '#8dbba0', '#719f86'], bark: '#7d857f', lumps: 8 }),
    ...many(4, (i) => many(6, (k) => [[boulder(i * 6 + k, 11, 8, 0.07), ['#ffffff', '#eef2fa', '#f8f5fb'][k % 3], [[-1.2, -0.2, 0.74, 1.72][i] + (k - 2.5) * 0.09, [1.04, 0.92, 0.98, 1.06][i] + Math.sin(k * 2.1) * 0.02, -0.86 + (k % 2) * 0.03], [], [0.09 + luck(i + k) * 0.03, 0.042 + luck(k * 3 + i) * 0.016, 0.045]]])),
  ];
}

const PLANT = { x: -1.5, z: -0.22 };
function giant() {
  const leaves = many(23, (i) => {
    const ring = i < 6 ? 0 : i < 14 ? 1 : 2;
    const turn = [i * 1.05, (i - 6) * 0.79 + 0.3, (i - 14) * 0.7 + 0.1][ring];
    const [reach, high] = [[0.1, 0.72], [0.25, 0.46], [0.36, 0.2]][ring];
    const top = [PLANT.x + Math.sin(turn) * reach, groundAt(PLANT.x, PLANT.z) + high + luck(i) * 0.1, PLANT.z + Math.cos(turn) * reach * 0.74];
    return [
      [tube([on(PLANT.x + Math.sin(turn) * 0.04, PLANT.z + Math.cos(turn) * 0.04, -0.02), [mix(PLANT.x, top[0], 0.45), mix(groundAt(PLANT.x, PLANT.z), top[1], 0.66), mix(PLANT.z, top[2], 0.45)], top], 0.0105, { sides: 5, segments: 7, thin: 0.6 }), '#7fb559'],
      [broadleaf(turn, { long: 0.4 - ring * 0.02, wide: 0.17, rise: [0.55, 0.3, 0.16][ring], drop: [0.72, 0.84, 0.8][ring], split: 0.6, steps: 18 }), GIANT[i % 4], top, [], 1, { sway: 0.24 }],
    ];
  });
  return [...leaves, ...tuft(on(PLANT.x, PLANT.z + 0.08, -0.01), 0.16, 3, GIANT, 7, { steps: 4 })];
}

const OLD = { x: 1.2, z: -0.16 };
function oldTree() {
  const [x, , z] = on(OLD.x, OLD.z);
  const y = groundAt(OLD.x, OLD.z);
  const bend = (t) => [x + 0.02 + t * 0.12 + t * t * 0.3, y + t * 1.42, z - t * 0.16];
  const spots = many(30, (i) => {
    const t = 0.1 + luck(i * 3.1) * 0.84;
    const [a, b, c] = bend(t);
    const turn = (luck(i * 1.7) - 0.5) * 2.6;
    const wide = mix(0.106, 0.048, t);
    return [[ball(1, 7, 5), LICHEN[i % 3], [a + Math.sin(turn) * wide * 0.96, b, c + Math.cos(turn) * wide * 0.96], [0, turn, 0.2], [0.018 + luck(i) * 0.02, 0.014 + luck(i + 2) * 0.022, 0.0035]]];
  });
  const crown = [[0.38, 1.5, -0.14, 0.3], [0.1, 1.44, -0.1, 0.25], [0.62, 1.4, -0.2, 0.25], [0.3, 1.68, -0.24, 0.25], [0.56, 1.62, -0.06, 0.21], [0.06, 1.6, -0.24, 0.21], [0.36, 1.36, 0.06, 0.18]];
  return [
    [tube(Array.from({ length: 9 }, (_, i) => bend(i / 8)), 0.104, { sides: 11, segments: 26, thin: 0.42 }), TRUNK], ...many(6, (i) => [along([x + 0.02, y + 0.09, z], [x + Math.sin(i * 1.05) * 0.2, groundAt(x + Math.sin(i * 1.05) * 0.2, z + Math.cos(i * 1.05) * 0.17) - 0.01, z + Math.cos(i * 1.05) * 0.17], 0.055, TRUNK, { sides: 7, thin: 0.022 })]),
    along(bend(0.62), [x + 0.02, y + 1.38, z - 0.06], 0.046, TRUNK, { sides: 8, thin: 0.022 }), along(bend(0.74), [x + 0.62, y + 1.36, z - 0.18], 0.042, TRUNK, { sides: 8, thin: 0.02 }), ...spots,
    [rod(0.082, 0.34, 11, 0.066), TRUNK, [x - 0.16, y + 0.15, z + 0.08], [0, 0, 0.16]], [rod(0.062, 0.006, 11), '#dcc7a8', [x - 0.187, y + 0.319, z + 0.08], [0, 0, 0.16]], ...[[-0.15, 0.2, 0.152, 0.03], [-0.1, 0.1, 0.16, 0.024], [0.06, 0.34, 0.088, 0.026]].flatMap(([a, b, c, size]) => [[ball(size, 9, 7), TRUNK, [x + a, y + b, z + c - size * 0.5], [], [1.2, 1.1, 0.9]], [ball(size * 0.56, 8, 6), '#4d4347', [x + a, y + b, z + c + size * 0.1], [], [1, 1.1, 0.7]]]),
    ...crown.flatMap(([a, b, c, size], i) => [[boulder(i + 30, 10, 8, 0.2), ['#4f8f4e', '#5d9e58', '#447f46'][i % 3], [x + a, y + b, z + c], [0, i, 0], [size, size * 0.78, size * 0.9], { sway: 0.1 }], ...foliage([x + a, y + b, z + c], [size, size * 0.78, size * 0.9], 44, 0.13, i * 3, ['#5d9e58', '#72b165', '#4f8f4e', '#86c272'], { sway: 0.1 }, { lump: i + 30, rough: 0.2, turn: i })]),
  ];
}

function planting() {
  const croton = (x, z, size, seed) => [
    ...many(26, (i) => {
      const [turn, high] = [i * 2.4 + seed, (i / 26) * size * 1.2];
      return [[broadleaf(turn, { long: size * (0.66 - (i / 26) * 0.26), wide: size * 0.135, rise: 0.75, drop: 0.55, steps: 4 }), CROTON[Math.floor(luck(i * 1.3 + seed) * 5)], on(x, z, high), [], 1, { sway: 0.5 }]];
    }), [rod(size * 0.06, size * 1.2, 6), '#7d6a5a', on(x, z, size * 0.6)],
  ];
  const yucca = (x, z, high, size) => [
    [rod(0.032, high, 9, 0.024), '#a5907b', on(x, z, high / 2)], ...many(5, (i) => [[rod(0.036 - i * 0.002, 0.012, 9), '#8f7b69', on(x, z, (i + 0.5) * (high / 5))]]), ...many(46, (i) => {
      const t = i / 46;
      return [[broadleaf(i * 2.4, { long: size * (0.74 + luck(i) * 0.26), wide: size * 0.04, rise: 1.5 - t * 1.9 + 0.3, drop: 0.2 + t * 0.26, steps: 4 }), ['#6fa564', '#82b672', '#5e9458'][i % 3], on(x, z, high), [], 1, { sway: 0.2 }]];
    }),
  ];
  const sapling = (x, z, high, seed) => [
    ...many(4, (k) => [along(on(x, z, k * 0.05), [x + Math.sin(k * 1.7 + seed) * high * 0.34, groundAt(x, z) + high * (0.68 + k * 0.1), z + Math.cos(k * 1.7 + seed) * high * 0.24], 0.0135 - k * 0.0015, '#8a7668', { sides: 6, thin: 0.005 })]),
    ...many(4, (k) => many(10, (i) => {
      const t = 0.5 + (i / 10) * 0.56;
      return [[broadleaf(i * 2.2 + k, { long: 0.125, wide: 0.034, rise: 0.5, drop: 0.55, steps: 5 }), ['#6fae52', '#86c262', '#5c9a48'][(i + k) % 3], [x + Math.sin(k * 1.7 + seed) * high * 0.34 * t, mix(groundAt(x, z) + k * 0.05, groundAt(x, z) + high * (0.68 + k * 0.1), t), z + Math.cos(k * 1.7 + seed) * high * 0.24 * t], [], 1, { sway: 0.3 }]];
    })),
  ];
  return [
    ...[[-0.86, -0.6, 0.19], [-0.5, -0.62, 0.23], [-0.16, -0.61, 0.2], [0.2, -0.62, 0.24], [0.56, -0.61, 0.2], [0.86, -0.6, 0.17]].flatMap(([x, z, size], i) => croton(x, z, size, i * 2)), ...yucca(1.92, -0.42, 0.62, 0.42), ...sapling(0.44, -0.12, 0.62, 1), ...sapling(-0.66, -0.16, 0.52, 3),
    ...palm(on(-2.02, -0.5, -0.03), { tall: 1.3, leanX: 0.1, leanZ: 0.02, seed: 6, reach: 0.6, fronds: 11, wide: 0.05, trunk: ['#b0a192', '#9b8d80'], greens: ['#5f9f52', '#78b562', '#508d48'], nuts: 2 }),
  ];
}

function mound() {
  const log = (x, z, long, size, turn, lift, color = '#b5a193') => placed([[rod(size, long, 10, size * 0.92).rotateZ(Math.PI / 2), color, [0, 0, 0]], ...[-1, 1].flatMap((side) => [[rod(size * 0.84, 0.004, 12).rotateZ(Math.PI / 2), '#e3cba9', [side * (long / 2 + 0.001), 0, 0]], [rod(size * 0.42, 0.005, 10).rotateZ(Math.PI / 2), '#c9a982', [side * (long / 2 + 0.002), 0, 0]]]), ...many(5, (i) => [[ball(1, 7, 5), LICHEN[i % 3], [(luck(i * 3 + long) - 0.5) * long * 0.8, size * 0.5, size * 0.76], [0, 0, 0], [0.024, 0.01, 0.01]]])], on(x, z, lift), turn);
  const bloom = many(44, (i) => {
    const [turn, far] = [i * 2.4, Math.sqrt((i + 0.5) / 44) * 1.02];
    const [x, z] = [MOUND.x + Math.cos(turn) * MOUND.wide * far, MOUND.z + Math.sin(turn) * MOUND.deep * far];
    if (z > 0.7 && Math.abs(x - MOUND.x) < 0.36) return [];
    const stem = 0.055 + luck(i) * 0.045;
    return [...flower(on(x, z, stem), 0.036 + luck(i * 3) * 0.01, ['#ffe04a', '#ffd52e', '#ffe97a'][i % 3], { eye: '#f0a024', petals: 6, stem, turn: i }), ...(i % 2 ? tuft(on(x, z, -0.01), 0.09, i, ['#6fb04f', '#86c360', '#5c9c44'], 5, { steps: 3 }) : [])];
  });
  const cover = many(26, (i) => {
    const [turn, far] = [i * 2.4 + 1, Math.sqrt((i + 0.5) / 26) * 0.96];
    const [x, z] = [MOUND.x + Math.cos(turn) * MOUND.wide * far, MOUND.z + Math.sin(turn) * MOUND.deep * far];
    if (z > 0.6 && Math.abs(x - MOUND.x) < 0.34) return [];
    const size = 0.062 + luck(i * 3) * 0.03;
    return [[boulder(i, 7, 5, 0.2), ['#6fae52', '#82c05f', '#5f9c48'][i % 3], on(x, z, size * 0.1), [0, i, 0], [size * 1.1, size * 0.6, size], { sway: 0.4 }], ...foliage(on(x, z, size * 0.1), [size * 1.1, size * 0.6, size], 22, size * 0.72, i, ['#82c05f', '#9ad574', '#6fae52'], { sway: 0.4 }, { lump: i, rough: 0.2, turn: i })];
  });
  return [
    ...bloom, ...cover, ...log(MOUND.x + 0.02, 0.9, 0.96, 0.052, 0.05, 0.036), ...log(MOUND.x - 0.02, 0.77, 0.5, 0.032, -0.04, 0.02, '#a8968a'), ...log(MOUND.x + 0.03, 0.735, 0.46, 0.03, 0.03, 0.052, '#bcaaa0'), ...log(MOUND.x - 0.01, 0.69, 0.42, 0.028, -0.02, 0.064, '#a8968a'),
  ];
}

function corner() {
  const [x, z] = [1.62, 0.64];
  return [
    [rod(0.07, 0.3, 9, 0.05), '#a8998c', on(x, z, 0.13), [0, 0, 0.2]], ...many(6, (i) => [along(on(x - 0.03 + (i % 3) * 0.02, z, 0.24), [x - 0.1 + i * 0.03, groundAt(x, z) + 0.36 + luck(i) * 0.1, z + (i % 2 ? 0.03 : -0.03)], 0.015, ['#d9b48c', '#c49a74', '#e6c7a2'][i % 3], { sides: 4, thin: 0.002 })]), along(on(x + 0.06, z + 0.06, 0.01), on(x + 0.38, z + 0.14, 0.04), 0.04, '#b5a193', { sides: 8, thin: 0.026 }),
    ...bush(on(1.34, 0.76, -0.02), 0.13, 5, ['#86c95c', '#9ad86c', '#72b64e'], { tall: 1.1, lumps: 6 }), ...bush(on(1.86, 0.44, -0.02), 0.11, 8, ['#86c95c', '#9ad86c', '#72b64e'], { lumps: 5 }),
    ...[[-2.0, 0.34, 0.07], [-1.84, 0.44, 0.05], [-1.94, 0.5, 0.04]].map(([a, b, size], i) => [boulder(i + 2, 9, 7, 0.2), ['#b5b2ae', '#a5a29f'][i % 2], on(a, b, size * 0.3), [i, 0, 0], [size * 1.2, size * 0.8, size]]),
    ...placed([[pad(0.32, 0.018, 0.25, 0.006), '#e5dcc6', [0, 0.006, 0]], [pad(0.13, 0.012, 0.13, 0.004), '#6d6a6c', [0, 0.014, 0]], [rod(0.016, 0.004, 10), '#4e4b50', [0, 0.021, 0.03]]], on(-1.66, 0.72, 0.004), 0.16),
    ...many(64, (i) => {
      const [a, b] = [mix(-2.1, 2.1, luck(i * 2.9)), mix(-0.56, 1.13, luck(i * 4.3 + 2))];
      return toneAt(a, b) !== undefined && !CLAY.includes(toneAt(a, b)) && Math.hypot(a + 1.66, b - 0.72) > 0.24 && Math.hypot((a - MOUND.x) / 0.62, (b - MOUND.z) / 0.5) > 1 && Math.hypot(a - SEAT.x, b - SEAT.z) > SEAT.free ? tuft(on(a, b, -0.008), 0.05 + luck(i) * 0.03, i, LAWN, 5, { steps: 3 }) : [];
    }),
    ...many(26, (i) => {
      const [a, b] = [mix(0.2, 2.0, luck(i * 6.1)), mix(-0.4, 1.05, luck(i * 2.7))];
      return Math.hypot(a - SEAT.x, b - SEAT.z) > SEAT.free ? [dryLeaf(on(a, b, 0.01), 0.026 + luck(i) * 0.016, i)] : [];
    }),
  ];
}

export const shapes = {
  body: () => [[terrain(groundAt, toneAt, { wide: 96, deep: 56, lip: '#93c060', side: '#b08a78' }), '#ffffff'], ...wall(), ...beyond(), ...mound(), ...corner()],
  green: () => [...giant(), ...oldTree(), ...planting()],
  wing: () => [[surface([[[0, 0, 0.026], [0.03, 0, 0.046], [0.056, 0, 0.034]], [[0, 0, 0], [0.032, 0, 0.002], [0.05, 0, 0.004]], [[0, 0, -0.024], [0.022, 0, -0.036], [0.036, 0, -0.026]]]), '#ffffff', [0, 0, 0], [], 1, { isDyed: true }]],
  hound: () => sculptHound(),
};

export function createGarden(kit, ink, crowded, made) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(made.body, ink), new THREE.Mesh(made.green, ink));
  const hound = createHound(made.hound, { size: 0.84 });
  root.add(hound.root);
  const seat = new THREE.Object3D();
  const tone = new THREE.Color();
  const wings = new THREE.InstancedMesh(made.wing, crowded, 18);
  Array.from({ length: 18 }, (_, i) => wings.setColorAt(i, tone.set(['#ffb03a', '#ff8fc8', '#8fc7ff', '#fff3b0'][Math.floor(i / 2) % 4])));
  const sparks = new THREE.InstancedMesh(ball(1, 7, 5), new THREE.MeshBasicMaterial({ fog: false }), 30);
  const blur = new THREE.InstancedMesh(ball(1, 9, 7), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, color: '#5a4a10' }), 30);
  [sparks, blur].forEach((mesh) => {
    mesh.userData.isGlow = true;
  });
  [wings, sparks, blur].forEach((mesh) => {
    mesh.frustumCulled = false;
    root.add(mesh);
  });
  const [dim, lit] = [new THREE.Color('#8a7a3a'), new THREE.Color('#fff2a0')];
  const wake = createWaker(1.2);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 1 : time;
    const shown = since > 0 && since < 6 && !still;
    const wild = shown ? smooth(clamp(since * 1.2)) * smooth(clamp((6 - since) * 0.6)) : 0;
    for (let i = 0; i < 18; i += 2) {
      const own = i / 2;
      const t = clock * (0.34 + luck(own) * 0.16) + own * 1.9;
      const home = own < 6 ? [MOUND.x + Math.sin(own * 2.4) * 0.34, 0.52, MOUND.z + Math.cos(own * 2.4) * 0.16] : [0.1 + (own - 6) * 0.42, 0.56, -0.38];
      const [x, y, z] = [home[0] + Math.sin(t) * (0.2 + wild * 0.22), home[1] + Math.sin(t * 2.3) * 0.07 + wild * (0.22 + luck(own) * 0.3), home[2] + Math.cos(t * 1.3) * (0.14 + wild * 0.1)];
      const heading = Math.atan2(Math.cos(t), -Math.sin(t * 1.3));
      const flap = 0.35 + Math.sin(clock * 13 + own * 2) * 0.85;
      [-1, 1].forEach((side, k) => {
        seat.position.set(x, y, z);
        seat.rotation.set(0, heading, side * flap, 'YXZ');
        seat.scale.set(side * 0.92 * level + 0.0001, 0.92 * level + 0.0001, 0.92 * level + 0.0001);
        seat.updateMatrix();
        wings.setMatrixAt(i + k, seat.matrix);
      });
    }
    wings.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 30; i += 1) {
      const t = clock * (0.16 + luck(i) * 0.12) + i * 1.7;
      const pulse = clamp(0.5 + Math.sin(clock * (1.3 + luck(i * 3)) + i * 2.2) * 0.75) * level;
      seat.position.set(clamp(mix(-2.0, 2.0, luck(i * 2.7)) + Math.sin(t) * 0.16, -2.1, 2.1), 0.3 + luck(i * 5) * 0.62 + Math.sin(t * 1.9) * 0.07 + wild * (0.16 + luck(i + 4) * 0.4), mix(-0.5, 1.0, luck(i * 4.1 + 1)) + Math.cos(t * 1.2) * 0.1);
      seat.rotation.set(0, 0, 0);
      seat.scale.setScalar((0.0075 + wild * 0.0035) * (0.4 + level * 0.6));
      seat.updateMatrix();
      sparks.setMatrixAt(i, seat.matrix);
      sparks.setColorAt(i, tone.lerpColors(dim, lit, Math.max(pulse, wild)));
      seat.scale.setScalar(Math.max(0.0001, (0.024 + wild * 0.014) * Math.max(pulse, wild * level)));
      seat.updateMatrix();
      blur.setMatrixAt(i, seat.matrix);
    }
    [sparks, blur].forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
    });
    sparks.instanceColor.needsUpdate = true;
    const glad = shown ? clamp(since * 3) * clamp((5 - since) * 1.4) : 0;
    hound.perch(groundAt, SEAT.x, SEAT.z, -0.45 + glad * 0.25);
    hound.pose({ hop: shown ? Math.abs(Math.sin(since * 5.4)) * 0.1 * glad : 0, time: clock, sit: (1 - glad) * 0.95, wag: still ? 0 : 0.3 + glad * 0.8, look: still ? 0 : Math.sin(clock * 0.4) * 0.6 * (1 - glad), nod: -0.05 - glad * 0.3, pant: 0.35 + glad * 0.6 });
  } };
}
