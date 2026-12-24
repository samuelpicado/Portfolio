import * as THREE from '../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from './heart-lock.js';

// What the things of the lobby are made of: the shapes and the materials that
// they share, and the room that shows in whatever shines.

export const TAU = Math.PI * 2;

// The same numbers every time
export function dice(seed) {
  let state = seed;
  return (from = 0, to = 1) => {
    state = (state * 16807) % 2147483647;
    return from + ((state - 1) / 2147483646) * (to - from);
  };
}

// ---------------------------------------------------------------------------
// 1. Shapes
// ---------------------------------------------------------------------------
// The arcs join themselves: a line between them would leave tiny edges there,
// and those break the bevels.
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

// Faces that meet at a gentle angle share their normals, so that they reflect
// like one curved surface.
function soften(geometry, crease = 0.75) {
  const { position } = geometry.attributes;
  const spots = new Map();
  const faces = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const cell = (value) => Math.round(value * 5e3) + 16384;
  const keyOf = (i) => (cell(position.getX(i)) * 32768 + cell(position.getY(i))) * 32768 + cell(position.getZ(i));
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    const face = b.clone().cross(c);
    face.unit = face.clone().normalize();
    faces.push(face);
    for (let k = i; k < i + 3; k += 1) {
      const key = keyOf(k);
      if (!spots.has(key)) spots.set(key, []);
      spots.get(key).push(face);
    }
  }
  const limit = Math.cos(crease);
  const normals = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const own = faces[Math.floor(i / 3)];
    a.set(0, 0, 0);
    spots.get(keyOf(i)).forEach((face) => { if (face.unit.dot(own.unit) > limit) a.add(face); });
    a.normalize().toArray(normals, i * 3);
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// A flat piece with round edges. Its picture covers the whole front. `grow`
// makes it bigger than its outline by that much.
export function slab(shape, depth, bevel, { size, segments = 4, curve = 10, grow = 0 } = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: grow - bevel, bevelSegments: segments, curveSegments: curve,
  });
  geometry.translate(0, 0, -depth / 2);
  if (size) {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / size[0] + 0.5, position.getY(i) / size[1] + 0.5);
  }
  return soften(geometry);
}

// Turned on a lathe, from [radius, height] points: standing, from the bottom to
// the top, or looking at the viewer, from the middle to the edge
export function turned(points, segments = 32, standing = false) {
  const profile = points.map(([x, y]) => new THREE.Vector2(Math.max(1e-4, x), y));
  if (standing) return new THREE.LatheGeometry(profile, segments);
  return new THREE.LatheGeometry(profile.reverse(), segments).rotateX(Math.PI / 2);
}

// Several shapes in one piece, which are drawn at once. Each one comes with the
// matrix, the object or the [x, y, z, how big, how much it turns] of its place.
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
    // What only some of them have is of no use.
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

// A cord that goes through some points
export function cord(points, radius, { segments = 40, sides = 7, closed = false } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), closed);
  return new THREE.TubeGeometry(path, segments, radius, sides, closed);
}

// ---------------------------------------------------------------------------
// 2. The room that shows in the metal: two big windows, a pink floor and some
//    dark walls, because metal without anything dark in it looks like plastic
// ---------------------------------------------------------------------------
function createShowroom(renderer) {
  const room = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const add = (color, level, size, position, side = THREE.FrontSide) => {
    const mesh = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(level), side }));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    room.add(mesh);
  };
  add('#f3c3d8', 0.62, [22, 22, 22], [0, 0, 0], THREE.BackSide);
  // Windows: over the viewer's left shoulder, and a tall one at the right
  add('#fff6ee', 8, [5.4, 3.4, 0.2], [-4.4, 6.2, 7]);
  add('#ffffff', 4.2, [0.2, 7, 2.6], [9, 1.6, 4]);
  add('#ffffff', 2.6, [0.2, 5, 1.2], [-9, 0.5, 3]);
  add('#fff0f6', 2.2, [9, 0.2, 4], [0, 9.6, -1]);
  // The dark walls, behind the viewer and under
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

// ---------------------------------------------------------------------------
// 3. Materials
// ---------------------------------------------------------------------------
export function createKit(renderer, studio, toTexture) {
  const { small, picture } = heartModel();
  const heartMap = toTexture(picture);
  const room = createShowroom(renderer);
  const paper = (options) => new THREE.MeshLambertMaterial(options);
  const metal = (options) => new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.24, envMap: room, ...options });
  const gold = metal({ color: '#ffd07c', roughness: 0.22, metalness: 0.94, envMapIntensity: 1.12 });
  return {
    renderer,
    studio,
    toTexture,
    heartMap,
    paper,
    metal,
    gold,
    // Enamel and plastic: whatever has a coat that reflects the room
    shiny: ({ color, ...options }) => new THREE.MeshPhysicalMaterial({
      color, roughness: 0.42, clearcoat: 0.85, clearcoatRoughness: 0.1, envMap: room, envMapIntensity: 0.42, ...options,
    }),
    // Gold leaf pressed on something: the white of the picture is the gold.
    foil: (canvas, options) => metal({
      color: '#ffdc98', roughness: 0.34, metalness: 0.62, envMapIntensity: 1.1, alphaMap: toTexture(canvas, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...options,
    }),
    // The shape of a small heart, `width` wide, to join it to other pieces
    heartShape(width, flat = 1) {
      const scale = width / 3.79;
      return small.clone().translate(0.02, 0.143, 0).scale(scale, scale, scale * flat);
    },
    // A small enamel heart, `width` wide
    heart(width, flat = 1) {
      const mesh = new THREE.Mesh(small, createLacquer(heartMap));
      const scale = width / 3.79;
      mesh.scale.set(scale, scale, scale * flat);
      // Its middle is not where it turns.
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
