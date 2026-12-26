import {
  box, cap, chaos, cone, drum, HALF, hoop, once, orb, pale, spun, tint, tube, tubeOf, web,
} from './culprit-parts.js';
import { slab, TAU, THREE } from '../base/table-set.js';

export const WOODS = {
  light: '#dba873', warm: '#bd7b4d', dark: '#80492f', red: '#97402e', pale: '#ecc99b',
};
export const GREENS = ['#4f9a4a', '#6fb556', '#2f7a4c', '#8cc563'];
export const BRASS = '#ffd27a';
export const STEEL = '#e6e3ec';
export const IRON = '#4a4456';
export const [wood, cloth, knit, marble, stone, straw, felt, linen] = ['wood', 'cloth', 'knit', 'marble', 'stone', 'straw', 'felt', 'linen'].map((grain) => ({ grain }));
export const brass = { bin: 'metal', grain: 'brushed' };
export const shiny = { bin: 'gloss' };
export const pick = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];
export const round = (count, act, from = 0) => { for (let i = 0; i < count; i += 1) act(from + (i / count) * TAU, i); };
export const inTurn = (point, lean, [x, y, z]) => [point[0] + x * Math.cos(lean) - y * Math.sin(lean), point[1] + x * Math.sin(lean) + y * Math.cos(lean), point[2] + z];

function heartLine(wide) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 34);
  shape.bezierCurveTo(-28, 13, -40, -1, -40, -16);
  shape.bezierCurveTo(-40, -29, -31, -37, -20, -37);
  shape.bezierCurveTo(-11, -37, -4, -32, 0, -24);
  shape.bezierCurveTo(4, -32, 11, -37, 20, -37);
  shape.bezierCurveTo(31, -37, 40, -29, 40, -16);
  shape.bezierCurveTo(40, -1, 28, 13, 0, 34);
  const scale = wide / 80;
  return new THREE.Shape(shape.getPoints(wide < 0.07 ? 3 : 4).map(({ x, y }) => new THREE.Vector2(-x * scale, -y * scale)));
}
export const heartOf = (wide, thick = 0.01, bevel = 0.004) => once(`heart ${wide} ${thick} ${bevel}`, () => slab(heartLine(wide), thick, bevel, { segments: wide < 0.09 ? 1 : 2, curve: 1 }));
export const heartPrint = (wide) => once(`print ${wide}`, () => new THREE.ShapeGeometry(heartLine(wide)));
export const leafOf = (droop = 0.3, broad = 0.3, fold = 0.3, fine = true) => web(`leaf ${droop} ${broad} ${fold} ${fine}`, fine ? [4, 6] : [2, 3], (u, v) => {
  const across = u * 2 - 1;
  const wide = broad * Math.sin(Math.PI * v ** 0.72) ** 0.9;
  return [v, across * wide, -droop * v * v + Math.abs(across) * wide * fold];
}, { map: [0.5, 1] });
export function leaf(put, at, turn, size, color, { droop, broad, fold } = {}) {
  put(leafOf(droop, broad, fold, size > 0.11), color, at, { turn, size, grain: 'leaf' });
}
export function stud(put, at, radius = 0.012, options = {}) {
  put(orb(radius), BRASS, at, { size: [1, 1, 0.6], ...brass, ...options });
}
export function book(put, [x, y, z], color, { tall = 0.17, deep = 0.14, thick = 0.05, turn = [0, 0, 0], isFlat = false } = {}) {
  const cover = { turn, grain: 'cloth' };
  const at = (dx, dy, dz) => {
    const spot = new THREE.Vector3(dx, dy, dz).applyEuler(new THREE.Euler(...turn));
    return [x + spot.x, y + spot.y, z + spot.z];
  };
  if (isFlat) {
    [-1, 1].forEach((side) => put(box(tall, deep, 0.007, 0.006, 0.003), color, at(0, 0, side * (thick / 2 - 0.0035)), cover));
    put(box(tall, 0.008, thick, 0.004, 0.003), color, at(0, -deep / 2 + 0.002, 0), cover);
    put(box(tall - 0.014, deep - 0.012, thick - 0.012, 0.003, 0.001), '#fbf1dc', at(0, 0.003, 0), { turn, grain: 'straw' });
    [-0.3, 0.3].forEach((part) => put(box(0.008, 0.004, thick, 0.001, 0.001), BRASS, at(part * tall, -deep / 2 - 0.002, 0), { turn, bin: 'metal' }));
    return;
  }
  [-1, 1].forEach((side) => put(box(0.007, deep, tall, 0.003, 0.003), color, at(side * (thick / 2 - 0.0035), 0, tall / 2), cover));
  put(box(thick, 0.012, tall, 0.005, 0.003), color, at(0, -deep / 2 + 0.003, tall / 2), cover);
  put(box(thick - 0.012, deep - 0.016, tall - 0.014, 0.002, 0.001), '#fbf1dc', at(0, 0.002, tall / 2 - 0.002), { turn, grain: 'straw' });
  [0.2, 0.8].forEach((part) => put(box(thick + 0.002, 0.004, 0.008, 0.001, 0.001), BRASS, at(0, -deep / 2 - 0.004, tall * part), { turn, bin: 'metal' }));
}
export function openBook(put, at, lean, size = 1) {
  const page = web('open page', [8, 6], (u, v) => [u * 0.13, (v - 0.5) * 0.18, 0.004 + 0.022 * Math.sin(Math.PI * u ** 0.6) * (1 - u * 0.35)], { map: [1, 1] });
  put(box(0.29, 0.2, 0.012, 0.01, 0.004), '#a83a5e', at, { turn: [0, 0, lean], size, grain: 'hide' });
  [1, -1].forEach((side) => put(page, '#fffaf0', inTurn(at, lean, [0, 0, 0.006 * size]), { turn: [0, 0, lean], size: [side * size, size, size] }));
  for (let i = 0; i < 6; i += 1) {
    [-1, 1].forEach((side) => put(box(i === 5 ? 0.05 : 0.085, 0.004, 0.002, 0.001, 0.001), '#a08a94', inTurn(at, lean, [side * 0.066 * size, (0.06 - i * 0.022) * size, 0.03 * size]), { turn: [0, side * 0.06, lean], size }));
  }
  put(box(0.012, 0.16, 0.003, 0.002, 0.001), '#e0407f', inTurn(at, lean, [0.012 * size, -0.05 * size, 0.03 * size]), { turn: [0, 0, lean], size });
}
export function flower(put, [x, y, z], color, size = 0.05, { petals = 6, lean = [0, 0], heart = '#ffc93f' } = {}) {
  const petal = web('petal', [2, 4], (u, v) => {
    const across = u * 2 - 1;
    return [0.16 + v * 0.84, across * 0.36 * Math.sin(Math.PI * (0.16 + v * 0.8)) ** 0.7, 0.3 * v - 0.36 * v ** 3 - across * across * -0.1];
  });
  const base = new THREE.Euler(lean[0], lean[1], 0);
  round(petals, (angle, i) => {
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(base).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, angle))));
    put(petal, i % 2 ? color : pale(color, 0.16), [x, y, z], { turn: [turn.x, turn.y, turn.z], size });
  });
  put(orb(0.3, 9), heart, [x + Math.sin(lean[1]) * size * 0.1, y - Math.sin(lean[0]) * size * 0.1, z + size * 0.12], { size: [size, size, size * 0.7], grain: 'crumb' });
}
export function rose(put, [x, y, z], color, size = 0.05) {
  put(orb(0.6, 10), tint(color, 0.18), [x, y, z], { size: [size, size, size * 0.8] });
  const curl = web('rose petal', [6, 3], (u, v) => {
    const angle = (u - 0.5) * 2.3;
    const out = Math.sin(u * Math.PI) ** 0.5;
    const reach = 0.42 + v * 0.34 + (v > 0.7 ? 0.26 * out : 0);
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, -0.3 + Math.min(v, 0.7) * 1.1 * (0.7 + out * 0.3)];
  }, { tone: (u, v) => (v > 0.7 ? [1.12, 1.12, 1.12] : [0.62, 0.5, 0.55]) });
  [[5, 1.1, 0], [4, 0.76, 0.2], [3, 0.46, 0.42]].forEach(([count, wide, rise], ring) => round(count, (angle) => put(curl, pale(color, ring * 0.04), [x, y, z + rise * size], { turn: [0, 0.16 - ring * 0.1, angle, 'ZYX'], size: [wide * size, wide * size, size * 0.8] }), ring * 0.7));
}
export function plate(put, [x, y, z], food, line = '#e8679f', size = 1) {
  put(spun('plate', [[0, 0], [0.09, 0], [0.15, 0.018], [0.155, 0.024], [0.147, 0.026], [0.092, 0.011], [0, 0.011]], 30, 0.003), '#ffffff', [x, y, z], { size });
  put(hoop(0.137, 0.0032, 34), line, [x, y, z + 0.0225 * size], { size });
  FOODS[food]?.(put, [x, y, z + 0.011 * size], size);
}
const FOODS = {
  cake(put, [x, y, z]) {
    const slice = once('cake slice', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.075, 0);
      shape.lineTo(0.06, -0.05);
      shape.quadraticCurveTo(0.076, 0, 0.06, 0.05);
      shape.closePath();
      return slab(shape, 0.016, 0.003, { segments: 1, curve: 4 });
    });
    ['#f7c98a', '#ff9ecb', '#f7c98a', '#fff7fa'].forEach((color, i) => put(slice, color, [x, y, z + 0.012 + i * 0.021], { grain: i % 2 ? 'plain' : 'crumb' }));
    berry(put, [x + 0.03, y, z + 0.1], 0.02);
  },
  cookies(put, [x, y, z]) {
    [[-0.035, -0.02, 0], [0.036, -0.026, 0], [0.002, 0.036, 0], [0, 0, 0.018]].forEach(([dx, dy, dz], k) => {
      put(drum(0.036, 0.034, 0.018, 16, 0.006), '#d79a57', [x + dx, y + dy, z + 0.01 + dz], { grain: 'crumb' });
      for (let i = 0; i < 5; i += 1) put(orb(0.006), '#5a3020', [x + dx + Math.cos(i * 2.4 + k) * 0.02 * (i ? 1 : 0), y + dy + Math.sin(i * 2.4 + k) * 0.02 * (i ? 1 : 0), z + 0.02 + dz]);
    });
  },
  pasta(put, [x, y, z]) {
    for (let i = 0; i < 9; i += 1) {
      const [turn, wide] = [i * 1.1, 0.03 + (i % 3) * 0.014];
      put(tube(`noodle ${i % 3}`, Array.from({ length: 9 }, (_, k) => [Math.cos(k * 0.8) * (0.03 + (i % 3) * 0.014), Math.sin(k * 0.8) * (0.03 + (i % 3) * 0.012), Math.sin(k * 1.7) * 0.006]), 0.0055, { sides: 4, steps: 16 }), i % 2 ? '#f4cf6d' : '#eebd52', [x + Math.cos(turn) * (0.05 - wide) * 0.4, y + Math.sin(turn) * 0.01, z + 0.008 + i * 0.0032], { turn: [0, 0, turn] });
    }
    put(orb(0.032, 12), '#d9432f', [x, y, z + 0.034], { size: [1, 1, 0.5], grain: 'crumb' });
    [[0.012, 0.006], [-0.012, 0.004]].forEach(([dx, dy], i) => leaf(put, [x + dx, y + dy, z + 0.05], [0, -0.2, i * 3.1 + 0.4], 0.03, '#3f9a45'));
  },
  egg(put, [x, y, z]) {
    put(web('egg white', [18, 4], (u, v) => {
      const reach = v * (0.062 + 0.012 * Math.sin(u * TAU * 3) + 0.007 * Math.sin(u * TAU * 5 + 1));
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 0.009 * (1 - v ** 3)];
    }, { isRound: true }), '#ffffff', [x, y, z + 0.002], shiny);
    put(orb(0.026, 14), '#ffb52e', [x + 0.006, y + 0.004, z + 0.009], { size: [1, 1, 0.62], ...shiny });
  },
  salad(put, [x, y, z]) {
    const some = chaos(7);
    for (let i = 0; i < 16; i += 1) leaf(put, [x + Math.cos(i * 2.4) * 0.03, y + Math.sin(i * 2.4) * 0.03, z + 0.012 + some(0, 0.02)], [some(-0.3, 0.3), -0.5, i * 2.4], some(0.045, 0.065), pick(['#7cc24d', '#5dab43', '#a6d86a'], i), { broad: 0.45, droop: 0.6 });
    [[0.03, 0.02], [-0.03, 0.028], [0.004, -0.034]].forEach(([dx, dy]) => put(orb(0.016, 10), '#e63d36', [x + dx, y + dy, z + 0.036], shiny));
  },
};
export function berry(put, [x, y, z], size) {
  put(web('berry', [14, 9], (u, v) => {
    const reach = Math.sin(Math.PI * v ** 0.72) * (0.86 + 0.14 * v);
    return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 1.2 - v * 2.3 + (v < 0.1 ? -0.1 : 0)];
  }, { isRound: true, tone: (u, v) => ((Math.round(u * 14) + Math.round(v * 9)) % 3 === 0 && v > 0.2 && v < 0.9 ? [1, 0.95, 0.5] : [1, 1, 1]) }), '#e2183e', [x, y, z], { size, turn: [Math.PI, 0, 0] });
  round(5, (angle) => leaf(put, [x, y, z + size * 1.05], [0, 0.25, angle], size * 0.9, '#5aa63f', { broad: 0.3 }));
}
export function apple(put, [x, y, z], color, size = 0.05) {
  put(web('apple', [14, 9], (u, v) => {
    const angle = v * Math.PI;
    const reach = Math.sin(angle) * (1 + 0.04 * Math.cos(u * TAU * 5) * v);
    return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, Math.cos(angle) * 0.9 - 0.3 * Math.exp(-((v / 0.16) ** 2)) + 0.12 * Math.exp(-(((1 - v) / 0.1) ** 2))];
  }, { isRound: true }), color, [x, y, z], { size, ...shiny });
  put(tube('stem', [[0, 0, 0], [0.02, 0, 0.1], [0.07, 0, 0.2]], 0.022, { sides: 5, steps: 3 }), '#6b4427', [x, y, z + size * 0.55], { size: size * 2.6 });
  leaf(put, [x + size * 0.1, y, z + size * 0.85], [0, -0.15, 0.6], size * 1.1, '#5aa63f');
}
export function cup(put, [x, y, z], color = '#fff7ee', drink = '#7a4326', lean = 0) {
  put(spun('saucer', [[0, 0], [0.05, 0], [0.085, 0.014], [0.082, 0.019], [0.046, 0.008], [0, 0.008]], 24, 0.002), color, [x, y, z]);
  put(spun('cup', [[0, 0], [0.032, 0], [0.036, 0.008], [0.056, 0.04], [0.06, 0.08], [0.0545, 0.08], [0.05, 0.044], [0, 0.03]], 24, 0.003), color, [x, y, z + 0.009]);
  put(drum(0.0535, 0.0535, 0.004, 22, 0), drink, [x, y, z + 0.079], shiny);
  put(tube('cup ear', [[0, 0, 0.026], [0.034, 0, 0.024], [0.04, 0, -0.004], [0.026, 0, -0.026], [0, 0, -0.022]], 0.0075, { sides: 6, steps: 12 }), color, inTurn([x, y, z + 0.055], lean, [0.054, 0, 0]), { turn: [0, 0, lean] });
  put(hoop(0.0585, 0.0022, 24), '#e8679f', [x, y, z + 0.083]);
  put(web('foam', [14, 3], (u, v) => [Math.cos(u * TAU) * v * (0.5 + 0.12 * Math.cos(u * TAU * 2)), Math.sin(u * TAU) * v * 0.5, 0.08 * (1 - v)], { isRound: true }), '#ffe9cf', [x - 0.004, y + 0.004, z + 0.081], { size: [0.05, 0.05, 0.03] });
}
export function wine(put, [x, y, z], color = '#c22350') {
  put(spun('wine', [[0, 0], [0.042, 0], [0.042, 0.004], [0.008, 0.012], [0.006, 0.075], [0.03, 0.095], [0.048, 0.13], [0.043, 0.185], [0.04, 0.185], [0.044, 0.13], [0.026, 0.1], [0, 0.095]], 22, 0.002), '#f3e9f2', [x, y, z], shiny);
  put(spun('sip', [[0, 0.1], [0.024, 0.102], [0.0415, 0.128], [0.0425, 0.138], [0, 0.138]], 20, 0.002), color, [x, y, z], shiny);
}
export function vase(put, [x, y, z], seed, size = 1) {
  const colors = pick([['#ff6fb1', '#ffd15c', '#ff8f7a'], ['#b58af0', '#ffffff', '#ff9ecb'], ['#ff5f6d', '#ffb0c8', '#fff1a8']], seed);
  put(spun('vase', [[0, 0], [0.034, 0], [0.056, 0.035], [0.052, 0.075], [0.026, 0.108], [0.028, 0.12], [0.038, 0.13], [0.034, 0.13], [0.022, 0.116], [0, 0.11]], 24, 0.004), pick(['#c9e4ea', '#f7d9e6', '#8fb8d8'], seed), [x, y, z], { size, ...shiny });
  put(hoop(0.0555, 0.003, 24), '#ffffff', [x, y, z + 0.05 * size], { size });
  for (let i = 0; i < 5; i += 1) {
    const angle = i * 2.5 + seed;
    const reach = i ? 0.052 : 0;
    const top = [x + Math.cos(angle) * reach * size, y + Math.sin(angle) * reach * size, z + (0.205 - (i ? 0.02 : 0)) * size];
    put(tubeOf([[x, y, z + 0.1 * size], [x + Math.cos(angle) * reach * 0.4 * size, y + Math.sin(angle) * reach * 0.4 * size, z + 0.16 * size], top], 0.0036 * size, { sides: 4, steps: 4 }), '#5a9a4a');
    flower(put, top, colors[i % 3], 0.036 * size, { petals: 6, lean: [-Math.sin(angle) * (i ? 0.6 : 0), Math.cos(angle) * (i ? 0.6 : 0)] });
    leaf(put, [x, y, z + 0.135 * size], [0, -0.5, angle + 0.7], 0.07 * size, GREENS[i % 4]);
  }
}
export function candle(put, [x, y, z], tall = 0.13, radius = 0.022, color = '#fffaf0') {
  put(drum(radius, radius * 0.95, tall, 14, 0.005), color, [x, y, z + tall / 2]);
  round(3, (angle, i) => put(orb(radius * 0.32, 7), color, [x + Math.cos(angle) * radius * 0.96, y + Math.sin(angle) * radius * 0.96, z + tall * (0.86 - i * 0.12)], { size: [1, 1, 2.4] }), radius * 90);
  put(drum(0.0018, 0.0018, 0.014, 5), '#3a2a2a', [x, y, z + tall + 0.006]);
  flame(put, [x, y, z + tall + 0.01], 0.05);
}
export function flame(put, [x, y, z], tall, lean = 0, colors = ['#ff9a2e', '#ffe27a']) {
  const tongue = web('flame', [8, 7], (u, v) => {
    const reach = 0.29 * Math.sin(Math.PI * v ** 0.55) ** 0.9 * (1 - v * 0.35);
    return [Math.cos(u * TAU) * reach + 0.12 * Math.sin(v * 3.4) * v, Math.sin(u * TAU) * reach, v];
  }, { isRound: true });
  put(tongue, colors[0], [x, y, z], { size: tall, turn: [0, 0, lean], ...shiny });
  put(tongue, colors[1], [x + 0.03 * tall * Math.sin(lean), y - 0.12 * tall, z - 0.01 * tall], { size: tall * 0.62, turn: [0, 0, lean + 0.6], ...shiny });
}
export function bottle(put, [x, y, z], color, tall = 0.24, label = '#fff3dc') {
  put(spun('bottle', [[0, 0], [0.036, 0], [0.038, 0.01], [0.038, 0.13], [0.014, 0.17], [0.013, 0.215], [0.017, 0.218], [0.017, 0.228], [0, 0.228]], 18, 0.004), color, [x, y, z], { size: tall / 0.24, ...shiny });
  put(drum(0.0388, 0.0388, 0.055, 18, 0.001), label, [x, y, z + tall * 0.33], { size: tall / 0.24 });
  put(drum(0.012, 0.014, 0.022, 9, 0.002), '#c99a66', [x, y, z + tall * 0.985], { size: tall / 0.24 });
}
export function bow(put, at, color, size = 0.05, turn = [0, 0, 0]) {
  const wing = web('bow wing', [10, 8], (u, v) => {
    const reach = Math.sin(Math.PI * Math.min(1, v * 1.02) ** 0.62);
    const angle = u * TAU;
    return [v * 1.05, Math.cos(angle) * 0.44 * (0.24 + reach * 0.76) * (v > 0.98 ? 0.4 : 1), Math.sin(angle) * 0.2 * (0.3 + reach)];
  }, { isRound: true });
  const spin = new THREE.Euler(...turn);
  const put2 = (geometry, spot, own, scale) => {
    const way = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(spin).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...own))));
    const place = new THREE.Vector3(...spot).multiplyScalar(size).applyEuler(spin);
    put(geometry, color, [at[0] + place.x, at[1] + place.y, at[2] + place.z], { turn: [way.x, way.y, way.z], size: scale, grain: 'linen' });
  };
  put2(wing, [0.1, 0, 0], [0, 0, 0.16], size);
  put2(wing, [-0.1, 0, 0], [0, 0, Math.PI - 0.16], size);
  put2(orb(0.2, 10), [0, 0, 0.02], [0, 0, 0], [size, size * 1.1, size]);
  const tail = web('bow tail', [3, 4], (u, v) => [(u - 0.5) * (0.24 + v * 0.18), -v * 0.95 + Math.abs(u - 0.5) * (v > 0.9 ? -0.24 : 0), -0.05 * Math.sin(v * 4)]);
  put2(tail, [0.05, -0.05, -0.04], [0, 0, 0.36], size);
  put2(tail, [-0.05, -0.05, -0.04], [0, 0, -0.36], size);
}
export function knob(put, at, radius = 0.018, options = {}) {
  put(spun('knob', [[0, 0], [0.5, 0], [0.4, 0.4], [0.9, 0.8], [1, 1.2], [0.7, 1.6], [0, 1.7]], 14, 0.05), BRASS, at, { size: radius, turn: [HALF, 0, 0], ...brass, ...options });
}
export const turnedLeg = (tall, wide) => spun(`turned ${tall} ${wide}`, [[0, 0], [0.42, 0], [0.5, 0.03], [0.44, 0.1], [0.62, 0.34], [0.86, 0.62], [0.6, 0.7], [0.95, 0.74], [0.95, 0.79], [0.7, 0.82], [1, 0.86], [1, 1], [0, 1]].map(([r, z]) => [r * wide, z * tall]), 12, 0);
export function fringe(put, [from, to], z, color, count, long = 0.05) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  const lean = Math.atan2(dy, dx);
  for (let i = 0; i < count; i += 1) {
    const part = (i + 0.5) / count;
    const own = ((i * 7) % 5) / 5 - 0.4;
    put(tube(`tassel ${long}`, [[0, 0, 0], [0.006, long * 0.5, 0.004], [0, long, 0]], (at) => 0.0045 + at * 0.0045, { sides: 4, steps: 3 }), color, [from[0] + dx * part, from[1] + dy * part, z], { turn: [0, 0, lean + own * 0.2], size: [Math.min(1.6, length / count / 0.014), 1, 1] });
  }
}
export { cap, cone };
