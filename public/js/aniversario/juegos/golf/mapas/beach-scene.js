import {
  box, chaos, drum, HALF, hoop, orb, tubeOf, web,
} from '../../base/model-parts.js';
import { pick, round, shiny, stone, wood } from '../../base/model-trinkets.js';
import { TAU } from '../../base/table-set.js';
import { edgeOf, isInside } from '../golf-ground.js';
import { LAWN } from '../golf-grass.js';
import { boundsOf, prism } from '../golf-props.js';
import { surfOf } from '../golf-waters.js';
import { rock, tuft } from '../adornos/garden.js';
import { shuttled } from '../adornos/bits.js';
import {
  beachBall, bucket, castle, palm, parasol, shell, starfish, towel,
} from '../adornos/beach.js';

const LEAN = 0.17;
const SAND = ['#e6c98d', '#eed6a0', '#dfc083'];
const crumb = { grain: 'crumb' };
const TOWELS = [['#2f9fa5', '#fffaf2'], ['#f5b942', '#fffaf2'], ['#3f6fc4', '#fbe7b2'], ['#ef7350', '#fff3df']];

function tower(put, [x, y], r, tall, seed) {
  put(drum(r, r * 0.9, tall, 26, 0.01), SAND[seed % 3], [x, y, tall / 2], crumb);
  put(drum(r * 1.06, r * 1.06, 0.03, 26, 0.008), SAND[1], [x, y, tall], crumb);
  round(7, (angle) => put(box(0.034, 0.03, 0.036, 0.004, 0.005), SAND[1], [x + Math.cos(angle) * r * 0.9, y + Math.sin(angle) * r * 0.9, tall + 0.03], { turn: [0, 0, angle], ...crumb }), seed);
  round(4, (angle) => put(box(0.012, 0.022, 0.05, 0.004, 0.003), '#8a6a3c', [x + Math.cos(angle) * r * 0.93, y + Math.sin(angle) * r * 0.93, tall * 0.62], { turn: [0, 0, angle] }), seed + 0.4);
}
function crab(ctx, mover) {
  const [dx, dy] = mover.way;
  const lean = Math.atan2(dy, dx);
  const legs = [];
  shuttled(ctx, mover, (kit, body) => {
    body.rotation.z = lean;
    kit.part(body, (put) => {
      put(web('golf crab shell', [34, 12], (u, v) => {
        const [a, b] = [u * TAU, v * Math.PI];
        const notch = 1 + 0.05 * Math.cos(a * 2) + 0.02 * Math.cos(a * 9);
        return [Math.cos(a) * Math.sin(b) * 0.158 * notch, Math.sin(a) * Math.sin(b) * 0.112 * notch, -Math.cos(b) * (b > HALF ? 0.062 : 0.034)];
      }, { isRound: true, tone: (u, v) => (v < 0.48 ? [1, 0.86, 0.66] : [1, 1, 1]) }), '#f08b2c', [0, 0.01, 0.1], shiny);
      [[-0.06, 0.04], [0.06, 0.04], [0, 0.066], [-0.1, 0], [0.1, 0]].forEach(([x, y]) => put(orb(0.014, 8), '#ffd08a', [x, y, 0.148], { size: [1, 1, 0.5] }));
      [-1, 1].forEach((side) => {
        put(tubeOf([[side * 0.035, -0.07, 0.13], [side * 0.04, -0.085, 0.17], [side * 0.045, -0.088, 0.2]], 0.01, { sides: 7, steps: 5 }), '#e07a20', [0, 0, 0], shiny);
        put(orb(0.026, 14), '#ffffff', [side * 0.046, -0.09, 0.212], shiny);
        put(orb(0.014, 10), '#2a2230', [side * 0.05, -0.11, 0.216], shiny);
        put(tubeOf([[side * 0.12, -0.05, 0.1], [side * 0.19, -0.07, 0.115], [side * 0.185, -0.1, 0.13]], 0.019, { sides: 9, steps: 8 }), '#e07a20', [0, 0, 0], shiny);
        put(orb(0.046, 14), '#f4983c', [side * 0.172, -0.112, 0.138], { size: [1, 0.78, 0.8], ...shiny });
        [-1, 1].forEach((jaw) => put(tubeOf([[side * 0.17 + jaw * 0.022, -0.12, 0.14], [side * 0.17 + jaw * 0.034, -0.142, 0.142], [side * 0.17 + jaw * 0.008, -0.156, 0.144]], (part) => 0.017 * (1.1 - part * 0.8), { sides: 7, steps: 7 }), '#fff0d8', [0, 0, 0], shiny));
      });
      put(tubeOf([[-0.03, -0.103, 0.1], [0, -0.108, 0.092], [0.03, -0.103, 0.1]], 0.005, { sides: 5, steps: 6 }), '#8a3c12', [0, 0, 0]);
    });
    [0, 1].forEach((half) => {
      const pair = kit.group(body);
      legs.push(pair);
      kit.part(pair, (put) => [-1, 1].forEach((side) => [0, 1, 2].forEach((k) => {
        if ((k + (side > 0 ? 1 : 0)) % 2 !== half) return;
        const y = 0.07 - k * 0.055;
        put(tubeOf([[side * 0.12, y, 0.09], [side * 0.2, y + 0.022, 0.125], [side * 0.236, y + 0.03, 0.006]], (part) => 0.014 * (1.15 - part * 0.75), { sides: 7, steps: 9 }), '#e07a20', [0, 0, 0], shiny);
      })));
    });
  }, ({ body, time, place }) => {
    const step = Math.min(1, Math.abs(place.pace) * 2);
    body.position.z = Math.abs(Math.sin(time * 15)) * 0.012 * step;
    body.rotation.x = Math.sin(time * 15) * 0.05 * step;
    legs.forEach((pair, i) => { pair.position.x = Math.sin(time * 15 + i * Math.PI) * 0.018 * step; });
  });
}
function surfboard(put, [x, y], lean, color, other) {
  const at = (z, out) => [x + Math.cos(lean) * out, y + Math.sin(lean) * out, z];
  put(web('golf surfboard', [26, 14], (u, v) => {
    const wide = 0.13 * Math.sin(Math.PI * Math.min(0.985, 0.06 + v * 0.93)) ** 0.62;
    return [Math.cos(u * TAU) * wide, Math.sin(u * TAU) * 0.018 * (0.3 + wide * 6), v * 1.02];
  }, { isRound: true, tone: (u, v) => (v > 0.4 && v < 0.5 ? [0.3, 0.3, 0.34] : [1, 1, 1]) }), color, at(-0.1, 0), { turn: [0.12, 0, lean + HALF], ...shiny });
  put(orb(0.13, 14), SAND[1], [x, y, -0.03], { size: [1, 0.8, 0.5], ...crumb });
  put(box(0.02, 0.004, 0.7, 0.002, 0.002), other, at(0.42, 0.024), { turn: [0.12, 0, lean + HALF] });
}
function guard(put, [x, y], lean) {
  const at = (dx, dy, z) => [x + dx * Math.cos(lean) - dy * Math.sin(lean), y + dx * Math.sin(lean) + dy * Math.cos(lean), z];
  const turn = [0, 0, lean];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => put(tubeOf([at(a * 0.26, b * 0.24, -0.02), at(a * 0.17, b * 0.16, 0.72)], 0.02, { sides: 8, steps: 3 }), '#fff6e6', [0, 0, 0], wood));
  [0.16, 0.32, 0.48].forEach((z, i) => put(box(0.42 - i * 0.05, 0.03, 0.03, 0.006, 0.006), '#fff6e6', at(0, -0.22 + i * 0.022, z), { turn, ...wood }));
  put(box(0.42, 0.4, 0.035, 0.02, 0.01), '#d9473f', at(0, 0, 0.73), { turn, ...wood });
  put(box(0.38, 0.04, 0.3, 0.02, 0.01), '#d9473f', at(0, 0.18, 0.9), { turn, ...wood });
  [-1, 1].forEach((side) => put(box(0.035, 0.34, 0.035, 0.01, 0.008), '#fff6e6', at(side * 0.2, 0, 0.88), { turn, ...wood }));
  put(hoop(0.1, 0.032, 24), '#fffaf2', at(0.0, 0.215, 0.92), { turn: [HALF, 0, lean, 'ZYX'], ...shiny });
  [0.4, 1.97, 3.54, 5.11].forEach((angle) => put(hoop(0.033, 0.012, 12), '#ef7350', at(Math.cos(angle) * 0.1, 0.215, 0.92 + Math.sin(angle) * 0.1), { turn: [HALF, angle, lean, 'ZXY'], ...shiny }));
}
function boat(put) {
  put(web('golf boat', [30, 9], (u, v) => {
    const angle = u * TAU;
    const nose = Math.cos(angle) > 0 ? 1.34 : 0.9;
    const [reach, z] = [[0, -0.06], [0.5, -0.06], [0.78, -0.02], [0.94, 0.06], [1, 0.14], [0.94, 0.15], [0.88, 0.1], [0.7, 0.03], [0.4, 0.02], [0, 0.02]][Math.round(v * 9)];
    return [Math.cos(angle) * reach * 0.34 * nose, Math.sin(angle) * reach * 0.17 * (1 - 0.3 * Math.max(0, Math.cos(angle)) ** 3), z];
  }, { isRound: true, tone: (u, v) => (v > 0.3 && v < 0.5 ? [1, 1, 1] : [0.36, 0.66, 0.78]) }), '#ffffff', [0, 0, 0], shiny);
  [-0.1, 0.1].forEach((x) => put(box(0.07, 0.27, 0.02, 0.006, 0.005), '#b98150', [x, 0, 0.11], wood));
  put(drum(0.011, 0.009, 0.78, 9, 0.002), '#a87142', [0.03, 0, 0.44], wood);
  put(web('golf sail', [9, 10], (u, v) => [0.045 + u * 0.33 * (1 - v), 0.06 * Math.sin(u * Math.PI) * (1 - v), 0.19 + v * 0.6], { tone: (u, v) => (Math.floor(v * 5) % 2 ? [1, 1, 1] : [0.95, 0.5, 0.33]) }), '#ffffff', [0, 0, 0], { grain: 'linen' });
  put(web('golf jib', [6, 8], (u, v) => [0.015 - u * 0.24 * (1 - v), 0.04 * Math.sin(u * Math.PI) * (1 - v), 0.2 + v * 0.5]), '#fff6e2', [0, 0, 0], { grain: 'linen' });
}

export default {
  soil: 'sand',
  turf: '#36a394',
  water: 'sea',
  light: { sky: [0.47, 0.47, 0.47], sun: [0.64, 0.61, 0.54] },
  sign: { line: '#2b938f', par: '#1f7f86', knob: '#f5b942', post: '#a98757', back: '#bd9a68' },
  rim: { colors: ['#cbb48c', '#dcc8a0', '#bda57c'], mortar: '#8a7450' },
  planks: ['#c9a877', '#d8b988', '#bb9866', '#d2b07e'],
  arrow: '#a9e6d6',
  room: 0.66,
  tall: 1.25,
  many: { litter: 0.62 },
  isShut: (u, v, room, { isUpright, shore }) => v - u * Math.tan(isUpright ? 0 : LEAN) > shore + 0.34 - room,
  near(put, { find, some, index, turn }) {
    find(0.42, (x, y) => castle(put, [x, y]), { from: -2.3, to: 2.3, close: 0.9 });
    find(0.3, (x, y) => bucket(put, [x, y], some(0, 3)), { close: 0.7 });
    find(0.16, (x, y) => beachBall(put, [x, y], 0.11), { close: 0.8 });
    find(0.5, (x, y) => { towel(put, [x, y, LAWN], turn + some(-0.5, 0.5), TOWELS[index % 4]); }, { from: -3, to: 3, close: 1.2 });
    for (let i = 0; i < 3; i += 1) find(0.11, (x, y) => starfish(put, [x, y], some(0.06, 0.09), some(0, 2), pick(['#ff8a5b', '#f5b942', '#e7624b'], i + index)), { close: 0.8 });
  },
  afar(put, { find, turn, index }) {
    if (index % 2) find(0.42, (x, y) => guard(put, [x, y], turn), { from: -6.4, to: -4.2, low: -1.4, high: 2, tall: 1.1, isSeen: true });
    else find(0.34, (x, y) => [[-0.17, '#f5b942', '#ef7350'], [0.17, '#4fc0b8', '#fffaf2']].forEach(([dx, color, other]) => surfboard(put, [x + dx * Math.cos(turn), y + dx * Math.sin(turn)], turn, color, other)), { from: 4.2, to: 6.4, low: -1.4, high: 2, tall: 1, isSeen: true });
  },
  big(put, [x, y], size, seed, { turn, some }) {
    if (seed % 3 === 1) {
      parasol(put, [x, y], turn + some(-0.6, 0.6));
      towel(put, [x + Math.cos(turn) * 0.08, y + Math.sin(turn) * 0.08 - 0.06, LAWN], turn + some(-0.3, 0.3), TOWELS[seed % 4]);
      return;
    }
    palm(put, [x, y, size, some(0, TAU)]);
    round(5, (angle, i) => tuft(put, [x + Math.cos(angle) * 0.13, y + Math.sin(angle) * 0.13, LAWN], i + seed, 0.13, 6));
  },
  bush(put, [x, y], size, seed) {
    if (seed % 3 === 0) {
      rock(put, [x, y, LAWN], size * 0.8, seed, '#b7a78f');
      rock(put, [x + size * 0.6, y - size * 0.4, LAWN], size * 0.4, seed + 2, '#a5967f');
      return;
    }
    const some = chaos(seed + 5);
    for (let i = 0; i < 6; i += 1) tuft(put, [x + some(-size, size) * 0.5, y + some(-size, size) * 0.5, LAWN], seed + i, some(0.16, 0.26), 8);
  },
  litter(put, [x, y, z], kind, i, { some }) {
    if (kind < 0.34) tuft(put, [x, y, z], i, some(0.07, 0.13), 6);
    else if (kind < 0.66) shell(put, [x, y], some(0.03, 0.05), some(0, TAU), pick(['#fbe2cd', '#fff1de', '#ffd9a8', '#f3c6a5'], i));
    else if (kind < 0.72) starfish(put, [x, y], some(0.045, 0.06), some(0, 2), pick(['#ff8a5b', '#f5b942'], i));
    else if (kind < 0.9) put(orb(0.03, 9), pick(['#d8cbb6', '#c3b49c', '#ece0cb', '#b8a78c'], i), [x, y, z], { size: [some(0.7, 1.5), some(0.7, 1.2), 0.7], turn: [0, 0, i], ...stone });
    else {
      const lean = some(0, TAU);
      put(tubeOf([[x - Math.cos(lean) * 0.13, y - Math.sin(lean) * 0.13, 0.006], [x, y, 0.016], [x + Math.cos(lean) * 0.13, y + Math.sin(lean) * 0.1, 0.01]], (part) => 0.02 - part * 0.009, { sides: 7, steps: 7 }), '#b79c77', [0, 0, 0], { grain: 'bark' });
    }
  },
  edge(put, [x, y, z], i, { some }) {
    if (i % 5 || some() < 0.5) return;
    tuft(put, [x, y, z], i, some(0.06, 0.11), 4);
  },
  blocks: {
    castle(put, block, { seed }) {
      const { left, right, low, high } = boundsOf(block.spots);
      put(prism(block.spots, 0.2, 0.014, -0.014), '#e6c98d', [0, 0, 0.085], crumb);
      put(prism(block.spots, 0.05, 0.016, 0), '#d9ba7c', [0, 0, 0.018], crumb);
      const many = [Math.round((right - left) / 0.1), Math.round((high - low) / 0.1)];
      for (let i = 1; i < many[0]; i += 1) [low + 0.045, high - 0.045].forEach((y) => put(box(0.052, 0.04, 0.045, 0.005, 0.006), SAND[1], [left + (i / many[0]) * (right - left), y, 0.205], crumb));
      for (let i = 1; i < many[1]; i += 1) [left + 0.045, right - 0.045].forEach((x) => put(box(0.04, 0.052, 0.045, 0.005, 0.006), SAND[1], [x, low + (i / many[1]) * (high - low), 0.205], crumb));
      [[left, low], [right, low], [right, high], [left, high]].forEach(([x, y], i) => tower(put, [x + (x === left ? 0.105 : -0.105), y + (y === low ? 0.105 : -0.105)], 0.1, 0.27 + (i % 2) * 0.04, i + seed));
      const [x, y] = [(left + right) / 2, (low + high) / 2];
      tower(put, [x, y], 0.15, 0.42, seed);
      put(drum(0.006, 0.006, 0.2, 7, 0.001), '#9a6239', [x, y, 0.54]);
      put(web('golf castle pennant', [3, 5], (u, v) => [v * 0.13, 0.012 * Math.sin(v * 5), (u - 0.5) * 0.085 * (1 - v)]), pick(['#ef7350', '#2f9fa5'], seed), [x, y, 0.595]);
      put(box(0.13, 0.02, 0.13, 0.05, 0.006), '#8a6a3c', [x, low + 0.004, 0.064]);
      const some = chaos(seed * 7);
      for (let i = 0; i < 5; i += 1) shell(put, [some(left + 0.24, right - 0.24), some(low + 0.06, high - 0.06)], 0.001, 0, '#ffffff');
      [[0.2, 0.05], [-0.2, 0.05]].forEach(([dx], i) => put(orb(0.026, 9), i ? '#fff1de' : '#ffd9a8', [x + dx, low + 0.002, 0.1], { size: [1, 0.4, 1], ...shiny }));
    },
    reef(put, block, { seed }) {
      const { left, right, low, high } = boundsOf(block.spots);
      const some = chaos(seed * 31);
      put(prism(block.spots, 0.1, 0.03, -0.01), '#8f8371', [0, 0, 0.04], stone);
      let placed = 0;
      for (let i = 0; i < 200 && placed < 12; i += 1) {
        const [x, y, size] = [some(left, right), some(low, high), some(0.09, 0.17)];
        if (!isInside(block.spots, x, y) || edgeOf(block.spots, x, y) < size * 0.8) continue;
        placed += 1;
        rock(put, [x, y, 0.04], size, i, pick(['#a39682', '#b7aa94', '#8f8371'], i));
      }
      [[0.24, 0.36], [0.7, 0.62]].forEach(([u, v], i) => {
        const [x, y] = [left + (right - left) * u, low + (high - low) * v];
        if (isInside(block.spots, x, y)) for (let k = 0; k < 5; k += 1) put(tubeOf([[x + k * 0.016, y, 0.1], [x + k * 0.02 + 0.02, y + 0.02, 0.2], [x + k * 0.03 - 0.02, y + 0.01, 0.27 + k * 0.01]], (part) => 0.013 * (1.1 - part), { sides: 5, steps: 8 }), pick(['#3f9a62', '#5db46c', '#e7873f'], k + i), [0, 0, 0]);
      });
    },
  },
  rounds: {
    bollard(put, { at: [x, y], r }) {
      put(drum(r, r * 0.92, 0.4, 22, 0.02), '#a67c50', [x, y, 0.1], { grain: 'bark' });
      [0.15, 0.185, 0.22].forEach((z, i) => put(hoop(r * 0.99, 0.018, 24), i % 2 ? '#e9d6ae' : '#f6e8c8', [x, y, z], { grain: 'knit' }));
      put(drum(r * 0.9, r * 0.8, 0.02, 22, 0.008), '#fff6e6', [x, y, 0.305]);
    },
  },
  bumpers: {
    star(put, { r }) {
      put(drum(r * 0.98, r * 0.98, 0.034, 40, 0.008), '#fff6e6', [0, 0, 0.014], shiny);
      put(drum(r * 0.84, r * 0.84, 0.12, 40, 0.01), '#155e63', [0, 0, 0.06]);
      put(hoop(r * 0.87, r * 0.13, 40), '#2f9fa5', [0, 0, 0.085], shiny);
      put(drum(r * 0.84, r * 0.8, 0.03, 40, 0.01), '#fff6e6', [0, 0, 0.118], shiny);
      starfish((geometry, color, [x, y, z], options) => put(geometry, color, [x, y, z + 0.13], options), [0, 0], r * 0.84, HALF, '#f5a53a');
    },
  },
  rides: { crab },
  more({
    stage, kit, root, tide, calm, turn, middle, shore, ground, isUpright,
  }) {
    const sea = kit.group(root, { at: [...middle, LAWN + 0.004], turn: [0, 0, turn + (isUpright ? 0 : LEAN)] });
    const { geometry, material } = surfOf(stage, tide, isUpright ? 11 : 15, 6.4);
    const surf = stage.add(geometry, material, { parent: sea, at: [0, (shore + 0.68) * (isUpright ? 1 : Math.cos(LEAN)), 0], casts: false });
    surf.renderOrder = 1;
    const ship = kit.group(sea, { at: [2.6, shore + 1.7, 0.02] });
    kit.part(ship, boat);
    calm.push((_, time) => {
      const way = time * 0.07 + ground.cup[0];
      ship.position.set(Math.sin(way) * (isUpright ? 1.2 : 3), shore + 1.7 + Math.cos(way * 1.7) * 0.16, 0.03 + Math.sin(time * 1.6) * 0.014);
      ship.rotation.set(Math.sin(time * 1.3) * 0.07, Math.sin(time * 1.1) * 0.04, Math.cos(way) > 0 ? 0.1 : Math.PI - 0.1);
    });
  },
};
