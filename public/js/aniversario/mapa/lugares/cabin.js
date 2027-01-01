import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, lathe, ring, rod, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, archShape, bounce, clamp, createBulbs, createHalos, createLamp, createWaker, flat, garland, luck, many, mix, pad, placed, slope, terrain, tiles, tube } from './place-kit.js';
import { boulder, bush, flower, tuft } from './place-nature.js';
import { createCat } from './place-pets.js';

const PLANKS = ['#6b4238', '#613a32', '#74493d', '#67403a'];
const POST = '#4c2f2b';
const TRIM = '#80513f';
const TILES = ['#c8553a', '#d66a48', '#b94a33', '#cf5f40'];
const CLAY = '#d98a5d';
const JOINT = '#b86a45';
const STONES = ['#a6a08f', '#8d9190', '#bba98a', '#7f8a8c', '#c3b79f', '#97866f'];
const CAP = '#a89c98';
const OXIDE = '#a8453a';
const PANEL = '#f1ede8';
const SEAM = '#d2cbc6';
const BLACK = '#24232a';
const SHEET = '#8f9be0';
const RATTAN = '#c08a4e';
const CREAM = '#fdf3e0';
const GOLD = '#f2c866';

const HOME = { left: -2.12, right: 0.52, wall: -0.3, back: -1.12, floor: 0.13 };
const ROOM = { left: 0.52, right: 2.1, back: -1.06, high: 1.66 };
const RIDGE = [-0.72, 1.96];
const EAVE = [0.72, 1.22];
const LOW = 0.56;
const roofAt = (z) => mix(EAVE[1], RIDGE[1], (EAVE[0] - z) / (EAVE[0] - RIDGE[0]));

function porch() {
  const { left, right, wall, floor } = HOME;
  const middle = (left + right) / 2;
  const high = roofAt(wall) - 0.05;
  const rows = 12;
  const [doorAt, paneAt] = [-0.36, -0.95];
  const tilesAcross = 13;
  return [
    [box(right - left + 0.04, floor + 0.3, 1.1), JOINT, [middle, floor / 2 - 0.15, 0.16]],
    ...many(tilesAcross, (i) => many(5, (k) => [[box((right - left) / tilesAcross - 0.008, 0.014, 0.206), (i * 3 + k) % 4 ? CLAY : '#e09a6d', [left + ((i + 0.5) / tilesAcross) * (right - left), floor + 0.003, -0.235 + k * 0.212]]])),
    [box(right - left, high - floor, 0.05), POST, [middle, (high + floor) / 2, wall - 0.04]],
    ...many(rows, (i) => {
      const tall = (high - floor) / rows;
      const cuts = [left, left + 0.62 + luck(i) * 0.5, left + 1.5 + luck(i + 5) * 0.6, right];
      return cuts.slice(1).map((until, k) => [pad(until - cuts[k] - 0.006, tall - 0.009, 0.055, 0.012), PLANKS[(i * 3 + k * 2) % 4], [(until + cuts[k]) / 2, floor + (i + 0.5) * tall, wall - 0.008]]);
    }),
    [flat(archShape(0.5, 0.94, 0.25, 18), 0.06), POST, [doorAt, floor, wall + 0.016]], [flat(archShape(0.42, 0.89, 0.21, 18), 0.05, 0.006), '#9a5a37', [doorAt, floor, wall + 0.036]],
    ...[-0.095, 0.095].flatMap((side) => [[flat(archShape(0.15, 0.4, 0.075), 0.03, 0.006), '#b26c42', [doorAt + side, floor + 0.42, wall + 0.052]], [pad(0.15, 0.3, 0.05, 0.012), '#b26c42', [doorAt + side, floor + 0.21, wall + 0.044]]]), [ring(0.026, 0.006, 6, 16), GOLD, [doorAt - 0.155, floor + 0.42, wall + 0.075]], [ball(0.012, 8, 6), GOLD, [doorAt - 0.155, floor + 0.446, wall + 0.075]],
    [box(0.46, 0.018, 0.2), '#7f8d6c', [doorAt, floor + 0.016, wall + 0.17]],
    [flat(archShape(0.34, 0.5, 0.17, 18), 0.06), POST, [paneAt, floor + 0.38, wall + 0.016]], [box(0.012, 0.46, 0.02), POST, [paneAt, floor + 0.6, wall + 0.062]], [box(0.28, 0.012, 0.02), POST, [paneAt, floor + 0.6, wall + 0.062]], [box(0.4, 0.03, 0.09), TRIM, [paneAt, floor + 0.37, wall + 0.05]],
    ...[left + 0.04, -1.34, -0.24, right - 0.03].flatMap((x, i) => [
      [pad(0.095, roofAt(LOW) - floor - 0.05, 0.095, 0.014), POST, [x, (roofAt(LOW) + floor - 0.05) / 2, LOW]], [box(0.13, 0.05, 0.13), TRIM, [x, floor + 0.025, LOW]], [box(0.15, 0.04, 0.15), TRIM, [x, roofAt(LOW) - 0.075, LOW]],
      ...(i ? [along([x - 0.03, roofAt(LOW) - 0.3, LOW], [x - 0.22, roofAt(LOW) - 0.07, LOW], 0.018, POST, { sides: 5 })] : []), ...(i < 3 ? [along([x + 0.03, roofAt(LOW) - 0.3, LOW], [x + 0.22, roofAt(LOW) - 0.07, LOW], 0.018, POST, { sides: 5 })] : []),
    ]),
    [box(right - left + 0.2, 0.06, 0.06), POST, [middle, roofAt(LOW) - 0.06, LOW]],
    ...many(11, (i) => [slope([left - 0.04 + (i / 10) * (right - left + 0.04), left + (i / 10) * (right - left + 0.04)], [EAVE[0] - 0.02, EAVE[1]], [wall, roofAt(wall)], 0.05, TRIM, 0.036)]),
  ];
}

function stoneWall(from, to, seed) {
  const { floor } = HOME;
  const [low, high] = [-0.06, floor + 0.27];
  const wide = to - from;
  const spots = [];
  for (let y = low + 0.035; y < high - 0.02; y += 0.068) {
    for (let x = from + 0.03 + luck(y * 90 + seed) * 0.05; x < to - 0.02; x += 0.088 + luck(x * 31 + y * 17) * 0.034) spots.push([x, y]);
  }
  return [
    [box(wide, high - low, 0.1), '#8a8178', [(from + to) / 2, (high + low) / 2, LOW + 0.02]], [pad(wide + 0.03, 0.05, 0.19, 0.015), CAP, [(from + to) / 2, high + 0.02, LOW + 0.02]],
    ...spots.map(([x, y], i) => [boulder(i * 1.3 + seed, 8, 6, 0.12), STONES[Math.floor(luck(i * 7 + seed) * STONES.length)], [x, y + (luck(i) - 0.5) * 0.02, LOW + 0.066], [0, 0, luck(i + 3) * 3], [0.052, 0.036 + luck(i + 8) * 0.012, 0.03]]),
  ];
}

function gate(from, to) {
  const { floor } = HOME;
  const [wide, middle] = [to - from, (from + to) / 2];
  return [
    ...[0.05, 0.36].map((up) => [pad(wide, 0.038, 0.05, 0.01), TRIM, [middle, floor + up, LOW]]), ...many(6, (i) => [[pad(0.034, 0.36, 0.03, 0.01), PLANKS[2], [from + ((i + 0.5) / 6) * wide, floor + 0.2, LOW + 0.012]]]),
  ];
}

function sofa() {
  const petal = (x, y, z, color, turn) => many(5, (i) => [[ball(0.016, 6, 4), color, [x + Math.cos((i / 5) * TAU) * 0.018, y + Math.sin((i / 5) * TAU) * 0.018, z], [turn, 0, (i / 5) * TAU], [1.2, 0.7, 0.3]]]);
  return placed([
    ...[-0.4, 0.4].flatMap((x) => [[tube([[x, 0, 0.16], [x, 0.24, 0.17], [x, 0.32, 0.06], [x, 0.31, -0.12], [x, 0.5, -0.2]], 0.022, { sides: 8, segments: 22 }), RATTAN], [rod(0.02, 0.24, 8), RATTAN, [x, 0.1, -0.15]]]),
    [rod(0.028, 0.96, 10).rotateZ(Math.PI / 2), '#a8743d', [0, 0.51, -0.2]], [rod(0.021, 0.84, 9).rotateZ(Math.PI / 2), RATTAN, [0, 0.13, 0.15]], ...[-0.44, 0.44].map((x) => [ball(0.032, 9, 7), '#a8743d', [x, 0.51, -0.2]]), ...many(7, (i) => [[rod(0.0075, 0.36, 5), RATTAN, [-0.3 + i * 0.1, 0.33, -0.18], [-0.2, 0, 0]]]),
    ...[-0.2, 0.2].flatMap((x, i) => [[pad(0.38, 0.1, 0.34, 0.045), CREAM, [x, 0.2, 0.0]], [pad(0.37, 0.25, 0.1, 0.045), CREAM, [x, 0.36, -0.115], [-0.22, 0, 0]], ...petal(x - 0.09, 0.36, -0.052, '#e58aa6', -0.2), ...petal(x + 0.09, 0.41, -0.066, i ? '#c79ad8' : '#f2b867', -0.2), ...petal(x + 0.02, 0.3, -0.044, '#8fb98a', -0.2)]),
  ], [-1.62, HOME.floor, -0.02], 0.1, 0.84);
}

function table() {
  const { floor } = HOME;
  const [x, z] = [0.16, 0.02];
  return [
    ...[-0.13, 0.13].flatMap((dx) => [-0.1, 0.1].map((dz) => [rod(0.013, 0.32, 7), '#f1ede8', [x + dx, floor + 0.16, z + dz]])), [pad(0.4, 0.3, 0.05, 0.03).rotateX(-Math.PI / 2), '#fff2ea', [x, floor + 0.34, z]], [box(0.4, 0.13, 0.006), '#fff2ea', [x, floor + 0.28, z + 0.152]], [box(0.006, 0.13, 0.3), '#fff2ea', [x - 0.2, floor + 0.28, z]],
    ...[[-0.12, 0.28], [0.02, 0.255], [0.13, 0.29]].flatMap(([dx, up], i) => many(5, (k) => [[ball(0.02, 6, 4), i % 2 ? '#e0762f' : '#d3322f', [x + dx + Math.cos((k / 5) * TAU) * 0.022, floor + up + Math.sin((k / 5) * TAU) * 0.022, z + 0.157], [0, 0, (k / 5) * TAU], [1.25, 0.6, 0.3]]])),
    ...[[-0.11, -0.05], [0.08, 0.07], [0.0, -0.09]].flatMap(([dx, dz]) => many(5, (k) => [[ball(0.02, 6, 4), '#d3322f', [x + dx + Math.cos((k / 5) * TAU) * 0.022, floor + 0.366, z + dz + Math.sin((k / 5) * TAU) * 0.022], [0, -(k / 5) * TAU, 0], [1.25, 0.24, 0.6]]])),
    [rod(0.05, 0.12, 16, 0.056), '#e4f1ee', [x + 0.09, floor + 0.426, z - 0.04]], [rod(0.06, 0.02, 16), '#5cc23f', [x + 0.09, floor + 0.494, z - 0.04]], [tube([[x + 0.14, floor + 0.47, z - 0.04], [x + 0.185, floor + 0.46, z - 0.04], [x + 0.18, floor + 0.4, z - 0.04], [x + 0.14, floor + 0.39, z - 0.04]], 0.0085, { sides: 6, segments: 14 }), '#5cc23f'],
    ...[[-0.3, 0.1]].flatMap(([dx, dz]) => [[pad(0.17, 0.17, 0.05, 0.03).rotateX(-Math.PI / 2), '#8e2136', [x + dx, floor + 0.2, z + dz]], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => along([x + dx + a * 0.055, floor + 0.19, z + dz + b * 0.055], [x + dx + a * 0.08, floor, z + dz + b * 0.08], 0.014, '#8e2136', { sides: 6 }))]),
  ];
}

function bedroom() {
  const { left, right, back, high } = ROOM;
  const middle = (left + right) / 2;
  const y = HOME.floor;
  const deskAt = 0.94;
  const cloth = (x, up, color, i) => [[flat([[-0.05, 0], [0.05, 0], [0.062, -0.24 - luck(i) * 0.08], [-0.062, -0.24 - luck(i + 2) * 0.06]], 0.028, 0.008), color, [x, up, back + 0.2], [0, 1.12, 0]]];
  return [
    [box(right - left, y + 0.3, 1.72), '#8c3a32', [middle, y / 2 - 0.15, -0.23]], [box(right - left - 0.02, 0.012, 1.7), OXIDE, [middle, y + 0.004, -0.23]],
    [box(right - left, high - y, 0.05), PANEL, [middle, (high + y) / 2, back]], ...[0.52, 1.04].map((dx) => [box(0.009, high - y, 0.006), SEAM, [left + dx, (high + y) / 2, back + 0.027]]), [box(right - left, 0.009, 0.006), SEAM, [middle, y + 0.94, back + 0.027]],
    [box(0.05, high - y, 0.86), PANEL, [right - 0.02, (high + y) / 2, back + 0.42]], [flat([[0, 0], [0.72, 0], [0.7, 0.06], [0.34, 0.25], [0, 0.04]], 0.05).rotateY(-Math.PI / 2), PLANKS[1], [right - 0.02, high, back + 0.0]],
    [box(0.07, roofAt(HOME.wall) - y, 0.72), PLANKS[0], [left - 0.0, (roofAt(HOME.wall) + y) / 2 - 0.02, -0.68]], [box(0.02, high - y, 0.7), PANEL, [left + 0.042, (high + y) / 2, -0.68]],

    [pad(0.72, 0.03, 0.32, 0.008), '#f5f3f0', [deskAt, y + 0.4, back + 0.2]], ...[-0.33, 0.33].flatMap((dx) => [[box(0.026, 0.4, 0.026), BLACK, [deskAt + dx, y + 0.2, back + 0.08]], [box(0.026, 0.4, 0.026), BLACK, [deskAt + dx, y + 0.2, back + 0.33]], [box(0.024, 0.024, 0.26), BLACK, [deskAt + dx, y + 0.03, back + 0.2]]]),
    ...[[-0.165, 0.16], [0.18, -0.16]].flatMap(([dx, turn]) => placed([[pad(0.33, 0.21, 0.05, 0.008), BLACK, [0, 0.19, 0]], [box(0.03, 0.09, 0.02), BLACK, [0, 0.05, -0.02]], [rod(0.06, 0.01, 16), BLACK, [0, 0.005, -0.01]]], [deskAt + dx, y + 0.416, back + 0.13], turn)),
    [pad(0.24, 0.016, 0.075, 0.006), BLACK, [deskAt - 0.05, y + 0.424, back + 0.28]], ...many(4, (i) => [[box(0.21, 0.004, 0.009), '#6c6a78', [deskAt - 0.05, y + 0.442, back + 0.256 + i * 0.016]]]), [ball(0.02, 9, 6), '#f3f3f6', [deskAt + 0.13, y + 0.425, back + 0.29], [], [0.8, 0.6, 1.2]],
    [tube([[deskAt + 0.225, y + 0.44, back + 0.26], [deskAt + 0.222, y + 0.53, back + 0.265], [deskAt + 0.285, y + 0.555, back + 0.27], [deskAt + 0.345, y + 0.53, back + 0.265], [deskAt + 0.342, y + 0.44, back + 0.26]], 0.0105, { sides: 7, segments: 24 }), '#54d13c'], ...[0.228, 0.339].map((dx) => [rod(0.034, 0.03, 16).rotateZ(Math.PI / 2), '#54d13c', [deskAt + dx, y + 0.448, back + 0.26]]), ...[0.246, 0.321].map((dx) => [rod(0.03, 0.014, 16).rotateZ(Math.PI / 2), BLACK, [deskAt + dx, y + 0.448, back + 0.26]]),
    [rod(0.016, 0.09, 9), '#6cb2f0', [deskAt - 0.31, y + 0.46, back + 0.27]], [rod(0.01, 0.018, 8), '#2f6fd0', [deskAt - 0.31, y + 0.513, back + 0.27]], [pad(0.13, 0.3, 0.25, 0.012), '#1b1a20', [deskAt + 0.23, y + 0.16, back + 0.2]],
    [pad(0.12, 0.15, 0.05, 0.006), '#62b5d6', [deskAt + 0.1, y + 0.98, back + 0.035]], [box(0.075, 0.105, 0.006), '#fdf6ea', [deskAt + 0.1, y + 0.98, back + 0.062]], ...[-1, 1].map((side) => [ball(0.014, 8, 6), '#e8357f', [deskAt + 0.1 + side * 0.01, y + 0.985, back + 0.066], [0, 0, side * -0.7], [1, 1.5, 0.3]]),
    ...placed([
      ...many(5, (i) => [along([0, 0.05, 0], [Math.sin((i / 5) * TAU) * 0.13, 0.03, Math.cos((i / 5) * TAU) * 0.13], 0.011, BLACK, { sides: 6 }), [ball(0.016, 8, 6), '#3b3943', [Math.sin((i / 5) * TAU) * 0.13, 0.016, Math.cos((i / 5) * TAU) * 0.13]]]),
      [rod(0.016, 0.17, 9), '#56545f', [0, 0.13, 0]], [pad(0.27, 0.055, 0.26, 0.022), BLACK, [0, 0.235, 0]], [pad(0.25, 0.36, 0.06, 0.03), '#2e2c35', [0, 0.46, 0.13], [0.12, 0, 0]], ...[-1, 1].map((side) => [tube([[side * 0.13, 0.24, 0.03], [side * 0.165, 0.34, 0.03], [side * 0.16, 0.35, -0.08]], 0.0125, { sides: 6, segments: 10 }), BLACK]),
    ], [deskAt + 0.02, y, back + 0.66], 0.5, 0.94),

    ...[1.44, 1.98].flatMap((x) => [0.06, 0.3].map((dz) => [box(0.02, 0.98, 0.02), BLACK, [x, y + 0.49, back + dz]])), ...[0.12, 0.6, 0.97].map((up) => [box(0.56, 0.016, 0.26), BLACK, [1.71, y + up, back + 0.18]]), [rod(0.009, 0.54, 6).rotateZ(Math.PI / 2), '#9a98a6', [1.71, y + 0.55, back + 0.2]],
    ...['#2f3137', '#e9dcc2', '#7fa3d6', '#f3f0ec', '#3f4c42', '#b8433c', '#c8b799'].flatMap((color, i) => cloth(1.5 + i * 0.07, y + 0.53, color, i)),
    ...many(12, (i) => [[pad(0.15 - luck(i) * 0.02, 0.034, 0.2, 0.012), ['#e9dcc2', '#7a2c38', '#2f3137', '#f3f0ec', '#6f8fc6', '#5d6f58'][(i * 5) % 6], [1.53 + (i % 3) * 0.17, y + 0.63 + Math.floor(i / 3) * 0.036, back + 0.18]]]), ...many(6, (i) => [[pad(0.15, 0.036, 0.2, 0.012), ['#2f3137', '#c8b799', '#8f3a3f', '#46506e', '#e9dcc2', '#3c3a42'][i], [1.53 + (i % 3) * 0.17, y + 0.146 + Math.floor(i / 3) * 0.038, back + 0.18]]]),
    [flat([[-0.075, 0], [0.075, 0], [0.09, -0.36], [0.015, -0.38], [0, -0.1], [-0.015, -0.38], [-0.09, -0.36]], 0.024, 0.006), '#9fc0e8', [1.63, y + 1.0, back + 0.33]], [ball(0.06, 11, 8), '#f4c52e', [1.86, y + 1.03, back + 0.2], [], [1.2, 0.8, 1]], [pad(0.24, 0.1, 0.2, 0.012), '#b07c48', [1.6, y + 1.03, back + 0.16]],

    ...placed([
      [pad(0.98, 0.1, 0.56, 0.03), '#6e4a3a', [0, 0.1, 0]], [pad(0.95, 0.15, 0.54, 0.06), SHEET, [0, 0.21, 0]], [pad(0.2, 0.09, 0.4, 0.04), '#aab4f0', [0.35, 0.31, 0], [0, 0, 0.12]], [pad(0.42, 0.05, 0.56, 0.024), '#6d7ccf', [-0.22, 0.285, 0], [0, 0, 0.02]], ...[-0.05, 0.08].map((dz, i) => [tube([[-0.42, 0.3, dz * 2], [-0.24, 0.316, dz * 2 + 0.05], [-0.05, 0.302, dz * 2 - 0.02]], 0.012, { sides: 6, segments: 12 }), i ? '#8794e0' : '#5f6fc4']),
      ...[-0.44, 0.44].flatMap((dx) => [-0.22, 0.22].map((dz) => [rod(0.02, 0.06, 8), '#4b332a', [dx, 0.03, dz]])),
    ], [1.5, y, 0.3], 0),
    [rod(0.004, 0.2, 5), BLACK, [middle - 0.02, high - 0.02, back + 0.42]],
  ];
}

function roof() {
  const [wide, ends] = [[HOME.left - 0.16, HOME.right + 0.07], [HOME.right + 0.07, ROOM.right + 0.12]];
  const cut = [-0.36, roofAt(-0.36)];
  const back = [-1.28, 1.6];
  return [
    slope(wide, EAVE, RIDGE, 0.03, '#a34a36'), slope(ends, cut, RIDGE, 0.03, '#a34a36'), slope([wide[0], ends[1]], RIDGE, back, 0.03, '#a34a36'),
    ...tiles(wide, EAVE, RIDGE, TILES, { step: 0.098, row: 0.135 }), ...tiles(ends, cut, RIDGE, TILES, { step: 0.098, row: 0.135 }),
    ...many(26, (i) => [[rod(0.045, 0.19, 9, 0.038).rotateZ(Math.PI / 2), TILES[i % 4], [wide[0] + ((i + 0.5) / 26) * (ends[1] - wide[0]), RIDGE[1] + 0.03, RIDGE[0]]]]),
    [box(wide[1] - wide[0], 0.07, 0.03), POST, [(wide[0] + wide[1]) / 2, EAVE[1] - 0.03, EAVE[0]]], [box(ends[1] - ends[0], 0.075, 0.03), POST, [(ends[0] + ends[1]) / 2, cut[1] - 0.03, cut[0]]],
    slope([wide[0] - 0.01, wide[0] + 0.025], [EAVE[0] + 0.01, EAVE[1] - 0.03], [RIDGE[0], RIDGE[1] - 0.03], 0.08, POST), slope([wide[1] - 0.025, wide[1] + 0.01], [EAVE[0] + 0.01, EAVE[1] - 0.03], [cut[0], cut[1] - 0.03], 0.08, POST),
  ];
}

function yard() {
  const { floor } = HOME;
  return [
    ...many(24, (i) => [[box(0.112, 0.03, 0.2), i % 2 ? '#dd7a45' : '#c96437', [-2.08 + i * 0.113, 0.016, 0.72]]]), ...many(24, (i) => many(3, (k) => [[box(i % 2 ? 0.003 : 0.09, 0.004, i % 2 ? 0.17 : 0.003), '#a84f2b', [-2.08 + i * 0.113 + (i % 2 ? (k - 1) * 0.03 : 0), 0.032, 0.72 + (i % 2 ? 0 : (k - 1) * 0.055)]]])),
    ...many(90, (i) => [[boulder(i, 6, 4, 0.1), ['#a9a7a3', '#8f8f90', '#c2beb6', '#7d7f84'][i % 4], [-2.05 + luck(i) * 4.1, 0.004, 0.88 + luck(i + 40) * 0.26], [0, i, 0], 0.017 + luck(i + 7) * 0.016]]),
    ...[0, 1].map((i) => [box(0.4 + i * 0.06, 0.09, 0.1), i ? CLAY : JOINT, [-0.43, floor - 0.05 - i * 0.045, 0.66 + i * 0.07]]),
    ...[[-1.72, 1.02, 0.15], [0.62, 0.98, 0.19]].flatMap(([x, z, tall], i) => [[lathe([[0.004, 0], [0.034, 0], [0.036, tall * 0.8], [0.02, tall], [0.004, tall]], 9), '#6f8f62', [x, 0, z]], ...many(8, (k) => [[box(0.005, tall * 0.84, 0.006), '#8fb07a', [x + Math.sin((k / 8) * TAU) * 0.035, tall * 0.44, z + Math.cos((k / 8) * TAU) * 0.035], [0, (k / 8) * TAU, 0]]]), ...(i ? flower([x, tall + 0.01, z], 0.05, '#ff8fb0') : [])]),
    ...bush([-2.0, 0.0, -0.95], 0.42, 2, ['#8fcf6f', '#7bbf62', '#a5dc83'], { tall: 1.5 }), ...bush([-1.62, 0.3, -1.12], 0.4, 5, ['#7bbf62', '#69ae58', '#93d177'], { tall: 1.7 }), ...bush([2.02, 0.2, -1.12], 0.36, 9, ['#8fcf6f', '#7bbf62', '#a5dc83'], { tall: 2.2 }),
    ...tuft([2.06, 0, 0.92], 0.34, 3, ['#6fbf6a', '#8fd07c', '#5aa95c'], 9, { sway: 0.8 }), ...tuft([0.36, 0, 0.86], 0.15, 8, ['#8fd07c', '#6fbf6a'], 6), ...many(5, (i) => flower([1.0 + i * 0.2, 0.09 + luck(i) * 0.03, 0.78 + luck(i + 2) * 0.1], 0.052, ['#ff7f7a', '#ffd35c', '#ff9fc4'][i % 3], { stem: 0.09, turn: i })),
  ];
}

const STRING = [[HOME.left, EAVE[1] - 0.05, EAVE[0] + 0.03], [HOME.right, EAVE[1] - 0.05, EAVE[0] + 0.03]];
const bulbsOf = () => garland(...STRING, 0, 15, ['#ffd98a', '#ffe9b8', '#ffc56b'], { size: 0.021 }).bulbs.map((own, i) => ({ ...own, y: own.y - 0.05 * (0.5 - 0.5 * Math.cos(i * 1.9)), from: (i / 15) * 0.6 }));

export const shapes = {
  body: () => [
    [terrain(() => 0, (x, z) => (z > 0.83 ? '#b5b1aa' : '#94cf7e'), { lip: '#8d8a88' }), '#ffffff'],
    ...porch(), ...stoneWall(HOME.left - 0.02, -0.68, 1), ...stoneWall(-0.18, HOME.right + 0.02, 7), ...gate(-0.66, -0.2), ...sofa(), ...table(), ...bedroom(), ...roof(), ...yard(), [tube([STRING[0], ...bulbsOf().map(({ x, y, z }) => [x, y + 0.024, z]), STRING[1]], 0.0045, { sides: 4, segments: 90 }), '#4c2f2b'],
  ],
};

export function createCabin(kit, ink, crowded, made) {
  const root = new THREE.Group();
  const lamp = createLamp();
  const y = HOME.floor;
  const screens = [[0.775, 0.16], [1.12, -0.16]];
  const { back } = ROOM;
  root.add(new THREE.Mesh(made.body, ink));
  const bulbs = bulbsOf();
  const strand = createBulbs(bulbs, { calm: 0.22 });
  root.add(strand.mesh);

  root.add(new THREE.Mesh(dressed([
    [flat(archShape(0.28, 0.46, 0.14, 18), 0.03), '#ffd98a', [-0.95, y + 0.4, HOME.wall + 0.038], [], 1, { glow: 0.75 }], [ball(0.032, 12, 9), '#fff0c4', [1.29, ROOM.high - 0.13, back + 0.42], [], 1, { glow: 0.9 }],
    ...screens.flatMap(([x, turn], i) => placed([[box(0.306, 0.186, 0.004), i ? '#b56ad8' : '#4b7fd6', [0, 0.19, 0.027], [], 1, { glow: 0.55 }], [box(0.306, 0.06, 0.005), i ? '#ff9fcf' : '#6fd0b0', [0, 0.127, 0.0275], [], 1, { glow: 0.6 }], ...(i ? [[ball(0.03, 12, 8), '#ffe08a', [0.06, 0.225, 0.029], [], [1, 1, 0.1], { glow: 0.8 }], ...many(4, (k) => [[box(0.05, 0.03 + k * 0.012, 0.005), '#7a46b8', [-0.11 + k * 0.055, 0.17 + k * 0.006, 0.0285], [], 1, { glow: 0.5 }]])] : many(4, (k) => [[box(0.1 + (k % 2) * 0.05, 0.012, 0.005), '#d9ecff', [-0.06 + (k % 2) * 0.02, 0.25 - k * 0.026, 0.0285], [], 1, { glow: 0.6 }]]))], [x, y + 0.416, back + 0.13], turn)),
  ]), lamp.ink));

  const halos = createHalos(kit, [
    ...bulbs.filter((_, i) => i % 2 === 0).map(({ x, y: up, z, color }) => ({ x, y: up, z: z + 0.03, reach: 0.34, color })), { x: -0.95, y: y + 0.6, z: HOME.wall + 0.12, reach: 1.0, color: '#ffb95e' },
    { x: 0.95, y: y + 0.68, z: back + 0.2, reach: 1.5, color: '#8b4be0' }, { x: 1.1, y: y + 0.6, z: back + 0.24, reach: 0.8, color: '#ff7fd0' }, { x: 1.29, y: ROOM.high - 0.13, z: back + 0.48, reach: 0.55, color: '#ffe2a4' },
  ]);
  root.add(halos.mesh);

  const cat = createCat(ink, { size: 1.22 });
  cat.root.position.set(-1.0, y + 0.315, LOW + 0.02);
  cat.root.rotation.y = 0.25;
  root.add(cat.root);

  const wake = createWaker(1.3);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const shown = since > 0 && since < 5;
    const flick = shown ? 0.75 + 0.25 * Math.sin(since * 14) * Math.exp(-since) : 1;
    strand.shine(level, shown ? time * 3 : time, still);
    lamp.set(level * flick * (0.7 + news.dusk * 0.3), still ? 0 : time);
    halos.shine(level * flick * (0.32 + news.dusk * 0.4));
    const glad = shown ? clamp(since * 3) * clamp((4.4 - since) * 1.4) : 0;
    const hop = still ? 0 : Math.max(0, bounce(since, 1.6, 8));
    cat.root.position.y = y + 0.315 + hop * 0.24;
    cat.pose({ time: still ? 0 : time, look: still ? 0.2 : mix(Math.sin(time * 0.43) * 0.7, 0.1, glad), nod: still ? 0 : mix(Math.sin(time * 0.31) * 0.12, -0.2, glad), swish: 1 + glad * 1.4 });
  } };
}
