import * as THREE from '../../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from '../acceso/heart-lock.js';

export const TAU = Math.PI * 2;

export function rounded(width, height, radius, Kind = THREE.Shape) {
  const [x, y] = [width / 2 - radius, height / 2 - radius];
  const shape = new Kind();
  shape.absarc(x, -y, radius, -Math.PI / 2, 0);
  shape.absarc(x, y, radius, 0, Math.PI / 2);
  shape.absarc(-x, y, radius, Math.PI / 2, Math.PI);
  shape.absarc(-x, -y, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

export function outlined(points) {
  const shape = new THREE.Shape();
  points.forEach((point, i) => shape[i ? 'lineTo' : 'moveTo'](...point));
  shape.closePath();
  return shape;
}

function soften(geometry, crease = 0.75) {
  const { array, count } = geometry.attributes.position;
  const cell = (value) => Math.round(value * 5e3) + 16384;
  const spots = new Map();
  const spotOf = new Uint32Array(count);
  const [faces, units] = [new Float64Array(count), new Float64Array(count)];
  for (let i = 0; i < count; i += 1) {
    const at = i * 3;
    const key = (cell(array[at]) * 32768 + cell(array[at + 1])) * 32768 + cell(array[at + 2]);
    let spot = spots.get(key);
    if (spot === undefined) {
      spot = spots.size;
      spots.set(key, spot);
    }
    spotOf[i] = spot;
  }
  for (let i = 0; i < count; i += 3) {
    const at = i * 3;
    const [ax, ay, az] = [array[at], array[at + 1], array[at + 2]];
    const [bx, by, bz] = [array[at + 3] - ax, array[at + 4] - ay, array[at + 5] - az];
    const [cx, cy, cz] = [array[at + 6] - ax, array[at + 7] - ay, array[at + 8] - az];
    const [x, y, z] = [by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx];
    const length = Math.sqrt(x * x + y * y + z * z) || 1;
    faces[i] = x;
    faces[i + 1] = y;
    faces[i + 2] = z;
    units[i] = x / length;
    units[i + 1] = y / length;
    units[i + 2] = z / length;
  }
  const starts = new Uint32Array(spots.size + 1);
  for (let i = 0; i < count; i += 1) starts[spotOf[i] + 1] += 1;
  for (let i = 0; i < spots.size; i += 1) starts[i + 1] += starts[i];
  const filled = starts.slice();
  const around = new Uint32Array(count);
  for (let i = 0; i < count; i += 1) {
    around[filled[spotOf[i]]] = i - (i % 3);
    filled[spotOf[i]] += 1;
  }
  const limit = Math.cos(crease);
  const normals = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const own = i - (i % 3);
    let [x, y, z] = [0, 0, 0];
    for (let k = starts[spotOf[i]]; k < starts[spotOf[i] + 1]; k += 1) {
      const face = around[k];
      if (units[face] * units[own] + units[face + 1] * units[own + 1] + units[face + 2] * units[own + 2] <= limit) continue;
      x += faces[face];
      y += faces[face + 1];
      z += faces[face + 2];
    }
    const length = Math.sqrt(x * x + y * y + z * z) || 1;
    normals.set([x / length, y / length, z / length], i * 3);
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

const MOST_SLABS = 48;
const slabs = new Map();
export function slab(shape, depth, bevel, { size, segments = 4, curve = 10, grow = 0 } = {}) {
  const { shape: outline, holes } = shape.extractPoints(curve);
  const name = [depth, bevel, size, segments, curve, grow, ...[outline, ...holes].map((line) => line.map(({ x, y }) => `${x.toFixed(5)} ${y.toFixed(5)}`).join())].join('|');
  if (slabs.has(name)) return slabs.get(name).clone();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: grow - bevel, bevelSegments: segments, curveSegments: curve,
  });
  geometry.translate(0, 0, -depth / 2);
  if (size) {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / size[0] + 0.5, position.getY(i) / size[1] + 0.5);
  }
  slabs.set(name, soften(geometry));
  if (slabs.size > MOST_SLABS) slabs.delete(slabs.keys().next().value);
  return geometry.clone();
}

export function turned(points, segments = 32, standing = false) {
  const profile = points.map(([x, y]) => new THREE.Vector2(Math.max(1e-4, x), y));
  if (standing) return new THREE.LatheGeometry(profile, segments);
  return new THREE.LatheGeometry(profile.reverse(), segments).rotateX(Math.PI / 2);
}

const holder = new THREE.Object3D();
function placeOf(place) {
  if (place?.isMatrix4) return place;
  const object = place?.isObject3D ? place : holder;
  if (!place?.isObject3D) {
    const [x, y, z = 0, scale = 1, lean = 0] = place ?? [0, 0];
    holder.position.set(x, y, z);
    holder.rotation.set(0, 0, lean);
    holder.scale.setScalar(scale);
  }
  object.updateMatrix();
  return object.matrix;
}
export function joined(pieces) {
  const parts = { position: [], normal: [], uv: [] };
  pieces.forEach(([source, place]) => {
    const copy = (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(placeOf(place));
    Object.keys(parts).forEach((name) => { if (copy.attributes[name]) parts[name].push(copy.attributes[name].array); });
  });
  const geometry = new THREE.BufferGeometry();
  Object.entries(parts).forEach(([name, arrays]) => {
    if (arrays.length !== pieces.length) return;
    const all = new Float32Array(arrays.reduce((sum, { length }) => sum + length, 0));
    let from = 0;
    arrays.forEach((array) => {
      all.set(array, from);
      from += array.length;
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(all, name === 'uv' ? 2 : 3));
  });
  return geometry;
}
export const repeated = (source, places) => joined(places.map((place) => [source, place]));

export function cord(points, radius, { segments = 40, sides = 7, closed = false } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), closed);
  return new THREE.TubeGeometry(path, segments, radius, sides, closed);
}

export function createShowroom(renderer) {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const add = (color, level, size, position, side = THREE.FrontSide) => {
    const mesh = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(level), side }));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    room.add(mesh);
  };
  add('#f3c3d8', 0.62, [22, 22, 22], [0, 0, 0], THREE.BackSide);
  add('#fff6ee', 8, [5.4, 3.4, 0.2], [-4.4, 6.2, 7]);
  add('#ffffff', 4.2, [0.2, 7, 2.6], [9, 1.6, 4]);
  add('#ffffff', 2.6, [0.2, 5, 1.2], [-9, 0.5, 3]);
  add('#fff0f6', 2.2, [9, 0.2, 4], [0, 9.6, -1]);
  add('#ffe9d2', 1.5, [21, 3, 0.2], [0, 0.6, 10.6]);
  add('#4a1839', 0.5, [21, 5, 0.2], [0, -4.6, 10.4]);
  add('#5d1c47', 0.6, [0.2, 9, 5], [-10, -2, 8.4]);
  add('#5d1c47', 0.6, [0.2, 9, 4], [10, -3, 9]);
  add('#ff5fb4', 1.15, [18, 0.2, 12], [0, -9.8, 1]);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.018);
  generator.dispose();
  room.traverse((child) => child.material?.dispose());
  box.dispose();
  return texture;
}

export function createKit(renderer, studio, toTexture) {
  let heartMap;
  const room = createShowroom(renderer);
  const paper = (options) => new THREE.MeshLambertMaterial(options);
  const metal = (options) => new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.24, envMap: room, ...options });
  const gold = metal({ color: '#ffd07c', roughness: 0.22, metalness: 0.94, envMapIntensity: 1.12 });
  return {
    renderer,
    studio,
    toTexture,
    get heartMap() {
      heartMap ??= toTexture(heartModel().picture);
      return heartMap;
    },
    paper,
    metal,
    gold,
    shiny: ({ color, ...options }) => new THREE.MeshPhysicalMaterial({
      color, roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.1, envMap: room, envMapIntensity: 0.42, ...options,
    }),
    foil: (canvas, options) => metal({
      color: '#ffdc98', roughness: 0.34, metalness: 0.62, envMapIntensity: 1.1, alphaMap: toTexture(canvas, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...options,
    }),
    heartShape(width, flat = 1) {
      const scale = width / 3.79;
      return heartModel().small.clone().translate(0.02, 0.143, 0).scale(scale, scale, scale * flat);
    },
    heart(width, flat = 1) {
      const mesh = new THREE.Mesh(heartModel().small, createLacquer(this.heartMap));
      const scale = width / 3.79;
      mesh.scale.set(scale, scale, scale * flat);
      const holder = new THREE.Object3D();
      mesh.position.set(0.02 * scale, 0.143 * scale, 0);
      holder.add(mesh);
      return holder;
    },
  };
}

export function gather(name, size) {
  const root = new THREE.Group();
  root.name = name;
  const add = (geometry, material, { at, turn, parent = root, casts = true, order } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    if (at) mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    if (order !== undefined) mesh.renderOrder = order;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  return { root, size, add };
}
