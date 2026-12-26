import {
  box, chaos, cone, drum, HALF, hoop, mix, once, orb, pale, pillow, piping, spun, tint as shade, tube, tubeOf, web,
} from './culprit-parts.js';
import { rounded, slab, TAU, THREE } from '../base/table-set.js';
import {
  apple, berry, book, bottle, bow, BRASS, brass, candle, cloth, cup, felt, flame, flower, fringe, GREENS, heartOf, inTurn, IRON, knit, knob, leaf, marble, openBook, pick, plate, round, shiny, STEEL, stone, straw, stud, turnedLeg, vase, wine, wood, WOODS,
} from './culprit-trinkets.js';

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const on = (lean, base) => (x, y, up = 0) => [x, base[0] + y * Math.cos(lean) - up * Math.sin(lean), base[1] + y * Math.sin(lean) + up * Math.cos(lean)];

function cushion(put, [x, y, z], [wide, deep, tall], color, { seed = 0, trim = pale(color, 0.4), buttons = [], turn = [0, 0, 0] } = {}) {
  put(pillow(wide, deep, tall, seed), color, [x, y, z], { turn, ...cloth });
  put(piping(wide * 0.985, deep * 0.985, 0.05, 0.006), trim, [x, y, z], { turn, ...cloth });
  buttons.forEach(([bx, by]) => put(orb(0.014, 9), trim, [x + bx * wide, y + by * deep, z + tall * 0.44], { size: [1, 1, 0.55] }));
}

const CHAIRS = {
  rustic(put, tint) {
    CORNERS.forEach(([x, y]) => put(turnedLeg(0.3, 0.032), WOODS.dark, [x * 0.215, y * 0.2, 0], { turn: [y * 0.05, -x * 0.05, 0], ...wood }));
    [-0.21, 0.21].forEach((x) => put(drum(0.011, 0.011, 0.38, 7), WOODS.dark, [x, 0, 0.13], { turn: [HALF, 0, 0], ...wood }));
    put(drum(0.011, 0.011, 0.41, 7), WOODS.dark, [0, 0, 0.13], { turn: [0, HALF, 0], ...wood });
    put(box(0.53, 0.5, 0.04, 0.09, 0.014), WOODS.warm, [0, 0, 0.3], wood);
    cushion(put, [0, -0.005, 0.334], [0.45, 0.42, 0.07], tint, { buttons: [[-0.2, -0.2], [0.2, -0.2], [0, 0], [-0.2, 0.2], [0.2, 0.2]] });
    [-0.225, 0.225].forEach((x) => {
      put(tube('chair post', [[0, 0, 0], [0, 0.012, 0.16], [0, 0.045, 0.34], [0, 0.085, 0.47]], (part) => 0.022 - part * 0.004, { sides: 9, steps: 8 }), WOODS.dark, [x, 0.215, 0.28], wood);
      put(orb(0.023, 11), BRASS, [x, 0.305, 0.768], brass);
      bow(put, [x * 0.93, 0.19, 0.35], pale(tint, 0.3), 0.045, [0.9, 0, 0]);
    });
    const rail = once('chair rail', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.24, -0.03);
      shape.quadraticCurveTo(0, -0.05, 0.24, -0.03);
      shape.lineTo(0.24, 0.035);
      shape.bezierCurveTo(0.14, 0.05, 0.08, 0.09, 0, 0.09);
      shape.bezierCurveTo(-0.08, 0.09, -0.14, 0.05, -0.24, 0.035);
      shape.closePath();
      return slab(shape, 0.014, 0.007, { segments: 2, curve: 8 });
    });
    put(rail, WOODS.warm, [0, 0.288, 0.71], { turn: [HALF - 0.2, 0, 0], ...wood });
    put(heartOf(0.055, 0.008), '#ff9ecb', [0, 0.271, 0.735], { turn: [HALF - 0.2, 0, 0], ...shiny });
    [-0.13, -0.043, 0.043, 0.13].forEach((x) => put(tube('spindle', [[0, 0, 0], [0, 0.018, 0.13], [0, 0.05, 0.26], [0, 0.062, 0.31]], (part) => 0.008 + Math.sin(part * Math.PI) * 0.005, { sides: 7, steps: 8 }), WOODS.light, [x, 0.22, 0.36], wood));
  },
  cafe(put, tint) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => put(tubeOf([[x * 0.15, y * 0.15, 0.29], [x * 0.2, y * 0.2, 0.15], [x * 0.24, y * 0.235, 0]], 0.014, { sides: 7, steps: 6 }), '#f7eef2', [0, 0, 0], brass));
    put(hoop(0.18, 0.009, 30), '#f7eef2', [0, 0, 0.15], brass);
    put(drum(0.265, 0.27, 0.035, 34, 0.01), WOODS.light, [0, 0, 0.3], wood);
    put(web('round seat', [30, 10], (u, v) => [Math.cos(u * TAU) * v * 0.245, Math.sin(u * TAU) * v * 0.245, 0.045 * (1 - v ** 5) ** 0.6], { isRound: true }), tint, [0, 0, 0.314], { grain: 'hide' });
    put(hoop(0.243, 0.008, 36), pale(tint, 0.45), [0, 0, 0.32]);
    round(8, (angle) => put(orb(0.008), BRASS, [Math.cos(angle) * 0.263, Math.sin(angle) * 0.263, 0.303], brass));
    put(orb(0.014, 9), pale(tint, 0.45), [0, 0, 0.359], { size: [1, 1, 0.5] });
    put(tube('cafe back', [[-0.225, 0.1, 0.3], [-0.235, 0.2, 0.48], [-0.17, 0.27, 0.68], [0, 0.3, 0.76], [0.17, 0.27, 0.68], [0.235, 0.2, 0.48], [0.225, 0.1, 0.3]], 0.015, { sides: 8, steps: 28 }), '#f7eef2', [0, 0, 0], brass);
    [-1, 1].forEach((side) => put(tubeOf([[side * 0.02, 0.215, 0.38], [side * 0.1, 0.23, 0.47], [side * 0.11, 0.26, 0.6], [side * 0.04, 0.275, 0.64], [0, 0.262, 0.565]], 0.0085, { sides: 6, steps: 16 }), '#f7eef2', [0, 0, 0], brass));
    put(orb(0.02, 10), BRASS, [0, 0.2, 0.37], brass);
  },
  formal(put, tint) {
    CORNERS.forEach(([x, y]) => put(tubeOf([[x * 0.2, y * 0.19, 0.28], [x * 0.225, y * 0.215, 0.19], [x * 0.2, y * 0.19, 0.07], [x * 0.225, y * 0.215, 0.006]], (part) => 0.03 - part * 0.014 + (part > 0.92 ? 0.012 : 0), { sides: 8, steps: 10 }), BRASS, [0, 0, 0], brass));
    put(box(0.53, 0.5, 0.05, 0.07, 0.016), BRASS, [0, 0, 0.285], brass);
    cushion(put, [0, -0.005, 0.33], [0.47, 0.44, 0.1], tint, { trim: BRASS, buttons: [[-0.22, 0], [0.22, 0], [0, -0.22], [0, 0.22], [0, 0]] });
    round(18, (angle) => {
      const reach = 1 / Math.max(Math.abs(Math.cos(angle)) / 0.262, Math.abs(Math.sin(angle)) / 0.247);
      stud(put, [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.29], 0.009);
    });
    const flat = on(1.28, [0.285, 0.58]);
    const oval = web('oval back', [26, 8], (u, v) => [Math.cos(u * TAU) * v * 0.17, Math.sin(u * TAU) * v * 0.2, 0.04 * (1 - v ** 3) - 0.007 * Math.cos(u * TAU * 6) * Math.sin(v * Math.PI)], { isRound: true });
    put(drum(0.2, 0.2, 0.03, 36), BRASS, flat(0, 0), { turn: [1.28, 0, 0], size: [1, 1.17, 1], ...brass });
    put(oval, tint, flat(0, 0, 0.012), { turn: [1.28, 0, 0], ...cloth });
    put(hoop(0.185, 0.012, 40), BRASS, flat(0, 0, 0.018), { turn: [1.28, 0, 0], size: [1, 1.17, 1], ...brass });
    [[0, 0.08], [0.07, 0], [-0.07, 0], [0, -0.08], [0, 0]].forEach(([x, y]) => put(orb(0.011, 8), BRASS, flat(x, y, 0.044), brass));
    [-0.13, 0.13].forEach((x) => put(drum(0.018, 0.015, 0.16, 9), BRASS, [x, 0.235, 0.35], { turn: [-0.2, 0, 0], ...brass }));
    put(heartOf(0.07, 0.012), BRASS, flat(0, 0.255, 0.004), { turn: [1.28, 0, 0], ...brass });
  },
};
const FORMAL = new Set(['velvet', 'marble']);
const CAFE = new Set(['checks', 'tiles', 'carpet']);

function meal(put, x, seed, z) {
  put(box(0.31, 0.24, 0.006, 0.02, 0.002), pick(['#fff1f7', '#fdf0d8', '#e6f4f2'], seed), [x - 0.1, -0.2, z + 0.003], cloth);
  plate(put, [x - 0.1, -0.2, z + 0.006], pick(['cake', 'pasta', 'cookies', 'salad', 'egg'], seed), pick(['#e8679f', '#5aa7a3', '#d9a441'], seed), 0.78);
  put(box(0.007, 0.13, 0.004, 0.003, 0.001), STEEL, [x - 0.245, -0.205, z + 0.009], { bin: 'metal' });
  [-0.009, 0, 0.009].forEach((dx) => put(box(0.004, 0.04, 0.004, 0.001, 0.001), STEEL, [x - 0.245 + dx, -0.125, z + 0.009], { bin: 'metal' }));
  put(box(0.024, 0.006, 0.004, 0.002, 0.001), STEEL, [x - 0.245, -0.146, z + 0.009], { bin: 'metal' });
  put(box(0.009, 0.075, 0.004, 0.003, 0.001), STEEL, [x + 0.045, -0.23, z + 0.009], { bin: 'metal' });
  put(box(0.014, 0.085, 0.003, 0.006, 0.001), STEEL, [x + 0.045, -0.15, z + 0.009], { bin: 'metal' });
  if (seed % 2) cup(put, [x + 0.2, -0.17, z], '#fff7ee', '#7a4326', seed);
  else wine(put, [x + 0.19, -0.16, z], pick(['#c22350', '#ffb74a'], seed / 2));
}
const TABLES = {
  dining(put, x, seed, z) {
    meal(put, x, seed, z);
    if ((seed + Math.round(x * 2)) % 2) vase(put, [x + 0.05, 0.17, z], seed);
    else {
      put(drum(0.075, 0.09, 0.012, 20, 0.003), BRASS, [x, 0.18, z + 0.006], brass);
      [[-0.028, 0.012, 0.13], [0.03, 0.02, 0.095], [0.002, -0.034, 0.07]].forEach(([dx, dy, tall]) => candle(put, [x + dx, 0.18 + dy, z + 0.012], tall, 0.016));
    }
  },
  baking(put, x, seed, z) {
    put(box(0.5, 0.32, 0.014, 0.02, 0.004), WOODS.pale, [x - 0.02, -0.14, z + 0.007], wood);
    put(web('dough', [22, 6], (u, v) => {
      const reach = v * (0.12 + 0.008 * Math.sin(u * TAU * 4));
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach * 0.9, 0.024 * (1 - v ** 4)];
    }, { isRound: true }), '#f6dfb4', [x - 0.1, -0.14, z + 0.014], { grain: 'felt' });
    put(heartOf(0.075, 0.004, 0.002), '#e0bd85', [x - 0.13, -0.17, z + 0.037]);
    put(drum(0.027, 0.027, 0.24, 14, 0.008), WOODS.light, [x + 0.1, -0.1, z + 0.042], { turn: [HALF, 0, 0.5, 'ZYX'], ...wood });
    [-1, 1].forEach((side) => put(drum(0.011, 0.011, 0.06, 9, 0.004), '#e0407f', [x + 0.1 - side * Math.sin(0.5) * 0.15, -0.1 + side * Math.cos(0.5) * 0.15, z + 0.042], { turn: [HALF, 0, 0.5, 'ZYX'] }));
    put(spun('bowl', [[0, 0], [0.05, 0], [0.1, 0.05], [0.112, 0.09], [0.104, 0.09], [0.09, 0.05], [0, 0.03]], 28, 0.004), '#7fc8cf', [x - 0.16, 0.2, z], shiny);
    put(web('cream', [16, 6], (u, v) => [Math.cos(u * TAU + v * 3) * v * (0.09 + 0.008 * Math.cos(u * TAU * 5)), Math.sin(u * TAU + v * 3) * v * 0.09, 0.05 * (1 - v) ** 1.4], { isRound: true }), '#fff3f8', [x - 0.16, 0.2, z + 0.068]);
    put(tube('whisk', [[0, 0, 0], [0.05, 0.03, 0.05], [0.13, 0.07, 0.11]], 0.007, { sides: 6, steps: 5 }), STEEL, [x - 0.15, 0.2, z + 0.07], brass);
    put(web('flour bag', [16, 8], (u, v) => {
      const [c, s] = [Math.cos(u * TAU), Math.sin(u * TAU)];
      const square = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.8;
      return [c * square * 0.055 * (1 - v * 0.12), s * square * 0.04 * (1 - v ** 3 * 0.75), v * 0.17];
    }, { isRound: true }), '#fbf1dc', [x + 0.03, 0.22, z], cloth);
    put(heartOf(0.05, 0.004, 0.002), '#e0407f', [x + 0.03, 0.177, z + 0.08], { turn: [HALF, 0, 0] });
    [[0.16, 0.2], [0.2, 0.25], [0.21, 0.17]].forEach(([dx, dy], i) => {
      if (i < 2) put(orb(0.028, 14), i ? '#fff4e6' : '#f1c9a0', [x + dx, dy, z + 0.024], { size: [1, 1.25, 1], turn: [0, 0, i] });
      else berry(put, [x + dx, dy, z + 0.022], 0.022);
    });
    const some = chaos(seed + 3);
    for (let i = 0; i < 16; i += 1) put(orb(some(0.004, 0.011)), '#ffffff', [x + some(-0.24, 0.24), some(-0.29, 0.02), z + 0.016], { size: [1.6, 1.3, 0.3] });
  },
  study(put, x, seed, z) {
    openBook(put, [x - 0.08, -0.16, z + 0.006], 0.12 - (seed % 3) * 0.12);
    const colors = ['#d9437f', '#4a7fb5', '#f0b23c', '#5b9b63'];
    [0, 1, 2].forEach((i) => book(put, [x - 0.18, 0.2, z + 0.02 + i * 0.038], colors[(seed + i) % 4], { thick: 0.036, tall: 0.19 - i * 0.015, deep: 0.14, isFlat: true, turn: [0, 0, 0.15 - i * 0.22] }));
    put(spun('ink', [[0, 0], [0.034, 0], [0.036, 0.03], [0.016, 0.04], [0.016, 0.052], [0, 0.052]], 14, 0.003), '#2b3a6b', [x + 0.17, 0.04, z], shiny);
    put(tubeOf([[x + 0.17, 0.04, z + 0.045], [x + 0.2, 0.06, z + 0.1], [x + 0.27, 0.1, z + 0.17]], (part) => 0.003 + Math.sin(part * Math.PI) * 0.018 * (part > 0.3 ? 1 : 0), { sides: 6, flat: 0.25, steps: 10 }), '#fff6fb', [0, 0, 0], { grain: 'hair' });
    [[0.17, -0.19, 0.2], [0.185, -0.17, 0.06]].forEach(([dx, dy, lean], i) => {
      put(box(0.13, 0.17, 0.003, 0.004, 0.001), i ? '#fffdf6' : '#ffeef4', [x + dx, dy, z + 0.003 + i * 0.003], { turn: [0, 0, lean] });
      if (i) for (let k = 0; k < 6; k += 1) put(box(k === 5 ? 0.05 : 0.095, 0.003, 0.001, 0.0005, 0.0004), '#8d7f96', inTurn([x + dx, dy, z + 0.0085], lean, [k === 5 ? -0.022 : 0, 0.06 - k * 0.022, 0]), { turn: [0, 0, lean] });
    });
    put(drum(0.004, 0.004, 0.14, 6, 0), '#ffb52e', [x + 0.17, -0.19, z + 0.013], { turn: [HALF, 0, 0.7, 'ZYX'] });
    [-0.026, 0.026].forEach((dx) => put(hoop(0.021, 0.0028, 18), '#4a2446', [x + 0.06 + dx, 0.09, z + 0.006], { bin: 'gloss' }));
    put(box(0.014, 0.003, 0.003, 0.001, 0.001), '#4a2446', [x + 0.06, 0.092, z + 0.007]);
    if (seed % 2) candle(put, [x + 0.05, 0.22, z], 0.1);
    else cup(put, [x + 0.05, 0.23, z], '#dff0ee', '#8a5a34', 1);
  },
  studio(put, x, seed, z) {
    const paints = ['#e0407f', '#ffc93f', '#4a9fd4', '#5bb163', '#8a55c2'];
    put(web('palette', [30, 3], (u, v) => {
      const reach = 0.16 * (1 + 0.12 * Math.cos(u * TAU - 0.6) + 0.06 * Math.cos(u * TAU * 2));
      const part = v < 0.34 ? 0 : v < 0.67 ? 1 : 0.98;
      return [Math.cos(u * TAU) * reach * part, Math.sin(u * TAU) * reach * part * 0.78, v < 0.7 ? 0.012 : 0];
    }, { isRound: true }), WOODS.light, [x - 0.06, -0.15, z], wood);
    paints.forEach((color, i) => put(orb(0.022, 11), color, [x - 0.06 + Math.cos(0.5 + i * 0.62) * 0.11, -0.15 + Math.sin(0.5 + i * 0.62) * 0.08, z + 0.014], { size: [1.2, 1, 0.5], ...shiny }));
    [['#8fd0c8', -0.16, 0.2], ['#f7d9e6', 0.02, 0.23]].forEach(([color, dx, dy], k) => {
      put(spun('jar', [[0, 0], [0.042, 0], [0.045, 0.012], [0.045, 0.08], [0.04, 0.09], [0.034, 0.09], [0.036, 0.02], [0, 0.02]], 18, 0.004), color, [x + dx, dy, z], shiny);
      for (let i = 0; i < 4; i += 1) {
        const lean = [Math.cos(i * 1.7 + k) * 0.045, Math.sin(i * 1.7 + k) * 0.045];
        put(tubeOf([[x + dx, dy, z + 0.02], [x + dx + lean[0], dy + lean[1], z + 0.16]], 0.0045, { sides: 5, steps: 2 }), WOODS.light, [0, 0, 0]);
        put(tubeOf([[x + dx + lean[0], dy + lean[1], z + 0.16], [x + dx + lean[0] * 1.3, dy + lean[1] * 1.3, z + 0.2]], (part) => 0.0095 * (1 - part * 0.7), { sides: 6, steps: 3 }), paints[(i + k * 2) % 5], [0, 0, 0], { grain: 'hair' });
      }
    });
    paints.slice(0, 3).forEach((color, i) => {
      put(drum(0.014, 0.018, 0.075, 10, 0.004), '#f3eef2', [x + 0.19, -0.2 + i * 0.06, z + 0.016], { turn: [0, HALF, 0.2 * i], ...brass });
      put(drum(0.011, 0.011, 0.016, 9, 0.002), color, [x + 0.142, -0.2 + i * 0.06 - 0.01 * i, z + 0.016], { turn: [0, HALF, 0.2 * i] });
    });
    put(box(0.12, 0.15, 0.006, 0.004, 0.002), '#fffdf6', [x + 0.19, 0.14, z + 0.004], { turn: [0, 0, seed % 2 ? 0.2 : -0.2] });
    put(heartOf(0.06, 0.003, 0.001), '#e0407f', [x + 0.19, 0.14, z + 0.009]);
  },
  vanity(put, x, seed, z) {
    const base = [x, 0.2, z];
    put(drum(0.07, 0.06, 0.014, 20, 0.004), BRASS, [base[0], base[1], z + 0.007], brass);
    put(drum(0.009, 0.009, 0.09, 8, 0.002), BRASS, [base[0], base[1] + 0.02, z + 0.05], brass);
    put(drum(0.1, 0.1, 0.014, 30, 0.004), '#eef4fb', [base[0], base[1], z + 0.16], { turn: [0.85, 0, 0], bin: 'metal' });
    put(hoop(0.102, 0.011, 34), BRASS, [base[0], base[1], z + 0.163], { turn: [0.85, 0, 0], ...brass });
    [['#ff9ecb', -0.2, 0.17, 0.13], ['#b58af0', -0.14, 0.24, 0.1], ['#8fd0c8', 0.19, 0.2, 0.12]].forEach(([color, dx, dy, tall]) => {
      put(spun(`scent ${tall}`, [[0, 0], [0.034, 0], [0.04, 0.03], [0.034, tall * 0.55], [0.01, tall * 0.7], [0.01, tall * 0.8], [0, tall * 0.8]], 16, 0.004), color, [x + dx, dy, z], shiny);
      put(orb(0.017, 11), BRASS, [x + dx, dy, z + tall * 0.9], brass);
    });
    put(drum(0.05, 0.05, 0.02, 22, 0.005), '#fff1f7', [x - 0.12, -0.14, z + 0.01], shiny);
    put(drum(0.042, 0.042, 0.006, 20, 0.002), '#f3b6a0', [x - 0.12, -0.14, z + 0.022], { grain: 'crumb' });
    put(web('puff', [16, 6], (u, v) => [Math.cos(u * TAU) * v * (0.04 + 0.004 * Math.cos(u * TAU * 8)), Math.sin(u * TAU) * v * 0.04, 0.03 * (1 - v ** 3)], { isRound: true }), '#ffc9de', [x - 0.02, -0.19, z], felt);
    [0, 1, 2].forEach((i) => {
      put(drum(0.013, 0.013, 0.04, 11, 0.003), BRASS, [x + 0.08 + i * 0.045, -0.12 - i * 0.03, z + 0.02], brass);
      put(drum(0.009, 0.0095, 0.03, 10, 0.004), ['#d4124a', '#ff6fa0', '#8f1838'][i], [x + 0.08 + i * 0.045, -0.12 - i * 0.03, z + 0.052], shiny);
    });
    put(box(0.05, 0.17, 0.012, 0.02, 0.004), '#8a55c2', [x + 0.24, -0.02, z + 0.008], { turn: [0, 0, 0.3 + (seed % 3) * 0.2], ...shiny });
  },
};
const THEMES = { 'library-a': 'study', 'museum-d': 'studio', 'bakery-b': 'baking', 'theater-b': 'vanity', 'beach-c': 'baking', 'castle-a': 'study' };
export const themeOf = (scene, room) => THEMES[`${scene}-${room}`] ?? 'dining';

const PLANTS = {
  ficus(put, some) {
    for (let i = 0; i < 17; i += 1) {
      const [angle, lean] = [i * 2.4 + some(0, 0.4), 0.25 + (i / 17) * 0.95];
      const [reach, tall] = [0.05 + lean * 0.13, 0.72 - lean * 0.2];
      const top = [Math.cos(angle) * reach, Math.sin(angle) * reach, tall];
      put(tubeOf([[Math.cos(angle) * 0.03, Math.sin(angle) * 0.03, 0.28], [top[0] * 0.5, top[1] * 0.5, tall * 0.78], top], 0.007, { sides: 5, steps: 5 }), '#5d8a3f');
      leaf(put, top, [0, 0.25 - (1.2 - lean) * 0.6, angle], some(0.2, 0.27), GREENS[i % 4], { broad: 0.34, droop: 0.42 });
    }
  },
  spears(put, some) {
    for (let i = 0; i < 15; i += 1) {
      const angle = i * 2.4;
      const reach = 0.03 + (i / 15) * 0.12;
      const lean = 0.12 + (i / 15) * 0.4;
      const tall = some(0.34, 0.5);
      const blade = web(`spear ${i % 3}`, [6, 9], (u, v) => {
        const across = u * 2 - 1;
        const wide = 0.075 * Math.sin(Math.PI * (0.16 + v * 0.84)) ** 0.6;
        const twist = v * (0.5 + (i % 3) * 0.3);
        return [across * wide * Math.cos(twist), across * wide * Math.sin(twist) + across * across * 0.02, v];
      }, { map: [0.4, 1], tone: (u, v) => (Math.abs(u - 0.5) > 0.36 ? [2.4, 1.9, 1.3] : Math.sin(v * 44 + Math.sin(u * 9) * 2) > 0.3 ? [1.3, 1.25, 1.2] : [0.8, 0.86, 0.85]) });
      put(blade, '#3f7f4c', [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.27], { turn: [0, lean, angle, 'ZYX'], size: [1.15, 1.15, tall] });
    }
  },
  fern(put, some) {
    for (let i = 0; i < 13; i += 1) {
      const angle = i * 2.4 + some(-0.1, 0.1);
      const [long, high] = [some(0.26, 0.37), some(0.16, 0.34)];
      const rib = Array.from({ length: 5 }, (_, k) => {
        const part = k / 4;
        return [part * long, 0, 0.3 + Math.sin(part * 2.2) * high - part * part * 0.05];
      });
      const spin = ([x, , z]) => [Math.cos(angle) * x, Math.sin(angle) * x, z];
      put(tubeOf(rib.map(spin), (part) => 0.006 * (1.1 - part), { sides: 4, steps: 8 }), '#4d7f3c');
      for (let k = 2; k < 15; k += 1) {
        const part = k / 15;
        const spot = spin([part * long, 0, 0.3 + Math.sin(part * 2.2) * high - part * part * 0.05]);
        [-1, 1].forEach((side) => leaf(put, spot, [0, 0.15, angle + side * 1.15], 0.11 * Math.sin(Math.PI * (0.1 + part * 0.88)) ** 0.8, GREENS[(i + k) % 4], { broad: 0.2, droop: 0.5 }));
      }
    }
  },
};

export const INDOOR = {
  chair(put, { tint, floor }) {
    CHAIRS[FORMAL.has(floor) ? 'formal' : CAFE.has(floor) ? 'cafe' : 'rustic'](put, tint);
  },
  bed(put, { deep, tint, seed }) {
    const wide = deep - 0.14;
    const [frame, dark] = [pick([WOODS.warm, '#f6e6ec', WOODS.red], seed), pick([WOODS.dark, '#e6c3d2', '#6b2a24'], seed)];
    [-1, 1].forEach((side) => {
      put(box(1.8, 0.05, 0.12, 0.02), frame, [0, side * (wide / 2 - 0.02), 0.15], wood);
      [-0.92, 0.92].forEach((x) => {
        const tall = x < 0 ? 0.62 : 0.34;
        put(spun(`post ${tall}`, [[0, 0], [0.028, 0], [0.036, 0.03], [0.036, tall * 0.5], [0.026, tall * 0.56], [0.038, tall * 0.66], [0.024, tall * 0.78], [0.034, tall * 0.9], [0.02, tall], [0, tall]], 14, 0.004), dark, [x, side * (wide / 2), 0], wood);
        put(orb(0.042, 16), BRASS, [x, side * (wide / 2), tall + 0.03], brass);
        put(hoop(0.026, 0.006, 16), BRASS, [x, side * (wide / 2), tall], brass);
      });
    });
    const board = (tall, name) => once(`board ${wide} ${name}`, () => {
      const shape = new THREE.Shape();
      shape.moveTo(-wide / 2, 0);
      shape.lineTo(wide / 2, 0);
      shape.lineTo(wide / 2, tall * 0.66);
      shape.bezierCurveTo(wide * 0.36, tall * 0.68, wide * 0.24, tall, 0, tall);
      shape.bezierCurveTo(-wide * 0.24, tall, -wide * 0.36, tall * 0.68, -wide / 2, tall * 0.66);
      shape.closePath();
      return slab(shape, 0.03, 0.01, { segments: 2, curve: 10 });
    });
    put(board(0.5, 'head'), frame, [-0.92, 0, 0.12], { turn: [HALF, 0, HALF, 'ZYX'], ...wood });
    put(board(0.22, 'foot'), frame, [0.92, 0, 0.1], { turn: [HALF, 0, HALF, 'ZYX'], ...wood });
    put(tubeOf([[0, -wide * 0.4, 0.42], [0, -wide * 0.2, 0.52], [0, 0, 0.575], [0, wide * 0.2, 0.52], [0, wide * 0.4, 0.42]], 0.012, { sides: 7, steps: 16 }), dark, [-0.9, 0, 0], wood);
    put(heartOf(0.11, 0.012), '#ff9ecb', [-0.888, 0, 0.5], { turn: [HALF, 0, HALF, 'ZYX'], ...shiny });
    put(box(1.78, wide - 0.09, 0.15, 0.08, 0.035), '#fff8f4', [0, 0, 0.255], cloth);
    [0.2, 0.31].forEach((z) => put(piping(1.785, wide - 0.085, 0.08, 0.006), '#f3cfdd', [0, 0, z]));
    const cover = web(`duvet ${wide}`, [38, Math.round(18 + wide * 10)], (u, v) => {
      const x = -0.2 + u * 1.12;
      const half = wide / 2 - 0.012;
      const across = v * 2 - 1;
      const drop = Math.max(0, Math.abs(across) - 0.8) / 0.2;
      const y = Math.sign(across) * Math.min(half, (Math.abs(across) / 0.86) * half) + Math.sign(across) * drop * 0.012 * Math.sin(u * 26);
      const quilt = Math.abs(Math.sin((u * 6.5 + v * (wide * 5.2)) * Math.PI) * Math.sin((u * 6.5 - v * (wide * 5.2)) * Math.PI)) ** 0.42;
      const edge = Math.min(1, (1 - u) / 0.05, u / 0.12);
      return [x, y, 0.33 + (0.034 * quilt + 0.012) * (1 - drop) * edge - drop ** 1.5 * (0.13 + 0.01 * Math.sin(u * 26)) - (1 - edge) * 0.03];
    }, { map: [wide, 1.2] });
    put(cover, tint, [0, 0, 0], cloth);
    for (let i = 0; i < 6; i += 1) for (let k = 0; k < Math.round(wide * 5.2); k += 1) put(orb(0.009, 7), pale(tint, 0.55), [-0.2 + ((i + 0.5 + ((k % 2) - 0.5) * 0.5) / 6.5) * 1.12, ((k + 0.5) / Math.round(wide * 5.2) - 0.5) * (wide - 0.16), 0.352]);
    put(web(`fold ${wide}`, [10, 24], (u, v) => {
      const across = v * 2 - 1;
      const drop = Math.max(0, Math.abs(across) - 0.8) / 0.2;
      const y = Math.sign(across) * Math.min(wide / 2 - 0.004, (Math.abs(across) / 0.86) * (wide / 2 - 0.004));
      return [-0.37 + u * 0.27, y, 0.345 + 0.034 * Math.sin(u ** 0.8 * Math.PI) ** 0.4 + 0.004 * Math.sin(v * 31 + u * 4) - drop ** 1.5 * 0.13];
    }, { map: [wide, 0.24] }), '#fff3f8', [0, 0, 0], cloth);
    [-0.31, -0.16].forEach((x) => put(tubeOf([[x, -wide * 0.42, 0.374], [x, 0, 0.383], [x, wide * 0.42, 0.374]], 0.0035, { sides: 4, steps: 4 }), '#e8679f'));
    put(web(`throw ${wide}`, [12, 24], (u, v) => {
      const across = v * 2 - 1;
      const drop = Math.max(0, Math.abs(across) - 0.8) / 0.2;
      const y = Math.sign(across) * Math.min(wide / 2 + 0.004, (Math.abs(across) / 0.86) * (wide / 2 + 0.004));
      return [0.55 + u * 0.27 + 0.008 * Math.sin(v * 14), y, 0.386 + 0.006 * Math.sin(u * 9 + v * 12) - drop ** 1.5 * 0.17];
    }, { map: [wide * 1.1, 0.27], tone: (u) => (u < 0.12 || u > 0.88 || (u > 0.42 && u < 0.58) ? [1, 1, 1] : [0.99, 0.62, 0.3]) }), '#fff1dc', [0, 0, 0], knit);
    const heads = deep > 1.5 ? [-0.46, 0.46] : [0];
    heads.forEach((y, i) => {
      put(pillow(0.36, 0.64, 0.17, i), '#ffffff', [-0.66, y, 0.4], { turn: [0, -0.3, 0.03 - i * 0.07], ...cloth });
      put(piping(0.355, 0.63, 0.05, 0.007), '#ff9ecb', [-0.66, y, 0.4], { turn: [0, -0.3, 0.03 - i * 0.07] });
      put(pillow(0.27, 0.42, 0.14, i + 3), i ? '#fff1dc' : pale(tint, 0.5), [-0.55, y, 0.44], { turn: [0, -0.5, -0.05 + i * 0.1], ...cloth });
      put(heartOf(0.1, 0.004, 0.002), i ? '#ff9ecb' : '#ffffff', [-0.507, y, 0.503], { turn: [0, -0.5 + 0.1, HALF], ...felt });
    });
  },
  sofa(put, { tint, seed }) {
    const dark = shade(tint, 0.16, '#3a0f38');
    CORNERS.forEach(([x, y]) => put(turnedLeg(0.09, 0.036), WOODS.dark, [x * 0.84, y * 0.3, 0], wood));
    put(box(1.82, 0.74, 0.17, 0.09, 0.03), tint, [0, 0.02, 0.17], cloth);
    put(piping(1.8, 0.72, 0.09, 0.007), pale(tint, 0.4), [0, 0.02, 0.1]);
    for (let i = 0; i < 21; i += 1) stud(put, [-0.8 + i * 0.08, -0.351, 0.125], 0.009, { turn: [HALF, 0, 0] });
    [-0.395, 0.395].forEach((x, i) => cushion(put, [x, -0.075, 0.315], [0.79, 0.58, 0.19], tint, { seed: i + 1 }));
    const back = web('sofa back', [40, 12], (u, v) => {
      const x = (u - 0.5) * 1.66;
      const button = Math.cos((u * 8 + (v > 0.5 ? 0.5 : 0)) * TAU) * 0.5 + 0.5;
      const row = Math.exp(-(((v - 0.33) / 0.1) ** 2)) + Math.exp(-(((v - 0.66) / 0.1) ** 2));
      const dent = 0.028 * button ** 5 * row;
      const roll = Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.4;
      const crest = 0.022 * Math.cos((u - 0.5) * Math.PI);
      return [x, 0.24 - roll * 0.075 + v * 0.1 + dent, 0.33 + v * 0.34 + crest * v];
    }, { map: [1.66, 0.4] });
    put(back, tint, [0, 0, 0], cloth);
    put(web('sofa rear', [30, 8], (u, v) => [(u - 0.5) * 1.68, 0.335 + 0.06 * Math.sin(v * HALF), mix(0.66 + 0.022 * Math.cos((u - 0.5) * Math.PI), 0.12, v)], { map: [1.66, 0.5] }), tint, [0, 0, 0], cloth);
    put(tubeOf(Array.from({ length: 9 }, (_, i) => [(i / 8 - 0.5) * 1.68, 0.335, 0.672 + 0.022 * Math.cos((i / 8 - 0.5) * Math.PI)]), 0.052, { sides: 12, steps: 20 }), tint, [0, 0, 0], cloth);
    [0.33, 0.66].forEach((v, row) => { for (let i = 0; i < 8; i += 1) put(orb(0.013, 9), pale(tint, 0.42), [((i + row * 0.5) / 8 - 0.5 + (row ? 0 : 0.0)) * 1.66 * (row ? 1 : 1), 0.24 - 0.075 * Math.sin(v * Math.PI) ** 0.4 + v * 0.1 + 0.008, 0.33 + v * 0.34 + 0.01], { size: [1, 0.6, 1] }); });
    [-1, 1].forEach((side) => {
      put(box(0.15, 0.68, 0.3, 0.05, 0.02), tint, [side * 0.845, 0, 0.27], cloth);
      put(drum(0.1, 0.1, 0.7, 22, 0.02), tint, [side * 0.855, 0, 0.44], { turn: [HALF, 0, 0], ...cloth });
      put(web('scroll', [30, 3], (u, v) => {
        const angle = u * TAU * 2.2;
        const reach = 0.012 + u * 0.078;
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.007 * Math.sin(v * Math.PI)].map((value, k) => (k < 2 ? value * (1 + (v - 0.5) * 0.16) : value));
      }), dark, [side * 0.855, -0.353, 0.44], { turn: [HALF, 0, 0], size: [side, 1, 1], ...cloth });
      put(hoop(0.096, 0.007, 28), pale(tint, 0.4), [side * 0.855, -0.348, 0.44], { turn: [HALF, 0, 0] });
      stud(put, [side * 0.855, -0.358, 0.44], 0.014, { turn: [HALF, 0, 0] });
    });
    put(pillow(0.31, 0.31, 0.15, 5), '#fff3e2', [-0.6, 0.1, 0.52], { turn: [1.0, 0.1, 0.26], ...cloth });
    put(heartOf(0.13, 0.006, 0.003), '#e0407f', [-0.585, 0.034, 0.566], { turn: [1.0, 0.1, 0.26], ...felt });
    put(pillow(0.27, 0.27, 0.13, 8), pick(['#8fd0c8', '#ffd58a', '#b58af0'], seed), [0.62, 0.12, 0.5], { turn: [1.05, -0.1, -0.3], ...knit });
    put(web('sofa throw', [16, 26], (u, v) => {
      const way = v * 0.72;
      const [y, z] = v < 0.32 ? [-0.345 + 0.006 * Math.sin(u * 9), 0.26 + v * 0.62] : v < 0.4 ? [mix(-0.345, -0.28, (v - 0.32) / 0.08), 0.545 - 0.07 + 0.075 * ((v - 0.32) / 0.08)] : [mix(-0.28, 0.2, (v - 0.4) / 0.6), 0.548 + 0.004 * Math.sin(u * 8 + v * 20)];
      return [0.855 + (u - 0.5) * 0.17 * (way ? 1 : 1), y, z];
    }, { map: [0.2, 0.7], tone: (u, v) => (Math.floor(v * 13) % 3 ? [1, 1, 1] : [0.95, 0.42, 0.62]) }), '#fff7ec', [0, -0.012, 0.0], knit);
  },
  bench(put, { floor, seed }) {
    const slats = floor === 'marble' ? WOODS.warm : WOODS.light;
    [-0.2, -0.067, 0.067, 0.2].forEach((y, i) => put(box(1.8, 0.115, 0.036, 0.014, 0.007), slats, [0, y - 0.02, 0.315 - Math.abs(y) * 0.02 * i * 0.1], wood));
    [[0.45, 0.262], [0.57, 0.292], [0.69, 0.322]].forEach(([z, y]) => put(box(1.8, 0.03, 0.095, 0.012, 0.007), slats, [0, y, z], { turn: [-0.24, 0, 0], ...wood }));
    [-0.72, 0.72].forEach((x) => {
      const iron = { grain: 'hide' };
      put(tubeOf([[x, -0.25, 0.01], [x, -0.23, 0.12], [x, -0.255, 0.24], [x, -0.2, 0.285], [x, 0.16, 0.285], [x, 0.235, 0.34], [x, 0.29, 0.52], [x, 0.35, 0.755]], 0.02, { sides: 7, steps: 28 }), IRON, [0, 0, 0], iron);
      put(tubeOf([[x, 0.16, 0.28], [x, 0.21, 0.16], [x, 0.185, 0.06], [x, 0.25, 0.012]], 0.019, { sides: 7, steps: 12 }), IRON, [0, 0, 0], iron);
      put(tubeOf([[x, -0.17, 0.27], [x, -0.05, 0.21], [x, 0.04, 0.15], [x, 0, 0.09], [x, -0.06, 0.12], [x, -0.03, 0.16]], 0.011, { sides: 6, steps: 20 }), IRON, [0, 0, 0], iron);
      put(tubeOf([[x, 0.3, 0.52], [x, 0.18, 0.5], [x, -0.02, 0.49], [x, -0.2, 0.48], [x, -0.255, 0.43], [x, -0.21, 0.39], [x, -0.175, 0.42]], 0.016, { sides: 7, steps: 26 }), IRON, [0, 0, 0], iron);
      put(tubeOf([[x, -0.21, 0.39], [x, -0.2, 0.33], [x, -0.22, 0.29]], 0.013, { sides: 6, steps: 4 }), IRON, [0, 0, 0], iron);
      [-0.22, -0.087, 0.047, 0.18].forEach((y) => stud(put, [x, y, 0.335], 0.011));
      [[0.45, 0.24], [0.57, 0.27], [0.69, 0.3]].forEach(([z, y]) => stud(put, [x, y, z + 0.006], 0.011, { turn: [HALF - 0.24, 0, 0] }));
      put(orb(0.028, 12), IRON, [x, 0.355, 0.775], iron);
    });
    put(heartOf(0.075, 0.006, 0.003), BRASS, [0, 0.273, 0.575], { turn: [HALF - 0.24, 0, 0], ...brass });
    if (seed % 2) {
      put(web('paper', [6, 5], (u, v) => [(u - 0.5) * 0.24, (v - 0.5) * 0.17, 0.006 + 0.01 * Math.sin(u * Math.PI)]), '#fbf6ea', [0.5, -0.06, 0.332], { turn: [0, 0, 0.3] });
      [0.045, 0.02, 0, -0.02, -0.04].forEach((y, i) => put(box(i ? 0.17 : 0.12, i ? 0.004 : 0.014, 0.002, 0.001, 0.0005), '#6e6172', inTurn([0.5, -0.06, 0.349], 0.3, [0, y, 0]), { turn: [0, 0, 0.3] }));
    }
  },
  tub(put) {
    const shell = web('tub shell', [44, 16], (u, v) => {
      const angle = u * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const square = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4);
      const profile = [[0.62, 0.09], [0.86, 0.12], [0.95, 0.22], [0.98, 0.36], [1.03, 0.44], [1.05, 0.462], [1.02, 0.476], [0.96, 0.465], [0.9, 0.42], [0.86, 0.28], [0.78, 0.17], [0, 0.15]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      const slope = c > 0 ? 0 : 0.05 * c * c * (reach > 0.8 ? 1 : 0);
      return [c * square * reach * 0.84 - 0.01, s * square * reach * 0.385, z + slope * (z > 0.3 ? 1 : 0)];
    }, { isRound: true });
    put(shell, '#ffffff', [0, 0, 0], shiny);
    put(web('tub water', [40, 8], (u, v) => {
      const angle = u * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const square = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4);
      return [c * square * v * 0.735 - 0.01, s * square * v * 0.335, 0.005 * Math.sin(c * v * 16) * Math.cos(s * v * 9)];
    }, { isRound: true, tone: (u, v) => [0.74 + v * 0.2, 0.94 + v * 0.05, 1] }), '#8ed8f2', [0, 0, 0.305], shiny);
    const some = chaos(4);
    for (let i = 0; i < 46; i += 1) {
      const isFar = i > 32;
      const [x, y] = isFar ? [some(0.36, 0.64), some(-0.24, 0.24)] : [some(-0.68, -0.22 - Math.abs(some(-0.2, 0.2))), some(-0.25, 0.25)];
      const r = some(0.02, 0.062);
      put(orb(Number(r.toFixed(2)) || 0.02, 10), i % 5 ? '#ffffff' : '#ffeaf4', [x, y, 0.312 + r * 0.3], shiny);
    }
    put(web('duck', [16, 10], (u, v) => {
      const angle = v * Math.PI;
      const reach = Math.sin(angle);
      return [Math.cos(u * TAU) * reach * 0.07 - 0.02 * Math.cos(angle) * reach, Math.sin(u * TAU) * reach * 0.052, -Math.cos(angle) * 0.036 + (Math.cos(u * TAU) < -0.4 ? 0.022 * reach : 0)];
    }, { isRound: true }), '#ffd23f', [0.1, 0.1, 0.33], { turn: [0, 0, -0.7], ...shiny });
    const duck = [0.1, 0.1, 0.33];
    put(orb(0.038, 16), '#ffd23f', inTurn(duck, -0.7, [0.042, 0, 0.055]), shiny);
    put(cone(0.016, 0.034, 9), '#ff8a2a', inTurn(duck, -0.7, [0.086, 0, 0.05]), { turn: [0, HALF, -0.7, 'ZYX'], size: [0.6, 1.3, 1] });
    [-1, 1].forEach((side) => put(orb(0.006), '#2a1a26', inTurn(duck, -0.7, [0.068, side * 0.019, 0.068]), shiny));
    [[-0.6, -0.27], [0.56, -0.27], [-0.6, 0.27], [0.56, 0.27]].forEach(([x, y]) => {
      const out = [Math.sign(x) * 0.05, Math.sign(y) * 0.05];
      put(tubeOf([[x, y, 0.15], [x + out[0] * 1.3, y + out[1] * 1.3, 0.11], [x + out[0], y + out[1], 0.05], [x + out[0] * 1.5, y + out[1] * 1.5, 0.018]], (part) => 0.04 - part * 0.016, { sides: 8, steps: 9 }), BRASS, [0, 0, 0], brass);
      [-0.6, 0, 0.6].forEach((turn) => put(orb(0.016, 9), BRASS, [x + out[0] * 1.5 + Math.cos(Math.atan2(out[1], out[0]) + turn) * 0.026, y + out[1] * 1.5 + Math.sin(Math.atan2(out[1], out[0]) + turn) * 0.026, 0.014], brass));
    });
    put(tubeOf([[0.9, 0, 0.02], [0.9, 0, 0.42], [0.9, 0, 0.58], [0.85, 0, 0.665], [0.76, 0, 0.66], [0.715, 0, 0.585]], (part) => (part > 0.94 ? 0.027 : 0.019), { sides: 9, steps: 26 }), BRASS, [0, 0, 0], brass);
    put(drum(0.045, 0.036, 0.02, 16, 0.005), BRASS, [0.9, 0, 0.012], brass);
    [-0.085, 0.085].forEach((y) => {
      put(drum(0.013, 0.013, 0.09, 9, 0.002), BRASS, [0.9, y / 2, 0.52], { turn: [HALF, 0, 0], ...brass });
      put(drum(0.018, 0.02, 0.03, 12, 0.004), BRASS, [0.9, y, 0.53], brass);
      [0, HALF].forEach((turn) => put(drum(0.008, 0.008, 0.075, 8, 0.002), '#ffffff', [0.9, y, 0.553], { turn: [0, HALF, turn + 0.4, 'ZYX'], ...shiny }));
      put(orb(0.012, 9), y > 0 ? '#e0407f' : '#4a9fd4', [0.9, y, 0.56], shiny);
    });
    put(box(0.1, 0.86, 0.018, 0.012, 0.006), WOODS.light, [0.3, 0, 0.487], wood);
    put(box(0.07, 0.1, 0.028, 0.02, 0.01), '#ffb0d0', [0.3, -0.12, 0.51], shiny);
    candle(put, [0.3, 0.13, 0.496], 0.05, 0.026, '#fff1dc');
    put(web('tub towel', [12, 22], (u, v) => {
      const over = v < 0.42 ? [-0.425 - 0.004 * Math.sin(u * 14), 0.17 + v * 0.71] : v < 0.58 ? [mix(-0.42, -0.35, (v - 0.42) / 0.16), 0.468 + 0.028 * Math.sin(((v - 0.42) / 0.16) * Math.PI)] : [-0.345 + 0.01 * (v - 0.58), 0.47 - (v - 0.58) * 0.35];
      return [(u - 0.5) * 0.3, over[0], over[1]];
    }, { map: [0.3, 0.6], tone: (u, v) => (v > 0.07 && v < 0.15 ? [0.95, 0.3, 0.55] : [1, 1, 1]) }), '#fff6fa', [-0.18, 0, 0], felt);
  },
  table(put, {
    length, seed, tint, theme = 'dining', floor,
  }) {
    const long = length - 0.14;
    const [top, legs] = theme === 'baking' ? ['#fbf3ee', WOODS.pale] : FORMAL.has(floor) ? [WOODS.red, '#6b2a24'] : [WOODS.warm, WOODS.dark];
    CORNERS.forEach(([x, y]) => put(turnedLeg(0.44, 0.045), legs, [x * (long / 2 - 0.09), y * 0.3, 0], wood));
    [-0.3, 0.3].forEach((y) => put(box(long - 0.2, 0.026, 0.07, 0.008, 0.004), legs, [0, y, 0.41], wood));
    [-1, 1].forEach((side) => put(box(0.026, 0.56, 0.07, 0.008, 0.004), legs, [side * (long / 2 - 0.09), 0, 0.41], wood));
    if (theme === 'baking') put(box(long, 0.84, 0.05, 0.06, 0.016), top, [0, 0, 0.475], marble);
    else [-0.315, -0.105, 0.105, 0.315].forEach((y, i) => put(box(long, 0.206, 0.045, i === 0 || i === 3 ? 0.05 : 0.004, 0.007), top, [0, y, 0.475], wood));
    knob(put, [0, -0.318, 0.41], 0.014);
    const level = 0.5;
    if (theme === 'dining') {
      put(web(`runner ${long}`, [8, 20], (u, v) => [(v - 0.5) * (long - 0.14), (u - 0.5) * 0.3, 0.004 + 0.002 * Math.sin(v * 24 + u * 6)], {
        map: [0.3, long],
        tone: (u) => (u < 0.1 || u > 0.9 ? [1.6, 1.4, 1.3] : [1, 1, 1]),
      }), tint, [0, 0.13, level], cloth);
      [-1, 1].forEach((side) => fringe(put, [[side * (long / 2 - 0.07), 0.13 + side * 0.14], [side * (long / 2 - 0.07), 0.13 - side * 0.14]], level + 0.004, '#fff1dc', 14, 0.03));
    }
    for (let i = 0; i < length; i += 1) TABLES[theme](put, i - (length - 1) / 2, seed + i, level);
  },
  plant(put, { seed }) {
    const some = chaos(seed);
    const color = pick(['#e2745c', '#f1b9cf', '#6f9bb8', '#fff3e6'], seed);
    put(spun('saucer pot', [[0, 0], [0.2, 0], [0.235, 0.024], [0.225, 0.03], [0, 0.02]], 30, 0.004), shade(color, 0.12), [0, 0, 0], stone);
    put(web('pot', [40, 14], (u, v) => {
      const profile = [[0, 0.02], [0.155, 0.02], [0.17, 0.04], [0.205, 0.14], [0.226, 0.24], [0.248, 0.246], [0.254, 0.262], [0.254, 0.305], [0.244, 0.316], [0.222, 0.312], [0.215, 0.27], [0, 0.268]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      const flute = z > 0.05 && z < 0.235 && reach > 0.16 ? 0.006 * Math.cos(u * TAU * 20) : 0;
      return [Math.cos(u * TAU) * (reach + flute), Math.sin(u * TAU) * (reach + flute), z];
    }, { isRound: true }), color, [0, 0, 0], { grain: seed % 2 ? 'plain' : 'stone', bin: seed % 2 ? 'gloss' : 'matte' });
    put(hoop(0.2555, 0.005, 40), BRASS, [0, 0, 0.283], brass);
    put(web('soil', [18, 6], (u, v) => [Math.cos(u * TAU) * v * 0.217, Math.sin(u * TAU) * v * 0.217, 0.02 * (1 - v * v) + 0.006 * Math.sin(u * 31 + v * 19)], { isRound: true }), '#5a3726', [0, 0, 0.278], { grain: 'crumb' });
    for (let i = 0; i < 9; i += 1) put(orb(some(0.009, 0.018), 7), pick(['#c9b8a8', '#a08c80', '#efe3d8'], i), [Math.cos(i * 0.7) * 0.185, Math.sin(i * 0.7) * 0.185, 0.29], { size: [1.3, 1, 0.7], ...stone });
    PLANTS[pick(['ficus', 'fern', 'spears'], seed)](put, some);
  },
  tv(put) {
    CORNERS.forEach(([x, y]) => put(turnedLeg(0.09, 0.024), WOODS.dark, [x * 0.38, 0.13 + y * 0.17, 0], wood));
    put(box(0.9, 0.46, 0.2, 0.03, 0.01), WOODS.warm, [0, 0.12, 0.185], wood);
    put(box(0.94, 0.5, 0.022, 0.03, 0.007), WOODS.dark, [0, 0.12, 0.292], wood);
    [-0.29, 0.29].forEach((x) => {
      put(box(0.26, 0.014, 0.15, 0.012, 0.004), WOODS.light, [x, -0.113, 0.185], wood);
      knob(put, [x - Math.sign(x) * 0.09, -0.12, 0.19], 0.012);
    });
    [0, 1, 2, 3].forEach((i) => put(box(0.26, 0.01, 0.012, 0.004, 0.003), '#4a2c20', [0, -0.112, 0.13 + i * 0.034]));
    const lean = 0.82;
    const at = on(lean, [0.1, 0.57]);
    const flat = { turn: [lean, 0, 0] };
    put(box(0.2, 0.14, 0.016, 0.03, 0.006), '#2a2436', [0, 0.17, 0.31], shiny);
    put(tubeOf([[0, 0.17, 0.31], [0, 0.21, 0.42], [0, 0.17, 0.53]], 0.03, { sides: 8, steps: 6 }), '#2a2436', [0, 0, 0], shiny);
    put(box(0.9, 0.56, 0.05, 0.035, 0.014), '#2a2436', at(0, 0), { ...flat, ...shiny });
    put(web('screen', [2, 8], (u, v) => [(u - 0.5) * 0.83, (v - 0.5) * 0.48, 0], { tone: (u, v) => [mix(1, 0.2, v), mix(0.45, 0.42, v), mix(0.55, 0.92, v)] }), '#ffffff', at(0, 0.006, 0.026), { ...flat, ...shiny });
    const hills = (name, wave) => web(name, [36, 1], (u, v) => [(u - 0.5) * 0.83, -0.24 + v * wave(u), 0]);
    put(drum(0.058, 0.058, 0.001, 30, 0), '#fff0a0', at(0.19, 0.11, 0.0268), { ...flat, ...shiny });
    put(hills('far hills', (u) => 0.17 + 0.045 * Math.sin(u * 7 + 0.6)), '#ec7bb0', at(0, 0.006, 0.0276), { ...flat, ...shiny });
    put(hills('mid hills', (u) => 0.12 + 0.04 * Math.sin(u * 9 + 3)), '#a45bb0', at(0, 0.006, 0.0282), { ...flat, ...shiny });
    put(hills('near hills', (u) => 0.07 + 0.028 * Math.sin(u * 11 + 2)), '#3f8f94', at(0, 0.006, 0.0288), { ...flat, ...shiny });
    [[-0.3, 0.16], [0.02, 0.13]].forEach(([x, y]) => [-0.026, 0, 0.028].forEach((dx, i) => put(orb(0.026, 10), '#ffffff', at(x + dx, y + (i === 1 ? 0.01 : 0), 0.027), { turn: [lean, 0, 0], size: [1.1, i === 1 ? 0.9 : 0.62, 0.04] })));
    put(heartOf(0.13, 0.004, 0.002), '#ffffff', at(-0.17, 0.06, 0.029), { ...flat, ...shiny });
    put(orb(0.006), '#ff4f7f', at(0.4, -0.262, 0.026), shiny);
    put(box(0.09, 0.012, 0.004, 0.003, 0.001), '#8d849a', at(0, -0.262, 0.026), { ...flat, bin: 'metal' });
    put(box(0.05, 0.13, 0.016, 0.012, 0.005), '#2a2436', [0.36, -0.03, 0.312], { turn: [0, 0, 0.5] });
    for (let i = 0; i < 6; i += 1) put(orb(0.005), i ? '#d9d3e0' : '#ff4f7f', inTurn([0.36, -0.03, 0.322], 0.5, [(i % 2) * 0.018 - 0.009, 0.045 - Math.floor(i / 2) * 0.026, 0]));
    put(web('pad', [18, 8], (u, v) => {
      const angle = u * TAU;
      return [Math.cos(angle) * v * 0.07, Math.sin(angle) * v * (0.035 + 0.012 * Math.cos(angle * 2)) - (Math.abs(Math.cos(angle)) > 0.7 ? 0.014 * v : 0), 0.018 * (1 - v ** 4)];
    }, { isRound: true }), '#f4eef6', [-0.33, -0.04, 0.303], { turn: [0, 0, -0.3] });
    [[-0.033, 0.004, '#4a4456'], [0.026, 0.012, '#e0407f'], [0.04, -0.002, '#4a9fd4']].forEach(([dx, dy, color]) => put(orb(0.009, 8), color, inTurn([-0.33, -0.04, 0.322], -0.3, [dx, dy, 0]), shiny));
  },
  shelf(put, { seed }) {
    const some = chaos(seed);
    const colors = ['#d9437f', '#4a7fb5', '#f0b23c', '#5b9b63', '#8a55c2', '#e97a4d', '#f4e6d6', '#2f8f8c'];
    put(box(0.94, 0.03, 0.6, 0.006, 0.004), WOODS.dark, [0, 0.365, 0.32], wood);
    [-0.455, 0.455].forEach((x) => {
      put(box(0.045, 0.44, 0.6, 0.008, 0.005), WOODS.warm, [x, 0.16, 0.31], wood);
      put(box(0.024, 0.014, 0.5, 0.006, 0.004), WOODS.light, [x, -0.064, 0.32], wood);
    });
    [0.055, 0.32].forEach((z) => put(box(0.89, 0.42, 0.03, 0.006, 0.005), WOODS.warm, [0, 0.16, z], wood));
    put(box(0.98, 0.02, 0.06, 0.006, 0.004), WOODS.dark, [0, -0.055, 0.03], wood);
    put(box(1, 0.49, 0.03, 0.018, 0.009), WOODS.warm, [0, 0.15, 0.615], wood);
    put(box(0.97, 0.46, 0.02, 0.012, 0.006), WOODS.dark, [0, 0.155, 0.592], wood);
    [0.07, 0.335].forEach((z, row) => {
      let x = -0.42;
      while (x < 0.38) {
        const thick = Number(some(0.034, 0.062).toFixed(3));
        if (row && x > 0.1 && x < 0.2) {
          put(spun('globe', [[0, 0], [0.04, 0], [0.012, 0.016], [0.012, 0.04], [0, 0.04]], 14, 0.003), BRASS, [x + 0.06, 0.05, z], brass);
          put(orb(0.052, 18), '#6cc0dc', [x + 0.06, 0.05, z + 0.092], shiny);
          x += 0.15;
          continue;
        }
        book(put, [x + thick / 2, 0.03 + some(-0.015, 0.02), z], pick(colors, some(0, 8)), { thick, tall: Number(some(0.17, 0.225).toFixed(3)), deep: 0.15, turn: [0, some(0, 1) > 0.88 ? -0.12 : 0, 0] });
        x += thick + 0.004;
      }
    });
    const top = 0.63;
    if (seed % 3 === 0) {
      [0, 1, 2].forEach((i) => book(put, [-0.26, 0.15, top + 0.022 + i * 0.042], colors[(seed + i * 3) % 8], { thick: 0.04, tall: 0.26 - i * 0.02, deep: 0.19, isFlat: true, turn: [0, 0, some(-0.3, 0.3)] }));
      apple(put, [-0.26, 0.15, top + 0.165], '#e0363f', 0.042);
      let x = 0.02;
      for (let i = 0; i < 6; i += 1) {
        const thick = 0.05 + (i % 3) * 0.008;
        book(put, [x, 0.17, top], colors[(seed + i * 3 + 1) % 8], { thick, tall: 0.18 + ((i * 5) % 4) * 0.012, deep: 0.15, turn: [0, i === 5 ? -0.2 : 0, 0] });
        x += thick + 0.006;
      }
    } else if (seed % 3 === 1) {
      put(spun('globe foot', [[0, 0], [0.09, 0], [0.09, 0.012], [0.03, 0.03], [0.018, 0.08], [0, 0.08]], 20, 0.004), BRASS, [-0.24, 0.16, top], brass);
      put(web('world', [30, 18], (u, v) => [Math.cos(u * TAU) * Math.sin(v * Math.PI) * 0.115, Math.sin(u * TAU) * Math.sin(v * Math.PI) * 0.115, -Math.cos(v * Math.PI) * 0.115], {
        isRound: true, tone: (u, v) => (Math.sin(u * 13 + 1) * Math.sin(v * 9) + Math.sin(u * 25 + v * 14) * 0.5 > 0.32 ? [0.5, 0.95, 0.42] : [1, 1, 1]),
      }), '#6cc0dc', [-0.24, 0.16, top + 0.195], { turn: [0, 0.4, 0], ...shiny });
      put(hoop(0.128, 0.006, 36), BRASS, [-0.24, 0.16, top + 0.195], { turn: [HALF, 0.4, 0], ...brass });
      openBook(put, [0.05, 0.12, top + 0.006], 0.2);
      vase(put, [0.33, 0.19, top], seed, 0.95);
    } else {
      put(box(0.2, 0.03, 0.24, 0.012, 0.006), BRASS, [-0.3, 0.24, top + 0.12], { turn: [-0.3, 0, 0], ...brass });
      put(box(0.16, 0.01, 0.2, 0.004, 0.002), '#ffd9e8', [-0.3, 0.224, top + 0.123], { turn: [-0.3, 0, 0] });
      put(heartOf(0.1, 0.006), '#e0407f', [-0.3, 0.214, top + 0.125], { turn: [HALF - 0.3, 0, 0] });
      let x = -0.12;
      for (let i = 0; i < 5; i += 1) {
        const thick = 0.045 + (i % 2) * 0.014;
        book(put, [x, 0.17, top], colors[(seed + i * 2) % 8], { thick, tall: 0.17 + ((i * 3) % 4) * 0.014, deep: 0.15 });
        x += thick + 0.004;
      }
      put(web('small pot', [16, 6], (u, v) => [Math.cos(u * TAU) * (0.04 + v * 0.02), Math.sin(u * TAU) * (0.04 + v * 0.02), v * 0.075], { isRound: true }), '#e2745c', [0.31, 0.15, top], stone);
      round(3, (turn) => round(9, (angle) => leaf(put, [0.31, 0.15, top + 0.07 + turn * 0.012], [0, -0.2 - turn * 0.18, angle + turn], 0.11 - turn * 0.012, GREENS[Math.round(turn) % 4], { broad: 0.2, droop: 0.3 })));
    }
  },
  lamp(put, { seed }) {
    const trim = pick(['#e8679f', '#5aa7a3', '#8a55c2'], seed);
    put(spun('lamp foot', [[0, 0], [0.19, 0], [0.195, 0.012], [0.17, 0.026], [0.13, 0.03], [0.12, 0.044], [0.05, 0.06], [0.03, 0.09], [0, 0.09]], 34, 0.004), BRASS, [0, 0, 0], brass);
    put(spun('lamp stem', [[0, 0], [0.016, 0], [0.016, 0.1], [0.034, 0.125], [0.034, 0.145], [0.015, 0.17], [0.015, 0.36], [0.026, 0.375], [0.015, 0.39], [0.013, 0.48], [0, 0.48]], 16, 0.004), BRASS, [0, 0, 0.08], brass);
    const pleated = (name, grow, tall) => web(name, [96, 5], (u, v) => {
      const pleat = 0.0055 * Math.cos(u * TAU * 32);
      const reach = mix(0.325, 0.185, v ** 0.82) + pleat + grow;
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, v * tall];
    }, { isRound: true, tone: (u, v) => [1, 0.96 + v * 0.04, 0.82 + v * 0.18] });
    put(pleated('lamp shade', 0, 0.27), '#ffe9b6', [0, 0, 0.5], cloth);
    [[0.328, 0.502, 0.011], [0.188, 0.77, 0.009]].forEach(([r, z, thick]) => put(hoop(r, thick, 44), trim, [0, 0, z], cloth));
    [[0.324, 0.508], [0.192, 0.764]].forEach(([r, z]) => put(hoop(r + 0.004, 0.004, 44), BRASS, [0, 0, z + 0.012], brass));
    round(26, (angle) => {
      put(drum(0.002, 0.002, 0.02, 4, 0), trim, [Math.cos(angle) * 0.329, Math.sin(angle) * 0.329, 0.486]);
      put(orb(0.0125, 8), trim, [Math.cos(angle) * 0.329, Math.sin(angle) * 0.329, 0.468], felt);
    });
    put(web('lamp glow', [24, 3], (u, v) => [Math.cos(u * TAU) * v * 0.178, Math.sin(u * TAU) * v * 0.178, 0], { isRound: true, tone: (u, v) => [1, 1 - v * 0.06, 0.94 - v * 0.24] }), '#fffbe4', [0, 0, 0.738], shiny);
    round(3, (angle) => put(drum(0.004, 0.004, 0.18, 5, 0), BRASS, [Math.cos(angle) * 0.09, Math.sin(angle) * 0.09, 0.772], { turn: [0, HALF, angle, 'ZYX'], ...brass }));
    put(orb(0.05, 18), '#fffdf0', [0, 0, 0.762], { size: [1, 1, 0.8], ...shiny });
    put(spun('finial', [[0, 0], [0.012, 0], [0.02, 0.018], [0.009, 0.034], [0.014, 0.046], [0, 0.066]], 12, 0.002), BRASS, [0, 0, 0.795], brass);
    for (let i = 0; i < 7; i += 1) put(orb(0.0055), BRASS, [0.2, -0.19, 0.49 - i * 0.016], brass);
    put(orb(0.013, 9), trim, [0.2, -0.19, 0.372], shiny);
  },
  stove(put) {
    CORNERS.forEach(([x, y]) => put(drum(0.026, 0.03, 0.04, 10, 0.004), IRON, [x * 0.35, 0.04 + y * 0.3, 0.02]));
    put(box(0.86, 0.74, 0.47, 0.04, 0.014), '#fbf6f3', [0, 0.05, 0.27], shiny);
    put(box(0.88, 0.77, 0.02, 0.04, 0.007), STEEL, [0, 0.04, 0.505], brass);
    put(box(0.8, 0.6, 0.012, 0.03, 0.004), '#352c40', [0, 0.05, 0.517], { grain: 'hide' });
    put(box(0.86, 0.05, 0.1, 0.02, 0.01), '#fbf6f3', [0, 0.4, 0.56], shiny);
    put(drum(0.032, 0.032, 0.012, 20, 0.003), '#fffaf2', [0, 0.371, 0.565], { turn: [HALF - 0.2, 0, 0] });
    put(hoop(0.032, 0.004, 22), BRASS, [0, 0.366, 0.565], { turn: [HALF - 0.2, 0, 0], ...brass });
    put(box(0.6, 0.02, 0.25, 0.025, 0.007), '#fbf6f3', [0, -0.328, 0.21], shiny);
    put(box(0.44, 0.012, 0.15, 0.02, 0.004), '#3a2a35', [0, -0.34, 0.2], shiny);
    put(box(0.4, 0.01, 0.045, 0.012, 0.003), '#ff9440', [0, -0.341, 0.15], shiny);
    put(drum(0.013, 0.013, 0.46, 9, 0.004), STEEL, [0, -0.38, 0.32], { turn: [0, HALF, 0], ...brass });
    [-0.19, 0.19].forEach((x) => put(drum(0.009, 0.009, 0.05, 7, 0), STEEL, [x, -0.355, 0.32], { turn: [HALF, 0, 0], ...brass }));
    put(web('tea towel', [8, 14], (u, v) => [(u - 0.5) * 0.12, v < 0.5 ? -0.396 : -0.362, v < 0.5 ? 0.17 + v * 0.32 : 0.33 - (v - 0.5) * 0.2], { map: [0.12, 0.3], tone: (u, v) => (Math.floor(u * 6) % 2 && Math.floor(v * 16) % 2 ? [0.9, 0.25, 0.5] : [1, 1, 1]) }), '#fff6fa', [0.1, 0, 0], cloth);
    [-0.33, -0.2, 0.2, 0.33].forEach((x, i) => {
      put(drum(0.034, 0.034, 0.012, 16, 0.003), STEEL, [x, -0.323, 0.43], { turn: [HALF, 0, 0], ...brass });
      put(drum(0.026, 0.024, 0.03, 14, 0.005), '#e0407f', [x, -0.342, 0.43], { turn: [HALF, 0, 0], ...shiny });
      put(box(0.005, 0.006, 0.026, 0.002, 0.001), '#ffffff', [x + Math.sin(i) * 0.008, -0.36, 0.43 + Math.cos(i) * 0.006], { turn: [0, i * 0.7, 0] });
    });
    [[-0.2, -0.085], [0.2, -0.085], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, y]) => {
      put(drum(0.12, 0.12, 0.004, 26, 0.001), '#241d2c', [x, y, 0.524], shiny);
      put(drum(0.035, 0.045, 0.014, 16, 0.003), '#8d8498', [x, y, 0.531], brass);
      round(18, (angle) => put(cone(0.0065, 0.024, 5), '#6fc3ff', [x + Math.cos(angle) * 0.05, y + Math.sin(angle) * 0.05, 0.543], shiny));
      put(hoop(0.115, 0.0075, 28), IRON, [x, y, 0.556]);
      [0, HALF].forEach((turn) => put(box(0.27, 0.013, 0.013, 0.004, 0.003), IRON, [x, y, 0.558], { turn: [0, 0, turn] }));
    });
    const pot = [-0.2, 0.2, 0.566];
    put(web('kettle', [32, 12], (u, v) => {
      const profile = [[0, 0], [0.1, 0], [0.128, 0.02], [0.135, 0.06], [0.118, 0.11], [0.075, 0.142], [0.06, 0.146], [0, 0.15]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, z];
    }, { isRound: true }), '#5fb0d4', pot, shiny);
    put(spun('kettle lid', [[0, 0], [0.062, 0], [0.056, 0.012], [0.02, 0.024], [0, 0.026]], 22, 0.003), '#8fd0ea', [pot[0], pot[1], 0.71], shiny);
    put(orb(0.018, 12), '#ffffff', [pot[0], pot[1], 0.748], shiny);
    put(tubeOf([[pot[0] - 0.11, pot[1] - 0.05, 0.62], [pot[0] - 0.165, pot[1] - 0.08, 0.655], [pot[0] - 0.19, pot[1] - 0.095, 0.715]], (part) => 0.026 - part * 0.013, { sides: 9, steps: 8 }), '#5fb0d4', [0, 0, 0], shiny);
    put(tubeOf([[pot[0] - 0.095, pot[1] + 0.02, 0.685], [pot[0] - 0.05, pot[1] + 0.012, 0.79], [pot[0] + 0.05, pot[1] - 0.012, 0.79], [pot[0] + 0.095, pot[1] - 0.02, 0.685]], 0.011, { sides: 8, steps: 16 }), WOODS.dark, [0, 0, 0], wood);
    const pan = [0.2, -0.085, 0.566];
    put(spun('pan', [[0, 0], [0.105, 0], [0.13, 0.034], [0.124, 0.036], [0.1, 0.01], [0, 0.008]], 30, 0.003), '#3a3344', pan, brass);
    FRY(put, [pan[0] - 0.02, pan[1] + 0.012, pan[2] + 0.009]);
    put(tubeOf([[pan[0] + 0.1, pan[1] - 0.075, 0.592], [pan[0] + 0.18, pan[1] - 0.14, 0.612], [pan[0] + 0.24, pan[1] - 0.19, 0.616]], (part) => 0.011 + part * 0.005, { sides: 8, flat: 0.7, steps: 7 }), WOODS.warm, [0, 0, 0], wood);
    put(spun('saucepan', [[0, 0], [0.09, 0], [0.095, 0.008], [0.095, 0.075], [0.099, 0.08], [0.091, 0.08], [0.088, 0.02], [0, 0.02]], 28, 0.003), '#f08bb4', [0.2, 0.2, 0.566], shiny);
    put(drum(0.088, 0.088, 0.004, 26, 0), '#d9432f', [0.2, 0.2, 0.622], shiny);
    [[0.03, 0.02], [-0.03, 0.03], [0, -0.035], [-0.045, -0.02]].forEach(([dx, dy], i) => put(orb(0.014, 9), pick(['#ff8f2f', '#8cc563'], i), [0.2 + dx, 0.2 + dy, 0.624], { size: [1.2, 1, 0.5] }));
    put(tubeOf([[0.2, 0.2, 0.62], [0.13, 0.25, 0.7], [0.08, 0.285, 0.76]], 0.007, { sides: 6, steps: 5 }), WOODS.light, [0, 0, 0], wood);
  },
  fridge(put) {
    const coat = '#9fdad3';
    const deep = '#7fc2bb';
    CORNERS.forEach(([x, y]) => put(drum(0.024, 0.028, 0.03, 9, 0.004), STEEL, [x * 0.33, 0.16 + y * 0.2, 0.015], brass));
    put(box(0.8, 0.04, 0.73, 0.02, 0.01), coat, [0, 0.4, 0.395], shiny);
    [-0.38, 0.38].forEach((x) => put(box(0.045, 0.52, 0.73, 0.015, 0.012), coat, [x, 0.16, 0.395], shiny));
    [0.045, 0.745].forEach((z) => put(box(0.8, 0.52, 0.05, 0.05, 0.02), coat, [0, 0.16, z], shiny));
    put(box(0.72, 0.012, 0.66, 0.006, 0.004), '#f2fbff', [0, 0.374, 0.395]);
    [-0.352, 0.352].forEach((x) => put(box(0.01, 0.46, 0.64, 0.004, 0.003), '#f2fbff', [x, 0.15, 0.395]));
    [0.28, 0.5].forEach((z) => {
      put(box(0.69, 0.42, 0.01, 0.006, 0.003), '#d9f1fa', [0, 0.14, z], shiny);
      put(box(0.69, 0.012, 0.016, 0.004, 0.003), STEEL, [0, -0.072, z], brass);
    });
    put(box(0.69, 0.4, 0.13, 0.02, 0.008), '#c9ecf4', [0, 0.14, 0.14], shiny);
    [['#6fb556', -0.22], ['#ff8f2f', -0.07], ['#e8434f', 0.08], ['#8a55c2', 0.22]].forEach(([color, x]) => apple(put, [x, 0.02, 0.22], color, 0.048));
    bottle(put, [-0.27, 0.05, 0.285], '#fff6fb', 0.2, '#8fc7e8');
    bottle(put, [-0.17, 0.08, 0.285], '#ff9d3f', 0.19, '#fff3dc');
    put(box(0.13, 0.1, 0.07, 0.01, 0.006), '#ffd84f', [-0.02, 0.04, 0.32], { grain: 'crumb' });
    [[0.2, 0.02], [0.27, 0.05], [0.21, 0.09]].forEach(([x, y]) => put(orb(0.03, 13), '#f4d3ae', [x, y, 0.315], { size: [1, 1, 1.25] }));
    put(spun('leftover', [[0, 0], [0.07, 0], [0.09, 0.05], [0.082, 0.05], [0, 0.03]], 22, 0.004), '#f08bb4', [0.2, 0.06, 0.505], shiny);
    put(orb(0.06, 16), '#f2c96b', [0.2, 0.06, 0.54], { size: [1, 1, 0.5], grain: 'crumb' });
    put(web('cake box', [4, 4], (u, v) => [(u - 0.5) * 0.24, (v - 0.5) * 0.2, 0.004 * Math.sin(u * 9)]), '#ffe3ee', [-0.17, 0.08, 0.59]);
    put(box(0.24, 0.2, 0.08, 0.008, 0.004), '#ffc4de', [-0.17, 0.08, 0.547]);
    const lean = -0.05;
    const door = (x, y, z) => inTurn([-0.41, -0.09, 0], lean, [x, y, z]);
    const flat = { turn: [0, 0, lean] };
    put(box(0.05, 0.42, 0.7, 0.02, 0.014), coat, door(0, -0.21, 0.4), { ...flat, ...shiny });
    put(box(0.01, 0.35, 0.6, 0.01, 0.003), '#f2fbff', door(0.029, -0.21, 0.4), flat);
    [0.18, 0.42].forEach((z, k) => {
      put(box(0.07, 0.35, 0.012, 0.01, 0.004), '#d9f1fa', door(0.066, -0.21, z), { ...flat, ...shiny });
      put(box(0.01, 0.35, 0.05, 0.004, 0.003), '#d9f1fa', door(0.1, -0.21, z + 0.025), { ...flat, ...shiny });
      [0, 1, 2, 3].forEach((i) => (k ? bottle(put, door(0.064, -0.08 - i * 0.086, z + 0.006), pick(['#e8434f', '#f0b23c', '#6fb556', '#7a4326'], i), 0.17) : put(orb(0.026, 12), i % 2 ? '#fff4e6' : '#f4d3ae', door(0.064, -0.09 - i * 0.076, z + 0.036), { size: [1, 1, 1.25] })));
    });
    put(tubeOf([[0, 0, 0], [-0.04, 0, 0.02], [-0.045, 0, 0.12], [-0.04, 0, 0.22], [0, 0, 0.24]], 0.012, { sides: 8, steps: 14 }), STEEL, door(-0.024, -0.37, 0.34), { ...flat, ...brass });
    [[-0.2, 0.6, '#e0407f'], [-0.13, 0.5, '#ffc93f'], [-0.3, 0.52, '#4a9fd4']].forEach(([y, z, color]) => put(heartOf(0.05, 0.006), color, door(-0.03, y, z), { turn: [HALF, 0, lean - HALF, 'ZYX'], ...shiny }));
    put(box(0.004, 0.1, 0.12, 0.002, 0.001), '#fff6d8', door(-0.028, -0.2, 0.52), flat);
    put(box(0.15, 0.1, 0.2, 0.006, 0.004), '#ffc93f', [0.22, 0.26, 0.87], { turn: [0, 0, -0.12] });
    put(heartOf(0.08, 0.004, 0.002), '#e0407f', [0.214, 0.206, 0.88], { turn: [HALF, 0, -0.12, 'ZYX'] });
    put(box(0.1, 0.08, 0.004, 0.003, 0.001), '#ffffff', [0.22, 0.26, 0.972], { turn: [0, 0, -0.12] });
    BASKET(put, [-0.16, 0.17, 0.77]);
    put(box(0.07, 0.01, 0.02, 0.004, 0.003), deep, [0.27, -0.102, 0.745], shiny);
  },
  fire(put, { seed }) {
    const some = chaos(seed);
    const bricks = ['#c96350', '#b84f42', '#da7862', '#a94438', '#cf6e57'];
    const brick = (at, size) => put(box(...size, 0.012, 0.007), pick(bricks, some(0, 5)), at, { grain: 'brick' });
    put(box(0.97, 0.3, 0.63, 0.01, 0.006), '#e7cfc4', [0, 0.28, 0.315], stone);
    put(box(0.56, 0.05, 0.46, 0.01, 0.004), '#3a2028', [0, 0.115, 0.26], { grain: 'brick' });
    for (let row = 0; row < 6; row += 1) {
      const z = 0.06 + row * 0.089;
      [-1, 1].forEach((side) => {
        const cut = row % 2 ? [0.125, 0.07] : [0.07, 0.125];
        brick([side * (0.485 - cut[0] / 2), 0.1, z], [cut[0], 0.17, 0.081]);
        brick([side * (0.485 - cut[0] - 0.007 - cut[1] / 2), 0.1, z], [cut[1], 0.17, 0.081]);
      });
    }
    for (let i = 0; i < 9; i += 1) {
      const angle = Math.PI * (0.08 + (i / 8) * 0.84);
      put(box(0.062, 0.18, 0.1, 0.012, 0.007), i === 4 ? '#fff1e4' : pick(bricks, i), [Math.cos(angle) * 0.29, 0.095, 0.36 + Math.sin(angle) * 0.2], { turn: [0, HALF - angle, 0], grain: 'brick' });
    }
    put(heartOf(0.05, 0.008), '#e0407f', [0, 0.0, 0.565], { turn: [HALF, 0, 0], ...shiny });
    [[0.94, 0.4, 0.03, 0.642], [0.99, 0.46, 0.022, 0.668], [1.02, 0.5, 0.036, 0.696]].forEach(([wide, deep, tall, z]) => put(box(wide, deep, tall, 0.014, 0.009), '#fff3e8', [0, 0.18, z], wood));
    for (let i = 0; i < 15; i += 1) put(box(0.028, 0.012, 0.022, 0.005, 0.004), '#fff3e8', [-0.42 + i * 0.06, -0.022, 0.64]);
    put(box(0.98, 0.4, 0.035, 0.012, 0.008), '#a59aac', [0, -0.23, 0.018], stone);
    for (let i = 0; i < 6; i += 1) for (let k = 0; k < 2; k += 1) put(box(0.155, 0.185, 0.012, 0.01, 0.004), pick(['#b9aebf', '#aaa0b2', '#c4bac9'], i + k * 2), [-0.4 + i * 0.16, -0.325 + k * 0.19, 0.038], stone);
    [-0.13, 0.13].forEach((x) => {
      put(tubeOf([[x, 0.03, 0.09], [x, -0.17, 0.09], [x, -0.2, 0.05], [x, -0.23, 0.045]], 0.011, { sides: 6, steps: 8 }), IRON);
      put(drum(0.01, 0.012, 0.15, 7, 0.002), IRON, [x, -0.17, 0.12]);
      put(orb(0.02, 11), BRASS, [x, -0.17, 0.205], brass);
    });
    [-0.06, -0.12, 0].forEach((y) => put(drum(0.007, 0.007, 0.32, 6, 0), IRON, [0, y, 0.092], { turn: [0, HALF, 0] }));
    [[-0.01, -0.12, 0.125, 0.06], [0.02, -0.02, 0.13, -0.08], [0, -0.075, 0.185, 0.35]].forEach(([x, y, z, lean], i) => {
      put(drum(0.041, 0.038, 0.4 - i * 0.05, 12, 0.004), pick([WOODS.dark, '#6b3d28'], i), [x, y, z], { turn: [0, HALF, lean, 'ZYX'], grain: 'bark' });
      [-1, 1].forEach((side) => {
        const reach = (0.2 - i * 0.025) * side;
        const end = [x + Math.cos(lean) * reach, y + Math.sin(lean) * reach, z];
        put(drum(0.034, 0.034, 0.006, 14, 0.001), '#e8b981', end, { turn: [0, HALF, lean, 'ZYX'] });
        [0.022, 0.011].forEach((r) => put(hoop(r, 0.0022, 14), '#b67a45', [end[0] + Math.cos(lean) * 0.0035 * side, end[1] + Math.sin(lean) * 0.0035 * side, z], { turn: [0, HALF, lean, 'ZYX'] }));
      });
    });
    for (let i = 0; i < 16; i += 1) put(orb(some(0.011, 0.022), 8), pick(['#ff6a2a', '#ffb347', '#5a2a2a', '#ff8b3a'], i), [some(-0.16, 0.16), some(-0.16, 0.02), 0.062], { grain: 'crumb', bin: i % 4 === 2 ? 'matte' : 'gloss' });
    [[-0.02, -0.06, 0.34, 0], [-0.11, -0.05, 0.24, 1.2], [0.1, -0.06, 0.26, 2.4], [0.04, -0.11, 0.2, 3.6], [-0.06, -0.12, 0.17, 4.4], [0.15, -0.1, 0.13, 5.2], [-0.16, -0.09, 0.13, 0.7]].forEach(([x, y, tall, lean], i) => flame(put, [x, y, 0.17], tall, lean, i % 2 ? ['#ff6a2a', '#ffc247'] : ['#ff9a2e', '#ffec94']));
    const top = 0.714;
    candle(put, [-0.4, 0.19, top], 0.14);
    candle(put, [-0.32, 0.22, top], 0.09, 0.026, '#ffd9e8');
    put(box(0.2, 0.026, 0.2, 0.012, 0.007), BRASS, [-0.12, 0.27, top + 0.1], { turn: [-0.24, 0, 0], ...brass });
    put(box(0.155, 0.01, 0.155, 0.004, 0.002), '#bfe6f5', [-0.12, 0.254, top + 0.103], { turn: [-0.24, 0, 0] });
    put(heartOf(0.08, 0.005), '#e0407f', [-0.12, 0.246, top + 0.105], { turn: [HALF - 0.24, 0, 0] });
    put(spun('mantel clock', [[0, 0], [0.075, 0], [0.075, 0.016], [0.06, 0.022], [0, 0.022]], 22, 0.003), WOODS.red, [0.11, 0.22, top], wood);
    put(drum(0.07, 0.07, 0.05, 26, 0.008), WOODS.red, [0.11, 0.22, top + 0.092], { turn: [HALF - 0.4, 0, 0], ...wood });
    put(drum(0.056, 0.056, 0.006, 24, 0.001), '#fffaf2', [0.11, 0.197, top + 0.102], { turn: [HALF - 0.4, 0, 0] });
    put(hoop(0.057, 0.006, 26), BRASS, [0.11, 0.195, top + 0.103], { turn: [HALF - 0.4, 0, 0], ...brass });
    put(box(0.005, 0.004, 0.036, 0.001, 0.001), '#4a2636', [0.11, 0.187, top + 0.121], { turn: [-0.4, 0, 0] });
    put(box(0.026, 0.004, 0.005, 0.001, 0.001), '#4a2636', [0.12, 0.193, top + 0.105], { turn: [-0.4, 0, 0] });
    vase(put, [0.36, 0.2, top], seed, 0.9);
    put(drum(0.05, 0.045, 0.014, 14, 0.003), IRON, [0.4, -0.18, 0.05]);
    [[-0.02, 0.0], [0.02, 0.012], [0, -0.022]].forEach(([dx, dy], i) => {
      put(drum(0.006, 0.006, 0.36, 6, 0), IRON, [0.4 + dx, -0.18 + dy, 0.23]);
      put(orb(0.015, 9), BRASS, [0.4 + dx, -0.18 + dy, 0.42 - i * 0.006], brass);
    });
  },
};

function FRY(put, [x, y, z]) {
  put(web('egg white', [18, 4], (u, v) => {
    const reach = v * (0.062 + 0.012 * Math.sin(u * TAU * 3) + 0.007 * Math.sin(u * TAU * 5 + 1));
    return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 0.009 * (1 - v ** 3)];
  }, { isRound: true }), '#ffffff', [x, y, z], shiny);
  put(orb(0.026, 14), '#ffb52e', [x + 0.006, y + 0.004, z + 0.007], { size: [1, 1, 0.62], ...shiny });
  put(web('bacon', [6, 16], (u, v) => [(v - 0.5) * 0.13, (u - 0.5) * 0.03 + 0.005 * Math.sin(v * 9), 0.004 + 0.006 * Math.sin(v * 26)], { tone: (u) => (u > 0.3 && u < 0.6 ? [1.5, 2.2, 2] : [1, 1, 1]) }), '#c8453a', [x + 0.03, y - 0.066, z], { turn: [0, 0, 0.35] });
}
function BASKET(put, [x, y, z]) {
  put(web('basket', [64, 8], (u, v) => {
    const row = Math.floor(v * 7.99);
    const reach = 0.115 + v * 0.03 + 0.005 * Math.sin(u * TAU * 16 + (row % 2) * Math.PI);
    return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach * 0.8, v * 0.085];
  }, { isRound: true, map: [0.8, 0.1] }), '#d3a063', [x, y, z], straw);
  put(hoop(0.146, 0.01, 40), '#bd8648', [x, y, z + 0.086], { size: [1, 0.8, 1], ...straw });
  [[-0.05, 0.02, 0.5], [0.045, 0.03, -0.3], [0, -0.045, 0.1]].forEach(([dx, dy, lean]) => {
    put(web('loaf', [16, 12], (u, v) => {
      const reach = Math.sin(v * Math.PI) ** 0.6;
      const cut = 0.005 * Math.max(0, Math.sin(v * 22 + u * 3)) * (Math.sin(u * TAU) > 0 ? 1 : 0);
      return [(v - 0.5) * 0.17, Math.cos(u * TAU) * reach * 0.036, Math.sin(u * TAU) * (reach * 0.034 - cut)];
    }, { isRound: true, tone: (u, v) => (Math.sin(v * 22 + u * 3) > 0.75 && Math.sin(u * TAU) > 0 ? [1.25, 1.35, 1.6] : [1, 1, 1]) }), '#d08a42', [x + dx, y + dy, z + 0.09], { turn: [0, 0, lean], grain: 'crumb' });
  });
}
export { BASKET as basket, cushion };
