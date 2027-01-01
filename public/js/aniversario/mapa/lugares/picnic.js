import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, blade, box, lathe, ring, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createWaker, flat, luck, many, mix, pad, placed, smooth, span, terrain, tube } from './place-kit.js';
import { bamboo, boulder, broadleaf, bush, dryLeaf, palm, tree, tuft } from './place-nature.js';
import { jeep } from './place-cars.js';
import { createHound } from './place-hound.js';
import { sculptHound } from './place-hound-sculpt.js';
import { PLACE } from './places.js';

const GRASS = ['#8ccf62', '#9bd86e', '#7dc457', '#a9e07c'];
const SHADED = ['#6fae55', '#7dba60', '#64a24e'];
const EARTH = ['#b89d86', '#ab907a', '#c2a992'];
const REDWOOD = ['#a8343a', '#b8424a', '#96292f'];
const STONES = ['#a7a49a', '#8f9292', '#bcb6a6', '#7f8486'];
const PADS = ['#b4e08b', '#9fd57b', '#c6eaa0', '#8cc96d'];
const POND = '#2f6a62';
const STREAM = '#6db7b9';
const FOAM = '#e2f6f3';
const CREAM = '#fbf0db';
const PLUSH = '#7f97b8';

const way = new THREE.CatmullRomCurve3([[0.32, -1.3], [0.12, -0.92], [-0.24, -0.62], [-0.2, -0.24], [-0.5, 0.04], [-0.72, 0.3]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(48).map(({ x, z }) => [x, z]);
const LAKE = { x: -1.02, z: 0.5, wide: 0.72, deep: 0.4, level: -0.035 };
const LAP = { x: 1.04, z: 0.56, wide: 0.86, deep: 0.53 };
const bank = (t) => mix(0.13, 0.1, Math.sin(t * 9) * 0.5 + 0.5);

function baseAt(x, z) {
  const back = clamp((-z + 0.16) / 1.4);
  const hill = back ** 1.25 * mix(0.3, 0.78, span(x, 0.0, 1.5)) + span(-x, 1.0, 2.1) * back * 0.16;
  return hill + Math.sin(x * 2.6 + z * 1.4) * 0.014 * (0.4 + back);
}
const levels = way.map(([x, z], i) => mix(baseAt(x, z) - 0.03, LAKE.level, smooth(clamp((i / (way.length - 1) - 0.72) / 0.28))));
function streamAt(x, z) {
  let [best, at] = [9, 0];
  way.forEach(([a, b], i) => {
    const far = Math.hypot(x - a, z - b);
    if (far < best) [best, at] = [far, i];
  });
  return { far: best, t: at / (way.length - 1), level: levels[at] };
}
const lakeAt = (x, z) => {
  const turn = Math.atan2((z - LAKE.z) / LAKE.deep, (x - LAKE.x) / LAKE.wide);
  return Math.hypot((x - LAKE.x) / LAKE.wide, (z - LAKE.z) / LAKE.deep) / (1 + Math.sin(turn * 3 + 1) * 0.05 + Math.sin(turn * 5) * 0.03);
};
function groundAt(x, z) {
  const { far, t, level } = streamAt(x, z);
  const cut = 1 - span(far, bank(t) * 0.66, bank(t) * 1.7);
  const bowl = 1 - span(lakeAt(x, z), 0.84, 1.2);
  return mix(mix(baseAt(x, z), level - 0.075, cut), LAKE.level - 0.08, bowl);
}
const bright = (x, z) => span(x + z * 0.12, -0.5, 0.25);
function toneAt(x, z) {
  const seed = Math.round(x * 17) + Math.round(z * 17) * 41;
  const { far } = streamAt(x, z);
  if (far < 0.13 || lakeAt(x, z) < 1.08) return EARTH[Math.floor(luck(seed) * 3)];
  const patch = Math.sin(x * 4.1 + z * 2.2) + Math.sin(z * 6.3 - x * 2.4);
  if (x < -0.2 && patch > 0.55) return EARTH[Math.floor(luck(seed) * 3)];
  return luck(seed + 5) < bright(x, z) ? GRASS[Math.floor(luck(seed) * 4)] : SHADED[Math.floor(luck(seed) * 3)];
}

function water() {
  const ribbon = way.map(([x, z], i) => {
    const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    const half = bank(i / (way.length - 1)) * 1.2;
    return [1, 0, -1].map((side) => [x + dx * half * side, levels[i], z + dz * half * side]);
  });
  const shore = Array.from({ length: 41 }, (_, i) => {
    const turn = (i / 40) * TAU;
    return [[LAKE.x, LAKE.level, LAKE.z], [LAKE.x + Math.cos(turn) * LAKE.wide * 1.1, LAKE.level, LAKE.z + Math.sin(turn) * LAKE.deep * 1.1]];
  });
  return [[surface(ribbon), STREAM], [surface(shore), POND]];
}

function lilies() {
  const pads = [];
  for (let i = 0; pads.length < 78 && i < 700; i += 1) {
    const [turn, near] = [luck(i) * TAU, Math.sqrt(luck(i + 300)) * 0.93];
    const [x, z] = [LAKE.x + Math.cos(turn) * LAKE.wide * near, LAKE.z + Math.sin(turn) * LAKE.deep * near];
    const size = 0.026 + luck(i + 90) * 0.034;
    const crowd = span(Math.sin(x * 5.2 + 1.4) + (LAKE.z - z) * 1.6, -0.75, 0.2);
    if (luck(i + 40) < crowd && pads.every(([a, b, own]) => Math.hypot(a - x, b - z) > (own + size) * 0.94) && lakeAt(x, z) < 0.94) pads.push([x, z, size, i]);
  }
  return pads.flatMap(([x, z, size, seed]) => [
    [new THREE.CylinderGeometry(size, size, 0.007, 14, 1, false, seed, 5.7), PADS[seed % 4], [x, LAKE.level + 0.007, z]],
    ...(seed % 9 === 0 ? [...many(7, (k) => [[ball(0.012, 6, 4), k % 2 ? '#ffd0e2' : '#fff4f8', [x + Math.sin((k / 7) * TAU) * 0.014, LAKE.level + 0.024, z + Math.cos((k / 7) * TAU) * 0.014], [0.5, (k / 7) * TAU, 0], [0.6, 0.5, 1.4]]]), [ball(0.008, 6, 4), '#ffd45c', [x, LAKE.level + 0.03, z]]] : []),
  ]);
}

const on = (x, z, lift = 0) => [x, groundAt(x, z) + lift, z];

function furniture() {
  const plank = (x, y, z, wide, deep, thick, tone, tilt = 0) => [pad(wide, thick, deep, 0.008), REDWOOD[tone % 3], [x, y, z], [tilt, 0, 0]];
  const bench = [
    ...[0, 1].map((i) => plank(0, 0.17, 0.06 - i * 0.085, 0.78, 0.076, 0.024, i)), plank(0, 0.27, -0.085, 0.78, 0.022, 0.07, 2, -0.18), [flat([[-0.39, 0], [0.39, 0], [0.39, 0.03], [0.2, 0.066], [0, 0.078], [-0.2, 0.066], [-0.39, 0.03]], 0.022, 0.005), REDWOOD[1], [0, 0.325, -0.096], [-0.18, 0, 0]],
    ...[-0.31, 0.31].flatMap((x) => [along([x, -0.03, 0.075], [x, 0.16, 0.055], 0.017, '#6d3a30', { sides: 6 }), along([x, -0.03, -0.095], [x, 0.37, -0.105], 0.017, '#6d3a30', { sides: 6 }), [box(0.03, 0.026, 0.19), '#6d3a30', [x, 0.148, -0.01]]]),
  ];
  const table = [
    ...many(4, (i) => [plank(0, 0.27, -0.105 + i * 0.07, 0.62, 0.062, 0.022, i)]), ...[-0.24, 0.24].map((z) => plank(0, 0.155, z, 0.62, 0.075, 0.02, 1)),
    ...[-0.22, 0.22].flatMap((x) => [along([x, -0.03, 0.17], [x, 0.26, -0.03], 0.015, '#6d3a30', { sides: 6 }), along([x, -0.03, -0.17], [x, 0.26, 0.03], 0.015, '#6d3a30', { sides: 6 }), [box(0.026, 0.024, 0.52), '#6d3a30', [x, 0.138, 0]]]),
  ];
  return [...placed(bench, on(-1.0, -0.12), 0.06, 1.08), ...placed(table, on(-1.72, -0.06), 0.42, 0.98)];
}

function feast() {
  const [cols, rows] = [30, 20];
  const [wide, deep] = [1.16, 0.7];
  const cloth = (u, v) => {
    const [x, z] = [LAP.x + (u - 0.5) * wide + Math.sin(v * 6) * 0.01 + (v - 0.5) * -0.1, LAP.z + (v - 0.5) * deep + Math.sin(u * 8) * 0.009];
    const edge = Math.min(u, v, 1 - u, 1 - v);
    return [x, groundAt(x, z) + 0.012 + (Math.sin(u * 17 + v * 7) * 0.5 + Math.sin(v * 15 - u * 9) * 0.5) * 0.0085 * (1 - span(edge, 0.05, 0.3) * 0.45) - (edge < 0.01 ? 0.01 : 0), z];
  };
  const [x, z] = [LAP.x - 0.2, LAP.z + 0.02];
  const y = groundAt(x, z) + 0.022;
  const icing = [[[-0.055, 0.02], [-0.03, 0.045], [-0.005, 0.02], [0.02, 0.045], [0.045, 0.02], [0.062, 0.03]], [[-0.066, -0.022], [-0.045, -0.004], [-0.026, -0.024], [-0.004, -0.004], [0.018, -0.024], [0.04, -0.005], [0.064, -0.02]]];
  return [
    [surface(Array.from({ length: rows + 1 }, (_, v) => Array.from({ length: cols + 1 }, (_, u) => cloth(u / cols, 1 - v / rows)))), CREAM],
    ...placed([
      [rod(0.158, 0.012, 30), '#f6d9a4', [0, 0.006, 0]], [lathe([[0.138, 0.012], [0.138, 0.094], [0.134, 0.106], [0.122, 0.112], [0.001, 0.112]], 32), '#fffdf8', [0, 0, 0]], [ring(0.137, 0.0085, 6, 32), '#fff4ea', [0, 0.018, 0], [Math.PI / 2, 0, 0]],
      ...icing.map((line) => [tube(line.map(([a, b]) => [a, 0.1145, -b]), 0.0052, { sides: 5, segments: 34 }), '#d5304a']), ...[-1, 1].map((side) => [ball(0.017, 9, 6), '#d5304a', [side * 0.0125, 0.115, 0.066], [0, side * 0.7, 0], [1, 0.34, 1.5]]),
    ], [x, y, z], 0.05, 1.12),
    ...placed([[pad(0.1, 0.052, 0.09, 0.018), '#fffefb', [0, 0.028, 0]], [pad(0.104, 0.03, 0.094, 0.014), '#ffffff', [0, 0.07, 0]], [box(0.106, 0.004, 0.096), '#e2ddd2', [0, 0.0545, 0]], [rod(0.0075, 0.004, 10).rotateX(Math.PI / 2), '#e8b75d', [0, 0.056, 0.049]]], [LAP.x + 0.1, groundAt(LAP.x + 0.1, LAP.z - 0.13) + 0.024, LAP.z - 0.13], -0.35, 1.25),
    ...placed([[box(0.15, 0.004, 0.1), '#e8cf9c', [0, 0.002, 0]], [flat([[-0.074, 0.049], [0.074, 0.049], [0, -0.012]], 0.004).rotateX(-Math.PI / 2), '#d9b97e', [0, 0.005, 0]], [ball(0.01, 7, 5), '#e8357f', [0, 0.008, 0.005], [], [1, 0.4, 1]]], [LAP.x + 0.27, groundAt(LAP.x + 0.27, LAP.z - 0.1) + 0.024, LAP.z - 0.1], 0.35),
    ...placed([[lathe([[0.001, 0], [0.03, 0], [0.033, 0.012], [0.033, 0.07], [0.029, 0.082], [0.033, 0.094], [0.031, 0.122], [0.012, 0.15], [0.012, 0.165]], 16), '#4a2424', [0, 0, 0]], [rod(0.0338, 0.044, 16), '#e23b3b', [0, 0.046, 0]], [box(0.03, 0.008, 0.004), '#fff4ea', [0, 0.048, 0.0335]], [rod(0.0145, 0.018, 12), '#e23b3b', [0, 0.172, 0]]], [LAP.x + 0.38, groundAt(LAP.x + 0.38, LAP.z + 0.14) + 0.02, LAP.z + 0.14], 0.4, 1.12),
    ...placed([[surface([[-1, 1].map((s) => [s * 0.062, 0.022, -0.09]), [-1, 1].map((s) => [s * 0.066, 0.034, -0.075]), [-1, 1].map((s) => [s * 0.06, 0.056, -0.02]), [-1, 1].map((s) => [s * 0.06, 0.056, 0.03]), [-1, 1].map((s) => [s * 0.066, 0.03, 0.078]), [-1, 1].map((s) => [s * 0.062, 0.018, 0.092])]), '#e8512f'], [pad(0.124, 0.15, 0.036, 0.016).rotateX(-Math.PI / 2), '#d8412a', [0, 0.022, 0]], [ball(0.032, 12, 6), '#ffd257', [0, 0.05, 0.005], [], [1, 0.36, 1]], ...many(4, (i) => [[flat([[-0.018, -0.012], [0.018, -0.012], [0, 0.02]], 0.005).rotateX(-Math.PI / 2), '#f7b347', [0.01 + i * 0.03 - 0.05, 0.008, 0.13 + (i % 2) * 0.02], [0, i * 1.3, 0]]])], [LAP.x + 0.16, groundAt(LAP.x + 0.16, LAP.z + 0.13) + 0.02, LAP.z + 0.13], 0.7),
    ...placed([[pad(0.25, 0.18, 0.05, 0.03).rotateX(-Math.PI / 2), PLUSH, [0, 0.024, 0]], [pad(0.24, 0.17, 0.045, 0.03).rotateX(-Math.PI / 2), '#8fa6c6', [0.004, 0.062, 0]], ...many(5, (i) => [[box(0.004, 0.006, 0.16), '#a7bbd6', [-0.09 + i * 0.045, 0.086, 0]]])], [LAP.x - 0.4, groundAt(LAP.x - 0.4, LAP.z - 0.2) + 0.012, LAP.z - 0.2], 0.24),
  ];
}

const sneaker = (tone) => [
  [pad(0.05, 0.128, 0.018, 0.024).rotateX(-Math.PI / 2), '#ffffff', [0, 0.009, 0]], [box(0.051, 0.004, 0.09), '#d9485a', [0, 0.0135, 0]], [flat([[-0.058, 0.016], [0.058, 0.016], [0.06, 0.03], [0.034, 0.042], [0.006, 0.056], [-0.008, 0.078], [-0.056, 0.082], [-0.06, 0.05]], 0.028, 0.009).rotateY(-Math.PI / 2), tone, [0, 0, 0]],
  [ball(0.021, 11, 8), '#ffffff', [0, 0.023, 0.043], [], [1.02, 0.66, 0.9]], [box(0.026, 0.006, 0.036), '#7f7c88', [0, 0.0795, -0.033]], ...many(4, (i) => [[rod(0.0032, 0.03, 5).rotateZ(Math.PI / 2), '#b9bfca', [0, 0.0735 - i * 0.0085, -0.004 + i * 0.0095]]]), ...[-1, 1].map((side) => [rod(0.0125, 0.003, 12).rotateZ(Math.PI / 2), '#5c6170', [side * 0.0232, 0.056, -0.034]]),
];

function wilds() {
  const rows = [[-0.5, 0.86, 2.14], [-0.98, 0.95, 2.1]].flatMap(([z, from, to], n) => many(Math.round((to - from) / 0.075), (i) => {
    const x = from + i * 0.075;
    const depth = z + Math.sin(x * 2.1 + n) * 0.05;
    return tuft(on(x, depth, -0.01), 0.15, i + n * 7, ['#a9c795', '#8fb481', '#c0d6a8'], 5, { sway: 0.7, steps: 3 });
  }));
  const fallen = [
    [tube([[0.42, 0.03, 0.05], [0.16, 0.05, 0.0], [-0.12, 0.055, -0.02], [-0.4, 0.075, 0.03]], 0.044, { sides: 9, segments: 16, thin: 0.5 }), '#a99a92'], [ball(0.043, 10, 7), '#cdbfae', [0.425, 0.03, 0.05], [0, 0, 0], [0.4, 1, 1]],
    ...[[0.0, 0.24, -0.12], [-0.16, 0.17, 0.12], [-0.26, 0.26, -0.05], [-0.36, 0.2, 0.1], [0.16, 0.15, 0.1]].flatMap(([x, high, deep], i) => {
      const [from, to] = [[x, 0.055, 0], [x - 0.16, 0.06 + high, deep]];
      return [along(from, to, 0.018, '#a99a92', { sides: 6, thin: 0.008 }), along([mix(from[0], to[0], 0.55), mix(from[1], to[1], 0.55), mix(from[2], to[2], 0.55)], [to[0] - 0.09, to[1] - 0.04, to[2] + (i % 2 ? 0.09 : -0.09)], 0.009, '#b8aaa1', { sides: 5, thin: 0.004 }), along([mix(from[0], to[0], 0.7), mix(from[1], to[1], 0.7), mix(from[2], to[2], 0.7)], [to[0] + 0.02, to[1] + 0.1, to[2] + 0.03], 0.008, '#b8aaa1', { sides: 5, thin: 0.004 })];
    }),
  ];
  const ginger = (x, z, size, seed) => many(9, (i) => {
    const turn = i * 2.4 + seed;
    return [[broadleaf(turn, { long: size * (0.7 + luck(i + seed) * 0.5), wide: size * 0.15, rise: 1.35, drop: 0.9, steps: 7 }), ['#c3df5a', '#a9d24e', '#d6e878'][i % 3], on(x + Math.sin(turn) * 0.03, z + Math.cos(turn) * 0.03), [], 1, { sway: 0.6 }]];
  });
  const dracaena = (x, z, high, seed) => [
    along(on(x, z, -0.02), on(x + 0.02, z, high), 0.02, '#a8927a', { sides: 7 }),
    ...many(3, (k) => many(9, (i) => [[broadleaf(i * 0.7 + k * 0.4 + seed, { long: 0.3 - k * 0.03, wide: 0.036, rise: 0.62 + k * 0.34, drop: 0.86, steps: 6 }), ['#4d9a50', '#69b35c', '#3f8747'][(i + k) % 3], on(x + 0.02, z, high - 0.13 + k * 0.08), [], 1, { sway: 0.3 }]])),
  ];
  return [
    ...rows, ...placed(fallen, on(1.72, -0.22, -0.01), 0.1, 0.92), ...ginger(0.66, -0.28, 0.32, 1), ...ginger(0.88, -0.42, 0.26, 4), ...dracaena(-0.24, 0.3, 0.42, 1), ...dracaena(-2.02, 0.42, 0.34, 3),
    ...palm(on(0.5, -0.72, -0.02), { tall: 1.62, leanX: -0.2, leanZ: 0.05, seed: 2, reach: 0.68, fronds: 12, greens: ['#7dbb55', '#96cc62', '#66a94c'], nuts: 0, wide: 0.046 }), ...palm(on(1.06, -1.1, -0.02), { tall: 1.02, leanX: 0.1, seed: 5, reach: 0.52, fronds: 10, greens: ['#a9cf5a', '#8fbf55', '#c0dc74'], nuts: 0, wide: 0.04 }),
    ...bamboo(on(-1.86, -1.0, -0.02), { count: 13, spread: 0.3, tall: 1.5, seed: 2 }), ...bamboo(on(-0.62, -1.08, -0.02), { count: 9, spread: 0.22, tall: 1.28, seed: 7 }),
    ...tree(on(-1.36, -0.56, -0.02), { tall: 1.24, leanX: 0.06, crown: 0.5, seed: 3, wide: 0.05, bark: '#ded6c8', moss: '#9fae8c' }), ...tree(on(2.02, -0.72, -0.02), { tall: 1.06, leanX: -0.05, crown: 0.42, seed: 6, wide: 0.044, bark: '#c9bba8', greens: ['#8fc95f', '#a6d873', '#7abb55', '#bce386'] }),
    ...bush(on(-1.12, -1.08, -0.05), 0.32, 4, ['#4f9450', '#3f8347', '#62a659'], { tall: 1.3 }), ...bush(on(-2.06, -0.5, -0.05), 0.2, 8, ['#5aa455', '#4a9350', '#74b862'], { tall: 1.2 }), ...bush(on(0.06, -1.12, -0.05), 0.24, 6, ['#5aa455', '#4a9350', '#74b862'], { tall: 1.2 }),
  ];
}

function litter() {
  const stones = way.flatMap(([x, z], i) => (i % 2 || i > 44 ? [] : [-1, 1].flatMap((side) => {
    const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = 0.12 + luck(i * 2 + side) * 0.06;
    const [px, pz] = [x - ((b[1] - a[1]) / long) * out * side, z + ((b[0] - a[0]) / long) * out * side];
    const size = 0.022 + luck(i * 5 + side) ** 2 * 0.05;
    return [[boulder(i + side, 8, 6, 0.18), STONES[Math.floor(luck(i + side * 3) * 4)], [px, groundAt(px, pz) + size * 0.3, pz], [0, i, 0], [size * 1.25, size * 0.8, size]]];
  })));
  const fits = (x, z) => streamAt(x, z).far > 0.19 && lakeAt(x, z) > 1.16 && Math.abs(Math.hypot((x - LAP.x) / LAP.wide, (z - LAP.z) / LAP.deep) - 1) > 0.17;
  return [
    ...stones, ...many(5, (i) => {
      const [x, z] = way[6 + i * 8];
      return [[boulder(i * 3, 8, 6, 0.2), STONES[i % 4], [x + (luck(i) - 0.5) * 0.09, levels[6 + i * 8] + 0.004, z], [0, i, 0], [0.036, 0.024, 0.03]]];
    }),
    [boulder(4, 18, 13, 0.13), '#c3b594', on(0.14, -0.1, 0.05), [0, 0.3, 0], [0.22, 0.13, 0.15]], [boulder(9, 12, 9, 0.16), '#a9a28f', on(-0.52, -0.42, 0.03), [0, 1, 0], [0.13, 0.1, 0.1]], [ball(0.05, 9, 6), '#8fb36a', on(0.08, -0.1, 0.15), [], [1.6, 0.3, 1.1]],
    ...many(110, (i) => {
      const [x, z] = [mix(-2.1, 0.1, luck(i * 1.3)), mix(-1.1, 1.08, luck(i * 2.9 + 4))];
      return fits(x, z) ? [dryLeaf(on(x, z, 0.008), 0.036 + luck(i) * 0.022, i)] : [];
    }),
    ...many(16, (i) => {
      const [x, z] = [mix(0.1, 2.05, luck(i * 5.3)), mix(-0.3, 1.1, luck(i * 4.1 + 2))];
      const inside = Math.abs(x - LAP.x) < 0.66 && Math.abs(z - LAP.z) < 0.42;
      return inside || !fits(x, z) ? [] : [dryLeaf(on(x, z, 0.008), 0.036, i + 50)];
    }),
    ...many(64, (i) => {
      const [x, z] = [mix(-2.12, 2.12, luck(i * 7.7)), mix(-0.8, 1.12, luck(i * 3.3 + 9))];
      const lap = Math.hypot((x - LAP.x) / LAP.wide, (z - LAP.z) / LAP.deep);
      return lap < 1.24 || !fits(x, z) ? [] : many(4, (k) => [[blade(k * 1.7 + i, { high: 0.07 + luck(i + k) * 0.05, wide: 0.0085, lean: 0.03 }), (x > -0.2 ? GRASS : SHADED)[(i + k) % 3], on(x, z, -0.004), [], 1, { sway: 5 }]]);
    }),
    ...[[-0.04, 0.9, 0.5], [0.05, 0.94, 0.2], [-0.02, 1.05, -0.5], [0.08, 1.07, -0.2]].flatMap(([x, z, turn], i) => placed(sneaker(i < 2 ? '#fdfcfa' : '#efe9df'), on(x, z, 0.002), turn + Math.PI, 1.2)),
  ];
}

export const shapes = {
  body: () => [
    [terrain(groundAt, toneAt, { wide: 96, deep: 56, lip: '#76b054', side: '#a87a55' }), '#ffffff'], ...water(), ...lilies(), ...furniture(), ...feast(), ...wilds(), ...litter(), ...placed(jeep(), on(1.56, -0.78, -0.004), Math.PI + 0.12, 0.92),
  ],
  hound: () => sculptHound(),
};

export function createPicnic(kit, ink, crowded, made) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(made.body, ink));

  const flow = new THREE.InstancedMesh(dressed([[ball(1, 7, 4), FOAM]]), crowded, 22);
  const rings = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8efe6', transparent: true, opacity: 0, depthWrite: false }));
    mesh.userData.isGlow = true;
    root.add(mesh);
    return mesh;
  });
  const drift = new THREE.InstancedMesh(dressed([[dryLeaf([0, 0, 0], 1, 1)[0], '#ffffff', [0, 0, 0], [], 1, { isDyed: true }]]), crowded, 26);
  const tones = ['#c98a55', '#dba66b', '#e2c05c', '#b56f42'];
  Array.from({ length: 26 }, (_, i) => drift.setColorAt(i, new THREE.Color(tones[i % 4])));
  [flow, drift].forEach((mesh) => {
    mesh.frustumCulled = false;
    root.add(mesh);
  });

  const hound = createHound(made.hound, { size: 0.92 });
  root.add(hound.root);
  const seat = new THREE.Object3D();
  const wake = createWaker(1.4);
  const lapAt = (turn) => {
    const [x, z] = [LAP.x + Math.cos(turn) * LAP.wide, LAP.z + Math.sin(turn) * LAP.deep];
    return [x, z, Math.atan2(-Math.sin(turn) * LAP.wide, Math.cos(turn) * LAP.deep)];
  };

  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const shown = since > 0 && since < 5.4;
    const clock = still ? 0 : time;
    Array.from({ length: flow.count }, (_, i) => {
      const t = (i / flow.count + clock * 0.055 * (0.8 + luck(i) * 0.4)) % 1;
      const at = t * (way.length - 1);
      const k = Math.min(way.length - 2, Math.floor(at));
      const [a, b] = [way[k], way[k + 1]];
      const side = (luck(i + 20) - 0.5) * 0.13;
      seat.position.set(mix(a[0], b[0], at - k) + side, mix(levels[k], levels[k + 1], at - k) + 0.003, mix(a[1], b[1], at - k));
      seat.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0);
      const size = Math.sin(t * Math.PI) ** 0.5;
      seat.scale.set(0.0075 * size, 0.003, (0.03 + luck(i + 3) * 0.035) * size);
      seat.updateMatrix();
      flow.setMatrixAt(i, seat.matrix);
    });
    flow.instanceMatrix.needsUpdate = true;
    rings.forEach((mesh, i) => {
      const t = (clock * 0.32 + i * 0.27) % 1;
      const place = Math.floor(clock * 0.32 + i * 0.27) + i * 5;
      const [turn, near] = [luck(place) * TAU, luck(place + 3) * 0.55];
      mesh.position.set(LAKE.x + Math.cos(turn) * LAKE.wide * near, LAKE.level + 0.0125, LAKE.z + Math.sin(turn) * LAKE.deep * near);
      mesh.scale.setScalar(0.02 + t * 0.13);
      mesh.material.opacity = still ? 0 : (1 - t) * 0.75 * level * clamp(t * 8);
    });
    const gust = shown ? clamp(since * 2.4) * clamp((5.2 - since) * 0.8) : 0;
    Array.from({ length: drift.count }, (_, i) => {
      const fall = (clock * (0.075 + luck(i) * 0.04) + luck(i + 11)) % 1;
      const [from, high] = [i % 3 ? -1.36 : 1.72, i % 3 ? 1.3 : 1.1];
      const [x, z] = [clamp(from + (luck(i + 5) - 0.5) * 1.0 + Math.sin(clock * 0.9 + i) * 0.12 * (1 - fall), -2.1, 2.1), -0.5 + luck(i + 8) * 0.95 * fall + Math.cos(clock * 0.7 + i) * 0.06];
      const y = mix(high, groundAt(clamp(x, -2.1, 2.1), clamp(z, -1.1, 1.1)) + 0.012, clamp(fall * 1.12));
      const turn = since * (1.7 + luck(i) * 0.7) + (i / drift.count) * TAU * 2;
      const [cx, cz] = [LAP.x + Math.cos(turn) * (0.62 + luck(i + 2) * 0.3), LAP.z + Math.sin(turn) * (0.4 + luck(i + 2) * 0.2)];
      const lift = smooth(gust);
      seat.position.set(mix(x, cx, lift), mix(y, groundAt(cx, clamp(cz, -1.1, 1.15)) + 0.22 + luck(i + 6) * 0.62, lift), mix(z, cz, lift));
      seat.rotation.set(Math.sin(clock * 2 + i) * (fall > 0.9 ? 0.1 : 1), i + clock * 0.8, Math.cos(clock * 1.7 + i) * (fall > 0.9 ? 0.1 : 0.8));
      seat.scale.setScalar(0.042 * Math.max(0.001, clamp(fall * 9) * clamp((1 - fall) * 14) * (1 - lift) + lift) * level);
      seat.updateMatrix();
      drift.setMatrixAt(i, seat.matrix);
    });
    drift.instanceMatrix.needsUpdate = true;
    const race = still || !shown ? 0 : smooth(clamp((since - 0.15) / 4.4));
    const speed = still || !shown ? 0 : clamp(since * 3) * clamp((4.55 - since) * 2.2);
    const [x, z, heading] = lapAt(Math.PI + race * TAU * 2);
    const rest = 1.25;
    hound.perch(groundAt, x, z, mix(rest, heading > rest + Math.PI ? heading - TAU : heading < rest - Math.PI ? heading + TAU : heading, clamp(speed * 1.4)));
    hound.pose({ time: clock, run: speed, wag: still ? 0 : 0.5 + speed * 0.3, look: still ? 0 : Math.sin(time * 0.45) * 0.5 * (1 - speed), sniff: still ? 0 : smooth(clamp(Math.sin(time * 0.6) * 2.4 - 0.5)) * (1 - speed), pant: 0.3 + speed });
  } };
}
