import {
  box, chaos, drum, HALF, orb, skinsOf,
} from '../base/model-parts.js';
import { heartOf, shiny, stone, wood } from '../base/model-trinkets.js';
import { clamp, createKit } from '../base/model-kit.js';
import { drawHeart, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { FINE } from '../../comun/sharpness.js';
import {
  edgeOf, isInside, layGround, tracePath,
} from './golf-ground.js';
import {
  arrowsOf, bunkerOf, CURB, curbGrain, curbOf, createGrass, GAP, LAWN, lipOf, rimOf, turfOf, walkOf,
} from './golf-grass.js';
import {
  BLOCKS, boundsOf, bumperOf, deckOf, planks, rampOf, ROUNDS,
} from './golf-props.js';
import { railOf, rideOf } from './golf-rides.js';
import { iceOf, streamOf, waterOf } from './golf-waters.js';
import { MAPS } from './golf-holes.js';
import { createCup, createFlag } from './golf-tools.js';

const SURF = -0.062;
const SIGN = { wide: 0.8, tall: 0.5 };
const isSmall = FINE <= 2048;
const PAINT = { boards: ['#fff6e8', '#fdeedb', '#fff3e2', '#fbead5'], seam: '150, 98, 54', line: '#e06c58', ink: '#4f362e', heart: '#dc4854', par: '#a4424a', post: '#9a6239', back: '#b0743f', knob: '#f58c79' };
const USUAL = { turn: 1.2, tilts: [0.42, 0.62] };
const SCENES = Object.fromEntries(MAPS.map((map) => [map, () => import(`./mapas/${map}-scene.js`)]));
const ready = new Map();
export async function readyScenes(maps) {
  await Promise.all([...new Set(maps)].map(async (map) => ready.set(map, (await SCENES[map]()).default)));
}

function paintSign({ name, par }, number, paint) {
  return blank(1024, 640, (brush) => {
    const some = chaos(number * 3);
    paint.boards.forEach((color, i) => {
      brush.fillStyle = color;
      brush.fillRect(0, i * 160, 1024, 160);
      brush.fillStyle = `rgba(${paint.seam}, .3)`;
      brush.fillRect(0, i * 160 - 2, 1024, 4);
    });
    for (let i = 0; i < 90; i += 1) {
      brush.fillStyle = `rgba(${paint.seam}, ${some(0.02, 0.08)})`;
      brush.fillRect(some(-200, 500), some(0, 640), some(300, 900), some(1, 5));
    }
    brush.strokeStyle = paint.line;
    brush.lineWidth = 18;
    brush.beginPath();
    brush.roundRect(26, 26, 972, 588, 54);
    brush.stroke();
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillStyle = paint.ink;
    let size = 214;
    do {
      size -= 4;
      brush.font = `700 ${size}px Bricolage, sans-serif`;
    } while (size > 60 && brush.measureText(name).width > 872);
    brush.fillText(name, 512, 214);
    drawHeart(brush, 262, 446, 282, paint.heart);
    brush.fillStyle = '#fff8f2';
    brush.font = '700 150px Bricolage, sans-serif';
    brush.fillText(number, 262, 432);
    brush.fillStyle = paint.par;
    brush.font = '700 176px Bricolage, sans-serif';
    brush.fillText(`Par ${par}`, 672, 440);
  });
}
function standOf({ hole, lane: { spots } }, turn, isUpright) {
  const [tx, ty] = hole.tee;
  const reach = (SIGN.wide / 2) * Math.abs(Math.cos(turn)) + 0.15 * Math.abs(Math.sin(turn)) + CURB.wide + 0.06;
  const [left, right] = [Math.min(...spots.map(({ x }) => x)), Math.max(...spots.map(({ x }) => x))];
  const beside = [1, -1].map((side) => {
    let x = tx;
    while (Math.abs(x - tx) < 4 && (isInside(spots, x, ty + 0.1) || edgeOf(spots, x, ty + 0.1) < reach)) x += side * 0.05;
    return x;
  });
  const isTurned = Math.abs(turn) > 0.5;
  const nearest = isTurned || Math.abs(beside[0] - tx) > Math.abs(beside[1] - tx) + 0.2 ? beside[1] : beside[0];
  if (hole.stand) return hole.stand;
  const beyond = isUpright ? beside.filter((x) => Math.abs(x) + SIGN.wide / 2 < Math.max(1.92, right, -left)) : [nearest];
  if (beyond.length && !(isUpright && hole.id === 'sand')) return [beyond.includes(nearest) ? nearest : beyond[0], ty + 0.1];
  return [clamp(tx > 0.2 ? left + 0.5 : right - 0.5, -1.3, 1.3), Math.min(...spots.map(({ y }) => y)) - 0.56];
}

const turfColor = ({ turf }, { coat, id }) => (typeof turf === 'string' ? turf : turf[id] ?? turf[coat]);
const viewOf = ({ views = {} }, { id }) => views[id] ?? USUAL;
const crossingsOf = ({ movers = [], crossing }) => [...movers.filter(({ kind }) => kind === 'train').map(({ y }) => [y - 0.215, y + 0.215]), ...(crossing ? [crossing] : [])];
function paintGlow() {
  return blank(256, 256, (brush) => {
    const soft = brush.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 1], [0.12, 0.72], [0.3, 0.34], [0.55, 0.11], [0.8, 0.025], [1, 0]].forEach(([stop, force]) => soft.addColorStop(stop, `rgb(${[0, 0, 0].map(() => Math.round(force * 255)).join(', ')})`));
    brush.fillStyle = '#000000';
    brush.fillRect(0, 0, 256, 256);
    brush.fillStyle = soft;
    brush.fillRect(0, 0, 256, 256);
  });
}

export function createCourse(stage, { isUpright = false } = {}) {
  const grass = createGrass(stage);
  const tide = { value: 0 };
  const wardrobe = new Map();
  let shimmer;
  const skinsFor = (gleam = 1) => {
    if (!wardrobe.has(gleam)) wardrobe.set(gleam, skinsOf(stage, gleam));
    return wardrobe.get(gleam);
  };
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

  function dress(put, ground, index, slot, { turn, stand: [signX, signY], middle, seenAs, shore }, scene, glow) {
    const some = chaos(index * 53 + 19);
    const { hole, lane: { spots } } = ground;
    const { left, right } = spots.reduce((all, { x }) => ({ left: Math.min(all.left, x), right: Math.max(all.right, x) }), { left: 9, right: -9 });
    const taken = [[signX, signY, 0.4]];
    const beside = (x, y, u, v) => [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
    const ways = crossingsOf(hole);
    const isTurned = Math.abs(turn) > 0.5;
    const views = [...new Set([0, viewOf(scene, hole).turn])].map((angle) => [Math.cos(angle), Math.sin(angle)]);
    const isOff = (x, y, room) => ways.some(([low, high]) => y > low - room && y < high + room) || scene.isShut?.(...seenAs(x, y), room, tools);
    const isClear = (x, y, room) => !isInside(spots, x, y) && edgeOf(spots, x, y) > CURB.wide + room + 0.03 && taken.every(([tx, ty, reach]) => Math.hypot(tx - x, ty - y) > reach + room) && !isOff(x, y, room);
    const isFree = (x, y, room) => !isInside(spots, x, y) && edgeOf(spots, x, y) > CURB.wide + room && taken.every(([tx, ty, reach]) => Math.hypot(tx - x, ty - y) > reach + room) && !isOff(x, y, room);
    const hides = (x, y, wide, tall) => views.some(([c, s]) => [0.2, 0.4, 0.6, 0.8, 1].some((part) => [-1, -0.5, 0, 0.5, 1].some((side) => {
      const [across, along] = [side * wide * 0.9, wide * Math.sqrt(1 - side * side * 0.8) * 0.8 + tall * 0.76 * part];
      const [px, py] = [x + across * c - along * s, y + across * s + along * c];
      return isInside(spots, px, py) || Math.hypot(px - signX, py - signY) < 0.36;
    })));
    const find = (room, act, { from = -2.05, to = 2.05, low = -3.3, high = 3.5, tall = 0, close = 9, isSeen = false } = {}) => {
      for (let i = 0; i < 90; i += 1) {
        const [u, v] = [some(from, to), some(low, high)];
        const [x, y] = isSeen ? beside(...middle, u, v) : [u, v];
        if (!isClear(x, y, room) || edgeOf(spots, x, y) > close + room || (tall && hides(x, y, room, tall))) continue;
        taken.push([x, y, room]);
        act(x, y);
        return true;
      }
      return false;
    };
    const tools = {
      find, beside, taken, some, index, turn, middle, hole, ground, glow, isFree, isUpright, isSmall, left, right, shore,
    };

    if (scene.path) {
      const stones = [[[left - 0.65, -1.7], [-3.4, -1.5], [-5, -0.9], [-8, -0.4]], [[right + 0.6, 1.5], [3.3, 1.1], [5, 0.2], [8, -0.4]]].flatMap((line) => {
        const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)));
        const count = Math.round(curve.getLength() / 0.4);
        return Array.from({ length: count }, (_, i) => curve.getPointAt(i / count)).map(({ x, y }, i) => [x + some(-0.03, 0.03), y + (i % 2 ? 0.07 : -0.07), some(0.14, 0.18)]);
      }).filter(([x, y]) => isClear(x, y, 0.15));
      scene.path(put, stones, index);
      taken.push(...stones.map(([x, y]) => [x, y, 0.16]));
    }
    scene.near?.(put, tools);

    const { big = 1, bush = 1, litter = 1 } = scene.many ?? {};
    const zones = isUpright ? [[-2.4, 2.4, 3.2, 5.4, 3], [-2.4, 2.4, -4.8, -3, 0]] : isTurned ? [[-7.4, -3.2, -2.6, 4, 4], [3.2, 7.4, -2.6, 4, 4], [-3.4, 3.4, 1.4, 4.2, 3], [-3.4, 3.4, -3.4, -1.6, 0]] : [[-7.6, -2.6, -3, 4, 5], [2.6, 7.6, -3, 4, 5]];
    zones.forEach(([from, to, low, high, count], k) => {
      for (let i = 0; i < Math.round(count * big); i += 1) {
        const size = some(0.72, 1.12);
        find((scene.room ?? 0.62) * size, (x, y) => scene.big(put, [x, y], size, index + k * 3 + i, tools), { from, to, low, high, tall: (scene.tall ?? 1.6) * size, isSeen: true });
      }
      for (let i = 0; i < Math.round((3 + count) * bush); i += 1) {
        const size = some(0.2, count ? 0.36 : 0.27);
        find(size, (x, y) => scene.bush(put, [x, y], size, i + index + k, tools), { from, to, low, high, tall: size * 1.8, isSeen: true });
      }
    });
    if (!isUpright) scene.afar?.(put, tools);
    const scatter = (seed, many, [from, to, low, high], place = (u, v) => [u, v]) => {
      const own = chaos(seed * 17 + 3);
      let placed = 0;
      for (let i = 0; i < many * 4 && placed < many; i += 1) {
        const [[x, y], kind] = [place(own(from, to), own(low, high)), own()];
        if (!isFree(x, y, kind > 0.93 ? 0.13 : 0.075)) continue;
        placed += 1;
        scene.litter(put, [x, y, LAWN], kind, i, { ...tools, some: own });
        taken.push([x, y, 0.06]);
      }
    };
    const part = (isSmall ? 0.6 : 1) * litter;
    scatter(index + 1, Math.round(150 * part), [-2.5, 2.5, -3.7, 3.9]);
    zones.forEach(([from, to, low, high], k) => scatter(index * 3 + k + 40, Math.round((isUpright ? 45 : Math.min(120, (to - from) * (high - low) * 4)) * part), [from, to, low, high], (u, v) => beside(...middle, u, v)));
    if (!scene.edge) return;
    const walk = walkOf(spots);
    const many = Math.round(walk.long / 0.11);
    for (let i = 0; i < many; i += 1) {
      const spot = walk.at((i / many) * walk.long);
      const [x, y] = [spot.x + spot.nx * (CURB.wide + 0.025), spot.y + spot.ny * (CURB.wide + 0.025)];
      if (edgeOf(spots, x, y) > CURB.wide && !isOff(x, y, 0.02)) scene.edge(put, [x, y, LAWN], i + slot, { ...tools, spot });
    }
  }

  function features(kit, root, ground, updates, calm, { sun, scene, glow, turn, middle, shore }) {
    const { hole } = ground;
    const ctx = {
      stage, kit, root, ground, updates, calm, sun, tide, glow, puffs, turn, middle, shore, isUpright, isSmall, soil: grass.soilSkin, halo: shineAll,
    };
    const spans = hole.spans ?? [];
    const onSpan = (x, y, more = 0) => spans.some(([cx, half, from, to]) => Math.abs(x - cx) < half + more && y > from - more && y < to + more);
    const pools = hole.pool ? [tracePath(hole.pool)] : ground.waters.filter(({ round }) => !round);
    pools.forEach((pool) => {
      const { geometry, material } = waterOf(stage, pool, tide, hole.lake ? 'lake' : scene.water);
      stage.add(geometry, material, { parent: root, at: [0, 0, hole.lake ? hole.lake + 0.016 : -(hole.gorge ?? -SURF)], casts: false });
      if (hole.lake || hole.deck) return;
      kit.part(root, (put) => put(rimOf(ground, pool, { skip: (x, y) => onSpan(x, y), wide: 0.1, ...scene.rim, ...(hole.gorge ? { deep: hole.gorge + 0.04 } : {}) }), '#ffffff', [0, 0, hole.pool ? -0.002 : 0], stone));
    });
    kit.part(root, (put) => {
      spans.forEach(([x, half, from, to, look]) => {
        planks(put, ground, half, from, to, { x, colors: scene.planks });
        if (look === 'ropes') scene.ropes(put, ground, [x, half, from, to]);
        else [-half + 0.1, half - 0.1].forEach((dx) => [0.34, 0.5, 0.66].forEach((part) => {
          const y = from + (to - from) * part;
          put(drum(0.04, 0.04, 0.4, 12, 0.006), '#80522f', [x + dx, y, ground.height(x, y) - 0.25], wood);
        }));
      });
      (hole.deck ?? []).forEach((area) => deckOf(put, area, hole.cup, scene.planks));
      (hole.lifts ?? []).filter(({ kind }) => kind === 'ramp').forEach((lift) => rampOf(put, lift, scene.planks));
    });
    ground.sands.forEach((sand) => {
      const look = sand.look ?? 'sand';
      if (scene.patches?.[look]) {
        kit.part(root, (put) => scene.patches[look](put, sand, ground));
        return;
      }
      stage.add(bunkerOf(sand, sun), grass.soilSkin(look), { parent: root, casts: false });
      kit.part(root, (put) => put(lipOf(ground, sand, turfColor(scene, hole)), '#ffffff', [0, 0, 0], { grain: 'felt' }));
    });
    ground.ices.forEach((ice) => iceOf(ctx, ice));
    ground.flows.forEach((flow) => streamOf(ctx, flow));
    ground.discs.forEach((disc) => scene.discs[disc.look](ctx, disc));
    ground.blocks.forEach((block, i) => {
      const draw = scene.blocks?.[block.kind] ?? BLOCKS[block.kind];
      if (draw) kit.part(root, (put) => draw(put, block, { seed: i + 1, glow, ground, turn }));
    });
    const bumpers = ground.rounds.map((round, i) => {
      const draw = scene.rounds?.[round.look] ?? ROUNDS[round.look];
      if (round.kick) {
        const top = scene.bumpers?.[round.look];
        if (!top) return bumperOf(kit, root, round);
        const group = kit.group(root, { at: [...round.at, ground.height(...round.at)] });
        kit.part(group, (put) => top(put, round, i, glow));
        return group;
      }
      if (draw) kit.part(root, (put) => draw(put, round, { seed: i, glow, ground, turn }));
      return undefined;
    });
    ground.rails.forEach((rail, i) => {
      const own = hole.rails[i];
      const draw = scene.rails?.[own.look];
      if (draw) draw(ctx, rail, own);
      else railOf(ctx, rail, own);
    });
    const rides = ground.movers.map((mover) => (scene.rides?.[mover.look] ? scene.rides[mover.look](ctx, mover) : rideOf(ctx, mover)));
    rides.forEach((ride) => { if (ride?.smoke) calm.push(puffs(root, ride.smoke, { count: 5, size: 0.06, high: 0.5 })); });
    scene.more?.(ctx);
    return { bumpers };
  }

  function shineAll(root, list) {
    if (!list.length) return undefined;
    const [spots, tones, map, index] = [[], [], [], []];
    const color = new THREE.Color();
    list.forEach(([x, y, z, size, shade, force], i) => {
      color.set(shade).multiplyScalar(force);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([right, up]) => {
        spots.push(x + right * size, y + up * size, z);
        tones.push(color.r, color.g, color.b);
        map.push((right + 1) / 2, (up + 1) / 2);
      });
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
    });
    const geometry = new THREE.BufferGeometry();
    [['position', spots, 3], ['color', tones, 3], ['uv', map, 2]].forEach(([name, values, size]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size)));
    geometry.setIndex(index);
    shimmer ??= stage.keep(new THREE.MeshBasicMaterial({ map: stage.painting('golf glow', paintGlow), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const mesh = stage.add(geometry, shimmer, { parent: root, casts: false });
    mesh.receiveShadow = false;
    mesh.renderOrder = 6;
    return mesh;
  }

  function lay(index, slot, hole) {
    const scene = ready.get(hole.map);
    const kit = createKit(stage, undefined, skinsFor(scene.gleam));
    const ground = layGround(hole);
    const group = new THREE.Group();
    group.position.x = slot * GAP;
    stage.world.add(group);
    const root = kit.group(group);
    const [updates, calm] = [[], []];
    const { spots } = ground.lane;
    const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
    const [left, right, low, high] = [Math.min(...xs) - 0.2, Math.max(...xs) + 0.2, Math.min(...ys) - 0.2, Math.max(...ys) + 0.2];
    const { turn: aside, tilts } = viewOf(scene, hole);
    const glows = [];
    const glow = (x, y, z, size, color, force = 1) => glows.push([x, y, z, size, color, force]);
    const ways = crossingsOf(hole);
    const paint = { ...PAINT, ...scene.sign };
    const turn = isUpright ? 0 : aside;
    const stand = standOf(ground, turn, isUpright);
    const sun = [-0.76 * Math.cos(turn) + 0.65 * Math.sin(turn), -0.76 * Math.sin(turn) - 0.65 * Math.cos(turn)];
    const pool = hole.pool && boundsOf(tracePath(hole.pool).spots);
    const skip = hole.deck ? (x, y) => !hole.deck.some(([x0, y0, x1, y1]) => x > x0 + 0.07 && x < x1 - 0.07 && y > y0 + 0.07 && y < y1 - 0.07)
      : pool && ((x, y) => (Math.abs(x) < pool.right + 0.06 && y > pool.low && y < pool.high) || (hole.spans ?? []).some(([cx, half, from, to]) => Math.abs(x - cx) < half - 0.01 && y > from + 0.01 && y < to - 0.01));
    const middle = [(left + right) / 2, (low + high) / 2];
    const seenAs = (x, y) => [(x - middle[0]) * Math.cos(turn) + (y - middle[1]) * Math.sin(turn), (y - middle[1]) * Math.cos(turn) - (x - middle[0]) * Math.sin(turn)];
    const shore = Math.max(...spots.map(({ x, y }) => { const [u, v] = seenAs(x, y); return v - u * Math.tan(isUpright ? 0 : 0.17); }));
    const ramps = (hole.lifts ?? []).filter(({ kind }) => kind === 'ramp');
    const onRamp = (x, y) => ramps.some(({ from, to, wide }) => Math.abs(x - from[0]) < wide / 2 + 0.03 && y > from[1] - 0.03 && y < to[1] + 0.03);
    const [tx, ty] = hole.tee;
    const jobs = [
      () => grass.lawnOf(scene.soil),
      () => {
        const cuts = [...ground.sands.filter(({ look = 'sand' }) => !scene.patches?.[look]), ...(hole.pool || hole.deck || hole.lake ? [] : ground.waters)];
        stage.add(turfOf(ground, { tint: turfColor(scene, hole), skip: ramps.length ? (x, y) => onRamp(x, y) || Boolean(skip && skip(x, y)) : skip || undefined, sun }), grass.turfSkin(hole.cup, cuts), { parent: root, casts: Boolean(hole.lifts?.length) });
      },
    ];
    let own = {};
    jobs.push(() => {
      kit.part(root, (put) => curbOf(ground, hole.coat, ways.length ? { skip: (_, y) => ways.some(([low, high]) => y > low && y < high) } : {}).forEach((curb) => put(curb, '#ffffff', [0, 0, 0], { grain: curbGrain(hole.coat) })));
      kit.part(root, (put) => {
        put(box(0.44, 0.3, 0.006, 0.05, 0.002), '#f7f3ea', [tx, ty, ground.height(tx, ty) + 0.0005], { grain: 'felt' });
        put(box(0.405, 0.265, 0.006, 0.04, 0.002), '#2f7f4c', [tx, ty, ground.height(tx, ty) + 0.0014], { grain: 'felt' });
        put(heartOf(0.075, 0.003, 0.001), '#fce8d6', [tx, ty + 0.0, ground.height(tx, ty) + 0.0046], { turn: [0, 0, turn] });
        if (hole.arrows) put(arrowsOf(ground, hole.arrows), scene.arrow ?? '#a5dc96', [0, 0, 0], { grain: 'felt' });
      });
      own = features(kit, root, ground, updates, calm, { sun, scene, glow, turn, middle, shore });
    });
    jobs.push(() => createCup(kit, root, ground.cup));
    const flagOf = () => createFlag(kit, root, ground.cup, slot + 1);
    let flag;
    jobs.push(() => { flag = flagOf(); });
    jobs.push(() => kit.part(root, (put) => dress(put, ground, index, slot, { turn, stand, middle, seenAs, shore }, scene, glow)));
    const post = kit.group(root, { at: [...stand, 0] });
    jobs.push(() => {
      const { wide, tall } = SIGN;
      const board = kit.group(post, { at: [0, 0, 0.36], turn: [0.7, 0, 0] });
      kit.part(post, (put) => {
        [-0.375, 0.375].forEach((dx) => {
          put(box(0.055, 0.055, 0.46, 0.01, 0.008), paint.post, [dx, 0.07, 0.17], wood);
          put(orb(0.032, 14), paint.knob, [dx, 0.13, 0.565], shiny);
        });
      });
      kit.part(board, (put) => {
        put(box(wide + 0.05, tall + 0.05, 0.034, 0.045, 0.012), paint.back, [0, 0, -0.02], wood);
        [-1, 1].forEach((x) => [-1, 1].forEach((y) => put(orb(0.012, 10), paint.knob, [x * (wide / 2 - 0.045), y * (tall / 2 - 0.045), 0.001], { size: [1, 1, 0.6], ...shiny })));
      });
      kit.decal(board, kit.print(paintSign(hole, slot + 1, paint), { glow: scene.signGlow ?? 0 }), [wide, tall], { at: [0, 0, 0.0012] });
    });
    jobs.push(() => kit.jobs());
    jobs.push(() => shineAll(root, glows));
    const tops = [
      [...hole.cup, ground.cup[2] + 0.84],
      ...(hole.movers ?? []).filter(({ kind }) => kind === 'mill').flatMap(({ at: [x, y], hub, long }) => [[x, y, hub + long], [x, y + 0.6, 1.76]]),
      ...ground.rails.flatMap(({ spots: line }) => line.filter((_, i) => i % 4 === 0).map(([x, y, z]) => [x, y, z + 0.3])),
      ...[-1, 1].map((side) => [stand[0] + side * Math.cos(turn) * 0.42, stand[1] + side * Math.sin(turn) * 0.42, 0.1]),
      ...[-1, 1].map((side) => [stand[0] + side * Math.cos(turn) * 0.42, stand[1] + side * Math.sin(turn) * 0.42, 0.52]),
      ...spots.filter((_, i) => i % 3 === 0).map(({ x, y, nx, ny }) => [x + nx * 0.2, y + ny * 0.2, 0]),
    ];
    const made = {
      index, slot, hole, ground, group, jobs, scene, shape: grass.shapeOf(ground, hole.pool ? [tracePath(hole.pool)] : ground.waters),
      frame: {
        size: [right - left, high - low, 0.1], at: [slot * GAP + (left + right) / 2, (low + high) / 2], tilts, turns: [0, aside], hull: tops.map(([x, y, z]) => [x + slot * GAP, y, z]),
      },
      face(angle) {
        post.rotation.z = angle;
        if (flag) flag.root.rotation.z = angle;
      },
      get flag() { return flag; },
      get bumpers() { return own.bumpers ?? []; },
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
      const now = laid.find((some) => some.slot === slot);
      stage.mood(now.scene.light);
      grass.settle(now.scene.soil, slot, laid.filter((some) => some.slot === slot || some.slot === other));
    },
  };
}
