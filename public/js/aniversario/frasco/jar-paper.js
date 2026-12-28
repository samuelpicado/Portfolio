import * as THREE from '../../../assets/librerias/three.module.min.js';
import { slab } from '../lobby/lobby-kit.js';

export const SHEET = { width: 0.46, height: 0.495 };
export const THIRD = SHEET.height / 3;
const HALF = SHEET.width / 2;
const CREASE = { half: 0.036, top: 0.018, low: 0.01 };
export const FOLDED = { half: Math.PI - 0.13, top: Math.PI, low: Math.PI };
const MIDDLE = 0.105;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function steps(marks) {
  const list = [];
  marks.forEach(([from, to, count], i) => {
    for (let k = i ? 1 : 0; k <= count; k += 1) list.push(from + ((to - from) * k) / count);
  });
  return list;
}

function bend(places, creaseAt, wide, angle, warp = 0) {
  const line = [];
  let [flat, up, before, last] = [0, 0, 0, 0];
  places.forEach((at) => {
    const now = angle * clamp((at - creaseAt) / wide) + warp * at * at;
    const run = at - last;
    const parts = 6;
    for (let k = 0; k < parts; k += 1) {
      const middle = before + ((now - before) * (k + 0.5)) / parts;
      flat += (Math.cos(middle) * run) / parts;
      up += (Math.sin(middle) * run) / parts;
    }
    [before, last] = [now, at];
    line.push([flat, up, now]);
  });
  return line;
}

const ACROSS = { fine: [[0, CREASE.half, 14], [CREASE.half, HALF, 6]], plain: [[0, CREASE.half, 7], [CREASE.half, HALF, 1]] };
const EDGE = THIRD / 2;
const spread = (wide, long) => ({ fine: [[0, EDGE, 4], [EDGE, EDGE + wide, 10], [EDGE + wide, long, 6]], plain: [[0, EDGE, 1], [EDGE, EDGE + wide, 5], [EDGE + wide, long, 1]] });
const UPPER = spread(CREASE.top, THIRD * 1.5);
const LOWER = spread(CREASE.low, THIRD * 1.5);
const PERFORATION = EDGE;

export function createFold(isFine) {
  const grade = isFine ? 'fine' : 'plain';
  const across = steps(ACROSS[grade]);
  const [upper, lower] = [steps(UPPER[grade]), steps(LOWER[grade])];
  const cut = lower.findIndex((at) => at >= PERFORATION - 1e-9);
  const rows = {
    main: [...upper.slice(1).reverse().map((at, i) => ['top', upper.length - 1 - i, at]), ...lower.slice(0, cut + 1).map((at, i) => ['low', i, -at])],
    stub: lower.slice(cut).map((at, i) => ['low', i + cut, -at]),
  };
  const columns = [...across.slice(1).reverse().map((at, i) => [-1, across.length - 1 - i, -at]), ...across.map((at, i) => [1, i, at])];
  const wide = columns.length;

  function make(own) {
    const geometry = new THREE.BufferGeometry();
    const count = own.length * wide;
    ['position', 'normal'].forEach((name) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3)));
    const uvs = new Float32Array(count * 2);
    const indices = [];
    own.forEach(([, , y], row) => columns.forEach(([, , x], column) => {
      const i = row * wide + column;
      uvs.set([x / SHEET.width + 0.5, y / SHEET.height + 0.5], i * 2);
      if (row && column) indices.push(i - wide - 1, i - 1, i - wide, i - wide, i - 1, i);
    }));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    return geometry;
  }
  const main = make(rows.main);
  const stub = make(rows.stub);

  function fold({ half, top, low, curl = 0 }, tear) {
    const halves = { [-1]: bend(across, 0, CREASE.half, half / 2, curl), 1: bend(across, 0, CREASE.half, half / 2, curl) };
    const lines = { top: bend(upper, PERFORATION, CREASE.top, top, curl * 0.6), low: bend(lower, PERFORATION, CREASE.low, low, curl * 0.6) };
    const tilt = (half / FOLDED.half) * (Math.PI / 2);
    const [tipped, turned] = [Math.cos(tilt), Math.sin(tilt)];
    [[main, rows.main], [stub, rows.stub]].forEach(([geometry, own]) => {
      const { position, normal } = geometry.attributes;
      own.forEach(([side, k], row) => {
        const [flat, up, angle] = lines[side][k];
        const way = side === 'top' ? 1 : -1;
        columns.forEach(([hand, c], column) => {
          const [run, rise, slope] = halves[hand][c];
          const [nx, nz] = [-Math.sin(slope) * hand, Math.cos(slope)];
          const [x, z] = [run * hand + nx * up, rise + nz * up];
          const flatness = Math.cos(angle);
          const [lx, ly, lz] = [nx * flatness, -Math.sin(angle) * way, nz * flatness];
          const i = row * wide + column;
          position.setXYZ(i, x * tipped - (z - MIDDLE) * turned, flat * way, x * turned + z * tipped);
          normal.setXYZ(i, lx * tipped - lz * turned, ly, lx * turned + lz * tipped);
        });
      });
      if (geometry === stub && tear) rip(position, normal, tear);
      position.needsUpdate = true;
      normal.needsUpdate = true;
    });
  }

  function rip(position, normal, { along }) {
    const front = -HALF + along * (SHEET.width + 0.02);
    const pivot = -PERFORATION;
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const loose = front - x;
      if (loose <= 0) continue;
      const turn = 0.5 * Math.min(1, along * 1.4) * clamp(loose / 0.12);
      const [dx, dy] = [x - front, position.getY(i) - pivot];
      position.setX(i, front + dx * Math.cos(turn) - dy * Math.sin(turn));
      position.setY(i, pivot + dx * Math.sin(turn) + dy * Math.cos(turn) - 0.004 * clamp(loose / 0.03));
      const lift = loose * loose * 0.9;
      position.setZ(i, position.getZ(i) + lift);
      const slope = Math.atan(loose * 1.8);
      normal.setXYZ(i, Math.sin(slope), 0, Math.cos(slope));
    }
  }

  fold(FOLDED);
  return { main, stub, fold };
}

export function createFolded(grain) {
  const { main, stub } = createFold(false);
  const merged = new THREE.BufferGeometry();
  const count = main.attributes.position.count;
  ['position', 'normal', 'uv'].forEach((name) => {
    const [one, other] = [main, stub].map((geometry) => geometry.attributes[name]);
    const all = new Float32Array(one.array.length + other.array.length);
    all.set(one.array);
    all.set(other.array, one.array.length);
    merged.setAttribute(name, new THREE.BufferAttribute(all, one.itemSize));
  });
  merged.setIndex([...main.index.array, ...[...stub.index.array].map((i) => i + count)]);
  return merged.scale(grain, grain, grain);
}

export function createPaperHeart(grain) {
  const size = 0.0022;
  const shape = new THREE.Shape();
  const [x, y] = [(value) => value * size, (value) => (value + 3) * -size];
  shape.moveTo(x(0), y(34));
  shape.bezierCurveTo(x(-28), y(13), x(-40), y(-1), x(-40), y(-16));
  shape.bezierCurveTo(x(-40), y(-29), x(-31), y(-37), x(-20), y(-37));
  shape.bezierCurveTo(x(-11), y(-37), x(-4), y(-32), x(0), y(-24));
  shape.bezierCurveTo(x(4), y(-32), x(11), y(-37), x(20), y(-37));
  shape.bezierCurveTo(x(31), y(-37), x(40), y(-29), x(40), y(-16));
  shape.bezierCurveTo(x(40), y(-1), x(28), y(13), x(0), y(34));
  const geometry = slab(shape, 0.012, 0.009, { size: [0.19, 0.17], segments: 3, curve: 14 });
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) position.setZ(i, position.getZ(i) + 0.011 - Math.abs(position.getX(i)) * 0.25);
  geometry.computeVertexNormals();
  return geometry.scale(grain, grain, grain);
}
