import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { createCrowd, gather } from './crowd.js';
import { solid } from './room.js';
import { ball, box, ring, rod, surface } from './shapes.js';
import { dressed, DYE } from './world-things.js';

const CREAM = '#fffaf5';
const WOOD = '#c98b5f';
const PLUM = '#7c4a78';
const GOLD = '#ffd07c';
const LEAF = '#8cc48c';
const ACCENTS = ['#e8357f', '#4fb0a8', '#9b6fd0', '#f7a24f', '#4d9fd8'];
const PETALS = ['#ff7fae', '#ffd36b', '#ffffff', '#c79bff'];
const NEAR = [1.62, 3];
const HOOKS = { tall: [0.27, 0.25, 0.62], wide: [0.42, 0.27, 0.39], shop: [0.36, 0.28, 0.62] };
const WIDTHS = { shirt: [0.1, 0.19], sock: [0.05, 0.1], patch: [0.04, 0.175], bulb: [0.05, 0.05] };
const sagOf = (long, high) => Math.min(0.05 + long * 0.035, high * 0.22);

const facing = (x, y, z) => (left, top, wide, tall) => ({
  at: [((left + wide / 2) / 256 - 0.5) * 2 * x, (1 - (top + tall / 2) / 256) * y, z], wide: (wide / 128) * x, tall: (tall / 256) * y,
});

function pane({ at: [x, y, z], wide, tall }, { hasBox, hasShutters } = {}) {
  const foot = y - tall / 2;
  return [
    [box(wide + 0.034, 0.015, 0.036), CREAM, [x, foot - 0.008, z + 0.016]],
    ...(hasShutters ? [-1, 1].flatMap((side) => [
      [box(0.026, tall * 1.02, 0.014), DYE, [x + side * (wide / 2 + 0.017), y, z + 0.01], [0, side * -0.32, 0]],
      ...[-0.24, 0, 0.24].map((part) => [box(0.018, 0.005, 0.018), CREAM, [x + side * (wide / 2 + 0.017), y + tall * part, z + 0.011], [0, side * -0.32, 0]]),
    ]) : []),
    ...(hasBox ? [
      [box(wide * 0.98, 0.03, 0.036), WOOD, [x, foot - 0.026, z + 0.03]],
      [ball(0.5, 6, 4), LEAF, [x, foot - 0.006, z + 0.032], [], [wide * 0.98, 0.034, 0.044]],
      ...[-0.36, -0.1, 0.16, 0.38].map((part, i) => [ball(0.0135, 4, 3), PETALS[(i + Math.round(x * 30)) & 3], [x + wide * part, foot + 0.012 + (i % 2) * 0.007, z + 0.036 + (i % 2) * 0.012]]),
    ] : []),
  ];
}

const lantern = (x, y, z) => [
  [box(0.012, 0.012, 0.05), PLUM, [x, y + 0.03, z + 0.02]], [rod(0.021, 0.012, 8, 0.008), PLUM, [x, y + 0.022, z + 0.042]],
  [ball(0.0185, 8, 6), '#fff0c4', [x, y, z + 0.042], [], [1, 1.2, 1], { glow: 1.5 }],
];
const path = (x, z) => [0.08, 0.17, 0.27].map((far, i) => [rod(0.042 - i * 0.003, 0.012, 9), i % 2 ? '#f3d3c4' : '#fbe6da', [x + Math.sin(i * 2.4) * 0.022, 0.004, z + far], [0, i, 0], [1.15, 1, 0.82]]);
const chimney = (x, y, z, wide = 0.075, tall = 0.2) => [
  [box(wide, tall, wide), DYE, [x, y, z]], [box(wide * 1.3, 0.024, wide * 1.3), CREAM, [x, y + tall / 2, z]],
  ...[-1, 1].map((side) => [rod(0.015, 0.034, 8, 0.012), '#d98a63', [x + side * wide * 0.26, y + tall / 2 + 0.028, z]]),
  ...[-0.3, 0.02, 0.32].map((part, i) => [box(wide * 0.4, 0.012, 0.004), CREAM, [x + (i % 2 ? 0.014 : -0.012), y + tall * part, z + wide / 2 + 0.001]]),
];

const TRIMS = {
  tall() {
    const [x, y, z, top, out] = [0.27, 0.82, 0.25, 0.4, 0.07];
    const front = facing(x, y, z);
    const drop = (out * top) / x;
    const [lean, long] = [Math.atan2(top, x), Math.hypot(x + out, top + drop)];
    const mid = y + (top - drop) / 2;
    return [
      ...[[60, 130], [150, 130]].flatMap(([a, b]) => pane(front(a, b, 44, 42), { hasBox: true })),
      ...[[60, 66], [150, 66]].flatMap(([a, b]) => pane(front(a, b, 44, 42), { hasShutters: true })),
      ...[-1, 1].flatMap((side) => [
        ...[-1, 1].map((way) => [box(long + 0.02, 0.036, 0.022), CREAM, [side * (x + out) / 2, mid + 0.012, way * (z + out)], [0, 0, -side * lean]]),
        ...Array.from({ length: 6 }, (_, i) => [box(0.036, 0.007, 0.006), DYE, [side * (x + out) * ((i + 0.6) / 6), y + top - ((top + drop) * (i + 0.6)) / 6 + 0.012, z + out + 0.012], [0, 0, -side * lean]]),
        [rod(0.013, 2 * (z + out), 6).rotateX(Math.PI / 2), CREAM, [side * (x + out), y - drop, 0]],
      ]),
      [rod(0.021, 2 * (z + out) + 0.05, 8).rotateX(Math.PI / 2), DYE, [0, y + top + 0.014, 0]],
      ...[-1, 1].map((way) => [ball(0.03, 9, 7), GOLD, [0, y + top + 0.014, way * (z + out + 0.03)]]),
      [ring(0.05, 0.011, 5, 18), CREAM, [0, y + 0.13, z + 0.006]], [rod(0.047, 0.006, 16).rotateX(Math.PI / 2), '#ffd98a', [0, y + 0.13, z + 0.003], [], 1, { glow: 0.9 }],
      [box(0.094, 0.006, 0.008), CREAM, [0, y + 0.13, z + 0.008]], [box(0.006, 0.094, 0.008), CREAM, [0, y + 0.13, z + 0.008]],
      ...chimney(0.15, y + 0.21, -0.08),
      [box(0.18, 0.024, 0.09), '#f3b0c6', [-0.002, 0.012, z + 0.04]], [box(0.13, 0.022, 0.05), '#ffd9e4', [-0.002, 0.034, z + 0.024]],
      [surface([[[-0.085, 0.245, z], [0, 0.3, z], [0.085, 0.245, z]], [[-0.09, 0.225, z + 0.09], [0, 0.284, z + 0.1], [0.09, 0.225, z + 0.09]]]), DYE],
      ...lantern(0.112, 0.19, z),
      ...path(0, z + 0.05),
      ...[-1, 1].flatMap((side) => [
        ...[0.055, 0.085].map((up) => [box(0.17, 0.01, 0.007), CREAM, [side * 0.235, up, z + 0.21]]),
        ...[0.165, 0.21, 0.255, 0.3].map((a, i) => [box(0.02, 0.1 + (i % 2) * 0.014, 0.011), CREAM, [side * a, 0.054, z + 0.216]]),
        [ball(0.045, 8, 6), LEAF, [side * 0.22, 0.03, z + 0.06], [], [1.3, 1, 0.9]],
        ...[-1, 0, 1].map((i) => [ball(0.012, 4, 3), PETALS[(i + 3 + side) & 3], [side * 0.22 + i * 0.034, 0.064 - Math.abs(i) * 0.01, z + 0.09]]),
      ]),
    ];
  },
  wide() {
    const [x, y, z, top, out] = [0.42, 0.52, 0.27, 0.3, 0.07];
    const front = facing(x, y, z);
    const drop = (out * top) / z;
    const [lean, long] = [Math.atan2(top, z), Math.hypot(z + out, top + drop)];
    const mid = y + (top - drop) / 2;
    return [
      ...[[26, 122], [184, 122]].flatMap(([a, b]) => pane(front(a, b, 48, 60), { hasBox: true })),
      ...[-1, 1].flatMap((side) => [
        ...[-1, 1].map((way) => [box(0.022, 0.034, long + 0.02), CREAM, [side * (x + out), mid + 0.012, way * (z + out) / 2], [way * lean, 0, 0]]),
        ...[-1, 1].flatMap((way) => Array.from({ length: 5 }, (_, i) => [box(0.006, 0.007, 0.034), DYE, [side * (x + out + 0.012), y + top - ((top + drop) * (i + 0.6)) / 5 + 0.012, way * (z + out) * ((i + 0.6) / 5)], [way * lean, 0, 0]])),
        [rod(0.014, 2 * (x + out), 6).rotateZ(Math.PI / 2), CREAM, [0, y - drop, side * (z + out)]],
        [ball(0.028, 9, 7), GOLD, [side * (x + out + 0.03), y + top + 0.014, 0]],
      ]),
      [rod(0.021, 2 * (x + out) + 0.05, 8).rotateZ(Math.PI / 2), DYE, [0, y + top + 0.014, 0]],
      [box(0.116, 0.35, 0.126), DYE, [0.215, y + top - 0.03, 0.04]], ...[-0.09, 0.0, 0.09].map((up, i) => [box(0.05, 0.012, 0.004), CREAM, [0.215 + (i % 2 ? 0.02 : -0.018), y + top + 0.03 + up * 0.8, 0.104]]),
      [box(0.145, 0.026, 0.155), CREAM, [0.215, y + top + 0.14, 0.04]], ...[-1, 1].map((side) => [rod(0.019, 0.04, 8, 0.015), '#d98a63', [0.215 + side * 0.03, y + top + 0.17, 0.04]]),
      [box(0.15, 0.13, 0.17), DYE, [-0.14, y + 0.15, 0.15]],
      [surface([[[-0.24, y + 0.2, 0.26], [-0.14, y + 0.3, 0.26], [-0.04, y + 0.2, 0.26]], [[-0.24, y + 0.2, 0.02], [-0.14, y + 0.3, 0.02], [-0.04, y + 0.2, 0.02]]]), '#dc6f52'],
      [surface([[[-0.215, y + 0.212, 0.236], [-0.14, y + 0.286, 0.236], [-0.065, y + 0.212, 0.236]], [[-0.215, y + 0.2, 0.236], [-0.14, y + 0.2, 0.236], [-0.065, y + 0.2, 0.236]]]), CREAM],
      [box(0.078, 0.078, 0.008), '#ffd98a', [-0.14, y + 0.155, 0.237], [], 1, { glow: 1 }], [box(0.082, 0.006, 0.012), CREAM, [-0.14, y + 0.155, 0.237]], [box(0.006, 0.082, 0.012), CREAM, [-0.14, y + 0.155, 0.237]],
      [box(0.09, 0.012, 0.03), CREAM, [-0.14, y + 0.11, 0.246]],
      [surface([[[-0.14, 0.258, z], [0, 0.33, z], [0.14, 0.258, z]], [[-0.15, 0.242, z + 0.15], [0, 0.318, z + 0.16], [0.15, 0.242, z + 0.15]]]), DYE],
      ...[-1, 1].flatMap((side) => [[rod(0.0115, 0.25, 7), CREAM, [side * 0.125, 0.125, z + 0.13]], [rod(0.018, 0.016, 8), GOLD, [side * 0.125, 0.032, z + 0.13]]]),
      [box(0.31, 0.024, 0.17), '#f3c9a4', [0, 0.012, z + 0.085]], [box(0.12, 0.006, 0.06), '#e8357f', [0, 0.027, z + 0.09]], [box(0.2, 0.02, 0.05), '#fbe0c8', [0, 0.008, z + 0.195]],
      ...lantern(0.09, 0.19, z),
      ...path(0, z + 0.17),
      ...[-0.34, 0.33].flatMap((a, i) => [
        [rod(0.036, 0.06, 10, 0.045), '#d98a63', [a, 0.03, z + 0.09]], [ball(0.052, 8, 6), LEAF, [a, 0.085, z + 0.09], [], [1, 0.85, 1]],
        ...[0, 1, 2, 3].map((k) => [ball(0.0125, 4, 3), PETALS[(k + i) & 3], [a + Math.sin(k * 1.7) * 0.034, 0.112 + (k % 2) * 0.012, z + 0.09 + Math.cos(k * 1.7) * 0.034]]),
      ]),
    ];
  },
  shop() {
    const [x, y, z] = [0.36, 0.74, 0.28];
    const front = facing(x, y, z);
    const [low, high, far] = [y * 0.46, y * 0.6, z + 0.17];
    const slope = Math.atan2(high - low, far - z);
    const glass = front(20, 146, 116, 84);
    const [gx, gy] = glass.at;
    return [
      ...[[30, 36], [106, 36], [182, 36]].flatMap(([a, b]) => pane(front(a, b, 46, 48), { hasBox: true })),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = ((i + 0.5) / 9 - 0.5) * 2 * x;
        return [
          [box((2 * x) / 9, 0.012, Math.hypot(high - low, far - z) + 0.02), i % 2 ? CREAM : DYE, [a, (low + high) / 2 + 0.008, (z + far) / 2], [slope, 0, 0]],
          [rod(x / 9, 0.012, 14, x / 9).rotateX(Math.PI / 2), i % 2 ? CREAM : DYE, [a, low, far + 0.003]],
        ];
      }).flat(),
      ...[-1, 1].map((side) => [rod(0.007, 0.2, 5), PLUM, [side * (x - 0.02), low - 0.012, z + 0.082], [1.16, 0, 0]]),
      [box(glass.wide + 0.05, 0.026, 0.06), CREAM, [gx, gy - glass.tall / 2 - 0.012, z + 0.03]],
      ...[['#ff7fae', -0.1], ['#ffd36b', 0], ['#8fdccb', 0.1]].flatMap(([color, a]) => [[ball(0.03, 9, 7), color, [gx + a, gy - glass.tall / 2 + 0.03, z + 0.036]], [ring(0.03, 0.004, 4, 14), CREAM, [gx + a, gy - glass.tall / 2 + 0.03, z + 0.036], [0.7, 0.5, 0]]]),
      [box(0.46, 0.12, 0.03), DYE, [0, y + 0.14, z + 0.03]], [box(0.48, 0.016, 0.04), CREAM, [0, y + 0.205, z + 0.03]], [box(0.48, 0.016, 0.04), CREAM, [0, y + 0.075, z + 0.03]],
      ...[-0.15, 0, 0.15].flatMap((a, i) => [
        [rod(0.036, 0.016, 16).rotateX(Math.PI / 2), [GOLD, CREAM, GOLD][i], [a, y + 0.14, z + 0.052]], [ring(0.033, 0.006, 4, 16), [GOLD, CREAM, GOLD][i], [a, y + 0.14, z + 0.06]],
        ...[-1, 1].map((k) => [rod(0.005, 0.004, 5).rotateX(Math.PI / 2), PLUM, [a + k * 0.01, y + 0.14, z + 0.062]]),
      ]),
      [box(0.012, 0.012, 0.17), PLUM, [x + 0.012, 0.56, z + 0.08]],
      [rod(0.062, 0.018, 18).rotateZ(Math.PI / 2), DYE, [x + 0.012, 0.47, z + 0.12]], [ring(0.056, 0.008, 4, 18).rotateY(Math.PI / 2), CREAM, [x + 0.022, 0.47, z + 0.12]],
      ...[-1, 1].map((k) => [rod(0.003, 0.04, 4), PLUM, [x + 0.012, 0.545, z + 0.12 + k * 0.03]]),
      [box(0.2, 0.022, 0.08), '#cfe6e2', [0.188, 0.011, z + 0.04]],
      ...path(0.188, z + 0.05),
      ...lantern(0.3, 0.24, z),
      [box(0.2, 0.075, 0.11), WOOD, [-0.17, 0.038, z + 0.12]], ...[0.018, 0.056].map((up) => [box(0.206, 0.012, 0.116), '#a8693f', [-0.17, up, z + 0.12]]),
      ...[['#e8357f', -0.23, 0.1], ['#ffb84d', -0.17, 0.13], ['#9b6fd0', -0.11, 0.1], ['#6fc7b2', -0.2, 0.15]].map(([color, a, b]) => [ball(0.035, 9, 7), color, [a, 0.085, z + b]]),
      ...[-1, 1].flatMap((side) => [[box(0.08, 0.05, 0.08), WOOD, [side * 0.26, y + 0.112, -0.12]], [ball(0.07, 8, 6), LEAF, [side * 0.26, y + 0.19, -0.12]], [ball(0.016, 5, 4), '#ff7fae', [side * 0.26 + 0.03, y + 0.235, -0.09]], [ball(0.016, 5, 4), '#ffd36b', [side * 0.26 - 0.034, y + 0.225, -0.085]]]),
    ];
  },
};

const PEG = [box(0.012, 0.04, 0.014), WOOD, [0, -0.008, 0]];
const hanging = (geometry, color, place = [], more = {}) => [geometry, color, place, [], 1, { sway: 26, ...more }];
const WASH = {
  shirt: () => [
    PEG, [box(0.012, 0.04, 0.014), WOOD, [0.09, -0.008, 0]],
    hanging(box(0.13, 0.17, 0.012), DYE, [0.045, -0.105, 0]), ...[-1, 1].map((side) => [box(0.075, 0.055, 0.012), DYE, [0.045 + side * 0.088, -0.05, 0], [0, 0, side * -0.5], 1, { sway: 26 }]),
    hanging(rod(0.026, 0.014, 10).rotateX(Math.PI / 2), CREAM, [0.045, -0.026, 0]), ...[-0.07, -0.11, -0.15].map((y) => hanging(ball(0.006, 5, 4), GOLD, [0.045, y, 0.008])),
  ],
  sock: () => [
    PEG, hanging(box(0.046, 0.12, 0.016), DYE, [0, -0.075, 0]), hanging(box(0.09, 0.046, 0.016), DYE, [0.024, -0.142, 0]), hanging(ball(0.024, 8, 6), CREAM, [0.066, -0.142, 0], {}),
    ...[-0.03, -0.055].map((y) => hanging(box(0.048, 0.011, 0.018), CREAM, [0, y, 0])),
  ],
  patch: () => [
    PEG, [box(0.012, 0.04, 0.014), WOOD, [0.13, -0.008, 0]], hanging(box(0.19, 0.15, 0.01), DYE, [0.065, -0.095, 0]),
    ...[-1, 1].flatMap((side) => [hanging(box(0.17, 0.006, 0.013), CREAM, [0.065, -0.095 + side * 0.062, 0]), hanging(box(0.006, 0.12, 0.013), CREAM, [0.065 + side * 0.082, -0.095, 0])]),
    ...[-1, 1].map((side) => [ball(0.024, 8, 6), CREAM, [0.065 + side * 0.017, -0.084, 0], [], [1, 1, 0.5], { sway: 26 }]), [box(0.036, 0.036, 0.018), CREAM, [0.065, -0.1, 0], [0, 0, Math.PI / 4], 1, { sway: 26 }],
  ],
  hook: () => [[ball(0.021, 8, 6), GOLD], [ring(0.026, 0.006, 4, 12).rotateY(Math.PI / 2), WOOD]],
  bulb: () => [[rod(0.014, 0.03, 7), PLUM, [0, -0.016, 0]], [ball(0.032, 7, 5), DYE, [0, -0.058, 0], [], [1, 1.2, 1], { glow: 1.7, sway: 12 }]],
};
const HUES = ['#ff9dba', '#8fdccb', '#ffd36b', '#a9cbef', '#c7b4ff', '#ff9d6b'];
const LIGHTS = ['#ffd36b', '#ff9fc9', '#8fdccb', '#ffb35c'];

export function createTown(plan, ink, homes) {
  const root = new THREE.Group();
  const crowd = (geometry, many) => {
    const mesh = createCrowd(geometry, ink, many);
    root.add(mesh);
    return mesh;
  };
  const trims = homes.map(({ kind, mesh, list, layers }) => {
    const trim = crowd(dressed(TRIMS[kind]()), list.length);
    trim.instanceMatrix = mesh.instanceMatrix;
    trim.castShadow = true;
    list.forEach((own) => { own.accent = new THREE.Color(ACCENTS[Math.floor(own.tint * 97) % ACCENTS.length]); });
    layers.push([trim, 'accent']);
    return trim;
  });

  const all = homes.flatMap(({ list }) => list);
  const used = new Map();
  const ropes = [];
  const sideOf = ({ kind, size, turn }, x, z) => {
    const [a, b] = [Math.abs(x * Math.cos(turn) - z * Math.sin(turn)), Math.abs(x * Math.sin(turn) + z * Math.cos(turn))];
    const [half, deep] = HOOKS[kind];
    return size * Math.min(half / Math.max(a, 1e-4), deep / Math.max(b, 1e-4));
  };
  const isShade = ({ kind, turn }, x, z) => kind !== 'tall' && x * Math.sin(turn) + z * Math.cos(turn) > 0.6;
  const highOf = (own, up = 1) => plan.landAt(own.x) + HOOKS[own.kind][2] * own.size * Math.min(1.1, up);
  const tie = (a, b, long) => {
    const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
    const [from, to] = [sideOf(a, dx, dz), long - sideOf(b, dx, dz)];
    if (to - from < 0.7) return undefined;
    const middle = (from + to) / 2;
    const heights = [highOf(a), highOf(b)];
    const sag = sagOf(to - from, Math.min(...[a, b].map((own) => HOOKS[own.kind][2] * own.size)));
    const body = solid(a.x + dx * middle, a.z + dz * middle, { hx: (to - from) / 2 - 0.05, hz: 0.07, turn: Math.atan2(-dz, dx), low: Math.min(...heights) - sag - 0.19, high: Math.max(...heights) + 0.05, what: 'rope' });
    const isOwn = (item) => (item.x === a.x && item.z === a.z) || (item.x === b.x && item.z === b.z);
    if (!plan.room.isFree([body], { gap: 0.02, skip: ({ own }) => own && isOwn(own) })) return undefined;
    plan.room.take([body]);
    return { ends: [from, to].map((far) => [a.x + dx * far, a.z + dz * far]), long: to - from, sag, inset: [isShade(a, dx, dz) ? 0.3 : 0.11, isShade(b, -dx, -dz) ? 0.3 : 0.11] };
  };
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    const long = Math.hypot(a.x - b.x, a.z - b.z);
    if (long < NEAR[0] || long > NEAR[1] || Math.abs(a.x - b.x) < long * 0.62 || (used.get(a) ?? 0) > 0 || (used.get(b) ?? 0) > 0) return;
    if (plan.isWalked((a.x + b.x) / 2, (a.z + b.z) / 2, long / 2)) return;
    const [from, to] = a.x < b.x ? [a, b] : [b, a];
    const tied = tie(from, to, long);
    if (!tied) return;
    [a, b].forEach((own) => used.set(own, 1));
    ropes.push({ from, to, ...tied, matrix: new THREE.Matrix4(), slot: -1, tone: new THREE.Color('#ffffff'), zone: plan.zoneAt((a.x + b.x) / 2, (a.z + b.z) / 2) });
  }));

  const wash = [];
  ropes.forEach((rope, i) => {
    const isFair = rope.zone === 3 && i % 3 !== 1;
    const room = rope.long - rope.inset[0] - rope.inset[1];
    const line = [];
    for (let k = 0, used = 0; k < 24; k += 1) {
      const seed = ((i * 7 + k * 3) * 0.618) % 1;
      const kind = isFair ? 'bulb' : ['shirt', 'sock', 'patch', 'sock'][Math.floor(seed * 4)];
      const [before, after] = WIDTHS[kind];
      used += before + after + 0.03;
      if (used > room) break;
      line.push({ kind, before, after, tint: seed * 61 });
    }
    const spare = (room - line.reduce((sum, { before, after }) => sum + before + after, 0)) / Math.max(1, line.length);
    let far = rope.inset[0] + spare / 2;
    line.forEach(({ kind, before, after, tint }) => {
      wash.push({ rope, matrix: new THREE.Matrix4(), slot: -1, t: (far + before) / rope.long, kind, tint });
      far += before + after + spare;
    });
    [0, 1].forEach((t) => wash.push({ rope, matrix: new THREE.Matrix4(), slot: -1, t, kind: 'hook', tint: i }));
  });
  const line = ropes.length && crowd(dressed([[cord(Array.from({ length: 9 }, (_, i) => [i / 8, -4 * (i / 8) * (1 - i / 8), 0]), 0.008, { segments: 18, sides: 4 }), CREAM]]), ropes.length);
  const kinds = Object.keys(WASH).map((kind) => ({ kind, list: wash.filter((own) => own.kind === kind) })).filter(({ list }) => list.length)
    .map(({ kind, list }) => {
      const mesh = crowd(dressed(WASH[kind]()), list.length);
      const hues = kind === 'bulb' ? LIGHTS : HUES;
      list.forEach((own) => { own.tone = new THREE.Color(hues[Math.floor(own.tint) % hues.length]); });
      return { list, layers: [[mesh, 'tone']] };
    });
  const spot = new THREE.Object3D();
  spot.rotation.order = 'YXZ';

  return {
    root,
    move(lifted) {
      trims.forEach((trim) => { trim.visible = lifted < 0.8; });
      if (!line) return;
      ropes.forEach((rope) => {
        const { from, to, long, ends: [[x, z], [a, b]] } = rope;
        rope.level = Math.max(0, Math.min(1, Math.min(from.up, to.up) * 1.6 - 0.6));
        rope.isShown = rope.level > 0.001 && lifted < 0.8;
        if (!rope.isShown) return;
        const [low, high] = [highOf(from, from.up), highOf(to, to.up)];
        rope.turn = Math.atan2(z - b, a - x);
        spot.position.set(x, low, z);
        spot.rotation.set(0, rope.turn, Math.atan2(high - low, long));
        spot.scale.set(long, rope.sag, 1);
        spot.updateMatrix();
        rope.matrix.copy(spot.matrix);
        rope.isFresh = true;
      });
      gather(ropes, [[line, 'tone']]);
      kinds.forEach(({ layers, list }) => {
        list.forEach((own) => {
          const { rope, t } = own;
          own.isShown = rope.isShown;
          if (!own.isShown) return;
          const { from, to, long, ends: [[x, z], [a, b]] } = rope;
          const [low, high] = [highOf(from, from.up), highOf(to, to.up)];
          spot.position.set(x + (a - x) * t, low + (high - low) * t - 4 * t * (1 - t) * rope.sag, z + (b - z) * t);
          spot.rotation.set(0, rope.turn, 0);
          spot.scale.setScalar(rope.level);
          spot.updateMatrix();
          own.matrix.copy(spot.matrix);
          own.isFresh = true;
        });
        gather(list, layers);
      });
    },
  };
}
