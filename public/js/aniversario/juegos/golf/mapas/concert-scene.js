import {
  box, chaos, drum, HALF, hoop, orb, spun, tubeOf, web,
} from '../../base/model-parts.js';
import {
  BRASS, brass, heartOf, inTurn, pick, round, shiny, STEEL, wood,
} from '../../base/model-trinkets.js';
import { slab, TAU, THREE } from '../../base/table-set.js';
import { CURB, LAWN } from '../golf-grass.js';
import { boundsOf, prism } from '../golf-props.js';
import { bulb, flakes } from '../adornos/bits.js';

const NEON = ['#35e0e6', '#ffb52e', '#7d6bff', '#ff6a3c', '#4de08a'];
const iron = { bin: 'metal', grain: 'brushed' };
const DARK = '#2b2b3d';
const SKINS = ['#f0c8a0', '#c98f62', '#8d5a3a', '#e6b48a', '#a9714a'];
const SHIRTS = ['#e8a33a', '#3f8fd8', '#e4573f', '#4fb58a', '#f4efe4', '#7d6bff', '#3a3a52'];

function fan(put, [x, y], lean, seed, size = 1) {
  const some = chaos(seed * 9 + 4);
  const at = (dx, dy, z) => inTurn([x, y, LAWN], lean, [dx * size, dy * size, z * size]);
  const [skin, shirt] = [pick(SKINS, seed * 3), pick(SHIRTS, seed * 5 + 1)];
  const cloth = { grain: 'cloth' };
  [-1, 1].forEach((side) => {
    put(tubeOf([at(side * 0.03, 0, 0.17), at(side * 0.036, 0, 0.08), at(side * 0.036, 0.008, 0.012)], 0.024 * size, { sides: 7, steps: 4 }), pick(['#31466e', '#3a3a52', '#6a5a48'], seed), [0, 0, 0], cloth);
    put(orb(0.026, 9), '#f4efe4', at(side * 0.036, 0.018, 0.012), { size: [size, size * 1.5, size * 0.7], turn: [0, 0, lean] });
  });
  put(spun('golf fan body', [[0, 0], [0.056, 0], [0.062, 0.05], [0.07, 0.11], [0.062, 0.145], [0.03, 0.165], [0, 0.165]], 18, 0.006), shirt, at(0, 0, 0.14), { size: [size, size * 0.74, size], turn: [0, 0, lean], ...cloth });
  put(orb(0.052, 16), skin, at(0, 0.004, 0.354), { size });
  put(orb(0.056, 16), pick(['#2c1d18', '#5a3a24', '#b57a3c', '#1f1a22'], seed), at(0, -0.009, 0.366), { size: [size, size, size * 0.94], grain: 'hair' });
  const isUp = some() < 0.72;
  [-1, 1].forEach((side) => {
    const line = isUp || side > 0 ? [[0.062, 0, 0.285], [0.1, 0.02, 0.37 + some(-0.02, 0.02)], [0.082 + some(-0.02, 0.03), 0.03, 0.5 + some(-0.03, 0.03)]] : [[0.062, 0, 0.285], [0.1, 0.02, 0.22], [0.07, 0.06, 0.19]];
    put(tubeOf(line.map(([a, b, c]) => at(side * a, b, c)), (part) => (0.021 - part * 0.006) * size, { sides: 7, steps: 7 }), skin, [0, 0, 0]);
    put(orb(0.02, 9), skin, at(side * line[2][0], line[2][1], line[2][2]), { size });
  });
  if (isUp && seed % 3 === 0) put(box(0.036, 0.007, 0.062, 0.006, 0.002), '#9fe8ff', at(0.082, 0.032, 0.545), { size, turn: [0.2, 0, lean], bin: 'glow' });
}
function truss(put, from, to, wide = 0.09) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const way = b.clone().sub(a);
  const long = way.length();
  way.normalize();
  const side = new THREE.Vector3(Math.abs(way.z) > 0.9 ? 1 : 0, 0, Math.abs(way.z) > 0.9 ? 0 : 1);
  side.addScaledVector(way, -side.dot(way)).normalize();
  const other = new THREE.Vector3().crossVectors(way, side);
  const at = (part, i) => a.clone().addScaledVector(way, part * long).addScaledVector(i % 2 ? side : other, (i < 2 ? 1 : -1) * wide * 0.5).toArray();
  for (let i = 0; i < 4; i += 1) put(tubeOf([at(0, i), at(1, i)], 0.009, { sides: 6, steps: 2 }), STEEL, [0, 0, 0], iron);
  const many = Math.max(2, Math.round(long / 0.15));
  for (let k = 0; k < many; k += 1) for (let i = 0; i < 4; i += 1) put(tubeOf([at(k / many, i), at((k + 1) / many, [1, 2, 3, 0][i])], 0.0055, { sides: 5, steps: 2 }), '#b9b6c8', [0, 0, 0], iron);
}
function cabinet(put, [x, y, z], [wide, deep, tall], lean) {
  const at = (dx, dy, dz) => inTurn([x, y, z], lean, [dx, dy, dz]);
  const turn = [0, 0, lean];
  put(box(wide, deep, tall, 0.018, 0.012), DARK, at(0, 0, tall / 2), { turn, grain: 'hide' });
  put(box(wide * 0.9, 0.01, tall * 0.92, 0.01, 0.003), '#1a1a28', at(0, -deep / 2 - 0.001, tall / 2), { turn, grain: 'cloth' });
  const r = Math.min(wide * 0.38, tall * 0.27);
  [[r, 0.34], [r * 0.5, 0.78]].forEach(([own, part]) => {
    put(hoop(Number(own.toFixed(3)), Number((own * 0.11).toFixed(4)), 26), STEEL, at(0, -deep / 2 - 0.008, tall * part), { turn: [HALF, 0, lean, 'ZYX'], ...iron });
    put(speakerCone, '#4b4b66', at(0, -deep / 2 - 0.004, tall * part), { size: own * 0.96, turn: [HALF, 0, lean, 'ZYX'] });
    put(orb(own * 0.3, 14), '#6c6a8c', at(0, -deep / 2 - 0.006, tall * part), { size: [1, 0.5, 1], ...shiny });
  });
}
function mike(put, [x, y], r, tall, lean) {
  put(spun(`golf mike foot ${r}`, [[0, 0], [r, 0], [r, 0.022], [r * 0.9, 0.04], [r * 0.3, 0.05], [0, 0.05]], 34, 0.006), '#3b3b52', [x, y, 0], shiny);
  put(hoop(r * 0.96, 0.007, 34), BRASS, [x, y, 0.024], brass);
  put(drum(0.014, 0.012, tall - 0.04, 12, 0.003), STEEL, [x, y, 0.04 + (tall - 0.04) / 2], iron);
  put(drum(0.021, 0.021, 0.07, 12, 0.004), DARK, [x, y, tall * 0.62], shiny);
  const head = (out, z) => [x + Math.sin(lean) * out, y - Math.cos(lean) * out, z];
  put(tubeOf([head(-0.02, tall), head(0.03, tall + 0.03), head(0.1, tall + 0.085)], (part) => 0.017 + part * 0.009, { sides: 12, steps: 6 }), DARK, [0, 0, 0], shiny);
  put(orb(0.044, 18), '#cfccdc', head(0.13, tall + 0.115), iron);
  put(hoop(0.041, 0.006, 20), BRASS, head(0.118, tall + 0.103), { turn: [HALF - 0.65, 0, lean, 'ZYX'], ...brass });
}
function guitar(put, [x, y], lean, color) {
  const at = (dx, dy, dz) => inTurn([x, y, 0], lean, [dx, dy, dz]);
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.17);
  shape.bezierCurveTo(0.17, -0.19, 0.19, -0.02, 0.12, 0.05);
  shape.bezierCurveTo(0.09, 0.09, 0.14, 0.15, 0.13, 0.2);
  shape.bezierCurveTo(0.08, 0.23, 0.05, 0.16, 0, 0.15);
  shape.bezierCurveTo(-0.05, 0.16, -0.08, 0.23, -0.13, 0.2);
  shape.bezierCurveTo(-0.14, 0.15, -0.09, 0.09, -0.12, 0.05);
  shape.bezierCurveTo(-0.19, -0.02, -0.17, -0.19, 0, -0.17);
  const turn = [1.25, 0, lean, 'ZYX'];
  const up = (long, out) => at(0, long * Math.cos(1.25) - out * Math.sin(1.25), 0.2 + long * Math.sin(1.25) + out * Math.cos(1.25));
  put(slab(shape, 0.045, 0.012, { segments: 2, curve: 8 }), color, up(0, 0), { turn, ...shiny });
  put(box(0.032, 0.42, 0.02, 0.006, 0.005), '#8a5a36', up(0.33, 0.026), { turn, ...wood });
  put(box(0.058, 0.1, 0.018, 0.012, 0.005), '#3a2a20', up(0.57, 0.022), { turn, ...wood });
  [[-0.05], [0.04]].forEach(([long]) => put(box(0.07, 0.024, 0.014, 0.006, 0.004), '#20202e', up(long, 0.028), { turn, ...shiny }));
  put(box(0.08, 0.018, 0.02, 0.004, 0.004), STEEL, up(-0.1, 0.03), { turn, ...iron });
  [-1, 1].forEach((side) => put(tubeOf([at(side * 0.11, -0.08, -0.01), at(side * 0.05, 0.05, 0.16), at(0, 0.12, 0.3)], 0.009, { sides: 6, steps: 4 }), DARK, [0, 0, 0], iron));
}
function drums(put, [x, y], lean) {
  const at = (dx, dy, dz) => inTurn([x, y, 0], lean, [dx, dy, dz]);
  const shell = (spot, r, tall, turn) => {
    put(drum(r, r, tall, 30, 0.006), '#3f8fd8', spot, { turn, ...shiny });
    [-1, 1].forEach((side) => {
      const edge = new THREE.Vector3(0, 0, (side * tall) / 2).applyEuler(new THREE.Euler(...turn));
      const place = spot.map((value, i) => value + edge.toArray()[i]);
      put(hoop(r, 0.01, 30), STEEL, place, { turn, ...iron });
      put(drum(r * 0.97, r * 0.97, 0.004, 30, 0.001), '#fbf7ee', place, { turn });
    });
  };
  shell(at(0, 0, 0.2), 0.19, 0.2, [HALF, 0, lean, 'ZYX']);
  put(heartOf(0.17, 0.006, 0.002), '#e4573f', at(0, -0.106, 0.2), { turn: [HALF, 0, lean, 'ZYX'] });
  [[-0.13, 0.02, 0.45], [0.13, 0.02, 0.45]].forEach((spot) => shell(at(...spot), 0.085, 0.1, [0.25, 0, lean]));
  shell(at(0.3, 0.14, 0.26), 0.13, 0.22, [0, 0, lean]);
  shell(at(-0.3, 0.14, 0.3), 0.1, 0.07, [0, 0, lean]);
  [[-0.38, 0.0, 0.56, 0.13], [0.4, 0, 0.62, 0.15], [-0.42, 0.2, 0.4, 0.1]].forEach(([dx, dy, z, r]) => {
    put(drum(0.008, 0.008, z, 8, 0.002), STEEL, at(dx, dy, z / 2), iron);
    put(spun(`golf cymbal ${r}`, [[0, 0.024], [r * 0.2, 0.02], [r * 0.25, 0.01], [r, 0], [r, -0.003], [0, -0.003]], 34, 0.001), BRASS, at(dx, dy, z), { turn: [0.16, 0.1, 0], ...brass });
  });
  put(drum(0.1, 0.1, 0.04, 20, 0.012), '#e4573f', at(0, 0.36, 0.28), { grain: 'hide' });
  put(drum(0.012, 0.012, 0.27, 8, 0.002), STEEL, at(0, 0.36, 0.13), iron);
}
function tower(put, glow, [x, y], lean, seed, tall = 1.5) {
  const at = (dx, dy, dz) => inTurn([x, y, 0], lean, [dx, dy, dz]);
  put(box(0.28, 0.28, 0.05, 0.02, 0.012), DARK, [x, y, 0.005], { turn: [0, 0, lean], ...iron });
  truss(put, at(0, 0, 0.02), at(0, 0, tall), 0.13);
  [-0.16, 0.16].forEach((dx, i) => {
    const color = pick(NEON, seed + i);
    const turn = [HALF - 0.62, 0, lean + dx * 2, 'ZYX'];
    put(drum(0.062, 0.075, 0.15, 20, 0.01), DARK, at(dx, -0.07, tall - 0.06), { turn, ...shiny });
    put(drum(0.062, 0.062, 0.01, 20, 0.002), color, at(dx, -0.07 - 0.062, tall - 0.103), { turn, bin: 'glow' });
    glow(...at(dx, -0.15, tall - 0.1), 0.3, color, 0.5);
    glow(...at(dx * 3, -0.95, 0.012), 0.62, color, 0.3);
  });
}

const speakerCone = web('golf speaker cone', [26, 5], (u, v) => [Math.cos(u * TAU) * v, Math.sin(u * TAU) * v, v < 0.35 ? 0.12 * (1 - (v / 0.35) ** 2) : 0.32 * (v - 0.35)], { isRound: true });
const GATES = ['#ff5b3c', '#35e0e6', '#ffc02e'];
export default {
  soil: 'floor',
  turf: '#5a68d6',
  light: { sky: [0.32, 0.32, 0.45], sun: [0.44, 0.43, 0.54] },
  gleam: 0.7,
  signGlow: 0.35,
  sign: { boards: ['#2c2c44', '#33334e', '#2f2f49', '#363653'], seam: '12, 12, 26', line: '#ffb52e', ink: '#fdf6e6', par: '#54e2e6', heart: '#f0493f', knob: '#ffb52e', post: '#55556e', back: '#3b3b55' },
  arrow: '#a9b6ff',
  room: 0.44,
  tall: 1.3,
  many: { litter: 0.34, bush: 1.5 },
  near(put, {
    find, index, turn, some, glow,
  }) {
    find(0.5, (x, y) => drums(put, [x, y], turn), { from: -5, to: 5, low: 0.4, high: 3, tall: 0.6, close: 1.6, isSeen: true });
    find(0.22, (x, y) => guitar(put, [x, y], turn + some(-0.3, 0.3), pick(['#ffb52e', '#35b6c0', '#e4573f'], index)), { close: 0.8, tall: 0.6 });
    find(0.14, (x, y) => mike(put, [x, y], 0.1, 0.5, turn), { close: 0.7, tall: 0.5 });
    [[-6.4, -4], [4, 6.4]].forEach(([from, to], i) => find(0.24, (x, y) => tower(put, glow, [x, y], turn, index + i), { from, to, low: 0.2, high: 3, tall: 1.4, isSeen: true }));
    for (let i = 0; i < 2; i += 1) find(0.26, (x, y) => {
      const lean = turn + some(-0.3, 0.3);
      put(box(0.42, 0.27, 0.24, 0.014, 0.01), '#4a4a66', [x, y, 0.1], { turn: [0, 0, lean], ...iron });
      [0.02, 0.17].forEach((z) => put(box(0.43, 0.28, 0.014, 0.014, 0.004), STEEL, [x, y, z + 0.03], { turn: [0, 0, lean], ...iron }));
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => put(orb(0.018, 8), STEEL, inTurn([x, y, 0.215], lean, [a * 0.2, b * 0.125, 0]), iron)));
    }, { close: 1, tall: 0.2 });
  },
  big(put, [x, y], size, seed, { glow, turn, some }) {
    if (seed % 3 === 0) {
      cabinet(put, [x, y, LAWN], [0.46, 0.34, 0.56], turn);
      cabinet(put, [x + 0.01, y, 0.54], [0.4, 0.3, 0.42], turn + 0.05);
      return;
    }
    if (seed % 3 === 1) tower(put, glow, [x, y], turn + some(-0.3, 0.3), seed, 1.05 + size * 0.3);
    else for (let i = 0; i < 4; i += 1) fan(put, [x + (i % 2 - 0.5) * 0.32, y + (Math.floor(i / 2) - 0.5) * 0.28], some(-0.4, 0.4) + turn, seed + i * 7);
  },
  bush(put, [x, y], size, seed, { turn, some }) {
    fan(put, [x, y], turn + some(-0.7, 0.7), seed, 1.05);
    if (size > 0.24) fan(put, [x + size * 0.62 * Math.cos(turn), y + size * 0.62 * Math.sin(turn)], turn + some(-0.7, 0.7), seed + 11, 0.98);
  },
  litter(put, [x, y], kind, i, { some }) {
    if (kind < 0.86) {
      put(box(0.045, 0.026, 0.003, 0.002, 0.001), pick(['#ffb52e', '#35e0e6', '#ff6a3c', '#8f82ff', '#f6f0e2', '#4de08a'], i), [x, y, LAWN + 0.004], { turn: [some(-0.1, 0.1), some(-0.1, 0.1), some(0, TAU)], bin: 'gloss' });
      return;
    }
    const lean = some(0, TAU);
    put(tubeOf(Array.from({ length: 7 }, (_, k) => inTurn([x, y, LAWN + 0.008], lean, [(k - 3) * 0.07, Math.sin(k * 1.4 + i) * 0.05, 0])), 0.009, { sides: 6, steps: 22 }), '#15151f', [0, 0, 0], shiny);
  },
  edge(put, [x, y], i, { spot, ground, glow }) {
    const out = -CURB.wide * 0.5 - 0.025;
    const z = ground.height(spot.x, spot.y) + CURB.tall + 0.003;
    const color = pick(['#35e0e6', '#35e0e6', '#35e0e6', '#35e0e6', '#35e0e6', '#35e0e6', '#ffb52e', '#ffb52e', '#ffb52e', '#ffb52e', '#ffb52e', '#ffb52e'], i);
    put(box(0.096, 0.016, 0.01, 0.004, 0.002), color, [x + spot.nx * out, y + spot.ny * out, z], { turn: [0, 0, Math.atan2(spot.ny, spot.nx) + HALF], bin: 'glow' });
    if (i % 2) glow(x + spot.nx * out, y + spot.ny * out, z + 0.012, 0.19, color, 0.3);
  },
  blocks: {
    speaker(put, block) {
      const { left, right, low, high, y } = boundsOf(block.spots);
      const [from, to] = [Math.max(left, -1.44), Math.min(right, 1.44)];
      const own = (to - from) / 4;
      const deep = high - low;
      for (let i = 0; i < 4; i += 1) {
        cabinet(put, [from + (i + 0.5) * own, y, -0.01], [own - 0.012, deep - 0.01, 0.3], 0);
        put(hoop(0.11, 0.012, 24), STEEL, [from + (i + 0.5) * own, y + 0.02, 0.294], iron);
        put(speakerCone, '#4b4b66', [from + (i + 0.5) * own, y + 0.02, 0.292], { size: [0.106, 0.106, 0.06] });
      }
      put(box(to - from, 0.014, 0.012, 0.004, 0.003), '#ffb52e', [(from + to) / 2, low - 0.006, 0.305], { bin: 'glow' });
    },
    saddle(put, block) {
      const { x, y, wide, deep } = boundsOf(block.spots);
      put(prism(block.spots, 0.13, 0.016), '#6d4630', [0, 0, 0.05], wood);
      put(box(wide * 0.9, 0.03, 0.05, 0.01, 0.008), '#fbf4e2', [x, y - deep * 0.18, 0.13], shiny);
      for (let i = 0; i < 6; i += 1) put(orb(0.022, 12), '#fbf4e2', [x + (i - 2.5) * 0.14, y + deep * 0.22, 0.12], shiny);
    },
  },
  rounds: {
    mike: (put, { at, r }, { turn }) => mike(put, at, r, 0.62, turn),
    label(put, { at: [x, y], r }) {
      put(drum(r, r, 0.1, 54, 0.014), '#e4573f', [x, y, 0.04], shiny);
      put(hoop(r * 0.9, 0.007, 54), '#ffdc9a', [x, y, 0.091], brass);
      put(heartOf(0.3, 0.014, 0.005), '#fff3df', [x, y + 0.01, 0.097], shiny);
      put(drum(0.034, 0.03, 0.09, 20, 0.008), STEEL, [x, y, 0.13], iron);
    },
  },
  bumpers: {
    knob(put, { r }, i) {
      put(drum(r, r, 0.03, 40, 0.008), '#22222f', [0, 0, 0.012], shiny);
      put(spun(`golf amp knob ${r}`, [[0, 0.15], [r * 0.62, 0.15], [r * 0.7, 0.14], [r * 0.74, 0.07], [r * 0.95, 0.05], [r * 0.95, 0.02], [0, 0.02]], 40, 0.006), '#3b3b52', [0, 0, 0], shiny);
      round(20, (angle) => put(box(0.018, 0.01, 0.06, 0.003, 0.003), '#55556e', [Math.cos(angle) * r * 0.74, Math.sin(angle) * r * 0.74, 0.1], { turn: [0, 0, angle] }));
      put(box(r * 0.5, 0.018, 0.012, 0.004, 0.003), '#ffb52e', [Math.cos(0.9 + i) * r * 0.36, Math.sin(0.9 + i) * r * 0.36, 0.152], { turn: [0, 0, 0.9 + i], bin: 'glow' });
      round(9, (angle) => put(orb(0.009, 7), '#35e0e6', [Math.cos(angle) * r * 0.87, Math.sin(angle) * r * 0.87, 0.052], { bin: 'glow' }));
    },
    woofer(put, { r }, i) {
      put(drum(r, r, 0.07, 46, 0.012), DARK, [0, 0, 0.03], shiny);
      put(hoop(r * 0.9, r * 0.09, 46), STEEL, [0, 0, 0.07], iron);
      put(web('golf woofer cone', [40, 6], (u, v) => [Math.cos(u * TAU) * v, Math.sin(u * TAU) * v, v < 0.36 ? 0.2 * (1 - (v / 0.36) ** 2) : 0.24 * (v - 0.36)], { isRound: true, tone: (u, v) => (Math.round(v * 6) === 4 ? [1.5, 1.5, 1.6] : [1, 1, 1]) }), '#5a5a7c', [0, 0, 0.062], { size: [r * 0.84, r * 0.84, r] });
      put(orb(r * 0.27, 20), pick(['#ffb52e', '#35e0e6', '#ff6a3c'], i), [0, 0, 0.07], { size: [1, 1, 0.66], bin: 'glow' });
      round(8, (angle) => put(orb(0.011, 8), '#22222f', [Math.cos(angle) * r * 0.9, Math.sin(angle) * r * 0.9, 0.086], shiny));
    },
  },
  rides: {
    laser({
      kit, root, updates, halo,
    }, mover) {
      const { from, to, hue } = mover;
      const color = GATES[hue];
      const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
      kit.part(root, (put) => [[from, 1], [to, -1]].forEach(([[x, y], way]) => {
        put(box(0.1, 0.13, 0.2, 0.016, 0.01), DARK, [x - way * 0.005, y, 0.13], shiny);
        put(box(0.11, 0.14, 0.02, 0.016, 0.006), color, [x - way * 0.005, y, 0.235], { bin: 'glow' });
        [0.045, 0.085].forEach((z) => put(drum(0.016, 0.016, 0.02, 14, 0.003), color, [x + way * 0.05, y, z + 0.02], { turn: [0, HALF, 0], bin: 'glow' }));
      }));
      const beam = kit.group(root, { at: [(from[0] + to[0]) / 2, from[1], 0] });
      kit.part(beam, (put) => [0.065, 0.105].forEach((z) => put(tubeOf([[-long / 2 + 0.05, 0, z], [long / 2 - 0.05, 0, z]], 0.0085, { sides: 8, steps: 2 }), color, [0, 0, 0], { bin: 'glow' })));
      halo(beam, Array.from({ length: 9 }, (_, i) => [((i + 0.5) / 9 - 0.5) * long, 0, 0.012, 0.3, color, 0.34]));
      updates.push((time) => { beam.visible = mover.liftAt(time) < 0.5; });
    },
  },
  discs: {
    vinyl({ kit, root, updates }, { at: [x, y], r, spin }) {
      const disc = kit.group(root, { at: [x, y, 0] });
      kit.part(disc, (put) => {
        put(web('golf vinyl', [96, 62], (u, v) => {
          const reach = r * (0.22 + 0.78 * v);
          const groove = v > 0.1 && v < 0.96 && Math.round(v * 62) % 2 ? 0.0012 : 0;
          return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, v > 0.995 ? -0.004 : 0.0035 - groove];
        }, { isRound: true, tone: (u, v) => { const ring = [16, 31, 46].some((k) => Math.abs(Math.round(v * 62) - k) < 1) ? 0.55 : 1; const shine = 1 + 0.9 * Math.max(0, Math.cos(u * TAU * 2)) ** 14; return [ring * shine, ring * shine, ring * shine]; } }), '#26263a', [0, 0, 0]);
      });
      kit.part(root, (put) => {
        put(hoop(r + 0.02, 0.012, 90), '#35e0e6', [x, y, 0.002], { bin: 'glow' });
      });
      updates.push((time) => { disc.rotation.z = spin * time; });
    },
  },
  more(ctx) {
    const { kit, root, ground, glow } = ctx;
    const { hole } = ground;
    if (hole.id === 'guitar') kit.part(root, (put) => {
      [-2.3, -1.85, -1.42, -1.01, -0.62].forEach((y) => put(box(0.82, 0.022, 0.004, 0.003, 0.001), '#cfd3ff', [0, y, 0.001], { grain: 'plain' }));
      [-2.07, -1.63, -1.2].forEach((y) => put(drum(0.05, 0.05, 0.004, 24, 0.001), '#ffdf9a', [0, y, 0.001]));
      [0.42, 0.47].forEach((r, i) => put(hoop(r, 0.008, 60), i ? '#ffdf9a' : '#35e0e6', [...hole.cup, 0], { size: [1, 1, 0.4] }));
      [-1, 1].forEach((side) => [-2.86, -2.58, -2.3].forEach((y) => {
        put(drum(0.016, 0.016, 0.12, 10, 0.003), STEEL, [side * 0.6, y, 0.05], { turn: [0, HALF, 0], ...iron });
        put(orb(0.05, 14), '#fbf4e2', [side * 0.69, y, 0.05], { size: [0.5, 1, 1], ...shiny });
      }));
    });
    if (hole.id === 'catwalk') kit.part(root, (put) => {
      for (let k = 0; k < 9; k += 1) [-1, 1].forEach((side) => {
        const y = -2.7 + k * 0.44;
        bulb(put, glow, [side * 0.55, y, ground.height(side * 0.55, y) + 0.004], '#ffdf9a', { size: 0.016, halo: 0.13, force: 0.4 });
      });
    });
    flakes(ctx, { count: 90, size: 0.055, fall: 0.34, sway: 0.24, high: 2.4, isSquare: true, colors: ['#ffb52e', '#35e0e6', '#ff6a3c', '#9a8dff', '#fff3df'] });
  },
};
