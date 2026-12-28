import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { ball, blade, box, lathe, ring, rod, surface, TAU } from './shapes.js';
import { dressed } from './world-things.js';

const CREAM = '#fff4ee';
const PINK = '#e8357f';
const PLUM = '#6f4aa0';
const GOLD = '#ffd07c';
const LIT = '#ffd98a';

const round = (many, reach, make) => Array.from({ length: many }, (_, i) => {
  const turn = (i / many) * TAU;
  return make(Math.sin(turn) * reach, Math.cos(turn) * reach, turn, i);
});
const garden = (many, reach) => [
  ...round(many, reach, (x, z, turn, i) => [ball(0.075 + (i % 3) * 0.02, 8, 6), i % 2 ? '#8cc48c' : '#a9d491', [x, 0.03, z], [0, turn, 0], [1.2, 0.8, 1]]),
  ...round(many * 2, reach + 0.03, (x, z, turn, i) => [ball(0.017, 5, 4), ['#ff7fae', '#ffd36b', '#ffffff'][i % 3], [x, 0.085 + (i % 2) * 0.02, z]]),
];
const pane = (wide, tall, place, turn = []) => [
  [box(wide + 0.03, tall + 0.03, 0.02), CREAM, place, turn], [box(wide, tall, 0.026), LIT, place, turn, 1, { glow: 1 }],
  [box(0.009, tall, 0.032), CREAM, place, turn], [box(wide, 0.009, 0.032), CREAM, place, turn],
];
const doorway = (wide, tall, z, color = PLUM) => [
  [box(wide + 0.05, tall + 0.02, 0.026), CREAM, [0, tall / 2, z]], [box(wide, tall, 0.034), color, [0, tall / 2, z]],
  [rod(wide / 2 + 0.025, 0.026, 18).rotateX(Math.PI / 2), CREAM, [0, tall, z]], [rod(wide / 2, 0.034, 18).rotateX(Math.PI / 2), color, [0, tall, z]],
  [ball(0.014, 6, 5), GOLD, [wide * 0.3, tall * 0.48, z + 0.022]],
  [box(wide + 0.12, 0.03, 0.12), '#f3b0c6', [0, 0.015, z + 0.06]], [box(wide + 0.02, 0.024, 0.07), '#ffd9e4', [0, 0.04, z + 0.045]],
];

function shine() {
  const shape = new THREE.BufferGeometry();
  const [place, tone, sides] = [[], [], 14];
  [-1, 1].forEach((way) => {
    for (let i = 0; i < sides; i += 1) {
      const [a, b] = [i, i + 1].map((k) => (k / sides) * TAU);
      const [near, far] = [[0.07, 0.1], [0.34, 1.9]].map(([wide, z]) => [a, b].map((turn) => [Math.cos(turn) * wide, Math.sin(turn) * wide, z * way]));
      place.push(...near[0], ...near[1], ...far[1], ...near[0], ...far[1], ...far[0]);
      [0.62, 0.62, 0, 0.62, 0, 0].forEach((clear) => tone.push(1, 0.9, 0.62, clear));
    }
  });
  shape.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4));
  return shape;
}

export const LANDMARKS = {
  wheel(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(dressed([
      ...[-1, 1].flatMap((side) => [
        ...[-1, 1].map((way) => [rod(0.036, 2.02), '#ffffff', [way * 0.42, 0.94, side * 0.2], [0, 0, way * 0.43]]),
        [box(1.14, 0.03, 0.026), PINK, [0, 0.62, side * 0.2]], [box(0.7, 0.026, 0.026), PINK, [0, 1.12, side * 0.2]],
        [ring(0.11, 0.02, 6, 22), GOLD, [0, 1.82, side * 0.24]], [rod(0.085, 0.03, 18).rotateX(Math.PI / 2), PINK, [0, 1.82, side * 0.24]],
        ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [rod(0.011, 0.012, 6).rotateX(Math.PI / 2), CREAM, [x * 0.024, 1.82 + y * 0.024, side * 0.262]]),
      ]),
      [rod(0.06, 0.5), PINK, [0, 1.82, 0], [Math.PI / 2, 0, 0]],
      [box(1.5, 0.07, 0.86), '#f7bccb', [0, 0.035, 0]], [box(1.4, 0.03, 0.76), '#ffd9e4', [0, 0.085, 0]],
      ...[-1, 1].flatMap((side) => Array.from({ length: 9 }, (_, i) => [ball(0.024, 7, 5), ['#fff0c4', '#ff9fc9'][i % 2], [(i / 4 - 1) * 0.68, 0.108, side * 0.4], [], 1, { glow: 1.5 }])),
      [box(0.24, 0.34, 0.2), '#9b6fd0', [0.62, 0.24, 0.56]], [box(0.16, 0.12, 0.01), LIT, [0.62, 0.3, 0.664], [], 1, { glow: 1 }],
      ...Array.from({ length: 5 }, (_, i) => [box(0.056, 0.02, 0.14), i % 2 ? CREAM : PINK, [0.62 + (i - 2) * 0.056, 0.42, 0.69], [0.4, 0, 0]]),
      ...garden(3, 0.05).map(([shape, color, [x, y, z], ...rest]) => [shape, color, [x * 5 - 0.6, y, z + 0.58], ...rest]),
    ]), ink));
    const wheel = new THREE.Mesh(dressed([
      ...[-0.11, 0.11].map((z) => [ring(1.18, 0.028, 6, 44), PINK, [0, 0, z]]),
      ...[-0.11, 0.11].map((z) => [ring(0.62, 0.016, 6, 30), '#ffffff', [0, 0, z]]),
      ...Array.from({ length: 10 }, (_, i) => [rod(0.013, 2.36, 5), i % 2 ? '#ffd9e9' : '#ffffff', [0, 0, i % 2 ? 0.11 : -0.11], [0, 0, (i / 10) * Math.PI]]),
      ...Array.from({ length: 20 }, (_, i) => [ball(0.026, 7, 5), ['#fff0c4', '#ff9fc9', '#bfe6ff'][i % 3], [Math.cos((i / 20) * TAU) * 1.18, Math.sin((i / 20) * TAU) * 1.18, 0.14], [], 1, { glow: 1.7 }]),
      ...Array.from({ length: 10 }, (_, i) => [rod(0.014, 0.24, 6).rotateX(Math.PI / 2), GOLD, [Math.cos((i / 10) * TAU) * 1.18, Math.sin((i / 10) * TAU) * 1.18, 0]]),
    ]), ink);
    wheel.position.y = 1.82;
    const cabins = Array.from({ length: 10 }, (_, i) => {
      const color = ['#ff9dba', '#8fdccb', '#ffd36b', '#a9cbef', '#c7b4ff'][i % 5];
      const mesh = new THREE.Mesh(dressed([
        [lathe([[0.02, -0.29], [0.11, -0.28], [0.135, -0.22], [0.13, -0.15]], 12), color], [ring(0.13, 0.012, 5, 16), CREAM, [0, -0.15, 0], [Math.PI / 2, 0, 0]],
        [rod(0.105, 0.012, 12), CREAM, [0, -0.2, 0]], ...round(4, 0.115, (x, z) => [rod(0.0065, 0.17, 4), CREAM, [x, -0.075, z]]),
        [rod(0.16, 0.075, 12, 0.014), color, [0, 0.03, 0]], [ball(0.018, 6, 5), GOLD, [0, 0.075, 0]],
      ]), ink);
      wheel.add(mesh);
      return [mesh, (i / 10) * TAU];
    });
    root.add(wheel);
    return { root, live(time) {
      wheel.rotation.z = time * 0.14;
      cabins.forEach(([mesh, turn], i) => {
        mesh.position.set(Math.cos(turn) * 1.18, Math.sin(turn) * 1.18, 0);
        mesh.rotation.z = -wheel.rotation.z + Math.sin(time * 1.4 + i * 1.7) * 0.07;
      });
    } };
  },
  mill(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(dressed([
      [rod(0.54, 0.12, 12, 0.5), '#f3b0c6', [0, 0.06, 0]],
      [rod(0.46, 1.42, 8, 0.3), CREAM, [0, 0.78, 0]],
      ...[0.36, 0.66, 0.96, 1.26].map((y) => [rod(0.468 - (y - 0.1) * 0.113, 0.014, 8, 0.466 - (y - 0.1) * 0.113), '#f3d3c4', [0, y, 0]]),
      [rod(0.52, 0.04, 16), '#c98b5f', [0, 0.72, 0]],
      ...round(14, 0.5, (x, z) => [rod(0.0085, 0.15, 5), CREAM, [x, 0.81, z]]), [ring(0.5, 0.012, 5, 30), CREAM, [0, 0.885, 0], [Math.PI / 2, 0, 0]],
      [rod(0.42, 0.46, 8, 0.02), PINK, [0, 1.71, 0]], ...[0.1, 0.24].map((up) => [rod(0.43 - up * 0.87, 0.016, 8, 0.425 - up * 0.87), '#ff7fae', [0, 1.49 + up, 0]]),
      [ball(0.05, 10, 8), GOLD, [0, 1.95, 0]],
      ...doorway(0.2, 0.28, 0.41),
      ...pane(0.13, 0.15, [0, 1.06, 0.362], [-0.11, 0, 0]), ...[-1, 1].flatMap((side) => pane(0.11, 0.14, [side * 0.37, 0.42, 0.235], [0, side * 0.98, 0])),
      [rod(0.035, 0.24), '#c98b3f', [0, 1.5, 0.42], [Math.PI / 2, 0, 0]],
      ...[[0.56, 0.34, 0.6], [0.7, 0.2, 0.1], [0.62, 0.12, 0.9]].flatMap(([x, z, turn], i) => [[ball(0.1, 10, 8), ['#f1dcc0', '#e8cda8', '#f6e6cf'][i], [x, 0.09, z], [0, turn, 0], [0.86, 1, 0.8]], [rod(0.03, 0.05, 8, 0.045), '#d5b58c', [x, 0.2, z]], [ring(0.034, 0.008, 4, 12), PINK, [x, 0.185, z], [Math.PI / 2, 0, 0]]]),
      ...round(5, 0.6, (x, z, turn) => [blade(turn, { high: 0.24, wide: 0.02, lean: 0.08, from: [x, z] }), '#a9d491', [], [], 1, { sway: 2 }]),
    ]), ink));
    const sails = new THREE.Mesh(dressed([
      ...Array.from({ length: 4 }, (_, i) => {
        const turn = (i / 4) * TAU;
        const at = (along, aside, up = 0) => [Math.cos(turn) * along - Math.sin(turn) * aside, Math.sin(turn) * along + Math.cos(turn) * aside, up];
        return [
          [box(1.02, 0.034, 0.03), '#c98b3f', at(0.51, 0), [0, 0, turn]], [box(0.72, 0.21, 0.012), i % 2 ? '#ffd9e9' : '#ffeec9', at(0.62, 0.115), [0, 0, turn]],
          ...[0.3, 0.46, 0.62, 0.78, 0.94].map((along) => [box(0.014, 0.22, 0.02), '#c98b3f', at(along, 0.115), [0, 0, turn]]), [box(0.72, 0.014, 0.02), '#c98b3f', at(0.62, 0.216), [0, 0, turn]],
        ];
      }).flat(),
      [rod(0.075, 0.05, 18).rotateX(Math.PI / 2), GOLD, [0, 0, 0.02]], [ring(0.07, 0.014, 5, 18), '#e8b75d', [0, 0, 0.044]],
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [rod(0.01, 0.01, 6).rotateX(Math.PI / 2), '#8d5a3c', [x * 0.02, y * 0.02, 0.046]]),
    ]), ink);
    sails.position.set(0, 1.5, 0.55);
    root.add(sails);
    return { root, live(time) { sails.rotation.z = -time * 0.42 - Math.sin(time * 0.6) * 0.16; } };
  },
  lighthouse(ink) {
    const root = new THREE.Group();
    const steps = 6;
    const wide = (i) => 0.4 - i * 0.028;
    root.add(new THREE.Mesh(dressed([
      ...round(9, 0.5, (x, z, turn, i) => [new THREE.IcosahedronGeometry(0.13 + (i % 3) * 0.035, 1), ['#cdbbc9', '#e0cfd6', '#bfb0c6'][i % 3], [x, 0.03, z], [turn, turn, 0], [1.2, 0.8, 1]]),
      ...Array.from({ length: steps }, (_, i) => [rod(wide(i), 0.3, 20, wide(i + 1)), i % 2 ? '#ffffff' : PINK, [0, 0.15 + i * 0.3, 0]]),
      ...Array.from({ length: steps - 1 }, (_, i) => [ring(wide(i + 1) + 0.002, 0.009, 4, 28), CREAM, [0, 0.3 + i * 0.3, 0], [Math.PI / 2, 0, 0]]),
      [rod(0.38, 0.05, 20), '#6b3a63', [0, 1.83, 0]], ...round(12, 0.355, (x, z) => [rod(0.008, 0.13, 5), CREAM, [x, 1.915, z]]), [ring(0.355, 0.0105, 5, 28), CREAM, [0, 1.98, 0], [Math.PI / 2, 0, 0]],
      [rod(0.17, 0.3, 12), '#ffe6a3', [0, 2.0, 0], [], 1, { glow: 1.6 }], ...round(6, 0.176, (x, z) => [rod(0.0105, 0.3, 5), '#6b3a63', [x, 2.0, z]]),
      [rod(0.27, 0.2, 14, 0.03), PINK, [0, 2.25, 0]], [ring(0.265, 0.014, 5, 22), CREAM, [0, 2.155, 0], [Math.PI / 2, 0, 0]], [ball(0.045, 9, 7), '#f7c35a', [0, 2.37, 0]], [rod(0.007, 0.16, 4), PLUM, [0, 2.46, 0]],
      ...doorway(0.17, 0.24, 0.39), ...pane(0.1, 0.13, [0, 0.76, 0.336], [-0.09, 0, 0]), ...pane(0.09, 0.11, [0, 1.36, 0.28], [-0.09, 0, 0]),
      [ring(0.075, 0.026, 7, 20), '#ff7d5c', [0.3, 0.42, 0.24], [0, 0.9, 0]], ...[0.4, 1.97, 3.54, 5.1].map((turn) => [box(0.026, 0.06, 0.058), CREAM, [0.3 + Math.cos(turn) * 0.075 * Math.cos(0.9), 0.42 + Math.sin(turn) * 0.075, 0.24 - Math.cos(turn) * 0.075 * Math.sin(0.9)], [0, 0.9, turn + Math.PI / 2]]),
    ]), ink));
    const beam = new THREE.Mesh(shine(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0.5, fog: false }));
    beam.position.y = 2.0;
    beam.scale.y = 0.62;
    beam.renderOrder = 5;
    root.add(beam);
    return { root, live(time) { beam.rotation.y = time * 0.7; } };
  },
  balloon(ink) {
    const root = new THREE.Group();
    const float = new THREE.Group();
    const skin = Array.from({ length: 13 }, (_, i) => {
      const turn = -Math.PI / 2 + 0.42 + ((Math.PI - 0.42) * i) / 12;
      return [Math.max(0.001, Math.cos(turn) * 0.72), Math.sin(turn) * 0.72];
    });
    float.add(new THREE.Mesh(dressed([
      ...Array.from({ length: 12 }, (_, i) => [lathe(skin, 3, (i / 12) * TAU, TAU / 12), i % 2 ? '#fff3ee' : [PINK, '#f7a24f', '#9b6fd0'][Math.floor(i / 2) % 3]]),
      ...Array.from({ length: 14 }, (_, i) => [ball(0.05, 8, 6), i % 2 ? GOLD : '#ffffff', [Math.sin((i / 14) * TAU) * 0.72, 0.02 - Math.abs(Math.sin((i / 14) * TAU * 3.5)) * 0.05, Math.cos((i / 14) * TAU) * 0.72], [], [1, 1, 1]]),
      [rod(0.2, 0.16, 12, 0.3), '#c4306c', [0, -0.71, 0]], [ring(0.3, 0.014, 5, 22), GOLD, [0, -0.63, 0], [Math.PI / 2, 0, 0]],
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [rod(0.008, 0.36, 4), '#8d5a4a', [x * 0.13, -0.95, z * 0.13]])),
      [lathe([[0.02, -1.3], [0.14, -1.29], [0.18, -1.2], [0.185, -1.09]], 14), '#c98b4f'], ...[-1.24, -1.17].map((y) => [ring(0.17, 0.011, 5, 18), '#a86c38', [0, y, 0], [Math.PI / 2, 0, 0]]), [ring(0.185, 0.018, 6, 20), '#a86c38', [0, -1.09, 0], [Math.PI / 2, 0, 0]],
      ...round(4, 0.2, (x, z, turn, i) => [ball(0.045, 8, 6), ['#f1dcc0', '#ff9dba'][i % 2], [x, -1.2, z], [], [0.8, 1.2, 0.8]]),
      ...round(6, 0.186, (x, z, turn, i) => [surface([[[x * 0.9 - z * 0.24, -1.09, z * 0.9 + x * 0.24], [x * 0.9 + z * 0.24, -1.09, z * 0.9 - x * 0.24]], [[x * 1.04, -1.16, z * 1.04], [x * 1.04, -1.16, z * 1.04]]]), ['#8fdccb', '#ffd36b'][i % 2]]),
      [lathe([[0.004, -0.86], [0.035, -0.83], [0.025, -0.78], [0.001, -0.7]], 8), '#ffb35c', [], [], 1, { glow: 1.8 }],
      [cord([[0.18, -1.2, 0.06], [0.3, -1.6, 0.1], [0.24, -2, 0.02], [0.32, -2.3, 0.08]], 0.008, { segments: 16, sides: 4 }), CREAM],
    ]), ink));
    root.add(float);
    return { root, live(time) {
      float.position.y = 2.5 + Math.sin(time * 0.7) * 0.09;
      float.rotation.set(Math.cos(time * 0.43) * 0.02, time * 0.05, Math.sin(time * 0.5) * 0.03);
    } };
  },
  clock(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(dressed([
      [box(0.84, 0.07, 0.84), '#f7bccb', [0, 0.035, 0]], [box(0.68, 0.1, 0.68), '#f3b0c6', [0, 0.12, 0]],
      [box(0.5, 1.46, 0.5), CREAM, [0, 0.88, 0]], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [box(0.06, 1.46, 0.06), '#ffd9e4', [x * 0.245, 0.88, z * 0.245]])),
      [box(0.6, 0.06, 0.6), '#f7a24f', [0, 1.62, 0]], [box(0.5, 0.42, 0.5), '#ffe7ef', [0, 1.85, 0]], [box(0.6, 0.05, 0.6), '#f7a24f', [0, 2.08, 0]],
      [rod(0.42, 0.44, 4, 0.01).rotateY(Math.PI / 4), '#9b6fd0', [0, 2.32, 0]], ...[0.1, 0.2].map((up) => [rod(0.425 - up * 0.93, 0.014, 4, 0.42 - up * 0.93).rotateY(Math.PI / 4), '#c7b4ff', [0, 2.1 + up, 0]]),
      [ball(0.045, 10, 8), GOLD, [0, 2.56, 0]], ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [ball(0.034, 8, 6), GOLD, [x * 0.27, 2.13, z * 0.27]])),
      ...[0, 1, 2, 3].flatMap((i) => {
        const turn = (i * Math.PI) / 2;
        const at = (x, y, z) => [Math.cos(turn) * x + Math.sin(turn) * z, y, -Math.sin(turn) * x + Math.cos(turn) * z];
        return [
          [rod(0.17, 0.02, 26).rotateX(Math.PI / 2), '#fffdf5', at(0, 1.85, 0.255), [0, turn, 0], 1, { glow: 0.6 }], [ring(0.17, 0.018, 6, 28), '#c4306c', at(0, 1.85, 0.262), [0, turn, 0]],
          ...Array.from({ length: 12 }, (_, k) => [box(k % 3 ? 0.007 : 0.012, k % 3 ? 0.018 : 0.03, 0.008), '#431a3d', at(Math.sin((k / 12) * TAU) * 0.135, 1.85 + Math.cos((k / 12) * TAU) * 0.135, 0.267), [0, turn, 0], 1]),
        ];
      }),
      ...doorway(0.16, 0.3, 0.255).map(([shape, color, [x, y, z], ...rest]) => [shape, color, [x, y + 0.16, z], ...rest]), ...pane(0.13, 0.2, [0, 0.86, 0.252]), ...pane(0.13, 0.2, [0, 1.26, 0.252]),
      ...garden(8, 0.5),
    ]), ink));
    const hands = [[0.085, 0.018, 0.274], [0.125, 0.012, 0.28]].map(([long, wide, z]) => {
      const mesh = new THREE.Mesh(dressed([[box(wide, long, 0.008).translate(0, long / 2 - 0.012, 0), '#431a3d'], [rod(0.016, 0.01, 10).rotateX(Math.PI / 2), '#c4306c']]), ink);
      mesh.position.set(0, 1.85, z);
      root.add(mesh);
      return mesh;
    });
    return { root, live() {
      const now = new Date();
      const minutes = now.getMinutes() + now.getSeconds() / 60;
      hands[0].rotation.z = -(((now.getHours() % 12) + minutes / 60) / 12) * TAU;
      hands[1].rotation.z = -(minutes / 60) * TAU;
    } };
  },
};
