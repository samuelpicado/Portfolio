import {
  box, chaos, cone, drum, HALF, hoop, once, orb, pale, spun, tint, tubeOf, web,
} from '../base/model-parts.js';
import {
  BRASS, brass, flower, heartOf, IRON, leafOf, pick, round, shiny, stone, wood,
} from '../base/model-trinkets.js';
import { TAU, THREE } from '../base/table-set.js';
import { edgeOf, isInside } from './golf-ground.js';

export const LEAVES = {
  box: ['#3f8a3c', '#4f9d43', '#62b04c', '#357a38'],
  tree: ['#4b9440', '#5daa48', '#74bd54', '#3e8240'],
  bloom: ['#f49ac0', '#ffb9d3', '#ee7fae', '#ffd3e2'],
  lime: ['#86bb48', '#9bcc56', '#74aa40', '#b0da68'],
};
const PETALS = ['#ff5f9c', '#ffd23f', '#ffffff', '#ff8a5b', '#b77bff', '#ff86b8', '#f0426b'];

const lump = (seed) => web(`golf lump ${seed}`, [16, 10], (u, v) => {
  const [a, b] = [u * TAU, v * Math.PI];
  const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
  const swell = 1 + 0.07 * Math.sin(x * 6 + seed) * Math.sin(y * 7 + seed * 2) + 0.05 * Math.sin(z * 8 + seed);
  return [x * swell, y * swell, z * swell];
}, { isRound: true });
const boulder = (seed) => web(`golf boulder ${seed}`, [18, 11], (u, v) => {
  const [a, b] = [u * TAU, v * Math.PI];
  const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
  const cut = Math.max(0.74, 1 - 0.3 * Math.max(0, x * Math.cos(seed) + y * Math.sin(seed) + z * 0.3 - 0.55) - 0.26 * Math.max(0, -x * 0.5 + y * 0.6 - 0.4));
  const swell = cut * (1 + 0.08 * Math.sin(x * 4 + seed) * Math.sin(y * 5 - seed) + 0.03 * Math.sin(z * 13 + x * 9));
  return [x * swell, y * swell, z * swell * 0.8];
}, { isRound: true });
const sprig = web('golf sprig', [2, 3], (u, v) => {
  const across = u * 2 - 1;
  return [v, across * 0.4 * Math.sin(Math.PI * (0.12 + v * 0.84)) ** 0.8, 0.16 * Math.abs(across) - 0.3 * v * v];
}, { map: [0.5, 1] });
const blade = once('golf blade', () => tubeOf([[0, 0, 0], [0.05, 0, 0.55], [0.3, 0, 1]], (part) => 0.075 * (1.04 - part), { sides: 3, steps: 3, isOpen: true }));

export function rock(put, [x, y, z = 0], size, seed, color = '#a9a29b') {
  put(boulder(seed % 5), tint(color, (seed % 4) * 0.06), [x, y, z + size * 0.32], { size: [size, size * 0.86, size * 0.8], turn: [0, 0, seed * 1.3], ...stone });
}
export function shrub(put, [x, y, z = 0], radius, seed, colors = LEAVES.box, { count = 64, flowers, flat = 0.86, size = 0.1 } = {}) {
  const some = chaos(seed * 13 + 5);
  put(lump(seed % 4), tint(colors[0], 0.28, '#143a20'), [x, y, z + radius * flat * 0.86], { size: [radius * 0.9, radius * 0.9, radius * flat * 0.9], grain: 'crumb' });
  for (let i = 0; i < count; i += 1) {
    const high = 1 - (i / count) * 1.72;
    const angle = i * 2.39996 + some(-0.2, 0.2);
    const wide = Math.sqrt(Math.max(0, 1 - high * high));
    const reach = radius * some(0.84, 0.99);
    put(sprig, colors[Math.floor(some(0, colors.length))], [x + Math.cos(angle) * wide * reach, y + Math.sin(angle) * wide * reach, Math.max(z + 0.01, z + radius * flat * 0.86 + high * reach * flat)], {
      turn: [some(-0.5, 0.5), -Math.asin(high) * 0.72 + some(-0.2, 0.35), angle + some(-0.5, 0.5), 'ZYX'], size: some(size * 0.8, size * 1.3), grain: 'leaf',
    });
  }
  if (!flowers) return;
  for (let i = 0; i < flowers.count; i += 1) {
    const high = 0.95 - (i / flowers.count) * 0.95;
    const angle = i * 2.39996 + 0.7;
    const wide = Math.sqrt(1 - high * high);
    flower(put, [x + Math.cos(angle) * wide * radius * 1.03, y + Math.sin(angle) * wide * radius * 1.03, z + radius * flat * (0.86 + high * 1.04)], pick(flowers.colors, i), flowers.size ?? 0.05, { petals: 5, lean: [-Math.sin(angle) * wide * 0.9, Math.cos(angle) * wide * 0.9] });
  }
}
export function tree(put, [x, y], size, seed, colors = LEAVES.tree, fruit) {
  const some = chaos(seed * 7 + 3);
  const tall = 0.72 * size;
  put(tubeOf([[x, y, -0.05], [x + 0.02 * size, y, tall * 0.5], [x + some(-0.05, 0.05) * size, y, tall]], (part) => (0.1 - part * 0.035) * size, { sides: 9, steps: 7 }), '#7c5638', [0, 0, 0], { grain: 'bark' });
  round(5, (angle, i) => put(tubeOf([[x + Math.cos(angle) * 0.06 * size, y + Math.sin(angle) * 0.06 * size, 0.06], [x + Math.cos(angle) * 0.14 * size, y + Math.sin(angle) * 0.14 * size, 0.01], [x + Math.cos(angle) * 0.22 * size, y + Math.sin(angle) * 0.22 * size, -0.05]], (part) => (0.045 - part * 0.02) * size, { sides: 5, steps: 4 }), '#7c5638', [0, 0, 0], { grain: 'bark' }), seed + 0.2);
  const crowns = [[0, 0, 1.12, 0.52], [0.32, 0.1, 0.96, 0.36], [-0.3, 0.16, 1, 0.38], [0.02, -0.3, 0.94, 0.37], [-0.08, 0.32, 1.12, 0.36]];
  crowns.forEach(([dx, dy, z, r], i) => {
    const [cx, cy] = [dx * Math.cos(seed) - dy * Math.sin(seed), dx * Math.sin(seed) + dy * Math.cos(seed)];
    shrub(put, [x + cx * size, y + cy * size, (z - r * 0.8) * size], r * size, seed + i, colors, { count: Math.round(70 * r * 2), size: 0.13 * size, flat: 0.92 });
  });
  if (fruit) {
    for (let i = 0; i < 11; i += 1) {
      const angle = i * 2.4;
      const wide = 0.26 + 0.24 * (i % 3) / 2;
      put(orb(0.05, 10), fruit, [x + Math.cos(angle) * wide * size, y + Math.sin(angle) * wide * size, (1.52 - wide * 0.62) * size], { size, ...shiny });
    }
  }
}
export function cypress(put, [x, y], tall, seed) {
  const some = chaos(seed + 11);
  put(drum(0.045, 0.04, 0.2, 9), '#7c5638', [x, y, 0.07], { grain: 'bark' });
  const wide = tall * 0.2;
  put(cone(0.92, 1, 14), '#235a31', [x, y, 0.12 + tall * 0.5], { size: [wide, wide, tall], grain: 'crumb' });
  const count = Math.round(tall * 110);
  for (let i = 0; i < count; i += 1) {
    const part = (i + 0.5) / count;
    const angle = i * 2.39996;
    const reach = wide * (1 - part) ** 0.8 * some(0.86, 1.02) + 0.01;
    put(sprig, pick(['#2f7038', '#3b8342', '#4b964a', '#296533'], i + seed), [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 0.12 + part * tall], { turn: [some(-0.4, 0.4), -1 + some(-0.2, 0.2), angle, 'ZYX'], size: some(0.09, 0.14), grain: 'leaf' });
  }
}
export function tuft(put, [x, y, z = 0], seed, tall = 0.12, count = 7) {
  const some = chaos(seed * 3 + 1);
  for (let i = 0; i < count; i += 1) {
    put(blade, pick(['#6cae44', '#86c457', '#579a3a', '#9ad468'], i + seed), [x + some(-0.03, 0.03), y + some(-0.03, 0.03), z - 0.01], { turn: [0, 0, some(0, TAU)], size: [tall, tall, tall * some(0.7, 1.1)] });
  }
}
export function daisy(put, [x, y, z = 0], seed, { color = '#ffffff', size = 0.05, tall = 0.09, heart } = {}) {
  const some = chaos(seed * 5 + 2);
  const [dx, dy] = [some(-0.02, 0.02), some(-0.02, 0.02)];
  put(tubeOf([[x, y, z - 0.01], [x + dx * 0.4, y + dy * 0.4, z + tall * 0.6], [x + dx, y + dy, z + tall]], 0.006, { sides: 4, steps: 3, isOpen: true }), '#5b9a3e');
  flower(put, [x + dx, y + dy, z + tall], color, size, { petals: 7, lean: [some(-0.35, 0.1), some(-0.25, 0.25)], ...(heart ? { heart } : {}) });
}
const tulipCup = web('golf tulip', [18, 7], (u, v) => {
  const angle = u * TAU;
  const petals = 0.5 + 0.5 * Math.cos(angle * 3);
  const reach = (0.12 + Math.sin(Math.min(1, v * 1.25) * HALF) * 0.42 - Math.max(0, v - 0.6) * 0.42) * (0.93 + petals * 0.1);
  return [Math.cos(angle) * reach, Math.sin(angle) * reach, v * (1.02 + petals * 0.22)];
}, { isRound: true, tone: (u, v) => [0.8 + v * 0.3, 0.74 + v * 0.34, 0.78 + v * 0.3] });
export function tulip(put, [x, y, z = 0], seed, color, size = 0.13) {
  const some = chaos(seed * 5 + 9);
  const [dx, dy, tall] = [some(-0.03, 0.03), some(-0.03, 0.02), some(0.2, 0.27)];
  put(tubeOf([[x, y, z - 0.01], [x + dx * 0.5, y + dy * 0.5, z + tall * 0.6], [x + dx, y + dy, z + tall]], 0.0095, { sides: 5, steps: 4, isOpen: true }), '#5b9a3e');
  [0.4, 2.7, 4.6].forEach((angle, i) => put(leafOf(0.5, 0.17, 0.4), pick(['#4f9a4a', '#62ab4f'], i), [x, y, z + 0.005], { turn: [0, -0.95, angle + seed, 'ZYX'], size: some(0.17, 0.23), grain: 'leaf' }));
  put(tulipCup, color, [x + dx, y + dy, z + tall - 0.01], { size, turn: [some(-0.2, 0.2), some(-0.2, 0.2), some(0, 2)] });
}
export function bed(put, spots, seed, colors) {
  spots.forEach(([x, y], i) => tulip(put, [x, y], seed + i, pick(colors, i + seed)));
}
export function heartBed(put, [x, y, z], size, seed) {
  const some = chaos(seed * 19 + 4);
  const at = (turn, part) => [x + size * part * Math.sin(turn) ** 3, y + (size * part * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn))) / 16];
  put(heartOf(size * 2.12, 0.03, 0.01), '#6b4a31', [x, y + size * 0.02, z + 0.012], { grain: 'crumb' });
  round(30, (turn, i) => rock(put, [...at(turn, 1.05), z], some(0.034, 0.046), i, pick(['#f1e8db', '#ddd2c3', '#fffaf2'], i)));
  round(20, (turn, i) => tulip(put, [...at(turn, 0.84), z + 0.02], i + seed, pick(['#ff5f9c', '#ff86b8'], i), 0.1), 0.1);
  round(13, (turn, i) => tulip(put, [...at(turn, 0.54), z + 0.02], i + seed + 9, pick(['#ffffff', '#ffe1ec'], i), 0.1), 0.3);
  round(6, (turn, i) => tulip(put, [...at(turn, 0.24), z + 0.02], i + seed + 5, '#f0326f', 0.105), 0.5);
}
export function lamp(put, [x, y], tall = 1.25) {
  const iron = { bin: 'metal', grain: 'brushed' };
  put(spun('golf lamp foot', [[0, 0], [0.13, 0], [0.13, 0.04], [0.09, 0.07], [0.06, 0.15], [0.036, 0.19], [0, 0.19]], 22, 0.006), IRON, [x, y, 0], iron);
  put(drum(0.03, 0.024, tall - 0.18, 14, 0.004), IRON, [x, y, 0.18 + (tall - 0.18) / 2], iron);
  [0.34, tall - 0.12].forEach((z) => put(hoop(0.032, 0.012, 16), BRASS, [x, y, z], brass));
  put(spun('golf lamp tray', [[0, 0], [0.05, 0], [0.095, 0.03], [0.1, 0.045], [0, 0.045]], 22, 0.003), IRON, [x, y, tall], iron);
  put(orb(0.092, 20), '#fff3cd', [x, y, tall + 0.125], { size: [1, 1, 1.06], ...shiny });
  round(4, (angle) => put(tubeOf([[x + Math.cos(angle) * 0.09, y + Math.sin(angle) * 0.09, tall + 0.04], [x + Math.cos(angle) * 0.108, y + Math.sin(angle) * 0.108, tall + 0.13], [x + Math.cos(angle) * 0.07, y + Math.sin(angle) * 0.07, tall + 0.22]], 0.006, { sides: 5, steps: 6 }), IRON, [0, 0, 0], iron), 0.4);
  put(spun('golf lamp hat', [[0, 0.1], [0.012, 0.09], [0.03, 0.05], [0.105, 0.012], [0.11, 0], [0, 0]], 24, 0.003), IRON, [x, y, tall + 0.21], iron);
  put(orb(0.017, 9), BRASS, [x, y, tall + 0.322], brass);
}
export function bench(put, [x, y], lean) {
  const at = (dx, dy, dz) => [x + dx * Math.cos(lean) - dy * Math.sin(lean), y + dx * Math.sin(lean) + dy * Math.cos(lean), dz];
  const turn = [0, 0, lean];
  [-0.1, 0, 0.1].forEach((dy, i) => put(box(0.94, 0.085, 0.032, 0.012, 0.007), pick(['#c98d57', '#d39a64', '#bf8250'], i), at(0, dy, 0.3), { turn, ...wood }));
  [0.42, 0.53].forEach((z, i) => put(box(0.94, 0.028, 0.085, 0.01, 0.007), pick(['#cf955e', '#c4864f'], i), at(0, 0.18 + i * 0.03, z), { turn: [-0.26, 0, lean, 'ZYX'], ...wood }));
  [-0.38, 0.38].forEach((dx) => {
    const line = (list, wide) => put(tubeOf(list.map(([dy, z]) => at(dx, dy, z)), wide, { sides: 7, steps: 14 }), IRON, [0, 0, 0], { bin: 'metal', grain: 'brushed' });
    line([[-0.17, 0], [-0.13, 0.12], [-0.15, 0.28], [0, 0.29], [0.14, 0.29], [0.19, 0.45], [0.23, 0.62]], 0.017);
    line([[0.2, 0], [0.13, 0.14], [0.14, 0.28]], 0.017);
    line([[-0.15, 0.28], [-0.19, 0.38], [-0.12, 0.44], [0.04, 0.43], [0.18, 0.44]], 0.013);
  });
}
export function lantern(put, [x, y, z], size = 1) {
  put(box(0.11, 0.11, 0.02, 0.012, 0.005), IRON, [x, y, z + 0.01 * size], { size, bin: 'metal' });
  put(box(0.075, 0.075, 0.1, 0.012, 0.004), '#ffe9ad', [x, y, z + 0.07 * size], { size, ...shiny });
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dx, dy]) => put(box(0.012, 0.012, 0.11, 0.002, 0.002), IRON, [x + dx * 0.042 * size, y + dy * 0.042 * size, z + 0.07 * size], { size, bin: 'metal' }));
  put(cone(0.095, 0.075, 4), IRON, [x, y, z + 0.158 * size], { size, turn: [0, 0, Math.PI / 4], bin: 'metal' });
  put(orb(0.013, 8), BRASS, [x, y, z + 0.2 * size], { size, ...brass });
}
export function slabs(put, spots, seed = 1) {
  spots.forEach(([x, y, size = 0.2], i) => {
    const flat = web(`golf step ${(i + seed) % 4}`, [18, 5], (u, v) => {
      const angle = u * TAU;
      const reach = (1 + 0.09 * Math.sin(angle * 3 + ((i + seed) % 4) * 1.7) + 0.05 * Math.sin(angle * 5 + 1)) * [0, 0.9, 0.98, 1, 1.01, 1.01][Math.round(v * 5)];
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, [0.16, 0.16, 0.13, 0.06, 0, -0.1][Math.round(v * 5)]];
    }, { isRound: true });
    put(flat, pick(['#c4bcae', '#b1a99e', '#cfc7b8', '#a69f97'], i * 3 + seed), [x, y, -0.02], { size: [size, size * 0.88, 0.18], turn: [0, 0, i * 1.9], ...stone });
  });
}
export function gnomeHat(put, [x, y, z = 0], color, size = 1) {
  put(drum(0.06, 0.05, 0.12, 14, 0.01), '#fff1dd', [x, y, z + 0.06 * size], { size });
  put(spun('golf shroom', [[0, 0.17], [0.05, 0.16], [0.11, 0.12], [0.14, 0.06], [0.135, 0.035], [0.1, 0.03], [0, 0.045]], 24, 0.004), color, [x, y, z + 0.08 * size], { size, ...shiny });
  [[0, 0, 0.17], [0.07, 0.03, 0.142], [-0.05, 0.06, 0.142], [-0.03, -0.075, 0.138], [0.08, -0.06, 0.12], [-0.1, -0.02, 0.118]].forEach(([dx, dy, dz]) => put(orb(0.017, 9), '#ffffff', [x + dx * size, y + dy * size, z + (0.08 + dz) * size], { size: [size, size, size * 0.4] }));
}
export function heartStone(put, [x, y], size, color, lean = 0) {
  put(heartOf(0.3, 0.05, 0.016), color, [x, y, 0.0], { size, turn: [0, 0, lean], ...stone });
}

export function scatter(ground, put, seed, taken, { from = [-3.4, -4.2], to = [3.4, 4.1], many = 150, place = (x, y) => [x, y] } = {}) {
  const some = chaos(seed * 17 + 3);
  const { spots } = ground.lane;
  const isFree = (x, y, room) => !isInside(spots, x, y) && edgeOf(spots, x, y) > 0.13 + room && taken.every(([tx, ty, reach]) => Math.hypot(tx - x, ty - y) > reach + room);
  let placed = 0;
  for (let i = 0; i < many * 4 && placed < many; i += 1) {
    const [[x, y], kind] = [place(some(from[0], to[0]), some(from[1], to[1])), some()];
    if (!isFree(x, y, kind > 0.93 ? 0.13 : 0.075)) continue;
    placed += 1;
    if (kind < 0.62) tuft(put, [x, y, -0.02], i, some(0.08, 0.14), 6);
    else if (kind < 0.93) {
      const color = kind < 0.76 ? '#ffffff' : pick(PETALS, i);
      const group = 1 + Math.floor(some(0, 2.6));
      for (let k = 0; k < group; k += 1) {
        const [px, py] = [x + some(-0.08, 0.08), y + some(-0.08, 0.08)];
        if (isFree(px, py, 0.05)) daisy(put, [px, py, -0.02], i * 3 + k, { color, size: some(0.036, 0.052), tall: some(0.05, 0.1), heart: color === '#ffd23f' ? '#e08a1e' : undefined });
      }
    } else rock(put, [x, y, -0.03], some(0.05, 0.1), i);
    taken.push([x, y, 0.06]);
  }
}
export const petalColors = PETALS;
export { pale, tint, THREE };
