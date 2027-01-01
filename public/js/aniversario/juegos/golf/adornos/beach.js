import {
  box, chaos, drum, hoop, orb, spun, tubeOf, web,
} from '../../base/model-parts.js';
import {
  inTurn, linen, pick, round, shiny, stone,
} from '../../base/model-trinkets.js';
import { TAU } from '../../base/table-set.js';
import { tuft } from './garden.js';

const SAND = '#ecd29a';
const HOME = [1.04, -2.16];
export const BEACH = { taken: [[...HOME, 0.9], [-2.02, 1.3, 0.34], [-2.36, 0.5, 0.3]], palms: [[-2.02, 1.3, 1, 0.4], [-2.36, 0.5, 0.82, 2.4]] };

const reachAt = (angle) => 0.74 + 0.05 * Math.sin(angle * 3 + 1) + 0.035 * Math.sin(angle * 5 + 2.4);
export function shoreOf() {
  const many = 52;
  return {
    spots: Array.from({ length: many }, (_, i) => {
      const angle = (i / many) * TAU;
      return {
        x: HOME[0] + Math.cos(angle) * reachAt(angle) * 0.9, y: HOME[1] + Math.sin(angle) * reachAt(angle), nx: Math.cos(angle), ny: Math.sin(angle),
      };
    }),
  };
}

export function palm(put, [x, y, size, lean]) {
  const top = [x + Math.cos(lean) * 0.24 * size, y + Math.sin(lean) * 0.24 * size, 1.14 * size];
  const at = (part) => [x + (top[0] - x) * part ** 1.7, y + (top[1] - y) * part ** 1.7, top[2] * part - 0.03];
  put(tubeOf([0, 0.25, 0.5, 0.75, 1].map(at), (part) => (0.066 - part * 0.026) * size, { sides: 10, steps: 14 }), '#a9764a', [0, 0, 0], { grain: 'bark' });
  for (let i = 1; i < 12; i += 1) put(hoop(Number(((0.067 - (i / 12) * 0.026) * size).toFixed(4)), 0.0085, 16), i % 2 ? '#8f6039' : '#bb8857', at(i / 12), { turn: [Math.sin(lean) * -0.25 * (i / 12), Math.cos(lean) * 0.25 * (i / 12), 0], grain: 'bark' });
  const frond = web('golf frond', [6, 12], (u, v) => {
    const across = u * 2 - 1;
    const wide = 0.17 * Math.sin(Math.PI * (0.06 + v * 0.9)) ** 0.7 * (0.82 + 0.18 * Math.cos(v * 46));
    return [v, across * wide, 0.32 * v - 0.86 * v * v - Math.abs(across) * wide * 0.55];
  }, { map: [0.6, 2] });
  [[7, 0, 0.62, 0], [6, -0.36, 0.5, 0.5]].forEach(([count, rise, long, shift], ring) => round(count, (angle, i) => put(frond, pick(ring ? ['#6fb84e', '#83c95a'] : ['#3f8f43', '#4fa04a', '#358040'], i), top, { size: long * size * (i % 2 ? 1 : 0.92), turn: [0, rise, angle, 'ZYX'], grain: 'leaf' }), shift));
  round(3, (angle) => put(orb(0.052, 14), '#7a4c2b', [top[0] + Math.cos(angle) * 0.055 * size, top[1] + Math.sin(angle) * 0.055 * size, top[2] - 0.045 * size], { size, grain: 'bark' }), 0.6);
}

export function parasol(put, [x, y], lean) {
  const at = (part) => [x + Math.cos(lean) * 0.16 * part, y + Math.sin(lean) * 0.16 * part, part * 0.78];
  put(tubeOf([at(-0.05), at(0.5), at(1.06)], 0.0135, { sides: 8, steps: 4 }), '#fffaf2', [0, 0, 0], shiny);
  put(orb(0.022, 12), '#f3725b', at(1.09), shiny);
  put(web('golf parasol', [48, 7], (u, v) => {
    const angle = u * TAU;
    const reach = Math.sin(v * 1.24) * 0.43 * (1 - 0.035 * v * (0.5 - 0.5 * Math.cos(angle * 8)));
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, (Math.cos(v * 1.24) - 1) * 0.24 - (v > 0.9 ? 0.02 * (0.5 + 0.5 * Math.cos(angle * 16)) : 0)];
  }, { isRound: true, tone: (u) => (Math.floor(u * 8) % 2 ? [1, 1, 1] : [0.09, 0.58, 0.62]) }), '#fffaf4', at(1.04), { turn: [-Math.sin(lean) * 0.2, Math.cos(lean) * 0.2, 0], ...linen });
}

export function towel(put, spot, lean, colors) {
  const count = 7;
  for (let i = 0; i < count; i += 1) put(box(0.6 / count + 0.0005, 0.27, 0.012, 0.002, 0.003), colors[i % colors.length], inTurn(spot, lean, [(i - (count - 1) / 2) * (0.6 / count), 0, 0.012]), { turn: [0, 0, lean], ...linen });
  [-1, 1].forEach((side) => { for (let i = 0; i < 11; i += 1) put(box(0.026, 0.006, 0.005, 0.001, 0.001), '#fffaf0', inTurn(spot, lean, [side * 0.314, (i - 5) * 0.0245, 0.008]), { turn: [0, 0, lean] }); });
  put(box(0.11, 0.19, 0.05, 0.022, 0.018), '#ffe27a', inTurn(spot, lean, [-0.21, 0, 0.042]), { turn: [0, 0, lean], ...linen });
}

export function castle(put, [x, y]) {
  const tower = spun('golf sand tower', [[0, 0], [0.066, 0], [0.056, 0.13], [0.064, 0.135], [0.064, 0.155], [0.046, 0.155], [0.046, 0.142], [0, 0.142]], 22, 0.003);
  const grain = { grain: 'crumb' };
  put(spun('golf sand mound', [[0, 0.03], [0.17, 0.028], [0.215, 0.01], [0.235, -0.01], [0, -0.01]], 30, 0.006), '#e2c588', [x, y, 0], grain);
  [[-0.1, -0.09], [0.1, -0.09], [0.1, 0.09], [-0.1, 0.09]].forEach(([dx, dy], i) => {
    put(tower, SAND, [x + dx, y + dy, 0.02], grain);
    round(5, (angle) => put(box(0.02, 0.018, 0.022, 0.002, 0.003), SAND, [x + dx + Math.cos(angle) * 0.055, y + dy + Math.sin(angle) * 0.055, 0.184], { turn: [0, 0, angle], ...grain }), i);
  });
  [[0, -0.09, 0.14, 0.05], [0, 0.09, 0.14, 0.05], [-0.1, 0, 0.05, 0.13], [0.1, 0, 0.05, 0.13]].forEach(([dx, dy, w, d]) => put(box(w, d, 0.09, 0.004, 0.005), '#e6ca8e', [x + dx, y + dy, 0.06], grain));
  put(tower, '#f2daa6', [x, y, 0.06], { size: [1.15, 1.15, 1.3], ...grain });
  put(drum(0.004, 0.004, 0.13, 6, 0.001), '#9a6239', [x, y, 0.31]);
  put(web('golf pennant', [2, 3], (u, v) => [v * 0.085, 0.004 * Math.sin(v * 5), (u - 0.5) * 0.055 * (1 - v)]), '#f3725b', [x, y, 0.345]);
  put(box(0.036, 0.012, 0.05, 0.01, 0.003), '#7c5a33', [x, y - 0.115, 0.045]);
}

export function bucket(put, [x, y], lean) {
  put(spun('golf bucket', [[0, 0], [0.056, 0], [0.075, 0.125], [0.082, 0.127], [0.082, 0.138], [0.068, 0.138], [0.064, 0.11], [0, 0.11]], 26, 0.003), '#35a6d6', [x, y, 0.004], shiny);
  put(orb(0.068, 16), SAND, [x, y, 0.112], { size: [1, 1, 0.36], grain: 'crumb' });
  put(hoop(0.066, 0.006, 24), '#ffd23f', [x, y, 0.05], shiny);
  put(tubeOf([[-0.08, 0, 0.132], [-0.09, 0.05, 0.17], [0, 0.1, 0.19], [0.09, 0.05, 0.17], [0.08, 0, 0.132]].map((spot) => inTurn([x, y, 0], lean, spot)), 0.005, { sides: 5, steps: 14 }), '#fffaf2', [0, 0, 0], shiny);
  const at = (spot) => inTurn([x, y, 0], lean, spot);
  put(tubeOf([at([0.12, -0.1, 0.012]), at([0.22, -0.13, 0.022])], 0.008, { sides: 7, steps: 3 }), '#f3725b', [0, 0, 0], shiny);
  put(box(0.075, 0.056, 0.012, 0.02, 0.005), '#f3725b', at([0.27, -0.145, 0.014]), { turn: [0, 0.06, lean - 0.29], ...shiny });
}

export function starfish(put, [x, y], size, lean, color) {
  put(web('golf starfish', [40, 6], (u, v) => {
    const angle = u * TAU;
    const reach = (0.42 + 0.58 * (0.5 + 0.5 * Math.cos(angle * 5)) ** 1.7) * v;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.24 * (1 - v ** 2) ** 0.6];
  }, { isRound: true }), color, [x, y, 0.002], { size, turn: [0, 0, lean], grain: 'crumb' });
  round(5, (angle) => [0.32, 0.56].forEach((away, i) => put(orb(0.05, 7), '#fff0dc', [x + Math.cos(angle) * away * size, y + Math.sin(angle) * away * size, 0.002 + (0.2 - i * 0.07) * size], { size })), lean);
}
export function shell(put, [x, y], size, lean, color) {
  put(web('golf shell', [18, 5], (u, v) => {
    const angle = (u - 0.5) * 2.2;
    const ridge = 1 + 0.05 * Math.cos(u * TAU * 7);
    return [Math.cos(angle) * v * ridge, Math.sin(angle) * v * ridge, 0.4 * Math.sin(v * 2.5) * (0.75 + 0.25 * Math.cos(u * TAU * 7))];
  }), color, [x, y, 0.004], { size, turn: [0, 0, lean], ...shiny });
}
export function beachBall(put, [x, y], size) {
  put(web('golf beach ball', [48, 14], (u, v) => {
    const [a, b] = [u * TAU, v * Math.PI];
    return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
  }, { isRound: true, tone: (u) => [[1, 1, 1], [0.94, 0.34, 0.22], [1, 1, 1], [0.2, 0.62, 0.84], [1, 1, 1], [1, 0.78, 0.2]][Math.floor(u * 5.999)] }), '#ffffff', [x, y, size * 0.98], { size, turn: [0.5, 0.35, 0], ...shiny });
}

export function furnish(put) {
  const [x, y] = HOME;
  BEACH.palms.forEach((spot) => {
    palm(put, spot);
    [0.4, 2.1, 3.9, 5.2].forEach((angle, i) => tuft(put, [spot[0] + Math.cos(angle) * 0.13, spot[1] + Math.sin(angle) * 0.13, -0.022], i + 3, 0.13, 6));
  });
  parasol(put, [x + 0.22, y + 0.26], 2.7);
  towel(put, [x + 0.05, y + 0.22, -0.006], 1.32, ['#f6bf8f', '#fffaf2']);
  castle(put, [x - 0.33, y - 0.3]);
  bucket(put, [x + 0.02, y - 0.42], 0.5);
  beachBall(put, [x + 0.43, y - 0.2], 0.105);
  starfish(put, [x - 0.4, y + 0.14], 0.085, 0.4, '#ff8a5b');
  starfish(put, [x - 0.2, y - 0.62], 0.062, 1.3, '#f58c79');
  [[-0.24, 0.5, '#fbe2cd'], [-0.52, -0.08, '#fff1de'], [0.24, -0.06, '#ffd9a8'], [0.12, -0.63, '#fce9d9']].forEach(([dx, dy, color], i) => shell(put, [x + dx, y + dy], 0.05, i * 1.7, color));
  const some = chaos(77);
  shoreOf().spots.forEach((spot, i) => {
    if (i % 2) return;
    const reach = some(-0.02, 0.05);
    const at = [spot.x + spot.nx * reach, spot.y + spot.ny * reach, -0.022];
    if (i % 6 === 4) put(orb(0.03, 9), pick(['#d8cbb6', '#c3b49c', '#ece0cb'], i), at, { size: [some(0.8, 1.5), some(0.8, 1.3), 0.7], ...stone });
    else tuft(put, at, i + 20, some(0.07, 0.13), 6);
  });
}
