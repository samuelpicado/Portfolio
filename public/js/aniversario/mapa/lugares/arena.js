import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, lathe, ring, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createHalos, createLamp, createWaker, flat, luck, many, mix, pad, placed, smooth, terrain, tube } from './place-kit.js';

const CONCRETE = ['#b9bcc6', '#a9adb9'];
const STEEL = '#f4f5f8';
const BLACK = '#22222b';
const FLOOR = ['#e6e9ef', '#dce0e8', '#eff1f5'];
const SEATS = { red: ['#d8344a', '#c92c42', '#e04a5c'], pale: ['#f3f3f5', '#d9dbe1'], blue: ['#3c62cf', '#4a74de'] };
const LASER = '#8dffa8';
const BOWL = { z: 0.44, rows: 7, from: -0.36, to: 0.84 };
const [STEP, RISE] = [0.108, 0.104];

const spotOn = (side, turn, row) => {
  const gap = row > 3 ? 0.09 : 0;
  const [wide, deep] = [1.36 + row * STEP + gap, 1.1 + row * STEP * 0.62 + gap * 0.6];
  return [side * Math.cos(turn) * wide, 0.13 + row * RISE + (row > 3 ? 0.13 : 0), BOWL.z - Math.sin(turn) * deep];
};
const steps = 30;
const turnAt = (i) => mix(BOWL.from, BOWL.to, i / steps);

function stand(side) {
  const line = (row, lift = 0, out = 0) => Array.from({ length: steps + 1 }, (_, i) => {
    const [x, y, z] = spotOn(side, turnAt(i), row);
    const turn = turnAt(i);
    return [x + side * Math.cos(turn) * out, y + lift, z - Math.sin(turn) * out];
  });
  const facing = (rows) => (side > 0 ? rows.map((row) => [...row].reverse()) : rows);
  const cover = (rows, color) => [surface(facing(rows)), color];
  const foot = (row) => line(row).map(([x, , z]) => [x, 0, z]);
  const rows = many(BOWL.rows, (row) => {
    const under = row ? line(row).map(([x, , z], i) => [x, line(row - 1)[i][1], z]) : foot(0);
    const beyond = line(row, 0, row === 3 ? STEP + 0.09 : row === BOWL.rows - 1 ? STEP + 0.06 : STEP);
    return [cover([under, line(row)], CONCRETE[1]), cover([line(row), beyond], CONCRETE[0])];
  });
  const [end, start] = [0, steps].map((i) => {
    const profile = many(BOWL.rows, (row) => {
      const [x, y, z] = line(row)[i];
      const far = line(row, 0, row === 3 ? STEP + 0.09 : row === BOWL.rows - 1 ? STEP + 0.06 : STEP)[i];
      return [[x, y, z], far];
    });
    return [surface([profile, profile.map(([x, , z]) => [x, 0, z])]), CONCRETE[1]];
  });
  const rear = line(BOWL.rows - 1, 0, STEP + 0.06);
  const rail = (row, lift, radius, color) => [tube(line(row, lift, 0.012).filter((_, i) => i % 3 === 0), radius, { sides: 5, segments: 34 }), color];
  const inner = { x: 1.42, z: 1.06, y: 1.74 };
  const outer = { x: 2.2, z: 1.62, y: 1.44 };
  const lid = (part, lift = 0) => Array.from({ length: steps + 1 }, (_, i) => {
    const turn = mix(-0.3, 0.86, i / steps);
    const bow = Math.sin((i / steps) * Math.PI);
    return [side * Math.cos(turn) * mix(inner.x, outer.x, part), mix(inner.y, outer.y, part) + Math.sin(part * Math.PI) * 0.07 + bow * 0.1 * (1 - part) + lift, BOWL.z - Math.sin(turn) * mix(inner.z, outer.z, part)];
  });
  const arch = (lift, out) => Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const turn = mix(-0.4, 0.72, t);
    return [side * Math.cos(turn) * (1.72 + out), 1.2 + Math.sin(t * Math.PI) * (0.98 + lift), BOWL.z - Math.sin(turn) * (1.28 + out * 0.8)];
  });
  const [low, high, wide] = [arch(0, 0), arch(0.1, 0), arch(0.04, 0.07)];
  return [
    ...rows, end, start, cover([rear.map(([x, y, z]) => [x, y, z]), rear.map(([x, y, z]) => [x, y + 0.12, z])], CONCRETE[1]), cover([rear.map(([x, y, z]) => [x, y + 0.12, z]), rear.map(([x, , z]) => [x, 0, z])], CONCRETE[0]),
    cover([line(0, 0.0, -0.012), line(0, 0.11, -0.012)], '#2c2d37'), rail(0, 0.115, 0.007, STEEL), cover([line(4, -0.2, -0.012), line(4, 0.04, -0.012)], '#30313c'), rail(4, 0.05, 0.007, STEEL),
    ...[0, 0.34, 0.68].map((part) => cover([lid(part), lid(part + 0.32)], part ? '#cfd4de' : '#dfe3ea')), cover([lid(1, -0.03), lid(0, -0.03)], '#8d93a3'), [tube(lid(0, -0.012).filter((_, i) => i % 2 === 0), 0.017, { sides: 6, segments: 40 }), STEEL], [tube(lid(1, -0.012).filter((_, i) => i % 2 === 0), 0.017, { sides: 6, segments: 40 }), STEEL],
    ...many(9, (i) => {
      const k = Math.round(1 + i * 3.5);
      const [a, b] = [lid(0, -0.02)[k], lid(1, -0.02)[k]];
      const drop = (t, down) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - down, mix(a[2], b[2], t)];
      return [along(a, drop(0.5, 0.13), 0.008, STEEL, { sides: 5 }), along(drop(0.5, 0.13), b, 0.008, STEEL, { sides: 5 }), ...[0.25, 0.5, 0.75].map((t) => along(drop(t, -0.02), drop(t, t === 0.5 ? 0.13 : 0.065), 0.006, STEEL, { sides: 4 })), along(drop(0.25, -0.02), drop(0.5, 0.13), 0.005, STEEL, { sides: 4 }), along(drop(0.75, -0.02), drop(0.5, 0.13), 0.005, STEEL, { sides: 4 })];
    }),
    ...[2, 11, 20, 28].map((i) => {
      const [x, y, z] = lid(1)[i];
      return along([mix(x, rear[i][0], 0.35), 0, mix(z, rear[i][2], 0.35)], [x, y - 0.02, z], 0.02, STEEL, { sides: 7 });
    }),
    ...[low, high, wide].map((path) => [tube(path, 0.0155, { sides: 6, segments: 48 }), '#ffffff']),
    ...many(18, (i) => [along(low[i], high[i + 1], 0.0065, STEEL, { sides: 4 }), along(high[i], wide[i + 1], 0.0065, STEEL, { sides: 4 }), along(wide[i], low[i + 1], 0.0065, STEEL, { sides: 4 })]),
    ...[4, 7, 10, 13].map((i) => along(low[i], lid(0.3)[Math.round((i / 18) * steps)], 0.0045, STEEL, { sides: 4 })), ...[low[0], low[18]].map(([x, , z]) => [rod(0.045, 1.22, 10, 0.032), CONCRETE[0], [x, 0.6, z]]),
  ];
}

const DECK = { z: -0.84, high: 0.2 };
function stage() {
  const truss = (from, to) => {
    const wide = 0.028;
    const legs = [[-wide, -wide], [wide, -wide], [wide, wide], [-wide, wide]].map(([a, b]) => [[from[0] + a, from[1], from[2] + b], [to[0] + a, to[1], to[2] + b]]);
    const count = 7;
    return [...legs.map(([a, b]) => along(a, b, 0.0055, '#5c5f6d', { sides: 4 })), ...many(count, (i) => legs.map(([a, b], k) => {
      const [c, d] = legs[(k + 1) % 4];
      return along(a.map((v, n) => mix(v, b[n], i / count)), c.map((v, n) => mix(v, d[n], (i + 1) / count)), 0.0035, '#5c5f6d', { sides: 3 });
    }))];
  };
  const lying = (from, to, y, z) => [...[-1, 1].flatMap((a) => [-1, 1].map((b) => [box(to - from, 0.009, 0.009), '#5c5f6d', [(from + to) / 2, y + a * 0.026, z + b * 0.026]])), ...many(18, (i) => [along([mix(from, to, i / 18), y - 0.026, z + 0.026], [mix(from, to, (i + 1) / 18), y + 0.026, z + 0.026], 0.0035, '#5c5f6d', { sides: 3 })])];
  return [
    [box(1.34, DECK.high, 0.56), BLACK, [0, DECK.high / 2, DECK.z]], [box(1.37, 0.022, 0.59), '#3a3b47', [0, DECK.high, DECK.z]], [box(0.3, DECK.high - 0.03, 0.26), BLACK, [0, (DECK.high - 0.03) / 2, DECK.z + 0.4]], [box(0.32, 0.02, 0.28), '#3a3b47', [0, DECK.high - 0.03, DECK.z + 0.4]], ...many(3, (i) => [[box(0.14, 0.05, 0.06), '#3a3b47', [0.76, 0.025 + i * 0.05, DECK.z + 0.24 - i * 0.06]]]),
    [box(1.3, 0.78, 0.03), '#191a22', [0, DECK.high + 0.4, DECK.z - 0.25]], ...[-0.68, 0.68].flatMap((x) => truss([x, 0, DECK.z + 0.2], [x, 1.28, DECK.z + 0.2])), ...lying(-0.7, 0.7, 1.28, DECK.z + 0.2), ...lying(-0.7, 0.7, 1.28, DECK.z - 0.16), ...[-0.68, 0, 0.68].map((x) => [box(0.012, 0.012, 0.36), '#5c5f6d', [x, 1.3, DECK.z + 0.02]]), [box(1.42, 0.02, 0.44), '#2c2d38', [0, 1.325, DECK.z + 0.01]],
    ...[-1, 1].flatMap((side) => [
      ...placed([[pad(0.42, 0.74, 0.05, 0.012), '#101117', [0, 0.72, 0]], ...[-0.17, 0.17].map((x) => [box(0.018, 0.4, 0.018), '#5c5f6d', [x, 0.2, -0.02]])], [side * 1.0, 0, DECK.z + 0.0], side * -0.3),
      ...many(6, (i) => [[pad(0.13, 0.044, 0.075, 0.008), '#17181f', [side * 0.55, 1.17 - i * 0.046, DECK.z + 0.235 + Math.sin(i * 0.24) * -0.03], [i * 0.11 - 0.1, 0, 0]]]), [box(0.004, 0.09, 0.004), '#5c5f6d', [side * 0.55, 1.23, DECK.z + 0.23]],
      ...[0, 1].flatMap((k) => [[pad(0.15, 0.16, 0.13, 0.01), '#17181f', [side * 0.5, DECK.high + 0.09 + k * 0.165, DECK.z + 0.14]], [rod(0.05, 0.012, 18).rotateX(Math.PI / 2), '#3f4150', [side * 0.5, DECK.high + 0.09 + k * 0.165, DECK.z + 0.206]], [ball(0.02, 9, 6), '#595c6d', [side * 0.5, DECK.high + 0.09 + k * 0.165, DECK.z + 0.21], [], [1, 1, 0.4]]]),
    ]),
    ...many(9, (i) => [[rod(0.021, 0.05, 10, 0.014), '#17181f', [-0.56 + i * 0.14, 1.235, DECK.z + 0.225], [0.5, 0, 0]], [box(0.008, 0.03, 0.008), '#5c5f6d', [-0.56 + i * 0.14, 1.262, DECK.z + 0.215]]]),
    ...placed([[rod(0.09, 0.09, 22).rotateX(Math.PI / 2), '#d8dae2', [0, 0.1, 0.05]], [rod(0.082, 0.094, 22).rotateX(Math.PI / 2), '#2f9e58', [0, 0.1, 0.051]], ...[-0.1, 0.1].map((x) => [rod(0.045, 0.05, 16), '#2f9e58', [x, 0.21, 0.02], [0.3, 0, 0]]), ...[[-0.2, 0.05], [0.19, 0.03]].flatMap(([x, z]) => [[rod(0.052, 0.09, 16), '#d8dae2', [x, 0.09, z]], [rod(0.004, 0.26, 5), '#8f93a3', [x * 1.1, 0.13, z - 0.06]], [rod(0.062, 0.004, 20, 0.058), '#f0c65a', [x * 1.1, 0.26, z - 0.06], [0.2, 0, x > 0 ? 0.16 : -0.16]]])], [0, DECK.high + 0.01, DECK.z - 0.08]),
    [rod(0.026, 0.008, 14), '#17181f', [0, DECK.high - 0.014, DECK.z + 0.42]], [rod(0.0035, 0.2, 6), '#8f93a3', [0, DECK.high + 0.08, DECK.z + 0.42]], [ball(0.011, 8, 6), '#3f4150', [0, DECK.high + 0.187, DECK.z + 0.425], [], [1, 1.4, 1]],
  ];
}

const TOWER = { x: 0.26, z: -1.16, wide: 0.46, high: 2.3 };
function city() {
  const { x, z, wide, high } = TOWER;
  return [
    [box(wide, high, 0.15), '#5c6684', [x, high / 2, z]], [box(wide + 0.03, 0.03, 0.17), '#7a86a6', [x, high, z]], [box(wide * 0.5, 0.09, 0.1), '#4d5673', [x + 0.05, high + 0.05, z]], [rod(0.005, 0.2, 5), '#d9dde8', [x + 0.1, high + 0.18, z]], [box(wide + 0.02, 0.03, 0.165), '#8f9bbb', [x, high * 0.68, z]],
    ...many(4, (i) => [[box(0.01, high - 0.02, 0.156), '#6f7b9b', [x - wide / 2 + 0.005 + i * (wide / 3 - 0.0033), high / 2, z]]]),
    [box(0.34, 1.62, 0.14), '#4d5673', [-0.42, 0.81, z]], [box(0.36, 0.025, 0.16), '#6f7b9b', [-0.42, 1.63, z]], [box(0.26, 1.46, 0.12), '#66709a', [0.72, 0.73, z + 0.01]], [box(0.28, 0.022, 0.14), '#8f9bbb', [0.72, 1.47, z + 0.01]],
  ];
}
function windows() {
  const { x, z, wide, high } = TOWER;
  const pane = (seed) => (luck(seed) > 0.42 ? [['#ffc27a', '#ffdfa6', '#ff9f63'][Math.floor(luck(seed + 3) * 3)], 1.05] : ['#3a4364', 0]);
  const wall = (cx, front, w, from, to, cols, rows, seed) => many(rows, (r) => many(cols, (c) => {
    const [color, glow] = pane(seed + r * 13 + c * 5);
    return [[box((w / cols) * 0.56, ((to - from) / rows) * 0.52, 0.006), color, [cx - w / 2 + ((c + 0.5) / cols) * w, mix(from, to, (r + 0.5) / rows), front], [], 1, { glow }]];
  }));
  return [...wall(x, z + 0.077, wide - 0.04, 1.36, high - 0.04, 7, 9, 1), ...wall(-0.42, z + 0.072, 0.3, 1.34, 1.6, 5, 3, 60), ...wall(0.72, z + 0.072, 0.23, 1.34, 1.45, 4, 1, 90)];
}

function seatsOf() {
  const list = [];
  [-1, 1].forEach((side) => {
    for (let row = 0; row < BOWL.rows; row += 1) {
      const count = Math.round(13 + row * 1.4);
      for (let i = 0; i < count; i += 1) {
        const turn = mix(BOWL.from + 0.05, BOWL.to - 0.03, i / (count - 1));
        if (Math.abs(turn - 0.42) < 0.034) continue;
        const [x, y, z] = spotOn(side, turn, row);
        const seed = row * 61 + i * 7 + side * 3;
        const kind = row < 4 ? (luck(seed) > 0.2 ? 'red' : 'pale') : luck(seed) > 0.4 + (row - 4) * 0.06 ? 'pale' : 'blue';
        list.push({ x: x + side * Math.cos(turn) * STEP * 0.55, y, z: z - Math.sin(turn) * STEP * 0.55, turn: Math.atan2(-side * Math.cos(turn), Math.sin(turn)), color: SEATS[kind][Math.floor(luck(seed + 2) * SEATS[kind].length)] });
      }
    }
  });
  [0, 1].forEach((row) => many(24, (i) => {
    const x = -1.21 + i * 0.105;
    if (Math.abs(x) > 1.26) return [];
    list.push({ x, y: 0.055 + row * 0.07, z: 0.87 + row * 0.125, turn: Math.PI, color: luck(i + row * 40) > 0.16 ? SEATS.red[(i + row) % 3] : SEATS.pale[0] });
    return [];
  }));
  return list;
}

const folkSpot = (i) => {
  const [turn, near] = [i * 2.39996 + 0.4, Math.sqrt((i + 0.5) / 132)];
  return [Math.sin(turn) * near * 1.04, 0.14 + Math.cos(turn) * near * 0.52 - 0.04];
};

function keepsakes() {
  const dots = many(26, (i) => {
    const [turn, high] = [i * 2.4, 0.12 + (i / 26) * 0.84];
    const flatten = Math.sqrt(1 - high * high);
    return [[ball(0.0042, 6, 4), '#ffffff', [Math.sin(turn) * flatten * 0.0405, 0.002 + high * 0.031, Math.cos(turn) * flatten * 0.0405]]];
  });
  return [
    ...placed([[lathe([[0.041, 0], [0.04, 0.012], [0.03, 0.025], [0.014, 0.032], [0.0005, 0.033]], 20), '#1f8a4d', [0, 0, 0]], ...dots, [flat([[-0.01, 0], [0.01, 0], [0.022, -0.052], [-0.004, -0.044]], 0.006), '#1f8a4d', [0.014, 0.008, -0.045], [0.9, 0, 0.3]], [flat([[-0.01, 0], [0.01, 0], [0.004, -0.05], [-0.022, -0.046]], 0.006), '#1b7a44', [-0.012, 0.008, -0.045], [0.9, 0, -0.3]]], [-0.055, 0.176, 1.0], 0.4, 1.12),
    ...placed([[surface(Array.from({ length: 7 }, (_, r) => Array.from({ length: 11 }, (_, c) => {
      const [u, v] = [c / 10 - 0.5, r / 6];
      return [u * 0.115 * (1 + v * 0.3), 0.006 - v * 0.012 + Math.sin(c * 1.9 + r * 0.6) * 0.006 + (v > 0.5 ? -(v - 0.5) * 0.12 : 0), 0.035 - Math.min(v, 0.5) * 0.17];
    }))), '#ffe14d'], [ring(0.022, 0.009, 6, 16), '#ffd21f', [0, 0.017, 0.0], [Math.PI / 2 - 0.3, 0, 0]]], [0.056, 0.178, 1.02], 0, 1.0),
  ];
}

const SHELL = [[-0.037, -0.026], [-0.028, -0.035], [0.028, -0.035], [0.037, -0.026], [0.037, 0.02], [0.022, 0.035], [-0.022, 0.035], [-0.037, 0.02]];
export const shapes = {
  body: () => [
    [terrain(() => 0, (x, z) => (z > 0.8 ? CONCRETE[0] : FLOOR[Math.floor(luck(Math.round(x * 9) + Math.round(z * 9) * 23) * 3)]), { lip: '#8f94a3', side: '#5c5f74' }), '#ffffff'],
    ...many(17, (i) => [[box(0.0055, 0.003, 1.5), '#c3c8d3', [-1.28 + i * 0.16, 0.001, 0.02]]]), ...many(9, (i) => [[box(2.6, 0.003, 0.0055), '#c3c8d3', [0, 0.001, -0.64 + i * 0.16]]]),
    ...[-1, 1].flatMap(stand), ...stage(), ...city(), ...keepsakes(),
    [box(2.62, 0.055, 0.12), CONCRETE[1], [0, 0.0275, 0.87]], [box(2.62, 0.125, 0.13), CONCRETE[1], [0, 0.0625, 0.995]], [box(2.62, 0.09, 0.014), '#30313c', [0, 0.045, 0.79]], [rod(0.0075, 2.62, 7).rotateZ(Math.PI / 2), STEEL, [0, 0.14, 0.79]], ...many(14, (i) => [[rod(0.0055, 0.1, 5), STEEL, [-1.3 + i * 0.2, 0.09, 0.79]]]),
    ...placed([[flat([[-0.13, 0], [0.13, 0], [0, 0.09]], 0.2), '#2fa35c', [0, 0.17, 0]], [box(0.27, 0.03, 0.22), '#268a4d', [0, 0.16, 0]], ...[-0.12, 0.12].flatMap((x) => [-0.09, 0.09].map((z) => [rod(0.005, 0.16, 5), STEEL, [x, 0.08, z]]))], [-1.02, 0, 0.52], 0.4),
  ],
  city: windows,
  seat: () => [
    [flat(SHELL, 0.016).rotateX(-Math.PI / 2 - 0.08), null, [0, 0.042, 0.012], [], [1, 1, 0.9]], [flat(SHELL, 0.014), null, [0, 0.084, -0.026], [-0.2, 0, 0]], [box(0.05, 0.036, 0.014), '#7d818e', [0, 0.018, -0.008]],
  ],
  fan: () => [
    [lathe([[0.0005, 0], [0.019, 0], [0.024, 0.03], [0.021, 0.062], [0.009, 0.076], [0.0005, 0.077]], 7), null, [0, 0, 0]], [ball(0.0165, 7, 5), '#f0c3a2', [0, 0.093, 0]], [ball(0.0172, 7, 4), '#4a3330', [0, 0.0975, -0.004], [], [1, 0.86, 1]], ...[-1, 1].map((side) => [tube([[side * 0.02, 0.06, 0], [side * 0.031, 0.085, 0.004], [side * 0.026, 0.118, 0.006]], 0.0062, { sides: 4, segments: 3 }), null]),
  ],
};

export function createArena(kit, ink, crowded, made) {
  const root = new THREE.Group();
  const lamp = createLamp();
  root.add(new THREE.Mesh(made.body, ink), new THREE.Mesh(made.city, lamp.ink));
  const seat = new THREE.Object3D();
  const tone = new THREE.Color();
  const crowdOf = (shape, count, material = crowded) => {
    const mesh = new THREE.InstancedMesh(shape, material, count);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const chairs = seatsOf();
  const benches = crowdOf(made.seat, chairs.length);
  chairs.forEach(({ x, y, z, turn, color }, i) => {
    seat.position.set(x, y, z);
    seat.rotation.set(0, turn, 0);
    seat.updateMatrix();
    benches.setMatrixAt(i, seat.matrix);
    benches.setColorAt(i, tone.set(color));
  });

  const people = Array.from({ length: 132 }, (_, i) => folkSpot(i)).filter(([x, z]) => z > DECK.z + 0.32 && (Math.abs(x) > 0.2 || z > DECK.z + 0.58) && z < 0.72 && Math.hypot(x / 1.24, (z - BOWL.z) / 1.02) < 0.98 && Math.hypot(x + 1.02, z - 0.52) > 0.2);
  const fans = crowdOf(made.fan, people.length);
  people.forEach((_, i) => fans.setColorAt(i, tone.set(['#2fa35c', '#2a2b36', '#ffd93b', '#f4f4f6', '#38b96b', '#46506e', '#e0566b', '#ffe14d'][Math.floor(luck(i * 1.7) * 8)])));

  const light = (shape, count, look) => {
    const mesh = crowdOf(shape, count, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...look }));
    mesh.userData.isGlow = true;
    mesh.renderOrder = 4;
    return mesh;
  };
  const rays = Array.from({ length: 14 }, (_, i) => ({ x: -0.6 + (i / 13) * 1.2, side: i < 7 ? -1 : 1, seed: i }));
  const ray = new THREE.CylinderGeometry(0.03, 0.006, 1, 7, 5, true).translate(0, 0.5, 0);
  ray.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: ray.attributes.position.count }, (_, i) => [1, 1, 1, 0.95 * (1 - ray.attributes.position.getY(i)) ** 0.9]).flat(), 4));
  const beams = light(ray, rays.length * 2, { vertexColors: true });
  const phones = light(ball(1, 5, 4), people.length);
  const bars = crowdOf(box(1, 1, 1), 22, new THREE.MeshBasicMaterial({ fog: false }));
  bars.userData.isGlow = true;
  const panels = new THREE.Mesh(dressed([-1, 1].flatMap((side) => placed([[box(0.385, 0.7, 0.004), '#0f5c33', [0, 0.72, 0.027], [], 1, { glow: 0.9 }], [box(0.385, 0.2, 0.005), '#1c9a52', [0, 0.47, 0.0275], [], 1, { glow: 0.8 }], [ball(0.075, 20, 12), '#d8ffb0', [0, 0.92, 0.029], [], [1, 1, 0.05], { glow: 1.2 }]], [side * 1.0, 0, DECK.z + 0.0], side * -0.3))), lamp.ink);
  root.add(panels);
  const halos = createHalos(kit, [
    ...[-1, 1].map((side) => ({ x: side * 0.96, y: 0.75, z: DECK.z + 0.2, reach: 1.5, color: '#1fbf5c' })), { x: 0, y: 0.62, z: DECK.z + 0.1, reach: 2.0, color: '#17994a' }, ...many(5, (i) => [{ x: -0.56 + i * 0.28, y: 1.22, z: DECK.z + 0.27, reach: 0.34, color: '#7dffa0' }]), { x: TOWER.x, y: 1.9, z: TOWER.z + 0.12, reach: 1.1, color: '#a8683a' },
  ]);
  root.add(halos.mesh);
  const paper = crowdOf(new THREE.PlaneGeometry(1, 1.5), 90, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  paper.userData.isGlow = true;
  Array.from({ length: paper.count }, (_, i) => paper.setColorAt(i, tone.set(['#4dff7a', '#ffffff', '#ffe14d', '#2fd46a'][i % 4])));

  const bright = new THREE.Color(LASER);
  const wake = createWaker(1.3);
  const [up, aim, turned] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Quaternion()];
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 0 : time;
    const shown = since > 0 && since < 6;
    const wild = shown ? clamp(since * 3) * clamp((6 - since) * 0.8) : 0;
    const beat = clock * (Math.PI * 2);
    lamp.set(level * (0.86 + 0.14 * Math.sin(beat)), clock);
    halos.shine(level * (0.42 + 0.1 * Math.sin(beat) + wild * 0.18));
    people.forEach(([x, z], i) => {
      const jump = Math.abs(Math.sin(beat * 0.5 + (i % 5) * 0.12)) * (0.016 + wild * 0.05) * level;
      seat.position.set(x, 0.002 + jump, z);
      seat.rotation.set(0, Math.PI + Math.sin(i * 5) * 0.3 + Math.sin(beat * 0.25 + i) * 0.16 * level, Math.sin(beat * 0.5 + i * 0.7) * 0.07 * level);
      seat.scale.setScalar(1 + luck(i + 4) * 0.16);
      seat.updateMatrix();
      fans.setMatrixAt(i, seat.matrix);
      const holds = luck(i + 60) > 0.45;
      seat.position.set(x + 0.026, 0.128 + jump, z);
      seat.scale.setScalar(holds ? 0.0085 * level * (0.7 + 0.3 * Math.sin(clock * 3 + i * 4)) + 0.00001 : 0.00001);
      seat.updateMatrix();
      phones.setMatrixAt(i, seat.matrix);
    });
    rays.forEach(({ x, side, seed }, i) => {
      const swing = Math.sin(clock * (0.55 + wild * 1.6) + seed * 0.42) * 0.5 + side * -0.12;
      const lift = 0.5 + Math.sin(clock * (0.4 + wild * 1.1) + seed * 0.3) * 0.26 + (seed % 2) * 0.2;
      [0, 1].forEach((k) => {
        aim.set(swing * (k ? 1.5 : 1) + (x * 0.7), k ? lift * 1.5 : lift * 0.55, 1).normalize();
        seat.position.set(x, k ? 1.3 : 1.225, DECK.z + 0.25);
        seat.quaternion.copy(turned.setFromUnitVectors(up, aim));
        seat.scale.set(1, (k ? 2.3 : 1.7) * level, 1);
        seat.updateMatrix();
        beams.setMatrixAt(i * 2 + k, seat.matrix);
        const pulse = clamp(0.4 + 0.5 * Math.sin(beat * 0.5 + seed * 1.3 + k) + wild * 0.5);
        beams.setColorAt(i * 2 + k, tone.set('#1fd65c').lerp(bright, pulse));
      });
    });
    seat.rotation.set(0, 0, 0);
    Array.from({ length: bars.count }, (_, i) => {
      const [side, k] = [i < 11 ? -1 : 1, i % 11];
      const high = 0.05 + (0.5 + 0.5 * Math.sin(clock * 7 + k * 1.7 + side)) * (0.5 + 0.5 * Math.sin(clock * 2.3 + k * 0.9)) * (0.24 + wild * 0.12);
      const local = (k - 5) * 0.033;
      const turn = side * -0.3;
      seat.position.set(side * 1.0 + Math.cos(turn) * local + Math.sin(turn) * 0.032, 0.4 + high / 2, DECK.z - Math.sin(turn) * local + Math.cos(turn) * 0.032);
      seat.rotation.set(0, turn, 0);
      seat.scale.set(0.022, high, 0.004);
      seat.updateMatrix();
      bars.setMatrixAt(i, seat.matrix);
      bars.setColorAt(i, tone.set('#0c3a22').lerp(new THREE.Color(k % 3 ? '#6dff8f' : '#e6ff9a'), level));
    });
    Array.from({ length: paper.count }, (_, i) => {
      const t = shown ? clamp((since - 0.1 - luck(i) * 0.5) / (3.4 + luck(i + 2) * 1.6)) : 0;
      const [out, high] = [1 - (1 - t) ** 3, Math.sin(Math.min(1, t * 1.9) * Math.PI * 0.5) * (0.9 + luck(i + 5) * 0.5) - Math.max(0, t - 0.4) * 2.2];
      seat.position.set((i % 2 ? 1 : -1) * 0.5 + (luck(i + 7) - 0.5) * 1.7 * out, Math.max(0.02, 0.35 + high), DECK.z + 0.34 + luck(i + 9) * 0.9 * out);
      seat.rotation.set(since * 5 + i, i * 2, since * 4 + i);
      seat.scale.setScalar(t > 0 && t < 1 ? 0.024 * smooth(clamp((1 - t) * 5)) : 0.00001);
      seat.updateMatrix();
      paper.setMatrixAt(i, seat.matrix);
    });
    paper.visible = shown;
    [fans, phones, beams, bars, paper].forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
    });
    [beams, bars].forEach((mesh) => {
      mesh.instanceColor.needsUpdate = true;
    });
    beams.visible = level > 0.02;
  } };
}
