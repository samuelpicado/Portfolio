import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { board } from '../../lobby/lobby-paint.js';
import { SCHOOL } from './pair-stages.js';
import { ball, box, lathe, ring, rod, surface, TAU } from './shapes.js';
import { dressed } from './world-things.js';

const STEEL = '#2f7ccb';
const NAVY = '#1f62ad';
const SKY = '#6fb2ea';
const WALL = '#fbfcff';
const ZINC = '#e6ecf2';
const RIB = '#c9d4df';
const CLEAR = '#fff4cf';
const FLOOR = '#f0dcbf';
const CURB = '#dcc4a4';
const GRASS = '#a4d38f';
const LEAF = '#6fb57c';
const BLOOM = '#e8433f';
const STONE = '#b9a99c';
const WOOD = '#a06a55';
const GOLD = '#ffd07c';
const CREAM = '#fffaf5';

const FRONT = { left: -2.32, right: 0.34, back: -0.34, face: 0.26, high: 0.68 };
const REAR = { left: -2.2, right: 2.2, back: -1.02, face: -0.66, foot: 0.28 };
const GATE = { middle: 1.41, half: 0.89, front: 1.14, back: -0.34, eave: 1.14, ridge: 1.5 };
const ROOMS = [-1.86, -0.99, -0.12];
const DOOR = { wide: 0.19, high: 0.48, aside: -0.355, foot: 0.044 };
const SHEETS = 24;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i)).flat();
const between = (from, to, step) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + ((i + 0.5) / Math.round((to - from) / step)) * (to - from));

function slope([left, right], [z, y], [far, top], thick, color, lift = 0, more) {
  const lean = -Math.atan2(top - y, far - z);
  const long = Math.hypot(top - y, far - z);
  return [box(right - left, thick, long), color, [(left + right) / 2, (y + top) / 2 + Math.cos(lean) * lift, (z + far) / 2 + Math.sin(lean) * lift], [lean, 0, 0], 1, more];
}
function wing([front, back], [x, y], [far, top], thick, color, lift = 0, more) {
  const lean = Math.atan2(top - y, far - x);
  const long = Math.hypot(top - y, far - x);
  return [box(long, thick, front - back), color, [(x + far) / 2 - Math.sin(lean) * lift, (y + top) / 2 + Math.cos(lean) * lift, (front + back) / 2], [0, 0, lean], 1, more];
}
const along = (from, to, radius, color) => {
  const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return [rod(radius, way.length(), 7), color, from.map((value, i) => (value + to[i]) / 2), [turn.x, turn.y, turn.z]];
};
const post = (x, z, foot, top, wide = 0.05) => [
  [box(wide, top - foot, wide), STEEL, [x, (foot + top) / 2, z]], [box(wide * 1.8, 0.16, wide * 1.8), NAVY, [x, foot + 0.08, z]], [box(wide * 2, 0.018, wide * 2), SKY, [x, foot + 0.165, z]],
];

function longRoof([left, right], eave, ridge, back, clears) {
  const sides = [left, right];
  return [
    slope(sides, ridge, eave, 0.024, ZINC), slope(sides, back, ridge, 0.024, ZINC),
    ...between(left, right, 0.11).flatMap((x) => [slope([x - 0.011, x + 0.011], ridge, eave, 0.02, RIB, 0.018), slope([x - 0.011, x + 0.011], back, ridge, 0.02, RIB, 0.018)]),
    ...clears.map((x) => slope([x - 0.1, x + 0.1], ridge, eave, 0.03, CLEAR, 0.004, { glow: 0.5 })),
    [box(right - left + 0.02, 0.03, 0.09), ZINC, [(left + right) / 2, ridge[1] + 0.026, ridge[0]]],
    [box(right - left, 0.06, 0.024), STEEL, [(left + right) / 2, eave[1] - 0.034, eave[0] - 0.004]],
    [rod(0.024, right - left + 0.02, 8).rotateZ(Math.PI / 2), WALL, [(left + right) / 2, eave[1] - 0.004, eave[0] + 0.022]],
  ];
}

function wallOf({ left, right, back, face, foot = 0 }, peak, eaves) {
  const [middle, deep] = [(back + face) / 2, face - back];
  const ends = [left, right].map((x) => surface([[[x, foot + 0.6, back], [x, foot + 0.6, face]], [[x, eaves[0], back], [x, eaves[1], face]], [[x, peak[1], peak[0]], [x, peak[1], peak[0]]]]));
  return [
    [box(right - left, 0.68, deep), WALL, [(left + right) / 2, foot + 0.34, middle]],
    [box(right - left + 0.014, 0.2, deep + 0.014), NAVY, [(left + right) / 2, foot + 0.1, middle]], [box(right - left + 0.02, 0.012, deep + 0.02), SKY, [(left + right) / 2, foot + 0.204, middle]],
    [box(right - left, eaves[1] - foot - 0.67, 0.02), WALL, [(left + right) / 2, (eaves[1] + foot + 0.67) / 2 - 0.004, face - 0.01]],
    ...ends.map((shape) => [shape, WALL]),
  ];
}

const windowAt = (x, z) => [
  [box(0.49, 0.33, 0.02), STEEL, [x, 0.385, z + 0.004]],
  ...many(8, (i) => [[box(0.008, 0.3, 0.008), STEEL, [x + (i / 7 - 0.5) * 0.42, 0.385, z + 0.03]]]), ...[-0.075, 0.075].map((up) => [box(0.45, 0.009, 0.01), STEEL, [x, 0.385 + up, z + 0.03]]),
  [box(0.52, 0.018, 0.05), WALL, [x, 0.214, z + 0.02]],
];
const seatsAt = (x, z) => [
  ...[-0.12, 0, 0.12].flatMap((aside) => [[box(0.1, 0.016, 0.085), SKY, [x + aside, 0.13, z]], [box(0.1, 0.075, 0.012), SKY, [x + aside, 0.18, z - 0.042], [-0.14, 0, 0]]]),
  [box(0.36, 0.012, 0.016), STONE, [x, 0.115, z]], ...[-0.15, 0.15].map((aside) => [box(0.012, 0.09, 0.07), STONE, [x + aside, 0.072, z]]),
];
const potAt = (x, y, z) => [
  [rod(0.0035, 0.13, 4), STONE, [x, y + 0.1, z]], [lathe([[0.005, -0.045], [0.034, -0.04], [0.05, 0.02], [0.044, 0.024]], 12), '#4f9a6b', [x, y, z]],
  ...many(6, (i) => [[ball(0.03, 7, 5), i % 2 ? LEAF : '#8cc98a', [x + Math.sin(i * 1.05) * 0.042, y + 0.026 - (i % 3) * 0.02, z + Math.cos(i * 1.05) * 0.042]]]), ...[0, 2.2, 4.2].map((turn) => [ball(0.011, 5, 4), BLOOM, [x + Math.sin(turn) * 0.055, y + 0.05, z + Math.cos(turn) * 0.055]]),
];
const shrubAt = (x, z, size, seed) => [
  [ball(size, 9, 6), seed % 2 ? LEAF : '#86c487', [x, size * 0.55, z], [0, seed, 0], [1.25, 0.95, 0.95]],
  ...many(5, (i) => [[ball(size * 0.17, 5, 4), BLOOM, [x + Math.sin(i * 1.3 + seed) * size * 0.85, size * (1.02 + (i % 2) * 0.24), z + Math.cos(i * 1.9 + seed) * size * 0.55]]]),
];

function tableAt(x, z) {
  return [
    [rod(0.05, 0.16, 10, 0.035), STONE, [x, 0.1, z]], [rod(0.15, 0.022, 20), '#8d6a58', [x, 0.185, z]], [ring(0.148, 0.01, 5, 24), '#a8836f', [x, 0.19, z], [Math.PI / 2, 0, 0]],
    ...[0.5, 2.6, 4.7].flatMap((turn) => [[rod(0.05, 0.02, 12), '#8d6a58', [x + Math.sin(turn) * 0.25, 0.115, z + Math.cos(turn) * 0.14]], [rod(0.024, 0.09, 8), STONE, [x + Math.sin(turn) * 0.25, 0.06, z + Math.cos(turn) * 0.14]]]),
  ];
}

function palmAt(x, z, tall, seed) {
  const sway = { sway: 0.22 };
  const bend = (t) => x + Math.sin(seed) * 0.12 * t * t;
  const crown = [bend(1), tall, z];
  const frond = (turn, reach, drop) => {
    const rows = [0, 0.2, 0.42, 0.66, 0.86, 1].map((t) => {
      const [far, up, half] = [0.03 + reach * t, 0.19 * Math.sin(t * 2.2) - drop * t * t, 0.085 * Math.sin((0.1 + t * 0.87) * Math.PI)];
      return [-1, 0, 1].map((side) => [crown[0] + Math.sin(turn) * far + Math.cos(turn) * half * side, crown[1] + up - Math.abs(side) * half * 0.55, crown[2] + Math.cos(turn) * far - Math.sin(turn) * half * side]);
    });
    return surface(rows);
  };
  return [
    ...many(9, (i) => [[rod(0.045 - i * 0.0021, tall / 9 + 0.012, 9, 0.037 - i * 0.0021), i % 2 ? '#b98a6b' : '#c79a79', [bend((i + 0.5) / 9), ((i + 0.5) / 9) * tall, z], [], 1, sway]]),
    ...many(9, (i) => [[frond((i / 9) * TAU + seed, 0.44 + (i % 3) * 0.05, 0.3 + (i % 2) * 0.13), ['#5fb07a', '#7cc487', '#4f9f70'][i % 3], [], [], 1, sway]]),
    ...[0, 2.1, 4.2].map((turn) => [ball(0.036, 8, 6), '#e6a94f', [crown[0] + Math.sin(turn) * 0.05, tall - 0.035, z + Math.cos(turn) * 0.05], [], 1, sway]),
  ];
}

function grounds() {
  const { half, front, rear } = SCHOOL;
  const { middle } = GATE;
  return [
    [box(half * 2, 0.4, front + rear), CURB, [0, -0.2, (front - rear) / 2]], [box(half * 2 - 0.06, 0.02, front + rear - 0.06), GRASS, [0, 0.004, (front - rear) / 2]],
    [box(half * 2 - 0.1, REAR.foot, 0.84), CURB, [0, REAR.foot / 2, -0.82]], [box(half * 2 - 0.14, 0.016, 0.8), FLOOR, [0, REAR.foot + 0.004, -0.82]],
    [box(FRONT.right - FRONT.left + 0.16, 0.05, 0.56), FLOOR, [(FRONT.left + FRONT.right) / 2, 0.014, 0.52]], [box(FRONT.right - FRONT.left + 0.18, 0.02, 0.05), STONE, [(FRONT.left + FRONT.right) / 2, 0.026, 0.82]],
    [box(GATE.half * 2 + 0.12, 0.05, 1.5), FLOOR, [middle, 0.012, 0.4]], ...[0.7, 0.32].map((z) => [box(GATE.half * 2 + 0.1, 0.004, 0.012), CURB, [middle, 0.038, z]]),
    slope([middle - 0.46, middle + 0.46], [0.12, 0.02], [-0.46, REAR.foot], 0.04, FLOOR),
    ...[0, 1, 2].map((i) => [box(1.5 + i * 0.1, 0.3, 0.1), i % 2 ? FLOOR : CURB, [middle, -0.226 - i * 0.075, front + 0.045 + i * 0.085]]),
    ...[-1, 1].flatMap((side) => {
      const x = middle + side * 0.49;
      const ridge = (z) => (z > 0.12 ? 0.04 : 0.04 + ((0.12 - z) / 0.58) * (REAR.foot - 0.02));
      return [
        ...[0.25, 0.15].flatMap((up) => [along([x, 0.04 + up, 0.6], [x, 0.04 + up, 0.12], 0.012, STEEL), along([x, 0.04 + up, 0.12], [x, ridge(-0.46) + up, -0.46], 0.012, STEEL)]),
        ...[0.6, 0.36, 0.12, -0.17, -0.46].map((z) => [box(0.022, 0.26, 0.022), STEEL, [x, ridge(z) + 0.125, z]]), [ball(0.018, 7, 5), SKY, [x, 0.3, 0.6]],
        ...many(3, (i) => shrubAt(middle + side * 0.68, 0.72 - i * 0.3, 0.06, i + side)),
      ];
    }),
    ...many(10, (i) => shrubAt(-2.32 + i * 0.27, 1.05, 0.062 + (i % 3) * 0.008, i)),
    ...tableAt(-1.02, 0.95 - 0.06), ...tableAt(-0.12, 0.9),
  ];
}

function buildings() {
  const { left, right, face } = FRONT;
  const { middle, half, front, back, eave, ridge } = GATE;
  const [leftEave, rightEave] = [middle - 1.0, middle + 1.0];
  return [
    ...wallOf(FRONT, [-0.06, 1.05], [0.87, 0.93]), ...longRoof([left - 0.1, right + 0.04], [0.8, 0.74], [-0.06, 1.06], [-0.42, 0.86], [-1.86, -0.55]),
    ...ROOMS.flatMap((x) => [
      ...windowAt(x + 0.13, face), [box(DOOR.wide + 0.05, DOOR.high + 0.03, 0.02), STEEL, [x + DOOR.aside + DOOR.wide / 2, DOOR.high / 2 + DOOR.foot, face + 0.002]],
    ]),
    ...[ROOMS[0], ROOMS[1]].flatMap((x) => [...seatsAt(x + 0.13, face + 0.12), ...potAt(x, 0.58, 0.72)]),
    [box(0.055, 0.1, 0.03), BLOOM, [-1.43, 0.36, face + 0.02]], [box(0.035, 0.05, 0.034), CREAM, [-1.43, 0.365, face + 0.02]],
    [lathe([[0.005, 0.04], [0.05, 0.042], [0.058, 0.17], [0.05, 0.178]], 14), BLOOM, [-1.46, 0.036, 0.4]], [ball(0.054, 12, 6), '#c93531', [-1.46, 0.211, 0.4], [], [1, 0.62, 1]],
    ...[-2.3, -1.43, -0.55, 0.32].flatMap((x) => [...post(x, 0.7, 0.03, 0.75), slope([x - 0.015, x + 0.015], [face, 0.9], [0.76, 0.722], 0.035, STEEL)]),
    ...[-2.36, 0.375].map((x) => [rod(0.013, 0.7, 7), WALL, [x, 0.38, 0.79]]),

    ...wallOf(REAR, [-0.84, 1.41], [1.27, 1.29]), ...longRoof([REAR.left - 0.08, REAR.right + 0.08], [-0.4, 1.17], [-0.84, 1.42], [-1.2, 1.21], [-1.5, -0.3]),
    ...[-2.12, -1.4, -0.68, 0.04].flatMap((x) => post(x, -0.47, REAR.foot, 1.16, 0.042)),
    ...[0.86, 1.96].map((x) => [box(0.4, 0.26, 0.02), SKY, [x, REAR.foot + 0.4, REAR.face + 0.004]]), [box(0.24, 0.52, 0.024), STEEL, [middle, REAR.foot + 0.26, REAR.face + 0.004]],

    ...[-1, 1].flatMap((side) => [1.06, 0.38, -0.27].flatMap((z) => post(middle + side * half, z, 0.03, eave + 0.02, 0.058))),
    ...[[leftEave, 1], [rightEave, -1]].flatMap(([x]) => [
      wing([front, back], [x, eave], [middle, ridge], 0.024, ZINC), wing([0.62, 0.42], [x, eave], [middle, ridge], 0.03, CLEAR, x < middle ? 0.004 : -0.004, { glow: 0.5 }),
      ...between(back, front, 0.11).map((z) => wing([z + 0.011, z - 0.011], [x, eave], [middle, ridge], 0.02, RIB, x < middle ? 0.018 : -0.018)),
      wing([front + 0.018, front - 0.014], [x, eave - 0.03], [middle, ridge - 0.03], 0.055, STEEL),
      [rod(0.02, front - back, 8).rotateX(Math.PI / 2), WALL, [x, eave - 0.006, (front + back) / 2]],
      ...[0.38, -0.27].map((z) => wing([z + 0.014, z - 0.014], [x, eave - 0.04], [middle, ridge - 0.04], 0.035, STEEL)),
    ]),
    [box(0.1, 0.03, front - back + 0.02), ZINC, [middle, ridge + 0.02, (front + back) / 2]], [box(1.92, 0.045, 0.034), STEEL, [middle, eave, front]],
    ...[-1, 1].flatMap((side) => [[box(0.026, 0.2, 0.026), STEEL, [middle + side * 0.34, eave + 0.11, front]], [box(0.024, 0.32, 0.024), STEEL, [middle + side * 0.52, eave + 0.06, front - 0.002], [0, 0, side * 1.1]]]),
    [box(2.02, 0.47, 0.03), STONE, [middle, 0.89, front + 0.034]], [box(1.98, 0.43, 0.034), WALL, [middle, 0.89, front + 0.036]], ...[-0.8, 0.8].map((x) => [box(0.02, 0.05, 0.02), STONE, [middle + x, 1.122, front + 0.034]]),

    ...palmAt(-2.36, -0.86, 1.74, 0.6), ...palmAt(2.38, -0.9, 1.98, 2.5),
    ...[-2.14, -1.6].flatMap((x) => [[rod(0.035, 0.05, 12, 0.03), STONE, [x, 0.03, 0.96]], [rod(0.0125, 1.72, 8, 0.009), '#d3dae2', [x, 0.88, 0.96]], [ball(0.02, 9, 7), GOLD, [x, 1.755, 0.96]]]),
  ];
}

const ENSIGNS = [
  [[SKY, 0, 0.5], [WALL, 0.5, 0.62], [NAVY, 0.62, 1]],
  [[NAVY, 0, 1 / 6], [WALL, 1 / 6, 1 / 3], ['#d83440', 1 / 3, 2 / 3], [WALL, 2 / 3, 5 / 6], [NAVY, 5 / 6, 1]],
];
function createEnsign(stripes, ink) {
  const [wide, tall, parts] = [0.43, 0.27, 9];
  const mesh = new THREE.Mesh(dressed(stripes.map(([color, from, to]) => [surface([from, to].map((part) => Array.from({ length: parts + 1 }, (_, i) => [(i / parts) * wide, -part * tall, 0]))), color])), ink);
  const { position, normal } = mesh.geometry.attributes;
  const [rest, sides] = [position.array.slice(), normal.array.slice()];
  mesh.frustumCulled = false;
  return { mesh, wave(time, wind) {
    for (let i = 0; i < position.count; i += 1) {
      const x = rest[i * 3];
      const [part, beat] = [x / wide, x * 17 - time * 5.4];
      const steep = (Math.cos(beat) * 17 * 0.034 * part + Math.sin(beat) * (0.034 / wide)) * wind;
      const long = Math.hypot(1, steep);
      position.setXYZ(i, x * (1 - 0.05 * wind), rest[i * 3 + 1] - part * part * (0.075 - 0.035 * wind) + Math.sin(beat * 0.7) * 0.006 * part, Math.sin(beat) * 0.034 * part * wind);
      const way = Math.sign(sides[i * 3 + 2]) || 1;
      normal.setXYZ(i, (-steep / long) * way, 0, way / long);
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  } };
}

function paintSign(name) {
  const [wide, tall] = [1600, 340];
  const [canvas, context] = board(wide, tall, '#fdfdfb');
  const write = (text, size, middle, room) => {
    context.font = `400 ${size}px "Instrument Serif", Georgia, serif`;
    const tight = Math.min(1, room / context.measureText(text).width);
    context.save();
    context.translate(wide / 2, middle);
    context.scale(tight, 1);
    context.lineWidth = size * 0.035;
    context.lineJoin = 'round';
    context.strokeText(text, 0, 0);
    context.fillText(text, 0, 0);
    context.restore();
  };
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#1d2b45';
  context.strokeStyle = '#1d2b45';
  if (name) {
    write('Bienvenidos', 118, 82, 800);
    write(name, 198, 222, 1500);
  } else write('Bienvenidos', 236, 176, 1010);
  context.fillStyle = '#e8357f';
  [-1, 1].forEach((side) => {
    const [x, y, size] = [wide / 2 + side * (name ? 420 : 636), name ? 80 : 168, name ? 2.5 : 3.4];
    context.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const turn = (i / 40) * TAU;
      context.lineTo(x + 16 * Math.sin(turn) ** 3 * size, y - (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * size);
    }
    context.fill();
  });
  return canvas;
}

export function createSchool(kit, ink, crowded, name) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(dressed([...grounds(), ...buildings()]), ink));

  const words = kit.toTexture(paintSign(name));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.412), new THREE.MeshLambertMaterial({ map: words, emissive: '#ffffff', emissiveMap: words, emissiveIntensity: 0.34 }));
  sign.position.set(GATE.middle, 0.89, GATE.front + 0.0545);
  root.add(sign);

  const light = new THREE.MeshLambertMaterial({ color: '#d5e8f8', emissive: '#ffd27a', emissiveIntensity: 0 });
  const [day, warm] = ['#d5e8f8', '#ffe9b8'].map((color) => new THREE.Color(color));
  const { face } = FRONT;
  root.add(new THREE.Mesh(dressed(ROOMS.flatMap((x) => [
    [box(0.45, 0.29, 0.02), CREAM, [x + 0.13, 0.385, face + 0.01]], [box(DOOR.wide, DOOR.high, 0.02), CREAM, [x + DOOR.aside + DOOR.wide / 2, DOOR.high / 2 + DOOR.foot, face + 0.008]],
  ])), light));

  const doors = new THREE.InstancedMesh(dressed([
    [box(DOOR.wide, DOOR.high, 0.014), STEEL, [DOOR.wide / 2, DOOR.high / 2, 0]],
    ...many(9, (i) => [[box(DOOR.wide - 0.03, 0.022, 0.012), SKY, [DOOR.wide / 2, 0.044 + i * 0.049, 0.006], [0.5, 0, 0]]]), [ball(0.011, 7, 5), GOLD, [DOOR.wide - 0.018, 0.24, 0.018]],
  ]), crowded, ROOMS.length);
  doors.frustumCulled = false;
  root.add(doors);

  const bell = new THREE.Group();
  const clapper = new THREE.Mesh(dressed([[rod(0.006, 0.09, 6), WOOD, [0, -0.09, 0]], [ball(0.017, 8, 6), WOOD, [0, -0.138, 0]]]), ink);
  bell.add(new THREE.Mesh(dressed([
    [lathe([[0.004, -0.012], [0.03, -0.018], [0.044, -0.05], [0.052, -0.095], [0.072, -0.128], [0.066, -0.13], [0.046, -0.096], [0.036, -0.05], [0.002, -0.03]], 20), GOLD],
    [ring(0.0655, 0.0055, 5, 22), '#e8b75d', [0, -0.126, 0], [Math.PI / 2, 0, 0]], [ring(0.016, 0.005, 5, 12), '#e8b75d', [0, 0.004, 0]],
  ]), ink), clapper);
  bell.position.set(GATE.middle, GATE.ridge - 0.085, GATE.front);
  root.add(bell);

  const ensigns = ENSIGNS.map((stripes, i) => {
    const ensign = createEnsign(stripes, ink);
    ensign.mesh.position.set([-2.14, -1.6][i] + 0.012, 1.71, 0.96);
    root.add(ensign.mesh);
    return ensign;
  });

  const sheets = new THREE.InstancedMesh(dressed([
    [box(0.1, 0.13, 0.004), CREAM], ...[-0.034, -0.012, 0.01, 0.032].map((y) => [box(0.076, 0.004, 0.006), SKY, [0.004, y, 0]]), [box(0.003, 0.124, 0.006), BLOOM, [-0.036, 0, 0]],
  ]), crowded, SHEETS);
  sheets.frustumCulled = false;
  sheets.visible = false;
  root.add(sheets);

  const place = new THREE.Object3D();
  const swing = (t, last) => (t > 0 && t < last ? Math.sin(t * 15) * Math.exp(-t * (3 / last)) * clamp((last - t) / 0.4) : 0);
  let rung = 0;
  let isShut;

  function open(t) {
    const wide = ROOMS.map((_, i) => {
      const part = clamp((t - 0.5 - i * 0.16) / 0.7);
      return part < 1 ? 1 - Math.cos(part * 7.5) * Math.exp(-part * 4.4) * (1 - part) : 1;
    });
    if (isShut === undefined || t < 4 || isShut) {
      ROOMS.forEach((x, i) => {
        place.position.set(x + DOOR.aside, DOOR.foot, face + 0.028);
        place.rotation.set(0, -1.62 * (t ? wide[i] : 0), 0);
        place.scale.setScalar(1);
        place.updateMatrix();
        doors.setMatrixAt(i, place.matrix);
      });
      doors.instanceMatrix.needsUpdate = true;
      isShut = !t;
    }
    const lit = smooth(clamp((t - 0.25) / 0.9));
    light.color.lerpColors(day, warm, lit);
    light.emissiveIntensity = lit * 0.55;
  }
  open(0);

  return {
    root,

    ring(t, time) {
      rung = t;
      open(Math.max(0.001, t));
      sheets.visible = t < 6;
      if (!sheets.visible) return;
      for (let i = 0; i < SHEETS; i += 1) {
        const [seed, room] = [(i * 0.618) % 1, i % ROOMS.length];
        const part = clamp((t - 0.75 - room * 0.16 - seed * 1.6) / 3.1);
        const [out, rise] = [smooth(clamp(part / 0.2)), smooth(clamp((part - 0.14) / 0.86))];
        const turn = i * 2.4 + rise * 3.4;
        place.position.set(ROOMS[room] + DOOR.aside + 0.1 + (((i * 0.37) % 1) - 0.4) * out * 0.6 + Math.sin(turn) * rise * (0.24 + seed * 0.5), 0.16 + seed * 0.3 + rise * (1.5 + seed * 0.8), face + 0.13 + out * 0.73 + Math.cos(turn) * rise * 0.12);
        place.rotation.set(time * (1.4 + seed) + i, time * 1.1 + i * 2, Math.sin(time * 2 + i) * 0.6);
        place.scale.setScalar(Math.max(0.0001, clamp(part * 14) * clamp((1 - part) * 4)));
        place.updateMatrix();
        sheets.setMatrixAt(i, place.matrix);
      }
      sheets.instanceMatrix.needsUpdate = true;
    },

    live(time, { since, still }) {
      const beat = still ? 0 : swing(rung, 3.4) + swing(since, 1.8);
      bell.rotation.z = beat * 0.62;
      clapper.rotation.z = -beat * 0.5;
      ensigns.forEach((ensign, i) => ensign.wave(time + i * 1.9, still ? 0.7 : 0.82 + Math.sin(time * 0.5 + i) * 0.18));
    },
  };
}
