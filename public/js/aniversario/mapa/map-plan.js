import * as THREE from '../../../assets/librerias/three.module.min.js';
import { dice } from '../comun/dice.js';
import { chooseActs, POND } from './aventura/pair-acts.js';
import { HOLE, TURN } from './aventura/pair-sewing.js';
import { sizeIn, WORLDS } from './aventura/worlds.js';
import { fanOf } from './map-prints.js';

const STEP = 6.3;
const ROW = 6.8;
const CLIMB = 0.4;
const PIECE = 48;
const STITCH = 0.42;
const FOLD = 4.7;
const DEEP = 0.24;
const HEART = 0.098;
const PATCH = 0.56;
const BROAD = new Set(['tall', 'wide', 'shop', 'hut', 'books', 'pine', 'castle', 'bench', 'bush', 'sharpener', 'toadstool', 'curl']);
const SPROUTS = [
  [['tuft', 0.56], ['flower', 0.84], ['pebbles', 0.93], ['notions', 1]],
  [['pebbles', 0.36], ['tuft', 0.76], ['flower', 0.86], ['notions', 1]],
  [['scrap', 0.4], ['notions', 0.84], ['flower', 1]],
  [['mushroom', 0.3], ['tuft', 0.7], ['flower', 0.92], ['notions', 1]],
];
const TAU = Math.PI * 2;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, t) => from + (to - from) * t;

const columnsFor = (count, aspect) => clamp(Math.round(Math.sqrt(count * aspect * 0.95)), 2, 6);

function heartAround({ x, z }) {
  return Array.from({ length: 73 }, (_, i) => {
    const turn = Math.PI + (i / 72) * TAU;
    const up = 13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn);
    return new THREE.Vector3(x + 16 * Math.sin(turn) ** 3 * HEART, 0, z - (up + 17) * HEART);
  });
}

function measure(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
  return lengths;
}

export function planMap(stops, loose, aspect) {
  const roll = dice(7919);
  const count = stops.length;
  const columns = columnsFor(count, aspect);
  const places = stops.map((_, i) => {
    const row = Math.floor(i / columns);
    const along = i % columns;
    const across = row % 2 ? columns - 1 - along : along;
    return {
      x: (across - (columns - 1) / 2) * STEP + roll(-0.35, 0.35),
      z: -(row * ROW + (along / columns) * ROW * CLIMB) + Math.sin(i * 2.3) * 0.45,
    };
  });
  const rows = Math.ceil(count / columns);
  const end = places.at(-1);

  const curve = new THREE.CatmullRomCurve3(places.map(({ x, z }) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const legs = places.slice(1).map((_, i) => {
    const points = Array.from({ length: PIECE + 1 }, (__, k) => curve.getPoint((i + k / PIECE) / (count - 1)));
    return { points, lengths: measure(points) };
  });
  const outline = heartAround(end);
  legs.push({ points: outline, lengths: measure(outline) });

  const chapters = stops.filter(({ kind }) => kind === 'chapter').length;
  let chapter = 0;
  const zones = stops.map(({ kind }) => {
    if (kind === 'chapter') chapter += 1;
    if (kind === 'end') return 3;
    return chapters > 1 ? Math.round((Math.max(0, chapter - 1) / (chapters - 1)) * 3) : 0;
  });
  const sums = legs.reduce((all, { lengths }) => [...all, all.at(-1) + lengths.at(-1)], [0]);
  const travelled = (progress) => {
    const at = clamp(progress, 0, legs.length);
    const leg = Math.min(legs.length - 1, Math.floor(at));
    return sums[leg] + (at - leg) * legs[leg].lengths.at(-1);
  };

  const edges = {
    left: Math.min(...places.map(({ x }) => x)) - 5.4,
    right: Math.max(...places.map(({ x }) => x)) + 5.4,
    far: Math.min(...places.map(({ z }) => z)) - 8,
    near: Math.max(...places.map(({ z }) => z)) + (aspect < 1 ? 12.5 : 6.4),
  };
  const wide = edges.right - edges.left;
  const panels = Math.max(4, Math.round(wide / FOLD / 2) * 2);
  const landAt = (x) => {
    const at = clamp((x - edges.left) / wide) * panels;
    return Math.abs((at % 2) - 1) * DEEP;
  };

  const rivers = Array.from({ length: rows - 1 }, (_, row) => row).filter((row) => row % 2 === 0)
    .map((row) => ({ middle: -(row * ROW + 4.55), phase: row * 1.7, half: 0.72 }));
  const riverAt = ({ middle, phase }, x) => middle + 0.42 * Math.sin(x * 0.5 + phase) + 0.16 * Math.sin(x * 1.3 + phase * 2);

  const bridges = [];
  legs.slice(0, -1).forEach(({ points }, leg) => rivers.forEach((river) => {
    points.forEach((point, k) => {
      if (!k) return;
      const [before, after] = [points[k - 1], point].map(({ x, z }) => z - riverAt(river, x));
      if (before * after > 0 || before === after) return;
      const way = point.clone().sub(points[k - 1]);
      bridges.push({ x: point.x, z: point.z, turn: Math.atan2(way.x, way.z), leg, half: 1.35 });
    });
  }));
  const isDeep = (leg) => leg < places.length - 1 && Math.abs(places[leg + 1].x - places[leg].x) < 3.4;
  const acts = chooseActs(legs.length, zones, new Set(bridges.map(({ leg }) => leg)), isDeep);
  bridges.forEach((bridge) => {
    const { points, lengths } = legs[bridge.leg];
    const near = points.reduce((best, point, k) => (Math.hypot(point.x - bridge.x, point.z - bridge.z) < Math.hypot(points[best].x - bridge.x, points[best].z - bridge.z) ? k : best), 0);
    bridge.at = bridge.leg + lengths[near] / lengths.at(-1);
    bridge.span = lengths.at(-1);
  });
  const bridgeAt = (x, z) => bridges.reduce((most, bridge) => {
    const [sin, cos] = [Math.sin(bridge.turn), Math.cos(bridge.turn)];
    const [dx, dz] = [x - bridge.x, z - bridge.z];
    const along = dx * sin + dz * cos;
    const aside = Math.abs(dx * cos - dz * sin);
    if (Math.abs(along) > bridge.half || aside > 0.6) return most;
    return Math.max(most, 0.46 * Math.cos((along / bridge.half) * Math.PI * 0.5) ** 1.4);
  }, 0);

  const rails = bridges.flatMap(({ x, z, turn, half }) => Array.from({ length: 7 }, (_, i) => {
    const along = (i / 3 - 1) * half;
    return [x + Math.sin(turn) * along, z + Math.cos(turn) * along];
  }));
  const labels = places.map(({ x, z }) => {
    const covered = (shift) => rails.filter(([a, b]) => Math.abs(a - x - shift) < 2.15 && b > z + 0.1 && b < z + 2.6).length;
    const shift = [0, -0.5, 0.5, -1, 1, -1.5, 1.5].reduce((best, next) => (covered(next) < covered(best) ? next : best));
    return { x: x + shift, z: z + 0.86 };
  });

  function pathAt(progress) {
    const at = clamp(progress, 0, legs.length);
    const leg = Math.min(legs.length - 1, Math.floor(at));
    const { points, lengths } = legs[leg];
    const goal = (at - leg) * lengths.at(-1);
    let low = 0;
    let high = lengths.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (lengths[middle] <= goal) low = middle;
      else high = middle;
    }
    const part = (goal - lengths[low]) / (lengths[high] - lengths[low] || 1);
    const [from, to] = [points[low], points[high]];
    const x = from.x + (to.x - from.x) * part;
    const z = from.z + (to.z - from.z) * part;
    return { x, z, y: landAt(x) + bridgeAt(x, z), turn: Math.atan2(to.x - from.x, to.z - from.z) };
  }

  const seams = legs.reduce((all, { lengths }) => {
    const many = Math.max(2, Math.round(lengths.at(-1) / STITCH / TURN)) * TURN;
    return [...all, { first: all.length ? all.at(-1).first + all.at(-1).many : 0, many }];
  }, []);
  const seamOf = (progress) => {
    const at = clamp(progress, 0, legs.length);
    const leg = Math.min(legs.length - 1, Math.floor(at));
    return seams[leg].first + (at - leg) * seams[leg].many;
  };
  const seamAt = (spot) => {
    const leg = Math.max(0, seams.findLastIndex(({ first }) => first <= spot));
    return pathAt(leg + clamp((spot - seams[leg].first) / seams[leg].many));
  };
  const stitches = seams.flatMap(({ first, many }, leg) => Array.from({ length: many }, (_, i) => ({ from: seamAt(first + i + HOLE), to: seamAt(first + i + 1 - HOLE), leg })));

  const ponds = acts.flatMap((act, leg) => {
    if (act !== 'boat') return [];
    return [Array.from({ length: 33 }, (_, i) => {
      const part = i / 32;
      const { x, z } = pathAt(leg + POND.from + (POND.to - POND.from) * part);
      return { x, z, half: 1.12 * Math.sin(part * Math.PI) ** 0.42 * (1 + 0.1 * Math.sin(part * 15 + leg)) + 0.02 };
    })];
  });
  const trail = legs.slice(0, -1).flatMap(({ points }, leg) => points.filter((_, k) => k % 3 === 0).map(({ x, z }) => ({ x, z, zone: zones[leg] })));
  trail.push({ x: end.x, z: end.z, zone: zones.at(-1) });
  const sparse = trail.filter((_, i) => i % 2 === 0 || i === trail.length - 1);
  const zoneGaps = (x, z) => {
    const gaps = [9801, 9801, 9801, 9801];
    sparse.forEach((point) => {
      const far = (point.x - x) ** 2 + (point.z - z) ** 2;
      if (far < gaps[point.zone]) gaps[point.zone] = far;
    });
    return gaps.map(Math.sqrt);
  };
  const zoneAt = (x, z) => {
    const gaps = zoneGaps(x, z);
    return gaps.indexOf(Math.min(...gaps));
  };
  const toTrail = (x, z) => trail.reduce((near, point) => Math.min(near, Math.hypot(point.x - x, point.z - z)), Infinity);
  const toRiver = (x, z) => rivers.reduce((near, river) => Math.min(near, Math.abs(z - riverAt(river, x)) - river.half), ponds.flat().reduce((near, spot) => Math.min(near, Math.hypot(spot.x - x, spot.z - z) - spot.half), Infinity));
  const standing = places.map(({ x, z }, i) => ({ x, z, kind: stops[i].kind }));
  const inFootprint = (x, z, more = 0) => standing.some((stop) => {
    if (stop.kind === 'end') return Math.abs(x - stop.x) < 2.1 + more && z > stop.z - 3.6 - more && z < stop.z + 1 + more;
    const half = stop.kind === 'chapter' ? 2.5 : stop.kind === 'start' ? 1.6 : 2;
    const back = stop.kind === 'moment' ? 3.2 : 1.7;
    return Math.abs(x - stop.x) < half + more && z > stop.z - back - more && z < stop.z + 1.1 + more;
  });
  const cards = standing.flatMap((stop, i) => (stop.kind === 'moment' ? fanOf(stops[i]).map((card) => ({ ...card, x: stop.x + card.x, z: stop.z + card.z })) : []));
  const onCard = (x, z, room) => cards.some(({ x: cx, z: cz, turn, size: [broad, tall] }) => {
    const [a, b] = [(x - cx) * Math.cos(turn) - (z - cz) * Math.sin(turn), (x - cx) * Math.sin(turn) + (z - cz) * Math.cos(turn)];
    return Math.hypot(Math.max(0, Math.abs(a) - broad / 2), Math.max(0, -tall - b, b)) < room;
  });
  const inSight = (x, z, half = 2.6, reach = 6.4) => standing.some((stop) => {
    const front = z - stop.z;
    const more = stop.kind === 'start' ? 1.6 : 0;
    return front > -more && front < reach && Math.abs(x - stop.x) < half + more + clamp((front - 1.2) * 1.3, 0, 2.4);
  });
  const isClose = (x, z, size) => standing.some((stop) => {
    const [front, aside] = [z - stop.z, Math.abs(x - stop.x)];
    if (front < -0.8) return false;
    if (aspect < 1) return front < 15 && aside < 1.7 + size;
    if (front < 3.4) return aside < 1.8 + size + (stop.kind === 'chapter' ? 0.9 : 0);
    return front < 8.4 && aside < 0.62 * (8.4 - front) + size;
  });
  const onLabel = (x, z) => labels.some((label, i) => stops[i].place && Math.abs(x - label.x) < 1.9 && z > label.z - 0.76 && z < label.z + 0.9);
  const hides = (x, z, half, reach) => trail.some((point) => {
    const front = z - point.z;
    return front > 0.2 && front < reach && Math.abs(x - point.x) < half;
  });
  const toEdge = (x, z) => Math.min(x - edges.left, edges.right - x, z - edges.far, edges.near - z);

  const parks = [];
  for (let turn = 0; turn < 90 && parks.length < Math.ceil((wide * (edges.near - edges.far)) / 74); turn += 1) {
    const [x, z, radius] = [roll(edges.left + 2, edges.right - 2), roll(edges.far + 2, edges.near - 2), roll(1.7, 2.7)];
    if (toRiver(x, z) > radius * 0.6 && toEdge(x, z) > radius * 0.9 && parks.every((park) => Math.hypot(park.x - x, park.z - z) > park.radius + radius + 0.6)) parks.push({ x, z, radius, phase: roll(0, 9), zone: zoneAt(x, z) });
  }
  const inPark = (x, z) => parks.some((park) => Math.hypot(park.x - x, (park.z - z) * 1.25) < park.radius * 0.94);

  const roads = [];
  for (let row = 0; row < rows - 1; row += 1) {
    if (row % 2) roads.push(Array.from({ length: 49 }, (_, i) => [edges.left + (wide * i) / 48, -(row * ROW + 4.55) + 0.5 * Math.sin(i * 0.21 + row)]));
  }
  for (let i = 1; i < columns; i += 1) {
    const middle = (i - columns / 2) * STEP;
    roads.push(Array.from({ length: 49 }, (_, k) => {
      const z = edges.near + ((edges.far - edges.near) * k) / 48;
      return [middle + 0.7 * Math.sin(z * 0.24 + i * 2), z];
    }));
  }
  const toRoad = (x, z) => roads.reduce((near, road) => road.reduce((least, [a, b]) => Math.min(least, Math.hypot(a - x, b - z)), near), Infinity);

  const pools = standing.map((stop, i) => {
    if (stop.kind !== 'chapter' || zones[i] !== 1) return undefined;
    const [near, far, want, front, deep] = aspect < 1 ? [1.85, 2.5, 0.92, 2.3, 3.4] : [2.75, 4.3, 1.2, 1.5, 2.5];
    return [-1, 1].map((side) => {
      let best;
      for (let a = near; a <= far; a += 0.15) {
        for (let back = front; back <= 4.7; back += 0.15) {
          const [x, z] = [stop.x + side * a, stop.z - back];
          const isBridged = bridges.some((bridge) => Math.hypot(bridge.x - x, bridge.z - z) < bridge.half + want);
          const room = Math.min(toTrail(x, z) - 0.36, toRiver(x, z) - 0.12, toRoad(x, z) - 0.42, toEdge(x, z) - 0.5, onCard(x, z, want + 0.1) ? 0 : 9, isBridged ? 0.4 : 9);
          const score = Math.min(want, room) * 3 - Math.abs(a - mix(near, far, side > 0 ? 0.62 : 0.42)) * 0.3 - Math.abs(back - deep) * 0.22;
          if (!best || score > best.score) best = { x, z, score, reach: clamp(room, want * 0.74, want) };
        }
      }
      return best;
    });
  });
  const inPool = (x, z, more = 0) => pools.some((pair) => pair?.some((pool) => Math.hypot(pool.x - x, pool.z - z) < pool.reach + more));

  const landmarks = [];
  const spots = [];
  for (let x = edges.left + 1.8; x < edges.right - 1.6; x += 0.55) {
    for (let z = edges.far + 2.6; z < edges.near - 2; z += 0.55) {
      if (inFootprint(x, z, 1) || isClose(x, z, 1) || hides(x, z, 1.7, 5) || inPool(x, z, 1.7)) continue;
      const room = Math.min(toTrail(x, z) - 0.2, toRiver(x, z) + 0.2, toEdge(x, z) + 0.4);
      if (room > 1.25) spots.push({ x, z, room: room + roll(0, 0.5) });
    }
  }
  spots.sort((a, b) => b.room - a.room);
  spots.forEach((spot) => { spot.zone = zoneAt(spot.x, spot.z); });
  const settle = (list, most, own) => list.forEach(({ x, z, zone }) => {
    const { sights } = WORLDS[zone];
    const used = landmarks.filter((mark) => mark.zone === zone).length;
    if (landmarks.length >= most || used >= own || landmarks.some((other) => Math.hypot(other.x - x, other.z - z) < 5.6)) return;
    landmarks.push({ x, z, zone, kind: sights[used] });
  });
  settle(spots, 4, 1);
  settle(spots, 9, 3);

  const items = [];
  const cell = 1.06;
  for (let gx = edges.left + 0.7; gx < edges.right - 0.5; gx += cell) {
    for (let gz = edges.near - 0.6; gz > edges.far + 1.2; gz -= cell) {
      const [x, z] = [gx + roll(-0.3, 0.3), gz + roll(-0.3, 0.3)];
      const [chance, kind, size, turn, tint] = [roll(), roll(), roll(), roll(-1, 1), roll()];
      if (inFootprint(x, z) || onLabel(x, z) || inPool(x, z, 0.55) || landmarks.some((mark) => Math.hypot(mark.x - x, mark.z - z) < 1.75)) continue;
      const near = toTrail(x, z);
      const world = WORLDS[zoneAt(x, z)];
      const pick = (list) => list[Math.floor(kind * list.length)];
      const add = (own, scale) => items.push({ kind: own, x, z, size: scale * sizeIn(own), turn, tint });
      if (near < 0.62 || toRiver(x, z) < 0.24) continue;
      const isLow = inSight(x, z) || hides(x, z, 0.8, 2.3);
      if (inPark(x, z)) {
        if (chance > 0.84) continue;
        if (isLow) add(pick(world.low), 0.3 + size * 0.14);
        else add(pick(world.grove), 0.72 + size * 0.5);
        continue;
      }
      if (toRoad(x, z) < 0.5) continue;
      if (isLow) {
        if (chance < 0.34) add(pick(world.low), 0.24 + size * 0.14);
      } else if (chance < 0.5 && near > 0.95) {
        add(pick(world.homes), 0.82 + size * 0.36);
        items.at(-1).turn *= 0.3;
      } else if (chance < 0.74) add(pick(world.lone), 0.6 + size * 0.42);
    }
  }

  const clouds = [];
  for (let turn = 0; turn < 160 && clouds.length < Math.ceil((wide * (edges.near - edges.far)) / 52); turn += 1) {
    const [x, z] = [roll(edges.left + 1, edges.right - 1), roll(edges.far + 0.5, edges.near - 5)];
    if (!inSight(x, z, 2.4, 9) && clouds.every((other) => Math.hypot(other.x - x, other.z - z) > 3.6)) clouds.push({ x, z, y: roll(2.7, 3.7), size: roll(0.7, 1.15), phase: roll(0, 6) });
  }

  const aloft = { stars: [], gulls: [], darts: [] };
  const [birds, planes, lights] = [1, 2, 3].map((zone) => trail.filter((point) => point.zone === zone));
  lights.forEach(({ x, z }) => {
    for (let turn = 0; turn < 2; turn += 1) {
      const [a, b] = [x + roll(-3.4, 3.4), z + roll(-3.6, 1)];
      if (toEdge(a, b) < 0.3 || inSight(a, b, 2.2, 9) || aloft.stars.some((other) => Math.hypot(other.x - a, other.z - b) < 1.7)) continue;
      aloft.stars.push({ x: a, z: b, y: roll(2, 3.5), size: roll(0.5, 0.95), phase: roll(0, 6), tint: roll() });
    }
  });
  [[birds, aloft.gulls, 7], [planes, aloft.darts, 5]].forEach(([line, list, many]) => {
    for (let i = 0; line.length && i < many; i += 1) {
      const { x, z } = line[Math.floor(((i + 0.5) / many) * line.length)];
      list.push({ x, z: z - 1.2, y: roll(2.3, 3.2), reach: roll(1.5, 2.6), pace: roll(0.16, 0.28) * (i % 2 ? 1 : -1), phase: roll(0, 6), size: roll(0.42, 0.62), tint: roll() });
    }
  });

  const boats = rivers.flatMap((river, i) => [0.24, 0.72].map((part) => {
    const x = edges.left + wide * (part + roll(-0.07, 0.07));
    return { x, river, phase: i * 2 + part * 5 };
  })).filter(({ x }) => bridges.every((bridge) => Math.abs(bridge.x - x) > 1.6));

  const prints = [];
  loose.forEach((photos, leg) => photos.forEach((photo, i) => {
    for (let turn = 0; turn < 14; turn += 1) {
      const { x, z, turn: way } = pathAt(leg + (i + 1) / (photos.length + 1) + roll(-0.06, 0.06));
      const side = ((i + leg + turn) % 2 ? 1 : -1) * roll(0.95, 1.6);
      const [a, b] = [x + Math.cos(way) * side, z - Math.sin(way) * side];
      if (inFootprint(a, b, 0.2) || inPool(a, b, 0.6) || toRiver(a, b) < 0.5 || toTrail(a, b) < 0.82 || prints.some((other) => Math.hypot(other.x - a, other.z - b) < 1.35) || onCard(a, b, 0.62)) continue;
      prints.push({ photo, x: a, z: b, lean: roll(-0.4, 0.4), leg });
      return;
    }
  }));
  const critters = [];
  const move = (leg, tries, at) => {
    for (let turn = 0; turn < tries; turn += 1) {
      const [x, z] = at();
      const isClear = toRiver(x, z) > 0.5 && !inPool(x, z, 0.5) && toEdge(x, z) > 0.6 && !onLabel(x, z) && prints.every((print) => Math.hypot(print.x - x, print.z - z) > 1);
      if (!isClear || critters.some((other) => Math.hypot(other.x - x, other.z - z) < 0.9)) continue;
      const { folk } = WORLDS[zones[Math.min(zones.length - 1, leg)]];
      critters.push({ x, z, kind: folk[critters.length % folk.length], seed: roll() });
      return;
    }
  };
  for (let leg = 0; leg < legs.length - 1; leg += 1) {
    [0.3, 0.68].forEach((part, i) => move(leg, 16, () => {
      const { x, z, turn } = pathAt(leg + part + roll(-0.13, 0.13));
      const side = ((leg + i) % 2 ? 1 : -1) * roll(0.7, 1.25);
      const [a, b] = [x + Math.cos(turn) * side, z - Math.sin(turn) * side];
      return inFootprint(a, b, 0.1) ? [edges.left, edges.far] : [a, b];
    }));
    const { x, z } = places[leg];
    move(leg, 12, () => [x + ((leg % 2) * 2 - 1) * roll(0.5, 1.9), z + roll(0.62, 1.25)]);
  }
  const crossings = [];
  roads.forEach((road) => rivers.forEach((river) => road.slice(1).forEach(([x, z], i) => {
    const [a, b] = road[i];
    const [before, after] = [b - riverAt(river, a), z - riverAt(river, x)];
    if (before * after > 0) return;
    const part = before / (before - after || 1);
    const [cx, cz] = [a + (x - a) * part, b + (z - b) * part];
    if (toTrail(cx, cz) > 1.35) crossings.push({ x: cx, z: cz, turn: Math.atan2(x - a, z - b), zone: zoneAt(cx, cz) });
  })));
  const zebras = [];
  legs.slice(0, -1).forEach(({ points }) => roads.forEach((road) => road.slice(1).forEach(([x, z], i) => {
    const [a, b] = road[i];
    const far = points.reduce((near, point) => Math.min(near, Math.hypot(point.x - (a + x) / 2, point.z - (b + z) / 2)), 9);
    if (far < 0.2 && toRiver(x, z) > 0.7 && zebras.every((other) => Math.hypot(other.x - x, other.z - z) > 1.6)) zebras.push({ x: (a + x) / 2, z: (b + z) / 2, turn: Math.atan2(x - a, z - b) });
  })));

  const sow = dice(5077);
  const sprouts = crossings.map((own) => ({ ...own, kind: 'crossing', size: 1, tint: sow() }));
  const patchAt = (x, z) => Math.sin(x * 0.9 + 1.7) * Math.cos(z * 0.8 - 0.6) + 0.5 * Math.sin(x * 2.3 - z * 1.9);
  const isTaken = (x, z, room) => items.some((item) => Math.abs(item.x - x) < room && Math.abs(item.z - z) < room) || landmarks.some((mark) => Math.hypot(mark.x - x, mark.z - z) < 1.3) || prints.some((print) => Math.hypot(print.x - x, print.z - z) < 0.8) || onCard(x, z, 0.12);
  for (let gx = edges.left + 0.4; gx < edges.right - 0.3; gx += PATCH) {
    for (let gz = edges.near - 0.3; gz > edges.far + 0.9; gz -= PATCH) {
      const [x, z, chance, kind, tint, grown] = [gx + sow(-0.26, 0.26), gz + sow(-0.26, 0.26), sow(), sow(), sow(), sow()];
      const near = toTrail(x, z);
      const lush = patchAt(x, z) * 0.22 + (inPark(x, z) ? 0.3 : 0.16) + (near < 3.4 ? 0.12 : 0);
      if (chance > lush || near < 0.5 || toRiver(x, z) < 0.24 || toRoad(x, z) < 0.36 || onLabel(x, z) || inFootprint(x, z, -0.5) || inPool(x, z, 0.24) || isTaken(x, z, 0.36)) continue;
      const zone = zoneAt(x, z);
      sprouts.push({ kind: SPROUTS[zone].find(([, most]) => kind <= most)[0], x, z, zone, size: 0.78 + grown * 0.5, turn: tint * 40, tint });
    }
  }
  const isFront = (x, z) => standing.some((stop) => Math.abs(stop.x - x) < 2.5 && z > stop.z - 0.2 && z < stop.z + 5);
  rivers.forEach((river) => {
    for (let x = edges.left + 0.5; x < edges.right - 0.4; x += 0.62) {
      const [chance, tint, grown, shift] = [sow(), sow(), sow(), sow(-0.2, 0.2)];
      const side = chance < 0.5 ? 1 : -1;
      const at = x + shift;
      const isBusy = (z, room) => toTrail(at, z) < room || toRoad(at, z) < 0.55 || bridges.some((bridge) => Math.abs(bridge.x - at) < 1.4);
      const [bank, float] = [riverAt(river, at) + side * (river.half + 0.17), riverAt(river, at) - side * (river.half - 0.24)];
      if (chance % 0.5 < 0.1 + Math.max(0, patchAt(at, bank)) * 0.17 && !isBusy(bank, 0.8) && !isTaken(at, bank, 0.3) && !isFront(at, bank)) sprouts.push({ kind: 'reed', x: at, z: bank, zone: zoneAt(at, bank), size: 0.62 + grown * 0.36, turn: tint * 9, tint });
      else if (chance % 0.5 < 0.32) sprouts.push({ kind: 'pebbles', x: at, z: bank, zone: zoneAt(at, bank), size: 1 + grown * 0.7, turn: tint * 9, tint });
      if (grown < 0.36 && !isBusy(float, 0.8)) sprouts.push({ kind: 'lily', x: at + 0.2, z: float, zone: zoneAt(at, float), size: 0.8 + tint * 0.4, turn: tint * 30, tint });
    }
  });
  ponds.forEach((pond) => pond.forEach(({ x, z, half }, i) => {
    if (i % 3 !== 1 || i < 4 || i > 28) return;
    const [side, tint, grown] = [sow() < 0.5 ? 1 : -1, sow(), sow()];
    const [a, b] = [pond[i + 1].x - x, pond[i + 1].z - z];
    const long = Math.hypot(a, b) || 1;
    const [px, pz] = [x + (b / long) * side * (half + 0.2), z - (a / long) * side * (half + 0.2)];
    if (toTrail(px, pz) < 0.75 || toRiver(px, pz) < 0.05 || isTaken(px, pz, 0.3)) return;
    sprouts.push({ kind: grown < 0.45 && !isFront(px, pz) ? 'reed' : 'pebbles', x: px, z: pz, zone: zoneAt(px, pz), size: 0.66 + grown * 0.36, turn: tint * 9, tint });
  }));

  aloft.kites = [];
  const yard = trail.filter((point) => point.zone < 2);
  for (let turn = 0; yard.length && turn < 160 && aloft.kites.length < 6; turn += 1) {
    const { x, z } = yard[Math.floor(sow(0, yard.length))];
    const [a, b] = [x + sow(-4.2, 4.2), z - sow(1.6, 5)];
    if (toEdge(a, b) < 0.8 || toRiver(a, b) < 0.3 || toRoad(a, b) < 0.4 || inSight(a + 0.6, b, 1.9, 5.4) || toTrail(a, b) < 1.1 || inPool(a, b, 0.6) || isTaken(a, b, 0.4) || aloft.kites.some((other) => Math.hypot(other.x - a, other.z - b) < 4.4)) continue;
    aloft.kites.push({ x: a, z: b, y: 0, size: sow(0.8, 1.05), phase: sow(0, 6), tint: sow() });
  }
  const isWalked = (x, z, half) => trail.some((point) => Math.abs(point.x - x) < half + 0.2 && Math.abs(point.z - z) < 0.75) || standing.some((stop) => Math.abs(stop.x - x) < half + 2 && z > stop.z - 0.3 && z < stop.z + 4.4);
  const isUnder = ({ kind, x, z, size }) => {
    const room = size * (BROAD.has(kind) ? 0.52 : 0.24);
    return prints.some((print) => Math.hypot(print.x - x, print.z - z) < 0.68 + room) || onCard(x, z, room);
  };

  return {
    count, columns, places, labels, edges, wide, panels, landAt, pathAt, stitches, seamOf, seamAt, rivers, riverAt, bridges, bridgeAt, parks, roads, pools, inPool, landmarks, clouds, boats, prints, critters,
    items: items.filter((item) => !isUnder(item)),
    heart: { x: end.x, z: end.z - 15 * HEART, wide: 32 * HEART },
    aloft, sprouts, crossings, zebras, zoneAt, isWalked,
    legs: legs.length, acts, isDeep, zones, zoneGaps, ponds, travelled,
    long: (leg) => legs[leg].lengths.at(-1),
  };
}
