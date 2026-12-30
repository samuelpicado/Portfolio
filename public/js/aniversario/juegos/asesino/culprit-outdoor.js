import {
  box, chaos, cone, drum, HALF, hoop, mix, once, orb, pale, piping, spun, tilted, tint as shade, tube, tubeOf, web,
} from '../base/model-parts.js';
import { slab, TAU, THREE } from '../base/table-set.js';
import {
  apple, bottle, BRASS, brass, candle, cloth, flower, fringe, GREENS, heartOf, inTurn, IRON, leaf, marble, pick, rose, round, shiny, STEEL, stone, straw, stud, wood, WOODS,
} from '../base/model-trinkets.js';
import { basket } from '../base/model-indoor.js';

const profiled = (name, sides, points, ripple = () => 0) => web(name, [sides, (points.length - 1) * 2], (u, v) => {
  const at = v * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(at));
  const [reach, z] = [0, 1].map((k) => mix(points[i][k], points[i + 1][k], at - i));
  const own = reach + ripple(u, z, reach);
  return [Math.cos(u * TAU) * own, Math.sin(u * TAU) * own, z];
}, { isRound: true });
const lumpy = (radius, seed, rough = 0.1) => web(`lump ${radius} ${seed}`, [14, 9], (u, v) => {
  const [a, b] = [u * TAU, v * Math.PI];
  const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
  const swell = 1 + rough * Math.sin(x * 6 + seed) * Math.sin(y * 7 + seed * 2) + rough * 0.7 * Math.sin(z * 8 + seed);
  return [x, y, z].map((value) => value * radius * swell);
}, { isRound: true });
const sprig = web('sprig', [2, 3], (u, v) => {
  const across = u * 2 - 1;
  return [v, across * 0.36 * Math.sin(Math.PI * (0.12 + v * 0.84)) ** 0.8, 0.16 * Math.abs(across) - 0.35 * v * v];
}, { map: [0.5, 1] });
function foliage(put, [x, y, z], radius, count, seed, colors, size = 0.085) {
  const some = chaos(seed * 13 + 5);
  put(lumpy(Number((radius * 0.86).toFixed(3)), seed % 5), shade(colors[0], 0.34, '#123a26'), [x, y, z], { grain: 'crumb' });
  for (let i = 0; i < count; i += 1) {
    const high = 1 - (i / count) * 1.55;
    const angle = i * 2.39996 + some(-0.2, 0.2);
    const flat = Math.sqrt(Math.max(0, 1 - high * high));
    const reach = radius * some(0.82, 1.02);
    put(sprig, colors[Math.floor(some(0, colors.length))], [x + Math.cos(angle) * flat * reach, y + Math.sin(angle) * flat * reach, z + high * reach], {
      turn: [some(-0.5, 0.5), -Math.asin(high) * 0.75 + some(-0.2, 0.35), angle + some(-0.5, 0.5), 'ZYX'], size: some(size * 0.8, size * 1.25), grain: 'leaf',
    });
  }
}
function tuft(put, [x, y, z], seed, tall = 0.09, count = 6) {
  const some = chaos(seed);
  for (let i = 0; i < count; i += 1) {
    const angle = some(0, TAU);
    const reach = some(0.02, 0.05);
    put(tubeOf([[x + Math.cos(angle) * 0.008, y + Math.sin(angle) * 0.008, z], [x + Math.cos(angle) * reach * 0.5, y + Math.sin(angle) * reach * 0.5, z + tall * 0.6], [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, z + tall * some(0.7, 1)]], (part) => 0.007 * (1.05 - part), { sides: 3, steps: 3, isOpen: true }), pick(['#6ea84e', '#8cc563', '#5f9845'], i));
  }
}
function mushroom(put, [x, y, z], size) {
  put(drum(0.3, 0.24, 0.8, 10, 0.05), '#fff3e4', [x, y, z + size * 0.4], { size });
  put(profiled('mushroom', 20, [[0, 1.4], [0.42, 1.3], [0.72, 1.02], [0.76, 0.84], [0.6, 0.78], [0, 0.8]].reverse()), '#e0383f', [x, y, z], { size, ...shiny });
  [[0, 0, 1.4], [0.42, 0.1, 1.24], [-0.3, 0.3, 1.24], [-0.2, -0.4, 1.22], [0.3, -0.38, 1.18]].forEach(([dx, dy, dz]) => put(orb(0.11, 8), '#ffffff', [x + dx * size, y + dy * size, z + dz * size], { size: [size, size, size * 0.4] }));
}

const STAVES = 18;
export const OUTDOOR = {
  hay(put, { seed }) {
    const some = chaos(seed);
    const bale = web('bale', [40, 18], (u, v) => {
      const angle = u * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const square = (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (-1 / 7);
      const profile = [[0, 0], [0.96, 0], [1, 0.04], [1.02, 0.13], [1, 0.22], [0.95, 0.262], [0, 0.272]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      const x = c * square * reach * 0.43;
      const pinch = 1 - 0.035 * (Math.exp(-(((x - 0.19) / 0.03) ** 2)) + Math.exp(-(((x + 0.19) / 0.03) ** 2)));
      const rough = 0.007 * Math.sin(u * 91 + v * 37) * reach;
      return [x + rough, s * square * reach * 0.375 * pinch + rough, z * pinch + 0.006 * Math.sin(u * 53 + v * 61)];
    }, { isRound: true, map: [2.6, 0.9] });
    put(bale, '#e3b74f', [0, 0, 0], straw);
    [-0.19, 0.19].forEach((x) => {
      put(tubeOf([[x, -0.37, 0.02], [x, -0.385, 0.14], [x, -0.35, 0.262], [x, 0, 0.272], [x, 0.35, 0.262], [x, 0.385, 0.14], [x, 0.37, 0.02]], 0.0095, { sides: 6, steps: 26 }), '#b4683c', [0, 0, 0], cloth);
      put(orb(0.018, 9), '#b4683c', [x, -0.1, 0.281], cloth);
      [-0.5, 0.6].forEach((lean) => put(tubeOf([[x, -0.1, 0.281], [x + Math.sin(lean) * 0.05, -0.15, 0.285], [x + Math.sin(lean) * 0.08, -0.19, 0.274]], 0.006, { sides: 5, steps: 5 }), '#b4683c'));
    });
    for (let i = 0; i < 88; i += 1) {
      const isSide = i % 4 === 0;
      const angle = some(0, TAU);
      const at = isSide ? [some(-0.42, 0.42), -0.375, some(0.03, 0.24)] : [some(-0.42, 0.42), some(-0.36, 0.36), 0.274 + some(0, 0.01)];
      put(tube(`straw ${i % 3}`, [[-0.075, 0, 0], [0, 0.004 * (i % 3), 0.006], [0.075, 0, (i % 3) * 0.004]], 0.0042, { sides: 4, steps: 3 }), pick(['#f6d984', '#d9a93f', '#ffe9a6', '#c4902f'], i), at, { turn: isSide ? [0, some(-0.9, 0.9), some(-0.1, 0.1)] : [0, some(-0.16, 0.16), angle], size: some(0.6, 1.15) });
    }
    for (let i = 0; i < 14; i += 1) {
      const angle = some(0, TAU);
      put(tube('straw 1', []), '#e6bf5c', [Math.cos(angle) * 0.44, Math.sin(angle) * 0.4, 0.008], { turn: [0, 0, some(0, 3)], size: some(0.4, 0.8) });
    }
  },
  crate(put, { seed }) {
    const lean = (seed % 5) * 0.05 - 0.1;
    const turn = [0, 0, lean];
    const at = (x, y, z) => inTurn([0, 0, 0], lean, [x, y, z]);
    const plank = (size, spot, color = '#cf9a62', more = [0, 0, 0]) => put(box(...size, 0.008, 0.006), color, at(...spot), { turn: [more[0], more[1], lean + more[2]], ...wood });
    const kind = seed % 3;
    const tall = kind === 1 ? 0.54 : 0.44;
    put(box(0.66, 0.66, 0.05, 0.01, 0.005), '#8b5a35', at(0, 0, 0.04), { turn, ...wood });
    [0, HALF, Math.PI, -HALF].forEach((side, k) => {
      const spin = ([x, y, z]) => [x * Math.cos(side) - y * Math.sin(side), x * Math.sin(side) + y * Math.cos(side), z];
      const rows = kind === 1 ? 4 : 3;
      for (let i = 0; i < rows; i += 1) plank([0.7, 0.026, tall / rows - 0.016], spin([0, -0.335, 0.03 + ((i + 0.5) * tall) / rows]), pick(['#cf9a62', '#dba873', '#c38d57'], i + k), [0, 0, side]);
      [-0.315, 0.315].forEach((x) => plank([0.075, 0.022, tall + 0.02], spin([x, -0.359, 0.03 + tall / 2]), '#a8703f', [0, 0, side]));
      if (k % 2 === 0 || kind === 1) put(box(0.026 * 24, 0.018, 0.07, 0.006, 0.005), '#a8703f', at(...spin([0, -0.357, 0.03 + tall / 2])), { turn: [0, Math.atan2(tall - 0.06, 0.6) * (k ? -1 : 1), lean + side], ...wood });
      [-0.315, 0.315].forEach((x) => [0.07, tall - 0.01].forEach((z) => put(orb(0.011, 8), STEEL, at(...spin([x, -0.372, z])), { bin: 'metal' })));
    });
    if (kind === 1) {
      for (let i = 0; i < 4; i += 1) plank([0.72, 0.17, 0.024], [0, -0.27 + i * 0.18, tall + 0.045], pick(['#dba873', '#cf9a62', '#e4b683', '#d3a06a'], i));
      [-0.28, 0.28].forEach((x) => plank([0.07, 0.74, 0.024], [x, 0, tall + 0.068], '#a8703f'));
      plank([0.07, 0.84, 0.02], [0, 0, tall + 0.065], '#b27a47', [0, 0, 0.62]);
      [-0.28, 0.28].forEach((x) => [-0.32, -0.1, 0.1, 0.32].forEach((y) => put(orb(0.011, 8), STEEL, at(x, y, tall + 0.082), { size: [1, 1, 0.6], bin: 'metal' })));
      put(heartOf(0.13, 0.004, 0.002), '#8f1838', at(0.12, -0.18, tall + 0.058), { turn: [0, 0, lean + 0.1] });
      [-1, 1].forEach((side) => put(tubeOf([at(side * 0.372, -0.09, tall * 0.72), at(side * 0.42, -0.06, tall * 0.56), at(side * 0.425, 0.06, tall * 0.56), at(side * 0.372, 0.09, tall * 0.72)], 0.014, { sides: 7, steps: 14 }), '#d9b98a', [0, 0, 0], cloth));
      return;
    }
    const some = chaos(seed + 2);
    put(web('packing', [12, 12], (u, v) => [(u - 0.5) * 0.64, (v - 0.5) * 0.64, 0.02 * Math.sin(u * 17 + v * 9) * Math.sin(v * 21)]), '#dcb45c', at(0, 0, tall - 0.11), { turn, ...straw });
    for (let i = 0; i < 44; i += 1) put(tube('straw 2', [[-0.075, 0, 0], [0, 0.008, 0.006], [0.075, 0, 0.008]], 0.0042, { sides: 4, steps: 3 }), pick(['#f6d984', '#d9a93f', '#ffe9a6'], i), at(some(-0.27, 0.27), some(-0.27, 0.27), tall - 0.085 + some(0, 0.02)), { turn: [0, some(-0.3, 0.3), some(0, 3.1)], size: some(0.7, 1.2) });
    if (kind === 0) {
      for (let i = 0; i < 11; i += 1) {
        const [x, y] = i < 9 ? [(i % 3) - 1, Math.floor(i / 3) - 1].map((value) => value * 0.185) : [[-0.09, 0.02], [0.1, -0.08]][i - 9];
        apple(put, at(x + some(-0.02, 0.02), y + some(-0.02, 0.02), tall - (i < 9 ? 0.04 : -0.07)), pick(['#e0363f', '#f0563c', '#9ccf4d', '#d92c4a'], i * 3), 0.092);
      }
    } else {
      [[-0.18, 0.17, '#3f7f5a'], [0.02, 0.18, '#8f2350'], [0.2, 0.16, '#3f7f5a'], [-0.17, -0.02, '#8f2350'], [0.19, -0.03, '#c98a2e'], [0.01, -0.02, '#3f7f5a']].forEach(([x, y, color]) => bottle(put, at(x, y, tall - 0.19), color, 0.33));
      [[-0.14, -0.2], [0.04, -0.21], [0.2, -0.2]].forEach(([x, y], i) => put(spun('jam', [[0, 0], [0.055, 0], [0.06, 0.02], [0.06, 0.09], [0.05, 0.1], [0, 0.1]], 18, 0.005), pick(['#d4124a', '#ffb52e', '#8a55c2'], i), at(x, y, tall - 0.12), shiny));
      [[-0.14, -0.2], [0.04, -0.21], [0.2, -0.2]].forEach(([x, y], i) => put(web('jam lid', [24, 4], (u, v) => [Math.cos(u * TAU) * v * (0.07 + 0.006 * Math.cos(u * TAU * 12) * (v > 0.8 ? 1 : 0)), Math.sin(u * TAU) * v * (0.07 + 0.006 * Math.cos(u * TAU * 12) * (v > 0.8 ? 1 : 0)), v > 0.8 ? -0.022 : 0], { isRound: true, tone: (u, v) => (Math.floor(Math.cos(u * TAU) * v * 5 + 9) % 2 ^ Math.floor(Math.sin(u * TAU) * v * 5 + 9) % 2 ? [1, 0.55, 0.7] : [1, 1, 1]) }), '#ffffff', at(x, y, tall - 0.014), { ...cloth, turn: [0, 0, i] }));
    }
  },
  barrel(put, { seed }) {
    const profile = [[0, 0.02], [0.272, 0], [0.29, 0.02], [0.33, 0.14], [0.35, 0.26], [0.354, 0.34], [0.35, 0.42], [0.33, 0.54], [0.292, 0.655], [0.274, 0.668], [0.256, 0.655], [0.256, 0.605]];
    put(profiled('barrel body', STAVES * 2, profile, (u, z, reach) => (reach < 0.2 ? 0 : -0.006)), '#7d4526', [0, 0, 0]);
    round(STAVES, (angle, i) => put(web('stave', [3, 11], (u, v) => {
      const at = 1 + v * 8;
      const k = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((side) => mix(profile[k][side], profile[k + 1][side], at - k));
      const turn = ((u - 0.5) * TAU * 0.86) / STAVES;
      return [Math.cos(turn) * (reach + 0.0025), Math.sin(turn) * (reach + 0.0025), z];
    }), pick(['#b27043', '#a1613a', '#bd7c4c', '#955633'], i * 3 + seed), [0, 0, 0], { turn: [0, 0, angle], ...wood }), TAU / STAVES / 2);
    [[0.301, 0.07, 0.036], [0.344, 0.2, 0.03], [0.344, 0.47, 0.03], [0.305, 0.607, 0.036]].forEach(([r, z, tall]) => {
      put(web(`strap ${z}`, [48, 4], (u, v) => {
        const half = (v - 0.5) * tall;
        const slope = (0.34 - z) * 0.22;
        return [Math.cos(u * TAU) * (r + 0.011 + half * slope * 3), Math.sin(u * TAU) * (r + 0.011 + half * slope * 3), z + half];
      }, { isRound: true }), '#a9a4b6', [0, 0, 0], { bin: 'gloss', grain: 'brushed' });
      round(3, (angle) => put(orb(0.011, 8), '#e4e0ea', [Math.cos(angle) * (r + 0.009), Math.sin(angle) * (r + 0.009), z], brass), -HALF + 0.2);
    });
    [-0.2, -0.12, -0.04, 0.04, 0.12, 0.2].forEach((x, i) => put(box(0.077, Math.sqrt(0.0645 - (Math.abs(x) + 0.034) ** 2) * 2, 0.014, 0.003, 0.004), pick(['#cf9159', '#c08049', '#d99d66'], i), [x, 0, 0.606], wood));
    put(box(0.46, 0.05, 0.016, 0.008, 0.005), '#a8673c', [0, 0.1, 0.62], wood);
    put(drum(0.034, 0.028, 0.034, 14, 0.006), WOODS.dark, [0.09, -0.08, 0.625], wood);
    put(hoop(0.036, 0.004, 18), IRON, [0.09, -0.08, 0.616]);
    put(tubeOf([[0, -0.335, 0.17], [0, -0.4, 0.17], [0, -0.415, 0.155], [0, -0.415, 0.125]], 0.015, { sides: 8, steps: 10 }), BRASS, [0, 0, 0], brass);
    put(drum(0.006, 0.006, 0.05, 6, 0), BRASS, [0, -0.385, 0.205], brass);
    put(box(0.06, 0.014, 0.014, 0.006, 0.005), BRASS, [0, -0.385, 0.232], brass);
    put(orb(0.008), '#d4124a', [0, -0.415, 0.108], { size: [1, 1, 1.5], ...shiny });
    put(heartOf(0.1, 0.004, 0.002), '#7a3f24', [0, -0.36, 0.36], { turn: [HALF, 0, 0] });
  },
  statue(all, { seed }) {
    let put = all;
    const pure = '#e2d7e0';
    const base = '#ddd2dc';
    put(box(0.72, 0.72, 0.05, 0.02, 0.012), '#cbbfca', [0, 0, 0.025], marble);
    put(box(0.64, 0.64, 0.045, 0.02, 0.014), base, [0, 0, 0.07], marble);
    put(profiled('column', 60, [[0.25, 0.09], [0.262, 0.1], [0.262, 0.118], [0.235, 0.132], [0.225, 0.15], [0.222, 0.3], [0.232, 0.316], [0.252, 0.328], [0.252, 0.345]], (u, z) => (z > 0.145 && z < 0.305 ? -0.013 * Math.abs(Math.sin(u * TAU * 10)) ** 0.7 : 0)), base, [0, 0, 0], marble);
    put(box(0.56, 0.56, 0.04, 0.015, 0.01), '#cbbfca', [0, 0, 0.365], marble);
    put(box(0.2, 0.012, 0.07, 0.008, 0.004), BRASS, [0, -0.242, 0.22], brass);
    [0.012, -0.008].forEach((z, i) => put(box(0.13 - i * 0.04, 0.004, 0.006, 0.001, 0.001), '#8a5a2a', [0, -0.25, 0.22 + z]));
    const bust = web('bust', [48, 22], (u, v) => {
      const profile = [[0.1, 0], [0.125, 0.01], [0.09, 0.03], [0.08, 0.055], [0.15, 0.09], [0.205, 0.14], [0.21, 0.19], [0.165, 0.232], [0.085, 0.262], [0.062, 0.3], [0.064, 0.36]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      const [c, s] = [Math.cos(u * TAU), Math.sin(u * TAU)];
      const isCloth = z > 0.08 && z < 0.25;
      const fold = isCloth ? 0.011 * Math.sin(u * TAU * 7 + z * 34) * Math.sin(((z - 0.08) / 0.17) * Math.PI) : 0;
      return [c * (reach * 1.16 + fold), s * (reach * 0.8 + fold), z];
    }, { isRound: true });
    put(bust, pure, [0, 0, 0.385], marble);
    put(tubeOf([[-0.13, -0.14, 0.6], [-0.03, -0.175, 0.545], [0.08, -0.16, 0.56], [0.19, -0.07, 0.605], [0.2, 0.05, 0.6]], (part) => 0.022 + 0.008 * Math.sin(part * 9), { sides: 8, steps: 18 }), pure, [0, 0, 0], marble);
    put(tubeOf([[0.19, -0.07, 0.605], [0.1, -0.15, 0.51], [0.02, -0.165, 0.47]], 0.018, { sides: 7, steps: 8 }), pure, [0, 0, 0], marble);
    put = tilted(all, [0, 0.03, 0.69], [-0.52, 0, 0], [0, -0.02, 0.01]);
    const skull = [0, -0.01, 0.8];
    put(web('marble head', [36, 26], (u, v) => {
      const [a, b] = [u * TAU, v * Math.PI];
      const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
      const near = (px, pz, wide, tall) => (y < 0 ? Math.exp(-(((x - px) / wide) ** 2) - (((z - pz) / tall) ** 2)) : 0);
      const push = near(0, -0.12, 0.11, 0.22) * 0.34 + near(0, 0.22, 0.6, 0.1) * 0.09 - (near(-0.34, 0.05, 0.2, 0.11) + near(0.34, 0.05, 0.2, 0.11)) * 0.2 + (near(-0.34, 0.03, 0.1, 0.06) + near(0.34, 0.03, 0.1, 0.06)) * 0.1 + near(0, -0.45, 0.19, 0.05) * 0.15 - near(0, -0.53, 0.2, 0.03) * 0.06 + near(0, -0.61, 0.18, 0.06) * 0.13 + near(0, -0.86, 0.24, 0.13) * 0.14;
      const jaw = z < 0 ? 1 - 0.18 * z * z : 1;
      return [x * 0.105 * jaw, y * 0.122 * (1 + push), z * 0.142];
    }, { isRound: true }), pure, skull, marble);
    [-1, 1].forEach((side) => put(hoop(0.02, 0.009, 14), pure, [side * 0.105, 0.005, 0.795], { turn: [0, HALF, 0], size: [1.4, 1, 1], ...marble }));
    const some = chaos(seed + 1);
    for (let i = 0; i < 34; i += 1) {
      const high = 1 - (i / 34) * 1.05;
      const angle = i * 2.4;
      const flat = Math.sqrt(1 - high * high);
      if (Math.sin(angle) * flat < -0.62 && high < 0.6) continue;
      put(tube(`marble curl ${i % 3}`, Array.from({ length: 7 }, (_, k) => [Math.cos(k * 1.1 + i) * (0.026 - k * 0.0025), Math.sin(k * 1.1 + i) * (0.026 - k * 0.0025), k * 0.0035]), 0.0125, { sides: 5, steps: 8 }), pure, [Math.cos(angle) * flat * 0.11, Math.sin(angle) * flat * 0.118 + 0.008, 0.822 + high * 0.122], { turn: [Math.sin(angle) * -flat, Math.cos(angle) * flat, some(0, 3)], ...marble });
    }
    for (let i = 0; i < 18; i += 1) {
      const angle = -HALF + 0.35 + (i / 17) * (TAU - 0.7);
      leaf(put, [Math.cos(angle) * 0.128, Math.sin(angle) * 0.134 + 0.004, 0.86], [0, -0.5, angle + (angle > HALF ? -1.1 : 1.1), 'ZYX'], 0.075, BRASS, { broad: 0.26, droop: 0.2 });
    }
  },
  tree(put, { seed, isPalm }) {
    const some = chaos(seed);
    if (isPalm) {
      const spine = [[-0.09, -0.1, 0], [-0.07, -0.06, 0.2], [-0.02, 0, 0.42], [0.04, 0.06, 0.66], [0.06, 0.08, 0.78]];
      put(web(`palm trunk`, [16, 44], (u, v) => {
        const at = v * (spine.length - 1);
        const i = Math.min(spine.length - 2, Math.floor(at));
        const [x, y, z] = [0, 1, 2].map((k) => mix(spine[i][k], spine[i + 1][k], at - i));
        const reach = mix(0.088, 0.055, v) + 0.014 * (1 - ((v * 11) % 1)) + (v < 0.08 ? 0.03 * (1 - v / 0.08) : 0);
        return [x + Math.cos(u * TAU) * reach, y + Math.sin(u * TAU) * reach, z];
      }, { isRound: true }), '#b98450', [0, 0, 0], { grain: 'bark' });
      for (let i = 0; i < 11; i += 1) {
        const angle = (i / 11) * TAU + some(0, 0.3);
        const [long, lift] = [some(0.4, 0.5), i % 2 ? 0.1 : 0.02];
        const spot = (part) => [0.06 + Math.cos(angle) * part * long, 0.08 + Math.sin(angle) * part * long, 0.79 + lift * Math.sin(part * 2.6) + 0.09 * Math.sin(part * 2.2) - part * part * 0.26];
        put(tubeOf([0, 0.25, 0.5, 0.75, 1].map(spot), (part) => 0.012 * (1.1 - part), { sides: 5, steps: 9 }), '#8aa24a');
        for (let k = 1; k < 17; k += 1) {
          const part = k / 17;
          [-1, 1].forEach((side) => put(sprig, GREENS[(i + k) % 4], spot(part), { turn: [side * 0.3, 0.35 + part * 0.35, angle + side * (0.95 - part * 0.45), 'ZYX'], size: [0.19 * Math.sin(Math.PI * (0.12 + part * 0.8)) ** 0.7, 0.05, 0.1], grain: 'leaf' }));
        }
      }
      [[0, 0.03], [0.12, 0.05], [0.06, 0.15], [0.05, 0.0]].forEach(([x, y], i) => {
        put(orb(0.052, 16), pick(['#7a4a2c', '#6a3e24', '#8a5836'], i), [x, y, 0.75], { grain: 'bark' });
        if (y < 0.1) [[-0.014, 0.012], [0.014, 0.012], [0, -0.012]].forEach(([dx, dz]) => put(orb(0.007), '#3a2016', [x + dx, y - 0.049, 0.755 + dz]));
      });
      return;
    }
    put(web('trunk', [28, 14], (u, v) => {
      const root = Math.max(0, 1 - v * 3.4);
      const reach = mix(0.08, 0.058, v) + root ** 2 * (0.05 + 0.06 * Math.max(0, Math.cos(u * TAU * 5)));
      return [Math.cos(u * TAU) * reach + 0.012 * Math.sin(v * 5), Math.sin(u * TAU) * reach, v * 0.46];
    }, { isRound: true, map: [0.5, 0.46] }), '#8a5a3a', [0, 0, 0], { grain: 'bark' });
    [[-0.17, -0.05, 0.52], [0.17, -0.03, 0.54], [0.03, 0.16, 0.54]].forEach(([x, y, z]) => put(tubeOf([[0, 0, 0.32], [x * 0.5, y * 0.5, 0.43], [x, y, z]], (part) => 0.034 - part * 0.014, { sides: 7, steps: 6 }), '#8a5a3a', [0, 0, 0], { grain: 'bark' }));
    const greens = pick([['#4f9a4a', '#63ab50', '#79bd5b', '#3f8745'], ['#5aa352', '#8cc563', '#6fb556', '#a5d672'], ['#2f7a4c', '#3f8f55', '#57a562', '#4f9a4a']], seed);
    [[0, 0.02, 0.66, 0.27, 120], [-0.21, -0.07, 0.53, 0.18, 62], [0.21, -0.05, 0.55, 0.185, 62], [0.03, 0.2, 0.57, 0.19, 50], [-0.02, -0.2, 0.56, 0.17, 60], [0.05, 0.02, 0.86, 0.16, 56]].forEach(([x, y, z, r, count], i) => foliage(put, [x, y, z], r, count, seed + i, greens, 0.088));
    for (let i = 0; i < 9; i += 1) {
      const [angle, high] = [i * 2.4 + some(0, 0.5), some(-0.1, 0.75)];
      const flat = Math.sqrt(1 - high * high);
      const spot = [Math.cos(angle) * flat * 0.36, Math.sin(angle) * flat * 0.34, 0.65 + high * 0.31];
      if (seed % 3 === 2) flower(put, spot, '#ffc2dd', 0.055, { petals: 5, lean: [-Math.sin(angle) * flat, Math.cos(angle) * flat] });
      else apple(put, spot, seed % 3 ? '#ffb02e' : '#e0363f', 0.042);
    }
    if (seed % 2) {
      put(profiled('nest', 26, [[0, 0.01], [0.04, 0], [0.066, 0.03], [0.06, 0.045], [0.045, 0.03], [0, 0.018]], (u) => 0.005 * Math.sin(u * TAU * 9)), '#a5743f', [0.15, -0.16, 0.76], straw);
      [[-0.014, 0], [0.016, 0.01], [0.002, -0.016]].forEach(([x, y]) => put(orb(0.017, 11), '#a9d8ea', [0.15 + x, -0.16 + y, 0.79], { size: [1, 1, 1.3] }));
    }
    [0, 1, 2].forEach((i) => tuft(put, [Math.cos(i * 2.2 + 3.6) * 0.17, Math.sin(i * 2.2 + 3.6) * 0.17, 0], seed + i, 0.1, 5));
    mushroom(put, [0.19, -0.16, 0], 0.05);
  },
  bush(put, { seed }) {
    const some = chaos(seed);
    const greens = pick([['#4f9a4a', '#63ab50', '#79bd5b'], ['#3a8a58', '#57a562', '#4f9a4a'], ['#6fb556', '#8cc563', '#5aa352']], seed);
    [[0, 0.03, 0.21, 0.24, 96], [-0.21, -0.05, 0.15, 0.175, 60], [0.21, -0.03, 0.16, 0.18, 60], [0.0, -0.2, 0.13, 0.155, 56], [0.05, 0.22, 0.16, 0.165, 40]].forEach(([x, y, z, r, count], i) => foliage(put, [x, y, z], r, count, seed + i, greens, 0.076));
    const colors = pick([['#ff5f9e', '#ff9ecb', '#ffffff'], ['#d4124a', '#ff6f8f', '#ffd1dc'], ['#b58af0', '#e3d0ff', '#ffffff']], seed);
    for (let i = 0; i < 13; i += 1) {
      const angle = i * 2.4 + some(-0.2, 0.2);
      const reach = 0.04 + Math.sqrt(i / 13) * 0.32;
      const spot = [Math.cos(angle) * reach, Math.sin(angle) * reach * 0.95, 0.455 - reach * reach * 1.7];
      if (i % 3) rose(put, spot, colors[i % 3], 0.046);
      else flower(put, spot, colors[i % 3], 0.052, { petals: 5, lean: [-Math.sin(angle) * reach * 2, Math.cos(angle) * reach * 2] });
    }
    const wing = web('wing', [6, 4], (u, v) => [v * Math.cos((u - 0.4) * 2.2), v * Math.sin((u - 0.4) * 2.2) * 0.8, 0]);
    const fly = [0.12, -0.12, 0.47];
    [-1, 1].forEach((side) => put(wing, '#ffb52e', fly, { turn: [0, -0.5 * side, side > 0 ? 0.4 : 0.4], size: [side * 0.055, 0.055, 0.055] }));
    put(drum(0.005, 0.004, 0.05, 6, 0), '#3a2436', fly, { turn: [HALF, 0, 0.4, 'ZYX'] });
  },
  well(put, { seed }) {
    const base = '#e6dde6';
    put(profiled('basin', 64, [[0, 0], [0.44, 0], [0.45, 0.03], [0.42, 0.045], [0.405, 0.07], [0.41, 0.2], [0.44, 0.225], [0.462, 0.24], [0.468, 0.275], [0.45, 0.296], [0.385, 0.296], [0.37, 0.27], [0.36, 0.17], [0, 0.17]], (u, z, reach) => (z > 0.065 && z < 0.205 && reach > 0.38 ? 0.011 * Math.cos(u * TAU * 16) : 0)), base, [0, 0, 0], marble);
    round(8, (angle) => put(heartOf(0.07, 0.008), '#f7eef4', [Math.cos(angle) * 0.418, Math.sin(angle) * 0.418, 0.135], { turn: [HALF, 0, angle + HALF, 'ZYX'], ...marble }), -HALF);
    put(web('pond', [44, 12], (u, v) => {
      const reach = v * 0.366;
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 0.004 * Math.sin(reach * 74) * (1 - v * 0.4)];
    }, { isRound: true, tone: (u, v) => [0.7 + 0.3 * v * 0.6 + 0.08 * Math.sin(v * 27), 0.95, 1] }), '#86d3f0', [0, 0, 0.238], shiny);
    const some = chaos(seed + 9);
    for (let i = 0; i < 9; i += 1) {
      const [angle, reach] = [some(0, TAU), some(0.13, 0.33)];
      put(drum(0.018, 0.018, 0.004, 13, 0.001), BRASS, [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.24], { turn: [some(-0.2, 0.2), some(-0.2, 0.2), 0], ...brass });
    }
    [[-0.26, -0.13, 0.07], [0.22, -0.21, 0.055]].forEach(([x, y, size], i) => {
      put(web('lily pad', [22, 3], (u, v) => [Math.cos(0.25 + u * 5.8) * v, Math.sin(0.25 + u * 5.8) * v, 0.06 * v * v]), '#5aa352', [x, y, 0.246], { size, turn: [0, 0, i * 2], grain: 'leaf' });
      if (!i) round(2, (angle, ring) => flower(put, [x, y, 0.252 + ring * 0.006], '#ff9ecb', 0.045 - ring * 0.012, { petals: 8 }));
    });
    put(profiled('stem well', 40, [[0.12, 0.17], [0.125, 0.25], [0.09, 0.268], [0.06, 0.3], [0.052, 0.36], [0.07, 0.42], [0.058, 0.46], [0.045, 0.52], [0.075, 0.55]], (u, z) => (z > 0.28 && z < 0.5 ? 0.006 * Math.cos(u * TAU * 8) : 0)), base, [0, 0, 0], marble);
    put(profiled('dish', 48, [[0, 0.54], [0.075, 0.545], [0.17, 0.585], [0.225, 0.635], [0.232, 0.655], [0.216, 0.66], [0.2, 0.64], [0, 0.625]], (u, z, reach) => (reach > 0.12 ? 0.009 * Math.cos(u * TAU * 12) * (reach / 0.23) : 0)), base, [0, 0, 0], marble);
    put(web('dish water', [30, 5], (u, v) => [Math.cos(u * TAU) * v * 0.202, Math.sin(u * TAU) * v * 0.202, 0.003 * Math.sin(v * 13)], { isRound: true }), '#a6e2f8', [0, 0, 0.645], shiny);
    put(profiled('spout', 30, [[0, 0.63], [0.05, 0.63], [0.036, 0.66], [0.028, 0.7], [0.046, 0.73], [0.04, 0.745], [0, 0.745]]), base, [0, 0, 0], marble);
    put(heartOf(0.11, 0.024, 0.012), '#f7eef4', [0, 0, 0.8], { turn: [HALF - 0.55, 0, 0], ...marble });
    round(12, (angle) => {
      const side = [Math.cos(angle), Math.sin(angle)];
      const path = [[0.218, 0.655], [0.25, 0.65], [0.285, 0.56], [0.302, 0.42], [0.308, 0.25]].map(([r, z]) => [side[0] * r, side[1] * r, z]);
      put(tubeOf(path, (part) => 0.0085 + 0.004 * Math.sin(part * 21) * part, { sides: 6, steps: 16 }), '#d4f2fd', [0, 0, 0], shiny);
      [[0, 0.02], [0.02, 0.013], [-0.018, 0.015]].forEach(([spread, r]) => put(orb(r, 8), '#ffffff', [side[0] * (0.31 + spread) - side[1] * spread, side[1] * (0.31 + spread) + side[0] * spread, 0.244], { size: [1, 1, 0.55], ...shiny }));
    }, 0.13);
  },
  piano(put) {
    const outline = (grow = 0) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.9 - grow, -0.2);
      shape.lineTo(0.9 + grow, -0.2);
      shape.bezierCurveTo(0.93 + grow, 0.16, 0.42, 0.14 + grow, 0.24, 0.32 + grow);
      shape.bezierCurveTo(0.02, 0.5 + grow, -0.86, 0.5 + grow, -0.9 - grow, 0.24);
      shape.closePath();
      return shape;
    };
    const black = '#2c2032';
    [[-0.76, 0.2], [-0.76, -0.26], [0.76, -0.26]].forEach(([x, y]) => {
      put(spun('piano leg', [[0, 0.03], [0.03, 0.03], [0.034, 0.06], [0.026, 0.09], [0.05, 0.26], [0.056, 0.3], [0.05, 0.36], [0, 0.36]], 16, 0.005), black, [x, y, 0], shiny);
      put(drum(0.024, 0.024, 0.018, 14, 0.004), BRASS, [x, y, 0.022], { turn: [0, HALF, 0], ...brass });
      put(hoop(0.052, 0.006, 20), BRASS, [x, y, 0.3], brass);
    });
    put(once('piano body', () => {
      const shape = outline();
      const hole = new THREE.Path(outline(-0.045).getPoints(12).map(({ x, y }) => new THREE.Vector2(x * 0.985, y * 0.93 + 0.012)));
      shape.holes.push(hole);
      return slab(shape, 0.13, 0.009, { segments: 2, curve: 12 });
    }), black, [0, 0, 0.43], shiny);
    put(once('piano floor', () => slab(outline(-0.02), 0.02, 0.004, { segments: 1, curve: 12 })), '#d9a45a', [0, 0, 0.425], wood);
    put(once('piano plate', () => {
      const shape = outline(-0.09);
      [[-0.55, 0.13, 0.12], [-0.22, 0.14, 0.1], [0.08, 0.1, 0.08]].forEach(([x, y, r]) => {
        const hole = new THREE.Path();
        hole.absellipse(x, y, r, r * 0.8, 0, TAU);
        shape.holes.push(hole);
      });
      return slab(shape, 0.008, 0.004, { segments: 1, curve: 12 });
    }), '#e8a73c', [0.0, 0, 0.45], { bin: 'gloss', grain: 'brushed' });
    for (let i = 0; i < 34; i += 1) {
      const x = -0.8 + i * 0.047;
      const far = x < 0.1 ? 0.36 - Math.max(0, -0.6 - x) * 0.5 : x < 0.45 ? 0.3 - (x - 0.1) * 0.55 : 0.09 - (x - 0.45) * 0.12;
      const long = far + 0.13;
      put(drum(0.0022, 0.0022, 1, 4, 0), i % 3 ? '#f0e3c4' : '#e0a86a', [x - 0.012, far - long / 2, 0.474], { turn: [HALF, 0, 0.03, 'ZYX'], size: [1, 1, long], bin: 'metal' });
      put(drum(0.006, 0.006, 0.02, 6, 0), STEEL, [x, -0.135, 0.476], { bin: 'metal' });
    }
    put(box(1.62, 0.018, 0.03, 0.006, 0.004), '#c43a5c', [-0.03, -0.045, 0.488], { grain: 'felt' });
    put(once('piano trim', () => {
      const shape = outline(-0.012);
      shape.holes.push(new THREE.Path(outline(-0.02).getPoints(12).map(({ x, y }) => new THREE.Vector2(x, y))));
      return slab(shape, 0.004, 0.001, { segments: 1, curve: 12 });
    }), BRASS, [0, 0, 0.504], brass);
    [-0.55, 0.0].forEach((x) => [0.42, 0.45].forEach((y, k) => put(drum(0.012, 0.012, 0.06, 9, 0.002), BRASS, [x + k * 0.06 - 0.03, y - 0.015 - Math.max(0, x) * 0.1, 0.505], { turn: [0, HALF, 0], ...brass })));
    put(box(1.8, 0.24, 0.06, 0.016, 0.01), black, [0, -0.305, 0.4], shiny);
    [-0.86, 0.86].forEach((x) => put(box(0.075, 0.24, 0.1, 0.02, 0.012), black, [x, -0.305, 0.45], shiny));
    put(box(1.64, 0.02, 0.07, 0.006, 0.005), black, [0, -0.198, 0.48], shiny);
    put(box(1.64, 0.012, 0.01, 0.003, 0.003), '#d4124a', [0, -0.214, 0.462], { grain: 'felt' });
    for (let i = 0; i < 28; i += 1) {
      const x = -0.8 + ((i + 0.5) / 28) * 1.6;
      put(box(0.0535, 0.18, 0.022, 0.005, 0.004), '#fffdf8', [x, -0.32, 0.446], shiny);
      if (![2, 6].includes(i % 7) && i < 27) put(box(0.03, 0.11, 0.03, 0.006, 0.006), '#1d1522', [x + 0.0286, -0.283, 0.468], shiny);
    }
    const rest = [0, -0.1, 0.6];
    put(box(0.56, 0.012, 0.2, 0.03, 0.005), '#3b2b42', rest, { turn: [-0.55, 0, 0], ...shiny });
    put(box(0.6, 0.05, 0.012, 0.008, 0.004), '#3b2b42', [0, -0.17, 0.52], shiny);
    [-0.105, 0.105].forEach((x, k) => {
      const page = (dx, dz) => [x + dx, -0.114 + dz * Math.sin(0.55), 0.61 + dz * Math.cos(0.55)];
      put(box(0.2, 0.005, 0.18, 0.004, 0.002), '#fffaf0', page(0, 0), { turn: [-0.55, 0, 0] });
      for (let row = 0; row < 3; row += 1) {
        for (let line = 0; line < 4; line += 1) put(box(0.17, 0.0015, 0.0016, 0.0005, 0.0004), '#8d7f96', [page(0, 0.062 - row * 0.056 - line * 0.008)[0], page(0, 0.062 - row * 0.056 - line * 0.008)[1] - 0.004, page(0, 0.062 - row * 0.056 - line * 0.008)[2]], { turn: [-0.55, 0, 0] });
        for (let note = 0; note < 5; note += 1) {
          const spot = page(-0.068 + note * 0.034, 0.05 - row * 0.056 + ((note * 3 + row + k) % 4) * 0.006);
          put(orb(0.0055), '#2c2032', [spot[0], spot[1] - 0.005, spot[2]], { size: [1.2, 0.6, 1] });
          put(box(0.0018, 0.002, 0.022, 0.0005, 0.0004), '#2c2032', [spot[0] + 0.0055, spot[1] + 0.001, spot[2] + 0.011], { turn: [-0.55, 0, 0] });
        }
      }
    });
    candle(put, [0.8, -0.13, 0.51], 0.09, 0.018);
    rose(put, [-0.74, -0.14, 0.52], '#d4124a', 0.04);
    [-0.05, 0, 0.05].forEach((x) => put(box(0.022, 0.09, 0.008, 0.01, 0.003), BRASS, [x, -0.17, 0.04], brass));
    [-0.05, 0.05].forEach((x) => put(drum(0.008, 0.008, 0.34, 7, 0), black, [x, -0.12, 0.2], shiny));
  },
  clock(put) {
    const lean = 0.62;
    put(box(0.6, 0.44, 0.05, 0.02, 0.01), WOODS.dark, [0, 0.08, 0.025], wood);
    put(box(0.54, 0.38, 0.09, 0.015, 0.012), WOODS.red, [0, 0.09, 0.09], wood);
    put(box(0.4, 0.3, 0.46, 0.012, 0.008), WOODS.red, [0, 0.12, 0.36], wood);
    [-0.185, 0.185].forEach((x) => put(spun('clock pillar', [[0, 0], [0.024, 0], [0.018, 0.02], [0.016, 0.03], [0.019, 0.2], [0.016, 0.37], [0.018, 0.38], [0.024, 0.4], [0, 0.4]], 14, 0.003), WOODS.dark, [x, -0.045, 0.14], wood));
    put(box(0.29, 0.012, 0.39, 0.03, 0.005), WOODS.dark, [0, -0.032, 0.345], wood);
    put(box(0.235, 0.01, 0.335, 0.025, 0.003), '#2f1a2c', [0, -0.038, 0.345], shiny);
    put(box(0.008, 0.006, 0.2, 0.002, 0.002), BRASS, [0.014, -0.048, 0.38], { turn: [0, 0.1, 0], ...brass });
    put(drum(0.05, 0.05, 0.012, 26, 0.004), BRASS, [0.026, -0.052, 0.255], { turn: [HALF, 0, 0], ...brass });
    put(heartOf(0.045, 0.004, 0.002), '#e0407f', [0.026, -0.061, 0.255], { turn: [HALF, 0, 0], ...shiny });
    [-0.07, 0.085].forEach((x, i) => {
      put(drum(0.002, 0.002, 0.13, 4, 0), BRASS, [x, -0.046, 0.43 - i * 0.02], brass);
      put(drum(0.016, 0.016, 0.075, 12, 0.004), BRASS, [x, -0.048, 0.335 - i * 0.04], brass);
    });
    knob(put, [0.13, -0.045, 0.34], 0.01);
    const at = (x, y, up) => [x, 0.06 + y * Math.cos(lean) - up * Math.sin(lean), 0.72 + y * Math.sin(lean) + up * Math.cos(lean)];
    const face = { turn: [lean, 0, 0] };
    put(once('clock hood', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.28, -0.27);
      shape.lineTo(0.28, -0.27);
      shape.lineTo(0.28, 0.17);
      shape.bezierCurveTo(0.24, 0.3, 0.13, 0.21, 0.07, 0.31);
      shape.quadraticCurveTo(0, 0.27, -0.07, 0.31);
      shape.bezierCurveTo(-0.13, 0.21, -0.24, 0.3, -0.28, 0.17);
      shape.closePath();
      return slab(shape, 0.09, 0.013, { segments: 3, curve: 10 });
    }), WOODS.dark, at(0, 0, 0), { ...face, ...wood });
    put(box(0.47, 0.47, 0.02, 0.04, 0.007), WOODS.red, at(0, -0.02, 0.062), { ...face, ...wood });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, y]) => {
      put(orb(0.016, 10), BRASS, at(x * 0.2, -0.02 + y * 0.2, 0.074), brass);
      round(4, (angle) => leaf(put, at(x * 0.2, -0.02 + y * 0.2, 0.074), [lean, 0, angle + 0.78], 0.036, BRASS, { broad: 0.3, droop: 0.1 }));
    });
    put(orb(0.032, 16), BRASS, at(0, 0.32, 0), brass);
    [-0.24, 0.24].forEach((x) => put(spun('clock finial', [[0, 0], [0.018, 0], [0.026, 0.02], [0.01, 0.045], [0, 0.07]], 12, 0.003), BRASS, at(x, 0.23, 0), { turn: [lean - HALF, 0, 0], ...brass }));
    put(drum(0.196, 0.196, 0.016, 44, 0.003), '#fffaf2', at(0, -0.02, 0.078), face);
    put(hoop(0.2, 0.014, 48), BRASS, at(0, -0.02, 0.086), { ...face, ...brass });
    put(hoop(0.118, 0.0025, 40), '#d8a9bd', at(0, -0.02, 0.087), face);
    const ways = [[0, 1], [1, 0]];
    for (let i = 0; i < 60; i += 1) {
      const angle = (i / 60) * TAU;
      const [x, y] = [Math.sin(angle), Math.cos(angle)];
      const isHour = i % 5 === 0;
      put(box(isHour ? 0.011 : 0.003, isHour ? (i % 15 ? 0.026 : 0.036) : 0.01, 0.003, 0.001, 0.001), isHour ? '#4a2636' : '#a88a98', at(x * (isHour ? 0.156 : 0.176), -0.02 + y * (isHour ? 0.156 : 0.176), 0.0875), { turn: [lean, 0, -angle] });
    }
    put(heartOf(0.05, 0.002, 0.001), '#ff9ecb', at(0, 0.035, 0.087), face);
    [[-0.9, 0.105, 0.012], [0, 0.15, 0.008]].forEach(([angle, long, wide], i) => {
      const mid = [Math.sin(angle) * long * 0.5, -0.02 + Math.cos(angle) * long * 0.5];
      put(box(wide, long, 0.005, 0.003, 0.002), '#4a2636', at(...mid, 0.094 + i * 0.006), { turn: [lean, 0, -angle] });
      put(heartOf(0.034 - i * 0.008, 0.005, 0.002), '#4a2636', at(Math.sin(angle) * long * 0.8, -0.02 + Math.cos(angle) * long * 0.8, 0.095 + i * 0.006), { turn: [lean, 0, -angle + Math.PI] });
    });
    put(orb(0.014, 12), BRASS, at(0, -0.02, 0.106), brass);
    return ways;
  },
  easel(put, { seed }) {
    const lean = 0.72;
    const at = (x, y, up) => [x, 0.04 + y * Math.cos(lean) - up * Math.sin(lean), 0.52 + y * Math.sin(lean) + up * Math.cos(lean)];
    const flat = { turn: [lean, 0, 0] };
    [-1, 1].forEach((side) => {
      put(tubeOf([at(side * 0.2, 0.3, -0.035), at(side * 0.24, -0.34, -0.035), [side * 0.29, -0.27, 0.01]], 0.02, { sides: 4, steps: 10 }), WOODS.light, [0, 0, 0], wood);
      put(orb(0.022, 10), BRASS, [side * 0.29, -0.27, 0.014], brass);
    });
    put(tubeOf([at(0, 0.3, -0.03), [0, 0.33, 0.4], [0, 0.4, 0.01]], 0.018, { sides: 4, steps: 5 }), WOODS.warm, [0, 0, 0], wood);
    put(orb(0.026, 10), BRASS, at(0, 0.31, -0.03), brass);
    put(tubeOf([[-0.19, -0.1, 0.2], [0, -0.09, 0.17], [0.19, -0.1, 0.2]], 0.006, { sides: 5, steps: 8 }), BRASS, [0, 0, 0], brass);
    put(box(0.78, 0.6, 0.02, 0.01, 0.005), '#8a5a3a', at(0, 0, -0.01), { ...flat, ...wood });
    [[0, 0.318, 0.86, 0], [0, -0.318, 0.86, 0], [-0.4, 0, 0.7, HALF], [0.4, 0, 0.7, HALF]].forEach(([x, y, long, turn]) => {
      put(box(long, 0.066, 0.045, 0.012, 0.014), BRASS, at(x, y, 0.012), { turn: [lean, 0, turn], ...brass });
      put(box(long - 0.09, 0.012, 0.012, 0.004, 0.004), '#fff1c8', at(x * 0.925, y * 0.905, 0.034), { turn: [lean, 0, turn], ...brass });
      const count = Math.round(long / 0.05);
      for (let i = 0; i < count; i += 1) {
        const part = ((i + 0.5) / count - 0.5) * (long - 0.1);
        put(orb(0.0105, 8), BRASS, at(x + Math.cos(turn) * part, y + Math.sin(turn) * part, 0.036), brass);
      }
    });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => {
      put(orb(0.024, 12), BRASS, at(x * 0.4, y * 0.318, 0.036), brass);
      round(5, (angle) => put(sprig, BRASS, at(x * 0.4, y * 0.318, 0.036), { turn: [lean, 0, angle], size: 0.062, ...brass }));
    });
    PICTURES[pick(['octopus', 'sunset', 'bouquet', 'stars'], seed)](put, at, flat);
    put(box(0.72, 0.075, 0.02, 0.01, 0.006), WOODS.light, at(0, -0.368, 0.03), { ...flat, ...wood });
    [['#e0407f', -0.16, 0.12], ['#4a9fd4', 0.02, -0.08]].forEach(([color, x, turn]) => {
      put(drum(0.006, 0.007, 0.2, 7, 0), WOODS.warm, at(x, -0.365, 0.05), { turn: [0, HALF, turn, 'ZYX'], ...wood });
      put(orb(0.011, 8), color, at(x - 0.11, -0.365 - turn * 0.1, 0.05), { size: [2, 1, 1] });
    });
  },
  rock(put, { seed }) {
    const boulder = (name, grow) => web(`boulder ${name}`, [26, 18], (u, v) => {
      const [a, b] = [u * TAU, v * Math.PI];
      const way = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
      let reach = 1.25;
      const some = chaos(name * 7 + 3);
      for (let i = 0; i < 15; i += 1) {
        const [t, h] = [some(0, TAU), some(-0.5, 1)];
        const f = Math.sqrt(1 - h * h);
        const facing = way[0] * Math.cos(t) * f + way[1] * Math.sin(t) * f + way[2] * h;
        if (facing > 0.05) reach = Math.min(reach, some(0.78, 1) / facing);
        else some();
      }
      const rough = 1 + 0.018 * Math.sin(u * 60 + v * 37) * Math.sin(v * 41);
      return [way[0] * reach * rough * grow, way[1] * reach * rough * grow, Math.max(-0.35, way[2] * reach * rough * 0.86) * grow];
    }, { isRound: true, tone: (u, v, [, , z]) => (z > grow * 0.42 ? [1.08, 1.06, 1.05] : [0.98, 0.97, 1]) });
    [[0.02, 0.04, 0.13, 0.34, '#a69eae'], [-0.27, -0.18, 0.07, 0.19, '#b9b1c0'], [0.27, -0.17, 0.06, 0.16, '#968ea0'], [0.05, -0.32, 0.03, 0.085, '#c2bac8'], [-0.36, 0.1, 0.03, 0.08, '#a69eae']].forEach(([x, y, z, r, color], i) => put(boulder(i + (seed % 3), r), color, [x, y, z], { turn: [0, 0, seed + i], ...stone }));
    const some = chaos(seed + 4);
    [[-0.08, 0.12, 0.39, 0.1], [0.13, 0.0, 0.385, 0.075], [-0.29, -0.16, 0.23, 0.06]].forEach(([x, y, z, r], k) => {
      put(orb(1, 12), '#6f9f4c', [x, y, z], { size: [r, r * 0.8, r * 0.34], grain: 'crumb' });
      for (let i = 0; i < 14; i += 1) {
        const [angle, reach] = [i * 2.4, Math.sqrt(i / 14) * r];
        put(orb(some(0.012, 0.02), 7), pick(['#8cc05c', '#79ae4f', '#a4d070'], i + k), [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8, z + r * 0.3 * (1 - (reach / r) ** 2)], { grain: 'crumb' });
      }
    });
    [0, 1, 2, 3].forEach((i) => tuft(put, [[-0.14, -0.35], [0.36, 0.04], [-0.4, -0.04], [0.2, -0.33]][i].concat(0), seed + i, 0.12, 6));
    mushroom(put, [0.13, -0.36, 0], 0.062);
    mushroom(put, [0.19, -0.33, 0], 0.042);
    const bug = [-0.24, -0.2, 0.235];
    put(orb(0.019, 12), '#e0243a', bug, { size: [1, 1.2, 0.8], ...shiny });
    put(orb(0.011, 9), '#2a1a26', [bug[0], bug[1] - 0.02, bug[2]], shiny);
    [[0.008, 0.006], [-0.008, 0.006], [0.007, -0.008], [-0.007, -0.008]].forEach(([x, y]) => put(orb(0.0035), '#2a1a26', [bug[0] + x, bug[1] + y, bug[2] + 0.013]));
  },
  armor(all, { seed }) {
    let put = all;
    const steel = { bin: 'metal', grain: 'brushed' };
    const plume = pick(['#e0205f', '#8a55c2', '#2f7fb0'], seed);
    put(box(0.64, 0.6, 0.05, 0.03, 0.012), WOODS.dark, [0, 0, 0.025], wood);
    put(box(0.56, 0.52, 0.03, 0.03, 0.008), WOODS.red, [0, 0, 0.062], wood);
    put(box(0.18, 0.01, 0.03, 0.004, 0.003), BRASS, [0, -0.302, 0.028], brass);
    [-1, 1].forEach((side) => {
      const x = side * 0.082;
      put(profiled('greave', 24, [[0.05, 0.09], [0.054, 0.13], [0.066, 0.2], [0.06, 0.25], [0.066, 0.262]]), STEEL, [x, 0, 0], steel);
      put(web('sabaton', [18, 10], (u, v) => {
        const reach = Math.sin(Math.PI * (0.1 + v * 0.86)) ** 0.55;
        const ridge = 1 + 0.05 * Math.sin(v * 34);
        return [Math.cos(u * TAU) * reach * 0.052 * ridge, 0.05 - v * 0.17, Math.max(0, Math.sin(u * TAU)) * reach * 0.06 * ridge * (1.1 - v * 0.6)];
      }, { isRound: true }), STEEL, [x, 0, 0.078], steel);
      put(orb(0.052, 16), STEEL, [x, -0.02, 0.27], { size: [1, 1, 0.8], ...steel });
      put(leafFan, BRASS, [x, -0.066, 0.272], { turn: [HALF, 0, 0], size: 0.05, ...brass });
      put(profiled('cuisse', 24, [[0.05, 0.28], [0.068, 0.33], [0.08, 0.4]]), STEEL, [x, 0, 0], steel);
      [0, 1, 2].forEach((i) => put(orb(0.098 - i * 0.012, 20), STEEL, [side * (0.185 + i * 0.016), 0, 0.645 - i * 0.03], { size: [0.92, 0.95, 0.66], ...steel }));
      put(hoop(0.09, 0.006, 24), BRASS, [side * 0.196, 0, 0.636], { size: [0.92, 0.95, 1], ...brass });
      const hand = side < 0 ? [-0.29, -0.1, 0.42] : [0.25, -0.13, 0.44];
      put(tubeOf([[side * 0.215, 0, 0.6], [side * 0.255, 0.0, 0.52], hand], (part) => 0.043 - part * 0.009, { sides: 12, steps: 8 }), STEEL, [0, 0, 0], steel);
      put(orb(0.045, 14), STEEL, [side * 0.255, 0.005, 0.52], { size: [1, 1, 0.9], ...steel });
      put(profiled('cuff', 18, [[0.034, 0], [0.05, 0.05], [0.046, 0.055]]), STEEL, hand, { turn: [0.6, 0, 0], ...steel });
      for (let i = 0; i < 4; i += 1) put(orb(0.015, 9), STEEL, [hand[0] + side * -0.004 + (i - 1.5) * 0.019 * (side < 0 ? 0.4 : 1), hand[1] - 0.03, hand[2] - 0.006 - (side < 0 ? (i - 1.5) * 0.017 : 0)], { size: [1, 1.3, 1], ...steel });
    });
    put(profiled('tasset', 64, [[0.13, 0.46], [0.15, 0.42], [0.185, 0.35], [0.19, 0.335], [0.18, 0.335]], (u, z) => 0.008 * Math.cos(u * TAU * 10) * (0.46 - z) * 8), STEEL, [0, 0, 0], { size: [1, 0.82, 1], ...steel });
    put(web('cuirass', [40, 16], (u, v) => {
      const profile = [[0.125, 0.45], [0.13, 0.48], [0.16, 0.54], [0.188, 0.61], [0.18, 0.67], [0.13, 0.705], [0.075, 0.72]];
      const at = v * (profile.length - 1);
      const i = Math.min(profile.length - 2, Math.floor(at));
      const [reach, z] = [0, 1].map((k) => mix(profile[i][k], profile[i + 1][k], at - i));
      const [c, s] = [Math.cos(u * TAU), Math.sin(u * TAU)];
      const keel = s < 0 ? 0.034 * Math.exp(-((c / 0.24) ** 2)) * Math.sin(Math.min(1, v * 1.2) * Math.PI) : 0;
      return [c * reach, s * (reach * 0.78 + keel), z];
    }, { isRound: true }), STEEL, [0, 0, 0], steel);
    put(hoop(0.134, 0.014, 34), '#7a3f24', [0, 0, 0.462], { size: [1, 0.82, 1], grain: 'hide' });
    put(box(0.045, 0.016, 0.036, 0.006, 0.004), BRASS, [0, -0.116, 0.462], brass);
    put(heartOf(0.075, 0.008), plume, [0, -0.182, 0.61], { turn: [HALF - 0.14, 0, 0], ...shiny });
    put(hoop(0.077, 0.012, 26), BRASS, [0, 0, 0.722], brass);
    put = tilted(all, [0, 0.02, 0.74], [-0.42, 0, 0], [0, -0.01, 0]);
    put(web('helmet', [34, 20], (u, v) => {
      const b = v * Math.PI * 0.86;
      const [c, s] = [Math.cos(u * TAU), Math.sin(u * TAU)];
      const comb = 0.013 * Math.exp(-((c / 0.12) ** 2)) * Math.sin(b);
      const beak = s < 0 ? 0.032 * Math.exp(-((c / 0.42) ** 2) - (((v - 0.66) / 0.16) ** 2)) : 0;
      return [c * Math.sin(b) * 0.108, s * (Math.sin(b) * 0.12 + beak) + s * comb, Math.cos(b) * 0.13 + comb];
    }, { isRound: true }), STEEL, [0, 0, 0.845], steel);
    put(box(0.15, 0.02, 0.012, 0.004, 0.004), '#241d2c', [0, -0.118, 0.862]);
    put(box(0.012, 0.03, 0.1, 0.004, 0.004), BRASS, [0, -0.13, 0.836], brass);
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i += 1) put(orb(0.0055), '#241d2c', [side * (0.034 + (i % 2) * 0.022), -0.142 + (i % 2) * 0.012, 0.815 - Math.floor(i / 2) * 0.022]);
      put(drum(0.018, 0.018, 0.02, 14, 0.004), BRASS, [side * 0.108, -0.01, 0.86], { turn: [0, HALF, 0], ...brass });
    });
    for (let i = 0; i < 16; i += 1) {
      const part = i / 15;
      const spread = ((i % 3) - 1) * 0.028;
      put(tubeOf([[0, 0.0 + part * 0.05, 0.975], [spread, 0.05 + part * 0.07, 1.05 - part * 0.02], [spread * 1.8, 0.14 + part * 0.08, 1.0 - part * 0.05], [spread * 2, 0.18 + part * 0.05, 0.9 - part * 0.06]], (at) => 0.017 * Math.sin(Math.PI * (0.2 + at * 0.76)), { sides: 6, steps: 9 }), i % 2 ? plume : pale(plume, 0.2), [0, 0, 0], { grain: 'hair' });
    }
    put = all;
    put(drum(0.014, 0.014, 1.0, 9, 0.002), WOODS.warm, [-0.3, -0.13, 0.56], wood);
    put(web('blade', [8, 8], (u, v) => {
      const wide = v < 0.3 ? 0.02 + v * 0.13 : 0.059 * (1 - ((v - 0.3) / 0.7) ** 1.5);
      return [Math.cos(u * TAU) * wide, Math.sin(u * TAU) * wide * 0.24, v * 0.2];
    }, { isRound: true }), STEEL, [-0.3, -0.13, 1.05], steel);
    put(orb(0.022, 11), BRASS, [-0.3, -0.13, 1.05], brass);
    put(web('pennon', [8, 10], (u, v) => [v * 0.19, 0.02 * Math.sin(v * 7) * v, (u - 0.5) * 0.13 * (1 - v * 0.8) + 0.0]), plume, [-0.288, -0.13, 0.96], cloth);
    const shield = [0.25, -0.2, 0.36];
    const face = { turn: [HALF - 0.24, 0, 0.1] };
    const outline = (grow) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.14 - grow, 0.15 + grow);
      shape.quadraticCurveTo(0, 0.19 + grow, 0.14 + grow, 0.15 + grow);
      shape.bezierCurveTo(0.15 + grow, -0.02, 0.1 + grow, -0.13, 0, -0.2 - grow);
      shape.bezierCurveTo(-0.1 - grow, -0.13, -0.15 - grow, -0.02, -0.14 - grow, 0.15 + grow);
      return shape;
    };
    put(once('shield edge', () => slab(outline(0.012), 0.02, 0.008, { segments: 2, curve: 10 })), BRASS, shield, { ...face, ...brass });
    put(once('shield face', () => slab(outline(-0.008), 0.028, 0.006, { segments: 2, curve: 10 })), plume, shield, { ...face, ...shiny });
    put(box(0.03, 0.31, 0.034, 0.004, 0.003), '#fff1f6', shield, { ...face, ...shiny });
    put(box(0.25, 0.03, 0.034, 0.004, 0.003), '#fff1f6', [shield[0], shield[1], shield[2] + 0.04], { ...face, ...shiny });
    put(orb(0.03, 16), BRASS, [shield[0], shield[1] - 0.025, shield[2] + 0.04], brass);
  },
  cake(put) {
    put(spun('cake stand', [[0, 0], [0.22, 0], [0.225, 0.014], [0.12, 0.034], [0.05, 0.06], [0.045, 0.1], [0.07, 0.14], [0.1, 0.17], [0, 0.17]], 38, 0.005), '#fff5fa', [0, 0, 0], shiny);
    put(profiled('stand plate', 96, [[0, 0.168], [0.42, 0.172], [0.448, 0.19], [0.45, 0.2], [0.43, 0.202], [0, 0.198]], (u, z, reach) => (reach > 0.4 ? 0.012 * Math.cos(u * TAU * 24) : 0)), '#fff5fa', [0, 0, 0], shiny);
    round(24, (angle) => put(orb(0.0105, 8), '#ff9ecb', [Math.cos(angle) * 0.432, Math.sin(angle) * 0.432, 0.202], shiny));
    [[0.36, 0.2, 0.17, '#ff9ecb', '#fff7fa'], [0.255, 0.385, 0.155, '#fff2da', '#ff7ab8'], [0.155, 0.555, 0.135, '#ff9ecb', '#fff7fa']].forEach(([r, z, tall, dough, cream], tier) => {
      put(drum(r, r, tall, 44, 0.016), dough, [0, 0, z + tall / 2], { grain: 'felt' });
      put(web(`icing ${tier}`, [64 - tier * 12, 8], (u, v) => {
        const drip = 0.02 + 0.028 * (0.5 + 0.5 * Math.sin(u * TAU * (9 - tier * 2) + tier)) ** 2 + 0.018 * (0.5 + 0.5 * Math.sin(u * TAU * (13 - tier * 3) + 1)) ** 3;
        if (v < 0.6) return [Math.cos(u * TAU) * (v / 0.6) * (r + 0.004), Math.sin(u * TAU) * (v / 0.6) * (r + 0.004), z + tall + 0.009];
        const low = (v - 0.6) / 0.4;
        return [Math.cos(u * TAU) * (r + 0.012 * Math.sin(low * Math.PI) + 0.004), Math.sin(u * TAU) * (r + 0.012 * Math.sin(low * Math.PI) + 0.004), z + tall + 0.009 - low * (drip + 0.012)];
      }, { isRound: true }), cream, [0, 0, 0], shiny);
      const shells = Math.round((r * TAU) / 0.058);
      round(shells, (angle) => {
        put(web('shell', [7, 5], (u, v) => {
          const reach = Math.sin(Math.PI * v ** 0.7) * (1 - v * 0.45) * (1 + 0.14 * Math.cos(u * TAU * 5));
          return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, v * 1.5];
        }, { isRound: true }), tier % 2 ? '#ff9ecb' : '#ffffff', [Math.cos(angle) * (r + 0.012), Math.sin(angle) * (r + 0.012), z + 0.012], { turn: [0, HALF * 0.86, angle + HALF, 'ZYX'], size: 0.021 });
      });
      const swirl = web('swirl', [10, 9], (u, v) => {
        const reach = (1 - v) ** 0.8 * (1 + 0.2 * Math.cos(u * TAU * 5 + v * 6));
        return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, v * 1.35];
      }, { isRound: true });
      const count = [12, 8, 0][tier];
      round(count, (angle, i) => {
        const spot = [Math.cos(angle) * (r - 0.05), Math.sin(angle) * (r - 0.05), z + tall + 0.01];
        put(swirl, cream === '#fff7fa' ? '#ffffff' : '#ff9ecb', spot, { size: 0.033 });
        if (i % 2) put(orb(0.018, 12), '#d4124a', [spot[0], spot[1], spot[2] + 0.045], shiny);
        else heartTop(put, spot);
      });
      round(9 - tier * 2, (angle) => put(heartOf(0.042, 0.005), tier % 2 ? '#e0407f' : '#ffffff', [Math.cos(angle) * (r + 0.004), Math.sin(angle) * (r + 0.004), z + tall * 0.42], { turn: [HALF, 0, angle + HALF, 'ZYX'] }), -HALF);
    });
    const some = chaos(3);
    for (let i = 0; i < 40; i += 1) {
      const [tier, angle] = [i % 3, some(0, TAU)];
      const [inner, outer, z] = [[0.27, 0.3, 0.381], [0.165, 0.19, 0.551], [0.02, 0.13, 0.701]][tier];
      const reach = some(inner, outer);
      put(drum(0.0035, 0.0035, 0.018, 5, 0), pick(['#ffd15c', '#8fd0c8', '#e0407f', '#b58af0'], i), [Math.cos(angle) * reach, Math.sin(angle) * reach, z + 0.001], { turn: [HALF, 0, some(0, 3), 'ZYX'] });
    }
    round(5, (angle, i) => candle(put, [Math.cos(angle) * 0.095, Math.sin(angle) * 0.095, 0.7], 0.075, 0.0095, i % 2 ? '#ff9ecb' : '#8fd0c8'), 0.4);
    apple(put, [0, 0, 0.735], '#e0123f', 0.045);
  },
  mirror(put) {
    const lean = 0.7;
    const at = (x, y, up) => [x, 0.1 + y * Math.cos(lean) - up * Math.sin(lean), 0.46 + y * Math.sin(lean) + up * Math.cos(lean)];
    const flat = { turn: [lean, 0, 0] };
    [-1, 1].forEach((side) => {
      put(tubeOf([[side * 0.375, 0.1, 0.5], [side * 0.375, 0.1, 0.12], [side * 0.36, -0.02, 0.045], [side * 0.375, -0.15, 0.02]], 0.017, { sides: 8, steps: 14 }), BRASS, [0, 0, 0], brass);
      put(tubeOf([[side * 0.375, 0.1, 0.12], [side * 0.36, 0.22, 0.045], [side * 0.375, 0.33, 0.02]], 0.017, { sides: 8, steps: 8 }), BRASS, [0, 0, 0], brass);
      [-0.15, 0.33].forEach((y) => put(orb(0.026, 12), BRASS, [side * 0.375, y, 0.024], brass));
      put(spun('mirror knob', [[0, 0], [0.02, 0], [0.032, 0.02], [0.02, 0.04], [0.026, 0.055], [0, 0.085]], 14, 0.003), BRASS, [side * 0.375, 0.1, 0.49], brass);
      put(drum(0.022, 0.022, 0.06, 12, 0.005), BRASS, [side * 0.36, 0.1, 0.46], { turn: [0, HALF, 0], ...brass });
    });
    put(tubeOf([[-0.375, 0.1, 0.13], [0, 0.1, 0.09], [0.375, 0.1, 0.13]], 0.013, { sides: 7, steps: 12 }), BRASS, [0, 0, 0], brass);
    put(drum(0.31, 0.31, 0.03, 44, 0.006), WOODS.dark, at(0, 0, -0.005), { ...flat, size: [1, 1.32, 1], ...wood });
    put(web('mirror glass', [44, 8], (u, v) => [Math.cos(u * TAU) * v * 0.285, Math.sin(u * TAU) * v * 0.285 * 1.33, 0.012 * (1 - v ** 6)], {
      isRound: true, tone: (u, v) => [0.84 + 0.1 * Math.sin(u * TAU) * v, 0.9 + 0.06 * Math.sin(u * TAU) * v, 0.98],
    }), '#dfeaf6', at(0, 0, 0.012), { ...flat, bin: 'metal' });
    [[0.3, 0.17], [0.08, 0.05], [-0.42, 0.03]].forEach(([from, wide]) => put(web(`gleam ${from} ${wide}`, [2, 12], (u, v) => {
      const across = from + (u - 0.5) * wide;
      const way = (v * 2 - 1) * Math.sqrt(1 - across * across) * 0.96;
      return [(across * 0.74 - way * 0.67) * 0.285, (across * 0.67 + way * 0.74) * 0.379, 0.0065];
    }), '#ffffff', at(0, 0, 0.0205), { ...flat, ...shiny }));
    put(hoop(0.3, 0.024, 52), BRASS, at(0, 0, 0.018), { ...flat, size: [1, 1.32, 1], ...brass });
    put(hoop(0.276, 0.006, 52), '#fff1c8', at(0, 0, 0.026), { ...flat, size: [1, 1.33, 1], ...brass });
    round(40, (angle) => put(orb(0.0135, 9), BRASS, at(Math.cos(angle) * 0.325, Math.sin(angle) * 0.429, 0.018), brass));
    round(16, (angle) => put(sprig, BRASS, at(Math.cos(angle) * 0.318, Math.sin(angle) * 0.42, 0.022), { turn: [lean, 0, Math.atan2(Math.sin(angle) * 1.32, Math.cos(angle)) + 0.7], size: 0.065, ...brass }));
    put(heartOf(0.12, 0.02, 0.01), '#e0407f', at(0, 0.46, 0.022), { ...flat, ...shiny });
    [-1, 1].forEach((side) => {
      put(tubeOf([at(side * 0.05, 0.44, 0.02), at(side * 0.12, 0.475, 0.02), at(side * 0.17, 0.43, 0.02), at(side * 0.13, 0.4, 0.02), at(side * 0.105, 0.425, 0.02)], (part) => 0.015 - part * 0.006, { sides: 7, steps: 16 }), BRASS, [0, 0, 0], brass);
      put(tubeOf([at(side * 0.02, -0.44, 0.02), at(side * 0.09, -0.455, 0.02), at(side * 0.13, -0.42, 0.02), at(side * 0.1, -0.4, 0.02)], (part) => 0.013 - part * 0.005, { sides: 7, steps: 12 }), BRASS, [0, 0, 0], brass);
    });
  },
  helm(put) {
    const lean = 0.75;
    put(box(0.58, 0.52, 0.045, 0.03, 0.012), WOODS.dark, [0, 0.12, 0.022], wood);
    put(box(0.48, 0.42, 0.035, 0.025, 0.01), WOODS.warm, [0, 0.12, 0.06], wood);
    put(profiled('helm post', 64, [[0.17, 0.075], [0.172, 0.1], [0.13, 0.13], [0.105, 0.17], [0.1, 0.3], [0.118, 0.36], [0.15, 0.38], [0.15, 0.405], [0, 0.41]], (u, z) => (z > 0.15 && z < 0.34 ? -0.009 * Math.abs(Math.sin(u * TAU * 8)) : 0)), WOODS.red, [0, 0.16, 0], wood);
    [[0.174, 0.09], [0.152, 0.392]].forEach(([r, z]) => put(hoop(r, 0.008, 34), BRASS, [0, 0.16, z], brass));
    put(drum(0.12, 0.13, 0.05, 30, 0.01), BRASS, [0, 0.21, 0.435], brass);
    put(drum(0.098, 0.098, 0.006, 28, 0.001), '#fffaf2', [0, 0.21, 0.461]);
    round(4, (angle, i) => put(cone(0.014, 0.075, 4), i ? '#4a2446' : '#d4124a', [Math.cos(angle) * 0.04, 0.21 + Math.sin(angle) * 0.04, 0.466], { turn: [0, HALF, angle, 'ZYX'], size: [0.3, 1, 1] }), HALF);
    round(12, (angle) => put(orb(0.004), '#4a2446', [Math.cos(angle) * 0.085, 0.21 + Math.sin(angle) * 0.085, 0.465]));
    const at = (x, y, up = 0) => [x, 0.02 + y * Math.cos(lean) - up * Math.sin(lean), 0.5 + y * Math.sin(lean) + up * Math.cos(lean)];
    const flat = { turn: [lean, 0, 0] };
    put(drum(0.028, 0.028, 0.2, 14, 0.004), IRON, at(0, 0, -0.07), flat);
    const ring = web('helm ring', [64, 10], (u, v) => {
      const angle = v * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const square = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** (-1 / 4);
      const reach = 0.268 + c * square * 0.04;
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, s * square * 0.026];
    }, { map: [0.25, 1.7] });
    put(ring, WOODS.warm, at(0, 0), { ...flat, ...wood });
    [0.286, 0.25].forEach((r) => put(hoop(r, 0.0065, 48), BRASS, at(0, 0, 0.026), { ...flat, ...brass }));
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const spoke = once('spoke', () => spun('spoke', [[0, 0], [0.017, 0], [0.021, 0.03], [0.013, 0.045], [0.022, 0.1], [0.013, 0.15], [0.019, 0.17], [0.014, 0.2], [0.014, 0.25], [0.022, 0.262], [0.014, 0.275], [0.02, 0.31], [0.025, 0.345], [0.02, 0.38], [0.009, 0.392], [0, 0.394]], 9, 0));
      const way = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(c, s * Math.cos(lean), s * Math.sin(lean))));
      put(spoke, i === 2 ? '#d4a05e' : WOODS.light, at(c * 0.055, s * 0.055), { turn: [way.x, way.y, way.z], ...wood });
      put(orb(0.011, 8), BRASS, at(Math.cos(angle + 0.39) * 0.268, Math.sin(angle + 0.39) * 0.268, 0.027), brass);
      if (i === 2) put(hoop(0.022, 0.006, 14), BRASS, at(0, 0.36), { turn: [lean + HALF, 0, 0], ...brass });
    }
    put(drum(0.078, 0.07, 0.07, 26, 0.012), WOODS.dark, at(0, 0, 0.004), { ...flat, ...wood });
    put(spun('hub', [[0, 0], [0.058, 0], [0.06, 0.008], [0.04, 0.018], [0.026, 0.026], [0, 0.03]], 26, 0.003), BRASS, at(0, 0, 0.038), { ...flat, ...brass });
    put(heartOf(0.036, 0.006), '#e0407f', at(0, 0, 0.069), { ...flat, ...shiny });
  },
  coffin(put) {
    const outline = (grow) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.86 - grow, -0.13);
      shape.bezierCurveTo(-0.8, -0.24 - grow, -0.62, -0.24 - grow, -0.54, -0.2 - grow);
      shape.bezierCurveTo(-0.48, -0.36 - grow, -0.3, -0.36 - grow, -0.18, -0.33 - grow);
      shape.lineTo(0.72, -0.19 - grow);
      shape.quadraticCurveTo(0.86 + grow, -0.18 - grow, 0.86 + grow, 0);
      shape.quadraticCurveTo(0.86 + grow, 0.18 + grow, 0.72, 0.19 + grow);
      shape.lineTo(-0.18, 0.33 + grow);
      shape.bezierCurveTo(-0.3, 0.36 + grow, -0.48, 0.36 + grow, -0.54, 0.2 + grow);
      shape.bezierCurveTo(-0.62, 0.24 + grow, -0.8, 0.24 + grow, -0.86 - grow, 0.13);
      shape.closePath();
      return shape;
    };
    put(box(1.9, 0.86, 0.05, 0.02, 0.01), '#b8925f', [0, 0, 0.025], stone);
    put(box(1.82, 0.78, 0.16, 0.015, 0.008), '#d1ae7a', [0, 0, 0.13], stone);
    put(box(1.92, 0.88, 0.045, 0.025, 0.012), '#dfc394', [0, 0, 0.232], stone);
    for (let i = 0; i < 15; i += 1) {
      const x = -0.84 + i * 0.12;
      SIGNS[i % SIGNS.length](put, [x, -0.393, 0.13]);
    }
    [0.062, 0.198].forEach((z) => put(box(1.8, 0.008, 0.008, 0.002, 0.002), '#a87f4c', [0, -0.391, z]));
    put(once('coffin low', () => slab(outline(0.012), 0.05, 0.012, { segments: 2, curve: 10 })), '#2f7fb0', [0, 0, 0.29], shiny);
    put(once('coffin lid', () => slab(outline(-0.012), 0.05, 0.07, { segments: 6, curve: 12 })), '#f0b93a', [0, 0, 0.38], shiny);
    const top = 0.4785;
    const wideAt = (x) => mix(0.318, 0.178, (x + 0.18) / 0.9);
    const over = (y, half) => top - (0.07 - Math.sqrt(Math.max(0, 0.0049 - Math.max(0, Math.abs(y) - half + 0.07) ** 2)));
    [-0.13, -0.07, 0.02, 0.08, 0.17, 0.23, 0.32, 0.38, 0.47, 0.53, 0.62].forEach((x, i) => {
      put(web(`wrap ${x}`, [3, 26], (u, v) => {
        const own = x + (u - 0.5) * 0.034;
        const y = Math.sin((v - 0.5) * Math.PI) * (wideAt(own) + 0.001);
        return [own, y, over(y, wideAt(own))];
      }), i % 4 === 0 ? '#d4354f' : i % 2 ? '#2f7fb0' : '#1f8a8a', [0, 0, 0], shiny);
    });
    [0.125, 0.275, 0.425, 0.575].forEach((x, k) => {
      const count = 5 - k;
      for (let i = 0; i < count; i += 1) put(orb(0.0165, 10), i % 2 ? '#d4354f' : '#fff1c8', [x, (i - (count - 1) / 2) * 0.075, top + 0.001], { size: [1, 1, 0.6], ...shiny });
    });
    [0.05, 0.085, 0.12, 0.155].forEach((r, i) => put(web(`collar ${i}`, [26, 4], (u, v) => {
      const angle = (u - 0.5) * 2.7;
      const reach = 0.13 + r + v * 0.028;
      return [-0.655 + Math.cos(angle) * reach, Math.sin(angle) * reach * 1.02, 0.48 - Math.max(0, Math.abs(Math.sin(angle) * reach) - 0.19) * 0.42];
    }), ['#2f7fb0', '#fff1c8', '#d4354f', '#1f8a8a'][i], [0, 0, 0], shiny));
    const hood = (u, v, rise = 0) => {
      const angle = -2.2 + u * 4.4;
      const reach = 0.15 + v * 0.075;
      return [-0.68 - Math.cos(angle) * (reach + rise) * 1.02, Math.sin(angle) * (reach + rise) * (1 + v * 0.12), 0.51 + rise - v ** 2 * 0.09 - (Math.cos(angle) < 0 ? 0.02 : 0)];
    };
    put(web('nemes', [32, 8], hood), '#f7c94f', [0, 0, 0], shiny);
    for (let i = 0; i < 13; i += 1) put(web(`nemes ${i}`, [2, 7], (u, v) => hood((i + 0.27 + u * 0.46) / 13, v, 0.0025)), '#2f7fb0', [0, 0, 0], shiny);
    put(web('pharaoh', [34, 26], (u, v) => {
      const [a, b] = [u * TAU, v * Math.PI];
      const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
      const near = (px, py, wide, tall) => (z > 0 ? Math.exp(-(((x - px) / wide) ** 2) - (((y - py) / tall) ** 2)) : 0);
      const push = near(0.08, 0, 0.26, 0.13) * 0.24 - (near(-0.12, 0.36, 0.12, 0.2) + near(-0.12, -0.36, 0.12, 0.2)) * 0.09 + near(0.46, 0, 0.07, 0.2) * 0.1 + near(0.78, 0, 0.16, 0.24) * 0.1;
      return [x * 0.15, y * 0.132 * (x > 0 ? 1 - 0.16 * x * x : 1), z * 0.1 * (1 + push)];
    }, { isRound: true }), '#f3c98d', [-0.665, 0, 0.47], { grain: 'skin' });
    [-1, 1].forEach((side) => {
      put(orb(1, 14), '#fffdf6', [-0.683, side * 0.048, 0.556], { size: [0.012, 0.024, 0.01] });
      put(orb(0.0095, 10), '#241a26', [-0.683, side * 0.048, 0.565], shiny);
      put(tubeOf([[-0.683, side * 0.018, 0.565], [-0.698, side * 0.045, 0.566], [-0.686, side * 0.078, 0.555], [-0.684, side * 0.106, 0.532]], 0.0042, { sides: 5, steps: 12 }), '#1f3f6a');
      put(tubeOf([[-0.714, side * 0.02, 0.566], [-0.728, side * 0.052, 0.561], [-0.722, side * 0.088, 0.54]], 0.0052, { sides: 5, steps: 9 }), '#1f3f6a');
      put(tubeOf([[-0.44, side * 0.24, 0.45], [-0.32, side * 0.16, 0.488], [-0.24, side * -0.03, 0.498]], 0.034, { sides: 9, steps: 12, flat: 0.7 }), '#f7cf6a', [0, 0, 0], shiny);
      put(orb(0.036, 12), '#f3c98d', [-0.235, side * -0.045, 0.505], { size: [0.9, 1.1, 0.7], grain: 'skin' });
      put(box(0.21, 0.086, 0.012, 0.012, 0.004), '#f7c94f', [-0.46, side * 0.115, 0.486], shiny);
      for (let i = 0; i < 6; i += 1) put(box(0.014, 0.088, 0.013, 0.002, 0.002), '#2f7fb0', [-0.545 + i * 0.034, side * 0.115, 0.4865], shiny);
    });
    put(tubeOf([[-0.585, -0.03, 0.556], [-0.578, 0, 0.562], [-0.585, 0.03, 0.556]], (part) => 0.004 + 0.004 * Math.sin(part * Math.PI), { sides: 6, steps: 8 }), '#c4604a');
    put(tubeOf([[-0.545, 0, 0.53], [-0.49, 0, 0.53], [-0.43, 0, 0.53], [-0.41, 0, 0.545]], (part) => 0.012 + part * 0.007, { sides: 8, steps: 12 }), '#2f7fb0', [0, 0, 0], shiny);
    put(tubeOf([[-0.8, 0, 0.51], [-0.83, 0, 0.55], [-0.79, 0, 0.58], [-0.765, 0, 0.6]], (part) => 0.014 + part * 0.005, { sides: 8, steps: 10 }), BRASS, [0, 0, 0], brass);
    [[-0.055, 1], [0.055, -1]].forEach(([y, side]) => put(drum(0.009, 0.009, 0.26, 7, 0), side > 0 ? '#2f7fb0' : '#d4354f', [-0.31, y * 1.6, 0.53], { turn: [0, HALF, side * 0.42, 'ZYX'], ...shiny }));
    put(tubeOf([[-0.425, 0.14, 0.53], [-0.47, 0.165, 0.53], [-0.455, 0.21, 0.525], [-0.415, 0.195, 0.525]], 0.009, { sides: 6, steps: 10 }), BRASS, [0, 0, 0], brass);
    [0, 1, 2].forEach((i) => put(tubeOf([[-0.425, -0.14, 0.53], [-0.45 + i * 0.012, -0.19, 0.525], [-0.42 + i * 0.03, -0.235, 0.5]], 0.0055, { sides: 5, steps: 6 }), BRASS, [0, 0, 0], brass));
    put(orb(0.036, 16), '#1f8a8a', [-0.075, 0, 0.472], { size: [1.25, 1, 0.55], ...shiny });
    [-1, 1].forEach((side) => put(web('scarab wing', [10, 6], (u, v) => [0.02 - u * 0.05 - v * 0.02, side * (0.03 + v * 0.13), 0.006 * Math.sin(u * 9)], { tone: (u, v) => (Math.floor(v * 7) % 2 ? [1, 1, 1] : [0.3, 0.8, 1]) }), '#f7c94f', [-0.07, 0, 0.471], { size: [1, side, 1], ...shiny }));
    put(box(0.05, 0.24, 0.05, 0.02, 0.012), '#f7cf6a', [0.8, 0, 0.45], shiny);
  },
  rug(put, piece) {
    const [wide, deep] = [piece.wide - 0.2, piece.tall - 0.2];
    const line = piece.line;
    const isWide = piece.wide >= piece.tall;
    const [half, span] = isWide ? [wide / 2, deep] : [deep / 2, wide];
    [-1, 1].forEach((side) => {
      const ends = isWide ? [[side * half, side * span / 2], [side * half, -side * span / 2]] : [[-side * span / 2, side * half], [side * span / 2, side * half]];
      fringe(put, ends, 0.012, line, Math.round(span * 24), 0.058);
    });
    put(piping(wide, deep, 0.03, 0.012), piece.base, [0, 0, 0.008], cloth);
    put(piping(wide - 0.03, deep - 0.03, 0.02, 0.004), piece.line, [0, 0, 0.016], cloth);
  },
  towel(put, piece) {
    const lean = piece.seed % 2 ? -0.1 : 0.12;
    [-1, 1].forEach((side) => {
      const [a, b] = [inTurn([0, 0, 0], lean, [side * 0.27, side * 0.41, 0]), inTurn([0, 0, 0], lean, [-side * 0.27, side * 0.41, 0])];
      fringe(put, [b, a], 0.01, '#ffffff', 16, 0.04);
    });
    const spot = inTurn([0, 0, 0], lean, [0.34, 0.26, 0]);
    put(web('sandal', [16, 5], (u, v) => {
      const angle = u * TAU;
      return [Math.cos(angle) * v * (0.034 + 0.006 * Math.sin(angle)), Math.sin(angle) * v * 0.082, 0.016 * (1 - v ** 6)];
    }, { isRound: true }), '#ff7fae', [spot[0], spot[1], 0.004], { turn: [0, 0, lean + 0.1] });
    put(web('sandal', []), '#ff7fae', inTurn([spot[0], spot[1], 0.004], lean, [0.085, -0.02, 0]), { turn: [0, 0, lean - 0.12] });
    [[0, 0.1, 0], [0.085, -0.12, -0.02]].forEach(([dx, own, dy]) => {
      const base = inTurn([spot[0], spot[1], 0], lean, [dx, dy, 0]);
      put(tubeOf([inTurn(base, lean + own, [-0.03, -0.01, 0.014]), inTurn(base, lean + own, [-0.012, 0.03, 0.045]), inTurn(base, lean + own, [0, 0.055, 0.02])], 0.006, { sides: 5, steps: 8 }), '#ffffff');
      put(tubeOf([inTurn(base, lean + own, [0.03, -0.01, 0.014]), inTurn(base, lean + own, [0.012, 0.03, 0.045]), inTurn(base, lean + own, [0, 0.055, 0.02])], 0.006, { sides: 5, steps: 8 }), '#ffffff');
    });
    const shell = inTurn([0, 0, 0], lean, [-0.36, -0.26, 0]);
    put(web('seashell', [22, 7], (u, v) => {
      const angle = (u - 0.5) * 2.5;
      return [Math.sin(angle) * v, Math.cos(angle) * v, 0.34 * Math.sin(v * Math.PI * 0.8) + 0.05 * Math.cos(u * 9 * TAU) * v];
    }), '#ffd0c4', [shell[0], shell[1], 0.006], { size: 0.062, turn: [0, 0, 0.6] });
  },
  puddle(put, { seed }) {
    const edge = chaos(seed);
    const reaches = Array.from({ length: 9 }, () => edge(0.27, 0.42));
    const wideAt = (u) => {
      const at = u * 9;
      const [i, part] = [Math.floor(at) % 9, (at % 1) ** 2 * (3 - 2 * (at % 1))];
      return mix(reaches[i], reaches[(i + 1) % 9], part);
    };
    put(web(`mud ${seed}`, [54, 3], (u, v) => {
      const reach = wideAt(u) + 0.035 - v * 0.035;
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach * 0.88, 0.004 + 0.012 * Math.sin(v * Math.PI * 0.6)];
    }, { isRound: true }), '#8a6a58', [0, 0, 0], { grain: 'crumb' });
    put(web(`pool ${seed}`, [54, 12], (u, v) => {
      const reach = wideAt(u) * v;
      const wave = 0.0035 * Math.sin(Math.hypot(Math.cos(u * TAU) * reach + 0.08, Math.sin(u * TAU) * reach - 0.05) * 95) * Math.exp(-v * 1.4);
      return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach * 0.88, 0.021 * (1 - v ** 9) + wave];
    }, { isRound: true, tone: (u, v) => [0.82 + v * 0.16, 0.92 + v * 0.08, 1] }), '#86c1e4', [0, 0, 0.004], shiny);
    [[0.4, 0.33, 0.04], [-0.41, -0.31, 0.03], [0.42, -0.24, 0.022], [-0.36, 0.36, 0.018]].forEach(([x, y, r]) => put(orb(r, 14), '#86c1e4', [x, y, 0.008], { size: [1.2, 1, 0.3], ...shiny }));
    if (seed % 2) {
      const boat = [0.17, 0.13, 0.026];
      const paper = { turn: [0, 0, 0.5] };
      put(web('paper hull', [8, 6], (u, v) => {
        const [x, y] = [u * 2 - 1, v * 2 - 1];
        const wide = 0.045 * (1 - Math.abs(x) ** 2.4);
        return [x * (0.075 + Math.abs(y) * 0.03), y * wide, Math.abs(y) * (0.04 + 0.022 * x * x)];
      }), '#fffaf5', boat, paper);
      put(cone(0.05, 0.075, 4), '#ffffff', [boat[0], boat[1], boat[2] + 0.055], { size: [1, 0.36, 1], ...paper });
      put(heartOf(0.03, 0.002, 0.001), '#e0407f', inTurn(boat, 0.5, [0.0, -0.034, 0.05]), { turn: [HALF - 0.5, 0, 0.5, 'ZYX'] });
    } else leaf(put, [0.13, 0.13, 0.028], [0, -0.1, 0.7], 0.13, '#e0a03c', { broad: 0.3, droop: 0.05 });
  },
};

const leafFan = web('fan', [12, 4], (u, v) => {
  const angle = u * Math.PI;
  return [Math.cos(angle) * v, Math.sin(angle) * v, 0.1 * (1 - v) + 0.05 * Math.cos(u * 6 * TAU) * v];
});
function knob(put, [x, y, z], r) {
  put(orb(r, 11), BRASS, [x, y, z], brass);
}
function heartTop(put, [x, y, z]) {
  put(heartOf(0.032, 0.006), '#e0407f', [x, y - 0.012, z + 0.046], { turn: [0.6, 0, 0], ...shiny });
}
const SIGNS = [
  (put, at) => put(orb(0.026, 12), '#a87f4c', at, { size: [1, 0.3, 1], ...stone }),
  (put, at) => put(box(0.05, 0.008, 0.05, 0.004, 0.003), '#a87f4c', at, stone),
  (put, at) => [-0.02, 0, 0.02].forEach((z) => put(tubeOf([[-0.03, 0, z], [-0.015, 0, z + 0.01], [0, 0, z], [0.015, 0, z + 0.01], [0.03, 0, z]], 0.0045, { sides: 4, steps: 10 }), '#a87f4c', at)),
  (put, at) => {
    put(hoop(0.016, 0.0055, 14), '#a87f4c', [at[0], at[1], at[2] + 0.024], { turn: [HALF, 0, 0], size: [0.8, 1.2, 1] });
    put(box(0.009, 0.009, 0.045, 0.002, 0.002), '#a87f4c', [at[0], at[1], at[2] - 0.018]);
    put(box(0.04, 0.009, 0.009, 0.002, 0.002), '#a87f4c', at);
  },
  (put, at) => put(web('sign bird', [10, 8], (u, v) => [(v - 0.45) * 0.075, Math.cos(u * TAU) * 0.007, Math.sin(u * TAU) * 0.018 * Math.sin(Math.PI * v ** 0.6) + v * 0.014]), '#a87f4c', at, stone),
];
const PICTURES = {
  ground(put, at, flat, name, tone, [across, along] = [4, 10]) {
    put(web(`canvas ${name}`, [across, along], (u, v) => [(u - 0.5) * 0.74, (v - 0.5) * 0.57, 0], { tone }), '#ffffff', at(0, 0, 0.012), flat);
  },
  layer(put, at, flat, name, wave, color, up) {
    put(web(`layer ${name}`, [32, 1], (u, v) => [(u - 0.5) * 0.74, -0.285 + v * wave(u), 0]), color, at(0, 0, up), flat);
  },
  octopus(put, at, flat) {
    PICTURES.ground(put, at, flat, 'sea', (u, v) => [0.03 + v * 0.2, 0.22 + v * 0.44, 0.4 + v * 0.44]);
    [[-0.2, 0.05, 0.3], [0.02, 0.08, 0.24], [0.24, 0.05, 0.3]].forEach(([x, wide, lean]) => put(web(`ray ${x}`, [2, 5], (u, v) => [x + (u - 0.5) * wide * (1.7 - v * 0.7) - (1 - v) * lean * 0.3, -0.2 + v * 0.485, 0], { tone: (u, v) => [0.25 + v * 0.75, 0.6 + v * 0.4, 0.8 + v * 0.2] }), '#57a9c9', at(0, 0, 0.0126), flat));
    PICTURES.layer(put, at, flat, 'reef', (u) => 0.13 + 0.03 * Math.sin(u * 8 + 1) + 0.012 * Math.sin(u * 23), '#2f6f8f', 0.0132);
    PICTURES.layer(put, at, flat, 'sand', (u) => 0.085 + 0.02 * Math.sin(u * 9), '#f0cf8f', 0.0138);
    const pink = '#f0609a';
    for (let i = 0; i < 8; i += 1) {
      const side = i < 4 ? -1 : 1;
      const k = i % 4;
      const path = [[side * 0.03, -0.03 - k * 0.004], [side * (0.09 + k * 0.024), -0.05 + k * 0.028 - 0.05], [side * (0.13 + k * 0.045), -0.13 + k * 0.055], [side * (0.19 + k * 0.03), -0.1 + k * 0.07], [side * (0.185 + k * 0.022), -0.055 + k * 0.066]];
      put(tubeOf(path.map(([x, y]) => at(x, y, 0.024)), (part) => 0.022 * (1.08 - part), { sides: 7, steps: 18 }), i % 2 ? pink : pale(pink, 0.14), [0, 0, 0], shiny);
    }
    put(web('octopus', [22, 14], (u, v) => {
      const reach = Math.sin(Math.PI * v ** 0.8) ** 0.62 * (0.78 + v * 0.4);
      return [Math.cos(u * TAU) * reach * 0.088, -0.06 + v * 0.22, Math.max(-0.1, Math.sin(u * TAU)) * reach * 0.05];
    }, { isRound: true }), pink, at(0, 0, 0.018), { ...flat, ...shiny });
    [-1, 1].forEach((side) => {
      put(orb(0.02, 13), '#ffffff', at(side * 0.036, 0.005, 0.062), { size: [1, 1.1, 0.6], ...flat });
      put(orb(0.0115, 11), '#2a1a26', at(side * 0.036, 0.003, 0.073), shiny);
      put(orb(0.004), '#ffffff', at(side * 0.036 + 0.005, 0.009, 0.084));
    });
    [[-0.28, 0.17, 0.014], [-0.25, 0.21, 0.009], [0.27, 0.16, 0.012], [0.3, 0.21, 0.016], [0.24, 0.225, 0.008]].forEach(([x, y, r]) => put(hoop(r, 0.0028, 16), '#d9f3ff', at(x, y, 0.018), flat));
    [[-0.3, -0.2, '#ff8f5a'], [0.31, -0.21, '#ffd15c']].forEach(([x, y, color]) => [0, 1, 2].forEach((i) => put(tubeOf([at(x, y - 0.04, 0.016), at(x + (i - 1) * 0.02, y + 0.02, 0.02), at(x + (i - 1) * 0.036, y + 0.07 - Math.abs(i - 1) * 0.02, 0.018)], 0.008, { sides: 6, steps: 7 }), color)));
  },
  sunset(put, at, flat) {
    PICTURES.ground(put, at, flat, 'dusk', (u, v) => {
      const high = Math.max(0, (v - 0.36) / 0.64);
      return v < 0.34 ? [0.3 + v * 0.7, 0.2 + v * 0.45, 0.46 + v * 0.3] : [1 - high * 0.5, 0.46 - high * 0.22, 0.3 + high * 0.4];
    }, [2, 14]);
    PICTURES.layer(put, at, flat, 'tide', () => 0.2, '#6a5aa8', 0.0128);
    [[0.07, 0.074], [0.055, 0.046], [0.075, 0.018], [0.045, -0.008]].forEach(([wide, down], i) => put(web(`gleam ${i}`, [10, 1], (u, v) => [0.09 + (u - 0.5) * wide * 1.7, -0.17 + down * 0.9 + (v - 0.5) * 0.013 * Math.sin(u * Math.PI), 0]), '#ffd58a', at(0, 0, 0.0136), flat));
    [[-0.2, 0.2, 0.2], [0.24, 0.215, 0.16], [0.02, 0.15, 0.13]].forEach(([x, y, wide], i) => put(web(`cloud ${i}`, [14, 1], (u, v) => [x + (u - 0.5) * wide, y + (v - 0.4) * 0.03 * Math.sin(u * Math.PI) * (1 + 0.4 * Math.sin(u * 14)), 0]), '#ffc2a0', at(0, 0, 0.0132), flat));
    put(drum(0.075, 0.075, 0.008, 34, 0.002), '#ffe07a', at(0.09, -0.03, 0.013), flat);
    put(web('hills', [30, 4], (u, v) => [(u - 0.5) * 0.74, -0.08 - (1 - v) * 0.02 + v * (0.05 + 0.045 * Math.sin(u * 7) + 0.02 * Math.sin(u * 17)) * (u < 0.5 ? 1 : 0.4), 0.004]), '#6a3f8a', at(0, 0, 0.014), flat);
    [[-0.24, -0.02], [-0.16, 0.02], [-0.29, 0.03]].forEach(([x, y], i) => {
      put(drum(0.005, 0.005, 0.09, 6, 0), '#4a2446', at(x, y - 0.05, 0.022), { turn: [lean90, 0, 0] });
      [0, 1, 2].forEach((k) => put(cone(0.042 - k * 0.01, 0.055, 9), pick(['#2f5f5a', '#3f7a64'], i + k), at(x, y - 0.02 + k * 0.032, 0.02), { turn: [lean90, 0, 0], size: [1, 0.3, 1] }));
    });
    [[-0.05, 0.17], [0.02, 0.2], [0.19, 0.17]].forEach(([x, y]) => [-1, 1].forEach((side) => put(tubeOf([at(x, y, 0.016), at(x + side * 0.014, y + 0.01, 0.016), at(x + side * 0.03, y + 0.003, 0.016)], 0.0028, { sides: 4, steps: 5 }), '#4a2446')));
  },
  bouquet(put, at, flat) {
    PICTURES.ground(put, at, flat, 'soft', (u, v) => {
      const glow = Math.exp(-((u - 0.5) ** 2 + (v - 0.55) ** 2) * 5);
      return [0.66 + glow * 0.3, 0.8 + glow * 0.14, 0.76 + glow * 0.12];
    }, [12, 10]);
    PICTURES.layer(put, at, flat, 'cloth', () => 0.13, '#e39a7a', 0.0128);
    for (let i = 0; i < 9; i += 1) put(web(`check ${i}`, [1, 1], (u, v) => [-0.33 + i * 0.082 + (u - 0.5) * 0.03, -0.285 + v * 0.13, 0]), '#f2bfa2', at(0, 0, 0.0132), flat);
    put(web('painted vase', [16, 10], (u, v) => {
      const reach = 0.05 + 0.03 * Math.sin(v * Math.PI) - v * 0.012;
      return [Math.cos(u * TAU) * reach, -0.22 + v * 0.17, Math.max(-0.2, Math.sin(u * TAU)) * reach * 0.35];
    }, { isRound: true, tone: (u, v) => (Math.abs(v - 0.5) < 0.1 ? [1, 0.6, 0.76] : [1, 1, 1]) }), '#7fb8d4', at(0, 0, 0.014), { ...flat, ...shiny });
    [[0, 0.1], [-0.1, 0.06], [0.1, 0.07], [-0.055, 0.16], [0.06, 0.165], [-0.15, 0.13], [0.16, 0.14], [0, 0.21]].forEach(([x, y], i) => {
      put(tubeOf([at(0, -0.05, 0.016), at(x * 0.5, y * 0.4, 0.016), at(x, y, 0.018)], 0.0035, { sides: 4, steps: 6 }), '#4f8a4a');
      flower(put, at(x, y, 0.024), pick(['#ff6fb1', '#ffd15c', '#ffffff', '#d4124a', '#b58af0'], i), 0.05, { petals: 7, lean: [0.72, 0] });
    });
    [[-0.07, 0.0, 2.4], [0.07, 0.01, 0.7], [-0.02, 0.02, 1.9]].forEach(([x, y, turn]) => put(sprig, '#5aa352', at(x, y, 0.018), { turn: [0.72, 0, turn], size: 0.09, grain: 'leaf' }));
  },
  stars(put, at, flat) {
    PICTURES.ground(put, at, flat, 'night', (u, v) => {
      const swirl = 0.5 + 0.5 * Math.sin(Math.hypot((u - 0.4) * 1.3, v - 0.62) * 34 + Math.atan2(v - 0.62, u - 0.4) * 2);
      return [0.07 + swirl * 0.1, 0.13 + swirl * 0.2, 0.4 + swirl * 0.26];
    }, [34, 26]);
    PICTURES.layer(put, at, flat, 'village', (u) => 0.15 + 0.035 * Math.sin(u * 8), '#223a5c', 0.0128);
    put(drum(0.044, 0.044, 0.006, 28, 0.002), '#ffe07a', at(0.23, 0.16, 0.014), flat);
    [0.062, 0.078].forEach((r) => put(hoop(r, 0.004, 28), '#ffc84f', at(0.23, 0.16, 0.013), flat));
    [[-0.27, 0.17], [-0.12, 0.2], [0.05, 0.11], [-0.2, 0.05], [0.1, 0.215], [-0.03, 0.02]].forEach(([x, y], i) => {
      put(orb(0.0105, 9), '#fff6c8', at(x, y, 0.016), flat);
      round(8, (angle) => put(orb(0.0042), '#ffd86a', at(x + Math.cos(angle) * 0.023, y + Math.sin(angle) * 0.023, 0.014)), i);
    });
    [[-0.12, 0.05], [-0.03, 0.07], [0.07, 0.045], [0.16, 0.06]].forEach(([x, tall], i) => {
      put(box(0.066, tall, 0.012, 0.003, 0.002), pick(['#8a5a7c', '#5a6aa0', '#a86a6a'], i), at(x, -0.18 + tall / 2, 0.016), flat);
      put(cone(0.045, 0.045, 4), '#3a2446', at(x, -0.16 + tall, 0.016), { turn: [lean90, 0, 0], size: [1, 0.3, 1] });
      put(box(0.013, 0.015, 0.006, 0.002, 0.001), '#ffd86a', at(x, -0.18 + tall / 2, 0.024), flat);
    });
    put(web('cypress', [10, 10], (u, v) => {
      const reach = 0.034 * Math.sin(Math.PI * v ** 0.6) * (1 + 0.16 * Math.sin(v * 26));
      return [Math.cos(u * TAU) * reach + 0.006 * Math.sin(v * 9), -0.26 + v * 0.36, Math.max(-0.2, Math.sin(u * TAU)) * reach * 0.4];
    }, { isRound: true }), '#1f4a3c', at(-0.27, 0, 0.014), { ...flat, grain: 'leaf' });
  },
};
const lean90 = 0.72 - HALF;
export { basket, stud, tuft };
