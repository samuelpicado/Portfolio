import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, lathe, ring, rod, star, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, archShape, bounce, clamp, createBulbs, createHalos, createLamp, createWaker, flat, luck, many, mix, pad, placed, span, terrain, tiles, tube } from './place-kit.js';
import { tuft } from './place-nature.js';
import { createHound } from './place-hound.js';
import { sculptHound } from './place-hound-sculpt.js';
import { PLACE } from './places.js';

const RED = '#b23a3c';
const BLUE = '#3f8fd6';
const TURQUOISE = '#37a9bd';
const ORANGE = '#f0a14c';
const CREAM = '#efe3bd';
const WOOD = '#8a4f33';
const DARK = '#4a2c26';
const SLATS = ['#a5693c', '#955c33', '#b57a48', '#8c5530'];
const LIME = '#c9d63f';
const VINE = '#a3b322';
const BRONZE = '#6b4636';
const LEATHER = '#2b2830';
const IRON = '#2a2a31';
const GOLD = '#f2c866';
const WHITE = '#fffaf2';

const LEFT = { from: [-2.08, 0.4], to: [-1.06, -1.04] };
const BACK = { from: [-1.06, -1.04], to: [0.68, -1.04] };
const PORCH = { from: [0.68, -1.04], to: [2.14, -0.6] };
const EAVE = 1.44;
const PEAK = 2.04;

const longOf = ({ from, to }) => Math.hypot(to[0] - from[0], to[1] - from[1]);
const onWall = ({ from, to }, pieces) => placed(pieces, [(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2], Math.atan2(from[1] - to[1], to[0] - from[0]));
const gableAt = (u) => EAVE + (1 - Math.abs(u) / (longOf(BACK) / 2)) * (PEAK - EAVE);

const VIEWS = {
  lake: (w, h) => [[box(w, h, 0.01), '#cfe0dc', [0, 0, 0]], [box(w, h * 0.34, 0.012), '#8fb4b8', [0, -h * 0.33, 0.001]], [flat([[-w / 2, 0], [w * 0.12, 0], [-w * 0.18, h * 0.42]], 0.012), '#6f8f7c', [0, -h * 0.17, 0.002]], [box(w * 0.2, h * 0.16, 0.014), '#a5694a', [w * 0.2, -h * 0.1, 0.003]], [flat([[-w * 0.13, 0], [w * 0.13, 0], [0, h * 0.13]], 0.014), DARK, [w * 0.2, -h * 0.02, 0.003]]],
  oval: (w, h) => [[box(w, h, 0.01), '#b9607c', [0, 0, 0]], [rod(w * 0.4, 0.012, 20).rotateX(Math.PI / 2), '#f3e7cf', [0, 0, 0.002], [], [1, 1.14, 1]], [ball(w * 0.13, 8, 6), '#c2543f', [0, -h * 0.02, 0.006], [], [1, 1, 0.3]], [ball(w * 0.13, 8, 6), '#dd8a4f', [w * 0.1, h * 0.09, 0.006], [], [1, 1, 0.3]], [ball(w * 0.12, 8, 6), '#7a9b5e', [-w * 0.12, -h * 0.12, 0.006], [], [1.5, 0.6, 0.3]]],
  sail: (w, h) => [[box(w, h, 0.01), '#e9dfc7', [0, 0, 0]], [box(w * 0.86, h * 0.24, 0.012), '#8aa6b5', [0, -h * 0.29, 0.001]], [flat([[0, 0], [w * 0.3, 0], [0, h * 0.5]], 0.012), WHITE, [0, -h * 0.13, 0.003]], [flat([[-w * 0.2, 0], [w * 0.26, 0], [w * 0.16, -h * 0.08], [-w * 0.12, -h * 0.08]], 0.014), WOOD, [0, -h * 0.13, 0.003]]],
  heart: (w, h) => [[box(w, h, 0.01), '#bcd6ef', [0, 0, 0]], ...[-1, 1].map((side) => [ball(w * 0.17, 8, 6), '#e8357f', [side * w * 0.115, h * 0.08, 0.004], [0, 0, side * -0.7], [1, 1.5, 0.3]])],
  bloom: (w, h) => [[box(w, h, 0.01), '#f6efe0', [0, 0, 0]], [box(w * 0.04, h * 0.5, 0.012), '#6d9a5b', [0, -h * 0.16, 0.002]], ...many(5, (i) => [[ball(w * 0.13, 7, 5), '#d9534f', [Math.sin((i / 5) * TAU) * w * 0.16, h * 0.14 + Math.cos((i / 5) * TAU) * w * 0.16, 0.004], [], [1, 1, 0.3]]]), [ball(w * 0.09, 7, 5), GOLD, [0, h * 0.14, 0.007], [], [1, 1, 0.4]]],
};
const framed = (kind, [u, y], [w, h], color, { edge = 0.018, tilt = 0, out = 0.045 } = {}) => [
  [box(w + edge * 2, h + edge * 2, 0.02), color, [u, y, out], [0, 0, tilt]], [box(w + 0.01, h + 0.01, 0.022), WHITE, [u, y, out + 0.001], [0, 0, tilt]],
  ...VIEWS[kind](w - 0.012, h - 0.012).map(([shape, tone, [x, up, z], [a = 0, b = 0, c = 0] = [], size]) => [shape, tone, [u + x * Math.cos(tilt) - up * Math.sin(tilt), y + x * Math.sin(tilt) + up * Math.cos(tilt), out + 0.009 + z], [a, b, c + tilt], size]),
];

function nightPainting([u, y]) {
  const [w, h] = [0.6, 0.38];
  const out = 0.062;
  const add = (shape, color, x, up, layer, more = []) => [shape, color, [u + x, y + up, out + layer * 0.0035], ...more];
  return [
    [box(w + 0.09, h + 0.09, 0.035), '#1f1b20', [u, y, 0.04]], [box(w + 0.024, h + 0.024, 0.037), '#f4ead6', [u, y, 0.041]],
    add(box(w, h, 0.01), '#1d2f52', 0, 0, 0), add(ball(0.026, 12, 8), '#fff1c4', 0.17, 0.13, 1, [[], [1, 1, 0.2]]),
    add(flat([[-0.24, 0], [-0.06, 0], [-0.14, 0.17]], 0.01), '#2f7a63', 0.02, -0.02, 1), add(flat([[-0.16, 0], [0.14, 0], [0.02, 0.23]], 0.01), '#3f9a72', 0.08, -0.02, 2), add(flat([[-0.02, 0.17], [0.02, 0.23], [0.052, 0.168], [0.02, 0.182]], 0.01), '#d5efe2', 0.08, -0.02, 3),
    add(box(w, 0.12, 0.01), '#4fa552', 0, -0.13, 2), add(flat([[-0.05, 0], [0.09, 0], [0.24, -0.12], [0.02, -0.12]], 0.01), '#59a9dc', 0, -0.07, 4), add(flat([[0.0, -0.03], [0.05, -0.03], [0.12, -0.1], [0.07, -0.1]], 0.01), '#c4e6f7', 0.0, -0.05, 5),
    add(box(0.13, 0.066, 0.012), '#f7f3ea', -0.12, -0.042, 4), add(flat([[-0.085, 0], [0.085, 0], [0.05, 0.045], [-0.05, 0.045]], 0.012), '#d9483f', -0.12, -0.01, 5), add(box(0.022, 0.04, 0.012), '#3c6fd0', -0.14, -0.055, 6), add(box(0.024, 0.022, 0.012), '#ffd86b', -0.095, -0.036, 6),
    add(box(0.014, 0.1, 0.012), '#7c4a30', -0.235, -0.02, 5), ...[[-0.25, 0.05], [-0.215, 0.066], [-0.24, 0.085], [-0.2, 0.034]].map(([x, up], i) => add(ball(0.031, 8, 6), ['#e2483f', '#f08a3c'][i % 2], x, up, 6, [[], [1, 0.86, 0.24]])),
    ...[[-0.04, -0.125], [-0.075, -0.15], [-0.2, -0.13]].map(([x, up], i) => add(ball(0.0125, 6, 5), ['#ffd45c', '#ff8fb0', '#ffffff'][i], x, up, 5, [[], [1.4, 1, 0.3]])),
  ];
}

function curtainAt([u, wide], [top, foot], colors, { folds = 9, out = 0.09, deep = 0.022 } = {}) {
  const steps = folds * 6;
  const row = (y, spread) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [u + (t - 0.5) * wide * spread, y, out + Math.sin(t * folds * TAU) * deep * (y === top ? 0.5 : 1)];
  });
  return [[surface([row(foot, 1.04), row(mix(foot, top, 0.5), 0.98), row(top, 1)]), colors]];
}

function room() {
  const back = longOf(BACK);
  const left = longOf(LEFT);
  const planks = 38;
  const [doorAt, doorWide, doorHigh] = [-0.55, 0.48, 0.98];
  const rodHigh = 1.045;
  const vine = (u, y, flip) => [
    [tube([[u, y, 0.118], [u + 0.035 * flip, y + 0.05, 0.12], [u, y + 0.1, 0.12], [u - 0.03 * flip, y + 0.075, 0.12], [u - 0.012 * flip, y + 0.055, 0.12]], 0.0042, { sides: 4, segments: 16 }), VINE],
    ...[[0.04, 0.036], [-0.02, 0.11], [0.03, 0.09]].map(([dx, dy]) => [ball(0.0115, 6, 4), VINE, [u + dx * flip, y + dy, 0.121], [0, 0, flip * 0.7], [1.5, 0.8, 0.4]]),
  ];
  return [
    ...onWall(BACK, [
      [box(back - (doorAt + doorWide / 2 + back / 2), EAVE - 0.02, 0.06), RED, [(back / 2 + doorAt + doorWide / 2) / 2, (EAVE - 0.02) / 2, 0]], [box(doorAt - doorWide / 2 + back / 2, EAVE - 0.02, 0.06), RED, [(doorAt - doorWide / 2 - back / 2) / 2, (EAVE - 0.02) / 2, 0]],
      [box(doorWide, EAVE - 0.02 - doorHigh, 0.06), RED, [doorAt, (EAVE - 0.02 + doorHigh) / 2, 0]], [box(doorWide + 0.02, doorHigh, 0.02), '#4fb9c6', [doorAt, doorHigh / 2, -0.05]], [box(0.13, 0.17, 0.02), '#eaf7ff', [doorAt + 0.12, 0.68, -0.038]], [box(0.15, 0.19, 0.012), WOOD, [doorAt + 0.12, 0.68, -0.04]],
      [flat([[-back / 2, 0], [back / 2, 0], [back / 2, EAVE - 0.05], [0, PEAK - 0.05], [-back / 2, EAVE - 0.05]], 0.04), DARK, [0, 0, -0.036]],
      ...many(planks, (i) => {
        const u = ((i + 0.5) / planks - 0.5) * back;
        const foot = 1.1 + (i % 2 ? 0.03 : 0) + (i % 4 > 1 ? 0.012 : 0);
        const top = gableAt(u) + 0.03;
        return [[box(back / planks - 0.004, top - foot, 0.024), SLATS[(i * 7) % 4], [u, (top + foot) / 2, 0.036]], [rod(back / planks / 2 - 0.002, 0.024, 9).rotateX(Math.PI / 2), SLATS[(i * 7) % 4], [u, foot, 0.036]]];
      }),
      [box(back, 0.05, 0.075), DARK, [0, 0.025, 0.006]],
      ...framed('lake', [-0.62, 1.285], [0.2, 0.135], DARK, { out: 0.062 }), ...framed('oval', [-0.35, 1.39], [0.12, 0.155], '#7c2f42', { out: 0.062, tilt: 0.02 }), ...framed('sail', [-0.12, 1.31], [0.13, 0.17], '#8d5b3c', { out: 0.062, tilt: -0.02 }), ...framed('lake', [0.14, 1.41], [0.19, 0.13], '#5b3a2c', { out: 0.062 }),
      ...framed('heart', [0.14, 1.22], [0.08, 0.1], '#2d3c66', { out: 0.062, tilt: 0.05 }), ...framed('bloom', [0.38, 1.31], [0.12, 0.165], '#c9a066', { out: 0.062 }), ...framed('sail', [0.63, 1.27], [0.15, 0.115], DARK, { out: 0.062, tilt: 0.02 }), ...framed('bloom', [-0.08, 1.6], [0.1, 0.13], '#8d5b3c', { out: 0.062 }),
      ...nightPainting([0.42, 0.79]), ...[-1, 1].map((side) => along([0.42, 1.035, 0.05], [0.42 + side * 0.14, 0.99, 0.05], 0.003, '#d9cbb8', { sides: 4 })), [ball(0.008, 6, 4), GOLD, [0.42, 1.037, 0.05]],

      [rod(0.0135, doorWide + 0.18, 9).rotateZ(Math.PI / 2), BRONZE, [doorAt, rodHigh, 0.09]],
      ...[-1, 1].flatMap((side) => [
        [rod(0.052, 0.026, 20).rotateX(Math.PI / 2), BRONZE, [doorAt + side * (doorWide / 2 + 0.1), rodHigh, 0.09]], [ring(0.038, 0.0075, 6, 20), '#a5785a', [doorAt + side * (doorWide / 2 + 0.1), rodHigh, 0.106]], [ball(0.0165, 9, 6), '#a5785a', [doorAt + side * (doorWide / 2 + 0.1), rodHigh, 0.106], [], [1, 1, 0.6]],
        ...many(10, (i) => [[ball(0.0052, 5, 4), '#a5785a', [doorAt + side * (doorWide / 2 + 0.1) + Math.cos((i / 10) * TAU) * 0.027, rodHigh + Math.sin((i / 10) * TAU) * 0.027, 0.106]]]),
      ]),
      ...curtainAt([doorAt - 0.085, 0.34], [rodHigh - 0.01, 0.05], LIME, { folds: 7 }), ...[[-0.17, 0.2, 1], [-0.05, 0.36, -1], [-0.16, 0.54, 1], [-0.03, 0.7, 1], [-0.12, 0.08, -1]].flatMap(([u, y, flip]) => vine(doorAt + u, y, flip)),
      ...many(4, (i) => [[lathe([[0.0005, 0], [0.048, 0.02], [0.05, 0.085]], 14, -Math.PI / 2, Math.PI), i % 2 ? '#d5e04c' : LIME, [doorAt - 0.215 + i * 0.088, rodHigh - 0.115, 0.108], [], [1, 1.1, 0.5]], [ring(0.043, 0.005, 5, 12, Math.PI), VINE, [doorAt - 0.215 + i * 0.088, rodHigh - 0.075, 0.13], [Math.PI, 0, 0]]]),
    ]),
    ...onWall(LEFT, [
      [box(left, EAVE, 0.06), BLUE, [0, EAVE / 2, 0]], [box(0.68, EAVE - 0.002, 0.064), ORANGE, [-left / 2 + 0.34, EAVE / 2, 0.0]], [box(left, 0.05, 0.075), DARK, [0, 0.025, 0.006]], [box(left + 0.02, 0.05, 0.09), DARK, [0, EAVE + 0.02, 0]],
      ...[[0.44, 0.78]].flatMap(([u, y]) => [
        ...[-1, 1].map((side) => along([u + side * 0.13, y + 0.17, 0.06], [u + side * 0.105, EAVE - 0.02, 0.05], 0.0036, '#d9cbb8', { sides: 4 })),
        [box(0.33, 0.35, 0.05), '#7d2a2b', [u, y, 0.06]], [flat([[-0.18, 0], [0.18, 0], [0.165, 0.03], [0.07, 0.036], [0, 0.062], [-0.07, 0.036], [-0.165, 0.03]], 0.06, 0.004), '#8f3334', [u, y + 0.17, 0.062]], [box(0.37, 0.022, 0.07), '#8f3334', [u, y - 0.18, 0.062]],
        ...many(9, (i) => {
          const [a, b] = [u + ((i % 3) - 1) * 0.1, y + (1 - Math.floor(i / 3)) * 0.106 - 0.045];
          return [[flat(archShape(0.076, 0.088), 0.01), '#dcecf2', [a, b, 0.087]], [ball(0.014, 7, 5), ['#f3b35a', '#e98aa8', '#8fc6a0', '#f7efe0', '#c79ad8'][(i * 3) % 5], [a, b + 0.022, 0.092], [], [0.9, 1.4, 0.5]]];
        }),
      ]),
      ...[[-0.02, 0.8]].flatMap(([u, y]) => [
        [rod(0.118, 0.014, 28).rotateX(Math.PI / 2), '#cfe3ee', [u, y, 0.05], [], [1, 1.52, 1]], [box(0.016, 0.2, 0.004), '#f4fbff', [u - 0.034, y + 0.03, 0.06], [0, 0, -0.5]], [box(0.007, 0.15, 0.004), '#f4fbff', [u - 0.004, y + 0.02, 0.06], [0, 0, -0.5]],
        ...many(34, (i) => {
          const turn = (i / 34) * TAU;
          return [[ball(0.017, 7, 5), i % 2 ? '#c08a4e' : '#a87139', [u + Math.cos(turn) * 0.128, y + Math.sin(turn) * 0.19, 0.056], [0, 0, turn + 0.6], [1.5, 0.8, 1]]];
        }),
        along([u, y + 0.19, 0.05], [u, EAVE - 0.12, 0.05], 0.0036, '#d9cbb8', { sides: 4 }), [ball(0.009, 6, 4), DARK, [u, EAVE - 0.12, 0.05]],
      ]),
      ...[[-0.52]].flatMap(([u]) => [
        [box(0.56, 0.34, 0.2), WOOD, [u, 0.17, 0.14]], [box(0.6, 0.026, 0.23), '#a5633f', [u, 0.35, 0.145]], ...[-0.135, 0.135].flatMap((side) => [[flat(archShape(0.21, 0.25, 0.05), 0.014, 0.004), '#a5633f', [u + side, 0.045, 0.244]], [ball(0.0115, 7, 5), GOLD, [u + side * 0.4, 0.18, 0.256]]]),
        ...[-0.27, 0.27].map((side) => [box(0.026, 0.62, 0.17), WOOD, [u + side, 0.66, 0.12]]), [box(0.6, 0.026, 0.2), '#a5633f', [u, 0.98, 0.13]], [box(0.54, 0.018, 0.17), '#a5633f', [u, 0.76, 0.12]],
        [box(0.4, 0.25, 0.022), '#17181d', [u, 0.52, 0.17]], [box(0.37, 0.22, 0.004), '#5d8fc9', [u, 0.522, 0.183]], [flat([[-0.18, 0], [0.18, 0], [0.18, 0.05], [0.04, 0.03], [-0.07, 0.1], [-0.18, 0.04]], 0.003), '#74c29a', [u, 0.413, 0.186]], [ball(0.018, 9, 7), '#ffe08a', [u + 0.1, 0.57, 0.186], [], [1, 1, 0.2]], [box(0.1, 0.03, 0.06), '#17181d', [u, 0.378, 0.17]],
        ...[-0.2, -0.09, 0.04, 0.16].flatMap((side, i) => [[lathe([[0.002, 0], [0.026, 0.002], [0.02, 0.05], [0.012, 0.075], [0.014, 0.085]], 10), ['#f5e6c8', '#8fb6e2', '#e0785a', '#f5e6c8'][i], [u + side, 0.993, 0.13]], [ball(0.0155, 8, 6), ['#e6b48e', '#d95f7f', '#e8c15a', '#e6b48e'][i], [u + side, 1.09, 0.13]]]),
        ...many(7, (i) => [[box(0.026, 0.1 + luck(i) * 0.035, 0.09), ['#d9534f', '#4f86c9', '#f0b64a', '#6aa66c', '#8b62b0', '#efe3cf', '#2f3f66'][i], [u - 0.2 + i * 0.034, 0.83 + luck(i) * 0.012, 0.12]]]), [ball(0.036, 10, 7), '#d3372f', [u + 0.15, 0.8, 0.13], [], [1.1, 0.72, 1]],
      ]),
      [rod(0.062, 0.02, 24).rotateX(Math.PI / 2), '#1f1f25', [0.7, 1.2, 0.045]], [rod(0.05, 0.022, 24).rotateX(Math.PI / 2), '#f3efe6', [0.7, 1.2, 0.046]], [box(0.006, 0.034, 0.004), '#1f1f25', [0.7, 1.214, 0.059]], [box(0.026, 0.006, 0.004), '#1f1f25', [0.711, 1.2, 0.059]],
    ]),
    ...placed([
      [pad(0.94, 0.15, 0.36, 0.05), LEATHER, [0, 0.13, 0]], [pad(0.96, 0.34, 0.13, 0.06), LEATHER, [0, 0.3, -0.16], [-0.12, 0, 0]], ...[-1, 1].flatMap((side) => [
        [pad(0.13, 0.3, 0.4, 0.06), '#35313b', [side * 0.47, 0.19, 0]], [rod(0.066, 0.4, 14).rotateX(Math.PI / 2), '#3d3945', [side * 0.47, 0.33, 0]], [pad(0.4, 0.11, 0.32, 0.05), '#3d3945', [side * 0.205, 0.235, 0.03]], [pad(0.4, 0.24, 0.1, 0.05), '#3d3945', [side * 0.205, 0.36, -0.105], [-0.14, 0, 0]], [ball(0.01, 6, 4), '#17141b', [side * 0.205, 0.37, -0.05]],
        ...[-0.14, 0.14].map((z) => [rod(0.016, 0.06, 8), DARK, [side * 0.44, 0.03, z]]),
      ]),
      [pad(0.22, 0.2, 0.07, 0.04), '#d9437c', [-0.27, 0.39, 0.0], [-0.32, 0.2, 0.12]], [pad(0.2, 0.19, 0.07, 0.04), LIME, [0.28, 0.38, 0.0], [-0.32, -0.25, -0.1]],
    ], [0.2, 0, -0.74]),
  ];
}

function roof() {
  const back = longOf(BACK);
  const middle = (BACK.from[0] + BACK.to[0]) / 2;
  const [far, near] = [-1.14, -0.62];
  const over = 0.1;
  const drop = ((PEAK - EAVE) / (back / 2)) * over;
  return [
    ...[-1, 1].flatMap((side) => {
      const [low, high] = [[middle + side * (back / 2 + over), EAVE - drop + 0.03], [middle, PEAK + 0.03]];
      const long = Math.hypot(back / 2 + over, high[1] - low[1]);
      const tilt = Math.atan2(high[1] - low[1], high[0] - low[0]);
      const at = (t, lift, z) => [mix(low[0], high[0], t) - Math.sin(tilt) * lift * (side < 0 ? 1 : -1), mix(low[1], high[1], t) + Math.abs(Math.cos(tilt)) * lift, z];
      return [
        [box(long, 0.02, near - far - 0.02), WHITE, at(0.5, 0.004, (near + far) / 2), [0, 0, tilt]], [box(long + 0.02, 0.022, near - far), '#c4584c', at(0.5, 0.03, (near + far) / 2), [0, 0, tilt]],
        ...many(9, (i) => [[box(0.02, 0.016, near - far + 0.004), '#d87465', at((i + 0.5) / 9, 0.046, (near + far) / 2), [0, 0, tilt]]]), [box(long + 0.02, 0.07, 0.034), DARK, at(0.5, 0.0, near + 0.004), [0, 0, tilt]],
      ];
    }),
    [rod(0.028, near - far + 0.02, 9).rotateX(Math.PI / 2), '#d87465', [middle, PEAK + 0.085, (near + far) / 2]], [box(0.05, 0.12, 0.05), DARK, [middle, PEAK + 0.0, near + 0.004]],
    [rod(0.0045, 0.16, 5), DARK, [middle, PEAK - 0.12, near - 0.02]], [lathe([[0.02, 0.06], [0.034, 0.05], [0.09, 0], [0.086, -0.002]], 18), '#f3e2b6', [middle, PEAK - 0.26, near - 0.02]],
  ];
}

function porch() {
  const wide = longOf(PORCH);
  const [windowAt, dartsAt, doorAt] = [-0.3, 0.15, 0.5];
  const high = 1.3;
  return [
    ...onWall(PORCH, [
      [box(wide, high, 0.07), CREAM, [0, high / 2, 0]], [box(wide, 0.16, 0.078), '#cdbf92', [0, 0.08, 0.002]], [box(0.09, high + 0.02, 0.14), '#e2d4a6', [-wide / 2 + 0.03, high / 2, 0.02]], [box(0.1, high, 0.12), '#e2d4a6', [wide / 2 - 0.02, high / 2, 0.02]],

      [box(0.64, 0.66, 0.03), '#3a2b2b', [windowAt, 0.7, 0.03]], [box(0.58, 0.6, 0.012), '#5a5f70', [windowAt, 0.7, 0.043]], ...curtainAt([windowAt - 0.15, 0.24], [0.99, 0.41], '#8d7a63', { folds: 6, out: 0.052, deep: 0.006 }), ...curtainAt([windowAt + 0.17, 0.2], [0.99, 0.41], '#8d7a63', { folds: 5, out: 0.052, deep: 0.006 }),
      [box(0.02, 0.6, 0.02), '#3a2b2b', [windowAt + 0.02, 0.7, 0.062]], [box(0.74, 0.05, 0.12), '#d9c48c', [windowAt, 0.345, 0.05]], [box(0.05, 0.42, 0.004), '#a8b2c6', [windowAt + 0.17, 0.74, 0.064], [0, 0, -0.42]], [box(0.016, 0.3, 0.004), '#a8b2c6', [windowAt + 0.1, 0.76, 0.064], [0, 0, -0.42]],

      ...[[0.105, '#1f2024', 0], [0.092, '#f0e6cd', 0.004], [0.066, '#1f2024', 0.007], [0.062, '#f0e6cd', 0.01], [0.034, '#1f2024', 0.013], [0.014, '#c9372f', 0.019]].map(([size, color, up]) => [rod(size, 0.022, 30).rotateX(Math.PI / 2), color, [dartsAt, 0.88, 0.05 + up]]),
      ...many(20, (i) => [[box(0.0095, 0.024, 0.004), i % 2 ? '#2f9a5a' : '#d63c34', [dartsAt + Math.sin((i / 20) * TAU) * 0.0805, 0.88 + Math.cos((i / 20) * TAU) * 0.0805, 0.0665], [0, 0, (-i / 20) * TAU], [1.6, 0.5, 1]]]), ...many(10, (i) => [[box(0.0028, 0.18, 0.004), '#8d8a80', [dartsAt, 0.88, 0.0715], [0, 0, (i / 10) * Math.PI + 0.157]]]),
      ...[[0.022, 0.03, '#3f8fd6'], [-0.035, -0.012, '#ff5f9e']].flatMap(([x, y, color]) => [along([dartsAt + x, 0.88 + y, 0.07], [dartsAt + x + 0.008, 0.88 + y + 0.012, 0.14], 0.0035, '#d8d8dc', { sides: 5 }), [box(0.022, 0.022, 0.02), color, [dartsAt + x + 0.009, 0.88 + y + 0.014, 0.146], [0, 0, 0.78]]]),

      [flat(archShape(0.46, 1.06, 0.2), 0.05), '#2c2026', [doorAt, 0, 0.026]], [flat(archShape(0.39, 1.02, 0.17), 0.05, 0.005), '#7a4128', [doorAt, 0, 0.04]], ...[-0.095, 0.095].flatMap((side) => [[flat(archShape(0.15, 0.36, 0.05), 0.02, 0.005), '#935233', [doorAt + side, 0.52, 0.066]], [box(0.15, 0.32, 0.02), '#935233', [doorAt + side, 0.25, 0.066]], [box(0.1, 0.25, 0.012), '#7a4128', [doorAt + side, 0.25, 0.074]]]), [ball(0.018, 9, 7), GOLD, [doorAt - 0.17, 0.5, 0.085]],
      ...tiles([-wide / 2 - 0.02, wide / 2 + 0.1], [0.42, 1.19], [0.0, 1.37], ['#c95f48', '#d8745a', '#b9523f', '#cf6a50'], { step: 0.082, row: 0.115 }), [box(wide + 0.1, 0.026, 0.46), DARK, [0.04, 1.285, 0.2], [0.405, 0, 0]], [box(wide + 0.12, 0.05, 0.034), DARK, [0.04, 1.165, 0.41]],
    ]),
    ...placed([
      ...[0, 1, 2].map((i) => [box(0.6, 0.016, 0.044), IRON, [0, 0.215, 0.075 - i * 0.055]]), ...[0, 1].map((i) => [box(0.6, 0.026, 0.012), IRON, [0, 0.285 + i * 0.045, -0.085 - i * 0.012], [-0.2, 0, 0]]),
      ...[-1, 1].flatMap((side) => [
        [tube([[side * 0.3, 0.0, 0.1], [side * 0.3, 0.2, 0.1], [side * 0.3, 0.215, -0.07], [side * 0.3, 0.42, -0.125]], 0.0115, { sides: 6, segments: 18 }), IRON], [tube([[side * 0.3, 0.2, -0.06], [side * 0.3, 0.09, -0.09], [side * 0.3, 0, -0.12]], 0.0115, { sides: 6, segments: 8 }), IRON], [tube([[side * 0.3, 0.33, -0.1], [side * 0.3, 0.335, 0.05], [side * 0.3, 0.3, 0.115], [side * 0.3, 0.21, 0.1]], 0.0105, { sides: 6, segments: 14 }), IRON],
        [tube([[side * 0.3, 0.42, -0.125], [side * 0.22, 0.45, -0.128], [side * 0.12, 0.415, -0.12], [side * 0.075, 0.44, -0.125]], 0.0095, { sides: 6, segments: 14 }), IRON], [ring(0.024, 0.0065, 5, 14), IRON, [side * 0.19, 0.408, -0.118], [-0.2, 0, 0]],
      ]),
      [ring(0.078, 0.0095, 6, 26), IRON, [0, 0.452, -0.13], [-0.2, 0, 0]], [ring(0.026, 0.007, 5, 16), IRON, [0, 0.452, -0.13], [-0.2, 0, 0]], ...many(12, (i) => [[box(0.0055, 0.05, 0.0055), IRON, [Math.sin((i / 12) * TAU) * 0.052, 0.452 + Math.cos((i / 12) * TAU) * 0.051, -0.13 - Math.cos((i / 12) * TAU) * 0.01], [-0.2, 0, (-i / 12) * TAU]]]),
      [pad(0.24, 0.045, 0.16, 0.02), '#b9a58c', [-0.12, 0.245, 0.01], [0, 0.1, 0]],
    ], [1.16, 0, -0.5], -0.28),
    ...[[2.02, -0.24, 1]].flatMap(([x, z, seed]) => [[lathe([[0.004, 0], [0.09, 0], [0.12, 0.16], [0.13, 0.17], [0.105, 0.16]], 16), '#c9734f', [x, 0, z]], [rod(0.104, 0.01, 14), '#5a3b2c', [x, 0.15, z]], ...tuft([x, 0.15, z], 0.42, seed, ['#5fae6c', '#7cc27a', '#4b9a60'], 9, { sway: 0.5 })]),
  ];
}

const TREE = { x: 0.68, z: -0.46, high: 1.22 };
function treePieces() {
  const { x, z, high } = TREE;
  const layers = 9;
  return [
    [rod(0.035, 0.16, 8), DARK, [x, 0.08, z]], [lathe([[0.005, 0], [0.12, 0], [0.14, 0.09], [0.13, 0.1]], 14), '#b93a3f', [x, 0, z]],
    ...many(layers, (i) => {
      const t = i / (layers - 1);
      const [size, y] = [mix(0.35, 0.05, t ** 0.9), mix(0.17, high - 0.1, t)];
      const count = Math.max(8, Math.round(20 - t * 10));
      return [
        [lathe([[size * 0.92, 0], [size * 0.52, 0.07], [0.01, 0.2 - t * 0.04]], 16), i % 2 ? '#2f6f52' : '#2a6449', [x, y, z]],
        ...many(count, (k) => {
          const turn = (k / count) * TAU + i * 0.7;
          return [[rod(0.03 - t * 0.008, 0.15 - t * 0.05, 5, 0.002).rotateX(Math.PI / 2 + 0.42), ['#3b8461', '#2f7355', '#469270'][(k + i) % 3], [x + Math.sin(turn) * size * 0.9, y + 0.006, z + Math.cos(turn) * size * 0.9], [0, turn, 0]]];
        }),
      ];
    }),
    ...[[0.3, 0.32], [1.1, 0.5], [-0.62, 0.46], [0.42, 0.68], [-0.35, 0.82], [0.75, 0.93], [-1.15, 0.3]].flatMap(([turn, y]) => {
      const size = mix(0.35, 0.05, (y - 0.17) / (high - 0.27)) + 0.012;
      const at = [x + Math.sin(turn) * size, y, z + Math.cos(turn) * size];
      return [...many(6, (i) => [[ball(0.03, 7, 5), i % 2 ? '#f0d08a' : '#e3b95e', [at[0] + Math.cos((i / 6) * TAU) * 0.034 * Math.cos(turn), at[1] + Math.sin((i / 6) * TAU) * 0.034, at[2] - Math.cos((i / 6) * TAU) * 0.034 * Math.sin(turn)], [0, turn, (i / 6) * TAU], [1.25, 0.56, 0.4]]]), [ball(0.012, 7, 5), '#fff2c0', [at[0] + Math.sin(turn) * 0.012, at[1], at[2] + Math.cos(turn) * 0.012]]];
    }),
    ...[[0.72, 0.36], [-0.2, 0.5], [0.05, 0.36], [-0.75, 0.66], [0.02, 0.92], [0.95, 0.72], [-0.95, 0.5]].flatMap(([turn, y], i) => {
      const size = mix(0.35, 0.05, (y - 0.17) / (high - 0.27)) + 0.02;
      const at = [x + Math.sin(turn) * size, y - 0.03, z + Math.cos(turn) * size];
      return [[ball(0.026, 12, 9), ['#fbfaf7', '#d9dde4', '#e8b84a'][i % 3], at], ...(i % 3 ? [] : [[ring(0.0258, 0.0035, 4, 18), '#8d8f98', at, [Math.PI / 2, 0, 0]]]), [rod(0.007, 0.012, 6), GOLD, [at[0], at[1] + 0.028, at[2]]]];
    }),
    [star(5, 0.075, 0.034, 0.014), GOLD, [x, high + 0.075, z - 0.005]],
  ];
}

function cakeTable() {
  const [x, z] = [-0.92, 0.16];
  return [
    [rod(0.23, 0.026, 28), '#a5633f', [x, 0.36, z]], [rod(0.03, 0.34, 10, 0.024), WOOD, [x, 0.18, z]], ...[0.4, 2.5, 4.6].map((turn) => [box(0.028, 0.026, 0.17), WOOD, [x + Math.sin(turn) * 0.08, 0.02, z + Math.cos(turn) * 0.08], [0.12, turn, 0]]),
    [rod(0.145, 0.01, 26), '#d5dbe2', [x, 0.378, z]], [rod(0.112, 0.1, 28), WHITE, [x, 0.434, z]], [rod(0.082, 0.012, 24), '#f0a834', [x, 0.486, z]], ...many(13, (i) => [[ball(0.0235, 9, 7), i % 2 ? '#fff6e6' : WHITE, [x + Math.sin((i / 13) * TAU) * 0.096, 0.492, z + Math.cos((i / 13) * TAU) * 0.096], [], [1, 0.86, 1]]]),
    ...many(16, (i) => [[ball(0.014, 7, 5), '#fff1dc', [x + Math.sin((i / 16) * TAU) * 0.113, 0.392, z + Math.cos((i / 16) * TAU) * 0.113]]]), ...[-0.026, 0, 0.026].map((dz, i) => [box(0.07 - i * 0.012, 0.005, 0.009), '#e8357f', [x, 0.493, z + dz]]),
    ...CANDLES.map(([dx, dz]) => [rod(0.0045, 0.12, 6), GOLD, [x + dx, 0.545, z + dz]]),
  ];
}
const CANDLES = [[-0.05, -0.02], [0.012, -0.045], [0.05, 0.0]];

function floorOf(x, z) {
  if (z > 0.86) return luck(Math.round(x * 14) + Math.round(z * 14) * 31) > 0.5 ? '#8fca7f' : '#9ad48a';
  const speck = Math.sin(x * 9.1 + Math.sin(z * 7.3) * 1.7) + Math.sin(z * 11.7 - x * 4.1) + Math.sin((x + z) * 23) * 0.7;
  return speck > 0.9 ? '#8b8d9c' : speck > -0.2 ? '#5e5f6e' : '#454552';
}

const ARCH = [[-0.64, 0.66], [-0.65, 1.0], [-0.57, 1.09], [-0.3, 1.12], [-0.05, 1.09], [0.02, 1.0], [0.0, 0.72]];
const onArch = (part) => {
  const at = part * (ARCH.length - 1);
  const k = Math.min(ARCH.length - 2, Math.floor(at));
  return [mix(ARCH[k][0], ARCH[k + 1][0], at - k), mix(ARCH[k][1], ARCH[k + 1][1], at - k)];
};

export const shapes = {
  body: () => [
    [terrain(() => 0, floorOf, { lip: '#8a8693', side: '#b98f74' }), '#ffffff'],
    ...[-1.8, -1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35, 1.8].map((x) => [box(0.007, 0.004, 1.94), '#33323d', [x, 0.001, -0.12]]), ...[-0.6, -0.15, 0.3, 0.75].map((z) => [box(4.4, 0.004, 0.007), '#33323d', [0, 0.001, z]]),
    [box(4.42, 0.05, 0.07), '#d8c7a6', [0, 0.012, 0.87]],
    ...many(9, (i) => tuft([-2 + i * 0.5 + luck(i) * 0.14, 0, PLACE.front - 0.17 + luck(i + 4) * 0.06], 0.1, i, ['#7cc27a', '#9ad48a'], 5)),
    ...room(), ...roof(), ...porch(), ...treePieces(), ...cakeTable(),
    ...[['#ff5fa8', 0.27, 0.52, 0.06], ['#ff8a3c', 0.44, 0.45, 0.055]].flatMap(([color, x, z, size]) => [[lathe([[0.004, 0.006], [size * 0.72, 0.006], [size, 0], [size * 0.84, 0.042], [size * 0.74, 0.044], [size * 0.62, 0.014], [0.004, 0.012]], 18), color, [x, 0.0, z]], ...many(7, (i) => [[ball(0.0095, 5, 4), '#a5683c', [x + Math.sin(i * 2.4) * size * 0.4, 0.019 + (i % 2) * 0.008, z + Math.cos(i * 2.4) * size * 0.4]]])]),
  ],
  green: () => onWall(PORCH, [
    [tube(ARCH.map(([u, y]) => [u, y, 0.1]), 0.03, { sides: 7, segments: 46 }), '#2f6f52'], ...many(74, (i) => {
      const [u, y] = onArch(i / 73);
      return [[rod(0.012, 0.085, 4, 0.001), ['#3b8461', '#469270', '#2f7355'][i % 3], [u, y, 0.106], [luck(i) * 2.4 - 0.4, 0, luck(i + 9) * TAU]]];
    }),
    ...[[-0.61, 1.04], [0.0, 1.05]].flatMap(([u, y]) => [...many(5, (i) => [[ball(0.03, 7, 5), '#d8343c', [u + Math.cos((i / 5) * TAU) * 0.032, y + Math.sin((i / 5) * TAU) * 0.032, 0.142], [0, 0, (i / 5) * TAU], [1.2, 0.6, 0.4]]]), [ball(0.012, 6, 5), GOLD, [u, y, 0.152]]]),
    ...many(6, (i) => [[box(0.012, 0.17, 0.008), '#f7fbff', [-0.3, 0.955, 0.15], [0, 0, (i / 6) * Math.PI]]]), ...many(12, (i) => [[box(0.008, 0.034, 0.007), '#f7fbff', [-0.3 + Math.sin((i / 12) * TAU) * 0.06, 0.955 + Math.cos((i / 12) * TAU) * 0.06, 0.151], [0, 0, (-i / 12) * TAU + 0.6]]]),
  ]),
  hound: () => sculptHound({ collar: 'plaid' }),
};

export function createHouse(kit, ink, crowded, made) {
  const root = new THREE.Group();
  const lamp = createLamp();
  root.add(new THREE.Mesh(made.body, ink), new THREE.Mesh(made.green, ink));

  const colors = ['#ff4f55', '#4aa8ff', '#53d08a', '#c579ff', '#ffc94d'];
  const wall = onWall(PORCH, many(26, (i) => {
    const [u, y] = onArch((i + 0.5) / 26);
    return [[null, null, [u + (luck(i) - 0.5) * 0.05, y + (luck(i + 5) - 0.5) * 0.05, 0.145]]];
  }));
  const lit = [
    ...wall.map(([, , [x, y, z]], i) => ({ x, y, z, size: 0.0165, color: colors[i % 5], seed: i, from: (i / wall.length) * 0.6 })),
    ...Array.from({ length: 34 }, (_, i) => {
      const t = i / 33;
      const [turn, size] = [t * TAU * 4.2 - 0.6, mix(0.37, 0.07, t ** 0.9)];
      return { x: TREE.x + Math.sin(turn) * size, y: mix(0.22, TREE.high - 0.1, t), z: TREE.z + Math.cos(turn) * size, size: 0.0115, color: i % 3 ? '#fff0c4' : colors[i % 5], seed: i * 1.7, from: 0.2 + t * 0.6 };
    }),
  ];
  const strand = createBulbs(lit);
  root.add(strand.mesh);
  const middle = (BACK.from[0] + BACK.to[0]) / 2;
  const halos = createHalos(kit, [
    ...lit.filter((_, i) => i % 3 === 0).map(({ x, y, z, color }) => ({ x, y, z: z + 0.03, reach: 0.26, color })), { x: TREE.x, y: TREE.high + 0.075, z: TREE.z + 0.04, reach: 0.5, color: '#ffd777' }, { x: middle, y: PEAK - 0.28, z: -0.58, reach: 0.9, color: '#ffcf80' },
  ]);
  root.add(halos.mesh);

  const glowing = new THREE.Mesh(dressed([
    [ball(0.034, 12, 9), '#ffe9a8', [middle, PEAK - 0.275, -0.64], [], 1, { glow: 1 }],
  ]), lamp.ink);
  root.add(glowing);

  const flames = CANDLES.map(([dx, dz]) => {
    const flame = new THREE.Mesh(dressed([[lathe([[0.001, 0], [0.0115, 0.012], [0.009, 0.026], [0.001, 0.05]], 10), '#ffb545', [], [], 1, { glow: 1.2 }], [lathe([[0.001, 0.004], [0.0062, 0.013], [0.001, 0.03]], 8), '#fff3c4', [0, 0, 0.007], [], 1, { glow: 1.4 }]]), lamp.ink);
    flame.position.set(-0.92 + dx, 0.605, 0.16 + dz);
    root.add(flame);
    return flame;
  });

  const hound = createHound(made.hound);
  hound.root.position.set(-0.14, 0, 0.5);
  hound.root.rotation.y = 1.05;
  root.add(hound.root);

  const wake = createWaker(1.4);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const shown = since > 0 && since < 5;
    strand.shine(level, shown ? time * 3.2 : time, still);
    halos.shine(level * (0.34 + news.dusk * 0.4) * (still ? 1 : 0.94 + Math.sin(time * 2.3) * 0.06));
    lamp.set(level * (0.55 + news.dusk * 0.3), still ? 0 : time);
    flames.forEach((flame, i) => {
      const puff = shown ? 1 - span(since, 0.1 + i * 0.16, 0.3 + i * 0.16) + span(since, 2.4 + i * 0.2, 2.8 + i * 0.2) : 1;
      const flick = still ? 1 : 1 + Math.sin(time * 11 + i * 2) * 0.12 + Math.sin(time * 17.3 + i) * 0.08;
      flame.scale.set(Math.max(0.001, puff * level), Math.max(0.001, puff * level * flick), Math.max(0.001, puff * level));
      flame.rotation.z = still ? 0 : Math.sin(time * 5 + i * 3) * 0.14;
    });
    const glad = shown ? clamp(since * 4) * clamp((4.6 - since) * 1.5) : 0;
    hound.pose({ hop: still ? 0 : Math.abs(bounce(since, 2.6, 9)) * 0.2, time: still ? 0 : time, wag: still ? 0 : 0.42 + glad * 0.8, look: still ? 0.2 : Math.sin(time * 0.5) * 0.5 * (1 - glad) - glad * 0.4, nod: still ? 0 : -0.12 - glad * 0.2 + Math.max(0, Math.sin(time * 0.37)) * 0.3 * (1 - glad), pant: 0.2 + glad });
  } };
}
