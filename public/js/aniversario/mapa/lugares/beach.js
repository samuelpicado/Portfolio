import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, lathe, ring, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, bounce, clamp, createWaker, flat, luck, many, mix, pad, placed, smooth, span, terrain, tinted, tube } from './place-kit.js';
import { boulder, broadleaf, bush, dryLeaf, palm, tuft } from './place-nature.js';
import { createHound } from './place-pets.js';
import { hatchback } from './place-cars.js';

const SAND = ['#ecd2a4', '#e6c998', '#f1dab0'];
const GROVE = ['#c9ad86', '#bfa27b', '#d2b791'];
const WET = '#c6ab8a';
const SEA = ['#8fdcdc', '#4fb9cf', '#2f8fbf', '#2672a8'];
const FOAM = '#ffffff';
const TRUNK = ['#b3a698', '#9c8f82'];
const FROND = ['#6fb552', '#8cc85d', '#5a9f48'];
const CRIMSON = ['#e0305a', '#c92350'];
const WOOD = '#c48a52';
const SHORE = -0.34;
const TILT = 0.3;

const shoreAt = (x) => SHORE + Math.sin(x * 1.7 + 0.6) * 0.045 + Math.sin(x * 3.9) * 0.014;
function groundAt(x, z) {
  const out = shoreAt(x) - z;
  const dunes = Math.sin(x * 2.4 + z * 3.1) * 0.012 + Math.sin(x * 6.1 - z * 4.4) * 0.005;
  const rise = span(z, SHORE, 0.2) * 0.035;
  const dry = 0.012 + rise + dunes * span(z, SHORE + 0.05, 0.1);
  return out > -0.06 ? mix(0.012, -0.02, span(out, -0.06, 0.1)) + Math.max(0, out) * TILT : mix(0.012, dry, span(-out, 0.06, 0.3));
}
function toneAt(x, z) {
  const out = shoreAt(x) - z;
  const seed = Math.round(x * 19) + Math.round(z * 19) * 43;
  if (out > 0) {
    const deep = clamp(out / 0.86) * (SEA.length - 1);
    const k = Math.min(SEA.length - 2, Math.floor(deep));
    return `#${new THREE.Color(SEA[k]).lerp(new THREE.Color(SEA[k + 1]), deep - k).getHexString()}`;
  }
  if (out > -0.13) return WET;
  const shade = z + Math.sin(x * 2.2) * 0.1 + Math.sin(x * 5.3 + z * 3) * 0.05;
  return (shade > 0.28 ? GROVE : SAND)[Math.floor(luck(seed) * 3)];
}
const on = (x, z, lift = 0) => [x, groundAt(x, z) + lift, z];

const PALMS = {
  left: { at: on(-1.12, 0.2, -0.03), tall: 1.92, leanX: -0.34, leanZ: 0.05, seed: 2, reach: 0.78, fronds: 13, trunk: TRUNK, greens: FROND, wide: 0.062, nuts: 4 },
  right: { at: on(0.62, 0.08, -0.03), tall: 1.98, leanX: 0.24, leanZ: -0.1, seed: 5, reach: 0.8, fronds: 13, trunk: TRUNK, greens: FROND, wide: 0.06, nuts: 4 },
};
function holdOf({ at: [x, y, z], tall, leanX, leanZ }, high) {
  const t = high / (tall * (1 - 0.06 * Math.abs(leanX)));
  return [x + leanX * t * t, y + high, z + leanZ * t * t];
}
const HOLD = { left: holdOf(PALMS.left, 0.7), right: holdOf(PALMS.right, 0.72) };
const MIDDLE = HOLD.left.map((value, i) => (value + HOLD.right[i]) / 2);

function hammock() {
  const from = HOLD.left.map((value, i) => value - MIDDLE[i]);
  const to = HOLD.right.map((value, i) => value - MIDDLE[i]);
  const [start, end] = [0.17, 0.83];
  const wide = 0.27;
  const sag = (t) => -0.36 * (1 - (t * 2 - 1) ** 2);
  const along3 = (t, side, dip = 0) => {
    const part = mix(start, end, t);
    const cup = 0.12 * (1 - Math.abs(side) ** 2) * Math.sin(t * Math.PI);
    return [mix(from[0], to[0], part), mix(from[1], to[1], part) + sag(part) - cup + dip, mix(from[2], to[2], part) + side * wide * (1 - 0.12 * Math.sin(t * Math.PI))];
  };
  const strands = 15;
  const shade = (i) => {
    const far = Math.abs(i - (strands - 1) / 2);
    if (far > 4) return CRIMSON[i % 2];
    return ['#7d8088', '#ff9ec2', '#6f727b', '#d9a441', '#8d9099', '#ffb3cf', '#6f727b', '#d9a441', '#7d8088'][i - 3] ?? CRIMSON[0];
  };
  const bar = (t) => [along3(t, -1.12, 0.004), along3(t, 1.12, 0.004)];
  return [
    ...many(strands, (i) => {
      const side = (i / (strands - 1)) * 2 - 1;
      const weave = 26;
      return [[tube(Array.from({ length: weave + 1 }, (_, k) => along3(k / weave, clamp(side + (k % 2 ? 1 : -1) * (i % 2 ? 1 : -1) * 0.062, -1.02, 1.02))), 0.0048, { sides: 3, segments: weave * 2 }), shade(i)]];
    }),
    ...[-1, 1].map((side) => [tube(Array.from({ length: 13 }, (_, k) => along3(k / 12, side * 1.03, 0.003)), 0.0085, { sides: 5, segments: 30 }), CRIMSON[1]]),
    ...[0, 1].flatMap((t) => {
      const [a, b] = bar(t);
      const knot = t ? to : from;
      return [along(a, b, 0.0165, WOOD, { sides: 9 }), ...[a, b].map((spot) => [ball(0.0195, 9, 7), tinted(WOOD, -0.15), spot]), ...many(8, (i) => {
        const side = (i / 7) * 2 - 1;
        return [along(along3(t, side, 0.004), knot, 0.0036, '#6e6f76', { sides: 4 }), [ball(0.0085, 6, 4), CRIMSON[i % 2], along3(t, side, 0.0)]];
      }), [ball(0.021, 9, 7), '#8a7b6c', knot]];
    }),
  ];
}

function belongings() {
  const cooler = [
    [pad(0.27, 0.16, 0.17, 0.02), '#d93a3f', [0, 0.085, 0]], [pad(0.285, 0.05, 0.185, 0.02), '#fbf7f0', [0, 0.185, 0]], [box(0.272, 0.012, 0.172), '#b72b32', [0, 0.158, 0]], [tube([[-0.142, 0.16, 0], [-0.152, 0.22, 0], [0, 0.243, 0], [0.152, 0.22, 0], [0.142, 0.16, 0]], 0.0085, { sides: 6, segments: 26 }), '#fbf7f0'], [pad(0.05, 0.03, 0.014, 0.006), '#fbf7f0', [0, 0.15, 0.088]], ...[-1, 1].map((side) => [rod(0.013, 0.014, 10).rotateZ(Math.PI / 2), '#fbf7f0', [side * 0.14, 0.165, 0]]),
  ];
  const [cols, rows] = [15, 10];
  const plaid = many(rows, (r) => many(cols, (c) => {
    const at = (u, v) => {
      const [x, z] = [(u / cols - 0.5) * 0.78, (v / rows - 0.5) * 0.5];
      const [wx, wz] = [0.16 + x * 0.985 + z * 0.17, 0.72 + z * 0.985 - x * 0.17];
      return [wx, groundAt(wx, wz) + 0.012 + Math.sin(u * 1.1 + v * 0.7) * 0.004, wz];
    };
    const [across, down] = [c % 5 === 1 || c % 5 === 2, r % 5 === 1 || r % 5 === 2];
    const color = across && down ? '#a8323c' : across || down ? ((c + r) % 2 ? '#5b7f9e' : '#6a8fae') : c % 5 === 4 || r % 5 === 4 ? '#ef9aa2' : '#eef3f5';
    return [[surface([[at(c, r + 1), at(c + 1, r + 1)], [at(c, r), at(c + 1, r)]]), color]];
  }));
  const cap = [
    [lathe([[0.058, 0], [0.057, 0.02], [0.046, 0.044], [0.022, 0.058], [0.0005, 0.06]], 20), '#26252d', [0, 0, 0]], [flat([[-0.05, 0], [-0.042, 0.05], [-0.018, 0.074], [0.018, 0.074], [0.042, 0.05], [0.05, 0]], 0.007, 0.002).rotateX(Math.PI / 2 - 0.1), '#1d1c23', [0, 0.004, 0.034]], [ball(0.007, 7, 5), '#3a3843', [0, 0.06, 0]],
    ...many(5, (i) => [[ball(0.0065, 6, 4), ['#ff6f61', '#ffd45c', '#53d08a', '#ff8fc8', '#ffffff'][i], [Math.sin(i * 1.26) * 0.013, 0.033 + Math.cos(i * 1.26) * 0.013, 0.0515], [], [1, 1, 0.4]]]),
  ];
  const slipper = [
    [pad(0.052, 0.13, 0.02, 0.025).rotateX(-Math.PI / 2), '#e9dcc0', [0, 0.01, 0]], [pad(0.042, 0.116, 0.006, 0.02).rotateX(-Math.PI / 2), '#d6c6a4', [0, 0.021, 0]], [ring(0.026, 0.0115, 6, 16, Math.PI), '#e9dcc0', [0, 0.018, 0.014], [-0.25, 0, 0], [1, 1.05, 1.9]],
  ];
  return [
    ...placed(cooler, on(-0.62, 0.78, -0.006), 0.3, 1.02), ...plaid, ...placed(cap, on(0.02, 0.72, 0.016), 0.7, 1.15), ...placed(slipper, on(0.72, 0.98, 0.0), 0.5, 1.12), ...placed(slipper, on(0.84, 0.93, 0.0), 0.9, 1.12),
    ...placed([[lathe([[0.024, 0], [0.033, 0.075], [0.031, 0.075], [0.022, 0.006], [0.0005, 0.006]], 16), '#ef4b55', [0, 0, 0]], [ring(0.0325, 0.0032, 5, 18), '#ff7a80', [0, 0.075, 0], [Math.PI / 2, 0, 0]], [rod(0.029, 0.004, 14), '#ffb347', [0, 0.056, 0]]], on(0.3, 0.8, 0.018), 0, 1.05),
    ...placed([[ball(0.052, 11, 8), '#f8f2df', [0, 0.034, 0], [], [1.05, 0.72, 0.8]], ...many(7, (i) => [[ball(0.0115, 6, 4), i % 2 ? '#f6d27a' : '#ffe6a6', [Math.sin(i * 2.2) * 0.026, 0.062 + (i % 3) * 0.004, Math.cos(i * 2.2) * 0.02], [i, i, 0], [1.3, 0.5, 1]]])], on(0.36, 0.64, 0.016), 0),
    ...placed([[ball(0.075, 13, 10), '#2c2b34', [0, 0.066, 0], [], [0.92, 1.12, 0.66]], [pad(0.09, 0.072, 0.03, 0.02), '#3a3945', [0, 0.05, 0.048]], [tube([[-0.02, 0.14, -0.01], [0, 0.17, -0.012], [0.02, 0.14, -0.01]], 0.005, { sides: 5, segments: 8 }), '#4a4857'], ...many(5, (i) => [[ball(0.01, 6, 4), ['#ff6f61', '#ffd45c', '#53d08a', '#5aa9ff', '#ff8fc8'][i], [-0.03 + i * 0.015, 0.05 + (i % 2) * 0.016, 0.064], [], [1, 1, 0.4]]])], on(0.6, 0.34, 0.0), 0.3, 1.1),
  ];
}

function shoreline() {
  const drift = (x, z, turn, long, seed) => placed([
    [tube([[-long / 2, 0.01, 0], [-long * 0.16, 0.024, 0.016], [long * 0.2, 0.02, -0.012], [long / 2, 0.034, 0.012]], 0.017, { sides: 7, segments: 14, thin: 0.5 }), ['#a89a8c', '#8f8276', '#c0b2a2'][seed % 3]], along([long * 0.06, 0.02, 0], [long * 0.2, 0.09, 0.05], 0.009, '#a89a8c', { sides: 5, thin: 0.004 }), along([-long * 0.14, 0.02, 0], [-long * 0.26, 0.07, -0.05], 0.008, '#a89a8c', { sides: 5, thin: 0.004 }),
  ], on(x, z, 0), turn);
  const husk = (x, z, seed) => [[boulder(seed, 11, 8, 0.1), seed % 2 ? '#9a6b45' : '#b58250', on(x, z, 0.03), [seed, seed * 2, 0], [0.05, 0.04, 0.042]], [ball(0.012, 6, 4), '#6d4a32', on(x + 0.034, z + 0.012, 0.048), [], [1, 0.7, 1]]];
  const fallen = (x, z, turn, size) => many(12, (i) => {
    const t = i / 12;
    const [a, b] = [x + Math.sin(turn) * size * (t - 0.4), z + Math.cos(turn) * size * (t - 0.4)];
    const leaf = size * 0.36 * Math.sin((0.15 + t * 0.85) * Math.PI) + 0.02;
    return [-1, 1].map((side) => [broadleaf(turn + side * 1.05, { long: leaf, wide: leaf * 0.09, rise: 0.12, drop: 0.13, steps: 2 }), i % 3 ? '#b98b58' : '#cfa671', on(a, b, 0.012)]);
  }).concat([[tube(Array.from({ length: 6 }, (_, i) => on(x + Math.sin(turn) * size * (i / 5 - 0.44), z + Math.cos(turn) * size * (i / 5 - 0.44), 0.014)), 0.008, { sides: 5, segments: 10, thin: 0.4 }), '#8f6a45']]);
  const steps = many(9, (i) => {
    const [x, z] = [mix(1.15, 0.1, i / 8) + (i % 2 ? 0.035 : -0.035), mix(0.06, -0.24, i / 8) + Math.sin(i * 0.8) * 0.02];
    return [[ball(0.021, 8, 5), '#cfae7c', on(x, z, 0.0015), [0, 1.2, 0], [0.75, 0.1, 1.3]]];
  });
  return [
    ...drift(-0.42, -0.02, 0.3, 0.44, 0), ...drift(0.98, -0.12, -0.5, 0.36, 1), ...drift(-1.5, -0.12, 0.9, 0.34, 2), ...husk(-0.92, 0.46, 1), ...husk(-1.34, 0.52, 2), ...husk(0.84, 0.3, 3), ...husk(-0.2, 0.2, 4), ...fallen(-0.34, 0.46, 1.2, 0.5), ...fallen(1.02, 0.62, -0.5, 0.42), ...steps,
    ...many(12, (i) => [[boulder(i, 7, 5, 0.15), ['#f7ece0', '#f4c9b8', '#d9c7b4'][i % 3], on(mix(-2.0, 2.0, luck(i * 3)), mix(-0.2, 0.16, luck(i * 5 + 1)), 0.003), [0, i, 0], [0.013, 0.007, 0.011]]]),
    ...placed(many(5, (i) => [[ball(0.0165, 8, 5), '#ff8a5c', [Math.sin((i / 5) * TAU) * 0.025, 0.008, Math.cos((i / 5) * TAU) * 0.025], [0, (i / 5) * TAU, 0], [0.62, 0.5, 1.7]]]).concat([[ball(0.0165, 8, 5), '#ffa57c', [0, 0.01, 0], [], [1, 0.6, 1]]]), on(-0.1, -0.17, 0), 0.2, 1.2),
    ...many(46, (i) => [dryLeaf(on(mix(-2.1, 1.0, luck(i * 2.3)), mix(0.26, 1.12, luck(i * 4.7 + 1)), 0.008), 0.028 + luck(i) * 0.02, i, ['#b98b58', '#a07448', '#cfa671', '#8f6a45'])]),
  ];
}

function greens() {
  const spots = [[-1.98, 0.02, 0.22], [-1.7, -0.02, 0.17], [-2.06, 0.36, 0.17], [-1.82, 0.3, 0.13]];
  return [
    ...spots.flatMap(([x, z, size], i) => bush(on(x, z, -0.03), size, i * 3 + 1, ['#7ccf52', '#66b948', '#98dd6a'], { tall: 0.95 })), ...many(9, (i) => tuft(on(-2.0 + i * 0.09, 0.56 + luck(i) * 0.24, -0.006), 0.15, i, ['#7ccf52', '#98dd6a', '#66b948'], 6, { sway: 1.4, steps: 4 })),
    ...many(5, (i) => many(5, (k) => [[broadleaf(k * 1.3 + i, { long: 0.13, wide: 0.032, rise: 1.2, drop: 0.7, steps: 5 }), ['#d8486a', '#f0a24a', '#b9385a'][(i + k) % 3], on(-1.96 + i * 0.13, 0.18 + (i % 2) * 0.12, -0.004), [], 1, { sway: 0.8 }]])),
    ...palm(on(-1.86, -0.16, -0.03), { tall: 1.42, leanX: -0.08, leanZ: -0.1, seed: 8, reach: 0.62, fronds: 11, trunk: TRUNK, greens: FROND, wide: 0.052, nuts: 2 }), ...palm(on(1.92, 0.36, -0.03), { tall: 1.5, leanX: 0.12, leanZ: -0.05, seed: 11, reach: 0.62, fronds: 11, trunk: TRUNK, greens: FROND, wide: 0.052, nuts: 2 }),
    ...tuft(on(1.98, 0.6, -0.006), 0.2, 4, ['#7ccf52', '#98dd6a'], 7, { sway: 1.2 }), ...tuft(on(1.72, 0.62, -0.006), 0.13, 2, ['#7ccf52', '#66b948'], 6),
  ];
}

export const shapes = {
  body: () => [
    [terrain(groundAt, toneAt, { wide: 92, deep: 52, lip: (x, z) => (z < shoreAt(x) ? '#5cc3d4' : '#e3c796'), side: (x, z) => (z < shoreAt(x) ? '#2f86b4' : '#c9a97c') }), '#ffffff'],
    ...Object.values(PALMS).flatMap(({ at, ...look }) => palm(at, look)), ...belongings(), ...shoreline(), ...greens(), ...placed(hatchback('#676d7b'), on(1.42, 0.06, 0), 0.62, 0.9),
    ...Object.values(HOLD).map((at) => [ring(0.066, 0.0085, 6, 20), '#8a7b6c', at, [Math.PI / 2, 0, 0]]),
    ...Array.from({ length: 5 }, (_, i) => [pad(0.2 + luck(i) * 0.3, 0.008, 0.012, 0.004), '#d9f6fb', [mix(-1.7, 1.7, luck(i * 3 + 2)), -0.012 + (SHORE + 1.04) * TILT, -1.04], [TILT, 0, 0]]),
  ],
  net: hammock,
  wave: () => {
    const [cols, bow] = [64, (x) => shoreAt(x) - SHORE];
    const line = (out, high, rough) => Array.from({ length: cols + 1 }, (_, i) => {
      const x = mix(-2.2, 2.2, i / cols);
      const edge = clamp((2.2 - Math.abs(x)) * 5);
      return [x, high * edge, bow(x) + out * (0.4 + 0.6 * edge) + (Math.sin(x * 9 + out * 40) * 0.012 + Math.sin(x * 21) * 0.006) * rough];
    });
    return [
      [surface([line(0.05, 0.0, 1), line(0.038, 0.018, 1), line(0.016, 0.03, 0.6)]), FOAM], [surface([line(0.016, 0.03, 0.6), line(-0.01, 0.058, 0.3), line(-0.04, 0.052, 0.2)]), '#c9f3f3'], [surface([line(-0.04, 0.052, 0.2), line(-0.1, 0.022, 0.1), line(-0.17, 0.0, 0)]), '#6fcddb'],
      ...many(34, (i) => {
        const x = mix(-2.05, 2.05, (i + 0.5) / 34);
        return [[ball(0.017, 7, 5), FOAM, [x, 0.052 + luck(i) * 0.006, bow(x) + 0.004 + luck(i + 3) * 0.012], [], [1.9 + luck(i + 6), 0.7, 0.9]]];
      }),
    ];
  },
  lace: () => {
    const line = (out, rough, seed) => Array.from({ length: 81 }, (_, i) => {
      const x = mix(-2.19, 2.19, i / 80);
      return [x, 0, shoreAt(x) - SHORE + out + (Math.sin(x * 7.4 + seed) * 0.022 + Math.sin(x * 15 + seed * 2) * 0.011) * rough];
    });
    return [[surface([line(0.03, 1, 1), line(0.0, 0.8, 1)]), FOAM], [surface([line(-0.03, 0.9, 4), line(-0.045, 0.7, 4)]), '#eefcfd'], [surface([line(-0.085, 0.8, 7), line(-0.094, 0.7, 7)]), '#eefcfd']];
  },
};

export function createBeach(kit, ink, crowded, made) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(made.body, ink));
  const swing = new THREE.Group();
  swing.position.set(...MIDDLE);
  const [across, up] = [new THREE.Vector3().fromArray(HOLD.right).sub(new THREE.Vector3().fromArray(HOLD.left)).normalize(), new THREE.Quaternion()];
  swing.add(new THREE.Mesh(made.net, ink));
  root.add(swing);
  const waves = Array.from({ length: 3 }, (_, i) => {
    const mesh = new THREE.Mesh(made.wave, ink);
    root.add(mesh);
    return { mesh, shift: i / 3 };
  });
  const laces = Array.from({ length: 2 }, (_, i) => {
    const mesh = new THREE.Mesh(made.lace, ink);
    root.add(mesh);
    return { mesh, shift: i / 2 };
  });
  const hound = createHound(ink, { size: 0.86, collar: '#4aa8ff' });
  const home = on(-0.3, 0.8);
  hound.root.position.set(...home);
  hound.root.rotation.y = 0.5;
  root.add(hound.root);
  const bird = new THREE.Group();
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Mesh(dressed([[surface([[[0, 0, 0.022], [side * 0.075, 0.018, 0.016], [side * 0.15, 0, -0.018]], [[0, 0, -0.024], [side * 0.075, 0.016, -0.02], [side * 0.15, 0, -0.03]]]), '#ffffff'], [ball(0.007, 5, 4), '#4a4857', [side * 0.146, 0, -0.024], [], [1.6, 0.4, 0.8]]]), ink);
    bird.add(wing);
    return { wing, side };
  });
  bird.add(new THREE.Mesh(dressed([[ball(0.022, 9, 7), '#ffffff', [0, 0, 0], [], [0.8, 0.8, 1.9]], [ball(0.015, 8, 6), '#ffffff', [0, 0.008, 0.044]], [rod(0.005, 0.022, 5, 0.001).rotateX(Math.PI / 2), '#ffb03a', [0, 0.006, 0.064]]]), ink));
  bird.scale.setScalar(1.5);
  root.add(bird);

  const wake = createWaker(1.4);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 1.2 : time;
    const shown = since > 0 && since < 6;
    const big = shown && !still ? clamp(since * 1.6) * clamp((6 - since) * 0.7) : 0;
    swing.quaternion.copy(up.setFromAxisAngle(across, (still ? 0 : Math.sin(clock * 1.35) * 0.1 * level) + Math.sin(since * 2.6) * 0.42 * (shown && !still ? Math.exp(-since * 0.42) * clamp((6 - since)) : 0)));
    waves.forEach(({ mesh, shift }) => {
      const t = (clock * 0.105 + shift) % 1;
      const crest = Math.sin(clamp(t / 0.92) * Math.PI) ** 0.8;
      const z = mix(-1.02, SHORE - 0.045, smooth(t) * 0.6 + t * 0.4);
      mesh.position.set(0, -0.022 + (SHORE - z) * TILT, z);
      mesh.rotation.x = Math.atan(TILT);
      mesh.scale.set(1, Math.max(0.001, crest * (0.75 + big * 0.9)), Math.max(0.001, clamp(t * 6) * clamp((1 - t) * 9)));
      mesh.visible = t > 0.02 && t < 0.99;
    });
    laces.forEach(({ mesh, shift }) => {
      const t = (clock * 0.21 + shift) % 1;
      const reach = Math.sin(t * Math.PI);
      const z = SHORE - 0.02 + reach * (0.075 + big * 0.035);
      mesh.position.set(0, mix(-0.022, 0.0155, span(reach, 0.1, 0.8)) + 0.004, z);
      mesh.scale.set(1, 1, 0.4 + reach * 0.6);
    });
    const [turn, high] = [clock * 0.36, 1.62 + Math.sin(clock * 0.7) * 0.08];
    bird.position.set(Math.cos(turn) * 1.2 - 0.2, high, -0.62 + Math.sin(turn) * 0.42);
    bird.rotation.set(0, Math.atan2(-Math.sin(turn) * 1.2, Math.cos(turn) * 0.42), 0.16);
    wings.forEach(({ wing, side }) => {
      wing.rotation.z = side * (0.1 + Math.sin(clock * 6.5) * 0.34 * (0.4 + 0.6 * Math.max(0, Math.sin(clock * 0.8))));
    });
    const glad = shown ? clamp(since * 3) * clamp((4.6 - since) * 1.5) : 0;
    hound.root.position.y = home[1] + (still ? 0 : Math.max(0, bounce(since, 2.4, 9)) * 0.16);
    hound.pose({ time: clock, sit: 1 - glad, wag: still ? 0 : 0.3 + glad * 0.8, look: still ? 0.2 : Math.sin(clock * 0.43) * 0.6, nod: -0.06 - glad * 0.16, pant: 0.6 + glad * 0.5 });
  } };
}
