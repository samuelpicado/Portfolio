import {
  box, chaos, drum, HALF, orb, skinsOf,
} from '../base/model-parts.js';
import { heartOf, pick, shiny, stone, wood } from '../base/model-trinkets.js';
import { clamp, createKit, smooth } from '../base/model-kit.js';
import { drawHeart, TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { FINE } from '../../comun/sharpness.js';
import {
  CUP, edgeOf, isInside, layGround, tracePath,
} from './golf-ground.js';
import {
  CURB, curbGrain, curbOf, createGrass, fillOf, GAP, LAWN, rimOf, turfOf,
} from './golf-grass.js';
import {
  bed, bench, cypress, gnomeHat, heartStone, lamp, LEAVES, petalColors, rock, scatter, shrub, slabs, tree, tuft,
} from './golf-garden.js';
import {
  BLOCKS, bumperOf, duck, lily, planks, ROUNDS,
} from './golf-props.js';
import { railOf, rideOf, waterOf } from './golf-rides.js';
import { createCup, createFlag } from './golf-tools.js';

const SURF = -0.062;
const TURF = { brick: '#4fae54', stone: '#46a866', log: '#5bb050', rock: '#5aa84c', rose: '#4fb468' };
const TILTS = {
  mill: [0.52, 0.66], loop: [0.5, 0.64], pipes: [0.42, 0.56], train: [0.46, 0.6], wheel: [0.44, 0.58],
};
const isSmall = FINE <= 2048;

function paintSign({ name, par }, number) {
  return blank(768, 512, (brush) => {
    brush.fillStyle = '#fff4e3';
    brush.fillRect(0, 0, 768, 512);
    const some = chaos(number * 3);
    for (let i = 0; i < 60; i += 1) {
      brush.fillStyle = `rgba(178, 122, 70, ${some(0.02, 0.07)})`;
      brush.fillRect(0, some(0, 512), 768, some(1, 5));
    }
    brush.strokeStyle = '#e8508e';
    brush.lineWidth = 12;
    brush.beginPath();
    brush.roundRect(24, 24, 720, 464, 40);
    brush.stroke();
    drawHeart(brush, 178, 262, 276, '#ef3f82');
    brush.fillStyle = '#fff8f2';
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = '700 142px Bricolage, sans-serif';
    brush.fillText(number, 178, 248);
    brush.fillStyle = '#5a2340';
    brush.textAlign = 'left';
    let size = 84;
    do {
      size -= 2;
      brush.font = `700 ${size}px Bricolage, sans-serif`;
    } while (brush.measureText(name).width > 374 && size > 40);
    brush.fillText(name, 346, 210);
    brush.font = '600 66px Bricolage, sans-serif';
    brush.fillStyle = '#b8487c';
    brush.fillText(`Par ${par}`, 346, 312);
  });
}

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
function drapeOf(ground) {
  const cells = isSmall ? 72 : 96;
  const [cx, cy] = ground.hole.cup;
  const sheet = new THREE.PlaneGeometry(LAVA * 2, LAVA * 2, cells, cells);
  const { position, uv } = sheet.attributes;
  const normal = [];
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
  }
  sheet.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  const index = [...sheet.index.array];
  const kept = [];
  for (let i = 0; i < index.length; i += 3) {
    const some = [index[i], index[i + 1], index[i + 2]];
    if (some.some((k) => Math.hypot(position.getX(k) - cx, position.getY(k) - cy) > CUP + 0.02)) kept.push(...some);
  }
  sheet.setIndex(kept);
  return sheet;
}

export function createCourse(stage, { isUpright = false } = {}) {
  const grass = createGrass(stage);
  const tide = { value: 0 };
  const skins = skinsOf(stage);
  const laid = [];
  const vapor = stage.keep(new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0.24 }));

  function puffs(parent, spotAt, { count = 5, size = 0.075, high = 0.75, pace = 0.32 } = {}) {
    const ball = new THREE.SphereGeometry(1, 16, 12);
    const list = Array.from({ length: count }, (_, i) => {
      const mesh = new THREE.Mesh(ball, vapor);
      mesh.userData.at = i / count;
      mesh.renderOrder = 7;
      parent.add(mesh);
      return mesh;
    });
    return (passed) => list.forEach((mesh, i) => {
      const { userData } = mesh;
      userData.at += passed * pace;
      if (userData.at >= 1 || !userData.from) {
        userData.at %= 1;
        userData.from = spotAt();
      }
      const part = userData.at;
      const [x, y, z] = userData.from;
      mesh.position.set(x + Math.sin(i * 2 + part * 4) * 0.05 + part * 0.12, y + part * 0.08, z + part * high);
      mesh.scale.setScalar(size * (0.35 + part * 1.1) * Math.sin(Math.min(1, (1 - part) * 2.6) * HALF));
    });
  }

  function dress(put, ground, index, slot) {
    const some = chaos(index * 53 + 19);
    const { hole, lane: { spots } } = ground;
    const { left, right } = spots.reduce((all, { x }) => ({ left: Math.min(all.left, x), right: Math.max(all.right, x) }), { left: 9, right: -9 });
    const taken = [];
    const far = hole.movers?.find(({ kind }) => kind === 'train');
    const isClear = (x, y, room) => !isInside(spots, x, y) && edgeOf(spots, x, y) > CURB.wide + room + 0.03 && taken.every(([tx, ty, reach]) => Math.hypot(tx - x, ty - y) > reach + room) && (!far || Math.abs(y - far.y) > 0.36 + room || Math.abs(x) > 3.3);
    const hides = (x, y, wide, tall) => [0.25, 0.5, 0.75, 1].some((part) => [-wide, 0, wide].some((dx) => isInside(spots, x + dx, y + wide + tall * 0.7 * part)));
    const find = (room, act, { from = -2.05, to = 2.05, low = -3.3, high = 3.5, tall = 0, close = 9 } = {}) => {
      for (let i = 0; i < 90; i += 1) {
        const [x, y] = [some(from, to), some(low, high)];
        if (!isClear(x, y, room) || edgeOf(spots, x, y) > close + room || (tall && hides(x, y, room, tall))) continue;
        taken.push([x, y, room]);
        act(x, y);
        return true;
      }
      return false;
    };

    const [tx, ty] = hole.tee;
    const beside = [1, -1].map((side) => {
      let x = tx;
      while (Math.abs(x - tx) < 3 && !(edgeOf(spots, x, ty + 0.1) > 0.49 && !isInside(spots, x, ty + 0.1))) x += side * 0.05;
      return x;
    });
    const nearest = Math.abs(beside[0] - tx) <= Math.abs(beside[1] - tx) + 0.2 ? beside[0] : beside[1];
    const isOut = isUpright && Math.abs(nearest) + 0.3 > Math.max(right, -left) + 0.3;
    const signX = isOut ? clamp(tx > 0.2 ? left + 0.4 : right - 0.4, -1.3, 1.3) : nearest;
    const signY = isOut ? Math.min(...spots.map(({ y }) => y)) - 0.52 : ty + 0.1;
    taken.push([signX, signY, 0.36]);
    const wide = [[left - 0.65, -1.7], [-3.4, -1.5], [-5, -0.9], [-8, -0.4]];
    const away = [[right + 0.6, 1.5], [3.3, 1.1], [5, 0.2], [8, -0.4]];
    const stones = [wide, away].flatMap((line) => {
      const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)));
      const count = Math.round(curve.getLength() / 0.4);
      return Array.from({ length: count }, (_, i) => curve.getPointAt(i / count)).map(({ x, y }, i) => [x + some(-0.03, 0.03), y + (i % 2 ? 0.07 : -0.07), some(0.14, 0.18)]);
    }).filter(([x, y]) => isClear(x, y, 0.15));
    slabs(put, stones, index);
    taken.push(...stones.map(([x, y]) => [x, y, 0.16]));
    if (far) for (let x = -far.reach - 1.4; x <= far.reach + 1.4; x += 0.2) taken.push([x, far.y, 0.24]);

    find(0.17, (x, y) => lamp(put, [x, y], 1.2), { close: 0.5 });
    find(0.5, (x, y) => bench(put, [x, y], x > 0 ? -0.5 : 0.5), { close: 0.7, low: 0, tall: 0.5 });
    [0, 1, 2].forEach((k) => find(0.23, (x, y) => {
      bed(put, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 2.4) * 0.066 * Math.sqrt(i), y + Math.sin(i * 2.4) * 0.066 * Math.sqrt(i)]), i3(index, k), [['#ff5f9c', '#ffb3d1'], ['#ffd23f', '#ff9d4a'], ['#ffffff', '#ff86b8']][(k + index) % 3]);
    }, { close: 0.5, tall: 0.2 }));
    for (let i = 0; i < 9; i += 1) {
      const size = some(0.15, 0.29);
      const kind = pick(['box', 'lime', 'bloom', 'box'], i + index);
      find(size * 1.34, (x, y) => shrub(put, [x, y, LAWN], size, i + index, LEAVES[kind], { count: Math.round(size * 260), size: 0.09, flowers: i % 2 ? undefined : { count: 7, colors: [pick(petalColors, i + index), '#ffffff'], size: 0.042 } }), { close: 0.7, tall: size });
    }
    [0, 1].forEach((k) => find(0.16, (x, y) => {
      gnomeHat(put, [x, y, LAWN], pick(['#ef4a7b', '#ff9340', '#8a63d6'], index + k), 1);
      gnomeHat(put, [x + 0.12, y - 0.07, LAWN], pick(['#ef4a7b', '#ff9340', '#8a63d6'], index + k), 0.58);
    }, { close: 0.4, tall: 0.1 }));
    find(0.17, (x, y) => heartStone(put, [x, y], 1, '#ef8fb1', some(-0.3, 0.3)), { close: 0.4 });
    for (let i = 0; i < 4; i += 1) find(0.15, (x, y) => {
      rock(put, [x, y, LAWN], some(0.1, 0.15), i + index);
      rock(put, [x + 0.13, y - 0.05, LAWN], 0.06, i + 2);
    }, { close: 0.6, tall: 0.1 });

    const grove = (from, to, count, seed) => {
      for (let i = 0; i < count; i += 1) {
        const size = some(0.72, 1.12);
        find(0.62 * size, (x, y) => {
          if ((i + seed) % 4 === 3) cypress(put, [x, y], some(1.3, 1.9), i + seed);
          else tree(put, [x, y], size, i + seed, LEAVES[pick(['tree', 'lime', 'bloom', 'tree'], i + seed)], (i + seed) % 5 === 1 ? '#f0384f' : undefined);
        }, { from, to, low: -3.4, high: 4, tall: 1.5 * size });
      }
    };
    grove(-7.6, -2.6, 5, index);
    grove(2.6, 7.6, 5, index + 3);
    [[-7.6, -2.3], [2.3, 7.6]].forEach(([from, to], k) => {
      for (let i = 0; i < 6; i += 1) {
        const size = some(0.2, 0.36);
        find(size, (x, y) => shrub(put, [x, y, LAWN], size, i + k, LEAVES[pick(['lime', 'bloom', 'box'], i + index)], { count: Math.round(size * 230), size: 0.1 }), { from, to, low: -3.6, high: 4, tall: size });
      }
    });
    find(0.14, (x, y) => lamp(put, [x, y]), { from: 6.6, to: 9, low: -1.4, high: 1 });
    find(0.5, (x, y) => bench(put, [x, y], 0.12), { from: 6.4, to: 9, low: 0, high: 1.4 });
    const part = isSmall ? 0.6 : 1;
    scatter(ground, put, index + 1, taken, { many: Math.round(150 * part), from: [-2.5, -3.7], to: [2.5, 3.9] });
    [[-8, -2.5], [2.5, 8]].forEach(([from, to], k) => scatter(ground, put, index * 3 + k + 40, taken, { many: Math.round(120 * part), from: [from, -3.8], to: [to, 4.1] }));
    spots.forEach((spot, i) => {
      if (i % 3 || some() < 0.5) return;
      const [x, y] = [spot.x + spot.nx * (CURB.wide + 0.025), spot.y + spot.ny * (CURB.wide + 0.025)];
      if (edgeOf(spots, x, y) > CURB.wide && (!far || Math.abs(y - far.y) > 0.3)) tuft(put, [x, y, LAWN], i + slot, some(0.06, 0.1), 4);
    });
    return { signX, signY };
  }
  const i3 = (index, k) => index * 5 + k * 9;

  function features(kit, root, ground, updates, calm) {
    const { hole } = ground;
    const pits = [[...hole.cup, 0.15, 0.15]];
    const ctx = { kit, root, ground, updates };
    const pools = hole.pool ? [tracePath(hole.pool)] : ground.waters.filter(({ round }) => !round);
    pools.forEach((pool) => {
      const { geometry, material } = waterOf(stage, pool, tide);
      stage.add(geometry, material, { parent: root, at: [0, 0, SURF], casts: false });
      kit.part(root, (put) => put(rimOf(ground, pool, { skip: (x) => hole.pool && Math.abs(x) < 0.46, wide: 0.1 }), '#ffffff', [0, 0, hole.pool ? -0.002 : 0], stone));
      const [xs, ys] = [pool.spots.map(({ x }) => x), pool.spots.map(({ y }) => y)];
      const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      pits.push([(left + right) / 2, (low + high) / 2, (right - left) / 2 - 0.004, (high - low) / 2 - 0.004]);
      if (!hole.pool) return;
      kit.part(root, (put) => {
        planks(put, ground, 0.46, -1.2, 1.16);
        [-0.36, 0.36].forEach((x) => [-0.45, 0, 0.42].forEach((y) => put(drum(0.04, 0.04, 0.4, 12, 0.006), '#80522f', [x, y, ground.height(0, y) - 0.25], wood)));
        [[-1.18, 0.42, 0.14, '#ff9cc4'], [-0.82, 0.52, 0.1], [-1.24, -0.4, 0.11], [1.2, -0.46, 0.14, '#fff0f6'], [0.86, -0.56, 0.1], [1.26, 0.5, 0.12], [0.95, 0.3, 0.08]].forEach(([x, y, size, bloom], i) => lily(put, [x, y, SURF], size, i, bloom));
      });
      [[-0.92, -0.1], [1.02, 0.02]].forEach(([x, y], i) => {
        const swim = kit.group(root, { at: [x, y, SURF] });
        kit.part(swim, duck);
        calm.push((_, time) => {
          const turn = time * 0.24 + i * 2.2;
          swim.position.set(x + Math.cos(turn) * 0.13, y + Math.sin(turn) * 0.24, SURF - 0.006 + Math.sin(time * 1.7 + i) * 0.008);
          swim.rotation.set(Math.sin(time * 1.4 + i) * 0.05, Math.cos(time * 1.7 + i) * 0.04, turn + HALF);
        });
      });
    });
    const sandSkin = ground.sands.length ? grass.sandSkin() : undefined;
    ground.sands.forEach((sand) => {
      stage.add(fillOf(sand, 0.9, (away) => { const tone = 0.7 + 0.3 * smooth(clamp(away / 0.14)); return [tone, tone * 0.985, tone * 0.95]; }), sandSkin, { parent: root, at: [0, 0, 0.0045], casts: false });
      kit.part(root, (put) => {
        const some = chaos(Math.round(sand.spots[0].x * 90 + 99));
        sand.spots.forEach((spot, i) => { if (i % 2 === 0) put(orb(0.011, 8), pick(['#d8bd86', '#c7a86c', '#efdcae'], i), [spot.x + some(-0.02, 0.012), spot.y + some(-0.012, 0.012), 0.003], { size: [some(0.7, 1.6), some(0.7, 1.6), 0.5], ...stone }); });
      });
    });
    ground.blocks.forEach((block, i) => { if (BLOCKS[block.kind]) kit.part(root, (put) => BLOCKS[block.kind](put, block, { seed: i + 1 })); });
    const bumpers = ground.rounds.map((round) => {
      if (round.look && ROUNDS[round.look]) kit.part(root, (put) => ROUNDS[round.look](put, round));
      return round.kick ? bumperOf(kit, root, round) : undefined;
    });
    ground.rails.forEach((rail, i) => railOf(ctx, rail, hole.rails[i]));
    const rides = ground.movers.map((mover) => rideOf(ctx, mover));
    rides.forEach((ride) => { if (ride?.smoke) calm.push(puffs(root, ride.smoke, { count: 5, size: 0.06, high: 0.5 })); });
    if (hole.id === 'volcano') {
      const [map, emissiveMap] = [false, true].map((isGlow) => stage.painting(`golf lava ${isGlow}`, () => paintLava(isGlow)));
      stage.add(drapeOf(ground), stage.keep(new THREE.MeshLambertMaterial({
        map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0.55, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })), { parent: root, at: [0, 0, 0], casts: false });
      calm.push(puffs(root, () => [hole.cup[0] + 0.04, hole.cup[1] + 0.05, ground.cup[2] + 0.08], { count: 4, size: 0.055, high: 0.62, pace: 0.22 }));
      kit.part(root, (put) => ground.lane.spots.forEach((spot, i) => {
        if (i % 9 !== 4 || spot.y < -0.1) return;
        const reach = 0.3;
        rock(put, [spot.x + spot.nx * reach, spot.y + spot.ny * reach, LAWN], 0.13 + (i % 4) * 0.02, i, '#6c5658');
        rock(put, [spot.x + spot.nx * (reach + 0.1) + 0.1, spot.y + spot.ny * (reach + 0.1), LAWN], 0.08, i + 3, '#7d6462');
      }));
    }
    return { pits, bumpers };
  }

  function lay(index, slot, hole) {
    const kit = createKit(stage, undefined, skins);
    const ground = layGround(hole);
    const group = new THREE.Group();
    group.position.x = slot * GAP;
    stage.world.add(group);
    const root = kit.group(group);
    const [updates, calm] = [[], []];
    const { spots } = ground.lane;
    const deck = hole.pool && ((x, y) => (Math.abs(x) < 0.45 && y > -1.19 && y < 1.15) || (Math.abs(x) < 1.62 && y > -0.86 && y < 0.82));
    const [tx, ty] = hole.tee;
    const jobs = [
      () => stage.add(turfOf(ground, { tint: TURF[hole.coat], skip: deck || undefined }), grass.turfSkin(hole.cup), { parent: root, casts: hole.id === 'volcano' || hole.id === 'hill' }),
    ];
    let own = {};
    jobs.push(() => {
      const train = hole.movers?.find(({ kind }) => kind === 'train');
      kit.part(root, (put) => curbOf(ground, hole.coat, train ? { skip: (x, y) => Math.abs(y - train.y) < 0.215 } : {}).forEach((curb) => put(curb, '#ffffff', [0, 0, 0], { grain: curbGrain(hole.coat) })));
      kit.part(root, (put) => {
        put(box(0.44, 0.3, 0.006, 0.05, 0.002), '#f7f3ea', [tx, ty, ground.height(tx, ty) + 0.0005], { grain: 'felt' });
        put(box(0.405, 0.265, 0.006, 0.04, 0.002), '#2f7f4c', [tx, ty, ground.height(tx, ty) + 0.0014], { grain: 'felt' });
        put(heartOf(0.075, 0.003, 0.001), '#ffd3e4', [tx, ty + 0.0, ground.height(tx, ty) + 0.0046]);
      });
      own = features(kit, root, ground, updates, calm);
    });
    jobs.push(() => createCup(kit, root, ground.cup));
    const flagOf = () => createFlag(kit, root, ground.cup, slot + 1);
    let flag;
    jobs.push(() => { flag = flagOf(); });
    let sign;
    jobs.push(() => kit.part(root, (put) => { sign = dress(put, ground, index, slot); }));
    jobs.push(() => {
      const board = kit.group(root, { at: [sign.signX, sign.signY, 0.34], turn: [0.62, 0, 0] });
      kit.part(root, (put) => {
        [-0.2, 0.2].forEach((dx) => {
          put(box(0.05, 0.05, 0.36, 0.008, 0.007), '#9a6239', [sign.signX + dx, sign.signY + 0.045, 0.14], wood);
        });
      });
      kit.part(board, (put) => {
        put(box(0.6, 0.405, 0.03, 0.03, 0.01), '#b0743f', [0, 0, -0.018], wood);
        [-0.276, 0.276].forEach((x) => [-0.178, 0.178].forEach((y) => put(orb(0.012, 10), '#ff6fa6', [x, y, 0], { size: [1, 1, 0.6], ...shiny })));
      });
      kit.decal(board, kit.print(paintSign(hole, slot + 1)), [0.55, 0.367], { at: [0, 0, 0.0012] });
    });
    jobs.push(() => kit.jobs());
    const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
    const [left, right, low, high] = [Math.min(...xs) - 0.34, Math.max(...xs) + 0.34, Math.min(...ys) - 0.44, Math.max(...ys) + 0.3];
    const made = {
      index, slot, hole, ground, group, jobs,
      frame: { size: [right - left, high - low, 0.1], at: [slot * GAP + (left + right) / 2, (low + high) / 2], tilts: TILTS[hole.id] ?? [0.36, 0.5] },
      get flag() { return flag; },
      get bumpers() { return own.bumpers ?? []; },
      get pits() { return (own.pits ?? []).map(([x, y, w, h]) => [x + slot * GAP, y, w, h]); },
      update(time) { updates.forEach((act) => act(time)); },
      drift(passed, time) {
        tide.value = time;
        calm.forEach((act) => act(passed, time));
        flag?.step(passed, time);
      },
      drop() {
        laid.splice(laid.indexOf(made), 1);
        stage.release(group);
      },
    };
    laid.push(made);
    return made;
  }

  return {
    lay,
    settle(slot, other = slot) {
      grass.move(slot);
      grass.setPits(laid.filter((some) => some.slot === slot || some.slot === other).flatMap(({ pits }) => pits).map(([x, y, w, h]) => [x - slot * GAP, y, w, h]));
    },
  };
}
