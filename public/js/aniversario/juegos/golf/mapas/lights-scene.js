import {
  box, chaos, drum, HALF, hoop, orb, tubeOf, web,
} from '../../base/model-parts.js';
import {
  BRASS, brass, inTurn, pick, round, shiny, wood,
} from '../../base/model-trinkets.js';
import { TAU } from '../../base/table-set.js';
import { CURB, LAWN } from '../golf-grass.js';
import { boundsOf } from '../golf-props.js';
import {
  bulb, flakes, shuttled, striped,
} from '../adornos/bits.js';
import { fir, gift, starOf } from '../adornos/fir.js';
import { lamp } from '../adornos/garden.js';

const BULBS = ['#ff5a48', '#ffc83d', '#4fd48a', '#4fb4ff', '#ff9a3c', '#b58cff'];
const WARM = '#ffd98a';
const GIFTS = [['#2f7fc9', '#fff1c9'], ['#2e9a66', '#ffd76a'], ['#d1453b', '#fff6e6'], ['#e2a52e', '#c2343a']];
const SUGAR = ['#e0453a', '#fffaf2'];

function cane(put, [x, y], tall, radius, lean) {
  const at = (out, z) => [x + Math.cos(lean) * out, y + Math.sin(lean) * out, z];
  const hook = tall * 0.17;
  striped(put, [at(0, -0.03), at(0, tall * 0.3), at(0, tall * 0.62), at(0, tall - hook), at(hook * 0.32, tall - hook * 0.28), at(hook, tall), at(hook * 1.7, tall - hook * 0.3), at(hook * 1.98, tall - hook)], radius, SUGAR, 15, shiny);
  put(orb(radius * 2.6, 12), '#f4f8ff', [x, y, -0.01], { size: [1, 1, 0.5] });
}
export function snowman(put, [x, y], r, turn) {
  const face = (side, out, z) => [x + Math.cos(turn) * side + Math.sin(turn) * out, y + Math.sin(turn) * side - Math.cos(turn) * out, z];
  const white = '#f3f8ff';
  put(orb(1, 30), white, [x, y, r * 0.72], { size: [r, r, r * 0.86] });
  put(orb(1, 26), white, [x, y, r * 1.78], { size: r * 0.7 });
  put(orb(1, 24), white, [x, y, r * 2.66], { size: r * 0.5 });
  [[-0.17, 0.43], [0.17, 0.43]].forEach(([side, out]) => put(orb(r * 0.062, 9), '#2a2c3a', face(side * r, out * r, r * 2.78), shiny));
  put(tubeOf([face(0, r * 0.44, r * 2.64), face(0, r * 0.72, r * 2.62), face(0, r * 0.96, r * 2.57)], (part) => r * 0.085 * (1.08 - part), { sides: 9, steps: 5 }), '#ff9436', [0, 0, 0]);
  [-0.2, -0.1, 0, 0.1, 0.2].forEach((side, i) => put(orb(r * 0.032, 7), '#2a2c3a', face(side * r, 0.46 * r, r * (2.44 + Math.abs(i - 2) * 0.045))));
  [1.95, 1.66, 1.38].forEach((z, i) => put(orb(r * 0.06, 9), '#2a2c3a', face(0, r * [0.67, 0.7, 0.62][i], r * z), shiny));
  put(hoop(r * 0.44, r * 0.1, 30), '#2f9fa5', [x, y, r * 2.26], { grain: 'knit' });
  put(tubeOf([face(r * 0.24, r * 0.42, r * 2.24), face(r * 0.3, r * 0.66, r * 1.98), face(r * 0.28, r * 0.74, r * 1.64)], r * 0.1, { sides: 8, steps: 7, flat: 0.5 }), '#2f9fa5', [0, 0, 0], { grain: 'knit' });
  put(drum(r * 0.52, r * 0.52, r * 0.07, 30, 0.006), '#2b3044', [x, y, r * 3.02], { grain: 'felt' });
  put(drum(r * 0.33, r * 0.36, r * 0.5, 30, 0.012), '#2b3044', [x, y, r * 3.28], { grain: 'felt' });
  put(hoop(r * 0.345, r * 0.045, 28), '#e0453a', [x, y, r * 3.12]);
  [-1, 1].forEach((side) => {
    const line = (list) => put(tubeOf(list.map(([a, b, z]) => face(side * a * r, b * r, z * r)), r * 0.042, { sides: 6, steps: 5 }), '#6e4c33', [0, 0, 0], { grain: 'bark' });
    line([[0.6, 0.1, 1.86], [0.95, 0.2, 2.1], [1.2, 0.24, 2.36]]);
    line([[1.02, 0.21, 2.18], [1.2, 0.3, 2.16]]);
  });
}
const mound = web('golf snow mound', [26, 7], (u, v) => {
  const angle = u * TAU;
  const reach = v * (1 + 0.08 * Math.sin(angle * 2 + 1) + 0.05 * Math.sin(angle * 3));
  return [Math.cos(angle) * reach, Math.sin(angle) * reach, (1 - v * v) ** 2 - 0.006];
}, { isRound: true });
function drift(put, [x, y], wide, tall, lean) {
  put(mound, '#e3ebfb', [x, y, LAWN], { size: [wide, wide * 0.74, tall], turn: [0, 0, lean] });
}
function deer(put, glow, [x, y], lean, size = 1) {
  const at = (dx, dy, z) => inTurn([x, y, 0], lean, [dx * size, dy * size, z * size]);
  const gold = '#ffbe52';
  const line = (list, radius = 0.011) => put(tubeOf(list.map((spot) => at(...spot)), radius * size, { sides: 5, steps: list.length * 4 }), gold, [0, 0, 0], { bin: 'glow' });
  line([[-0.26, 0.07, 0.5], [0, 0.085, 0.47], [0.2, 0.07, 0.53], [0.3, 0.03, 0.72], [0.32, 0, 0.84]]);
  line([[-0.26, -0.07, 0.5], [0, -0.085, 0.47], [0.2, -0.07, 0.53], [0.3, -0.03, 0.72], [0.32, 0, 0.84]]);
  line([[-0.26, 0, 0.53], [-0.27, 0, 0.36], [0, 0, 0.32], [0.2, 0, 0.36], [0.28, 0, 0.52], [0.36, 0, 0.72]]);
  line([[0.32, 0, 0.84], [0.44, 0, 0.8], [0.47, 0, 0.75], [0.36, 0, 0.72]]);
  line([[-0.27, 0, 0.53], [-0.33, 0, 0.5], [-0.34, 0, 0.44]]);
  [[-0.24, 0.07], [-0.22, -0.07], [0.19, 0.07], [0.22, -0.07]].forEach(([dx, dy], i) => line([[dx, dy, 0.42], [dx + (i % 2 ? 0.03 : -0.03), dy, 0.22], [dx, dy, -0.01]]));
  [-1, 1].forEach((side) => {
    line([[0.31, side * 0.02, 0.86], [0.27, side * 0.09, 0.97], [0.3, side * 0.15, 1.1]], 0.008);
    line([[0.28, side * 0.07, 0.94], [0.36, side * 0.1, 1.02]], 0.008);
    line([[0.275, side * 0.11, 1], [0.2, side * 0.16, 1.07]], 0.008);
  });
  put(orb(0.026 * size, 10), '#ff6a52', at(0.475, 0, 0.765), { bin: 'glow' });
  glow(...at(0, 0, 0.3), 0.6 * size, '#ff9f3a', 0.16);
  glow(...at(0.3, 0, 0.86), 0.3 * size, '#ff9f3a', 0.14);
}
function cottage(put, glow, [x, y], lean) {
  const at = (dx, dy, z) => inTurn([x, y, 0], lean, [dx, dy, z]);
  const turn = [0, 0, lean];
  for (let i = 0; i < 6; i += 1) put(box(1 - 0.01 * (i % 2), 0.8 - 0.01 * (i % 2), 0.1, 0.03, 0.02), pick(['#8d5c3b', '#9b6844'], i), at(0, 0, 0.05 + i * 0.1), { turn, ...wood });
  [-1, 1].forEach((side) => {
    put(box(1.16, 0.62, 0.05, 0.02, 0.014), '#6a4530', at(0, side * 0.23, 0.78), { turn: [-side * 0.72, 0, lean, 'ZYX'], ...wood });
    put(box(1.2, 0.6, 0.07, 0.05, 0.03), '#f2f7ff', at(0, side * 0.215, 0.83), { turn: [-side * 0.72, 0, lean, 'ZYX'] });
  });
  [-0.24, 0.24].forEach((dx) => {
    put(box(0.2, 0.03, 0.2, 0.01, 0.006), '#ffcf70', at(dx, -0.4, 0.36), { turn, bin: 'glow' });
    [[0.01, 0.2], [0.2, 0.01]].forEach(([w, h]) => put(box(w === 0.01 ? 0.014 : 0.2, 0.04, h === 0.01 ? 0.014 : 0.2, 0.002, 0.002), '#5a3b28', at(dx, -0.402, 0.36), { turn }));
    glow(...at(dx, -0.52, 0.1), 0.4, '#ffb34d', 0.5);
  });
  put(box(0.18, 0.18, 0.34, 0.014, 0.01), '#a85a42', at(0.3, 0.16, 1.02), { turn, grain: 'brick' });
  put(box(0.2, 0.2, 0.06, 0.03, 0.02), '#f2f7ff', at(0.3, 0.16, 1.2), { turn });
  for (let i = 0; i < 12; i += 1) bulb(put, glow, at(-0.55 + i * 0.1, -0.47, 0.585 - (i % 2) * 0.02), pick(BULBS, i), { size: 0.018, halo: 0.1, force: 0.4 });
}

export default {
  soil: 'snow',
  turf: '#4cc092',
  light: { sky: [0.22, 0.26, 0.46], sun: [0.34, 0.38, 0.54] },
  gleam: 0.6,
  signGlow: 0.3,
  sign: { boards: ['#f4f8ff', '#e9f1fc', '#f1f6ff', '#e6eefb'], seam: '110, 140, 190', line: '#2e9a66', ink: '#22385e', par: '#2b7f5a', knob: '#ffcf5a', post: '#8d5c3b', back: '#a56f48' },
  arrow: '#bff0d8',
  room: 0.46,
  tall: 1.5,
  many: { big: 1.2, litter: 0.3 },
  near(put, { find, index, turn, glow, some }) {
    find(0.3, (x, y) => snowman(put, [x, y], 0.17, turn), { close: 0.9, tall: 0.5 });
    find(0.34, (x, y) => [[0, 0, 0.24], [0.24, 0.05, 0.17], [-0.06, 0.24, 0.19]].forEach(([dx, dy, size], i) => gift(put, [x + dx, y + dy, LAWN], size, i * 0.7 + index, ...pick(GIFTS, i + index))), { close: 1, tall: 0.2 });
    find(0.2, (x, y) => [-1, 1].forEach((side) => cane(put, [x + Math.cos(turn) * side * 0.05, y + Math.sin(turn) * side * 0.05], 0.52, 0.026, turn + (side > 0 ? 0 : Math.PI))), { close: 0.8, tall: 0.5 });
    for (let i = 0; i < 2; i += 1) find(0.42, (x, y) => deer(put, glow, [x, y], turn + (i ? Math.PI + 0.3 : -0.2) + some(-0.3, 0.3), i ? 0.72 : 0.9), { from: -5, to: 5, low: 0.4, high: 3.4, tall: 1, isSeen: true });
  },
  big(put, [x, y], size, seed, { glow, turn, some }) {
    if (seed % 4 === 2) fir(put, [x, y], some(1, 1.3), seed, { turn, glow: undefined });
    else fir(put, [x, y], some(1.2, 1.7) * size, seed, { glow, colors: seed % 3 ? BULBS : [WARM], star: seed % 3 ? '#ffe08a' : undefined, turn, bulbs: 22 });
  },
  bush(put, [x, y], size, seed, { glow }) {
    if (seed % 3 === 1) { fir(put, [x, y], size * 1.9, seed, { glow: seed % 2 ? glow : undefined, colors: BULBS, bulbs: 9 }); return; }
    const some = chaos(seed + 3);
    for (let i = 0; i < 2; i += 1) drift(put, [x + some(-0.3, 0.3) * size, y + some(-0.3, 0.3) * size], size * some(1, 1.5), size * some(0.14, 0.24), seed + i);
  },
  afar(put, { find, turn, glow }) {
    find(0.82, (x, y) => cottage(put, glow, [x, y], turn + 0.16), { from: 4.2, to: 6.6, low: 0.2, high: 2.8, tall: 1, isSeen: true });
    [[-6.6, -4.2], [3.4, 6.6]].forEach(([from, to]) => find(0.16, (x, y) => {
      lamp(put, [x, y], 1);
      put(orb(0.094, 16), '#ffe9b4', [x, y, 1.125], { size: [1.01, 1.01, 1.07], bin: 'glow' });
      glow(x, y, 1.2, 0.55, '#ffcf7a', 0.7);
      glow(x, y, 0.02, 0.9, '#ffb95a', 0.34);
    }, { from, to, low: -1.6, high: 1.4, tall: 1.2, isSeen: true }));
  },
  litter(put, [x, y], kind, i, { some, glow }) {
    if (kind < 0.84) {
      if (i % 2) drift(put, [x, y], some(0.16, 0.36), some(0.012, 0.03), i);
      return;
    }
    put(starOf(0.05, 0.012), '#ffc65a', [x, y, 0.004], { turn: [0, 0, i], bin: 'glow' });
    glow(x, y, 0.014, 0.16, '#ffab3c', 0.24);
  },
  edge(put, [x, y], i, { spot, ground, glow }) {
    if (i % 2) return;
    const [out, z] = [-CURB.wide * 0.5 - 0.025, ground.height(spot.x, spot.y) + CURB.tall + 0.014];
    bulb(put, glow, [x + spot.nx * out, y + spot.ny * out, z], pick(BULBS, i / 2), { size: 0.02, halo: 0.17, force: 0.42 });
  },
  blocks: {
    gift(put, block, { seed }) {
      const { x, y, wide } = boundsOf(block.spots);
      gift(put, [x, y, 0], wide * 0.94, 0, ...pick(GIFTS, block.hue ?? seed));
    },
  },
  rounds: {
    cane: (put, { at, r }, { turn, seed }) => cane(put, at, 0.44, r * 0.5, turn + (seed % 2 ? Math.PI : 0)),
    snowman: (put, { at, r }, { turn }) => snowman(put, at, r, turn),
    pine(put, { at: [x, y], r }, { glow, turn }) {
      put(drum(r, r, 0.06, 48, 0.02), '#eef5ff', [x, y, 0.012]);
      fir(put, [x, y], 1.42, 6, { glow, colors: BULBS, star: '#ffe08a', wide: r * 0.94, bulbs: 54, turn, z: 0.02 });
      round(7, (angle, i) => bulb(put, glow, [x + Math.cos(angle) * r * 0.96, y + Math.sin(angle) * r * 0.96, 0.05], pick(BULBS, i), { size: 0.022 }));
      glow(x, y, 0.07, 1.25, '#ffc36a', 0.3);
    },
  },
  bumpers: {
    drop(put, { r, hue }) {
      put(drum(r * 0.99, r * 0.99, 0.034, 36, 0.008), '#fff6e6', [0, 0, 0.014], shiny);
      put(hoop(r * 0.87, r * 0.14, 36), '#fffaf2', [0, 0, 0.07], shiny);
      const color = ['#e0453a', '#2e9a66', '#f0b02e'][hue];
      put(web(`golf gumdrop ${r}`, [32, 9], (u, v) => {
        const reach = r * 0.82 * Math.min(1, Math.sqrt(1 - (1 - v) ** 2) * 1.02) * (0.82 + 0.18 * v);
        return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 0.05 + r * 1.3 * (1 - v ** 2.4)];
      }, { isRound: true }), color, [0, 0, 0], shiny);
      const some = chaos(hue + 4);
      for (let i = 0; i < 26; i += 1) {
        const [angle, part] = [i * 2.4, some(0.2, 0.9)];
        const reach = r * 0.83 * Math.min(1, Math.sqrt(1 - (1 - part) ** 2)) * (0.82 + 0.18 * part);
        put(box(0.011, 0.011, 0.011, 0.001, 0.002), '#ffffff', [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.053 + r * 1.3 * (1 - part ** 2.4)], { turn: [i, i, i] });
      }
    },
  },
  rides: {
    sleigh: (ctx, mover) => shuttled(ctx, mover, (kit, body) => kit.part(body, (put) => {
      [-1, 1].forEach((side) => {
        put(tubeOf([[-0.34, side * 0.12, 0.03], [-0.1, side * 0.12, 0.018], [0.22, side * 0.12, 0.018], [0.34, side * 0.12, 0.07], [0.33, side * 0.12, 0.16], [0.26, side * 0.12, 0.17]], 0.013, { sides: 7, steps: 22 }), BRASS, [0, 0, 0], brass);
        [-0.2, 0.12].forEach((x) => put(tubeOf([[x, side * 0.12, 0.02], [x, side * 0.11, 0.1]], 0.01, { sides: 6, steps: 2 }), BRASS, [0, 0, 0], brass));
      });
      put(web('golf sleigh', [6, 16], (u, v) => {
        const x = -0.3 + v * 0.56;
        const side = u * 2 - 1;
        const rim = 0.19 + 0.16 * Math.max(0, 0.35 - v) ** 1 * 2 + 0.1 * Math.max(0, v - 0.62) * 2;
        const wall = Math.abs(side) > 0.6 ? 1 : 0;
        return [x, Math.sign(side) * Math.min(1, Math.abs(side) / 0.6) * 0.145, wall ? 0.09 + (rim - 0.09) * ((Math.abs(side) - 0.6) / 0.4) : 0.09];
      }, { map: [1, 2] }), '#c8343b', [0, 0, 0], shiny);
      put(box(0.54, 0.285, 0.04, 0.02, 0.01), '#a3262e', [-0.02, 0, 0.085], shiny);
      [[-0.305, 0.34, 0.25], [0.255, 0.26, 0.17]].forEach(([x, top, tall]) => put(box(0.03, 0.285, tall, 0.012, 0.01), '#c8343b', [x, 0, top - tall / 2], { turn: [0, x < 0 ? -0.12 : 0.16, 0], ...shiny }));
      put(tubeOf([[-0.31, -0.14, 0.35], [-0.316, 0, 0.36], [-0.31, 0.14, 0.35]], 0.014, { sides: 7, steps: 5 }), BRASS, [0, 0, 0], brass);
      put(box(0.14, 0.26, 0.05, 0.02, 0.016), '#f3ead8', [-0.2, 0, 0.16], { grain: 'knit' });
      put(orb(0.11, 20), '#8d5c3b', [0.03, 0, 0.2], { size: [0.95, 1, 1.05], grain: 'cloth' });
      put(hoop(0.05, 0.018, 18), BRASS, [0.03, 0, 0.31], brass);
      gift(put, [0.15, 0.04, 0.11], 0.11, 0.3, '#2f7fc9', '#fff1c9');
      gift(put, [0.16, -0.07, 0.11], 0.085, 0.9, '#2e9a66', '#ffd76a');
      round(4, (angle, i) => put(orb(0.014, 8), pick(BULBS, i), [-0.24 + i * 0.14, -0.15, 0.2], { bin: 'glow' }));
      round(4, (angle, i) => put(orb(0.014, 8), pick(BULBS, i + 2), [-0.24 + i * 0.14, 0.15, 0.2], { bin: 'glow' }));
    }), { turns: true, hop: 0.2, act: ({ body, time }) => { body.position.z = Math.abs(Math.sin(time * 4)) * 0.006; } }),
  },
  more(ctx) {
    const { kit, root, ground, glow } = ctx;
    const arches = ground.hole.arches ?? [];
    if (arches.length) kit.part(root, (put) => arches.forEach(([x, y, half, lean], k) => {
      const at = (part) => {
        const angle = Math.PI * (1 - part);
        return [x + Math.cos(angle) * half * Math.cos(lean), y + Math.cos(angle) * half * Math.sin(lean), 0.02 + Math.sin(angle) * 0.66];
      };
      put(tubeOf(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.024, { sides: 9, steps: 40 }), '#2f7f4f', [0, 0, 0], { grain: 'leaf' });
      for (let i = 0; i < 21; i += 1) bulb(put, glow, at((i + 0.5) / 21).map((value, axis) => value + (axis === 2 ? 0.022 : 0)), pick(BULBS, i + k * 2), { size: 0.026, halo: 0.17, force: 0.42 });
      put(starOf(0.11, 0.03), '#ffe08a', [x, y, 0.78], { turn: [HALF, 0, ctx.turn, 'ZYX'], bin: 'glow' });
      glow(x, y, 0.76, 0.34, '#ffdf9a', 0.26);
      glow(x, y, 0.02, 0.86, '#ffbf66', 0.2);
    }));
    flakes(ctx, { count: 150, size: 0.05, colors: ['#ffffff', '#dfeaff'] });
  },
};
