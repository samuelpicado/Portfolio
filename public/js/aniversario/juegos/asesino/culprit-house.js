import {
  box, chaos, drum, HALF, hoop, once, orb, pale, tint, tubeOf, web,
} from '../base/model-parts.js';
import { TAU, THREE } from '../base/table-set.js';
import {
  BRASS, brass, cloth, flame, flower, GREENS, heartOf, IRON, leaf, marble, pick, round, shiny, STEEL, stone, stud, wood, WOODS,
} from '../base/model-trinkets.js';

export const WALL = 0.42;
const THIN = 0.12;
const FACE = THIN / 2;
const PLUM = '#5b1d50';
const HIGH = new Set(['shelf', 'fridge', 'fire', 'clock', 'tree', 'armor', 'statue', 'mirror', 'easel', 'plant', 'lamp', 'tv', 'crate', 'barrel', 'cake', 'well', 'helm', 'bush']);

const chip = (wide, tall, deep = 0.014, slope = 0.008) => once(`chip ${wide} ${tall} ${deep} ${slope}`, () => {
  const [x, z] = [wide / 2, tall / 2];
  const [a, b] = [x - slope, z - slope];
  const outer = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]];
  const inner = [[-a, -deep, -b], [a, -deep, -b], [a, -deep, b], [-a, -deep, b]];
  const spots = [];
  const face = (...corners) => [0, 1, 2, 0, 2, 3].forEach((k) => spots.push(...corners[k]));
  face(...inner);
  for (let i = 0; i < 4; i += 1) face(outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.computeVertexNormals();
  return geometry;
});

function tiled(put, seed, colors, [across, down], [low, high], options = {}, isOffset = false) {
  const some = chaos(seed + 11);
  const [wide, tall] = [1 / across, (high - low) / down];
  for (let row = 0; row < down; row += 1) {
    for (let i = 0; i < across; i += 1) {
      const shift = isOffset && row % 2 ? wide / 2 : 0;
      const x = -0.5 + (i + 0.5) * wide + shift;
      const isCut = x + wide / 2 > 0.5;
      const own = isCut ? wide / 2 : wide;
      put(chip(Number((own - 0.012).toFixed(3)), Number((tall - 0.012).toFixed(3))), colors[Math.floor(some(0, colors.length))], [isCut ? 0.5 - wide / 4 : x, 0, low + (row + 0.5) * tall], options);
      if (isCut) put(chip(Number((own - 0.012).toFixed(3)), Number((tall - 0.012).toFixed(3))), colors[Math.floor(some(0, colors.length))], [-0.5 + wide / 4, 0, low + (row + 0.5) * tall], options);
    }
  }
}
function framed(put, count, [low, high], color, line, options) {
  const wide = 1 / count;
  for (let i = 0; i < count; i += 1) {
    const x = -0.5 + (i + 0.5) * wide;
    const [across, tall, z] = [wide - 0.07, high - low - 0.05, (low + high) / 2];
    put(chip(Number(across.toFixed(3)), Number(tall.toFixed(3)), 0.006, 0.004), color, [x, 0, z], options);
    [-1, 1].forEach((side) => {
      put(box(across, 0.012, 0.01, 0.004, 0.003), line, [x, -0.007, z + (side * tall) / 2], options);
      put(box(0.01, 0.012, tall, 0.004, 0.003), line, [x + (side * across) / 2, -0.007, z], options);
    });
  }
}

const COATS = {
  wood: {
    base: '#ffe6cf', foot: WOODS.dark, crown: '#fff6ea',
    draw(put) {
      put(chip(1, 0.19, 0.008, 0.002), WOODS.warm, [0, 0, 0.165], wood);
      framed(put, 3, [0.07, 0.25], WOODS.light, WOODS.dark, wood);
      put(box(1, 0.026, 0.018, 0.004, 0.003), WOODS.dark, [0, -0.008, 0.265], wood);
      for (let i = 0; i < 5; i += 1) put(heartOf(0.034, 0.002, 0.001), '#f4a9bf', [-0.4 + i * 0.2, -0.003, 0.33], { turn: [HALF, 0, 0] });
    },
  },
  checks: {
    base: '#fff1ea', foot: '#e0699a', crown: '#ffffff',
    draw(put, seed) {
      tiled(put, seed, ['#fffaf7', '#ffe3ed', '#fff3f0'], [6, 3], [0.07, 0.27], shiny, true);
      put(box(1, 0.026, 0.02, 0.005, 0.004), '#e0699a', [0, -0.008, 0.28], shiny);
    },
  },
  tiles: {
    base: '#f4fdfd', foot: '#4f9fb0', crown: '#ffffff',
    draw(put, seed) {
      tiled(put, seed, ['#a9dfe0', '#bce8e6', '#9bd5da', '#dff6f3'], [7, 4], [0.07, 0.33], shiny);
      put(box(1, 0.024, 0.018, 0.005, 0.004), '#4f9fb0', [0, -0.008, 0.342], shiny);
    },
  },
  carpet: {
    base: '#ffe4ee', foot: '#fff6fa', crown: '#fff6fa',
    draw(put) {
      for (let i = 0; i < 6; i += 1) put(chip(0.083, 0.32, 0.003, 0.001), i % 2 ? '#ffc6db' : '#ffd3e3', [-0.4165 + i * 0.1666, 0, 0.23]);
      for (let i = 0; i < 6; i += 1) [0.14, 0.24, 0.34].forEach((z, k) => put(i % 2 === k % 2 ? heartOf(0.026, 0.002, 0.001) : orb(0.007), '#ee79a6', [-0.333 + i * 0.1666 - 0.0833, -0.004, z], { turn: [HALF, 0, 0] }));
    },
  },
  velvet: {
    base: '#8f2350', foot: '#5a1636', crown: BRASS,
    draw(put) {
      framed(put, 2, [0.08, 0.38], '#a63260', BRASS, { grain: 'felt' });
      [-0.25, 0.25].forEach((x) => {
        put(heartOf(0.08, 0.004, 0.002), BRASS, [x, -0.008, 0.23], { turn: [HALF, 0, 0], ...brass });
        [[-0.09, 0], [0.09, 0], [0, 0.08], [0, -0.08]].forEach(([dx, dz]) => put(orb(0.008), BRASS, [x + dx, -0.008, 0.23 + dz], brass));
      });
    },
  },
  marble: {
    base: '#f3e8ef', foot: '#b98fae', crown: BRASS,
    draw(put) {
      framed(put, 2, [0.08, 0.36], '#faf3f7', '#d9b3cb', marble);
      [-0.5, 0].forEach((x) => {
        put(box(0.05, 0.03, 0.3, 0.008, 0.005), '#e6d5e0', [x, -0.006, 0.22], marble);
        put(box(0.066, 0.038, 0.022, 0.006, 0.004), BRASS, [x, -0.008, 0.375], brass);
        put(box(0.066, 0.038, 0.022, 0.006, 0.004), '#cfb2c6', [x, -0.008, 0.078], marble);
      });
    },
  },
  planks: {
    base: '#f3d7ba', foot: '#8f5a3a', crown: '#fff3e4',
    draw(put, seed) {
      for (let row = 0; row < 5; row += 1) put(web('clapboard', [1, 2], (u, v) => [u - 0.5, -0.02 * (1 - v), v * 0.066]), pick(['#ffe7cd', '#f9dcbc', '#fff0da'], row + seed), [0, 0, 0.064 + row * 0.066], wood);
    },
  },
  grass: {
    base: '#cdbfcb', foot: '#a898ab', crown: '#efe6ee',
    draw(put, seed) {
      tiled(put, seed, ['#d8ccd6', '#c5b7c6', '#e4d9e2'], [4, 3], [0.03, 0.39], stone, true);
      const some = chaos(seed + 3);
      for (let i = 0; i < 34; i += 1) {
        const x = some(-0.5, 0.5);
        const reach = 0.1 + 0.26 * Math.abs(Math.sin(x * 7 + seed));
        leaf(put, [x, -0.016 - some(0, 0.02), WALL - some(0, reach)], [some(-0.4, 0.4), HALF - some(0.3, 0.7), -HALF + some(-0.8, 0.8), 'ZYX'], some(0.06, 0.095), GREENS[i % 4], { broad: 0.42, droop: 0.2 });
      }
      for (let i = 0; i < 4; i += 1) flower(put, [some(-0.44, 0.44), -0.045, some(0.24, 0.38)], pick(['#ff9ecb', '#ffffff', '#ffd15c'], i + seed), 0.026, { petals: 5, lean: [HALF - 0.5, 0] });
    },
  },
  stone: {
    base: '#8f8499', foot: '#746a80', crown: '#b3a8bc',
    draw(put, seed) {
      tiled(put, seed, ['#cbc1d0', '#b8adc0', '#d8cfdb', '#aaa0b4'], [3, 4], [0.02, 0.4], stone, true);
    },
  },
  dirt: {
    base: '#9a6a44', foot: '#6b4429', crown: WOODS.dark,
    draw(put, seed) {
      for (let i = 0; i < 7; i += 1) put(chip(0.134, 0.34, 0.013, 0.005), pick(['#c08a5a', '#ad7848', '#cc9868'], i * 2 + seed), [-0.4285 + i * 0.1428, 0, 0.225], wood);
      [0.12, 0.33].forEach((z) => {
        put(box(1, 0.018, 0.034, 0.005, 0.004), '#8a5a35', [0, -0.018, z], wood);
        for (let i = 0; i < 7; i += 1) put(orb(0.007), IRON, [-0.4285 + i * 0.1428, -0.028, z]);
      });
    },
  },
  sand: {
    base: '#ffeecb', foot: '#e2bd86', crown: '#fff8e6',
    draw(put, seed) {
      const some = chaos(seed + 5);
      put(box(1, 0.02, 0.05, 0.006, 0.005), '#9fd6da', [0, -0.006, 0.31]);
      for (let i = 0; i < 8; i += 1) {
        put(web('wall shell', [8, 3], (u, v) => [Math.sin((u - 0.5) * 2.5) * v, -0.3 * Math.sin(v * 2.4), Math.cos((u - 0.5) * 2.5) * v]), pick(['#ffb5a0', '#ffffff', '#ffd98a'], i), [-0.4375 + i * 0.125, -0.016, 0.3], { size: 0.022 });
        put(orb(0.007, 6), '#e2bd86', [some(-0.48, 0.48), 0, some(0.09, 0.25)], { size: [1.6, 0.4, 0.8] });
      }
    },
  },
};

const HANGINGS = {
  window(put, seed) {
    const [wide, low, tall] = [0.46, 0.12, 0.26];
    const z = low + tall / 2;
    put(chip(wide, tall, 0.012, 0.001), '#fff8f3', [0, 0, z]);
    put(web('pane', [1, 6], (u, v) => [(u - 0.5) * 0.4, 0, (v - 0.5) * 0.21], { tone: (u, v) => [1 - v * 0.5, 1 - v * 0.18, 1] }), '#fff3e2', [0, -0.0135, z], shiny);
    put(web('hill pane', [14, 1], (u, v) => [(u - 0.5) * 0.4, 0, -0.105 + v * (0.055 + 0.022 * Math.sin(u * 8))]), '#8cc56a', [0, -0.0142, z], shiny);
    [[-0.09, 0.05], [0.12, 0.066]].forEach(([x, up]) => [-0.018, 0, 0.02].forEach((dx, i) => put(orb(0.018, 8), '#ffffff', [x + dx, -0.014, z + up + (i === 1 ? 0.006 : 0)], { size: [1, 0.05, 0.62] })));
    put(box(0.012, 0.012, 0.21, 0.004, 0.003), '#ffffff', [0, -0.017, z], wood);
    put(box(0.4, 0.012, 0.012, 0.004, 0.003), '#ffffff', [0, -0.017, z], wood);
    [-1, 1].forEach((side) => {
      put(box(0.022, 0.024, tall + 0.01, 0.005, 0.005), '#ffffff', [side * 0.217, -0.01, z], wood);
      put(web(`curtain ${side}`, [18, 7], (u, v) => {
        const pinch = 1 - 0.62 * Math.exp(-(((v - 0.42) / 0.2) ** 2));
        const x = 0.03 + u * 0.115 * pinch;
        return [side * (0.265 - x), -0.032 - 0.009 * Math.cos(u * TAU * 4), z - tall / 2 - 0.02 + v * (tall + 0.045)];
      }), pick(['#ff9ecb', '#ffffff', '#ffd98a', '#a9dfe0'], seed), [0, 0, 0], cloth);
      put(orb(0.013, 9), BRASS, [side * 0.27, -0.034, z + tall / 2 + 0.024], brass);
      put(orb(0.008), BRASS, [side * 0.238, -0.044, z - 0.018], brass);
    });
    put(drum(0.006, 0.006, 0.53, 7, 0), BRASS, [0, -0.034, z + tall / 2 + 0.024], { turn: [0, HALF, 0], ...brass });
    put(box(0.5, 0.05, 0.018, 0.008, 0.005), '#ffffff', [0, -0.024, low - 0.004], wood);
    if (seed % 2) {
      put(box(0.3, 0.052, 0.04, 0.01, 0.005), '#e2745c', [0, -0.034, low + 0.024], stone);
      for (let i = 0; i < 6; i += 1) {
        flower(put, [-0.12 + i * 0.048, -0.04 - (i % 2) * 0.012, low + 0.066 + (i % 3) * 0.008], pick(['#ff5f9e', '#ffffff', '#ffd15c'], i), 0.022, { petals: 5, lean: [0.4, 0] });
        leaf(put, [-0.12 + i * 0.048, -0.04, low + 0.05], [0, 0.1, -HALF + (i % 2 ? 0.5 : -0.5)], 0.045, GREENS[i % 4]);
      }
    }
  },
  picture(put, seed) {
    const [wide, tall] = pick([[0.22, 0.17], [0.17, 0.2], [0.26, 0.15]], seed);
    const z = 0.24;
    put(box(wide + 0.045, 0.022, tall + 0.045, 0.008, 0.006), pick([BRASS, WOODS.dark, '#ffffff'], seed), [0, -0.008, z], seed % 3 ? wood : brass);
    put(web(`picture ${wide}`, [2, 4], (u, v) => [(u - 0.5) * wide, 0, (v - 0.5) * tall], { tone: (u, v) => [1, 0.72 + v * 0.28, 0.8 + v * 0.2] }), pick(['#ffd9e8', '#cfe9ff', '#fff0c4'], seed / 2), [0, -0.0205, z]);
    if (seed % 4 === 0) put(heartOf(0.09, 0.003, 0.001), '#e0407f', [0, -0.022, z], { turn: [HALF, 0, 0] });
    else if (seed % 4 === 1) {
      [[-0.03, '#ff6fb1'], [0.03, '#ffd15c'], [0, '#ffffff']].forEach(([x, color], i) => flower(put, [x, -0.025, z + 0.012 + (i === 2 ? 0.026 : 0)], color, 0.024, { petals: 6, lean: [HALF, 0] }));
      put(box(0.036, 0.004, 0.04, 0.008, 0.001), '#6f9bb8', [0, -0.0225, z - 0.036]);
    } else if (seed % 4 === 2) {
      put(orb(0.034, 14), '#e8679f', [0, -0.021, z + 0.008], { size: [1, 0.12, 1.1] });
      for (let i = 0; i < 6; i += 1) put(tubeOf([[(i - 2.5) * 0.009, -0.0225, z - 0.018], [(i - 2.5) * 0.017, -0.0225, z - 0.038], [(i - 2.5) * 0.026, -0.0225, z - 0.034 - Math.abs(i - 2.5) * -0.004]], 0.0042, { sides: 4, steps: 5 }), '#e8679f');
      [-0.011, 0.011].forEach((x) => put(orb(0.0062), '#2a1a26', [x, -0.0255, z + 0.004], { size: [1, 0.3, 1] }));
    } else {
      put(web('tiny hills', [12, 1], (u, v) => [(u - 0.5) * wide, 0, -tall / 2 + v * (0.05 + 0.02 * Math.sin(u * 7))]), '#5aa07a', [0, -0.0215, z]);
      put(orb(0.02, 12), '#ffb347', [wide * 0.22, -0.021, z + tall * 0.18], { size: [1, 0.1, 1] });
    }
    put(orb(0.007), BRASS, [0, -0.01, z + tall / 2 + 0.034], brass);
  },
  sconce(put, seed) {
    put(box(0.05, 0.014, 0.1, 0.02, 0.005), BRASS, [0, -0.006, 0.2], brass);
    [-1, 1].forEach((side) => {
      put(tubeOf([[0, -0.012, 0.18], [side * 0.03, -0.05, 0.165], [side * 0.055, -0.06, 0.2]], 0.006, { sides: 6, steps: 9 }), BRASS, [0, 0, 0], brass);
      put(drum(0.021, 0.013, 0.01, 12, 0.003), BRASS, [side * 0.055, -0.06, 0.205], brass);
      put(drum(0.009, 0.009, 0.055, 9, 0.002), '#fffaf0', [side * 0.055, -0.06, 0.236]);
      flame(put, [side * 0.055, -0.06, 0.262], 0.045, seed + side);
    });
    put(heartOf(0.034, 0.004), '#e0407f', [0, -0.016, 0.215], { turn: [HALF, 0, 0], ...shiny });
  },
  torch(put, seed) {
    put(hoop(0.022, 0.006, 14), IRON, [0, -0.05, 0.215]);
    put(tubeOf([[0, -0.005, 0.2], [0, -0.028, 0.205]], 0.008, { sides: 6, steps: 2 }), IRON);
    put(drum(0.018, 0.011, 0.14, 9, 0.003), WOODS.dark, [0, -0.05, 0.19], wood);
    put(drum(0.024, 0.02, 0.03, 10, 0.004), IRON, [0, -0.05, 0.268]);
    flame(put, [0, -0.05, 0.27], 0.1, seed);
  },
  hooks(put, seed) {
    put(box(0.34, 0.016, 0.03, 0.006, 0.004), WOODS.dark, [0, -0.008, 0.3], wood);
    [-0.12, 0, 0.12].forEach((x, i) => {
      put(tubeOf([[x, -0.012, 0.3], [x, -0.035, 0.29], [x, -0.04, 0.305]], 0.004, { sides: 5, steps: 5 }), BRASS, [0, 0, 0], brass);
      if ((i + seed) % 3 === 0) put(drum(0.046, 0.046, 0.012, 20, 0.004), STEEL, [x, -0.032, 0.222], { turn: [HALF, 0, 0], ...brass });
      if ((i + seed) % 3 === 0) put(box(0.012, 0.01, 0.05, 0.004, 0.003), WOODS.dark, [x, -0.032, 0.275], wood);
      if ((i + seed) % 3 === 1) put(web('oven glove', [12, 6], (u, v) => [Math.cos(u * TAU) * (0.03 - 0.008 * v), Math.sin(u * TAU) * 0.012, -v * 0.085], { isRound: true }), '#e0407f', [x, -0.034, 0.285], cloth);
      if ((i + seed) % 3 === 2) {
        put(drum(0.005, 0.005, 0.08, 6, 0), WOODS.light, [x, -0.032, 0.25], wood);
        put(orb(0.022, 10), WOODS.light, [x, -0.032, 0.2], { size: [1, 0.35, 1.3], ...wood });
      }
    });
  },
  buoy(put) {
    put(hoop(0.075, 0.024, 26), '#ffffff', [0, -0.026, 0.22], { turn: [HALF, 0, 0] });
    round(4, (angle) => put(tubeOf(Array.from({ length: 4 }, (_, i) => [Math.cos(angle + i * 0.17) * 0.075, -0.026, 0.22 + Math.sin(angle + i * 0.17) * 0.075]), 0.0262, { sides: 9, steps: 5, isOpen: true }), '#e0383f', [0, 0, 0]));
    round(4, (angle) => stud(put, [Math.cos(angle - 0.4) * 0.1, -0.03, 0.22 + Math.sin(angle - 0.4) * 0.1], 0.008));
  },
};
const HANGS = {
  wood: ['picture', 'picture', 'sconce'], checks: ['hooks', 'picture'], tiles: ['picture'], carpet: ['picture'], velvet: ['sconce'], marble: ['picture', 'sconce'], planks: ['buoy', 'picture'], grass: [], stone: ['torch'], dirt: ['torch', 'hooks'], sand: ['buoy', 'picture'],
};
const LIT = new Set(['wood', 'checks', 'tiles', 'carpet', 'planks', 'sand', 'marble']);

function wallsOf({ size, cells }) {
  const roomAt = (row, col) => (row < 0 || col < 0 || row >= size || col >= size ? undefined : cells[row * size + col].room);
  const runs = [];
  [true, false].forEach((isFlat) => {
    for (let line = 0; line <= size; line += 1) {
      let run;
      for (let i = 0; i <= size; i += 1) {
        const [one, other] = isFlat ? [roomAt(line - 1, i), roomAt(line, i)] : [roomAt(i, line - 1), roomAt(i, line)];
        if (i < size && one !== other) {
          run ??= {
            isFlat, line, from: i, rooms: [],
          };
          run.to = i + 1;
          run.rooms.push([one, other]);
        } else if (run) {
          runs.push(run);
          run = undefined;
        }
      }
    }
  });
  return runs;
}

function sideOf(heap, coat, at, lean, draw) {
  heap.at(at, lean, (put) => {
    put(chip(1, WALL - 0.02, 0.004, 0.0005), coat.base, [0, 0.0035, WALL / 2 - 0.01]);
    draw?.(put);
    put(box(1, 0.022, 0.056, 0.004, 0.006), coat.foot, [0, -0.006, 0.028], coat.foot === BRASS ? brass : wood);
    put(box(1, 0.03, 0.024, 0.004, 0.007), coat.crown, [0, -0.008, WALL - 0.014], coat.crown === BRASS ? brass : {});
  });
}

export function raiseWalls(heap, plan) {
  const { size, scene, cells } = plan;
  const half = size / 2;
  const coatOf = (room) => COATS[scene.rooms[room][1]];
  const ends = new Map();
  const jobs = [];
  wallsOf(plan).forEach(({
    isFlat, line, from, to, rooms,
  }, k) => {
    const [length, middle] = [to - from + THIN, (from + to) / 2 - half];
    const at = isFlat ? [middle, half - line] : [line - half, -middle];
    const wide = (grow) => (isFlat ? [length + grow, THIN + grow] : [THIN + grow, length + grow]);
    jobs.push(() => {
      heap.put(once(`wall ${wide(0)}`, () => new THREE.BoxGeometry(...wide(-0.002), WALL)), '#ffe9e2', [...at, WALL / 2]);
      heap.put(box(...wide(0.034), 0.044, 0.03, 0.014), PLUM, [...at, WALL + 0.014], shiny);
      heap.put(box(...wide(-0.052), 0.012, 0.02, 0.005), tint(PLUM, 0.26, '#ff8fd0'), [...at, WALL + 0.036], shiny);
    });
    [from, to].forEach((i) => ends.set(isFlat ? `${i} ${line}` : `${line} ${i}`, isFlat ? [i - half, half - line] : [line - half, half - i]));
    rooms.forEach(([one, other], i) => {
      const along = from + i;
      if (isFlat) {
        if (other) {
          const cell = cells[line * size + along];
          const kind = scene.rooms[other][1];
          const seed = along * 5 + line * 3 + k;
          const isFree = !HIGH.has(cell.kind);
          jobs.push(() => sideOf(heap, COATS[kind], [along + 0.5 - half, half - line - FACE], 0, (put) => {
            COATS[kind].draw(put, seed);
            if (!isFree) return;
            if (!one && LIT.has(kind) && (along + line) % 2 === 0) HANGINGS.window(put, seed);
            else if ((along * 2 + line) % 3 === 0 && HANGS[kind].length) HANGINGS[pick(HANGS[kind], seed)](put, seed);
          }));
        }
        if (one) jobs.push(() => sideOf(heap, coatOf(one), [along + 0.5 - half, half - line + FACE], Math.PI));
      } else {
        [[one, -1], [other, 1]].forEach(([room, side]) => {
          if (!room) return;
          const kind = scene.rooms[room][1];
          jobs.push(() => sideOf(heap, COATS[kind], [line - half + side * FACE, half - along - 0.5], side * HALF, (put) => COATS[kind].draw(put, along * 7 + line)));
        });
      }
    });
  });
  jobs.push(() => ends.forEach(([x, y]) => {
    heap.put(box(0.19, 0.19, 0.056, 0.045, 0.016), PLUM, [x, y, WALL + 0.02], shiny);
    heap.put(hoop(0.052, 0.009, 22), BRASS, [x, y, WALL + 0.049], brass);
    heap.put(orb(0.045, 16), pale(PLUM, 0.12), [x, y, WALL + 0.047], { size: [1, 1, 0.55], ...shiny });
  }));
  return jobs;
}

const LITTER = {
  grass(put, some, seed) {
    for (let i = 0; i < 5; i += 1) {
      const angle = some(0, TAU);
      const lean = some(0.02, 0.045);
      put(tubeOf([[0, 0, 0], [Math.cos(angle) * lean * 0.4, Math.sin(angle) * lean * 0.4, 0.04], [Math.cos(angle) * lean, Math.sin(angle) * lean, some(0.055, 0.08)]], (part) => 0.0065 * (1.05 - part), { sides: 3, steps: 3, isOpen: true }), pick(['#6ea84e', '#8cc563', '#5f9845', '#a5d672'], i));
    }
    if (seed % 3 === 0) flower(put, [0.03, -0.01, 0.05], pick(['#ffffff', '#ffd15c', '#ff9ecb'], seed / 3), 0.026, { petals: 6 });
  },
  sand(put, some, seed) {
    if (seed % 3 === 0) {
      put(web('starfish', [40, 4], (u, v) => {
        const reach = v * (0.55 + 0.45 * Math.cos(u * TAU * 5));
        return [Math.cos(u * TAU) * reach, Math.sin(u * TAU) * reach, 0.24 * (1 - v ** 1.6)];
      }, { isRound: true }), '#ff8f6a', [0, 0, 0.004], { size: 0.062, turn: [0, 0, some(0, 3)], grain: 'crumb' });
    } else if (seed % 3 === 1) {
      put(web('beach shell', [18, 5], (u, v) => {
        const angle = (u - 0.5) * 2.5;
        return [Math.sin(angle) * v, Math.cos(angle) * v, 0.34 * Math.sin(v * Math.PI * 0.8) + 0.05 * Math.cos(u * 8 * TAU) * v];
      }), pick(['#ffd0c4', '#fff3e4', '#e3d0ff'], seed), [0, 0, 0.004], { size: 0.048, turn: [0, 0, some(0, 6)] });
    } else [[0, 0, 0.02], [0.035, 0.012, 0.014], [0.006, 0.034, 0.011]].forEach(([x, y, r]) => put(orb(r, 9), pick(['#d8c3a4', '#c9b49a', '#efe0c8'], r * 500), [x, y, r * 0.4], { size: [1.2, 1, 0.7], ...stone }));
  },
  dirt(put, some) {
    for (let i = 0; i < 6; i += 1) {
      const [angle, x, y, long] = [some(0, 3.1), some(-0.05, 0.05), some(-0.05, 0.05), some(0.03, 0.06)];
      put(tubeOf([[x, y, 0.004 + i * 0.002], [x + Math.cos(angle) * long, y + Math.sin(angle) * long, 0.007 + i * 0.002]], 0.0038, { sides: 4, steps: 1 }), pick(['#f0cf74', '#d9ae52', '#ffe5a0'], i));
    }
  },
  stone(put, some, seed) {
    if (seed % 2) return;
    for (let i = 0; i < 8; i += 1) put(orb(some(0.008, 0.016), 7), pick(['#7fae58', '#93bf68', '#6d9c4c'], i), [Math.cos(i * 2.4) * i * 0.006, Math.sin(i * 2.4) * i * 0.006, 0.003], { size: [1, 1, 0.6], grain: 'crumb' });
  },
};
export function scatter(heap, plan) {
  const { size, scene, cells } = plan;
  const half = size / 2;
  cells.forEach(({
    row, col, room, at,
  }) => {
    const make = room && LITTER[scene.rooms[room][1]];
    if (!make) return;
    const some = chaos(at * 17 + 3);
    const count = scene.rooms[room][1] === 'grass' ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      const [right, high] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][(at * 3 + i * 3) % 4];
      heap.at([col + 0.5 - half + right * some(0.34, 0.4), half - row - 0.5 + high * some(0.34, 0.4)], 0, (put) => make(put, some, at + i * 5));
    }
  });
}
