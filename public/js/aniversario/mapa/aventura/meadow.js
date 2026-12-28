import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { createCrowd, gather } from './crowd.js';
import { ball, blade, box, lathe, ring, rod, surface, TAU } from './shapes.js';
import { createWorldInk, dressed, DYE } from './world-things.js';

const REACH = 13.6;
const SLACK = 1;

function pad(radius, notch, steps = 12) {
  const at = (i, reach, y) => {
    const turn = notch / 2 + ((TAU - notch) * i) / steps;
    return [Math.sin(turn) * reach, y, Math.cos(turn) * reach];
  };
  return surface([0.001, 0.72, 1].map((part, row) => Array.from({ length: steps + 1 }, (_, i) => at(i, radius * part, row === 2 ? 0.016 : 0.004))));
}

function crumpled(radius) {
  const shape = new THREE.IcosahedronGeometry(radius, 1);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const dent = 0.84 + 0.2 * Math.abs(Math.sin(x * 61 + y * 37) * Math.cos(z * 53 - y * 29));
    position.setXYZ(i, x * dent, y * dent, z * dent);
  }
  shape.computeVertexNormals();
  return shape;
}

const bloom = (size, y, x = 0, z = 0) => [
  ...Array.from({ length: 6 }, (_, i) => {
    const turn = (i / 6) * TAU + x * 9;
    return [ball(0.034 * size, 5, 3), DYE, [x + Math.sin(turn) * 0.045 * size, y, z + Math.cos(turn) * 0.045 * size], [0.3 * Math.cos(turn), 0, -0.3 * Math.sin(turn)], [1, 0.4, 1], { sway: 6, glow: 0.18 }];
  }),
  [rod(0.03 * size, 0.018 * size, 10, 0.026 * size), '#ffd07c', [x, y + 0.014 * size, z], [], 1, { sway: 6, glow: 0.3 }],
  ...[[-1, 0], [1, 0]].map(([a]) => [rod(0.005 * size, 0.004, 5), '#8d5a3c', [x + a * 0.009 * size, y + 0.024 * size, z], [], 1, { sway: 6 }]),
];
const stalk = (high, x = 0, z = 0) => [
  [rod(0.007, high, 4), '#79b487', [x, high / 2, z], [], 1, { sway: 6 }],
  ...[0.6, 3.6].map((turn, i) => [blade(turn, { high: high * (0.42 + i * 0.12), wide: 0.016, lean: 0.07, from: [x, z] }), '#8cc48c', [], [], 1, { sway: 6 }]),
];

const PLANTS = {
  tuft: () => Array.from({ length: 8 }, (_, i) => {
    const turn = (i / 8) * TAU + (i % 3) * 0.3;
    return [blade(turn, { high: 0.13 + ((i * 0.618) % 1) * 0.13, wide: 0.017, lean: 0.05 + (i % 3) * 0.03, from: [Math.sin(turn) * 0.03, Math.cos(turn) * 0.03] }), ['#ffffff', '#e4f3df', '#d2e8cf'][i % 3], [], [], 1, { sway: 5, isDyed: true }];
  }),
  flower: () => [...stalk(0.2), ...bloom(1, 0.2), ...stalk(0.13, 0.1, 0.05), ...bloom(0.72, 0.13, 0.1, 0.05), ...stalk(0.1, -0.07, 0.08), ...bloom(0.6, 0.1, -0.07, 0.08)],
  pebbles: () => [[0.055, 0, 0, 0.6], [0.036, 0.085, 0.03, 1.9], [0.027, 0.02, 0.085, 3.1]].map(([size, x, z, turn], i) => [new THREE.IcosahedronGeometry(size, 1), ['#ffffff', '#f3e2e6', '#fff6ee'][i], [x, size * 0.34, z], [0, turn, 0], [1.2, 0.62, 1], { isDyed: true }]),
  scrap: () => [
    [crumpled(0.075), '#fffdf6', [0, 0.062, 0]],
    [surface([[[0.1, 0.004, -0.02], [0.2, 0.004, 0.01]], [[0.09, 0.03, 0.06], [0.19, 0.012, 0.09]]]), DYE],
    [surface([[[-0.13, 0.004, 0.05], [-0.07, 0.004, 0.1]], [[-0.17, 0.024, 0.1], [-0.1, 0.012, 0.15]]]), '#fff3dc'],
  ],
  notions: () => [
    [rod(0.058, 0.02, 16), DYE, [0, 0.014, 0], [0.1, 0, 0.06]],
    [ring(0.053, 0.009, 4, 16), DYE, [0, 0.026, 0], [Math.PI / 2 + 0.1, 0.06, 0]],
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [rod(0.007, 0.004, 5), '#43204a', [x * 0.013, 0.0265 - z * 0.0014, z * 0.013]]),
    [cord([[0.1, 0.01, -0.04], [0.15, 0.012, 0.03], [0.11, 0.02, 0.08], [0.17, 0.03, 0.1], [0.2, 0.01, 0.04], [0.26, 0.01, 0.08]], 0.0065, { segments: 16, sides: 3 }), '#d5156c'],
    [rod(0.026, 0.014, 10), '#ffd07c', [-0.1, 0.01, 0.05]],
    [rod(0.01, 0.016, 6), '#8d5a3c', [-0.1, 0.0115, 0.05]],
  ],
  mushroom: () => [[0, 0, 1, 0], [0.085, 0.045, 0.62, 1.3], [-0.06, 0.07, 0.46, 2.6]].flatMap(([x, z, size, turn]) => [
    [rod(0.022 * size, 0.1 * size, 7, 0.016 * size), '#fff0e2', [x, 0.05 * size, z]],
    [lathe([[0.004, 0.084], [0.062, 0.082], [0.07, 0.098], [0.052, 0.132], [0.002, 0.15]].map(([a, b]) => [a * size, b * size]), 10), DYE, [x, 0, z], [0, turn, 0], 1, { glow: 0.7 }],
    ...[0.5, 2.6, 4.7].map((way) => [ball(0.01 * size, 5, 3), '#fff3ee', [x + Math.sin(way + turn) * 0.04 * size, 0.132 * size, z + Math.cos(way + turn) * 0.04 * size], [], 1, { glow: 1 }]),
  ]),
  reed: () => Array.from({ length: 5 }, (_, i) => {
    const turn = i * 1.9;
    const [x, z, high] = [Math.sin(turn) * 0.07, Math.cos(turn) * 0.05, 0.42 + ((i * 0.618) % 1) * 0.26];
    return [
      [rod(0.007, high, 4), '#7fb98a', [x, high / 2, z], [], 1, { sway: 2.2 }],
      ...(i % 2 ? [] : [[new THREE.CapsuleGeometry(0.02, 0.085, 2, 7), '#a8693f', [x, high - 0.02, z], [], 1, { sway: 2.2 }], [rod(0.003, 0.05, 4), '#e8b75d', [x, high + 0.06, z], [], 1, { sway: 2.2 }]]),
      [blade(turn + 0.7, { high: high * 0.72, wide: 0.014, lean: 0.12, from: [x, z] }), i % 2 ? '#9ccf9c' : '#7fb98a', [], [], 1, { sway: 2.2 }],
    ];
  }).flat(),
  lily: () => [
    [pad(0.13, 0.5), '#7cc79a', [0, 0, 0], [], 1, { sway: -1 }],
    [pad(0.085, 0.5), '#93d6a6', [0.17, 0, 0.07], [0, 2.1, 0], 1, { sway: -1 }],
    ...[[0.05, 0.02, 7], [0.032, 0.045, 5]].flatMap(([reach, y, many], row) => Array.from({ length: many }, (_, i) => {
      const turn = (i / many) * TAU + row * 0.4;
      return [ball(0.026, 6, 4), row ? '#fff6ee' : DYE, [-0.02 + Math.sin(turn) * reach, y, Math.cos(turn) * reach], [0.7 * Math.cos(turn), 0, -0.7 * Math.sin(turn)], [0.62, 1.1, 0.62], { sway: -1 }];
    })),
    [ball(0.016, 6, 4), '#ffd07c', [-0.02, 0.05, 0], [], 1, { sway: -1, glow: 0.4 }],
  ],
  crossing: () => [
    ...Array.from({ length: 13 }, (_, i) => [box(0.6, 0.026, 0.128), ['#e2b98a', '#d8ab79', '#e9c69b'][i % 3], [Math.sin(i * 2.3) * 0.012, 0.045 + Math.cos((i / 6 - 1) * 1.3) * 0.05, (i / 6 - 1) * 0.86], [(i / 6 - 1) * 0.09, 0, 0]]),
    ...[-1, 1].flatMap((side) => [
      ...[-1, 0, 1].flatMap((way) => {
        const [y, z] = [way ? 0.06 : 0.1, way * 0.78];
        return [
          [rod(0.032, 0.22, 10), DYE, [side * 0.29, y + 0.11, z]],
          ...[0.02, 0.2].map((up) => [rod(0.047, 0.026, 12), '#c98b4f', [side * 0.29, y + up, z]]),
          [ball(0.026, 8, 6), '#ffd07c', [side * 0.29, y + 0.235, z]],
        ];
      }),
      ...[-1, 1].map((way) => [cord([[side * 0.29, 0.2, way * 0.78], [side * 0.292, 0.15, way * 0.4], [side * 0.29, 0.24, 0]], 0.009, { segments: 10, sides: 4 }), '#fffaf5']),
    ]),
  ],
};

const HUES = {
  tuft: [['#8cc98a', '#a6d791', '#79bd8b'], ['#cfd58c', '#b7cf8d', '#dcd59a'], ['#8fd0c4'], ['#8d7be0', '#7fb6d9', '#a98af0']],
  flower: [['#ff7fae', '#ffffff', '#ffb84d', '#c79bff'], ['#ffd0a8', '#ff9d8a', '#ffffff'], ['#4d9fd8', '#ff7fae', '#ffb84d'], ['#ff9fd6', '#cfc2ff', '#ffe08a']],
  pebbles: [['#e9c9d3', '#d9c7dd', '#f3d9c8'], ['#ead2ab', '#dcc0b0', '#cfe0e0'], ['#cfd8e4', '#e6dccf'], ['#a695e0', '#c3b2ee', '#8f86cf']],
  scrap: [['#ffb0c8'], ['#a9dcea'], ['#ffd36b', '#8fdccb', '#ffb0c8', '#a9cbef'], ['#cfc2ff']],
  notions: [['#e8357f', '#4fb0a8', '#9b6fd0', '#ffb84d'], ['#4d9fd8', '#ff7d5c', '#6fc7b2'], ['#e8357f', '#4d9fd8', '#ffb84d', '#6fc7b2', '#9b6fd0'], ['#ff9f5c', '#ff7fa8', '#7fd6d0']],
  mushroom: [['#ff7fa8'], ['#ff9d6b'], ['#8fdccb'], ['#ff7fc4', '#8fb6ff', '#ffb35c', '#b48cff']],
  reed: [['#ffffff']],
  lily: [['#ff9cc0', '#ffb9a8'], ['#ffd0a8', '#ff9cc0'], ['#a9cbef', '#ff9cc0'], ['#e0b4ff', '#ffb0de']],
  crossing: [['#e8357f', '#4fb0a8'], ['#4d9fd8', '#ff7d5c'], ['#ffb84d', '#e8357f'], ['#9b6fd0', '#ff9f5c']],
};

export function createMeadow(plan, uniforms) {
  const root = new THREE.Group();
  const { material } = createWorldInk(uniforms, { isRooted: true });
  const kinds = {};
  plan.sprouts.forEach((own) => { (kinds[own.kind] ??= []).push(own); });
  const spot = new THREE.Object3D();
  const groups = Object.entries(kinds).map(([kind, list]) => {
    const mesh = createCrowd(dressed(PLANTS[kind]()), material, list.length);
    root.add(mesh);
    return {
      layers: [[mesh, 'tone']],
      list: list.map(({ x, z, zone, size, turn, tint }) => {
        const hues = HUES[kind][zone] ?? HUES[kind][0];
        spot.position.set(x, plan.landAt(x) + 0.002, z);
        spot.rotation.y = turn;
        spot.scale.setScalar(size);
        spot.updateMatrix();
        return { x, z, matrix: spot.matrix.clone(), tone: new THREE.Color(hues[Math.floor(tint * hues.length)]), slot: -1 };
      }),
    };
  });
  let last = null;

  return {
    root,
    move({ x, z, lifted, folk }) {
      root.visible = lifted < 0.85;
      uniforms.focus.value.set(x, z, REACH * (1 - lifted));
      uniforms.folk.value.forEach((own, i) => (folk[i] ? own.set(folk[i].x, folk[i].z, folk[i].isHigh ? 0 : 1) : own.set(0, 0, 0)));
      if (last && Math.hypot(last.x - x, last.z - z) < SLACK) return;
      last = { x, z };
      groups.forEach(({ list, layers }) => {
        list.forEach((own) => { own.isShown = Math.hypot(own.x - x, own.z - z) < REACH + SLACK; });
        gather(list, layers);
      });
    },
  };
}
