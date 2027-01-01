import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createWaker, flat, luck, many, mix, pad, placed, slope, smooth, span, terrain, tube } from './place-kit.js';
import { boulder, broadleaf, bush, foliage, tree, tuft } from './place-nature.js';

const MEADOW = ['#8fd065', '#9eda72', '#81c75b', '#aadf80'];
const CLIFF = ['#4f9a4d', '#5fac55', '#448a47', '#74bd5f'];
const MOSS = ['#6a7f5c', '#74895f', '#5f7454'];
const ASH = ['#9b9da8', '#8c8e9a', '#a9abb5'];
const SULFUR = ['#d8d3a6', '#cfc79a', '#c3bfa4'];
const BASALT = ['#737783', '#636773', '#838791'];
const CONCRETE = ['#bcaea0', '#ab9d92', '#c9bcae'];
const STEEL = '#a3a9b4';
const IRON = '#7f8691';
const WATER = '#5ec6cf';
const DEEP = '#3aa5b8';
const FOAM = '#f6fdff';
const MILK = '#fbf8f2';
const COAL = '#2c2b33';

const PEAK = { x: -1.4, z: -0.84, high: 1.0, rim: 0.25 };
const FALL = 0.38;
const POOL = { x: 0.38, z: -0.32, wide: 0.44, deep: 0.27 };
const DECK = { left: -2.02, right: -0.86, back: -0.2, front: 0.36, high: 0.34 };
const SPAN = { from: -0.5, to: 1.02, z: 0.26, high: 0.27 };

const riverX = (z) => 0.38 - span(z, -0.3, 1.2) * 0.3 + Math.sin(z * 3.4) * 0.035;
const riverWide = (z) => 0.19 + span(z, 0.3, 1.2) * 0.07;
const levelAt = (z) => mix(0.045, -0.02, span(z, -0.1, 1.1));
function wetAt(x, z) {
  const pool = Math.hypot((x - POOL.x) / POOL.wide, (z - POOL.z) / POOL.deep);
  return z > -0.3 ? Math.min(pool, Math.abs(x - riverX(z)) / riverWide(z)) : pool;
}
function peakAt(x, z) {
  const r = Math.hypot(x - PEAK.x, (z - PEAK.z) * 1.3);
  const turn = Math.atan2(x - PEAK.x, z - PEAK.z);
  const ridges = (Math.sin(turn * 7) * 0.02 + Math.sin(turn * 13 + 1) * 0.011) * clamp((r - PEAK.rim) * 4);
  const cone = PEAK.high * clamp(1 - (r - PEAK.rim) / 0.64) ** 1.25 + ridges;
  const bowl = r < PEAK.rim ? 0.24 * (1 - (r / PEAK.rim) ** 2) : 0;
  return cone - bowl - 0.3 * span(z - PEAK.z, -0.06, 0.2) * clamp(1 - Math.abs(r - PEAK.rim) / 0.24);
}
function wallAt(x, z) {
  const notch = Math.exp(-(((x - FALL - 0.02) / 0.19) ** 2));
  const tall = span(x, -0.74, -0.24) * (1 - span(x, 0.98, 1.5) * 0.8) * (1.62 + Math.sin(x * 5) * 0.09 + Math.sin(x * 11) * 0.04) * (1 - notch * 0.26);
  return tall * span(-z, 0.46 + notch * 0.06, 0.86 + notch * 0.02);
}
function landAt(x, z) {
  const flatland = mix(0.24, 0.03, span(z, 0.34, 1.08)) + (Math.sin(x * 3.1 + z * 2) * 0.012 + Math.sin(x * 6.7 - z * 4) * 0.005);
  const hill = span(x, 1.16, 1.95) * span(-z, -0.1, 0.9) * 0.24;
  return flatland + Math.max(peakAt(x, z), wallAt(x, z), hill, 0);
}
function groundAt(x, z) {
  const bank = 1 - span(wetAt(x, z), 0.86, z < -0.3 ? 1.12 : 1.5);
  const under = z < -0.5 ? 0 : bank;
  return mix(landAt(x, z), Math.min(landAt(x, z), levelAt(z) - 0.07), under);
}
const on = (x, z, lift = 0) => [x, groundAt(x, z) + lift, z];

function toneAt(x, z) {
  const seed = Math.round(x * 18) + Math.round(z * 18) * 41;
  const pick = (list, shift = 0) => list[Math.floor(luck(seed + shift) * list.length)];
  const r = Math.hypot(x - PEAK.x, (z - PEAK.z) * 1.3);
  const wall = wallAt(x, z);
  if (peakAt(x, z) > Math.max(0.05, wall) && r < 0.94) return r < PEAK.rim * 0.92 ? pick(SULFUR) : r < 0.52 + luck(seed + 3) * 0.14 ? pick(ASH) : pick(MOSS);
  if (wall > 0.06) return pick(CLIFF);
  if (wetAt(x, z) < 1.3) return pick(['#9b9a90', '#8b8c86', '#aaa798']);
  return pick(MEADOW);
}

const fallAt = (y) => {
  let [low, high] = [-0.9, -0.4];
  for (let i = 0; i < 18; i += 1) {
    const middle = (low + high) / 2;
    if (landAt(FALL, middle) > y) low = middle;
    else high = middle;
  }
  return high;
};
const TOP = landAt(FALL, -0.9) - 0.03;
const STEPS = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40;
  const y = mix(TOP, levelAt(-0.4) + 0.005, t);
  const ledge = span(t, 0.3, 0.4);
  const wide = 0.104 + Math.sin(t * 9) * 0.006 + t * t * 0.05;
  return { x: FALL + 0.02 - ledge * 0.02, y, z: Math.max(fallAt(y) + 0.045, -0.87 + t * 0.1) + ledge * 0.035 + t * 0.02, wide };
});
const flowAt = (t) => {
  const at = clamp(t) * (STEPS.length - 1);
  const i = Math.min(STEPS.length - 2, Math.floor(at));
  const [a, b, k] = [STEPS[i], STEPS[i + 1], at - i];
  return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), wide: mix(a.wide, b.wide, k), lean: Math.atan2(b.z - a.z, a.y - b.y) };
};

function water() {
  const band = (from, to, out, color) => [surface(STEPS.map(({ x, y, z, wide }, i) => many(5, (k) => {
    const u = mix(from, to, k / 4);
    return [[x + u * wide, y, z + out + Math.cos(u * 1.5) * 0.03 + Math.sin(i * 1.7 + k) * 0.002]];
  }))), color];
  const pool = Array.from({ length: 37 }, (_, i) => {
    const turn = (i / 36) * TAU;
    return [POOL.x + Math.cos(turn) * POOL.wide * 1.06, levelAt(-0.3), POOL.z + Math.sin(turn) * POOL.deep * 1.08];
  });
  const middle = pool.map(() => [POOL.x, levelAt(-0.3), POOL.z]);
  const run = Array.from({ length: 27 }, (_, i) => mix(-0.2, 1.212, i / 26));
  const lane = (from, to, lift) => run.map((z) => [from, to].map((u) => [riverX(z) + u * riverWide(z) * 1.16, levelAt(z) + lift, z]));
  const spill = (from, to, out) => Array.from({ length: 9 }, (_, i) => [from, (from + to) / 2, to].map((u) => [riverX(1.2) + u * riverWide(1.2) * 1.12, mix(levelAt(1.2), -0.36, i / 8), 1.204 + out + Math.sin((i / 8) * Math.PI * 0.5) * 0.02]));
  return [
    band(-1, 1, 0, '#8fd6e8'), ...[[-0.97, -0.8, FOAM], [-0.68, -0.56, '#c9eef6'], [-0.47, -0.2, FOAM], [-0.07, 0.03, '#c9eef6'], [0.13, 0.36, FOAM], [0.47, 0.56, '#c9eef6'], [0.66, 0.78, FOAM], [0.87, 0.98, '#e4f7fb']].map(([from, to, color]) => band(from, to, 0.006, color)), [surface([middle, pool]), DEEP], [surface(lane(1, -1, 0.004)), WATER],
    [surface(spill(1, -1, 0.004)), WATER], ...[[-0.92, -0.78], [-0.6, -0.5], [-0.3, -0.06], [0.16, 0.24], [0.44, 0.64], [0.82, 0.92]].map(([from, to], i) => [surface(spill(to, from, 0.009)), i % 2 ? '#cfeef5' : FOAM]), [tube(Array.from({ length: 13 }, (_, i) => [riverX(1.2) + (i / 6 - 1) * riverWide(1.2) * 1.06, levelAt(1.2) + 0.002 + Math.sin(i * 2.3) * 0.004, 1.203]), 0.013, { sides: 6, segments: 30 }), FOAM],
    ...[1.0, 0.72].map((size, k) => [surface([0, 1].map((side) => Array.from({ length: 31 }, (_, i) => {
      const turn = (i / 30) * TAU;
      const reach = 0.13 * size + side * 0.016 + Math.sin(turn * 5 + k) * 0.008;
      return [STEPS.at(-1).x + Math.cos(turn) * reach * 1.25, levelAt(-0.3) + 0.004 + k * 0.001, STEPS.at(-1).z + 0.07 + Math.sin(turn) * reach * 0.72];
    }))), FOAM]),
    ...many(15, (i) => {
      const z = mix(0.0, 1.16, luck(i * 3 + 1));
      return [[ball(1, 7, 4), FOAM, [riverX(z) + (luck(i * 7) - 0.5) * riverWide(z) * 1.5, levelAt(z) + 0.007, z], [0, 0.3, 0], [0.011, 0.004, 0.035 + luck(i) * 0.03]]];
    }),
  ];
}

function jungle() {
  const lumps = [];
  for (let i = 0; lumps.length < 74; i += 1) {
    const [x, z] = [mix(-0.64, 1.42, luck(i * 1.73 + 2)), mix(-1.16, -0.5, luck(i * 2.91 + 5))];
    const y = landAt(x, z);
    const free = Math.abs(x - FALL - 0.01) > 0.175 && wetAt(x, z) > 1.08;
    if (free && wallAt(x, z) > 0.1 && !lumps.some((own) => Math.hypot(own.x - x, own.y - y, own.z - z) < 0.135)) lumps.push({ x, y, z, size: Math.min(0.1 + luck(i * 5) * 0.05, (Math.abs(x - FALL) - 0.13) * 0.9), seed: i });
    if (i > 2600) break;
  }
  return [
    ...lumps.flatMap(({ x, y, z, size, seed }) => [[boulder(seed, 8, 6, 0.22), CLIFF[seed % 4], [x, y + size * 0.1, z + size * 0.2], [0, seed, 0], [size * 1.1, size * 0.82, size * 0.86]], ...foliage([x, y + size * 0.1, z + size * 0.2], [size * 1.1, size * 0.82, size * 0.86], 26, size * 0.84, seed, CLIFF, undefined, { lump: seed, rough: 0.22, turn: seed })]),
    ...many(13, (i) => {
      const [x, z] = [[-0.08, 0.78, 0.96, -0.28, 0.06, 0.7, 1.12, -0.42, 0.88, -0.2, 0.72, 1.2, 0.02][i], -0.52 - (i % 4) * 0.045];
      return many(5, (k) => [[broadleaf(k * 0.75 - 1.5 + luck(i), { long: 0.17, wide: 0.05, rise: 0.75, drop: 0.95, steps: 5 }), ['#8fd468', '#7cc75d', '#a6e07c'][(i + k) % 3], [x, landAt(x, z) + 0.05, z + 0.09]]]);
    }),
    ...[[-0.3, -1.0, 0.5], [1.0, -1.02, 0.46], [0.05, -1.08, 0.36], [0.78, -1.08, 0.4]].flatMap(([x, z, tall], i) => tree([x, landAt(x, z) - 0.05, z], { tall, crown: 0.24, seed: i + 3, greens: CLIFF, wide: 0.028, lumps: 7, leaf: 0.07 })),
  ];
}

function rocks() {
  const spots = many(46, (i) => {
    const [x, z] = [mix(-0.3, 0.98, luck(i * 2.3)), mix(-0.5, 1.12, luck(i * 3.9 + 1))];
    const wet = wetAt(x, z);
    return wet > 1.0 && wet < 1.55 && Math.abs(z - SPAN.z) > 0.1 ? [[x, z, 0.035 + luck(i * 7) * 0.05, i]] : [];
  });
  return [...spots, [0.14, -0.42, 0.085, 3], [0.64, -0.4, 0.095, 8], [-0.02, -0.24, 0.07, 12], [0.8, -0.22, 0.075, 15], [0.3, 0.72, 0.045, 5], [0.12, 0.98, 0.036, 9]].map(([x, z, size, seed]) => [boulder(seed, 9, 7, 0.2), BASALT[seed % 3], on(x, z, size * 0.3), [seed, seed * 2, 0], [size * 1.15, size * 0.8, size]]);
}

function bridge() {
  const { from, to, z, high } = SPAN;
  const bays = 9;
  const x = (i) => mix(from, to, i / bays);
  const side = (at) => [
    ...[0.02, 0.165].map((y) => [box(to - from + 0.03, 0.017, 0.017), IRON, [(from + to) / 2, high + y, at]]),
    ...many(bays + 1, (i) => [[box(0.0125, 0.15, 0.0125), IRON, [x(i), high + 0.092, at]]]),
    ...many(bays, (i) => [along([x(i), high + 0.025, at], [x(i) + (to - from) / bays / 2, high + 0.16, at], 0.0055, '#949ba6', { sides: 5 }), along([x(i) + (to - from) / bays / 2, high + 0.16, at], [x(i + 1), high + 0.025, at], 0.0055, '#949ba6', { sides: 5 }), [box(0.022, 0.022, 0.008), '#949ba6', [x(i) + (to - from) / bays / 2, high + 0.158, at + 0.008]]]),
  ];
  return [
    ...side(z - 0.085), ...side(z + 0.085), [box(to - from, 0.014, 0.16), '#6a707c', [(from + to) / 2, high + 0.012, z]], ...many(15, (i) => [[box(0.006, 0.004, 0.15), '#8b919c', [mix(from + 0.05, to - 0.05, i / 14), high + 0.02, z]]]),
    ...[from, to].map((at, i) => [pad(0.15, 0.3, 0.26, 0.02), CONCRETE[1], [at + (i ? 0.045 : -0.045), high - 0.142, z]]),
  ];
}

function lookout() {
  const { left, right, back, front, high } = DECK;
  const post = (x, z, turn = 0) => placed([
    [flat([[-0.034, 0], [0.034, 0], [0.041, 0.275], [0.0, 0.3], [-0.041, 0.275]], 0.06, 0.005), CONCRETE[1], [0, 0, 0]], [pad(0.05, 0.05, 0.073, 0.012), '#c08a62', [0, 0.045, 0]], ...[0.085, 0.15, 0.215, 0.258].map((y) => [box(0.05, 0.016, 0.082), '#7f858f', [0, y, 0]]),
  ], [x, high, z], turn);
  const posts = [[left + 0.05, back + 0.02, 0.5], [left + 0.4, back + 0.01, 0], [right - 0.38, back + 0.01, 0], [right - 0.05, back + 0.02, -0.5], [left + 0.05, front - 0.05, Math.PI / 2]];
  const rails = [[0, 1], [1, 2], [2, 3], [0, 4]];
  return [
    [pad(right - left, 0.1, front - back, 0.016), CONCRETE[0], [(left + right) / 2, high - 0.05, (back + front) / 2]], [pad(right - left - 0.1, 0.36, front - back - 0.1, 0.01), CONCRETE[1], [(left + right) / 2, high - 0.27, (back + front) / 2]],
    ...many(3, (i) => [[box(0.005, 0.003, front - back - 0.03), '#a08f80', [mix(left, right, (i + 1) / 4), high + 0.0005, (back + front) / 2]]]), ...many(9, (i) => [[ball(1, 9, 5), ['#c9966e', '#bf8e6a', '#d0a27c'][i % 3], [mix(left + 0.1, right - 0.1, luck(i * 3.3)), high - 0.001, mix(back + 0.08, front - 0.06, luck(i * 5.1))], [0, i, 0], [0.03 + luck(i) * 0.05, 0.0025, 0.018 + luck(i + 2) * 0.02]]]),
    ...posts.flatMap(([x, z, turn]) => post(x, z, turn)), ...rails.flatMap(([a, b]) => [0.085, 0.15, 0.215, 0.258].map((y) => along([posts[a][0], high + y, posts[a][1]], [posts[b][0], high + y, posts[b][1]], 0.0095, STEEL, { sides: 7 }))),
    ...many(3, (i) => [[pad(0.34, 0.09, 0.1, 0.012), CONCRETE[i % 3], [right - 0.28, high - 0.06 - i * 0.085, front + 0.045 + i * 0.085]]]),
    ...placed([[rod(0.008, 0.2, 6), '#5d6270', [0, 0.1, 0]], [rod(0.026, 0.05, 12, 0.03).rotateX(Math.PI / 2), '#7c8392', [0, 0.215, 0]], [box(0.02, 0.04, 0.03), '#7c8392', [0, 0.19, 0]], [rod(0.022, 0.004, 12).rotateX(Math.PI / 2), '#bfe4f2', [0, 0.215, 0.027]]], [left + 0.24, high, back + 0.13], Math.PI - 0.4),
  ];
}

const cowBody = (seed = 0) => {
  const patch = (x, y, z, a, b, c, turn = 0) => [boulder(seed + x * 50, 11, 8, 0.2), COAL, [x, y, z], [0, turn, 0], [a, b, c]];
  return [
    [ball(1, 18, 13), MILK, [0, 0.205, 0], [], [0.165, 0.086, 0.084]], [ball(1, 14, 10), MILK, [0.1, 0.222, 0], [0, 0, 0.3], [0.088, 0.078, 0.07]], [ball(1, 14, 10), MILK, [-0.105, 0.218, 0], [], [0.072, 0.08, 0.077]],
    patch(-0.06, 0.233, 0.036, 0.068, 0.056, 0.05, 0.2), patch(0.085, 0.225, 0.03, 0.05, 0.062, 0.046), patch(-0.145, 0.2, 0.03, 0.036, 0.05, 0.044), patch(0.01, 0.25, -0.03, 0.08, 0.044, 0.056), patch(-0.12, 0.235, -0.036, 0.05, 0.05, 0.045),
    ...[[0.1, 0.045], [0.12, -0.045], [-0.115, 0.05], [-0.135, -0.045]].flatMap(([x, z], i) => [[rod(0.0165, 0.15, 8, 0.027), MILK, [x, 0.085, z]], [ball(0.019, 8, 6), MILK, [x, 0.085, z]], [rod(0.0195, 0.026, 8, 0.017), '#55505a', [x + 0.002, 0.013, z]], ...(i % 2 ? [[ball(0.0235, 8, 6), COAL, [x, 0.125, z], [], [1.05, 1.5, 1.05]]] : [])]),
    [ball(0.033, 10, 8), '#ffb3b8', [-0.07, 0.128, 0], [], [1.1, 0.8, 1]], ...[-1, 1].map((side) => [rod(0.0055, 0.02, 5), '#ff9fa8', [-0.07 + side * 0.012, 0.1, 0.014]]), [tube([[-0.165, 0.245, 0], [-0.192, 0.21, 0], [-0.19, 0.13, 0.008]], 0.0065, { sides: 5, segments: 10 }), MILK], [ball(0.015, 7, 5), COAL, [-0.19, 0.118, 0.008], [], [0.8, 1.6, 0.8]],
  ];
};
const cowHead = [
  [tube([[-0.05, 0.02, 0], [-0.005, 0.01, 0], [0.04, -0.01, 0]], 0.05, { sides: 10, segments: 8, thin: 0.82 }), COAL], [ball(1, 13, 10), COAL, [0.062, -0.022, 0], [0, 0, -0.75], [0.058, 0.04, 0.04]], [ball(1, 12, 9), MILK, [0.082, -0.03, 0], [0, 0, -0.9], [0.056, 0.03, 0.026]], [ball(1, 12, 9), '#ffb9bb', [0.106, -0.068, 0], [0, 0, -0.8], [0.024, 0.026, 0.03]],
  ...[-1, 1].flatMap((side) => [[ball(0.0078, 8, 6), '#1c1a22', [0.078, -0.006, side * 0.033]], [ball(0.0026, 5, 4), '#ffffff', [0.0815, -0.002, side * 0.0385]], [ball(1, 9, 6), COAL, [0.034, 0.012, side * 0.058], [side * 0.35, 0, 0], [0.014, 0.011, 0.03]], [rod(0.0075, 0.026, 7, 0.002), '#e9dfc9', [0.05, 0.034, side * 0.02], [side * 0.5, 0, 0]], [ball(0.0042, 5, 4), '#a8636c', [0.123, -0.07, side * 0.012]]]),
];
const COWS = [{ at: [1.34, 0.12], turn: 0.28, size: 1.12 }, { at: [1.98, -0.12], turn: 2.7, size: 0.92 }, { at: [1.2, -0.3], turn: -0.5, size: 0.86 }];
const NECK = [0.165, 0.245, 0];

function pasture() {
  const house = [
    [box(0.66, 0.2, 0.32), '#f6f4ee', [0, 0.1, 0]], ...many(5, (i) => [[box(0.664, 0.0025, 0.324), '#d9d6cf', [0, 0.035 + i * 0.036, 0]]]), [box(0.68, 0.035, 0.34), '#b9b2a8', [0, 0.0175, 0]],
    ...[1, -1].map((side) => slope([-0.38, 0.38], [side * 0.21, 0.195], [0, 0.32], 0.014, side > 0 ? '#4e9468' : '#437f5a')), ...[-1, 1].map((side) => [flat([[-0.16, 0], [0.16, 0], [0, 0.115]], 0.01).rotateY(Math.PI / 2), '#f6f4ee', [side * 0.325, 0.2, 0]]), [box(0.77, 0.016, 0.022), '#3c7552', [0, 0.322, 0]],
    ...[-0.2, 0.02, 0.22].flatMap((x, i) => [[box(0.1, 0.082, 0.01), '#33353f', [x, 0.125, 0.161]], [box(0.088, 0.07, 0.006), '#7f99ad', [x, 0.125, 0.1645]], ...[-0.022, 0.022].map((far) => [box(0.005, 0.07, 0.006), '#33353f', [x + far, 0.125, 0.167]]), ...(i < 2 ? [] : [])]), [box(0.085, 0.002, 0.02), '#d9d6cf', [0, 0.2, 0.17]],
  ];
  const wires = (spots) => [
    ...spots.map(([x, z], i) => [rod(0.0145, 0.23, 7, 0.0125), ['#a39a92', '#948a83'][i % 2], on(x, z, 0.1), [0.03 * (i % 2 ? 1 : -1), 0, 0.03 * (i % 3 - 1)]]), ...spots.slice(1).flatMap(([x, z], i) => [0.08, 0.135, 0.19].map((y) => along(on(spots[i][0], spots[i][1], y), on(x, z, y), 0.0032, '#8f8b90', { sides: 4 }))),
  ];
  const white = (spots) => [
    ...spots.map(([x, z]) => [box(0.018, 0.15, 0.018), '#fbfaf6', on(x, z, 0.065)]), ...spots.slice(1).flatMap(([x, z], i) => [0.06, 0.115].map((y) => along(on(spots[i][0], spots[i][1], y), on(x, z, y), 0.0072, '#fbfaf6', { sides: 5 }))),
  ];
  return [
    ...placed(house, [1.78, groundAt(1.78, -0.68) - 0.03, -0.84], -0.12, 1.02), ...wires([[1.02, 0.5], [1.3, 0.47], [1.58, 0.47], [1.86, 0.5], [2.14, 0.46]]), ...white([[1.3, -0.58], [1.56, -0.54], [1.84, -0.52], [2.12, -0.54]]),
    ...COWS.flatMap(({ at: [x, z], turn, size }, i) => placed([...cowBody(i * 9), ...(i ? placed(cowHead, NECK, 0, 1).map(([shape, color, [a, b, c], r, s, m]) => [shape, color, [a, b - 0.0, c], r, s, m]) : [])], on(x, z, -0.006), turn, size)),
    ...many(22, (i) => {
      const [x, z] = [mix(1.02, 2.1, luck(i * 2.7)), mix(-0.44, 1.06, luck(i * 4.3 + 2))];
      return wetAt(x, z) > 1.7 ? tuft(on(x, z, -0.006), 0.06 + luck(i) * 0.03, i, MEADOW, 5, { steps: 3 }) : [];
    }),
    ...many(7, (i) => bush(on([1.34, 1.5, 2.12, 2.02, 1.36, 2.16, 1.18][i], [-0.98, -1.06, -1.0, -0.56, -0.74, -0.74, -1.02][i], -0.02), 0.075 + luck(i) * 0.04, i, CLIFF, { lumps: 4 })),
  ];
}

const chair = [
  ...[-1, 1].flatMap((side) => [
    [tube([[side * 0.062, 0, 0.066], [side * 0.062, 0.088, 0.062], [side * 0.063, 0.13, 0.05], [side * 0.063, 0.135, -0.02], [side * 0.06, 0.13, -0.058]], 0.0062, { sides: 6, segments: 20 }), '#fdfbf4'], [tube([[side * 0.058, 0, -0.082], [side * 0.058, 0.09, -0.044], [side * 0.057, 0.16, -0.066], [side * 0.053, 0.275, -0.104]], 0.0062, { sides: 6, segments: 18 }), '#fdfbf4'],
  ]), along([-0.053, 0.275, -0.104], [0.053, 0.275, -0.104], 0.0062, '#fdfbf4', { sides: 6 }), along([-0.06, 0.086, 0.062], [0.06, 0.086, 0.062], 0.0062, '#fdfbf4', { sides: 6 }),
  [surface([[0.086, 0.064], [0.078, 0.02], [0.082, -0.036], [0.15, -0.06], [0.215, -0.08], [0.27, -0.1]].map(([y, z]) => [-0.056, 0, 0.056].map((x) => [x, y + (x ? 0.004 : -0.004), z]))), '#a89a90'],
];
function viewpoint() {
  const table = [[pad(0.15, 0.02, 0.1, 0.01), '#b8363f', [0, 0.095, 0]], ...[-0.045, 0.045].map((x) => [box(0.02, 0.09, 0.07), '#9b2c35', [x, 0.045, 0]]), ...[[-0.03, 0.01], [0.035, -0.012]].flatMap(([x, z]) => [[rod(0.0115, 0.022, 10, 0.0135), '#fff8ec', [x, 0.116, z]], [rod(0.011, 0.003, 10), '#6b4632', [x, 0.1265, z]]])];
  return [
    ...placed(chair, on(1.36, 0.82, -0.004), 0.28, 1.18), ...placed(chair, on(1.74, 0.84, -0.004), -0.22, 1.18), ...placed(table, on(1.55, 0.83, -0.004), 0.04, 1.1),
    ...tree(on(2.06, 0.66, -0.03), { tall: 1.34, leanX: -0.24, leanZ: -0.04, crown: 0.36, squat: 0.6, seed: 6, wide: 0.05, bark: '#8d857c', moss: '#6d7a5c', greens: ['#4f9a4d', '#66b058', '#448a47', '#7cc165'] }), ...tree(on(2.08, 0.62, -0.03), { tall: 1.5, leanX: 0.06, leanZ: -0.14, crown: 0.34, squat: 0.6, seed: 12, wide: 0.042, bark: '#8d857c', moss: '#6d7a5c', greens: ['#4f9a4d', '#66b058', '#448a47', '#7cc165'] }),
    ...many(5, (k) => [[broadleaf(k * 1.1, { long: 0.13, wide: 0.014, rise: 1.3, drop: 0.5, steps: 5 }), '#d8657a', [2.0, 0.6, 0.66], [], 0.8]]),
    ...many(5, (i) => [[boulder(i, 9, 5, 0.1), '#8b8f9c', on([0.84, 0.98, 1.06, 1.18, 1.3][i], [0.78, 0.9, 1.0, 1.06, 1.1][i], 0.002), [0, i, 0], [0.062, 0.012, 0.042]]]),
  ];
}

function foreground() {
  const giant = (x, z, size, seed) => many(6, (i) => {
    const turn = (i / 6) * TAU + seed;
    const [a, b] = [Math.sin(turn) * size * 0.62, Math.cos(turn) * size * 0.5];
    const high = size * (0.55 + luck(seed + i) * 0.4);
    const top = [x + a, groundAt(x, z) + high, z + b];
    return [along(on(x, z), top, 0.011, '#9d5f5a', { sides: 5 }), [surface([0, 0.5, 1].map((reach) => Array.from({ length: 19 }, (_, k) => {
      const way = (k / 18) * TAU;
      const far = size * 0.42 * reach * (1 + Math.sin(way * 7) * 0.09 * reach);
      return [top[0] + Math.sin(way) * far, top[1] + reach * reach * size * 0.12 + Math.sin(way * 7) * 0.006 * reach - Math.cos(way - turn) * far * 0.34, top[2] + Math.cos(way) * far * 0.86];
    }))), ['#6fb552', '#82c45c', '#5ea349'][i % 3]]];
  });
  return [
    ...giant(-1.96, 0.74, 0.27, 1), ...giant(-0.42, 0.62, 0.2, 4), ...bush(on(-1.56, 0.62, -0.02), 0.11, 3, CLIFF, { lumps: 5 }), ...bush(on(-0.72, 0.5, -0.02), 0.09, 7, CLIFF, { lumps: 5 }),
    ...[[-1.66, 0.66], [-1.5, 0.7], [-1.42, 0.62], [-0.8, 0.58], [-0.66, 0.56]].map(([x, z], i) => [ball(0.045, 10, 8), ['#8fa8f5', '#b79bf0', '#a5bdfb'][i % 3], on(x, z, 0.12), [], [1, 0.8, 1]]), ...many(5, (i) => many(13, (k) => {
      const [x, z] = [[-1.66, 0.66], [-1.5, 0.7], [-1.42, 0.62], [-0.8, 0.58], [-0.66, 0.56]][i];
      const [turn, high] = [k * 2.4, 1 - (k / 13) * 1.3];
      const flatten = Math.sqrt(1 - high * high);
      const [a, b, c] = on(x, z, 0.12);
      return [[ball(0.0125, 5, 4), ['#a5bdfb', '#c9b3f6', '#bccefd'][(i + k) % 3], [a + Math.sin(turn) * flatten * 0.045, b + high * 0.037, c + Math.cos(turn) * flatten * 0.045]]];
    })),
    ...many(26, (i) => {
      const [x, z] = [mix(-2.1, -0.24, luck(i * 2.1)), mix(0.68, 1.12, luck(i * 3.7 + 2))];
      return wetAt(x, z) > 1.5 ? tuft(on(x, z, -0.006), 0.07 + luck(i) * 0.035, i, MEADOW, 5, { steps: 3 }) : [];
    }),
    ...many(8, (i) => [[boulder(i + 20, 9, 7, 0.2), ASH[i % 3], on(mix(-2.0, -0.7, luck(i * 5)), -0.28 - luck(i) * 0.06, 0.01), [i, i, 0], [0.045, 0.034, 0.04]]]),
  ];
}

export const shapes = {
  body: () => [
    [terrain(groundAt, toneAt, { wide: 104, deep: 60, lip: '#7cbf58', side: (x, z) => (z < -0.3 && x < -0.6 ? '#85838c' : '#a98f78') }), '#ffffff'], ...water(), ...jungle(), ...rocks(), ...bridge(), ...lookout(), ...pasture(), ...viewpoint(), ...foreground(),
  ],
  head: () => cowHead,
  fog: () => many(4, (i) => many(6, (k) => [[boulder(i * 6 + k, 11, 8, 0.07), ['#ffffff', '#f3f5fb', '#e9edf6'][k % 3], [[-1.98, -1.62, -1.16, -0.82][i] + (k - 2.5) * 0.075, [0.46, 0.4, 0.42, 0.5][i] + Math.sin(k * 2.1) * 0.02, [-0.42, -0.36, -0.37, -0.42][i] + (k % 2) * 0.03], [], [0.075 + luck(i + k) * 0.03, 0.045 + luck(k * 3 + i) * 0.02, 0.05]]])),
  bow: () => ['#ff6b6b', '#ffab4a', '#ffe066', '#5fd38d', '#58b4ff', '#b58bff'].map((color, i) => [surface([0, 1].map((side) => Array.from({ length: 41 }, (_, k) => {
    const [turn, reach] = [(k / 40) * Math.PI, 0.62 - i * 0.028 - side * 0.029];
    return [Math.cos(turn) * reach, Math.sin(turn) * reach * 1.02, 0];
  }))), color]),
  morpho: () => [[surface([[[0, 0, 0.03], [0.045, 0, 0.055], [0.085, 0, 0.045]], [[0, 0, 0.0], [0.045, 0, 0.004], [0.08, 0, 0.008]], [[0, 0, -0.03], [0.032, 0, -0.045], [0.055, 0, -0.034]]]), '#4f9dff'], [surface([[[0.066, 0.001, 0.052], [0.088, 0.001, 0.048]], [[0.07, 0.001, 0.008], [0.084, 0.001, 0.006]], [[0.046, 0.001, -0.04], [0.06, 0.001, -0.034]]]), '#2b3a66']],
};

export function createTrip(kit, ink, crowded, made) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(made.body, ink));
  const fog = new THREE.Mesh(made.fog, ink);
  root.add(fog);
  const seat = new THREE.Object3D();
  const crowdOf = (shape, count) => {
    const mesh = new THREE.InstancedMesh(shape, crowded, count);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const drops = crowdOf(dressed([[ball(1, 7, 5), FOAM]]), 44);
  const spray = crowdOf(dressed([[boulder(3, 9, 7, 0.08), FOAM]]), 11);
  const smoke = crowdOf(dressed([[boulder(5, 11, 8, 0.1), '#f4efd2']]), 13);
  const bow = new THREE.Mesh(made.bow, ink);
  bow.position.set(FALL - 0.02, 0.12, -0.1);
  root.add(bow);

  const cow = new THREE.Group();
  const [first] = COWS;
  cow.position.set(...on(...first.at, -0.006));
  cow.rotation.y = first.turn;
  cow.scale.setScalar(first.size);
  const head = new THREE.Mesh(made.head, ink);
  head.position.set(...NECK);
  cow.add(head);
  root.add(cow);

  const flies = Array.from({ length: 2 }, (_, i) => {
    const own = new THREE.Group();
    const wings = [-1, 1].map((side) => {
      const wing = new THREE.Mesh(made.morpho, ink);
      wing.scale.x = side;
      own.add(wing);
      return { wing, side };
    });
    own.add(new THREE.Mesh(dressed([[ball(0.007, 7, 5), '#2b3a66', [0, 0, 0], [], [0.8, 0.8, 4.2]]]), ink));
    root.add(own);
    return { own, wings, shift: i * 2.6 };
  });

  const wake = createWaker(1.3);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 2 : time;
    const shown = since > 0 && since < 6;
    const wild = shown && !still ? clamp(since * 2) * clamp((6 - since) * 0.7) : 0;
    for (let i = 0; i < 44; i += 1) {
      const t = (clock * 0.42 + i / 44 + luck(i) * 0.1) % 1;
      const ease = t ** 1.35;
      const { x, y, z, wide, lean } = flowAt(ease);
      seat.position.set(x + (luck(i * 3.3) - 0.5) * 1.6 * wide, y, z + 0.032);
      seat.rotation.set(-lean, 0, 0);
      const size = clamp(t * 9) * clamp((1 - t) * 12);
      seat.scale.set(0.009 * size, (0.03 + ease * 0.045) * size + 0.0001, 0.006 * size);
      seat.updateMatrix();
      drops.setMatrixAt(i, seat.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    const foot = STEPS.at(-1);
    for (let i = 0; i < 11; i += 1) {
      const t = (clock * 0.55 + luck(i * 2.2)) % 1;
      const turn = i * 2.4;
      const size = Math.sin(t * Math.PI) * (0.036 + luck(i) * 0.022) * (1 + wild * 0.5);
      seat.position.set(foot.x + Math.sin(turn) * (0.09 + t * 0.1), foot.y + 0.008 + Math.sin(t * Math.PI) * 0.04, foot.z + 0.055 + Math.cos(turn) * 0.04 + t * 0.04);
      seat.rotation.set(0, turn, 0);
      seat.scale.setScalar(Math.max(0.0001, size));
      seat.updateMatrix();
      spray.setMatrixAt(i, seat.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 13; i += 1) {
      const t = (clock * (0.085 + 0.0) + i / 13) % 1;
      const size = Math.sin(clamp(t * 1.06) * Math.PI) ** 0.7 * (0.06 + t * 0.15) * (0.55 + level * 0.45 + wild * 0.35);
      seat.position.set(PEAK.x + t * t * 0.46 + Math.sin(i * 2.4 + clock * 0.4) * (0.03 + t * 0.05), 0.95 + t * (0.72 + wild * 0.14), PEAK.z + 0.02 + Math.cos(i * 1.9) * 0.05);
      seat.rotation.set(0, i, clock * 0.1 + i);
      seat.scale.setScalar(Math.max(0.0001, size));
      seat.updateMatrix();
      smoke.setMatrixAt(i, seat.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
    fog.position.set(Math.sin(clock * 0.23) * 0.05, Math.sin(clock * 0.31) * 0.012, 0);
    const arch = still ? (shown ? 1 : 0) : clamp(since * 0.9) * clamp((6.4 - since) * 0.9) * (since > 0 && since < 6.4 ? 1 : 0);
    bow.visible = arch > 0.01;
    bow.scale.set(mix(0.86, 1, smooth(arch)), Math.max(0.001, smooth(arch)), 1);
    const graze = Math.sin(clock * 0.34);
    const down = smooth(clamp(graze * 1.6 + 0.9)) * (1 - wild);
    head.rotation.set(0, Math.sin(clock * 0.5) * 0.16 * (1 - down) + wild * -0.9, -down * 0.95 + Math.sin(clock * 5) * 0.03 * down);
    head.position.y = NECK[1] - down * 0.045;
    flies.forEach(({ own, wings, shift }) => {
      const t = clock * 0.5 + shift;
      own.position.set(0.42 + Math.sin(t) * 0.5, 0.66 + Math.sin(t * 1.7) * 0.16 + wild * 0.1, 0.1 + Math.cos(t * 0.8) * 0.26);
      own.rotation.set(0.3, Math.atan2(Math.cos(t) * 0.5, -Math.sin(t * 0.8) * 0.21), 0);
      wings.forEach(({ wing, side }) => {
        wing.rotation.z = side * (0.3 + Math.sin(clock * 11 + shift) * 0.8);
      });
    });
  } };
}
