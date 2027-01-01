import * as THREE from '../../../assets/librerias/three.module.min.js';
import { dice } from '../comun/dice.js';
import { chooseActs, LEVER, mix, PAPER, POND, smooth, SPOOL, ZIP } from './aventura/pair-acts.js';
import { createRoute, restsOf, sizeFor, spoolAt } from './aventura/pair-route.js';
import { HOLE, TURN } from './aventura/pair-sewing.js';
import { bodyOf, createRoom, gapOf, solid } from './aventura/room.js';
import { reserveSchool, reserveShow, SCHOOL, settleSchool } from './aventura/pair-stages.js';
import { sizeIn, WORLDS } from './aventura/worlds.js';
import { PLACE, reservePlace, settlePlace } from './lugares/places.js';
import { BEHIND, fanOf, GARLAND, LOOSE, sizeOf } from './map-prints.js';

const STEP = 6.3;
const ROW = 6.8;
const CLIMB = 0.4;
const PIECE = 48;
const STITCH = 0.42;
const FOLD = 4.7;
const DEEP = 0.24;
const HEART = 0.098;
const PATCH = 0.56;
const BANK = 2.25;
const HOUSES = new Set(['tall', 'wide', 'shop', 'hut']);
const ORDER = ['tall', 'wide', 'shop', 'hut', 'palm', 'parasol', 'books', 'curl', 'pine', 'ball'];
const RINGS = [0.1, 0.2, 0.32, 0.45, 0.6];
const SHIFTS = [[0, 0], ...RINGS.flatMap((reach, k) => Array.from({ length: 6 + k * 2 }, (_, i) => {
  const turn = (i / (6 + k * 2)) * Math.PI * 2 + k * 0.7;
  return [Math.cos(turn) * reach, Math.sin(turn) * reach];
}))];
const WIDER = Array.from({ length: 900 }, (_, i) => [Math.cos(i * 2.39996) * 0.28 * Math.sqrt(i + 6), Math.sin(i * 2.39996) * 0.28 * Math.sqrt(i + 6)]);
const NUDGES = SHIFTS.slice(0, 15);
const STANDS = {
  plane: { at: [PAPER.from, PAPER.to], asides: [0.86, -0.86, 1.1, -1.1, 1.4, -1.4, 1.75, -1.75], isFront: true, high: 1, body: [[0, 0, { hx: 0.74, hz: 1.22 }], [-0.8, 0, { r: 0.3 }]] },
  launch: { at: [LEVER.at], asides: [-0.75, -1, 1.15, -1.3, 1.4, -1.6, 1.7], high: 1.2, body: [[0, 0, { hx: 0.28, hz: LEVER.half + 0.03 }], [0, -0.74, { r: 0.3 }], [0, 0.72, { r: 0.3 }], [0.66, 0.1, { r: 0.3 }]] },
  zip: { at: [ZIP.from, ZIP.to], asides: [-0.5, -0.64, 1, -0.85, 1.2, -1.1, 1.45, -1.35], high: 3, body: [[0, 0, { r: 0.18 }]] },
  spool: {},
};
const LEANING = new Set(['ball', 'pine', 'bush', 'palm', 'parasol', 'pencil', 'crayon', 'curl', 'pin', 'lantern', 'candle', 'lamp', 'toadstool']);
const GIRTH = { bug: 0.21, crab: 0.29, snail: 0.28, hog: 0.3 };
const WET = { skip: ({ what }) => what === 'water' };
const SPROUTS = [
  [['tuft', 0.56], ['flower', 0.84], ['pebbles', 0.93], ['notions', 1]],
  [['pebbles', 0.36], ['tuft', 0.76], ['flower', 0.86], ['notions', 1]],
  [['scrap', 0.4], ['notions', 0.84], ['flower', 1]],
  [['mushroom', 0.3], ['tuft', 0.7], ['flower', 0.92], ['notions', 1]],
];
const TAU = Math.PI * 2;
const SOLE = 0.31;
const SHUFFLE = [[0, 0.08], [0.08, 0.08], [0.16, 0], [0, 0.16], [0.16, 0.12], [0.26, 0], [0.26, 0.14], [0.1, 0.24], [0.36, 0.06], [-0.12, 0.24], [0.3, 0.26], [0.44, 0]];
const QUAY = { far: 0.86, near: 1.6, r: 0.5, long: 2.2 };
const PASS = { half: 1.95, behind: 0.45, ahead: 3.55 };
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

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

export function* planMap(stops, loose, aspect) {
  const roll = dice(7919);
  const count = stops.length;
  const columns = columnsFor(count, aspect);
  const isWide = aspect > 1;
  const first = stops.findIndex(({ kind }) => kind === 'chapter');
  const isPlace = stops.map(({ kind }) => kind === 'place');
  const depth = PLACE.away + (PLACE.front + PLACE.rear) * (isWide ? 1 : 0.86);
  const setBack = (i) => ((i % columns) / columns) * ROW * CLIMB - Math.sin(i * 2.3) * (isPlace[i] ? 0.2 : 0.45);
  const starts = [0];
  stops.forEach((_, i) => {
    const row = Math.floor(i / columns);
    const need = isPlace[i] ? setBack(i) + depth + PASS.behind + PASS.ahead : ROW + (i === first ? SCHOOL.room : 0);
    starts[row + 1] = Math.max(starts[row + 1] ?? 0, starts[row] + need, starts[row] + ROW);
  });
  const rowAt = (row) => starts[row];
  const places = stops.map((_, i) => {
    const row = Math.floor(i / columns);
    const along = i % columns;
    const across = row % 2 ? columns - 1 - along : along;
    return { x: (across - (columns - 1) / 2) * STEP + roll(-0.35, 0.35) * (isPlace[i] ? 0.4 : 1), z: -rowAt(row) - setBack(i) };
  });
  const rows = Math.ceil(count / columns);
  const end = places.at(-1);

  const fans = stops.map((stop) => (stop.kind === 'moment' ? fanOf(stop) : undefined));
  const knots = [];
  const marks = places.map(({ x, z }, i) => {
    const way = Math.floor(i / columns) % 2 ? -1 : 1;
    if (isPlace[i]) knots.push([x - way * PASS.half, z]);
    knots.push([x, z]);
    const mark = knots.length - 1;
    const next = places[i + 1];
    if (!next || Math.floor(i / columns) === Math.floor((i + 1) / columns)) {
      if (isPlace[i]) knots.push([x + way * PASS.half, z]);
      return mark;
    }
    const half = fans[i] ? Math.max(...fans[i].map((card) => way * card.x + card.size[0] / 2)) : isPlace[i] ? PLACE.half + 0.5 : GARLAND.half + 0.1;
    const out = way * (half + 0.95);
    knots.push([x + way * (half + 0.1), z + 0.04], [x + out, z - 1.05], [next.x + mix(out, way * 2.1, 0.4), next.z + 1.5], [next.x + way * 1.1, next.z + 0.2]);
    return mark;
  });
  const curve = new THREE.CatmullRomCurve3(knots.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const legs = places.slice(1).map((_, i) => {
    const points = Array.from({ length: PIECE + 1 }, (__, k) => curve.getPoint(mix(marks[i], marks[i + 1], k / PIECE) / (knots.length - 1)));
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
    .map((row) => ({ middle: BANK - rowAt(row + 1), phase: row * 1.7, half: 0.72 }));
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
  const stitchesIn = (progress) => {
    const leg = Math.min(legs.length - 1, Math.floor(progress));
    return seams[leg].many / legs[leg].lengths.at(-1);
  };
  const seamAt = (spot) => {
    const leg = Math.max(0, seams.findLastIndex(({ first }) => first <= spot));
    return pathAt(leg + clamp((spot - seams[leg].first) / seams[leg].many));
  };
  const stitches = seams.flatMap(({ first, many }, leg) => Array.from({ length: many }, (_, i) => ({ from: seamAt(first + i + HOLE), to: seamAt(first + i + 1 - HOLE), leg })));

  const sites = stops.flatMap(({ kind, id }, i) => (kind === 'place' ? [{ ...settlePlace(id, places[i], landAt, isWide), at: i }] : []));
  const toSite = (x, z) => sites.reduce((near, site) => Math.min(near, Math.hypot(Math.max(0, Math.abs(x - site.x) - PLACE.half * site.size), Math.max(0, z - site.z - PLACE.front * site.size, site.z - PLACE.rear * site.size - z))), 9);
  const ponds = acts.flatMap((act, leg) => {
    if (act !== 'boat') return [];
    return [Array.from({ length: 33 }, (_, i) => {
      const part = i / 32;
      const { x, z } = pathAt(leg + POND.from + (POND.to - POND.from) * part);
      const half = 1.12 * Math.sin(part * Math.PI) ** 0.42 * (1 + 0.1 * Math.sin(part * 15 + leg)) + 0.02;
      return { x, z, half: Math.max(0.02, Math.min(half, toSite(x, z) - 0.14)) };
    })];
  });
  const trail = legs.slice(0, -1).flatMap(({ points }, leg) => points.filter((_, k) => k % 3 === 0).map(({ x, z }) => ({ x, z, zone: zones[leg] })));
  trail.push({ x: end.x, z: end.z, zone: zones.at(-1) });
  const sparse = trail.filter((_, i) => i % 2 === 0 || i === trail.length - 1);
  const zoneGaps = (x, z) => {
    const gaps = [9801, 9801, 9801, 9801];
    for (const point of sparse) {
      const [wide, deep] = [point.x - x, point.z - z];
      const far = wide * wide + deep * deep;
      if (far < gaps[point.zone]) gaps[point.zone] = far;
    }
    return gaps.map(Math.sqrt);
  };
  const zoneAt = (x, z) => {
    const gaps = zoneGaps(x, z);
    return gaps.indexOf(Math.min(...gaps));
  };
  const toTrail = (x, z) => {
    let near = Infinity;
    for (const point of trail) {
      const [wide, deep] = [point.x - x, point.z - z];
      near = Math.min(near, wide * wide + deep * deep);
    }
    return Math.sqrt(near);
  };
  const toRiver = (x, z) => rivers.reduce((near, river) => Math.min(near, Math.abs(z - riverAt(river, x)) - river.half), ponds.flat().reduce((near, spot) => Math.min(near, Math.hypot(spot.x - x, spot.z - z) - spot.half), Infinity));
  const standing = places.map(({ x, z }, i) => ({ x, z, kind: stops[i].kind }));
  const inFootprint = (x, z, more = 0) => standing.some((stop) => {
    if (stop.kind === 'end') return Math.abs(x - stop.x) < 2.1 + more && z > stop.z - 3.6 - more && z < stop.z + 1 + more;
    const half = stop.kind === 'chapter' ? 2.5 : stop.kind === 'place' ? PLACE.half + 0.25 : stop.kind === 'start' ? 1.6 : 2;
    const back = stop.kind === 'moment' ? 3.2 : stop.kind === 'place' ? depth + 0.2 : 1.7;
    return Math.abs(x - stop.x) < half + more && z > stop.z - back - more && z < stop.z + 1.1 + more;
  });
  const size = sizeFor(isWide);
  const room = createRoom();
  const landed = (own) => ({ ...own, y: landAt(own.x) });
  const decks = bridges.map((bridge) => solid(bridge.x, bridge.z, { hx: 0.47, hz: bridge.half, turn: bridge.turn, low: -0.2, high: 1, own: bridge }));
  const pads = standing.map(({ kind, x, z }) => (kind === 'chapter' ? [-1, 1].map((side) => ({ x: x + side * 1.15, z: z - 1.3 })) : undefined));
  const flatOf = (stop, card) => {
    const turn = card.turn * 0.7;
    const [broad, tall] = card.size;
    return solid(stop.x + card.x - Math.sin(turn) * tall * 0.5, stop.z + card.z - Math.cos(turn) * tall * 0.5, { hx: broad / 2 + 0.05, hz: tall / 2 + 0.05, turn, low: -0.1, high: tall + 0.5 });
  };
  const cards = standing.flatMap((stop, i) => fans[i]?.map((card) => ({ ...card, x: stop.x + card.x, z: stop.z + card.z, body: flatOf(stop, card) })) ?? []);
  const school = first < 0 ? undefined : { ...settleSchool(places[first], landAt, isWide), at: first };
  const snug = places.map(({ x, z }) => sites.some((site) => Math.abs(site.x - x) < STEP + 1 && Math.abs(site.z - z) < 5));
  const campus = [...(school ? reserveSchool(school) : []), ...sites.flatMap(reservePlace)];
  const facesSchool = (x, z, half, spread, deep) => {
    if (!school) return false;
    const behind = places[first].z - z;
    return behind > -14 && behind < deep && Math.abs(x - school.x) < half + Math.max(0, behind) * spread;
  };
  const inYard = (x, z) => school && Math.abs(x - school.x) < 4.6 && z > places[first].z - 6 && z < places[first].z + 9;
  const still = [...campus, ...cards.map(({ body }) => body), ...pads.flatMap((pair) => pair?.map((pad) => solid(pad.x, pad.z, { r: 0.54, high: 3 })) ?? []), ...standing.flatMap(({ kind, x, z }) => (kind === 'chapter' ? [-1, 1].map((side) => solid(x + side * GARLAND.half, z - GARLAND.back, { r: 0.24, high: 3 })) : []))];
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
    if (front < 3.4) return aside < 1.8 + size + (stop.kind === 'chapter' || stop.kind === 'place' ? 0.9 : 0);
    return front < 8.4 && aside < 0.62 * (8.4 - front) + size;
  });
  const onLabel = (x, z) => labels.some((label, i) => stops[i].place && Math.abs(x - label.x) < 1.9 && z > label.z - 0.76 && z < label.z + 0.9);
  const hides = (x, z, half, reach) => {
    for (const point of trail) {
      const front = z - point.z;
      if (front > 0.2 && front < reach && Math.abs(x - point.x) < half) return true;
    }
    return false;
  };
  const toEdge = (x, z) => Math.min(x - edges.left, edges.right - x, z - edges.far, edges.near - z);

  const parks = [];
  for (let turn = 0; turn < 90 && parks.length < Math.ceil((wide * (edges.near - edges.far)) / 74); turn += 1) {
    const [x, z, radius] = [roll(edges.left + 2, edges.right - 2), roll(edges.far + 2, edges.near - 2), roll(1.7, 2.7)];
    if (toRiver(x, z) > radius * 0.6 && toEdge(x, z) > radius * 0.9 && parks.every((park) => Math.hypot(park.x - x, park.z - z) > park.radius + radius + 0.6)) parks.push({ x, z, radius, phase: roll(0, 9), zone: zoneAt(x, z) });
  }
  const inPark = (x, z) => parks.some((park) => Math.hypot(park.x - x, (park.z - z) * 1.25) < park.radius * 0.94);

  const roads = [];
  const paved = (road) => road.slice(1).map(([x, z], i) => {
    const [a, b] = road[i];
    return solid((a + x) / 2, (b + z) / 2, { hx: Math.hypot(x - a, z - b) / 2, r: 0.25, turn: Math.atan2(b - z, x - a), low: -1, high: landAt(x) + 0.62, what: 'road' });
  });
  const walls = still.filter(({ x, low }) => low < landAt(x) + 0.7);
  const crossOf = (road) => paved(road).filter((one) => walls.some((other) => gapOf(one, other) < 0.08)).length;
  const roomAt = (x, z) => {
    const wheel = solid(x, z, { r: 0.25 });
    return walls.reduce((least, other) => Math.min(least, gapOf(wheel, other)), 9);
  };
  const dodge = (road, axis) => {
    const path = road.map((point) => [...point]);
    const needAt = (i, side) => {
      for (let far = 0; far < 3; far += 0.06) {
        const [x, z] = path[i].map((value, k) => value + (k === axis ? side * far : 0));
        const [a, b] = path[i + 1]?.map((value, k) => value + (k === axis ? side * far : 0)) ?? [x, z];
        if (Math.min(roomAt(x, z), roomAt((x + a) / 2, (z + b) / 2), roomAt(a, b)) >= 0.12) return far;
      }
      return 9;
    };
    for (let turn = 0; turn < 8; turn += 1) {
      const from = path.findIndex((_, i) => needAt(i, 1) > 0);
      if (from < 0) break;
      let to = from;
      while (to < path.length - 1 && needAt(to + 1, 1) > 0) to += 1;
      const [plus, minus] = [1, -1].map((side) => Math.max(...path.slice(from, to + 1).map((_, k) => needAt(from + k, side))));
      if (Math.min(plus, minus) > 3) break;
      const push = plus <= minus ? plus : -minus;
      path.forEach((point, i) => {
        const off = Math.max(from - i, i - to - 1, 0);
        point[axis] += push * smooth(clamp(1 - off / 5));
      });
    }
    return path;
  };
  const thread = (road, axis) => {
    const asides = Array.from({ length: 53 }, (_, k) => (k - 26) * 0.1);
    const costs = road.map((point, i) => asides.map((aside) => {
      const spot = point.map((value, k) => value + (k === axis ? aside : 0));
      const next = road[i + 1]?.map((value, k) => value + (k === axis ? aside : 0)) ?? spot;
      const free = Math.min(roomAt(...spot), roomAt((spot[0] + next[0]) / 2, (spot[1] + next[1]) / 2), 0.3);
      return (free < 0.14 ? 60 + (0.14 - free) * 90 : 0.3 - free) + aside * aside * 0.05;
    }));
    const from = [];
    const total = costs.reduce((before, own) => own.map((cost, k) => {
      let [least, at] = [Infinity, k];
      for (let n = Math.max(0, k - 6); n <= Math.min(asides.length - 1, k + 6); n += 1) {
        const sum = before[n] + ((n - k) * 0.1) ** 2 * 6;
        if (sum < least) [least, at] = [sum, n];
      }
      (from.at(-1)?.length < asides.length ? from.at(-1) : from[from.push([]) - 1]).push(at);
      return least + cost;
    }), asides.map(() => 0));
    let at = total.indexOf(Math.min(...total));
    const path = road.map((point) => [...point]);
    for (let i = road.length - 1; i >= 0; i -= 1) {
      path[i][axis] += asides[at];
      at = from[i][at];
    }
    return path;
  };
  const pave = (lay, axis) => {
    let best;
    [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].some((shift) => [1, 0.5, 1.4].some((bend) => {
      const road = lay(shift, bend);
      const crossed = crossOf(road);
      if (!best || crossed < best.crossed) best = { road, crossed };
      return !crossed;
    }));
    if (best.crossed) {
      [() => dodge(best.road, axis), () => thread(lay(0, 1), axis)].forEach((turn) => {
        if (!best.crossed) return;
        const road = turn();
        const crossed = crossOf(road);
        if (crossed < best.crossed) best = { road, crossed };
      });
    }
    roads.push(best.road);
  };
  for (let row = 0; row < rows - 1; row += 1) {
    if (row % 2) pave((shift, bend) => Array.from({ length: 49 }, (_, i) => [edges.left + (wide * i) / 48, BANK - rowAt(row + 1) + shift + 0.5 * bend * Math.sin(i * 0.21 + row)]), 1);
  }
  for (let i = 1; i < columns; i += 1) {
    const middle = (i - columns / 2) * STEP;
    pave((shift, bend) => Array.from({ length: 49 }, (_, k) => {
      const z = edges.near + ((edges.far - edges.near) * k) / 48;
      return [middle + shift + 0.7 * bend * Math.sin(z * 0.24 + i * 2), z];
    }), 0);
  }
  const toPond = ([x, z]) => ponds.flat().reduce((near, spot) => Math.min(near, Math.hypot(spot.x - x, spot.z - z) - spot.half), Infinity) - QUAY.far;
  const toBank = (x, z) => rivers.reduce((near, river) => Math.min(near, Math.abs(z - riverAt(river, x)) - river.half), Infinity);
  const pullBack = (points) => {
    let far = 0;
    let isWet = false;
    for (let i = points.length - 1; i > 0; i -= 1) {
      const [[x, z], [a, b]] = [points[i], points[i - 1]];
      const long = Math.hypot(a - x, b - z);
      for (let step = 0; step < long; step += 0.06) {
        const spot = [mix(x, a, step / long), mix(z, b, step / long)];
        const bank = toBank(...spot);
        if (!isWet && far + step > QUAY.near) return points;
        isWet ||= bank < 0;
        if (isWet && bank > QUAY.far) return [...points.slice(0, i), spot];
      }
      far += long;
    }
    return isWet ? [] : points;
  };
  const quays = [];
  const shores = [];
  roads.splice(0).forEach((road) => {
    const parts = [{ points: [], ends: [false, false] }];
    road.forEach((point, i) => {
      const before = road[i - 1];
      const isDry = toPond(point) > 0;
      if (before && isDry !== toPond(before) > 0) {
        let [dry, wet] = isDry ? [point, before] : [before, point];
        for (let turn = 0; turn < 9; turn += 1) {
          const half = [(dry[0] + wet[0]) / 2, (dry[1] + wet[1]) / 2];
          if (toPond(half) > 0) dry = half;
          else wet = half;
        }
        if (isDry) parts.push({ points: [dry], ends: [true, false] });
        else {
          parts.at(-1).points.push(dry);
          parts.at(-1).ends[1] = true;
        }
      }
      if (isDry) parts.at(-1).points.push(point);
    });
    parts.forEach((part) => {
      if (part.ends[1]) part.points = pullBack(part.points);
      if (part.ends[0]) part.points = pullBack(part.points.reverse()).reverse();
    });
    parts.filter(({ points }) => points.length > 1 && measure(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).at(-1) > QUAY.long).forEach(({ points, ends }) => {
      roads.push(points);
      shores.push(ends);
      if (ends[0]) quays.push({ x: points[0][0], z: points[0][1], r: QUAY.r });
      if (ends[1]) quays.push({ x: points.at(-1)[0], z: points.at(-1)[1], r: QUAY.r });
    });
  });
  const toRoad = (x, z) => {
    let near = Infinity;
    for (const road of roads) {
      for (const [a, b] of road) near = Math.min(near, (a - x) * (a - x) + (b - z) * (b - z));
    }
    return Math.sqrt(near);
  };

  yield;
  const rests = restsOf(stops, { places, pads }, ({ photos }) => (photos.length ? sizeOf(photos[0])[0] / 2 : 0.85), isWide);
  const long = (leg) => legs[leg].lengths.at(-1);
  rests.forEach((pair, i) => {
    if (stops[i].kind === 'chapter') return;
    const lines = [i - 1, i].flatMap((leg) => (leg >= 0 && leg < legs.length ? legs[leg].points : [])).filter((point) => Math.hypot(point.x - places[i].x, point.z - places[i].z) < 3);
    const gapAt = (x, z) => lines.reduce((near, point) => Math.min(near, Math.hypot(point.x - x, point.z - z)), 9);
    pair.forEach((own, k) => {
      const [x, z] = own;
      if (gapAt(x, z) >= SOLE) return;
      const spots = SHUFFLE.map(([dx, dz]) => [x + dx * (k ? 1 : -1), z + dz]);
      pair[k] = spots.find(([a, b]) => gapAt(a, b) >= SOLE) ?? spots.reduce((best, spot) => (gapAt(...spot) > gapAt(...best) ? spot : best), own);
    });
  });
  yield;
  room.take(decks);
  room.take(cards.map(({ body }) => body));
  room.take(campus);
  rivers.forEach((river) => room.take(Array.from({ length: Math.ceil(wide / 0.4) }, (_, i) => {
    const x = edges.left + 0.2 + i * 0.4;
    return solid(x, riverAt(river, x), { r: river.half + 0.06, low: -1, high: landAt(x) + 0.12, what: 'water' });
  })));
  room.take(ponds.flat().map(({ x, z, half }) => solid(x, z, { r: half + 0.08, low: -1, high: landAt(x) + 0.12, what: 'water' })));
  roads.forEach((road) => room.take(paved(road)));
  room.take(quays.map(({ x, z, r }) => solid(x, z, { r: r + 0.04, low: -1, high: landAt(x) + 0.62, what: 'road' })));
  room.take([solid((edges.left + edges.right) / 2, edges.far + 0.6, { hx: wide * 1.4, hz: 1.24, low: -1, high: 4, what: 'hill' })]);
  standing.forEach(({ kind, x, z }, i) => {
    const y = landAt(x);
    if (kind === 'start') room.take([solid(x - 0.95, z - 0.3, { r: 0.46, high: y + 1 })]);
    if (kind === 'end') room.take([solid(x, z - 15 * HEART, { hx: 1.1, hz: 0.6, high: y + 3.2 })]);
    if (kind !== 'chapter') return;
    room.take([solid(x, z - GARLAND.back - 0.2, { hx: GARLAND.half + 0.2, hz: 0.42, high: y + 3.1, what: 'garland' }), ...pads[i].map((pad) => solid(pad.x, pad.z, { r: 0.54, high: y + 1.6 }))]);
    room.take(reserveShow(zones[i], { x, z }, y, isWide, snug[i]));
  });
  const pins = standing.flatMap(({ kind, x, z }, i) => {
    if (kind === 'end') return [{ x, z: z - 0.7, kind, at: i }];
    return kind === 'moment' ? [{ x: x + fans[i][0].size[0] / 2 + 0.14, z: z - BEHIND + 0.02, kind, at: i }] : [];
  });
  room.take(pins.map(({ x, z }) => solid(x, z, { r: 0.14, high: landAt(x) + 0.7 })));
  room.take(rests.map(([[x, z]]) => solid(x - 0.05, z, { hx: 0.42 * size, hz: 0.05, r: 0.14, high: landAt(x) + 1.7 * size, what: 'step' })));
  room.take(rests.flatMap((pair) => pair.map(([x, z]) => solid(x, z, { r: 0.36 * size, high: landAt(x) + 1.3 * size, what: 'step' }))));
  const berths = legs.map(() => ({ anchors: [], park: 0 }));
  const spotAt = (leg, part) => {
    const here = pathAt(leg + clamp(part, 0, 0.9999));
    let [x, z] = [here.x, here.z];
    berths[leg].anchors.forEach((own) => {
      const near = clamp(1 - Math.abs(part - own.at) / 0.17);
      x += own.x * near * near * (3 - 2 * near);
      z += own.z * near * near * (3 - 2 * near);
    });
    return { ...here, x, z, y: landAt(x) + bridgeAt(x, z), leg, part: clamp(part, 0, 0.9999) };
  };
  const track = { pathAt, landAt, bridgeAt, spotAt, berths, long, legs: legs.length, acts, rests, pins, sites };
  const isRoad = ({ what }) => what === 'road';
  const isLoose = ({ what }) => what === 'road' || what === 'show';
  const views = [...cards.map(({ x, z, size: [broad] }) => ({ x, z, half: broad / 2 + 0.24 })), ...(school ? [{ x: school.x, z: school.z, half: SCHOOL.half * school.size }] : []), ...sites.map(({ x, z, size }) => ({ x, z, half: PLACE.half * size }))];
  const veils = (x, z) => views.some((view) => z > view.z + 0.1 && z < view.z + 6 && Math.abs(x - view.x) < view.half);
  const isInFront = (x, z) => sites.some((site) => {
    const front = z - site.z;
    return front > 0 && front < (isWide ? 7 : 15) && Math.abs(x - site.x) < (PLACE.half * site.size + 0.35) * (1 - front / 22);
  });
  const moor = (act, leg) => {
    const list = STANDS[act];
    const isFit = (body) => [() => false, isRoad, isLoose].findIndex((skip) => room.isFree(body, { gap: 0.04, skip: (one) => (act === 'plane' && one.own === leg) || skip(one) }));
    const anchors = (list?.at ?? []).map((at) => {
      const here = pathAt(leg + at);
      const [sin, cos] = [Math.sin(here.turn), Math.cos(here.turn)];
      const front = sin > 0 ? -1 : 1;
      let best;
      list.asides.some((aside) => [0, -0.4, 0.4, -0.8, 0.8].some((ahead) => {
        const side = aside * (list.isFront ? front : 1);
        const own = { at, x: cos * side + sin * ahead, z: cos * ahead - sin * side };
        const [x, z] = [here.x + own.x, here.z + own.z];
        const inner = side > 0 ? -1 : 1;
        const body = list.body.map(([dx, dz, more]) => solid(x + cos * dx * inner + sin * dz, z - sin * dx * inner + cos * dz, { turn: here.turn, low: -1, high: landAt(x) + list.high, what: 'prop', ...more }));
        const level = act === 'zip' && isInFront(x, z) ? -1 : isFit(body);
        const veil = act === 'zip' && veils(x, z) ? 0.5 : 0;
        if (level >= 0 && (!best || level + veil < best.level + best.veil)) best = { ...own, body, level, veil };
        return level + veil === 0;
      }));
      return best;
    });
    if (anchors.some((own) => !own)) return undefined;
    if (act === 'zip' && Math.hypot(...['x', 'z'].map((axis) => anchors[1].body[0][axis] - anchors[0].body[0][axis])) < ZIP.least) return undefined;
    if (act !== 'spool') return { anchors, park: 0, body: anchors.flatMap(({ body }) => body), level: Math.max(...anchors.map(({ level }) => level)), more: anchors.reduce((sum, { veil = 0 }) => sum + veil * 5, act === 'zip' && grazes(anchors) ? 2.5 : 0) };
    const roll = (from, to, step, side) => Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i) => {
      const { x, z, turn } = spoolAt({ pathAt, long, berths: { [leg]: { park: side } } }, leg, Math.min(to, from + i * step));
      return solid(x, z, { hx: 0.6, hz: 0.41, turn, low: -1, high: landAt(x) + 0.95, what: 'prop' });
    });
    const run = { body: roll(SPOOL.from, SPOOL.to, 0.03, 1) };
    run.level = Math.max(0, isFit(run.body) - 1) - Number(isFit(run.body) < 0);
    const sides = [1, -1].map((park) => {
      const body = roll(SPOOL.to, 0.88, 0.01, park).slice(2);
      return { park, body, level: isFit(body) };
    }).filter(({ level }) => level >= 0).sort((a, b) => a.level - b.level);
    if (run.level < 0 || !sides.length) return undefined;
    return { anchors, park: sides[0].park, body: [...run.body, ...sides[0].body], level: Math.max(run.level - 1, sides[0].level), more: Math.min(1, run.level) * 0.15 };
  };
  const grazes = ([from, to]) => Array.from({ length: 13 }, (_, i) => (i + 0.5) / 13).some((part) => {
    const [x, z] = ['x', 'z'].map((axis) => mix(from.body[0][axis], to.body[0][axis], part));
    const line = landAt(x) + mix(ZIP.high, ZIP.low, part);
    return !room.isFree([solid(x, z, { r: 0.3 * size, low: line - 1.6 * size, high: line })], { skip: (one) => one.what === 'step' || isLoose(one) });
  });
  const blocks = [];
  const approach = createRoute({ ...track, acts: acts.map((act) => (act === 'heart' ? act : 'walk')) }, stops, size);
  yield;
  for (const [leg, act] of acts.entries()) {
    const parts = act === 'heart' ? Array.from({ length: 48 }, (_, i) => (i + 0.5) / 48) : [0.015, 0.04, 0.065, 0.09, 0.115, 0.86, 0.885, 0.91, 0.935, 0.96, 0.985];
    parts.forEach((part) => {
      const folk = [{}, {}];
      approach(leg + part, {}, folk, {});
      room.take(folk.map(({ x, y, z }) => solid(x, z, { r: 0.28 * size, low: y - 0.05, high: y + 1.4 * size, what: 'step', own: leg })));
    });
    yield;
  }
  for (const [leg, act] of acts.entries()) {
    yield;
    if (act === 'boat') {
      berths[leg].anchors = [PAPER.from + 0.03, PAPER.to - 0.03].flatMap((at) => {
        const here = pathAt(leg + at);
        const [sin, cos] = [Math.sin(here.turn), Math.cos(here.turn)];
        const push = [pads[leg], pads[leg + 1]].flatMap((pair) => pair ?? []).reduce((most, pad) => {
          const [dx, dz] = [pad.x - here.x, pad.z - here.z];
          const [ahead, aside] = [Math.abs(dx * sin + dz * cos), dx * cos - dz * sin];
          const short = ahead < 1.9 ? 1.42 - Math.abs(aside) : 0;
          return short > Math.abs(most) ? -Math.sign(aside) * Math.min(0.4, short) : most;
        }, 0);
        return push ? [{ at, x: cos * push, z: -sin * push, body: [] }] : [];
      });
      continue;
    }
    if (!STANDS[act]) continue;
    const usedOf = (name) => acts.slice(0, leg).filter((one) => one === name).length;
    const costOf = ([name, { level, more = 0 }]) => more + (name === 'plane' && level === 1 ? 0.2 : level * 3) + (name === acts[leg - 1] ? 0.9 : 0) + usedOf(name) * 0.22 - (name === act ? 0.12 : 0);
    const choices = [];
    for (const name of new Set([act, 'launch', 'zip', 'spool', 'plane'])) {
      const own = moor(name, leg);
      if (own) choices.push([name, own]);
      yield;
    }
    const choice = choices.reduce((best, own) => (costOf(own) < costOf(best) ? own : best), choices[0]);
    acts[leg] = choice?.[0] ?? 'walk';
    if (!choice) continue;
    berths[leg] = choice[1];
    if (acts[leg] !== 'plane' && choice[1].level > 0) blocks.push(...choice[1].body);
    room.take(choice[1].body);
  }
  const gates = berths.flatMap(({ anchors }, leg) => (acts[leg] === 'plane' ? anchors.map(({ body: [{ x, z }] }) => ({ x, z, at: leg + 0.5, reach: 1.1, wide: 0.95, isGate: true })) : []));
  const walk = createRoute(track, stops, size);
  const strides = [];
  for (let leg = 0, folk = [{}, {}], ride = {}; leg < legs.length; leg += 1) {
    yield;
    const many = Math.ceil(long(leg) / 0.13);
    for (let i = 0; i <= many; i += 1) {
      walk(Math.min(legs.length, leg + i / many), {}, folk, ride);
      strides.push(...folk.map(({ x, y, z }) => solid(x, z, { r: 0.33 * size, low: y - 0.05, high: y + 1.6 * size, what: 'step' })));
      const [{ x, y, z }] = folk;
      const seam = pathAt(leg + Math.max(0, i / many - 0.9 / long(leg)));
      if (Math.hypot(seam.x - x, seam.z - z) > 1) strides.push(...[0.3, 0.6].map((part) => solid(mix(seam.x, x, part), mix(seam.z, z, part), { r: 0.14, low: -1, high: mix(landAt(seam.x) + 0.2, y + 0.9, part), what: 'step' })));
      if (ride.grown > 0) strides.push(solid(ride.x, ride.z, { hx: 0.74, hz: 1.22, turn: ride.turn, low: ride.y - 0.12 - Math.abs(Math.sin(ride.pitch)) * 1.1, high: ride.y + 0.9, what: 'walk' }));
    }
  }
  yield;
  room.take(strides);
  yield;
  room.take(legs.flatMap(({ points }) => points.slice(1).map((point, k) => solid((point.x + points[k].x) / 2, (point.z + points[k].z) / 2, {
    hx: Math.hypot(point.x - points[k].x, point.z - points[k].z) / 2, r: 0.09, turn: Math.atan2(points[k].z - point.z, point.x - points[k].x), low: -1, high: landAt(point.x) + bridgeAt(point.x, point.z) + 0.2, what: 'seam',
  }))));

  yield;
  const pools = standing.map((stop, i) => {
    if (stop.kind !== 'chapter' || zones[i] !== 1) return undefined;
    const [near, far, want, front, deep] = aspect < 1 || snug[i] ? [1.85, 2.5, 0.92, 2.3, 3.4] : [2.75, 4.3, 1.2, 1.5, 2.5];
    return [-1, 1].map((side) => {
      let best;
      for (let a = near; a <= far; a += 0.15) {
        for (let back = front; back <= 4.7; back += 0.15) {
          const [x, z] = [stop.x + side * a, stop.z - back];
          const isBridged = bridges.some((bridge) => Math.hypot(bridge.x - x, bridge.z - z) < bridge.half + want);
          const room = Math.min(toTrail(x, z) - 0.36, toRiver(x, z) - 0.12, toRoad(x, z) - 0.42, toEdge(x, z) - 0.5, onCard(x, z, want + 0.1) ? 0 : 9, isBridged ? 0.4 : 9, toSite(x, z) - 0.48);
          const score = Math.min(want, room) * 3 - Math.abs(a - mix(near, far, side > 0 ? 0.62 : 0.42)) * 0.3 - Math.abs(back - deep) * 0.22;
          if (!best || score > best.score) best = { x, z, score, reach: clamp(room, want * 0.74, want) };
        }
      }
      return best;
    });
  });
  pools.forEach((pair, i) => {
    if (!pair) return;
    room.take(pair.map(({ x, z, reach }) => solid(x, z, { r: reach + 0.42, low: -1, high: landAt(x) + 2.2, what: 'pool' })));
    const [left, right] = pair;
    room.take(Array.from({ length: 15 }, (_, k) => {
      const u = 0.08 + (k / 14) * 0.84;
      const y = landAt(standing[i].x) + 4 * u * (1 - u) * ((isWide ? 2.15 : 2.75) + 1.35) - 1.35;
      return solid(mix(left.x, right.x, u), mix(left.z, right.z, u) + Math.sin(u * Math.PI) * 0.2, { r: 0.85, low: y - 0.7, high: y + 0.9, what: 'whales' });
    }));
  });
  const inPool = (x, z, more = 0) => pools.some((pair) => pair?.some((pool) => Math.hypot(pool.x - x, pool.z - z) < pool.reach + more));

  yield;
  const crossings = [];
  roads.forEach((road) => rivers.forEach((river) => road.slice(1).forEach(([x, z], i) => {
    const [a, b] = road[i];
    const [before, after] = [b - riverAt(river, a), z - riverAt(river, x)];
    if (before * after > 0) return;
    const part = before / (before - after || 1);
    const [cx, cz] = [a + (x - a) * part, b + (z - b) * part];
    if (toTrail(cx, cz) > 1.35) crossings.push({ x: cx, z: cz, turn: Math.atan2(x - a, z - b), zone: zoneAt(cx, cz) });
  })));
  crossings.forEach((own) => room.take(bodyOf('crossing', { ...landed(own), size: 1 }, own, 'crossing')));

  const landmarks = [];
  const spots = [];
  for (let x = edges.left + 1.8; x < edges.right - 1.6; x += 0.55) {
    yield;
    for (let z = edges.far + 2.6; z < edges.near - 2; z += 0.55) {
      if (inFootprint(x, z, 1) || isClose(x, z, 1) || hides(x, z, 1.7, 5) || inPool(x, z, 1.7) || facesSchool(x, z, 4.4, 0.2, 11)) continue;
      const room = Math.min(toTrail(x, z) - 0.2, toRiver(x, z) + 0.2, toEdge(x, z) + 0.4);
      if (room > 1.25) spots.push({ x, z, room: room + roll(0, 0.5) });
    }
  }
  spots.sort((a, b) => b.room - a.room);
  spots.forEach((spot) => { spot.zone = zoneAt(spot.x, spot.z); });
  const build = (list, most, own) => list.forEach(({ x, z, zone }) => {
    const { sights } = WORLDS[zone];
    const used = landmarks.filter((mark) => mark.zone === zone).length;
    if (landmarks.length >= most || used >= own || landmarks.some((other) => Math.hypot(other.x - x, other.z - z) < 5.6)) return;
    const mark = { x, z, zone, kind: sights[used] };
    const body = bodyOf(mark.kind, landed(mark), mark, 'mark');
    if (!room.isFree(body, { gap: 0.08 })) return;
    room.take(body);
    landmarks.push(mark);
  });
  yield;
  build(spots, 4, 1);
  yield;
  build(spots, 9, 3);

  const raw = [];
  const cell = 1.06;
  for (let gx = edges.left + 0.7; gx < edges.right - 0.5; gx += cell) {
    yield;
    for (let gz = edges.near - 0.6; gz > edges.far + 1.2; gz -= cell) {
      const [x, z] = [gx + roll(-0.3, 0.3), gz + roll(-0.3, 0.3)];
      const [chance, kind, size, turn, tint] = [roll(), roll(), roll(), roll(-1, 1), roll()];
      if (inFootprint(x, z) || onLabel(x, z) || inPool(x, z, 0.55) || landmarks.some((mark) => Math.hypot(mark.x - x, mark.z - z) < 1.75)) continue;
      const near = toTrail(x, z);
      const world = WORLDS[zoneAt(x, z)];
      const pick = (list) => list[Math.floor(kind * list.length)];
      const isLow = inSight(x, z) || hides(x, z, 0.8, 2.3);
      const add = (own, scale) => raw.push({ kind: own, x, z, size: scale * sizeIn(own), turn, tint, isLow });
      if (near < 0.62 || toRiver(x, z) < 0.24) continue;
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
        const home = pick(world.homes);
        if (HOUSES.has(home) && facesSchool(x, z, 7, 0.62, 26)) add(pick(world.grove), 0.72 + size * 0.5);
        else {
          add(home, 0.82 + size * 0.36);
          raw.at(-1).turn *= 0.3;
        }
      } else if (chance < 0.74) add(pick(world.lone), 0.6 + size * 0.42);
    }
  }

  const prints = [];
  const isPassing = ({ what }) => what === 'step' || what === 'show';
  const layLoose = (photo, a, b, leg, lean, skip) => {
    if (inFootprint(a, b, 0.2) || inPool(a, b, 0.6) || toRiver(a, b) < 0.5 || toTrail(a, b) < 0.82 || toEdge(a, b) < 0.6 || prints.some((other) => Math.hypot(other.x - a, other.z - b) < 1.35) || onCard(a, b, 0.62)) return false;
    const [broad, tall] = sizeOf(photo, LOOSE, LOOSE * 1.2);
    const own = { photo, x: a, z: b, lean, leg, half: [broad / 2, tall / 2] };
    const body = [solid(a, b, { hx: broad / 2 + 0.03, hz: tall / 2 + 0.03, turn: lean, low: -1, high: landAt(a) + 0.14, own })];
    if (!room.isFree(body, { gap: 0.05, skip })) return false;
    room.take(body);
    prints.push(own);
    return true;
  };
  yield;
  loose.forEach((photos, leg) => photos.forEach((photo, i) => {
    const part = (i + 1) / (photos.length + 1);
    for (let turn = 0; turn < 60; turn += 1) {
      const wider = clamp((turn - 12) / 48);
      const { x, z, turn: way } = pathAt(leg + clamp(part + roll(-0.06, 0.06) * (1 + wider * 7), 0.02, 0.98));
      const side = ((i + leg + turn) % 2 ? 1 : -1) * roll(0.95, 1.6 + wider * 1.4);
      if (layLoose(photo, x + Math.cos(way) * side, z - Math.sin(way) * side, leg, roll(-0.4, 0.4))) return;
    }
    const middle = pathAt(leg + part);
    const lean = roll(-0.3, 0.3);
    if ([undefined, isPassing].some((skip) => WIDER.some(([dx, dz]) => layLoose(photo, middle.x + dx, middle.z + dz, leg, lean, skip)))) return;
    prints.push({ photo, x: middle.x, z: middle.z + 1.2, lean, leg, half: sizeOf(photo, LOOSE, LOOSE * 1.2).map((value) => value / 2) });
  }));
  const settle = (own, { shifts = SHIFTS, sizes = [1], isRight = () => true, gap = 0.035, what = 'thing', skip } = {}) => {
    for (const grown of sizes) {
      for (const [dx, dz] of shifts) {
        const spot = { ...own, x: own.x + dx, z: own.z + dz, size: own.size * grown };
        if (!isRight(spot)) continue;
        const body = bodyOf(spot.kind, landed(spot), spot, what);
        if (!room.isFree(body, { gap, skip })) continue;
        room.take(body);
        return spot;
      }
    }
    return undefined;
  };
  const rank = ({ kind, isLow }) => (isLow ? 50 : 0) + (ORDER.includes(kind) ? ORDER.indexOf(kind) : 20);
  const items = [];
  for (const own of raw.sort((a, b) => rank(a) - rank(b))) {
    const item = settle(own, {
      sizes: [1, 0.9, 0.8, 0.7],
      isRight: ({ x, z }) => toEdge(x, z) > 0.4 && !inFootprint(x, z) && !onLabel(x, z) && (own.isLow || !(inSight(x, z) || hides(x, z, 0.8, 2.3))),
    });
    if (item) items.push(item);
    yield;
  }

  const critters = [];
  const roam = (kind, x, z) => {
    const r = GIRTH[kind];
    if (!r) return [{ x, z, next: [] }];
    const at = (a, b, more = {}) => solid(a, b, { r, low: landAt(a) + 0.02, high: landAt(a) + 0.45, what: 'critter', ...more });
    const spots = Array.from({ length: 15 }, (_, i) => {
      const reach = i ? 0.2 + (i % 3) * 0.19 : 0;
      return { x: x + Math.cos(i * 2.4) * reach, z: z + Math.sin(i * 2.4) * reach, next: [] };
    }).filter((spot) => room.isFree([at(spot.x, spot.z)], { gap: 0.04 }));
    const lane = (a, b) => at((a.x + b.x) / 2, (a.z + b.z) / 2, { hx: Math.hypot(a.x - b.x, a.z - b.z) / 2, turn: Math.atan2(a.z - b.z, b.x - a.x) });
    spots.forEach((one, i) => spots.slice(0, i).forEach((two, k) => {
      if (!room.isFree([lane(one, two)], { gap: 0.03 })) return;
      one.next.push(k);
      two.next.push(i);
    }));
    const [first] = spots;
    if (!first || first.next.length < 2) return undefined;
    const known = [first, ...first.next.map((k) => spots[k])];
    const list = known.map((spot) => ({ x: spot.x, z: spot.z, next: spot.next.map((k) => known.indexOf(spots[k])).filter((k) => k >= 0) }));
    room.take(list.flatMap((spot, i) => spot.next.filter((k) => k > i).map((k) => lane(spot, list[k]))));
    return list;
  };
  const move = (leg, tries, at) => {
    for (let turn = 0; turn < tries; turn += 1) {
      const [x, z] = at();
      const isClear = toRiver(x, z) > 0.5 && !inPool(x, z, 0.5) && toEdge(x, z) > 0.6 && !onLabel(x, z) && prints.every((print) => Math.hypot(print.x - x, print.z - z) > 1);
      if (!isClear || critters.some((other) => Math.hypot(other.x - x, other.z - z) < 0.9)) continue;
      const { folk } = WORLDS[zones[Math.min(zones.length - 1, leg)]];
      const kind = folk[critters.length % folk.length];
      const spots = roam(kind, x, z);
      if (!spots) continue;
      critters.push({ x: spots[0].x, z: spots[0].z, kind, seed: roll(), spots });
      return;
    }
  };
  for (let leg = 0; leg < legs.length - 1; leg += 1) {
    yield;
    [0.3, 0.68].forEach((part, i) => move(leg, 16, () => {
      const { x, z, turn } = pathAt(leg + part + roll(-0.13, 0.13));
      const side = ((leg + i) % 2 ? 1 : -1) * roll(0.7, 1.25);
      const [a, b] = [x + Math.cos(turn) * side, z - Math.sin(turn) * side];
      return inFootprint(a, b, 0.1) ? [edges.left, edges.far] : [a, b];
    }));
    const { x, z } = places[leg];
    move(leg, 12, () => [x + ((leg % 2) * 2 - 1) * roll(0.5, 1.9), z + roll(0.62, 1.25)]);
  }
  yield;
  const zebras = [];
  const besideRoad = (x, z) => {
    let near = 81;
    for (const road of roads) {
      for (let i = 1; i < road.length; i += 1) {
        const [[c, d], [a, b]] = [road[i - 1], road[i]];
        const [wide, deep] = [a - c, b - d];
        const part = clamp(((x - c) * wide + (z - d) * deep) / (wide * wide + deep * deep || 1));
        const [aside, along] = [x - c - wide * part, z - d - deep * part];
        near = Math.min(near, aside * aside + along * along);
      }
    }
    return Math.sqrt(near);
  };
  const bumps = legs.slice(0, -1).flatMap(({ points }, leg) => points.flatMap((point, i) => {
    const { x: a, z: b } = points[i + 1] ?? point;
    return [0, 0.5].map((part) => ({ x: mix(point.x, a, part), z: mix(point.z, b, part), at: leg + (i + part) / (points.length - 1) }));
  })).map((spot) => ({ ...spot, far: besideRoad(spot.x, spot.z) })).filter(({ far }) => far < 0.46);
  bumps.forEach(({ x, z, at, far }, i) => {
    const [before, after] = [bumps[i - 1], bumps[i + 1]].map((other) => (other && Math.abs(other.at - at) < 0.03 ? other.far : 9));
    if (far < 0.2 && far < before && far <= after) gates.push({ x, z, at, reach: 0.64, wide: 0.42, isGate: true });
  });
  yield;
  legs.slice(0, -1).forEach(({ points }) => roads.forEach((road) => road.slice(1).forEach(([x, z], i) => {
    const [a, b] = road[i];
    const [middle, depth] = [(a + x) / 2, (b + z) / 2];
    if (points.some((point) => (point.x - middle) ** 2 + (point.z - depth) ** 2 < 0.04) && toRiver(x, z) > 0.7 && zebras.every((other) => Math.hypot(other.x - x, other.z - z) > 1.6)) zebras.push({ x: (a + x) / 2, z: (b + z) / 2, turn: Math.atan2(x - a, z - b) });
  })));

  yield;
  const boats = rivers.flatMap((river, i) => [0.24, 0.72].flatMap((part, k) => {
    const want = edges.left + wide * (part + roll(-0.07, 0.07));
    const lane = (x, drift) => Array.from({ length: 9 }, (_, n) => {
      const at = x + (n / 4 - 1) * drift;
      return solid(at, riverAt(river, at), { hx: 0.56, hz: 0.24, low: landAt(at) - 0.05, high: landAt(at) + 0.62, what: 'boat' });
    });
    for (const drift of [0.7, 0.4, 0.18]) {
      for (let n = 0; n < 23; n += 1) {
        const x = want + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.32;
        const body = lane(x, drift);
        if (toEdge(x, riverAt(river, x)) < 1.4 || !room.isFree(body, WET)) continue;
        room.take(body);
        return [{ x, river, drift, phase: i * 2 + k * 2.4 + 1.2 }];
      }
    }
    return [];
  }));

  const aloft = { stars: [], gulls: [], darts: [], kites: [] };
  const sow = dice(5077);
  const sprouts = crossings.map((own) => ({ ...own, kind: 'crossing', size: 1, tint: sow() }));
  const patchAt = (x, z) => Math.sin(x * 0.9 + 1.7) * Math.cos(z * 0.8 - 0.6) + 0.5 * Math.sin(x * 2.3 - z * 1.9);
  const plant = (own, more = {}) => {
    const spot = settle(own, { shifts: NUDGES, gap: 0.02, what: 'plant', ...more });
    if (spot) sprouts.push(spot);
  };
  for (let gx = edges.left + 0.4; gx < edges.right - 0.3; gx += PATCH) {
    yield;
    for (let gz = edges.near - 0.3; gz > edges.far + 0.9; gz -= PATCH) {
      const [x, z, chance, kind, tint, grown] = [gx + sow(-0.26, 0.26), gz + sow(-0.26, 0.26), sow(), sow(), sow(), sow()];
      const near = toTrail(x, z);
      const lush = patchAt(x, z) * 0.22 + (inPark(x, z) ? 0.3 : 0.16) + (near < 3.4 ? 0.12 : 0);
      if (chance > lush || near < 0.5 || toRiver(x, z) < 0.24 || toRoad(x, z) < 0.36 || onLabel(x, z) || inFootprint(x, z, -0.5) || inPool(x, z, 0.24)) continue;
      const zone = zoneAt(x, z);
      plant({ kind: SPROUTS[zone].find(([, most]) => kind <= most)[0], x, z, zone, size: 0.78 + grown * 0.5, turn: tint * 40, tint });
    }
  }
  yield;
  const isFront = (x, z) => standing.some((stop) => Math.abs(stop.x - x) < 2.5 && z > stop.z - 0.2 && z < stop.z + 5);
  rivers.forEach((river) => {
    for (let x = edges.left + 0.5; x < edges.right - 0.4; x += 0.62) {
      const [chance, tint, grown, shift] = [sow(), sow(), sow(), sow(-0.2, 0.2)];
      const side = chance < 0.5 ? 1 : -1;
      const at = x + shift;
      const isBusy = (z, room) => toTrail(at, z) < room || toRoad(at, z) < 0.55 || bridges.some((bridge) => Math.abs(bridge.x - at) < 1.4);
      const [bank, float] = [riverAt(river, at) + side * (river.half + 0.17), riverAt(river, at) - side * (river.half - 0.24)];
      if (chance % 0.5 < 0.1 + Math.max(0, patchAt(at, bank)) * 0.17 && !isBusy(bank, 0.8) && !isFront(at, bank)) plant({ kind: 'reed', x: at, z: bank, zone: zoneAt(at, bank), size: 0.62 + grown * 0.36, turn: tint * 9, tint }, WET);
      else if (chance % 0.5 < 0.32) plant({ kind: 'pebbles', x: at, z: bank, zone: zoneAt(at, bank), size: 1 + grown * 0.7, turn: tint * 9, tint }, WET);
      if (grown < 0.36 && !isBusy(float, 0.8)) plant({ kind: 'lily', x: at + 0.2, z: float, zone: zoneAt(at, float), size: 0.8 + tint * 0.4, turn: tint * 30, tint }, { ...WET, shifts: [[0, 0], [0.16, 0], [-0.16, 0]] });
    }
  });
  yield;
  ponds.forEach((pond) => pond.forEach(({ x, z, half }, i) => {
    if (i % 3 !== 1 || i < 4 || i > 28) return;
    const [side, tint, grown] = [sow() < 0.5 ? 1 : -1, sow(), sow()];
    const [a, b] = [pond[i + 1].x - x, pond[i + 1].z - z];
    const long = Math.hypot(a, b) || 1;
    const [px, pz] = [x + (b / long) * side * (half + 0.2), z - (a / long) * side * (half + 0.2)];
    if (toTrail(px, pz) < 0.75 || toRiver(px, pz) < 0.05 || onLabel(px, pz)) return;
    plant({ kind: grown < 0.45 && !isFront(px, pz) ? 'reed' : 'pebbles', x: px, z: pz, zone: zoneAt(px, pz), size: 0.66 + grown * 0.36, turn: tint * 9, tint }, WET);
  }));

  const yard = trail.filter((point) => point.zone < 2);
  for (let turn = 0; yard.length && turn < 160 && aloft.kites.length < 6; turn += 1) {
    const { x, z } = yard[Math.floor(sow(0, yard.length))];
    const [a, b] = [x + sow(-4.2, 4.2), z - sow(1.6, 5)];
    if (toEdge(a, b) < 0.8 || toRiver(a, b) < 0.3 || toRoad(a, b) < 0.4 || inSight(a + 0.6, b, 1.9, 5.4) || toTrail(a, b) < 1.1 || aloft.kites.some((other) => Math.hypot(other.x - a, other.z - b) < 4.4)) continue;
    const kite = settle({ kind: 'kite', x: a, z: b, y: 0, size: sow(0.8, 1.05), phase: sow(0, 6), tint: sow() }, { what: 'air' });
    if (kite) aloft.kites.push(kite);
  }
  const float = (kind, own, tries, near) => {
    for (let turn = 0; turn < tries; turn += 1) {
      const spot = turn ? { ...own, x: own.x + sow(-near, near), y: own.y + sow(-0.45, 0.7), z: own.z + sow(-near, near) } : own;
      if (toEdge(spot.x, spot.z) < 0.3 || inSight(spot.x, spot.z, 2.2, 9)) continue;
      const body = bodyOf(kind, { ...spot, y: landAt(spot.x) + spot.y }, spot, 'air');
      if (!room.isFree(body, { gap: 0.08 })) continue;
      room.take(body);
      return spot;
    }
    return undefined;
  };
  yield;
  const clouds = [];
  const many = Math.ceil((wide * (edges.near - edges.far)) / 52);
  for (let turn = 0; turn < 160 && clouds.length < many; turn += 1) {
    const [x, z] = [sow(edges.left + 1, edges.right - 1), sow(edges.far + 2.6, edges.near - 5)];
    if (inSight(x, z, 2.4, 9) || inYard(x, z) || clouds.some((other) => Math.hypot(other.x - x, other.z - z) < 3.6)) continue;
    const cloud = float('cloud', { x, z, y: sow(2.7, 3.7), size: sow(0.7, 1.15), phase: sow(0, 6) }, 5, 0.7);
    if (cloud) clouds.push(cloud);
  }
  yield;
  const [birds, planes, lights] = [1, 2, 3].map((zone) => trail.filter((point) => point.zone === zone));
  aloft.stars = lights.flatMap(({ x, z }) => [0, 1].flatMap(() => {
    const [a, b] = [x + sow(-3.4, 3.4), z + sow(-3.6, 1)];
    if (aloft.stars.some((other) => Math.hypot(other.x - a, other.z - b) < 1.7)) return [];
    const star = float('star', { x: a, z: b, y: sow(2, 3.5), size: sow(0.5, 0.95), phase: sow(0, 6), tint: sow() }, 4, 0.6);
    if (star) aloft.stars.push(star);
    return star ?? [];
  }));
  for (const [line, kind, list, most] of [[birds, 'gull', aloft.gulls, 7], [planes, 'dart', aloft.darts, 5]]) {
    for (let i = 0; line.length && i < most; i += 1) {
      yield;
      const { x, z } = line[Math.floor(((i + 0.5) / most) * line.length)];
      const own = { pace: sow(0.16, 0.28) * (i % 2 ? 1 : -1), phase: sow(0, 6), size: sow(0.42, 0.62), tint: sow() };
      for (let turn = 0; turn < 60; turn += 1) {
        const loose2 = turn / 60;
        const lap = { ...own, x: x + sow(-3, 3) * loose2, z: z - 1.2 + sow(-2.4, 2.4) * loose2, y: sow(2.3, 3.2 + loose2 * 0.9), reach: sow(1.5, 2.6) * (1 - loose2 * 0.3) };
        const body = Array.from({ length: 24 }, (_, k) => {
          const way = (k / 24) * TAU;
          return bodyOf(kind, { x: lap.x + Math.cos(way) * lap.reach, y: landAt(lap.x) + lap.y, z: lap.z + Math.sin(way) * lap.reach * 0.6, size: lap.size }, lap, 'air');
        }).flat();
        if (!room.isFree(body)) continue;
        room.take(body);
        list.push(lap);
        break;
      }
    }
  }
  for (const item of items) {
    if (!LEANING.has(item.kind)) continue;
    yield;
    const y = landAt(item.x);
    const skip = ({ own, what }) => own === item || what === 'walk' || what === 'step';
    item.give = Array.from({ length: 8 }, (_, i) => {
      const way = (i / 8) * TAU;
      return [0.55, 0.36, 0.2, 0.08].find((lean) => [0.5, 1].every((part) => {
        const [push, drop] = [Math.sin(lean * part), 1 - Math.cos(lean * part)];
        return room.isFree(bodyOf(item.kind, { ...item, y }).map((one) => {
          const high = one.high - y;
          return { ...one, x: one.x + Math.sin(way) * push * high, z: one.z + Math.cos(way) * push * high, low: one.low - drop * high, reach: one.reach + 0.02 };
        }), { gap: 0, skip });
      })) ?? 0;
    });
  }
  const isWalked = (x, z, half) => trail.some((point) => Math.abs(point.x - x) < half + 0.2 && Math.abs(point.z - z) < 0.75) || standing.some((stop) => Math.abs(stop.x - x) < half + 2 && z > stop.z - 0.3 && z < stop.z + 4.4);

  return {
    count, columns, places, labels, edges, wide, panels, landAt, pathAt, stitches, seamOf, seamAt, rivers, riverAt, bridges, bridgeAt, parks, roads, shores, quays, blocks, pools, inPool, landmarks, clouds, boats, prints, critters, school, sites, snug,
    items, room, fans, pads, pins, rests,
    heart: { x: end.x, z: end.z - 15 * HEART, wide: 32 * HEART },
    aloft, sprouts, crossings, zebras, bumps, zoneAt, isWalked,
    legs: legs.length, acts, berths, gates, spotAt, stitchesIn, zones, zoneGaps, ponds, travelled,
    long,
  };
}
