import { dressed } from '../aventura/world-things.js';
import { MODELS } from './place-models.js';

const FINE = 8192;
const SIDE = 127;
const HUE = 4095;
const TONE = 65535;
const TRAIT = 64;
const LIGHTER = [{ cell: 0.022, isPlain: true }, { cell: 0.04 }];
const LIGHTER_HOUND = [{ cell: 0.009, isPlain: true }, { cell: 0.011 }];

function lighten({ position, normal, color }, index, { cell, isPlain }) {
  const many = position.length / 3;
  const groups = new Map();
  const own = new Uint32Array(many);
  const sums = [];
  for (let i = 0; i < many; i += 1) {
    const [a, b] = [i * 3, i * 4];
    const spot = [0, 1, 2].map((n) => Math.round(position[a + n] / cell) + 512);
    const side = isPlain ? 0 : Number(normal[b] > 0) + Number(normal[b + 1] > 0) * 2 + Number(normal[b + 2] > 0) * 4;
    const tone = isPlain ? 0 : [0, 1, 2].reduce((all, n) => all * 8 + (color[b + n] >> 13), 0);
    const name = ((spot[0] * 1024 + spot[1]) * 1024 + spot[2]) * 8 + side;
    const inner = groups.get(name) ?? groups.set(name, new Map()).get(name);
    if (!inner.has(tone)) inner.set(tone, sums.push([0, 0, 0, 0]) - 1);
    own[i] = inner.get(tone);
    const sum = sums[own[i]];
    for (let n = 0; n < 3; n += 1) sum[n] += position[a + n];
    sum[3] += 1;
  }
  const heads = new Uint32Array(sums.length);
  const gaps = new Float32Array(sums.length).fill(Infinity);
  for (let i = 0; i < many; i += 1) {
    const sum = sums[own[i]];
    const gap = Math.hypot(...[0, 1, 2].map((n) => position[i * 3 + n] - sum[n] / sum[3]));
    if (gap < gaps[own[i]]) [gaps[own[i]], heads[own[i]]] = [gap, i];
  }
  const kept = [];
  const seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [own[index[i]], own[index[i + 1]], own[index[i + 2]]];
    if (a === b || b === c || a === c) continue;
    const first = Math.min(a, b, c);
    const [p, q] = first === a ? [b, c] : first === b ? [c, a] : [a, b];
    const name = (first * sums.length + p) * sums.length + q;
    if (seen.has(name)) continue;
    seen.add(name);
    kept.push(heads[a], heads[b], heads[c]);
  }
  return kept;
}

function ranked(made, index, lighter) {
  const lists = [index, ...lighter.map((how) => lighten(made, index, how))];
  const all = new (made.position.length > 65535 * 3 ? Uint32Array : Uint16Array)(lists.reduce((sum, { length }) => sum + length, 0));
  const ranges = lists.map(({ length }, i) => [lists.slice(0, i).reduce((sum, own) => sum + own.length, 0), length]);
  lists.forEach((list, i) => all.set(list, ranges[i][0]));
  return { index: all, ranges };
}

function weld({ attributes }) {
  const [spots, sides, tones, traits] = ['position', 'normal', 'color', 'trait'].map((name) => attributes[name].array);
  const many = spots.length / 3;
  const size = 2 ** Math.ceil(Math.log2(many * 1.6));
  const slots = new Int32Array(size).fill(-1);
  const index = new Uint32Array(many);
  const firsts = new Uint32Array(many);
  const keys = new Int32Array(many * 12);
  const key = new Int32Array(12);
  let count = 0;
  for (let i = 0; i < many; i += 1) {
    let hash = 2166136261;
    for (let n = 0; n < 12; n += 1) {
      const at = i * 3 + (n % 3);
      key[n] = Math.round(n < 3 ? spots[at] * FINE : n < 6 ? sides[at] * SIDE : n < 9 ? tones[at] * HUE : traits[at] * TRAIT);
      hash = Math.imul(hash ^ key[n], 16777619);
      hash ^= hash >>> 13;
    }
    let slot = (hash >>> 0) % size;
    for (;;) {
      const known = slots[slot];
      if (known < 0) {
        slots[slot] = count;
        firsts[count] = i;
        keys.set(key, count * 12);
        index[i] = count;
        count += 1;
        break;
      }
      let isSame = true;
      for (let n = 0; n < 12 && isSame; n += 1) isSame = keys[known * 12 + n] === key[n];
      if (isSame) {
        index[i] = known;
        break;
      }
      slot = (slot + 1) % size;
    }
  }

  const made = { position: new Float32Array(count * 3), normal: new Int8Array(count * 4), color: new Uint16Array(count * 4), trait: new Float32Array(count * 3) };
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i += 1) {
    for (let n = 0; n < 3; n += 1) {
      const from = firsts[i] * 3 + n;
      made.position[i * 3 + n] = spots[from];
      made.normal[i * 4 + n] = Math.round(sides[from] * SIDE);
      made.color[i * 4 + n] = Math.round(Math.min(1, tones[from]) * TONE);
      made.trait[i * 3 + n] = traits[from];
      low[n] = Math.min(low[n], spots[from]);
      high[n] = Math.max(high[n], spots[from]);
    }
  }
  const middle = low.map((value, n) => (value + high[n]) / 2);
  return { ...made, ...ranked(made, index, LIGHTER), middle, reach: Math.hypot(...high.map((value, n) => value - middle[n])) };
}

export function* press(name) {
  const parts = {};
  for (const [part, make] of Object.entries(MODELS[name][0])) {
    const own = make();
    parts[part] = own.isHound ? { ...own, ...ranked(own, own.index, LIGHTER_HOUND) } : weld(dressed(own));
    yield;
  }
  return parts;
}
