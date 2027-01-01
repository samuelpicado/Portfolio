import { blank } from '../base/table-stage.js';
import { TAU, THREE } from '../base/table-set.js';
import { chaos } from '../base/model-parts.js';
import { paintTurf, SOILS } from './golf-soils.js';
import {
  CUP, dipOf, edgeOf, isInside,
} from './golf-ground.js';

export const GAP = 16;
export const LAWN = -0.022;
export const CURB = { wide: 0.13, tall: 0.1 };
const CELL = 0.06;
const TILE = 0.8;
const MASK = [4.2, 7];

const waved = (x, y) => Math.sin((x * TAU) / GAP + 1.3) * Math.sin(y * 0.74 + 0.4) * 0.5 + Math.sin((x * TAU * 3) / GAP + y * 1.1) * 0.3 + Math.sin((x * TAU * 5) / GAP - y * 1.7 + 2) * 0.2;

export function createGrass(stage) {
  const maps = new Map();
  const map = (name, paint) => {
    if (maps.has(name)) return maps.get(name);
    const texture = stage.painting(`golf ${name}`, paint);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(1);
    maps.set(name, texture);
    return texture;
  };
  const empty = stage.picture(blank(4, 4, (brush) => brush.clearRect(0, 0, 4, 4)));
  const holes = [0, 1].map(() => ({ shape: { value: empty }, at: { value: 1e4 } }));
  const lawns = new Map();
  const [wide, tall, across, down] = [GAP * 4, 22, 128, 44];
  function lawnOf(name) {
    if (lawns.has(name)) return lawns.get(name);
    const { paint, tile, toneAt } = SOILS[name];
    const skin = stage.keep(new THREE.MeshLambertMaterial({ map: map(`soil ${name}`, paint), vertexColors: true }));
    skin.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { shapeA: holes[0].shape, shapeB: holes[1].shape, atA: holes[0].at, atB: holes[1].at });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vSpot;
        uniform sampler2D shapeA;
        uniform sampler2D shapeB;
        uniform float atA;
        uniform float atB;
        bool isCut(sampler2D shape, float at) {
          vec2 spot = (vSpot - vec2(at, 0.0)) / vec2(${MASK.map((value) => value.toFixed(2)).join(', ')}) + 0.5;
          return max(abs(spot.x - 0.5), abs(spot.y - 0.5)) < 0.5 && texture2D(shape, spot).a > 0.5;
        }`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (isCut(shapeA, atA) || isCut(shapeB, atB)) discard;');
    };
    skin.customProgramCacheKey = () => 'golf lawn';
    const plane = new THREE.PlaneGeometry(wide, tall, across, down);
    const { position, uv } = plane.attributes;
    const tones = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const [x, y] = [position.getX(i), position.getY(i)];
      uv.setXY(i, x / tile, y / tile);
      tones.set(toneAt(waved(x, y)), i * 3);
    }
    plane.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    const lawn = stage.add(plane, skin, { at: [0, 0, LAWN], casts: false });
    lawn.visible = false;
    lawns.set(name, lawn);
    return lawn;
  }
  function shapeOf({ lane }, pools) {
    const [high, unit] = [1024, 1024 / MASK[1]];
    const shape = stage.picture(blank(Math.round(MASK[0] * unit), high, (brush, width, height) => {
      brush.clearRect(0, 0, width, height);
      brush.fillStyle = '#000000';
      brush.strokeStyle = '#000000';
      brush.lineJoin = 'round';
      [[lane, 0.09], ...pools.map((pool) => [pool, 0])].forEach(([{ spots }, more]) => {
        brush.beginPath();
        spots.forEach(({ x, y }, i) => brush[i ? 'lineTo' : 'moveTo'](width / 2 + x * unit, height / 2 - y * unit));
        brush.closePath();
        brush.fill();
        if (!more) return;
        brush.lineWidth = more * unit;
        brush.stroke();
      });
    }));
    return shape;
  }

  const turfMap = map('turf', paintTurf);
  const hollowOf = (sands) => {
    const all = sands.flatMap(({ spots }) => spots);
    const [left, low] = [Math.min(...all.map(({ x }) => x)) - 0.1, Math.min(...all.map(({ y }) => y)) - 0.1];
    const [wide, tall] = [Math.max(...all.map(({ x }) => x)) + 0.1 - left, Math.max(...all.map(({ y }) => y)) + 0.1 - low];
    const [cols, rows] = [Math.ceil(wide / 0.016), Math.ceil(tall / 0.016)];
    const cells = new Uint8Array(cols * rows);
    for (let i = 0; i < cells.length; i += 1) {
      const [x, y] = [left + (((i % cols) + 0.5) / cols) * wide, low + ((Math.floor(i / cols) + 0.5) / rows) * tall];
      const deep = Math.max(...sands.map(({ spots }) => edgeOf(spots, x, y) * (isInside(spots, x, y) ? 1 : -1)));
      cells[i] = Math.round(Math.min(1, Math.max(0, 0.5 + deep * 5)) * 255);
    }
    const sheet = stage.keep(new THREE.DataTexture(cells, cols, rows, THREE.RedFormat));
    Object.assign(sheet, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
    return { hollow: { value: sheet }, area: { value: new THREE.Vector4(left, low, wide, tall) } };
  };
  const turfSkin = (cup, sands) => {
    const own = { value: new THREE.Vector3(...cup.slice(0, 2), CUP) };
    const hollow = sands.length ? hollowOf(sands) : undefined;
    const material = stage.keep(new THREE.MeshLambertMaterial({ map: turfMap, vertexColors: true }));
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { cup: own }, hollow);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSpot;\nuniform vec3 cup;${hollow ? '\nuniform sampler2D hollow;\nuniform vec4 area;' : ''}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (distance(vSpot, cup.xy) < cup.z) discard;${hollow ? '\nvec2 inArea = (vSpot - area.xy) / area.zw;\nif (max(abs(inArea.x - 0.5), abs(inArea.y - 0.5)) < 0.5 && texture2D(hollow, inArea).r > 0.5) discard;' : ''}`);
    };
    material.customProgramCacheKey = () => (hollow ? 'golf turf hollow' : 'golf turf');
    return material;
  };

  return {
    turfSkin,
    lawnOf,
    shapeOf,
    soilSkin: (name = 'sand') => stage.keep(new THREE.MeshLambertMaterial({ map: map(`soil ${name}`, SOILS[name].paint), vertexColors: true })),
    settle(name, slot, list) {
      lawns.forEach((lawn, key) => { lawn.visible = key === name; });
      lawns.get(name).position.x = slot * GAP;
      holes.forEach(({ shape, at }, i) => {
        shape.value = list[i]?.shape ?? empty;
        at.value = list[i] ? (list[i].slot - slot) * GAP : 1e4;
      });
    },
  };
}

export function turfOf(ground, { tint, skip = () => false, sun = [0, 0] }) {
  const { spots } = ground.lane;
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
  const [left, low] = [Math.floor(Math.min(...xs) / CELL) - 2, Math.floor(Math.min(...ys) / CELL) - 2];
  const [right, high] = [Math.ceil(Math.max(...xs) / CELL) + 2, Math.ceil(Math.max(...ys) / CELL) + 2];
  const row = right - left + 1;
  const [places, ways, tones, map, index] = [[], [], [], [], []];
  const known = new Map();
  const [color, own] = [new THREE.Color(tint), new THREE.Color()];
  const cornerOf = (i, k) => {
    const key = k * row + i;
    if (known.has(key)) return known.get(key);
    const [x, y] = [(left + i) * CELL, (low + k) * CELL];
    const [gx, gy] = ground.slope(x, y);
    const size = Math.sqrt(gx * gx + gy * gy + 1);
    const away = edgeOf(spots, x, y);
    const band = Math.sin((y * TAU) / 0.86) > 0 ? 1.035 : 0.965;
    const tone = band * (1 - 0.34 * Math.exp(-away / 0.055)) * (1 + Math.sin(x * 2.1 + 1) * Math.sin(y * 1.3) * 0.045);
    const relief = Math.min(0.3, Math.max(-0.34, -(gx * sun[0] + gy * sun[1]) * 0.95));
    own.copy(color).multiplyScalar(tone * (1 + relief));
    places.push(x, y, ground.height(x, y));
    ways.push(-gx / size, -gy / size, 1 / size);
    tones.push(own.r, own.g, own.b);
    map.push(x / TILE, y / TILE);
    known.set(key, places.length / 3 - 1);
    return places.length / 3 - 1;
  };
  for (let k = 0; k < high - low; k += 1) {
    for (let i = 0; i < row - 1; i += 1) {
      const [x, y] = [(left + i + 0.5) * CELL, (low + k + 0.5) * CELL];
      if (skip(x, y) || (!isInside(spots, x, y) && edgeOf(spots, x, y) > 0.045)) continue;
      const [a, b, c, d] = [cornerOf(i, k), cornerOf(i + 1, k), cornerOf(i + 1, k + 1), cornerOf(i, k + 1)];
      index.push(a, b, c, a, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  [['position', places, 3], ['normal', ways, 3], ['color', tones, 3], ['uv', map, 2]].forEach(([name, list, size]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size)));
  geometry.setIndex(index);
  return geometry;
}

export function arrowsOf(ground, places) {
  const [spots, ways, index] = [[], [], []];
  places.forEach(([cx, cy]) => {
    const [gx, gy] = ground.slope(cx, cy);
    const steep = Math.hypot(gx, gy) || 1;
    const [dx, dy] = [-gx / steep, -gy / steep];
    [-1, 1].forEach((side) => {
      const from = spots.length / 3;
      for (let i = 0; i <= 5; i += 1) {
        [0, 0.05].forEach((thick) => {
          const [along, across] = [0.07 - (i / 5) * 0.12 - thick, (i / 5) * 0.12 * side];
          const [x, y] = [cx + dx * along - dy * across, cy + dy * along + dx * across];
          spots.push(x, y, ground.height(x, y) + 0.0022);
          const [sx, sy] = ground.slope(x, y);
          const size = Math.hypot(sx, sy, 1);
          ways.push(-sx / size, -sy / size, 1 / size);
        });
      }
      for (let i = 0; i < 5; i += 1) {
        const [a, b, c, d] = [0, 1, 3, 2].map((k) => from + i * 2 + k);
        index.push(...(side > 0 ? [a, d, c, a, c, b] : [a, c, d, a, b, c]));
      }
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((spots.length / 3) * 2), 2));
  geometry.setIndex(index);
  return geometry;
}

export function fillOf({ spots }, tile, toneAt = () => [1, 1, 1], highAt = () => 0) {
  const outline = spots.map(({ x, y }) => new THREE.Vector2(x, y));
  const middle = spots.reduce(([x, y], spot) => [x + spot.x / spots.length, y + spot.y / spots.length], [0, 0]);
  const rings = [0, 0.04, 0.09, 0.15, 0.22, 0.32, 0.45, 0.6, 0.8];
  const [places, ways, tones, map, index] = [[], [], [], [], []];
  rings.forEach((part) => outline.forEach(({ x, y }) => {
    const [px, py] = [x + (middle[0] - x) * part, y + (middle[1] - y) * part];
    const away = part ? edgeOf(spots, px, py) : 0;
    places.push(px, py, highAt(away));
    ways.push(0, 0, 1);
    tones.push(...toneAt(away, px, py));
    map.push(px / tile, py / tile);
  }));
  const deepest = edgeOf(spots, ...middle);
  places.push(...middle, highAt(deepest));
  ways.push(0, 0, 1);
  tones.push(...toneAt(deepest, ...middle));
  map.push(middle[0] / tile, middle[1] / tile);
  const many = outline.length;
  for (let k = 0; k < rings.length; k += 1) {
    for (let i = 0; i < many; i += 1) {
      const next = (i + 1) % many;
      const [a, b] = [k * many + i, k * many + next];
      if (k === rings.length - 1) index.push(a, b, places.length / 3 - 1);
      else index.push(a, b, b + many, a, b + many, a + many);
    }
  }
  const geometry = new THREE.BufferGeometry();
  [['position', places, 3], ['normal', ways, 3], ['color', tones, 3], ['uv', map, 2]].forEach(([name, list, size]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size)));
  geometry.setIndex(index);
  return geometry;
}

export function bunkerOf(sand, sun) {
  const { spots } = sand;
  return fillOf(sand, 0.9, (away, x, y) => {
    const near = spots.reduce((best, spot) => (Math.hypot(spot.x - x, spot.y - y) < Math.hypot(best.x - x, best.y - y) ? spot : best));
    const facing = -(near.nx * sun[0] + near.ny * sun[1]);
    const lip = 1 - Math.min(1, away / 0.16);
    const tone = 1 + (facing > 0 ? 0.08 : 0.34) * facing * lip - 0.24 * Math.exp(-away / 0.02);
    return [tone, tone * (1 - lip * 0.03), tone * (1 - lip * 0.08)];
  }, (away) => -0.008 - dipOf(away));
}
export function lipOf(ground, { spots }, tint) {
  const walk = walkOf(spots);
  const count = Math.round(walk.long / 0.045);
  const [turf, earth] = [new THREE.Color(tint), new THREE.Color('#8d6a3f')];
  const [edge, low] = [turf.clone().multiplyScalar(1.22), turf.clone().multiplyScalar(0.62)];
  const some = chaos(Math.round(walk.long * 53));
  const rows = Array.from({ length: count }, (_, i) => {
    const spot = walk.at((i / count) * walk.long);
    const [jag, shade] = [some(-0.006, 0.006), some(0.94, 1.06)];
    return {
      along: (i / count) * walk.long,
      tones: [low, earth, low, edge, turf].map(({ r, g, b }) => [r * shade, g * shade, b * shade]),
      line: [[-0.022, -0.05], [-0.018, -0.012], [-0.012 + jag * 0.4, 0.002], [0.006 + jag * 0.5, 0.009], [0.05 + jag, 0.0006]].map(([out, z]) => [spot.x + spot.nx * out, spot.y + spot.ny * out, ground.height(spot.x, spot.y) + z]),
    };
  });
  return sweep(rows, true);
}

const BLOCKS = {
  brick: { long: 0.215, colors: ['#b5533a', '#c4654a', '#a34630', '#bd5c41', '#ad4d38', '#cb7355'], mortar: '#cdbba6', rough: 0.004, grain: 'brick' },
  stone: { long: 0.27, vary: 0.34, colors: ['#b9b2a8', '#a59e97', '#c9c1b3', '#968f8b', '#bcb0a0', '#d3cabb'], mortar: '#6c675f', rough: 0.014, grain: 'stone', round: 0.03 },
  rock: { long: 0.24, vary: 0.4, colors: ['#5d4d52', '#6c5a5d', '#4c3f46', '#76625f', '#574850'], mortar: '#2c2328', rough: 0.03, grain: 'stone', round: 0.034 },
  log: { long: 0.84, vary: 0.22, colors: ['#a8764a', '#b98656', '#97673f', '#c19263'], mortar: '#5b3b24', rough: 0.008, grain: 'straw', round: 0.058 },
  rose: { long: 0.24, colors: ['#e17461', '#fff4f2'], mortar: '#c9a3b4', rough: 0.003, grain: 'plain', isStriped: true },
  drift: { long: 0.92, vary: 0.24, colors: ['#cdb896', '#bda682', '#d9c7a6', '#b09a78'], mortar: '#7a6546', rough: 0.01, grain: 'straw', round: 0.058 },
  shore: { long: 0.27, vary: 0.34, colors: ['#d8c49c', '#c8b184', '#e4d3ae', '#bca474'], mortar: '#8a744c', rough: 0.013, grain: 'stone', round: 0.032 },
  snow: { long: 0.3, vary: 0.3, colors: ['#f4f8ff', '#dfeaf8', '#e9f1fc', '#d2e1f4'], mortar: '#9fb6d6', rough: 0.012, grain: 'plain', round: 0.048 },
  candy: { long: 0.15, colors: ['#d9363a', '#fffaf4'], mortar: '#e7c9c0', rough: 0.001, grain: 'plain', isStriped: true, round: 0.05 },
  gold: { long: 0.3, colors: ['#e2ab41', '#2f7d5b'], mortar: '#8a5f22', rough: 0.003, grain: 'plain', isStriped: true, round: 0.03 },
  icing: { long: 0.24, vary: 0.1, colors: ['#fff8ea', '#ffe3a1', '#a9e0d0', '#ffcf9f'], mortar: '#dcbf92', rough: 0.006, grain: 'plain', round: 0.056 },
  wafer: { long: 0.34, vary: 0.05, colors: ['#dda25a', '#e7b26c', '#d2944c'], mortar: '#8c5526', rough: 0.003, grain: 'crumb', round: 0.022 },
  truss: { long: 0.5, colors: ['#5a5b78', '#66678a', '#515270'], mortar: '#1c1c2c', rough: 0.002, grain: 'brushed', round: 0.014 },
  hull: { long: 0.46, vary: 0.1, colors: ['#e4e6f2', '#cdd1e4', '#f3f4fa', '#8d97c6'], mortar: '#565c80', rough: 0.003, grain: 'brushed', round: 0.03 },
  timber: { long: 0.74, vary: 0.2, colors: ['#8a5c38', '#9a6a42', '#7b5030', '#a5744a'], mortar: '#3c2515', rough: 0.008, grain: 'wood', round: 0.05 },
  fence: { long: 0.6, vary: 0.12, colors: ['#f4ead6', '#e9dcc2', '#fff6e6'], mortar: '#8f7a58', rough: 0.005, grain: 'wood', round: 0.018 },
};

function sweep(rows, isLoop) {
  const [spots, uv, tones, index] = [[], [], [], []];
  const across = rows[0].line.length;
  rows.forEach(({ line, tone, tones: own, along }) => line.forEach(([x, y, z], k) => {
    spots.push(x, y, z);
    uv.push(along, k * 0.03);
    tones.push(...(own?.[k] ?? tone));
  }));
  const many = isLoop ? rows.length : rows.length - 1;
  for (let j = 0; j < many; j += 1) {
    const next = (j + 1) % rows.length;
    for (let k = 0; k < across - 1; k += 1) {
      const [a, b, c, d] = [j * across + k, j * across + k + 1, next * across + k + 1, next * across + k];
      index.push(a, c, b, a, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('tone', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function walkOf(spots) {
  const marks = [0];
  spots.forEach((spot, i) => {
    const next = spots[(i + 1) % spots.length];
    marks.push(marks[i] + Math.hypot(next.x - spot.x, next.y - spot.y));
  });
  const long = marks.at(-1);
  return {
    long,
    at(length) {
      const want = ((length % long) + long) % long;
      let [low, high] = [0, spots.length];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (marks[middle] <= want) low = middle;
        else high = middle;
      }
      const [a, b] = [spots[low], spots[(low + 1) % spots.length]];
      const part = (want - marks[low]) / (marks[low + 1] - marks[low] || 1);
      const [nx, ny] = [a.nx + (b.nx - a.nx) * part, a.ny + (b.ny - a.ny) * part];
      const size = Math.hypot(nx, ny) || 1;
      return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, nx: nx / size, ny: ny / size };
    },
  };
}
export function roomFrom(spots, { x, y, nx, ny }, wish) {
  if (edgeOf(spots, x + nx * wish, y + ny * wish) > wish - 0.004) return wish;
  let [low, high] = [0, wish];
  for (let i = 0; i < 9; i += 1) {
    const middle = (low + high) / 2;
    if (edgeOf(spots, x + nx * middle, y + ny * middle) > middle - 0.004) low = middle;
    else high = middle;
  }
  return low;
}

const CUTS = [0, 0.05, 0.12, 0.3, 0.5, 0.7, 0.88, 0.95];
export function curbOf(ground, coat, { skip = () => false } = {}) {
  const {
    long: usual, vary = 0, colors, mortar, rough, round = 0.016, isStriped,
  } = BLOCKS[coat];
  const { spots } = ground.lane;
  const walk = walkOf(spots);
  const some = chaos(coat.length * 7 + Math.round(walk.long * 10));
  let count = Math.max(8, Math.round(walk.long / usual));
  if (isStriped && count % 2) count += 1;
  const sizes = Array.from({ length: count }, () => 1 + some(-vary, vary));
  const sum = sizes.reduce((total, size) => total + size, 0);
  const dark = new THREE.Color(mortar);
  const rows = [];
  let from = 0;
  sizes.forEach((size, i) => {
    const own = (size / sum) * walk.long;
    const color = new THREE.Color(colors[isStriped ? i % colors.length : Math.floor(some(0, colors.length))]);
    const shade = some(0.92, 1.08);
    const [high, slip] = [CURB.tall + some(-rough, rough), some(-rough, rough) * 0.4];
    const edge = Math.min(0.012, own * 0.05);
    CUTS.forEach((cut, k) => {
      const isJoint = k === 0;
      const isNear = k === 1 || k === CUTS.length - 1;
      const at = isJoint ? from : isNear ? (k === 1 ? from + edge : from + own - edge) : from + own * cut;
      const spot = walk.at(at);
      const room = roomFrom(spots, spot, CURB.wide + 0.02);
      const base = ground.height(spot.x, spot.y);
      const inset = isJoint ? 0.013 : 0;
      const top = high - inset + (isNear ? -0.002 : 0);
      const wide = CURB.wide + slip - inset;
      const profile = [[inset * 0.4, -0.05], [inset * 0.4, top - round], [round * 0.3 + inset * 0.4, top - round * 0.3], [round + inset * 0.4, top], [wide - round, top], [wide - round * 0.3, top - round * 0.3], [wide, top - round], [wide, Math.min(-0.09, -0.09 - base)]];
      rows.push({
        along: at,
        tone: isJoint ? [dark.r, dark.g, dark.b] : [color.r * shade, color.g * shade, color.b * shade],
        line: profile.map(([out, z]) => {
          const reach = Math.min(out, room);
          return [spot.x + spot.nx * reach, spot.y + spot.ny * reach, base + z];
        }),
        isGone: skip(spot.x, spot.y),
      });
    });
    from += own;
  });
  if (!rows.some(({ isGone }) => isGone)) return [sweep(rows, true)];
  const start = rows.findIndex(({ isGone }, i) => isGone && !rows[(i + 1) % rows.length].isGone);
  const turned = [...rows.slice(start + 1), ...rows.slice(0, start + 1)];
  const runs = [[]];
  turned.forEach((row) => {
    if (!row.isGone) runs.at(-1).push(row);
    else if (runs.at(-1).length) runs.push([]);
  });
  return runs.filter((run) => run.length > 1).map((run) => {
    const shut = (row) => {
      const [x, y] = [0, 1].map((k) => (row.line[0][k] + row.line.at(-1)[k]) / 2);
      return { ...row, line: row.line.map((spot) => [x, y, Math.min(spot[2], row.line[0][2] + 0.1)]) };
    };
    return sweep([shut(run[0]), run[0], ...run, run.at(-1), shut(run.at(-1))], false);
  });
}
export const curbGrain = (coat) => BLOCKS[coat].grain;

export function rimOf(ground, { spots }, {
  wide = 0.11, long: usual = 0.17, colors = BLOCKS.stone.colors, mortar = BLOCKS.stone.mortar, high = 0.008, deep = 0.13, inner = 0.03, skip = () => false,
} = {}) {
  const walk = walkOf(spots);
  const some = chaos(Math.round(walk.long * 31));
  const count = Math.max(6, Math.round(walk.long / usual));
  const own = walk.long / count;
  const dark = new THREE.Color(mortar);
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const color = new THREE.Color(colors[Math.floor(some(0, colors.length))]);
    const shade = some(0.94, 1.08);
    [0, 0.07, 0.5, 0.93].forEach((cut, k) => {
      const spot = walk.at((i + cut) * own);
      if (skip(spot.x, spot.y)) return;
      const base = ground.height(spot.x + spot.nx * 0.02, spot.y + spot.ny * 0.02);
      const drop = k ? 0 : 0.006;
      const room = roomFrom(spots, spot, wide);
      rows.push({
        along: (i + cut) * own,
        tone: k ? [color.r * shade, color.g * shade, color.b * shade] : [dark.r, dark.g, dark.b],
        line: [[-inner, -deep], [-inner, high - drop - 0.006], [-inner + 0.008, high - drop], [wide - 0.012, high - drop], [wide, 0.001]].map(([out, z]) => {
          const reach = Math.min(out, room);
          return [spot.x + spot.nx * reach, spot.y + spot.ny * reach, base + z];
        }),
      });
    });
  }
  return sweep(rows, true);
}
