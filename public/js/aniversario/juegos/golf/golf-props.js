import {
  box, chaos, cone, drum, HALF, hoop, once, orb, pale, spun, tint, tubeOf, web,
} from '../base/model-parts.js';
import {
  BRASS, brass, flower, heartOf, IRON, pick, round, shiny, stone, wood,
} from '../base/model-trinkets.js';
import { outlined } from '../../lobby/lobby-kit.js';
import { slab, TAU, THREE } from '../base/table-set.js';
import {
  daisy, lantern, LEAVES, petalColors, rock, shrub, tuft, tulip,
} from './adornos/garden.js';
import { walkOf } from './golf-grass.js';
import { isInside } from './golf-ground.js';

export const boundsOf = (spots) => {
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  const [left, low, right, high] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return {
    left, low, right, high, x: (left + right) / 2, y: (low + high) / 2, wide: right - left, deep: high - low,
  };
};
export function prism(spots, tall, bevel = 0.014, grow = 0) {
  return slab(outlined(spots.map(({ x, y, nx, ny }) => [x + nx * grow, y + ny * grow])), tall, bevel, { segments: 2, curve: 4 });
}
export const upright = (shape, deep, bevel = 0.012, options = {}) => slab(shape, deep, bevel, { segments: 2, curve: 14, ...options });

export function bricks(put, { x, y, wide, deep }, low, high, colors, { row = 0.075, long = 0.19, seed = 1 } = {}) {
  const some = chaos(seed);
  const rows = Math.max(1, Math.round((high - low) / row));
  const tall = (high - low) / rows;
  const wall = (from, length, act) => {
    for (let k = 0; k < rows; k += 1) {
      const count = Math.max(1, Math.round(length / long));
      const own = length / count;
      const shift = k % 2 ? own / 2 : 0;
      for (let i = 0; i < count + (k % 2 ? 1 : 0); i += 1) {
        const [a, b] = [Math.max(0, i * own - shift), Math.min(length, (i + 1) * own - shift)];
        if (b - a > 0.02) act(from + (a + b) / 2, Number((b - a - 0.012).toFixed(3)), low + (k + 0.5) * tall, Number((tall - 0.011).toFixed(3)));
      }
    }
  };
  const tone = () => pick(colors, Math.floor(some(0, colors.length)));
  [-1, 1].forEach((side) => wall(x - wide / 2, wide, (at, size, z, up) => put(box(size, 0.03, up, 0.004, 0.005), tone(), [at, y + side * (deep / 2 - 0.009), z], { grain: 'brick' })));
  [-1, 1].forEach((side) => wall(y - deep / 2, deep, (at, size, z, up) => put(box(0.03, size, up, 0.004, 0.005), tone(), [x + side * (wide / 2 - 0.009), at, z], { grain: 'brick' })));
}
const REDS = ['#b5533a', '#c4654a', '#a34630', '#bd5c41', '#cb7355'];
const GREYS = ['#c3bbae', '#b3aba0', '#cfc7b8', '#a59d94', '#bcb4a6'];

const petals = (seed) => (i) => pick(petalColors, i * 3 + seed);
function soil(put, spots, z, grow = -0.05) {
  put(prism(spots, 0.03, 0.008, grow), '#5c3d2a', [0, 0, z], { grain: 'crumb' });
}

export const BLOCKS = {
  planter(put, block) {
    const area = boundsOf(block.spots);
    put(prism(block.spots, 0.2, 0.01, -0.016), '#d6c7b2', [0, 0, 0.09], stone);
    bricks(put, area, 0, 0.19, REDS, { row: 0.062, long: 0.13, seed: 5 });
    [[0, -1, area.wide + 0.02, 0.06], [0, 1, area.wide + 0.02, 0.06], [-1, 0, 0.06, area.deep + 0.02], [1, 0, 0.06, area.deep + 0.02]].forEach(([dx, dy, w, d]) => put(box(w, d, 0.034, 0.012, 0.008), '#e2d9c8', [area.x + dx * (area.wide / 2 - 0.02), area.y + dy * (area.deep / 2 - 0.02), 0.205], stone));
    soil(put, block.spots, 0.186);
    shrub(put, [area.x, area.y + 0.02, 0.17], 0.12, 3, LEAVES.lime, { count: 40, size: 0.075 });
    [[-0.09, -0.12], [0.09, -0.11], [0.1, 0.12], [-0.1, 0.11], [0, -0.13]].forEach(([dx, dy], i) => tulip(put, [area.x + dx, area.y + dy, 0.19], i + 3, pick(['#f47f6a', '#ffd23f', '#f6bf8f'], i), 0.1));
  },
  hedge(put, block, { seed = 1 } = {}) {
    const area = boundsOf(block.spots);
    const some = chaos(seed * 11 + 7);
    const tall = 0.27;
    put(prism(block.spots, 0.05, 0.012), '#cdc4b4', [0, 0, 0.022], stone);
    put(prism(block.spots, tall, 0.05, -0.034), '#255f2c', [0, 0, tall / 2 + 0.02], { grain: 'crumb' });
    const twig = web('golf twig', [2, 3], (u, v) => [v, (u * 2 - 1) * 0.42 * Math.sin(Math.PI * (0.12 + v * 0.84)) ** 0.8, 0.16 * Math.abs(u * 2 - 1) - 0.24 * v * v], { map: [0.5, 1] });
    const lines = block.spots;
    lines.forEach((spot, i) => {
      const next = lines[(i + 1) % lines.length];
      const long = Math.hypot(next.x - spot.x, next.y - spot.y);
      const many = Math.max(1, Math.round(long / 0.045));
      const out = Math.atan2(spot.ny + next.ny, spot.nx + next.nx);
      for (let k = 0; k < many; k += 1) {
        for (let row = 0; row < 5; row += 1) {
          const part = (k + some()) / many;
          const [x, y] = [spot.x + (next.x - spot.x) * part, spot.y + (next.y - spot.y) * part];
          const reach = 0.05;
          put(twig, pick(LEAVES.box, i * 5 + k + row), [x - Math.cos(out) * reach, y - Math.sin(out) * reach, 0.065 + row * 0.05 + some(0, 0.02)], { turn: [some(-0.7, 0.7), some(-0.9, -0.1), out + some(-0.7, 0.7), 'ZYX'], size: some(0.05, 0.072), grain: 'leaf' });
        }
      }
    });
    const [cols, rows] = [Math.round(area.wide / 0.052), Math.round(area.deep / 0.056)];
    for (let i = 1; i < cols; i += 1) {
      for (let k = 1; k < rows; k += 1) put(twig, pick(LEAVES.box, i * 3 + k * 7), [area.left + (i / cols) * area.wide + some(-0.02, 0.02), area.low + (k / rows) * area.deep + some(-0.02, 0.02), tall + 0.008 + some(0, 0.014)], { turn: [some(-0.3, 0.3), some(-0.5, 0.05), some(0, TAU), 'ZYX'], size: some(0.055, 0.08), grain: 'leaf' });
    }
    const many = Math.round(area.wide / 0.2);
    for (let i = 0; i < many; i += 1) flower(put, [area.left + ((i + 0.5) / many) * area.wide + some(-0.05, 0.05), area.y + some(-0.09, 0.09), tall + 0.045], pick(['#ffffff', '#ffb3d1', '#ff7fae'], i + seed), some(0.038, 0.05), { petals: 5, lean: [some(-0.3, 0.1), some(-0.2, 0.2)] });
  },
  pier(put, block) {
    const area = boundsOf(block.spots);
    put(prism(block.spots, 0.24, 0.014), '#bdb4a7', [0, 0, 0.1], stone);
    put(prism(block.spots, 0.036, 0.012, 0.004), '#d8d0c2', [0, 0, 0.232], stone);
    lantern(put, [area.x, area.y, 0.248], 0.92);
  },
  loop(put, block) {
    const area = boundsOf(block.spots);
    const walk = walkOf(block.spots);
    put(prism(block.spots, 0.12, 0.004, -0.012), '#fff6ee', [0, 0, 0.05], wood);
    const panels = Math.round(walk.long / 0.12) * 2;
    for (let i = 0; i < panels; i += 1) {
      const spot = walk.at(((i + 0.5) / panels) * walk.long);
      put(box(Number((walk.long / panels + 0.003).toFixed(4)), 0.016, 0.1, 0.002, 0.003), i % 2 ? '#fff6ee' : '#ea6e58', [spot.x - spot.nx * 0.009, spot.y - spot.ny * 0.009, 0.046], { turn: [0, 0, Math.atan2(spot.ny, spot.nx) - HALF], ...wood });
    }
    put(prism(block.spots, 0.024, 0.009, 0.004), '#fffaf4', [0, 0, 0.106], shiny);
    const some = chaos(23);
    const rows = Math.round((area.deep - 0.07) / 0.088);
    for (let k = 0; k < rows; k += 1) {
      const y = area.low + 0.035 + ((k + 0.5) / rows) * (area.deep - 0.07);
      const half = (area.deep - 0.07) / rows / 2;
      const isOn = (x) => [-1, 1].every((side) => isInside(block.spots, x, y + side * half));
      const across = Array.from({ length: 105 }, (_, i) => area.left + 0.035 + (i / 104) * (area.wide - 0.07)).filter((x) => isOn(x + 0.03) && isOn(x - 0.03));
      if (!across.length) continue;
      const [from, to] = [across[0], across.at(-1)];
      put(box(Number((to - from).toFixed(3)), Number((half * 2 - 0.007).toFixed(4)), 0.016, 0.004, 0.004), pick(['#f1cfa0', '#e9c28f', '#f6d9b0'], k * 2 + Math.floor(some(0, 3))), [(from + to) / 2, y, 0.121], wood);
      [from + 0.022, to - 0.022].forEach((x) => put(orb(0.007, 7), '#c98d57', [x, y, 0.129], { size: [1, 1, 0.4] }));
    }
    const bulbs = Math.round(walk.long / 0.115);
    for (let i = 0; i < bulbs; i += 1) {
      const spot = walk.at((i / bulbs) * walk.long);
      put(orb(0.0135, 9), i % 2 ? '#ffd23f' : '#f5bb89', [spot.x - spot.nx * 0.016, spot.y - spot.ny * 0.016, 0.124], shiny);
    }
    if (area.deep < 0.6) return;
    const [x, y, wide, deep] = [area.x, area.high - 0.31, 0.78, 0.4];
    put(box(wide - 0.03, deep - 0.03, 0.05, 0.01, 0.006), '#5c3d2a', [x, y, 0.15], { grain: 'crumb' });
    [[0, -1, wide, 0.034], [0, 1, wide, 0.034], [-1, 0, 0.034, deep], [1, 0, 0.034, deep]].forEach(([dx, dy, w, d]) => put(box(w, d, 0.075, 0.008, 0.007), '#ea6e58', [x + dx * (wide / 2 - 0.017), y + dy * (deep / 2 - 0.017), 0.16], shiny));
    const color = petals(4);
    for (let i = 0; i < 28; i += 1) {
      const [dx, dy] = [-0.315 + (i % 7) * 0.099 + (Math.floor(i / 7) % 2) * 0.036 + some(-0.012, 0.012), -0.13 + Math.floor(i / 7) * 0.086 + some(-0.012, 0.012)];
      daisy(put, [x + dx, y + dy, 0.17], i, { color: color(i), size: 0.05, tall: some(0.05, 0.09) });
      if (i % 2) tuft(put, [x + dx + 0.03, y + dy + 0.02, 0.165], i, 0.055, 4);
    }
  },
  station(put, block) {
    const area = boundsOf(block.spots);
    const { x, y } = area;
    put(prism(block.spots, 0.15, 0.012, -0.012), '#d6c7b2', [0, 0, 0.06], stone);
    bricks(put, area, 0, 0.115, REDS, { row: 0.058, long: 0.15, seed: 8 });
    put(prism(block.spots, 0.03, 0.01, 0.006), '#e2d9c8', [0, 0, 0.13], stone);
    const [hx, hy, w, d, h] = [x - 0.02, y + 0.03, 0.66, 0.22, 0.27];
    put(box(w, d, h, 0.012, 0.01), '#ffeeda', [hx, hy, 0.14 + h / 2], { grain: 'linen' });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => put(box(0.036, 0.036, h + 0.01, 0.006, 0.006), '#a4552f', [hx + (sx * w) / 2, hy + (sy * d) / 2, 0.14 + h / 2], wood));
    put(box(w + 0.02, d + 0.02, 0.03, 0.006, 0.006), '#a4552f', [hx, hy, 0.156], wood);
    const face = hy - d / 2;
    put(box(0.13, 0.022, 0.19, 0.012, 0.005), '#3f7f78', [hx, face - 0.004, 0.245], wood);
    put(orb(0.009, 8), BRASS, [hx + 0.045, face - 0.02, 0.24], brass);
    [-0.2, 0.2].forEach((dx) => {
      put(box(0.135, 0.02, 0.115, 0.01, 0.005), '#a4552f', [hx + dx, face - 0.002, 0.29], wood);
      put(box(0.105, 0.024, 0.085, 0.005, 0.003), '#9fd4e6', [hx + dx, face - 0.003, 0.29], shiny);
      put(box(0.007, 0.03, 0.088, 0.001, 0.001), '#a4552f', [hx + dx, face - 0.004, 0.29]);
      put(box(0.15, 0.05, 0.034, 0.008, 0.006), '#8a5232', [hx + dx, face - 0.024, 0.212], wood);
      for (let i = 0; i < 4; i += 1) flower(put, [hx + dx - 0.05 + i * 0.034, face - 0.03, 0.245], pick(['#ff5f9c', '#ffd23f', '#ffffff'], i), 0.024, { petals: 5, lean: [0.5, 0] });
    });
    const roof = new THREE.Shape();
    [[-0.19, 0], [0, 0.15], [0.19, 0], [0.17, -0.022], [0, 0.118], [-0.17, -0.022]].forEach(([a, b], i) => roof[i ? 'lineTo' : 'moveTo'](a, b));
    roof.closePath();
    put(upright(roof, w + 0.14, 0.006), '#d2503e', [hx, hy, 0.14 + h + 0.008], { turn: [HALF, HALF, 0], grain: 'brick' });
    for (let i = 0; i < 11; i += 1) {
      const across = hx - (w + 0.12) / 2 + ((i + 0.5) / 11) * (w + 0.12);
      [-1, 1].forEach((side) => [0, 1, 2].forEach((row) => put(box(0.066, 0.076, 0.014, 0.018, 0.005), pick(['#d9584a', '#c84738', '#e2695a'], i * 2 + row), [across, hy + side * (0.155 - row * 0.056), 0.14 + h + 0.052 + row * 0.044], { turn: [-side * 0.668, 0, 0], grain: 'brick' })));
    }
    put(box(w + 0.15, 0.036, 0.024, 0.01, 0.007), '#f7e5cf', [hx, hy, 0.14 + h + 0.172], wood);
    put(drum(0.058, 0.058, 0.022, 26, 0.005), '#fffaf0', [hx, face - 0.03, 0.375], { turn: [HALF, 0, 0], ...shiny });
    put(hoop(0.058, 0.008, 26), BRASS, [hx, face - 0.04, 0.375], { turn: [HALF, 0, 0], ...brass });
    [[0.03, 0.5], [0.043, 2.1]].forEach(([long, lean]) => put(box(0.007, 0.006, long, 0.001, 0.001), '#3a2a3a', [hx + Math.sin(lean) * long * 0.45, face - 0.045, 0.375 + Math.cos(lean) * long * 0.45], { turn: [0, lean, 0] }));
    [-1, 1].forEach((side) => {
      const at = area.x + side * (area.wide / 2 - 0.09);
      put(box(0.1, 0.075, 0.075, 0.01, 0.007), side > 0 ? '#c98a4a' : '#8f5a9a', [at, y - 0.06, 0.183], { grain: 'hide' });
      put(box(0.075, 0.06, 0.05, 0.008, 0.006), side > 0 ? '#c55c65' : '#e0a94a', [at + 0.006, y - 0.055, 0.246], { turn: [0, 0, 0.2], grain: 'hide' });
      put(tubeOf([[at - 0.018, y - 0.06, 0.222], [at, y - 0.06, 0.234], [at + 0.018, y - 0.06, 0.222]], 0.004, { sides: 5, steps: 5 }), '#5c3d2a');
    });
  },
  pipes(put, block) {
    const area = boundsOf(block.spots);
    put(prism(block.spots, 0.2, 0.014, -0.012), '#cfc4b2', [0, 0, 0.074], stone);
    bricks(put, area, -0.02, 0.15, GREYS, { row: 0.058, long: 0.17, seed: 12 });
    [-1, 1].forEach((side) => put(box(area.wide, 0.09, 0.034, 0.012, 0.009), '#e2dacb', [area.x, area.y + side * (area.deep / 2 - 0.036), 0.168], stone));
    put(prism(block.spots, 0.03, 0.008, -0.08), '#5da345', [0, 0, 0.168], { grain: 'felt' });
    const some = chaos(9);
    [[-1.2, 0.2], [-0.52, -0.36], [0.5, -0.38], [1.22, 0.24], [-0.5, 0.38], [0.44, 0.38], [1.28, -0.3], [-1.26, -0.32]].forEach(([dx, dy], i) => shrub(put, [area.x + dx, area.y + dy, 0.17], some(0.075, 0.11), i, i % 3 === 1 ? LEAVES.bloom : LEAVES.lime, { count: 30, size: 0.06 }));
    for (let i = 0; i < 34; i += 1) {
      const [dx, dy] = [some(-1.36, 1.36), some(-0.48, 0.48)];
      daisy(put, [area.x + dx, area.y + dy, 0.18], i, { color: pick(['#ffffff', '#ffd23f', '#f6bf8f'], i), size: 0.032, tall: 0.045 });
    }
  },
};

const petal = petals(1);
export const ROUNDS = {
  urn(put, { at: [x, y], r }) {
    put(spun(`golf urn ${r}`, [[0, 0], [r, 0], [r, 0.045], [r * 0.72, 0.06], [r * 0.5, 0.1], [r * 0.56, 0.13], [r * 0.9, 0.2], [r * 0.98, 0.27], [r * 0.9, 0.31], [r * 1.0, 0.325], [r * 1.0, 0.35], [r * 0.82, 0.35], [r * 0.8, 0.32], [0, 0.32]], 40, 0.007), '#e4dccd', [x, y, 0], stone);
    shrub(put, [x, y, 0.29], r * 0.86, 6, LEAVES.box, { count: 44, size: 0.08, flat: 0.8, flowers: { count: 15, colors: ['#f47f6a', '#ffffff', '#ffd23f', '#f6bf8f'], size: 0.046 } });
  },
  rock(put, { at: [x, y], r }) {
    rock(put, [x, y, 0], r * 1.04, 3, '#b3a79c');
    rock(put, [x + r * 0.42, y - r * 0.4, 0], r * 0.42, 8, '#a2978d');
    daisy(put, [x - r * 0.7, y - r * 0.6, 0], 5, { color: petal(2), size: 0.036, tall: 0.05 });
  },
};

export function bumperOf(kit, parent, { at: [x, y], r, look }) {
  kit.part(parent, (put) => {
    put(drum(r * 0.98, r * 0.98, 0.034, 40, 0.008), '#ffffff', [x, y, 0.014], shiny);
    put(drum(r * 0.86, r * 0.86, 0.12, 40, 0.01), '#6b262b', [x, y, 0.06]);
  });
  const top = kit.group(parent, { at: [x, y, 0] });
  kit.part(top, (put) => {
    put(hoop(r * 0.88, r * 0.13, 40), '#f3725b', [0, 0, 0.085], shiny);
    if (look === 'heart') {
      put(drum(r * 0.86, r * 0.82, 0.03, 40, 0.01), '#fef8f2', [0, 0, 0.118], shiny);
      put(heartOf(Number((r * 1.24).toFixed(3)), 0.05, 0.018), '#c62a37', [0, 0, 0.152], shiny);
      return;
    }
    put(spun(`golf bumper ${r}`, [[0, 0.075], [r * 0.3, 0.07], [r * 0.62, 0.045], [r * 0.84, 0], [0, 0]], 40, 0.004), '#fef8f2', [0, 0, 0.108], shiny);
    round(8, (angle, i) => put(orb(0.013, 9), i % 2 ? '#ffd23f' : '#f3725b', [Math.cos(angle) * r * 0.62, Math.sin(angle) * r * 0.62, 0.158], { size: [1, 1, 0.7], ...shiny }));
    put(orb(0.03, 12), '#f3725b', [0, 0, 0.182], { size: [1, 1, 0.7], ...shiny });
  });
  return top;
}

export function planks(put, ground, half, from, to, { x = 0, colors = ['#c08a58', '#cc9867', '#b67f4e', '#d0a071'] } = {}) {
  const count = Math.round((to - from) / 0.092);
  const own = (to - from) / count;
  const some = chaos(4);
  for (let i = 0; i < count; i += 1) {
    const y = from + (i + 0.5) * own;
    const [, slope] = ground.slope(x, y);
    put(box(half * 2, Number((own - 0.008).toFixed(4)), 0.03, 0.006, 0.006), pick(colors, i * 3 + Math.floor(some(0, 4))), [x + some(-0.004, 0.004), y, ground.height(x, y) - 0.0155], { turn: [Math.atan(slope), 0, 0], ...wood });
    [-1, 1].forEach((side) => put(orb(0.0075, 7), IRON, [x + side * (half - 0.05), y, ground.height(x, y)], { size: [1, 1, 0.35], bin: 'metal' }));
  }
  [-1, 1].forEach((side) => {
    const line = Array.from({ length: 19 }, (_, i) => {
      const y = from + ((to - from) * i) / 18;
      return [x + side * (half - 0.02), y, ground.height(x, y) - 0.052];
    });
    put(tubeOf(line, 0.028, { sides: 7, steps: 36 }), '#94623b', [0, 0, 0], wood);
  });
}

export function rampOf(put, { from, to, by, wide }, colors = ['#c08a58', '#cc9867', '#b67f4e', '#d0a071'], mark = '#fff3df') {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  const lean = Math.atan2(dy, dx);
  const at = (along, aside, z) => [from[0] + (dx * along - dy * aside) / long, from[1] + (dy * along + dx * aside) / long, z];
  const high = (along) => by * (along / long) ** 2;
  const count = Math.round(long / 0.1);
  const own = long / count;
  const turned = (along) => ({ turn: [0, -Math.atan((2 * by * along) / (long * long)), lean, 'ZYX'], ...wood });
  for (let i = 0; i < count; i += 1) {
    const along = (i + 0.5) * own;
    put(box(Number((own - 0.006).toFixed(4)), wide - 0.05, 0.022, 0.004, 0.005), pick(colors, i * 3 + (i % 2)), at(along, 0, high(along) - 0.0115), turned(along));
  }
  put(box(0.07, wide + 0.15, 0.02, 0.004, 0.004), colors[0], at(-0.034, 0, -0.0092), { turn: [0, 0, lean], ...wood });
  [-1, 1].forEach((way) => put(box(Number((long + 0.02).toFixed(3)), 0.07, 0.02, 0.004, 0.004), colors[3], at(long / 2 + 0.01, way * (wide / 2 + 0.04), -0.0094), { turn: [0, 0, lean], ...wood }));
  const skirt = new THREE.Shape();
  skirt.moveTo(-0.05, -0.02);
  skirt.lineTo(long + 0.02, -0.02);
  skirt.lineTo(long + 0.02, by + 0.006);
  for (let i = 12; i >= 0; i -= 1) skirt.lineTo((i / 12) * long, high((i / 12) * long) + 0.006);
  skirt.lineTo(-0.05, 0.003);
  skirt.closePath();
  const side = upright(skirt, 0.034, 0.006);
  [-1, 1].forEach((way) => put(side, colors[2], at(0, way * (wide / 2 - 0.004), 0), { turn: [HALF, 0, lean, 'ZYX'], ...wood }));
  put(box(0.034, wide, by, 0.006, 0.006), colors[2], at(long + 0.012, 0, by / 2 - 0.006), { turn: [0, 0, lean], ...wood });
  [-0.22, 0.22].forEach((share) => [0.42, 0.66].forEach((part) => [-1, 1].forEach((way) => {
    const along = part * long;
    put(box(0.15, 0.03, 0.006, 0.004, 0.002), mark, at(along - 0.035, share * wide + way * 0.045, high(along - 0.035) + 0.002), { turn: [0, -Math.atan((2 * by * along) / (long * long)), lean - way * 0.72, 'ZYX'] });
  })));
}

export function deckOf(put, [x0, y0, x1, y1], [cx, cy], colors = ['#c08a58', '#cc9867', '#b67f4e', '#d0a071']) {
  const count = Math.round((y1 - y0) / 0.11);
  const own = (y1 - y0) / count;
  const some = chaos(Math.round(x0 * 7 + y1 * 13 + 40));
  for (let i = 0; i < count; i += 1) {
    const y = y0 + (i + 0.5) * own;
    const isCut = cx > x0 && cx < x1 && Math.abs(y - cy) < 0.2;
    (isCut ? [[x0, cx - 0.19], [cx + 0.19, x1]] : [[x0, x1]]).forEach(([from, to]) => put(box(Number((to - from).toFixed(3)), Number((own - 0.009).toFixed(4)), 0.034, 0.006, 0.006), pick(colors, i * 3 + Math.floor(some(0, 4))), [(from + to) / 2, y, -0.0215], wood));
  }
  const [wide, deep] = [x1 - x0, y1 - y0];
  [[x0, 1], [x1, -1]].forEach(([x, way]) => put(box(0.05, deep, 0.07, 0.01, 0.008), '#7c5434', [x + way * 0.05, (y0 + y1) / 2, -0.07], wood));
  for (let k = 0; k <= Math.round(deep / 0.8); k += 1) [x0 + 0.06, x1 - 0.06].forEach((x) => put(drum(0.045, 0.045, 0.4, 12, 0.006), '#6b482c', [x, y0 + 0.08 + (k / Math.round(deep / 0.8)) * (deep - 0.16), -0.24], wood));
  return wide;
}

export function duck(put) {
  put(web('golf duck', [26, 16], (u, v) => {
    const [a, b] = [u * TAU, v * Math.PI];
    const [x, y, z] = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)];
    const tail = Math.max(0, -x - 0.35);
    return [x * 0.13, y * 0.09 * (1 - tail * 0.7), z * 0.066 + tail * 0.11 + 0.03];
  }, { isRound: true }), '#ffd52e', [0, 0, 0], shiny);
  put(orb(0.062, 20), '#ffd52e', [0.075, 0, 0.125], shiny);
  put(cone(0.022, 0.05, 10), '#ff8a2e', [0.142, 0, 0.118], { turn: [0, HALF, 0], size: [0.7, 1.3, 1], ...shiny });
  [-1, 1].forEach((side) => {
    put(orb(0.0105, 10), '#2b1a26', [0.118, side * 0.032, 0.142], shiny);
    put(orb(0.05, 14), '#ffc21a', [-0.015, side * 0.078, 0.046], { size: [1.25, 0.34, 0.66], turn: [0, 0.24, side * 0.12], ...shiny });
  });
}
export function lily(put, [x, y, z], size, seed, bloom) {
  const pad = once(`golf pad ${seed % 3}`, () => new THREE.CircleGeometry(1, 26, 0.3, TAU - 0.55));
  put(pad, pick(['#4c9a48', '#5dab4f', '#3f8a44'], seed), [x, y, z + 0.006], { size, turn: [0, 0, seed * 1.7], grain: 'leaf' });
  put(once(`golf pad edge ${seed % 3}`, () => tubeOf(Array.from({ length: 22 }, (_, i) => [Math.cos(0.3 + (i / 21) * (TAU - 0.55)), Math.sin(0.3 + (i / 21) * (TAU - 0.55)), 0]), 0.035, { sides: 4, steps: 30 })), '#7cc06a', [x, y, z + 0.007], { size, turn: [0, 0, seed * 1.7] });
  if (!bloom) return;
  [[7, 0.2, 1], [5, 0.75, 0.72]].forEach(([count, rise, wide], ring) => round(count, (angle) => put(web('golf lotus', [4, 5], (u, v) => {
    const across = u * 2 - 1;
    return [v, across * 0.3 * Math.sin(Math.PI * (0.1 + v * 0.88)) ** 0.8, across * across * 0.13 + v * v * 0.2];
  }), pale(bloom, ring * 0.22), [x, y, z + 0.016], { size: size * 0.62 * wide, turn: [0, -rise, angle, 'ZYX'] }), ring * 0.4));
  put(orb(0.2, 10), '#ffd23f', [x, y, z + 0.03], { size: [size * 0.6, size * 0.6, size * 0.4], grain: 'crumb' });
}
export { tint };
