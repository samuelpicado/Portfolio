import { chaos, HALF } from '../../base/model-parts.js';
import { pick } from '../../base/model-trinkets.js';
import { clamp, smooth } from '../../base/model-kit.js';
import { TAU, THREE } from '../../base/table-set.js';
import { blank } from '../../base/table-stage.js';
import { FINE } from '../../../comun/sharpness.js';
import { CUP } from '../golf-ground.js';
import { fillOf, LAWN } from '../golf-grass.js';
import {
  bed, bench, cypress, daisy, gnomeHat, heartBed, heartStone, lamp, LEAVES, petalColors, rock, shrub, slabs, tree, tuft,
} from '../adornos/garden.js';
import { BEACH, furnish, shoreOf } from '../adornos/beach.js';
import { duck, lily } from '../golf-props.js';

const isSmall = FINE <= 2048;
const SURF = -0.062;
const LAVA = 1.24;
function paintLava(isGlow) {
  const size = isSmall ? 1024 : 2048;
  return blank(size, size, (brush) => {
    const some = chaos(41);
    const unit = size / (LAVA * 2);
    brush.translate(size / 2, size / 2);
    brush.scale(unit, unit);
    const ring = (radius, jag, seed) => {
      const own = chaos(seed);
      const count = 84;
      const spots = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * TAU;
        const reach = radius * (1 + Math.sin(angle * 5 + seed) * jag * 0.7 + Math.sin(angle * 9 + seed * 2) * jag * 0.4 + own(-jag, jag) * 0.45);
        return [Math.cos(angle) * reach, Math.sin(angle) * reach];
      });
      brush.beginPath();
      spots.forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](x, y));
      brush.closePath();
    };
    const stream = (angle, wide, long, color, seed) => {
      const own = chaos(seed);
      const line = Array.from({ length: 15 }, (_, i) => {
        const part = i / 14;
        const reach = 0.11 + part * long;
        const bend = angle + Math.sin(part * 5 + seed) * 0.13 + own(-0.03, 0.03);
        const thick = wide * (0.55 + 0.5 * Math.sin(part * 7 + seed) ** 2) * (1 - part ** 5 * 0.55) + (part > 0.82 ? wide * 0.36 : 0);
        return [bend, reach, thick];
      });
      const edge = (side) => line.map(([bend, reach, thick]) => [Math.cos(bend) * reach - Math.sin(bend) * thick * side, Math.sin(bend) * reach + Math.cos(bend) * thick * side]);
      const all = [...edge(1), [Math.cos(line[14][0]) * (line[14][1] + wide * 0.9), Math.sin(line[14][0]) * (line[14][1] + wide * 0.9)], ...edge(-1).reverse()];
      brush.beginPath();
      all.forEach(([x, y], i) => {
        const [nx, ny] = all[(i + 1) % all.length];
        if (i) brush.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
        else brush.moveTo((x + nx) / 2, (y + ny) / 2);
      });
      brush.closePath();
      brush.fillStyle = color;
      brush.fill();
    };
    if (isGlow) {
      brush.fillStyle = '#000000';
      brush.fillRect(-LAVA, -LAVA, LAVA * 2, LAVA * 2);
    } else {
      [[1.1, '#4d6b2e', 0.05], [1.05, '#4a332c', 0.05], [0.99, '#6d4a3e', 0.055], [0.8, '#7d5647', 0.06], [0.62, '#8d6350', 0.06], [0.45, '#7a5344', 0.07], [0.31, '#5d3e36', 0.06]].forEach(([radius, color, jag], i) => {
        ring(radius, jag, i < 3 ? 3 : i * 3 + 2);
        brush.fillStyle = color;
        brush.fill();
      });
      brush.lineCap = 'round';
      for (let i = 0; i < 150; i += 1) {
        const [angle, reach] = [some(0, TAU), Math.sqrt(some(0.09, 0.84))];
        const long = some(0.03, 0.12);
        brush.beginPath();
        brush.moveTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
        brush.lineTo(Math.cos(angle + some(-0.05, 0.05)) * (reach + long * 0.5), Math.sin(angle + some(-0.05, 0.05)) * (reach + long * 0.5));
        brush.lineTo(Math.cos(angle + some(-0.09, 0.09)) * (reach + long), Math.sin(angle + some(-0.09, 0.09)) * (reach + long));
        brush.strokeStyle = i % 3 ? 'rgba(48, 26, 26, .42)' : 'rgba(214, 160, 128, .3)';
        brush.lineWidth = some(0.004, 0.011);
        brush.stroke();
      }
      for (let i = 0; i < 90; i += 1) {
        const [angle, reach] = [some(0, TAU), Math.sqrt(some(0.12, 0.86))];
        const [x, y, r] = [Math.cos(angle) * reach, Math.sin(angle) * reach, some(0.009, 0.024)];
        brush.fillStyle = 'rgba(40, 22, 24, .5)';
        brush.beginPath();
        brush.ellipse(x, y + r * 0.3, r, r * 0.8, angle, 0, TAU);
        brush.fill();
        brush.fillStyle = pick(['#a4776155', '#b98a72', '#93685a'], i);
        brush.beginPath();
        brush.ellipse(x, y, r * 0.8, r * 0.62, angle, 0, TAU);
        brush.fill();
      }
    }
    const flows = [[0.35, 0.05, 0.7], [1.62, 0.062, 0.78], [2.75, 0.045, 0.62], [3.95, 0.058, 0.74], [5.2, 0.048, 0.66]];
    const layers = isGlow ? [[1.1, '#7a1c00'], [0.72, '#d0560a'], [0.36, '#ffb53a']] : [[1.62, '#3c2023'], [1.2, '#c8321c'], [0.86, '#ff6a1f'], [0.5, '#ffa62e'], [0.22, '#ffe38a']];
    layers.forEach(([wide, color], k) => {
      flows.forEach(([angle, thick, long], i) => stream(angle, thick * wide, long - k * 0.02, color, 12 + i * 7));
      ring(isGlow ? [0.225, 0.2, 0.172][k] : [0.262, 0.232, 0.212, 0.19, 0.168][k], 0.05, 9);
      brush.fillStyle = color;
      brush.fill();
    });
  });
}
function drapeOf(ground, sun) {
  const cells = isSmall ? 72 : 96;
  const [cx, cy] = ground.hole.cup;
  const sheet = new THREE.PlaneGeometry(LAVA * 2, LAVA * 2, cells, cells);
  const { position, uv } = sheet.attributes;
  const normal = [];
  const tones = [];
  for (let i = 0; i < position.count; i += 1) {
    let [x, y] = [position.getX(i), position.getY(i)];
    const away = Math.hypot(x, y);
    if (away > 1e-6 && away < CUP + 0.034) {
      const reach = Math.max(CUP + 0.006, away);
      [x, y] = [(x / away) * reach, (y / away) * reach];
      uv.setXY(i, x / (LAVA * 2) + 0.5, y / (LAVA * 2) + 0.5);
    }
    position.setXYZ(i, x + cx, y + cy, ground.height(x + cx, y + cy) + 0.0025);
    const [sx, sy] = ground.slope(x + cx, y + cy);
    const long = Math.hypot(sx, sy, 1);
    normal.push(-sx / long, -sy / long, 1 / long);
    const tone = 1.04 + Math.min(0.32, Math.max(-0.42, -(sx * sun[0] + sy * sun[1]) * 0.62));
    tones.push(tone, tone, tone);
  }
  sheet.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  sheet.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const index = [...sheet.index.array];
  const kept = [];
  for (let i = 0; i < index.length; i += 3) {
    const some = [index[i], index[i + 1], index[i + 2]];
    if (some.some((k) => Math.hypot(position.getX(k) - cx, position.getY(k) - cy) > CUP + 0.02)) kept.push(...some);
  }
  sheet.setIndex(kept);
  return sheet;
}


const VIEWS = {
  hill: { turn: 1.24, tilts: [0.44, 0.66] },
  corner: { turn: 1.28, tilts: [0.4, 0.6] },
  mill: { turn: 0.88, tilts: [0.52, 0.68] },
  garden: { turn: 1.26, tilts: [0.4, 0.62] },
  bridge: { turn: 1.14, tilts: [0.42, 0.68] },
  loop: { turn: 0, tilts: [0.5, 0.66] },
  sand: { turn: 1.2, tilts: [0.4, 0.62] },
  wheel: { turn: 1.26, tilts: [0.44, 0.6] },
  volcano: { turn: 1.18, tilts: [0.44, 0.66] },
  train: { turn: 1.12, tilts: [0.46, 0.66] },
  pipes: { turn: 1.02, tilts: [0.42, 0.64] },
  heart: { turn: 0, tilts: [0.36, 0.5] },
};

export default {
  soil: 'garden',
  turf: { brick: '#4fae54', stone: '#46a866', log: '#5bb050', rock: '#5aa84c', rose: '#4fb468' },
  views: VIEWS,
  path: slabs,
  near(put, {
    find, beside, taken, some, index, turn, middle, hole,
  }) {
    if (hole.id === 'sand') {
      furnish(put);
      taken.push(...BEACH.taken);
    }
    if (hole.id === 'heart') [[-1.36, -1.62], [1.4, -1.1]].forEach(([x, y], k) => {
      heartBed(put, [x, y, LAWN], 0.52, k);
      taken.push([x, y, 0.62]);
    });
    find(0.17, (x, y) => lamp(put, [x, y], 1.2), { close: 0.5, tall: 1.3 });
    find(0.52, (x, y) => bench(put, [x, y], turn + (x > middle[0] ? -0.35 : 0.35)), { close: 0.7, tall: 0.6 });
    [0, 1, 2].forEach((k) => find(0.23, (x, y) => {
      bed(put, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 2.4) * 0.066 * Math.sqrt(i), y + Math.sin(i * 2.4) * 0.066 * Math.sqrt(i)]), index * 5 + k * 9, [['#f47f6a', '#f9d7b9'], ['#ffd23f', '#ff9d4a'], ['#ffffff', '#f6bf8f']][(k + index) % 3]);
    }, { close: 0.5, tall: 0.2 }));
    for (let i = 0; i < 9; i += 1) {
      const size = some(0.15, 0.29);
      const kind = pick(['box', 'lime', 'bloom', 'box'], i + index);
      find(size * 1.34, (x, y) => shrub(put, [x, y, LAWN], size, i + index, LEAVES[kind], { count: Math.round(size * 260), size: 0.09, flowers: i % 2 ? undefined : { count: 7, colors: [pick(petalColors, i + index), '#ffffff'], size: 0.042 } }), { close: 0.7, tall: size * 1.8 });
    }
    [0, 1].forEach((k) => find(0.16, (x, y) => {
      gnomeHat(put, [x, y, LAWN], pick(['#e76952', '#ff9340', '#8a63d6'], index + k), 1);
      gnomeHat(put, [...beside(x, y, 0.12, -0.07), LAWN], pick(['#e76952', '#ff9340', '#8a63d6'], index + k), 0.58);
    }, { close: 0.4, tall: 0.2 }));
    find(0.17, (x, y) => heartStone(put, [x, y], 1, '#e8bc96', turn + some(-0.3, 0.3)), { close: 0.4 });
    for (let i = 0; i < 4; i += 1) find(0.15, (x, y) => {
      rock(put, [x, y, LAWN], some(0.1, 0.15), i + index);
      rock(put, [...beside(x, y, 0.14, -0.02), LAWN], 0.06, i + 2);
    }, { close: 0.6, tall: 0.1 });
  },
  big(put, [x, y], size, seed, { some }) {
    if (seed % 4 === 3) cypress(put, [x, y], some(1.3, 1.9), seed);
    else tree(put, [x, y], size, seed, LEAVES[pick(['tree', 'lime', 'bloom', 'tree'], seed)], seed % 5 === 1 ? '#f0384f' : undefined);
  },
  bush(put, [x, y], size, seed) {
    shrub(put, [x, y, LAWN], size, seed, LEAVES[pick(['lime', 'bloom', 'box'], seed)], { count: Math.round(size * 230), size: 0.1 });
  },
  afar(put, { find, turn }) {
    find(0.14, (x, y) => lamp(put, [x, y]), { from: 5, to: 7, low: -1.4, high: 1.6, tall: 1.3, isSeen: true });
    find(0.5, (x, y) => bench(put, [x, y], turn + 0.12), { from: -7, to: -4.6, low: -1, high: 1.4, tall: 0.6, isSeen: true });
  },
  litter(put, [x, y, z], kind, i, { some, isFree }) {
    if (kind < 0.62) tuft(put, [x, y, z], i, some(0.08, 0.14), 6);
    else if (kind < 0.93) {
      const color = kind < 0.76 ? '#ffffff' : pick(petalColors, i);
      const group = 1 + Math.floor(some(0, 2.6));
      for (let k = 0; k < group; k += 1) {
        const [px, py] = [x + some(-0.08, 0.08), y + some(-0.08, 0.08)];
        if (isFree(px, py, 0.05)) daisy(put, [px, py, z], i * 3 + k, { color, size: some(0.036, 0.052), tall: some(0.05, 0.1), heart: color === '#ffd23f' ? '#e08a1e' : undefined });
      }
    } else rock(put, [x, y, z - 0.01], some(0.05, 0.1), i);
  },
  edge(put, [x, y], i, { some }) {
    if (i % 3 || some() < 0.5) return;
    tuft(put, [x, y, LAWN], i, some(0.06, 0.1), 4);
  },
  more({
    stage, kit, root, ground, calm, sun, puffs, soil,
  }) {
    const { hole } = ground;
    if (hole.id === 'bridge') {
      kit.part(root, (put) => [[-1.18, 0.42, 0.14, '#f8cba3'], [-0.82, 0.52, 0.1], [-1.24, -0.4, 0.11], [1.2, -0.46, 0.14, '#fef7f1'], [0.86, -0.56, 0.1], [1.26, 0.5, 0.12], [0.95, 0.3, 0.08]].forEach(([x, y, size, bloom], i) => lily(put, [x, y, SURF], size, i, bloom)));
      [[-0.92, -0.1], [1.02, 0.02]].forEach(([x, y], i) => {
        const swim = kit.group(root, { at: [x, y, SURF] });
        kit.part(swim, duck);
        calm.push((_, time) => {
          const turn = time * 0.24 + i * 2.2;
          swim.position.set(x + Math.cos(turn) * 0.13, y + Math.sin(turn) * 0.24, SURF - 0.006 + Math.sin(time * 1.7 + i) * 0.008);
          swim.rotation.set(Math.sin(time * 1.4 + i) * 0.05, Math.cos(time * 1.7 + i) * 0.04, turn + HALF);
        });
      });
    }
    if (hole.id === 'sand') {
      stage.add(fillOf(shoreOf(), 0.9, (away) => { const tone = 0.84 + 0.18 * smooth(clamp(away / 0.2)); return [tone, tone, tone]; }, (away) => LAWN + 0.004 + 0.012 * smooth(clamp(away / 0.2))), soil('sand'), { parent: root, casts: false });
    }
    if (hole.id !== 'volcano') return;
    const [map, emissiveMap] = [false, true].map((isGlow) => stage.painting(`golf lava ${isGlow}`, () => paintLava(isGlow)));
    stage.add(drapeOf(ground, sun), stage.keep(new THREE.MeshLambertMaterial({
      map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0.55, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    })), { parent: root, at: [0, 0, 0], casts: false });
    calm.push(puffs(root, () => [hole.cup[0] + 0.04, hole.cup[1] + 0.05, ground.cup[2] + 0.08], { count: 4, size: 0.055, high: 0.62, pace: 0.22 }));
    kit.part(root, (put) => ground.lane.spots.forEach((spot, i) => {
      if (i % 9 !== 4 || spot.y < -0.1) return;
      const reach = 0.3;
      rock(put, [spot.x + spot.nx * reach, spot.y + spot.ny * reach, LAWN], 0.13 + (i % 4) * 0.02, i, '#6c5658');
      rock(put, [spot.x + spot.nx * (reach + 0.1) + 0.1, spot.y + spot.ny * (reach + 0.1), LAWN], 0.08, i + 3, '#7d6462');
    }));
  },
};
