import * as THREE from '../../assets/librerias/three.module.min.js';
import { clamp, smooth } from './letter-envelope.js';

// The paper of the album. A sheet is a curve seen from under the book: where
// each point of it is, and which way it goes, from 0 (flat at the right) to half
// a turn (flat at the left). The spine is at x = 0, and the closed book is one
// unit tall.

export const PAGE = { width: 0.746, height: 0.93, thick: 0.14 };
const COLUMNS = 28;
const ROWS = 8;
// Closer together by the spine, where the paper bends the most
const STOPS = Array.from({ length: COLUMNS + 1 }, (_, i) => PAGE.width * (i / COLUMNS) ** 1.4);

// Resting on a pile, paper leaves the spine almost straight up and then lies
// down. `bend` is how much it leaves with, so that it climbs just that much.
function restOn(climb) {
  const reach = 0.05 + climb * 0.55;
  const goal = climb / reach;
  let bend = goal;
  for (let i = 0; i < 5; i += 1) bend -= (bend - bend ** 3 / 18 + bend ** 5 / 600 - goal) / (1 - bend ** 2 / 6 + bend ** 4 / 120);
  return { climb, falls: STOPS.map((stop) => bend * Math.exp(-stop / reach)) };
}

export const createLine = () => ({ x: new Float32Array(COLUMNS + 1), z: new Float32Array(COLUMNS + 1), angle: new Float32Array(COLUMNS + 1) });

// `part` is how much it has been turned. With `lead` its edge goes ahead of the
// rest, and with a negative one, behind; `curl` is what it gives when it goes
// fast. While the book is closed the pages are flat: `closed` says how much.
export function trace(line, right, left, { part, lead = 0, curl = 0, closed = 0 }) {
  let x = 0;
  let z = 0;
  let before = 0;
  const give = curl * 4 * part * (1 - part);
  for (let i = 0; i <= COLUMNS; i += 1) {
    const out = STOPS[i] / PAGE.width;
    const turned = lead >= 0
      ? smooth(clamp(part * (1 + lead) - lead * (1 - out)))
      : 1 - smooth(clamp((1 - part) * (1 - lead) + lead * (1 - out)));
    const [low, high] = [right.falls[i], Math.PI - left.falls[i]];
    const angle = clamp(low + (high - low) * turned + give * out ** 1.5, low, high);
    if (i) {
      const step = STOPS[i] - STOPS[i - 1];
      const middle = (angle + before) / 2;
      x += Math.cos(middle) * step;
      z += Math.sin(middle) * step;
    }
    before = angle;
    const flat = closed * (1 - turned);
    line.x[i] = x + (STOPS[i] - x) * flat;
    line.z[i] = z + (right.climb - z) * flat;
    line.angle[i] = angle * (1 - flat);
  }
  return line;
}

// A point of that curve, at some distance from the spine. Out of the paper it goes
// straight on.
export function along(line, distance) {
  const last = PAGE.width;
  if (distance >= last) {
    const angle = line.angle[COLUMNS];
    return { x: line.x[COLUMNS] + Math.cos(angle) * (distance - last), z: line.z[COLUMNS] + Math.sin(angle) * (distance - last), angle };
  }
  const place = Math.max(0, distance / last) ** (1 / 1.4) * COLUMNS;
  const i = Math.min(COLUMNS - 1, Math.floor(place));
  const part = (distance - STOPS[i]) / (STOPS[i + 1] - STOPS[i]);
  const between = (values) => values[i] + (values[i + 1] - values[i]) * part;
  return { x: between(line.x), z: between(line.z), angle: between(line.angle) };
}

// Where the sheet number `index` rests at each side
export function createPiles(sheets) {
  const known = new Map();
  const pile = (climb) => {
    const key = Math.round(climb * 1e5);
    if (!known.has(key)) known.set(key, restOn(climb));
    return known.get(key);
  };
  return {
    right: (index) => pile(PAGE.thick * clamp(1 - index / sheets)),
    left: (index) => pile(PAGE.thick * clamp((index + 1) / sheets)),
  };
}

// How much of a turn the paper has made at some height, when one corner goes
// ahead of the other
export function partAt({ part, skew = 0 }, y) {
  return clamp(part - Math.min(part, 1 - part, 0.25) * skew * ((2 * y) / PAGE.height));
}

// ---------------------------------------------------------------------------
// A sheet, with a page on each side
// ---------------------------------------------------------------------------
const line = createLine();

export function createSheet(kit) {
  const count = (COLUMNS + 1) * (ROWS + 1);
  // Wherever it goes, it is in here: a finger looks for it inside of this.
  const room = new THREE.Sphere(new THREE.Vector3(0, 0, PAGE.width / 2), PAGE.width + PAGE.height);
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const normal = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const index = [];
  const [ahead, behind] = [[], []];
  for (let row = 0; row <= ROWS; row += 1) {
    for (let column = 0; column <= COLUMNS; column += 1) {
      const k = row * (COLUMNS + 1) + column;
      const out = STOPS[column] / PAGE.width;
      position.setY(k, (row / ROWS - 0.5) * PAGE.height);
      ahead.push(out, row / ROWS);
      behind.push(1 - out, row / ROWS);
      if (row && column) {
        const below = k - COLUMNS - 1;
        index.push(below - 1, below, k, below - 1, k, k - 1);
      }
    }
  }
  // Both pages share the paper, and each one has its own picture.
  const [front, back] = [ahead, behind].map((uv, side) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', position);
    geometry.setAttribute('normal', normal);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.boundingSphere = room;
    const mesh = new THREE.Mesh(geometry, kit.paper({ side: side ? THREE.BackSide : THREE.FrontSide, shadowSide: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.castShadow = !side;
    mesh.receiveShadow = true;
    return mesh;
  });
  const root = new THREE.Group();
  root.add(front, back);
  let pose = '';
  return {
    root,
    front,
    back,
    // With `skew`, the bottom of the sheet goes ahead of the top, or behind.
    shape(right, left, { part, lead, curl, skew = 0, closed }) {
      const next = [right.climb, left.climb, part, lead, curl, skew, closed].map((value) => value.toFixed(5)).join();
      if (next === pose) return;
      pose = next;
      for (let row = 0; row <= ROWS; row += 1) {
        if (!row || skew) trace(line, right, left, { part: partAt({ part, skew }, (row / ROWS - 0.5) * PAGE.height), lead, curl, closed });
        for (let column = 0; column <= COLUMNS; column += 1) {
          const k = row * (COLUMNS + 1) + column;
          position.setX(k, line.x[column]);
          position.setZ(k, line.z[column]);
        }
      }
      position.needsUpdate = true;
      front.geometry.computeVertexNormals();
      normal.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// The pile under the sheet on top: only its three edges can be seen.
// ---------------------------------------------------------------------------
export function createPile(kit, texture, side) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const index = [];
  const strip = (count, facing) => {
    const first = positions.length / 3;
    for (let i = 0; i < count; i += 1) {
      for (let low = 0; low < 2; low += 1) {
        positions.push(0, 0, 0);
        normals.push(...facing);
        uvs.push(i / (count - 1), 0);
        if (i && low) {
          const k = first + i * 2;
          index.push(k - 2, k - 1, k, k, k - 1, k + 1);
        }
      }
    }
    return first;
  };
  const ends = [-1, 1].map((up) => [up, strip(COLUMNS + 1, [0, up, 0])]);
  const edge = strip(2, [side, 0, 0]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(index);
  // Its normals say where it faces, whichever way its triangles go.
  const mesh = new THREE.Mesh(geometry, kit.paper({ map: texture, side: THREE.DoubleSide }));
  mesh.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const top = createLine();
  let pose = '';
  return {
    mesh,
    shape(rest, closed) {
      const next = `${rest.climb.toFixed(5)} ${closed.toFixed(4)}`;
      if (next === pose) return;
      pose = next;
      mesh.visible = rest.climb > 0.001;
      trace(top, side > 0 ? rest : restOn(0), side > 0 ? restOn(0) : rest, { part: side > 0 ? 0 : 1, closed });
      const { position, uv } = geometry.attributes;
      const share = rest.climb / PAGE.thick;
      ends.forEach(([up, first]) => {
        for (let i = 0; i <= COLUMNS; i += 1) {
          position.setXYZ(first + i * 2, top.x[i], (up * PAGE.height) / 2, top.z[i] - 0.0006);
          position.setXYZ(first + i * 2 + 1, top.x[i], (up * PAGE.height) / 2, 0);
          uv.setY(first + i * 2, (top.z[i] / PAGE.thick) || 0);
        }
      });
      [-1, 1].forEach((up, i) => {
        position.setXYZ(edge + i * 2, top.x[COLUMNS], (up * PAGE.height) / 2, top.z[COLUMNS] - 0.0006);
        position.setXYZ(edge + i * 2 + 1, side * PAGE.width, (up * PAGE.height) / 2, 0);
        uv.setY(edge + i * 2, share);
      });
      position.needsUpdate = true;
      uv.needsUpdate = true;
    },
  };
}
