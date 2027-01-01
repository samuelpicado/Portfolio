import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, lathe, ring, rod, star, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createBulbs, createHalos, createLamp, createWaker, flat, luck, many, mix, pad, placed, smooth, span, strung, terrain, tube } from './place-kit.js';
import { boulder, bush, palm, tree, tuft } from './place-nature.js';

const PAVING = ['#aaa3b8', '#9f98ae', '#b3adc0'];
const LAWN = ['#5fae6b', '#6dbb75', '#549f62'];
const RAILING = '#3f63c4';
const CEMENT = '#b9b4c4';
const COOKIE = '#8e4a3c';
const AMBER = '#ffa53a';
const SNOW = '#f7faff';
const RIBBONS = { red: '#f0303c', gold: '#ffab2e', green: '#1fd187', white: '#dfe8ff' };

const HALL = { x: 0.06, wide: 0.6, high: 0.94, from: 0.36, to: -1.06, mid: -0.08 };
function hoopAt(t, { wide, high }) {
  const base = 0.3;
  const curve = (Math.PI * (wide + high - base)) / 2;
  const far = t * (curve + base * 2);
  if (far < base) return [-wide, far];
  if (far > base + curve) return [wide, base * 2 + curve - far];
  const turn = Math.PI * (1 - (far - base) / curve);
  return [Math.cos(turn) * wide, base + Math.sin(turn) * (high - base)];
}

const OUTLINE = (() => {
  const head = Array.from({ length: 11 }, (_, i) => {
    const turn = ((215 - i * 25) / 180) * Math.PI;
    return [Math.cos(turn) * 0.205, 0.8 + Math.sin(turn) * 0.205];
  });
  const rough = [
    ...head, [0.1, 0.625], [0.24, 0.73], [0.29, 0.85], [0.345, 0.93], [0.43, 0.925], [0.475, 0.845], [0.43, 0.73], [0.34, 0.61], [0.245, 0.5], [0.21, 0.4], [0.25, 0.25], [0.295, 0.1], [0.28, 0.01], [0.2, -0.02], [0.115, 0.02], [0.085, 0.14], [0, 0.235],
    [-0.085, 0.14], [-0.115, 0.02], [-0.2, -0.02], [-0.28, 0.01], [-0.295, 0.1], [-0.25, 0.25], [-0.21, 0.4], [-0.27, 0.385], [-0.36, 0.32], [-0.455, 0.32], [-0.5, 0.4], [-0.47, 0.48], [-0.37, 0.55], [-0.24, 0.63], [-0.1, 0.625],
  ];
  return new THREE.CatmullRomCurve3(rough.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getSpacedPoints(110).slice(0, -1).map(({ x, y }) => [x, y]);
})();
const isInside = (x, y, points = OUTLINE) => points.reduce((inside, [a, b], i) => {
  const [c, d] = points[(i + points.length - 1) % points.length];
  return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !inside : inside;
}, false);
const COOK = { at: [-1.46, 0.12, -0.08], size: 1.42, turn: 0.12 };
const onCook = (pieces) => placed(pieces, COOK.at, COOK.turn, COOK.size);

const cane = (stripes = 15) => {
  const path = new THREE.CatmullRomCurve3([[0, 0], [0, 0.25], [0, 0.5], [0.01, 0.68], [0.075, 0.79], [0.18, 0.8], [0.245, 0.71], [0.25, 0.62]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return many(stripes, (i) => [[tube([0, 0.5, 1].map((t) => path.getPointAt((i + t) / stripes).toArray()), 0.052, { sides: 11, segments: 4 }), i % 2 ? '#ff2f3f' : SNOW, [], [], 1, { glow: i % 2 ? 0.85 : 0.75 }]]).concat([[ball(0.052, 11, 8), SNOW, [0, 0, 0], [], 1, { glow: 0.75 }], [ball(0.052, 11, 8), SNOW, [0.25, 0.62, 0], [], 1, { glow: 0.75 }]]);
};
const CANES = [{ at: [-2.04, 0.12, 0.12], turn: 0.42, size: 0.98 }, { at: [-0.98, 0.12, 0.14], turn: -0.22, size: 0.98 }];

const TREE = { x: 1.5, z: -0.3 };
const GIFTS = [
  [-0.4, 0, 0.34, 0.34, 0.35, 'red', 'green'], [0.02, 0, 0.46, 0.36, -0.12, 'green', 'white'], [0.44, 0, 0.3, 0.3, -0.5, 'gold', 'red'], [-0.3, 0.38, 0.2, 0.27, 0.5, 'red', 'green'], [0.0, 0.42, 0.3, 0.29, 0.1, 'gold', 'red'], [0.31, 0.4, 0.2, 0.27, -0.4, 'red', 'white'],
  [-0.19, 0.76, 0.17, 0.24, 0.45, 'red', 'white'], [0.09, 0.79, 0.23, 0.26, -0.06, 'gold', 'red'], [0.29, 0.74, 0.08, 0.21, -0.6, 'green', 'white'], [-0.13, 1.1, 0.12, 0.18, 0.35, 'white', 'gold'], [0.09, 1.13, 0.15, 0.2, -0.2, 'gold', 'white'], [-0.02, 1.38, 0.08, 0.18, 0.3, 'red', 'gold'], [0.02, 1.62, 0.04, 0.15, -0.25, 'green', 'gold'], [-0.01, 1.82, 0.02, 0.11, 0.2, 'gold', 'red'],
].map(([x, y, z, size, turn, color, bow]) => ({ at: [TREE.x + x, y + 0.02, TREE.z + z], size, turn, color, bow }));

function gift({ at, size, turn, color, bow }) {
  const half = size / 2;
  const [tone, band] = [RIBBONS[color], RIBBONS[bow]];
  const edges = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[box(size, 0.009, 0.009), [0, half + a * half, b * half]], [box(0.009, size, 0.009), [a * half, half, b * half]], [box(0.009, 0.009, size), [a * half, half + b * half, 0]]]));
  return placed([
    [box(size - 0.006, size - 0.006, size - 0.006), tone, [0, half, 0], [], 1, { glow: 0.42 }], ...edges.map(([shape, spot]) => [shape, tone, spot, [], 1, { glow: 1 }]),
    [box(size * 0.17, size + 0.004, size + 0.004), band, [0, half, 0], [], 1, { glow: 0.8 }], [box(size + 0.004, size + 0.004, size * 0.17), band, [0, half, 0], [], 1, { glow: 0.8 }],
    ...many(5, (i) => {
      const way = (i / 5) * TAU + 0.3;
      return [[ring(size * 0.13, 0.0075, 5, 14), band, [Math.sin(way) * size * 0.14, size * 1.1, Math.cos(way) * size * 0.14], [0.5, way + Math.PI / 2, 0], [1, 0.78, 1], { glow: 1 }]];
    }), [ball(size * 0.05, 8, 6), band, [0, size * 1.06, 0], [], 1, { glow: 1 }],
  ], at, turn);
}

const ARCH = { x: 0.06, z: 0.56, wide: 0.8, high: 1.26 };
const TOPS = [-1, 1].map((side) => [ARCH.x + side * 0.27, ARCH.high + 0.03, ARCH.z + 0.03]);
const PALMS = [{ at: [-2.0, 0, -0.86], tall: 1.42, seed: 3, lights: ['#5a7dff', '#ffffff', '#53d08a'] }, { at: [0.98, 0, -0.98], tall: 1.5, seed: 7, lights: ['#53d08a', '#c579ff', '#ffffff'] }];
const STRINGS = [[[-2.06, 1.98, 0.42], [-0.86, 1.9, 0.66]], [[0.98, 1.9, 0.66], [2.08, 2.0, 0.42]]];

function scenery() {
  const baluster = (z, side) => [lathe([[0.02, 0], [0.026, 0.02], [0.014, 0.05], [0.024, 0.11], [0.014, 0.16], [0.024, 0.18]], 9), RAILING, [HALL.x + side * 0.53, 0.05 + Math.sin(clamp((1.12 - z) / 0.62) * Math.PI) * 0.045, z]];
  const curve = (z) => 0.05 + Math.sin(clamp((1.12 - z) / 0.62) * Math.PI) * 0.045;
  const bench = [
    [flat([[-0.075, 0.09], [0.075, 0.09], [0.082, 0.125], [-0.02, 0.135], [-0.062, 0.3], [-0.095, 0.29], [-0.092, 0.12]], 0.34, 0.01), CEMENT, [0, 0, 0]], ...[-0.12, 0.12].map((z) => [flat([[-0.075, 0], [-0.04, 0], [-0.03, 0.05], [0.03, 0.05], [0.04, 0], [0.075, 0], [0.065, 0.1], [-0.075, 0.1]], 0.05, 0.005), CEMENT, [0, 0, z]]),
  ];
  const tower = (x) => [
    [box(0.25, 1.36, 0.16), '#6c6a9c', [x, 0.68, -1.15]], [box(0.29, 0.03, 0.19), '#8482b4', [x, 1.0, -1.15]], [box(0.29, 0.03, 0.19), '#8482b4', [x, 1.36, -1.15]], [rod(0.17, 0.34, 4, 0.004).rotateY(Math.PI / 4), '#59578a', [x, 1.54, -1.15], [], [1, 1, 0.66]], [box(0.014, 0.13, 0.014), '#e9e3f5', [x, 1.76, -1.15]], [box(0.07, 0.014, 0.014), '#e9e3f5', [x, 1.775, -1.15]],
    ...[1.18, 0.82].map((y) => [flat([[-0.036, 0], [0.036, 0], [0.036, 0.09], [0.02, 0.125], [0, 0.135], [-0.02, 0.125], [-0.036, 0.09]], 0.01), '#3d3b66', [x, y - 0.06, -1.068]]),
  ];
  return [
    ...many(4, (i) => [[box(1.02, 0.004, 0.007), '#8a839c', [HALL.x, 0.0225, 0.1 - i * 0.34]]]), [box(0.007, 0.004, 1.46), '#8a839c', [HALL.x, 0.0225, -0.4]], ...[0, 0.05].map((less) => [tube(many(29, (i) => {
      const [x, y] = hoopAt(i / 28, { wide: ARCH.wide - less, high: ARCH.high - less });
      return [[ARCH.x + x, y, ARCH.z]];
    }), 0.009, { sides: 6, segments: 56 }), '#5b5470']), [box(1.06, 0.045, 1.52), PAVING[0], [HALL.x, 0, -0.4]], ...[-1, 1].map((side) => [pad(0.07, 0.07, 1.42, 0.012), CEMENT, [HALL.x + side * 0.565, 0.03, -0.36]]),
    [flat([[-0.32, -0.02], [0.32, -0.02], [0.32, 0.03], ...Array.from({ length: 13 }, (_, i) => [0.31 - (i / 12) * 0.62, 0.05 + Math.sin((i / 12) * Math.PI) * 0.045]), [-0.32, 0.03]], 1.0).rotateY(Math.PI / 2), PAVING[2], [HALL.x, 0, 0.81]],
    ...[-1, 1].flatMap((side) => [
      ...many(8, (i) => [baluster(1.08 - i * 0.078, side)]), [tube(Array.from({ length: 9 }, (_, i) => [HALL.x + side * 0.53, 0.19 + curve(1.12 - (i / 8) * 0.62) - 0.0, 1.12 - (i / 8) * 0.62]), 0.026, { sides: 8, segments: 24 }), RAILING], [tube(Array.from({ length: 9 }, (_, i) => [HALL.x + side * 0.53, curve(1.12 - (i / 8) * 0.62), 1.12 - (i / 8) * 0.62]), 0.02, { sides: 8, segments: 24 }), RAILING], ...[1.13, 0.49].map((z) => [pad(0.075, 0.27, 0.075, 0.012), RAILING, [HALL.x + side * 0.53, 0.135, z]]), ...[1.13, 0.49].map((z) => [ball(0.036, 10, 7), RAILING, [HALL.x + side * 0.53, 0.29, z]]),
      ...[-0.24, -0.66].flatMap((z) => placed(bench, [HALL.x + side * 0.43, 0.022, z], side > 0 ? Math.PI : 0, 0.9)),
    ]),
    ...tower(-0.32), ...tower(0.44), [box(0.56, 0.86, 0.12), '#5f5d90', [0.06, 0.43, -1.17]], [flat([[-0.28, 0], [0.28, 0], [0, 0.24]], 0.12), '#5f5d90', [0.06, 0.86, -1.17]], [rod(0.07, 0.014, 18).rotateX(Math.PI / 2), '#8482b4', [0.06, 0.9, -1.108]], [flat([[-0.13, 0], [0.13, 0], [0.13, 0.3], [0.085, 0.38], [0, 0.42], [-0.085, 0.38], [-0.13, 0.3]], 0.02), '#8482b4', [0.06, 0.02, -1.108]], ...[-1, 1].map((side) => [box(0.095, 0.29, 0.012), '#4a3b58', [0.06 + side * 0.052, 0.165, -1.094]]),
    ...onCook([[flat(OUTLINE, 0.06, 0.01), COOKIE, [0, 0, 0]], [box(0.92, 0.045, 0.12), '#4b4560', [0, -0.045, 0]], ...[-0.3, 0.3].map((x) => along([x, -0.05, -0.05], [x * 0.7, 0.5, -0.045], 0.012, '#4b4560', { sides: 5 }))]),
    ...CANES.map(({ at: [x, , z] }) => [rod(0.1, 0.05, 16, 0.085), '#4b4560', [x, 0.03, z]]),
    [box(1.24, 0.03, 0.78), '#4d6fae', [TREE.x, 0.005, TREE.z + 0.26]], [rod(0.12, 1.9, 11, 0.045), '#6e4c49', [TREE.x, 0.95, TREE.z]], ...many(5, (i) => [along([TREE.x, 0.1, TREE.z], [TREE.x + Math.sin(i * 1.26) * 0.2, 0.0, TREE.z + Math.cos(i * 1.26) * 0.17], 0.05, '#6e4c49', { sides: 6, thin: 0.075 })]),
    ...PALMS.flatMap(({ at, tall, seed }) => palm(at, { tall, seed, leanX: 0.02, reach: 0.5, fronds: 13, trunk: ['#9b8f98', '#8b7f8a'], greens: ['#5a9c74', '#74b388', '#4b8a66'], wide: 0.05, nuts: 0 })),
    ...tree([2.02, -0.02, -0.98], { tall: 0.94, crown: 0.4, seed: 4, greens: ['#3f7f5c', '#4f9169', '#356f50'], bark: '#7b6d75', moss: '#5f535f' }), ...tree([-1.34, -0.02, -1.0], { tall: 1.06, crown: 0.44, seed: 9, greens: ['#3f7f5c', '#4f9169', '#356f50'], bark: '#7b6d75', moss: '#5f535f' }),
    ...[[-1.86, -0.42, 0.17], [-1.54, -0.46, 0.18], [-1.2, -0.44, 0.17], [-0.92, -0.42, 0.14]].flatMap(([x, z, size], i) => [...bush([x, -0.02, z], size, i + 2, ['#3f8a5a', '#4f9b68', '#357a4e'], { tall: 1.25 }), ...many(4, (k) => [[ball(0.017, 7, 5), '#ff5f7f', [x + (luck(i * 4 + k) - 0.5) * size * 1.5, 0.12 + luck(i + k * 3) * 0.18, z + size * 0.86]]])]),
    ...STRINGS.flatMap(([from, to]) => [from, to].map(([x, y, z]) => [rod(0.017, y + 0.03, 8, 0.013), '#4b4560', [x, y / 2, z]])), ...STRINGS.map(([from, to]) => [tube(strung(from, to, 0.16, 9), 0.0045, { sides: 4, segments: 24 }), '#3b3550']),
    ...many(24, (i) => {
      const x = mix(-2.1, 2.1, luck(i * 3.1));
      return Math.abs(x - HALL.x) < 0.62 ? [] : tuft([x, 0, mix(0.62, 1.1, luck(i * 5.7))], 0.085 + luck(i) * 0.03, i, LAWN, 5, { sway: 3, steps: 3 });
    }),
    ...[[-0.72, 0.98], [0.86, 1.02], [1.3, 0.86]].map(([x, z], i) => [boulder(i, 9, 7, 0.16), CEMENT, [x, 0.012, z], [0, i, 0], [0.055, 0.032, 0.045]]),
    [rod(0.05, 0.16, 16, 0.056), '#3f63c4', [0.86, 0.08, 0.36]], [rod(0.06, 0.02, 16), '#2f4f9f', [0.86, 0.165, 0.36]],
  ];
}

function glowing() {
  const lines = 31;
  const serpent = many(lines, (i) => {
    const [x, y] = hoopAt(i / (lines - 1), HALL);
    const [near, far] = [[HALL.x + x, y + 0.02, HALL.mid], [HALL.x + x, y + 0.02, HALL.to]];
    if (i === lines - 1) return [along(near, far, 0.0068, SNOW, { sides: 5, more: { glow: 1 } })];
    const [a, b] = hoopAt((i + 1) / (lines - 1), HALL);
    const end = i % 2 ? far : near;
    return [along(near, far, 0.0068, SNOW, { sides: 5, more: { glow: 1 } }), along(end, [HALL.x + a, b + 0.02, end[2]], 0.0068, SNOW, { sides: 5, more: { glow: 1 } })];
  });
  const hoops = [HALL.mid + 0.004, -0.4, -0.73, HALL.to].map((z) => [tube(Array.from({ length: 25 }, (_, i) => {
    const [x, y] = hoopAt(i / 24, { wide: HALL.wide + 0.012, high: HALL.high + 0.012 });
    return [HALL.x + x, y + 0.02, z];
  }), 0.0075, { sides: 5, segments: 44 }), '#b9c0d6', [], [], 1, { glow: 0.2 }]);
  const silver = many(4, (i) => [[star(4, 0.07 - i * 0.004, 0.024, 0.01), '#e9eefc', [HALL.x, HALL.high - 0.09 - i * 0.115, HALL.mid + 0.03 - 0.0 * i], [0, 0, i * 0.4], 1, { glow: 0.55 }]]);
  const baubles = many(9, (i) => {
    const [x, y] = hoopAt(0.2 + (i / 8) * 0.6, HALL);
    if (Math.abs(x) < 0.1) return [];
    const z = mix(-0.2, -0.86, luck(i * 3));
    return [[ball(0.024, 11, 8), ['#ff5a5f', '#ffc94d', '#53d08a'][i % 3], [HALL.x + x * 0.94, y - 0.09, z], [], 1, { glow: 0.45 }], [rod(0.0018, 0.075, 3), '#dfe8ff', [HALL.x + x * 0.94, y - 0.045, z]]];
  });
  const line = (out, z) => [tube([...OUTLINE.filter((_, i) => i % 2 === 0), OUTLINE[0]].map(([x, y]) => [x * out, (y - 0.45) * out + 0.45, z]), 0.0085, { sides: 6, segments: 190 }), AMBER, [], [], 1, { glow: 1 }];
  const wrist = (from, to) => [along(from, to, 0.021, SNOW, { sides: 7, more: { glow: 0.95 } }), [ball(0.021, 7, 5), SNOW, from, [], 1, { glow: 0.95 }], [ball(0.021, 7, 5), SNOW, to, [], 1, { glow: 0.95 }]];
  const face = [
    ...[-1, 1].flatMap((side) => [[ball(0.034, 14, 10), SNOW, [side * 0.075, 0.835, 0.038], [], [0.86, 1.08, 0.4], { glow: 0.95 }], [ball(0.0145, 10, 7), '#2c2b4a', [side * 0.071, 0.832, 0.051], [], [1, 1, 0.4]], [tube([[side * 0.042, 0.9, 0.036], [side * 0.075, 0.922, 0.038], [side * 0.112, 0.905, 0.036]], 0.0105, { sides: 6, segments: 9 }), '#4f6dff', [], [], 1, { glow: 1 }], [ball(0.026, 11, 8), '#ff7fa0', [side * 0.13, 0.762, 0.033], [], [1, 0.7, 0.3], { glow: 0.7 }]]),
    [tube([[-0.078, 0.752, 0.036], [-0.045, 0.716, 0.039], [0, 0.702, 0.04], [0.045, 0.716, 0.039], [0.078, 0.752, 0.036]], 0.0125, { sides: 6, segments: 16 }), '#ff3d5e', [], [], 1, { glow: 1 }], ...[-1, 1].map((side) => [ball(0.0125, 7, 5), '#ff3d5e', [side * 0.078, 0.752, 0.036], [], 1, { glow: 1 }]),
    ...[0.54, 0.45, 0.36].map((y, i) => [ball(0.026, 12, 8), ['#8f5bff', '#4fd1ff', '#8f5bff'][i], [0, y, 0.037], [], [1, 1, 0.45], { glow: 1 }]),
    ...wrist([-0.4, 0.545, 0.036], [-0.375, 0.325, 0.036]), ...wrist([0.285, 0.835, 0.036], [0.44, 0.745, 0.036]), ...wrist([-0.29, 0.12, 0.036], [-0.09, 0.125, 0.036]), ...wrist([0.09, 0.125, 0.036], [0.29, 0.12, 0.036]),
  ];
  const badge = (at, size) => placed([[star(5, 0.13, 0.058, 0.02), '#1c9a5b', [0, 0, 0], [], 1, { glow: 0.75 }], [tube(Array.from({ length: 11 }, (_, i) => {
    const [turn, reach] = [(i / 10) * TAU, i % 2 ? 0.068 : 0.148];
    return new THREE.Vector3(Math.sin(turn) * reach, Math.cos(turn) * reach, 0.022).toArray();
  }), 0.0085, { sides: 5, segments: 60 }), '#ffd45c', [], [], 1, { glow: 1 }]], at, 0, size);
  return [
    ...serpent, ...hoops, ...silver, ...baubles, ...onCook([line(1.0, 0.045), line(1.0, -0.045), ...face]), ...CANES.flatMap(({ at, turn, size }) => placed(cane(), at, turn, size)), ...GIFTS.flatMap(gift), ...TOPS.flatMap((at) => badge(at, 1.05)),
    ...[-0.32, 0.44].flatMap((x) => [1.18, 0.82].map((y) => [flat([[-0.026, 0], [0.026, 0], [0.026, 0.086], [0, 0.118], [-0.026, 0.086]], 0.006), '#ffcf87', [x, y - 0.052, -1.062], [], 1, { glow: 0.7 }])), [rod(0.05, 0.01, 18).rotateX(Math.PI / 2), '#8fb0ff', [0.06, 0.9, -1.1], [], 1, { glow: 0.8 }],
  ];
}

export const shapes = {
  body: () => [[terrain(() => 0, (x, z) => (Math.abs(x - HALL.x) < 0.6 || z > 0.98 ? PAVING : LAWN)[Math.floor(luck(Math.round(x * 16) + Math.round(z * 16) * 37) * 3)], { lip: '#7f7a93', side: '#57507a' }), '#ffffff'], ...scenery()],
  lit: glowing,
};

function bulbsOf() {
  const gold = many(58, (i) => many(2, (k) => {
    const [x, y] = hoopAt((i + k * 0.5) / 57.5, { wide: ARCH.wide - k * 0.052, high: ARCH.high - k * 0.052 });
    return [{ x: ARCH.x + x, y, z: ARCH.z + (k ? -0.02 : 0.02), size: 0.0115, color: i % 4 ? '#ffc24a' : '#fff0c0', from: Math.abs(i / 57 - 0.5) * 0.8 }];
  }));
  const rainbow = many(6, (h) => many(38, (i) => {
    const [x, y] = hoopAt(i / 37, HALL);
    return [{ x: HALL.x + x, y: y + 0.02, z: mix(HALL.from, HALL.mid + 0.07, h / 5), size: 0.0115, color: [['#3f7dff', '#ffffff', '#35e08a'], ['#35e08a', '#ff5fd0', '#3f7dff'], ['#ffffff', '#ff4f6d', '#c579ff']][h % 3][i % 3], from: 0.1 + h * 0.08 }];
  }));
  const spice = [];
  for (let i = 0; spice.length < 210; i += 1) {
    const [x, y] = [mix(-0.5, 0.48, luck(i * 1.37)), mix(-0.02, 1.0, luck(i * 2.71 + 3))];
    if (isInside(x * 1.06, (y - 0.45) * 1.04 + 0.45) && !(Math.hypot(x, y - 0.8) < 0.15 && y < 0.93)) spice.push([null, null, [x, y, 0.035]]);
  }
  const cookie = onCook(spice).map(([, , [x, y, z]], i) => ({ x, y, z, size: 0.0085, color: ['#ff9d3a', '#ffbe5c', '#ffe0a0', '#ff7a3a'][i % 4], from: 0.2 + luck(i) * 0.5 }));
  const wrapped = GIFTS.flatMap(({ at, size, turn, color }, g) => placed(many(3, (face) => many(24, (i) => {
    const [u, v] = [((i % 6) + 0.5) / 6 - 0.5, (Math.floor(i / 6) + 0.5) / 4];
    if (Math.abs(u) < 0.1) return [];
    const [a, b] = [u * size * 0.96, size / 2 + 0.004];
    return [[null, null, face === 0 ? [a, v * size, b] : [face === 1 ? b : -b, v * size, a]]];
  })), at, turn).map(([, , [x, y, z]], i) => ({ x, y, z, size: 0.0075, color: i % 3 ? new THREE.Color(RIBBONS[color]).lerp(new THREE.Color('#ffffff'), 0.35) : '#ffffff', from: g * 0.05 })));
  const climbing = PALMS.flatMap(({ at: [x, , z], tall, lights }) => many(54, (i) => {
    const t = i / 54;
    return [{ x: x + 0.02 * t * t + Math.sin(t * 60) * 0.058, y: 0.08 + t * (tall - 0.2), z: z + Math.cos(t * 60) * 0.058, size: 0.0125, color: lights[Math.floor(t * 9) % 3], from: t * 0.8 }];
  }));
  const hanging = STRINGS.flatMap(([from, to]) => strung(from, to, 0.16, 12).slice(1, -1).map(([x, y, z], i) => ({ x, y: y - 0.024, z, size: 0.02, color: '#ffcf87', from: i * 0.05 })));
  return [...gold, ...rainbow, ...cookie, ...wrapped, ...climbing, ...hanging];
}

export function createLights(kit, ink, crowded, made) {
  const root = new THREE.Group();
  const lamp = createLamp();
  root.add(new THREE.Mesh(made.body, ink), new THREE.Mesh(made.lit, lamp.ink));
  const bulbs = bulbsOf();
  const strand = createBulbs(bulbs.map((own, i) => ({ ...own, seed: i * 1.3 })), { shape: new THREE.IcosahedronGeometry(1, 0), calm: 0.42, beat: 2.8 });
  root.add(strand.mesh);
  const halos = createHalos(kit, [
    { x: COOK.at[0], y: 0.72, z: 0.02, reach: 2.2, color: '#c4601a' }, { x: COOK.at[0], y: 1.28, z: 0.04, reach: 1.0, color: '#b45a20' }, { x: HALL.x, y: 0.6, z: HALL.mid + 0.05, reach: 1.7, color: '#7f8fd0' }, { x: ARCH.x, y: ARCH.high, z: ARCH.z + 0.06, reach: 1.1, color: '#b5822a' },
    ...GIFTS.map(({ at: [x, y, z], size, color }) => ({ x, y: y + size / 2, z: z + size / 2 + 0.03, reach: size * 2.6, color: new THREE.Color(RIBBONS[color]).multiplyScalar(0.42) })), ...CANES.map(({ at: [x, , z] }) => ({ x: x + 0.08, y: 0.62, z: z + 0.05, reach: 1.0, color: '#8a4a5a' })),
    ...PALMS.map(({ at: [x, , z], tall }) => ({ x, y: tall * 0.45, z: z + 0.08, reach: 1.0, color: '#3a4ab0' })), ...STRINGS.flatMap(([from, to]) => strung(from, to, 0.16, 12).slice(1, -1).filter((_, i) => i % 2 === 0).map(([x, y, z]) => ({ x, y: y - 0.024, z: z + 0.02, reach: 0.26, color: '#ffb45e' }))),
  ]);
  root.add(halos.mesh);

  const comet = new THREE.Group();
  const light = createLamp();
  comet.add(new THREE.Mesh(dressed([[star(5, 0.1, 0.045, 0.02), '#fff3c4', [0, 0, 0], [], 1, { glow: 1.2 }], ...many(3, (i) => [[tube([[-0.06, 0.02 - i * 0.03, 0], [-0.24, 0.07 - i * 0.034, 0], [-0.44 + i * 0.03, 0.07 - i * 0.04, 0]], 0.008, { sides: 5, segments: 14, thin: 0.2 }), ['#bcd2ff', '#ffffff', '#ffe08a'][i], [], [], 1, { glow: 1.2 }]])]), light.ink));
  root.add(comet);
  const wake = createWaker(1.1);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 0 : time;
    const shown = since > 0 && since < 6;
    const wild = shown && !still ? clamp(since * 3) * clamp((6 - since) * 0.8) : 0;
    const relit = shown && !still ? Math.min(1, 1 - span(since, 0, 0.18) + span(since, 0.35, 1.7) * 1.0) : 1;
    const lit = level * relit;
    strand.shine(lit, clock * (1 + wild * 0.0) + wild * Math.sin(clock * 5) * 0.6, still);
    lamp.set(lit * (0.86 + 0.06 * Math.sin(clock * 1.7) + wild * 0.14 * Math.sin(clock * 9)), clock);
    halos.shine(lit * (0.5 + 0.04 * Math.sin(clock * 1.3) + wild * 0.12));
    const fly = shown && !still ? clamp((since - 0.5) / 1.9) : 0;
    const flying = fly > 0 && fly < 1;
    const ride = flying ? smooth(fly) : 0;
    comet.position.set(flying ? mix(-2.0, 2.0, ride) : HALL.x + 0.02, flying ? 1.7 + Math.sin(ride * Math.PI) * 0.5 : 1.62 + Math.sin(clock * 0.9) * 0.015, flying ? 0.1 : -0.92);
    comet.rotation.set(0, 0, flying ? Math.cos(ride * Math.PI) * 0.4 : 0.16);
    comet.scale.setScalar((flying ? 1.25 : 1) * Math.max(0.001, level));
    light.set(level * 0.95, clock);
  } };
}
