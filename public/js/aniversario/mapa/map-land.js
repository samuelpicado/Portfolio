import * as THREE from '../../../assets/librerias/three.module.min.js';
import { crafted } from './aventura/craft.js';
import { breezy } from './aventura/world-life.js';
import { createGiants } from './aventura/giants.js';
import { slab } from '../lobby/lobby-kit.js';
import { board } from '../lobby/lobby-paint.js';
import { createGround } from './aventura/world-ground.js';
import { buildThing, createWorldInk, dart, gull, hangingStar, isWorldThing, SIGHTS, tintsOf } from './aventura/world-things.js';
import { WORLDS } from './aventura/worlds.js';
import { paintHouse, paintWater } from './map-paint.js';

const TAU = Math.PI * 2;
const TILE = 8;
const REACH = 16.5;
const SHAKE = 1.5;
const BRUSH = 1.05;
const HARD = new Set(['tall', 'wide', 'shop', 'hut', 'books', 'bucket', 'eraser', 'shell', 'starfish', 'clip']);
const LIGHTS = new Set(['lamp', 'lantern', 'candle']);
const TALL = { bush: 0.55, shell: 0.3, starfish: 0.2, bucket: 0.45, eraser: 0.35, clip: 0.5, pin: 0.5, candle: 0.5, pencil: 1.6, crayon: 1.3, palm: 1.4, lantern: 1.4 };
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const seat = new THREE.Object3D();
export function assemble(pieces) {
  const parts = { position: [], normal: [], color: [] };
  const ink = new THREE.Color();
  pieces.forEach(([source, color, [x = 0, y = 0, z = 0] = [], [a = 0, b = 0, c = 0] = [], scale = 1]) => {
    seat.position.set(x, y, z);
    seat.rotation.set(a, b, c);
    if (Array.isArray(scale)) seat.scale.set(...scale);
    else seat.scale.setScalar(scale);
    seat.updateMatrix();
    const copy = (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(seat.matrix);
    const { position, normal } = copy.attributes;
    parts.position.push(position.array);
    parts.normal.push(normal.array);
    const own = copy.attributes.color?.array;
    ink.set(color);
    const tones = new Float32Array(position.count * 3);
    for (let i = 0; i < tones.length; i += 3) {
      tones[i] = ink.r * (own?.[i] ?? 1);
      tones[i + 1] = ink.g * (own?.[i + 1] ?? 1);
      tones[i + 2] = ink.b * (own?.[i + 2] ?? 1);
    }
    parts.color.push(tones);
  });
  seat.scale.setScalar(1);
  const geometry = new THREE.BufferGeometry();
  Object.entries(parts).forEach(([name, arrays]) => {
    const all = new Float32Array(arrays.reduce((sum, { length }) => sum + length, 0));
    let from = 0;
    arrays.forEach((array) => {
      all.set(array, from);
      from += array.length;
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(all, 3));
  });
  return geometry;
}

export function pleated(outline, folds, dent) {
  const geometry = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), folds * 2).toNonIndexed();
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, z] = [position.getX(i), position.getZ(i)];
    const turn = Math.round((Math.atan2(x, z) / TAU) * folds * 2);
    if (Math.abs(turn) % 2) position.setXYZ(i, x * dent, position.getY(i), z * dent);
  }
  geometry.computeVertexNormals();
  const { count } = position;
  const tones = new Float32Array(count * 3);
  const [low, high] = [outline[0][1], outline.at(-1)[1]];
  for (let i = 0; i < count; i += 1) tones.fill(0.72 + 0.28 * clamp(Math.abs(position.getY(i) - low) / Math.abs(high - low)), i * 3, i * 3 + 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return geometry;
}

const arc = (radius, center, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
  const turn = from + ((to - from) * i) / steps;
  return [Math.cos(turn) * radius, center + Math.sin(turn) * radius];
});

const trunk = new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6);
function berry() {
  const shape = new THREE.IcosahedronGeometry(0.05, 0);
  shape.setAttribute('color', new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count * 3).fill(1.7), 3));
  return shape;
}
const TREES = {
  ball: () => assemble([
    [trunk, '#a06a55', [0, 0.2, 0]],
    [pleated(arc(0.4, 0.76, -Math.PI / 2, Math.PI / 2, 7), 12, 0.88), '#ffffff'],
  ]),
  pine: () => assemble([
    [trunk, '#a06a55', [0, 0.16, 0]],
    [pleated([[0.42, 0.26], [0.001, 0.86]], 9, 0.8), '#ffffff'],
    [pleated([[0.33, 0.56], [0.001, 1.1]], 9, 0.8), '#ffffff'],
    [pleated([[0.23, 0.84], [0.001, 1.34]], 9, 0.8), '#ffffff'],
  ]),
  bush: () => assemble([
    [pleated(arc(0.5, 0.1, -0.2, Math.PI / 2, 5), 10, 0.86), '#ffffff'],
    ...[[0.2, 0.42], [1.35, 0.7], [2.5, 0.36], [3.6, 0.62], [4.8, 0.44], [5.7, 0.78], [0.9, 1.16]].map(([turn, up]) => [berry(), '#ffffff', [Math.sin(turn) * Math.cos(up) * 0.47, 0.1 + Math.sin(up) * 0.48, Math.cos(turn) * Math.cos(up) * 0.47]]),
  ]),
};
const LEAVES = ['#8cc48c', '#a9d491', '#ff9cc0', '#ffbdd4', '#7fbf9d', '#f57fae', '#c3dd95'];
const WALLS = ['#ffffff', '#ffd9e4', '#ffe7c4', '#e8dcff', '#d3f0ea', '#ffcfc0'];

const REGION = { front: [0, 0.5, 0.5, 1], side: [0.5, 0.5, 1, 1], roof: [0, 0, 0.5, 0.5], plain: [0.6, 0.1, 0.9, 0.4] };
function panelled(quads) {
  const [positions, uvs] = [[], []];
  quads.forEach(([region, ...corners]) => {
    const [left, low, right, high] = REGION[region];
    const spots = corners.length === 3 ? [[left, low], [right, low], [(left + right) / 2, high]] : [[left, low], [right, low], [right, high], [left, high]];
    (corners.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]).forEach((i) => {
      positions.push(...corners[i]);
      uvs.push(...spots[i]);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function walls(x, y, z) {
  return [
    ['front', [-x, 0, z], [x, 0, z], [x, y, z], [-x, y, z]],
    ['side', [x, 0, z], [x, 0, -z], [x, y, -z], [x, y, z]],
    ['side', [-x, 0, -z], [-x, 0, z], [-x, y, z], [-x, y, -z]],
    ['front', [x, 0, -z], [-x, 0, -z], [-x, y, -z], [x, y, -z]],
  ];
}
const HOUSES = {
  tall() {
    const [x, y, z, top, out] = [0.27, 0.82, 0.25, 0.4, 0.07];
    const drop = (out * top) / x;
    return panelled([
      ...walls(x, y, z),
      ['plain', [-x, y, z], [x, y, z], [0, y + top, z]],
      ['plain', [x, y, -z], [-x, y, -z], [0, y + top, -z]],
      ['roof', [x + out, y - drop, z + out], [x + out, y - drop, -z - out], [0, y + top + 0.01, -z - out], [0, y + top + 0.01, z + out]],
      ['roof', [-x - out, y - drop, -z - out], [-x - out, y - drop, z + out], [0, y + top + 0.01, z + out], [0, y + top + 0.01, -z - out]],
    ]);
  },
  wide() {
    const [x, y, z, top, out] = [0.42, 0.52, 0.27, 0.3, 0.07];
    const drop = (out * top) / z;
    return panelled([
      ...walls(x, y, z),
      ['plain', [x, y, z], [x, y, -z], [x, y + top, 0]],
      ['plain', [-x, y, -z], [-x, y, z], [-x, y + top, 0]],
      ['roof', [-x - out, y - drop, z + out], [x + out, y - drop, z + out], [x + out, y + top + 0.01, 0], [-x - out, y + top + 0.01, 0]],
      ['roof', [x + out, y - drop, -z - out], [-x - out, y - drop, -z - out], [-x - out, y + top + 0.01, 0], [x + out, y + top + 0.01, 0]],
      ['plain', [0.16, y + 0.1, 0.1], [0.27, y + 0.1, 0.1], [0.27, y + top + 0.14, 0.1], [0.16, y + top + 0.14, 0.1]],
      ['plain', [0.27, y + 0.1, 0.1], [0.27, y + 0.1, -0.02], [0.27, y + top + 0.14, -0.02], [0.27, y + top + 0.14, 0.1]],
    ]);
  },
  shop() {
    const [x, y, z] = [0.36, 0.74, 0.28];
    const [low, high, far] = [y * 0.46, y * 0.6, z + 0.17];
    return panelled([
      ...walls(x, y, z),
      ['roof', [-x - 0.04, y, z + 0.04], [x + 0.04, y, z + 0.04], [x + 0.04, y + 0.09, z + 0.04], [-x - 0.04, y + 0.09, z + 0.04]],
      ['roof', [x + 0.04, y, z + 0.04], [x + 0.04, y, -z - 0.04], [x + 0.04, y + 0.09, -z - 0.04], [x + 0.04, y + 0.09, z + 0.04]],
      ['roof', [-x - 0.04, y, -z - 0.04], [-x - 0.04, y, z + 0.04], [-x - 0.04, y + 0.09, z + 0.04], [-x - 0.04, y + 0.09, -z - 0.04]],
      ['roof', [-x - 0.04, y + 0.09, z + 0.04], [x + 0.04, y + 0.09, z + 0.04], [x + 0.04, y + 0.09, -z - 0.04], [-x - 0.04, y + 0.09, -z - 0.04]],
      ['roof', [-x, low, far], [x, low, far], [x, high, z], [-x, high, z]],
    ]);
  },
};

const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 8, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const MARKS = {
  wheel(ink) {
    const root = new THREE.Group();
    const legs = [-1, 1].flatMap((side) => [-1, 1].map((way) => [rod(0.032, 2.02), '#ffffff', [way * 0.42, 0.94, side * 0.2], [0, 0, way * 0.43]]));
    root.add(new THREE.Mesh(assemble([...legs, [rod(0.06, 0.56), '#e8357f', [0, 1.82, 0], [Math.PI / 2, 0, 0]], [box(1.5, 0.09, 0.8), '#f7bccb', [0, 0.045, 0]]]), ink));
    const wheel = new THREE.Mesh(assemble([
      ...[-0.11, 0.11].map((z) => [new THREE.TorusGeometry(1.18, 0.028, 6, 40), '#e8357f', [0, 0, z]]),
      ...[-0.11, 0.11].map((z) => [new THREE.TorusGeometry(0.62, 0.016, 6, 30), '#ffffff', [0, 0, z]]),
      ...Array.from({ length: 6 }, (_, i) => [rod(0.015, 2.36, 5), '#ffd9e9', [0, 0, i % 2 ? 0.11 : -0.11], [0, 0, (i / 6) * Math.PI]]),
    ]), ink);
    wheel.position.y = 1.82;
    const cabin = assemble([[box(0.25, 0.17, 0.2), '#ffffff', [0, -0.17, 0]], [rod(0.17, 0.09, 8, 0.02), '#f7a24f', [0, 0, 0]], [box(0.2, 0.05, 0.16), '#ffd9e9', [0, -0.235, 0]]]);
    const cabins = Array.from({ length: 10 }, (_, i) => {
      const mesh = new THREE.Mesh(cabin, ink);
      wheel.add(mesh);
      return [mesh, (i / 10) * TAU];
    });
    root.add(wheel);
    return { root, live(time) {
      wheel.rotation.z = time * 0.14;
      cabins.forEach(([mesh, turn]) => {
        mesh.position.set(Math.cos(turn) * 1.18, Math.sin(turn) * 1.18, 0);
        mesh.rotation.z = -wheel.rotation.z;
      });
    } };
  },
  mill(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(assemble([
      [rod(0.46, 1.5, 8, 0.3), '#fff4ee', [0, 0.75, 0]],
      [rod(0.4, 0.42, 8, 0.02), '#e8357f', [0, 1.7, 0]],
      [box(0.2, 0.36, 0.05), '#6f4aa0', [0, 0.18, 0.43]],
      [box(0.13, 0.17, 0.05), '#7c4a78', [0, 0.9, 0.37]],
      [rod(0.035, 0.24), '#c98b3f', [0, 1.5, 0.42], [Math.PI / 2, 0, 0]],
    ]), ink));
    const sails = new THREE.Mesh(assemble(Array.from({ length: 4 }, (_, i) => {
      const turn = (i / 4) * TAU;
      const at = (along, aside) => [Math.cos(turn) * along - Math.sin(turn) * aside, Math.sin(turn) * along + Math.cos(turn) * aside, 0];
      return [[box(0.98, 0.03, 0.03), '#c98b3f', at(0.49, 0), [0, 0, turn]], [box(0.7, 0.2, 0.012), '#ffd9e9', at(0.6, 0.11), [0, 0, turn]]];
    }).flat()), ink);
    sails.position.set(0, 1.5, 0.55);
    root.add(sails);
    return { root, live(time) { sails.rotation.z = -time * 0.42; } };
  },
  lighthouse(ink) {
    const root = new THREE.Group();
    const steps = 6;
    const wide = (i) => 0.4 - i * 0.028;
    root.add(new THREE.Mesh(assemble([
      ...Array.from({ length: steps }, (_, i) => [rod(wide(i), 0.3, 18, wide(i + 1)), i % 2 ? '#ffffff' : '#e8357f', [0, 0.15 + i * 0.3, 0]]),
      [rod(0.34, 0.06, 18), '#6b3a63', [0, 1.83, 0]],
      [rod(0.17, 0.28, 10), '#ffe6a3', [0, 2, 0]],
      [rod(0.26, 0.2, 10, 0.02), '#e8357f', [0, 2.23, 0]],
      [new THREE.SphereGeometry(0.04, 8, 6), '#f7c35a', [0, 2.36, 0]],
      [box(0.18, 0.3, 0.05), '#6f4aa0', [0, 0.15, 0.39]],
    ]), ink));
    return { root };
  },
  balloon(ink) {
    const root = new THREE.Group();
    const float = new THREE.Group();
    const gores = Array.from({ length: 12 }, (_, i) => {
      const part = new THREE.LatheGeometry([...arc(0.72, 0, -Math.PI / 2 + 0.42, Math.PI / 2, 12)].map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y)), 2, (i / 12) * TAU, TAU / 12);
      return [part, i % 2 ? '#fff3ee' : ['#e8357f', '#f7a24f', '#9b6fd0'][Math.floor(i / 2) % 3]];
    });
    float.add(new THREE.Mesh(assemble([
      ...gores,
      [rod(0.2, 0.16, 12, 0.3), '#c4306c', [0, -0.71, 0]],
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => [rod(0.008, 0.36, 4), '#8d5a4a', [x * 0.12, -0.95, z * 0.12]])),
      [box(0.3, 0.2, 0.3), '#c98b4f', [0, -1.18, 0]],
      [box(0.34, 0.04, 0.34), '#a86c38', [0, -1.08, 0]],
    ]), ink));
    root.add(float);
    return { root, live(time) {
      float.position.y = 2.5 + Math.sin(time * 0.7) * 0.09;
      float.rotation.z = Math.sin(time * 0.5) * 0.03;
    } };
  },
  clock(ink) {
    const root = new THREE.Group();
    const pitch = rod(0.44, 0.52, 4, 0.01).rotateY(Math.PI / 4);
    root.add(new THREE.Mesh(assemble([
      [box(0.66, 0.16, 0.66), '#f3b0c6', [0, 0.08, 0]],
      [box(0.5, 1.5, 0.5), '#fff4ee', [0, 0.86, 0]],
      [box(0.58, 0.07, 0.58), '#f7a24f', [0, 1.62, 0]],
      [box(0.5, 0.42, 0.5), '#ffe7ef', [0, 1.84, 0]],
      [pitch, '#9b6fd0', [0, 2.31, 0]],
      [rod(0.17, 0.02, 24), '#ffffff', [0, 1.84, 0.255], [Math.PI / 2, 0, 0]],
      [new THREE.TorusGeometry(0.17, 0.018, 6, 26), '#c4306c', [0, 1.84, 0.262]],
      [box(0.02, 0.12, 0.012), '#431a3d', [0, 1.88, 0.272]],
      [box(0.09, 0.02, 0.012), '#431a3d', [0.035, 1.84, 0.272]],
      [box(0.16, 0.34, 0.03), '#6f4aa0', [0, 0.33, 0.255]],
      ...[0.8, 1.2].map((y) => [box(0.12, 0.2, 0.02), '#7c4a78', [0, y, 0.255]]),
    ]), ink));
    return { root };
  },
};

export function createLand(kit, plan) {
  const root = new THREE.Group();
  const { edges, wide, panels, landAt } = plan;
  const deep = edges.near - edges.far;
  const middle = [(edges.left + edges.right) / 2, (edges.near + edges.far) / 2];
  const ink = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }));

  function flat(geometry, material, order) {
    Object.assign(material, { depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  const top = [];
  const grounds = [];
  for (let i = 0; i < panels; i += 1) {
    const [a, b] = [edges.left + (wide * i) / panels, edges.left + (wide * (i + 1)) / panels];
    const corners = [[a, edges.near], [b, edges.near], [b, edges.far], [a, edges.far]];
    [0, 1, 2, 0, 2, 3].forEach((k) => {
      const [x, z] = corners[k];
      top.push(x, landAt(x), z);
      grounds.push(x / TILE, -z / TILE);
    });
  }
  const ground = new THREE.BufferGeometry();
  ground.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  ground.setAttribute('uv', new THREE.Float32BufferAttribute(grounds, 2));
  ground.computeVertexNormals();
  const sheet = new THREE.Mesh(ground, createGround(kit, plan, TILE));
  sheet.renderOrder = -20;
  sheet.receiveShadow = true;
  root.add(sheet);

  const rim = [];
  const lip = 0.1;
  const wall = (x, z, a, b) => rim.push(x, landAt(x), z, x, landAt(x) - lip, z, a, landAt(a) - lip, b, x, landAt(x), z, a, landAt(a) - lip, b, a, landAt(a), b);
  for (let i = 0; i < panels; i += 1) {
    const [a, b] = [edges.left + (wide * i) / panels, edges.left + (wide * (i + 1)) / panels];
    wall(a, edges.near, b, edges.near);
  }
  const border = new THREE.BufferGeometry();
  border.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3));
  border.computeVertexNormals();
  root.add(new THREE.Mesh(border, crafted(new THREE.MeshLambertMaterial({ color: '#f0bccd', side: THREE.DoubleSide }), { size: 1.1, rim: 0 })));

  const creases = Array.from({ length: panels - 1 }, (_, i) => edges.left + (wide * (i + 1)) / panels);
  const strip = (points, halfAt, uvAt) => {
    const [positions, uvs, indices] = [[], [], []];
    points.forEach(([x, z], i) => {
      const [before, after] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
      const long = Math.hypot(dx, dz) || 1;
      const half = halfAt(i);
      [1, -1].forEach((side) => {
        const [a, b] = [clamp(x + (dz / long) * half * side, edges.left, edges.right), clamp(z - (dx / long) * half * side, edges.far, edges.near)];
        positions.push(a, landAt(a) + 0.002, b);
        uvs.push(...uvAt(i, side));
      });
      if (i) indices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    return geometry;
  };
  const colored = (color, options) => crafted(new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...options }), { size: 1.1, rim: 0, isPaper: true });

  creases.forEach((x, i) => flat(strip([[x, edges.near], [x, edges.far]], () => 0.022, () => [0, 0]), colored(i % 2 ? '#ffffff' : '#edb9c9'), -18));

  const blob = ({ x, z, radius, phase }, grow) => {
    const points = Array.from({ length: 41 }, (_, i) => {
      const turn = (i / 40) * TAU;
      const reach = (radius + grow) * (1 + 0.1 * Math.sin(turn * 3 + phase) + 0.05 * Math.sin(turn * 5 + phase * 2));
      return [x + Math.cos(turn) * reach, z + Math.sin(turn) * reach * 0.8];
    });
    const positions = [];
    points.slice(1).forEach((point, i) => [[x, z], point, points[i]].forEach(([a, b]) => {
      const [c, d] = [clamp(a, edges.left, edges.right), clamp(b, edges.far, edges.near)];
      positions.push(c, landAt(c) + 0.002, d);
    }));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return geometry;
  };
  const greens = [];
  const whole = (list, tone, order) => {
    if (!list.length) return;
    greens.push(crafted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { size: 1.2, depth: 0.5, rim: 0 }));
    flat(assemble(list.map(([park, grow]) => [blob(park, grow), WORLDS[park.zone].park[tone]])), greens.at(-1), order);
  };
  whole(plan.parks.map((park) => [park, 0.09]), 0, -17);
  whole(plan.parks.map((park) => [park, 0]), 1, -16);
  whole(plan.parks.map((park) => [{ ...park, radius: park.radius * 0.52 }, 0]), 2, -15);

  const water = kit.toTexture(paintWater());
  water.wrapS = THREE.RepeatWrapping;
  water.wrapT = THREE.RepeatWrapping;
  plan.rivers.forEach((river) => {
    const across = [...new Set([...Array.from({ length: 81 }, (_, i) => edges.left + (wide * i) / 80), ...creases])].sort((a, b) => a - b);
    const line = across.map((x) => [x, plan.riverAt(river, x)]);
    flat(strip(line, () => river.half + 0.13, () => [0, 0]), colored('#f8dcc0'), -14);
    flat(strip(line, () => river.half, (i, side) => [across[i] / 5.6, (side + 1) / 2]), new THREE.MeshLambertMaterial({ map: water, side: THREE.DoubleSide }), -13);
  });
  plan.ponds.forEach((pond) => {
    const line = pond.map(({ x, z }) => [x, z]);
    const sums = pond.reduce((all, { x, z }, i) => [...all, i ? all[i - 1] + Math.hypot(x - pond[i - 1].x, z - pond[i - 1].z) : 0], []);
    flat(strip(line, (i) => pond[i].half + 0.15, () => [0, 0]), colored('#fff3df'), -14);
    flat(strip(line, (i) => pond[i].half, (i, side) => [sums[i] / 5.6, (side + 1) / 2]), new THREE.MeshLambertMaterial({ map: water, side: THREE.DoubleSide }), -10.5);
  });
  plan.roads.forEach((road) => flat(strip(road, () => 0.25, () => [0, 0]), colored('#f0b4c8'), -12));
  plan.roads.forEach((road) => flat(strip(road, () => 0.2, () => [0, 0]), colored('#fffaf7'), -11));

  const solid = (geometry, material = ink, parent = root) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const world = createWorldInk();
  const crowded = createWorldInk(world.uniforms).material;
  const leafy = crafted(breezy(new THREE.MeshLambertMaterial({ vertexColors: true }), world.uniforms.clock));
  const giants = createGiants(plan, world.material);
  root.add(giants.root);
  const lamps = [];
  const kinds = {};
  plan.items.forEach((item) => { (kinds[item.kind] ??= []).push(item); });
  const facades = {};
  const facadeOf = (kind) => {
    facades[kind] ??= (() => {
      const [map, light] = paintHouse(kind).map((canvas) => kit.toTexture(canvas));
      const material = crafted(new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: light, emissiveIntensity: 0, side: THREE.DoubleSide }), { rim: 0.2, isPaper: true });
      lamps.push(material);
      return material;
    })();
    return facades[kind];
  };
  const groves = Object.entries(kinds).map(([kind, list]) => {
    const isWorld = isWorldThing(kind);
    const material = isWorld ? crowded : HOUSES[kind] ? facadeOf(kind) : leafy;
    const mesh = new THREE.InstancedMesh(isWorld ? buildThing(kind) : (HOUSES[kind] ?? TREES[kind])(), material, list.length);
    const tones = isWorld ? tintsOf(kind) : HOUSES[kind] ? WALLS : LEAVES;
    list.forEach((item, i) => mesh.setColorAt(i, new THREE.Color(tones[Math.floor(item.tint * tones.length)])));
    mesh.castShadow = kind !== 'bush';
    mesh.receiveShadow = isWorld || Boolean(HOUSES[kind]);
    mesh.frustumCulled = false;
    root.add(mesh);
    return {
      mesh,
      list: list.map((item) => ({
        ...item, y: landAt(item.x), up: 0, speed: 0, hop: 0, poked: -9, bend: 0, isBusy: false, isSoft: !HARD.has(kind), color: `#${new THREE.Color(tones[Math.floor(item.tint * tones.length)]).getHexString()}`,
      })),
    };
  });

  const marks = plan.landmarks.map(({ x, z, kind }) => {
    const { root: own, live } = SIGHTS[kind]?.(world.material) ?? MARKS[kind](ink);
    own.position.set(x, landAt(x), z);
    own.scale.setScalar(0.001);
    own.traverse((child) => {
      child.castShadow = true;
      child.receiveShadow = true;
    });
    root.add(own);
    return { root: own, live, kind, x, z, size: 1, up: 0, speed: 0, turn: 0, poked: -9, spin: 0 };
  });

  const puff = new THREE.Shape();
  puff.moveTo(-0.95, -0.2);
  puff.lineTo(0.95, -0.2);
  puff.absarc(0.95, 0.06, 0.26, -Math.PI / 2, Math.PI * 0.62);
  puff.absarc(0.42, 0.3, 0.38, Math.PI * 0.08, Math.PI * 0.86);
  puff.absarc(-0.24, 0.34, 0.46, Math.PI * 0.2, Math.PI * 0.94);
  puff.absarc(-0.94, 0.08, 0.28, Math.PI * 0.46, Math.PI * 1.5);
  const cloud = slab(puff, 0.05, 0.014, { segments: 2, curve: 12 });
  const clouds = new THREE.InstancedMesh(assemble([[cloud, '#ffffff'], [cloud, '#ffe6ef', [0.34, -0.1, 0.14], [], 0.62], [rod(0.006, 7, 4), '#ffffff', [-0.2, 4, 0]]]), crafted(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.12 }), { size: 0.8 }), Math.max(1, plan.clouds.length));
  clouds.count = plan.clouds.length;
  clouds.frustumCulled = false;
  root.add(clouds);

  const { stars, gulls, darts } = plan.aloft;
  const [hung, flock, squad] = [[stars, hangingStar, 'lantern'], [gulls, gull, 'lantern'], [darts, dart, 'pencil']].map(([list, shape, dye]) => {
    if (!list.length) return undefined;
    const mesh = new THREE.InstancedMesh(shape(), crowded, list.length);
    const tones = tintsOf(dye);
    list.forEach((item, i) => mesh.setColorAt(i, new THREE.Color(tones[Math.floor(item.tint * tones.length)])));
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  });

  const fold = (a, b, c) => [...a, ...b, ...c];
  const hull = new THREE.BufferGeometry();
  const [bow, stern, side, keel] = [[0.42, 0.2, 0], [-0.42, 0.2, 0], 0.15, 0.02];
  hull.setAttribute('position', new THREE.Float32BufferAttribute([
    ...[-1, 1].flatMap((way) => [
      ...fold([-0.24, keel, 0], [0.24, keel, 0], [0.2, 0.17, side * way]), ...fold([-0.24, keel, 0], [0.2, 0.17, side * way], [-0.2, 0.17, side * way]),
      ...fold([0.24, keel, 0], bow, [0.2, 0.17, side * way]), ...fold([-0.24, keel, 0], [-0.2, 0.17, side * way], stern),
    ]),
    ...fold([-0.19, 0.1, 0], [0.19, 0.1, 0], [0, 0.46, 0]),
  ], 3));
  hull.computeVertexNormals();
  const boats = new THREE.InstancedMesh(hull, new THREE.MeshLambertMaterial({ color: '#fffafc', side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.1 }), Math.max(1, plan.boats.length));
  boats.count = plan.boats.length;
  boats.castShadow = true;
  boats.frustumCulled = false;
  root.add(boats);

  const hills = [['#f3b3cd', 0.1, 1.5, 1], ['#e595bd', 0.9, 2.1, 2.4], ['#c88bc4', 1.7, 2.8, 4.1]].map(([color, back, tall, phase]) => {
    const shape = new THREE.Shape();
    const ends = (i) => clamp(Math.min(i, 160 - i) / 24) ** 0.6;
    shape.moveTo(-wide / 2, 0);
    for (let i = 0; i <= 160; i += 1) {
      const x = -wide / 2 + (wide * i) / 160;
      shape.lineTo(x, tall * ends(i) * (0.62 + 0.26 * Math.sin(x * 0.8 + phase) + 0.14 * Math.sin(x * 2.1 + phase * 3)));
    }
    shape.lineTo(wide / 2, 0);
    const mesh = solid(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), crafted(new THREE.MeshLambertMaterial({ color }), { size: 1.6, depth: 0.4, rim: 0 }));
    mesh.position.set(middle[0], 0, edges.far + 1.75 - back);
    return mesh;
  });

  const spring = (thing, goal, seconds) => {
    if (Math.abs(goal - thing.up) < 0.0015 && Math.abs(thing.speed) < 0.01) {
      if (thing.up === goal) return false;
      thing.up = goal;
      thing.speed = 0;
      return true;
    }
    thing.speed += ((goal - thing.up) * 92 - thing.speed * 11.5) * seconds;
    thing.up += thing.speed * seconds;
    return true;
  };

  const beams = plan.items.filter(({ kind }) => kind === 'lamp' || kind === 'lantern' || kind === 'candle');
  const halo = (() => {
    if (!beams.length) return undefined;
    const [canvas, context] = board(128, 128, '#000000');
    const shade = context.createRadialGradient(64, 64, 2, 64, 64, 63);
    [[0, '#ffffff'], [0.3, '#9a9a9a'], [0.65, '#303030'], [1, '#000000']].forEach(([at, color]) => shade.addColorStop(at, color));
    context.fillStyle = shade;
    context.fillRect(0, 0, 128, 128);
    const material = new THREE.MeshBasicMaterial({
      map: kit.toTexture(canvas), color: '#ffb45e', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, fog: false,
    });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, beams.length);
    const spot = new THREE.Object3D();
    beams.forEach(({ x, z, turn, size, kind }, i) => {
      const reach = kind === 'lantern' ? 0.34 * size : 0;
      const [a, b] = [x + Math.cos(turn) * reach, z - Math.sin(turn) * reach];
      spot.position.set(a, landAt(a) + 0.02, b);
      spot.rotation.set(0, 0, Math.atan((landAt(a + 0.1) - landAt(a - 0.1)) / 0.2));
      spot.scale.setScalar(kind === 'candle' ? 0.9 + size : 2.3 * size + 0.5);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    });
    mesh.frustumCulled = false;
    mesh.visible = false;
    root.add(mesh);
    return mesh;
  })();

  const place = new THREE.Object3D();
  place.rotation.order = 'YXZ';
  let isFirst = true;
  const wave = { x: 0, z: 0, since: -99 };
  let isLit = false;
  let lit = 0;
  const noises = [];

  return {
    root,
    noises: () => noises.splice(0),
    middle,
    wide,
    deep,
    crowded,

    wake({ x, z, zone }, time) {
      Object.assign(wave, { x, z, since: time });
      if (!zone) isLit = true;
    },

    things() {
      return [
        ...groves.flatMap(({ list }) => list.filter(({ up }) => up > 0.6).map((own) => ({
          own, what: LIGHTS.has(own.kind) ? 'light' : HOUSES[own.kind] || own.kind === 'hut' || own.kind === 'books' ? 'house' : own.isSoft ? 'plant' : 'small', name: own.kind, x: own.x, y: own.y, z: own.z, tall: (TALL[own.kind] ?? 1.1) * own.size, color: own.color,
        }))),
        ...marks.filter(({ up }) => up > 0.6).map((own) => ({ own, what: 'mark', name: own.kind, x: own.x, y: landAt(own.x), z: own.z, tall: 2.3, color: '#ffe3a6' })),
        ...plan.clouds.map((own) => ({ own, what: 'cloud', name: 'cloud', x: own.x, y: landAt(own.x) + own.y - 0.2 * own.size, z: own.z, tall: 0.95 * own.size, color: '#bfe6f4' })),
        ...giants.things(),
      ];
    },

    move({ seconds, time, x, z, reach, dusk, lifted, camera, still, folk }) {
      water.offset.set(still ? 0 : -time * 0.026, still ? 0 : Math.sin(time * 0.5) * 0.02);
      const shakeOf = ({ poked }) => {
        const t = time - poked;
        return still || t > SHAKE ? 0 : Math.sin(t * 17) * Math.exp(-t * 3.4);
      };
      if (isLit && lit < 1) lit = still ? 1 : Math.min(1, lit + seconds / 1.6);
      const beat = time - wave.since;
      const hopOf = (thing) => {
        if (still || beat > 3) return 0;
        const t = (beat - Math.hypot(thing.x - wave.x, thing.z - wave.z) / 8) / 0.62;
        return t > 0 && t < 1 ? 4 * t * (1 - t) : 0;
      };
      giants.move({ x, z, far: 34 + reach * 2, time, still });
      hills.forEach((mesh) => { mesh.scale.x = 2.6 - 1.6 * lifted; });
      greens.forEach((material) => material.color.setRGB(1 - dusk * 0.2, 1 + dusk * 0.12, 1 - dusk * 0.06));
      const steps = Math.min(4, Math.max(1, Math.ceil(seconds / 0.017)));
      const blocks = (thing) => {
        const front = thing.z - z - 3.2;
        return lifted < 0.5 && front > 1 && front < 10 && Math.abs(thing.x - x) < 5.6;
      };
      const goalOf = (thing) => (!(thing.root && blocks(thing)) && Math.hypot(thing.x - x, thing.z - z) < REACH + reach + (thing.tint ?? 0) * 1.4 ? 1 : 0);
      const advance = (thing) => {
        const goal = goalOf(thing);
        if (still) {
          const was = thing.up;
          thing.up = goal;
          return was !== goal;
        }
        let isMoving = false;
        for (let i = 0; i < steps; i += 1) isMoving = spring(thing, goal, seconds / steps) || isMoving;
        return isMoving;
      };
      let moved = isFirst;
      groves.forEach(({ mesh, list }) => {
        let changed = false;
        list.forEach((item, i) => {
          const hop = hopOf(item);
          const shake = shakeOf(item);
          let [bend, dx, dz] = [0, 0, 0];
          const was = item.bend;
          if (item.isSoft && !still && item.up > 0.5) {
            folk.forEach((one) => {
              const [a, b] = [item.x - one.x, item.z - one.z];
              if (Math.abs(a) > BRUSH || Math.abs(b) > BRUSH) return;
              const level = Math.max(0, 1 - Math.hypot(a, b) / BRUSH);
              if (level > bend) [bend, dx, dz] = [level, a, b];
            });
            if (bend) item.way = Math.atan2(dx, dz) - item.turn;
            item.bend += (bend - item.bend) * (1 - Math.exp(-seconds * 9));
            if (item.bend < 0.002) item.bend = 0;
          }
          const isBusy = Boolean(shake) || Math.abs(item.bend - was) > 0.0006;
          const isStirred = isBusy || item.isBusy;
          item.isBusy = isBusy;
          const before = item.up;
          if (!advance(item) && !isFirst && hop === item.hop && !isStirred) return;
          if (before < 0.5 && item.up >= 0.5 && !isFirst && !still && lifted < 0.05) noises.push({ kind: 'rise', name: item.kind, x: item.x, y: item.y, z: item.z });
          item.hop = hop;
          const up = Math.max(0.0001, item.up) * (1 + hop * 0.12 + shake * 0.16);
          const lean = item.bend * 0.55;
          place.position.set(item.x, item.y - 0.01 + hop * 0.34 + Math.max(0, shake) * 0.12, item.z);
          place.rotation.set(-1.45 * (1 - Math.min(1, item.up)) + (lean ? Math.cos(item.way) * lean : 0), item.turn, (lean ? -Math.sin(item.way) * lean : 0) + shake * (item.isSoft ? 0.2 : 0.06));
          const broad = item.size * Math.min(1, item.up * 1.8) * (1 - shake * 0.09);
          place.scale.set(broad, item.size * up, broad);
          place.updateMatrix();
          mesh.setMatrixAt(i, place.matrix);
          changed = true;
        });
        if (changed) mesh.instanceMatrix.needsUpdate = true;
        moved ||= changed;
      });
      marks.forEach((mark) => {
        const shake = shakeOf(mark);
        if (advance(mark) || shake || mark.isBusy) {
          mark.root.scale.set(Math.max(0.001, mark.up * (1 - shake * 0.06)), Math.max(0.001, mark.up * (1 + shake * 0.1)), Math.max(0.001, mark.up * (1 - shake * 0.06)));
          mark.root.rotation.x = -1.3 * (1 - Math.min(1, mark.up));
          mark.root.rotation.z = shake * 0.05;
          moved = true;
        }
        mark.isBusy = Boolean(shake);
        if (!still) mark.spin += seconds * 7 * Math.exp(-Math.max(0, time - mark.poked) * 0.9);
        mark.root.visible = mark.up > 0.01;
        if (mark.root.visible && mark.live) mark.live(still ? 2 : time + mark.spin);
      });
      plan.clouds.forEach((item, i) => {
        const near = Math.hypot(item.x - camera.x, item.y - camera.y, item.z - camera.z);
        const shown = clamp((near - 2.6) / 2) * clamp((camera.y - item.y + 9) / 3);
        const shake = shakeOf({ poked: item.poked ?? -9 });
        place.position.set(item.x + (still ? 0 : Math.sin(time * 0.16 + item.phase) * 0.16), landAt(item.x) + item.y, item.z);
        place.rotation.set(0, still ? 0 : Math.sin(time * 0.23 + item.phase) * 0.12, 0);
        place.scale.set(Math.max(0.0001, item.size * shown * (1 + shake * 0.12)), Math.max(0.0001, item.size * shown * (1 - shake * 0.2)), Math.max(0.0001, item.size * shown));
        place.updateMatrix();
        clouds.setMatrixAt(i, place.matrix);
      });
      clouds.instanceMatrix.needsUpdate = true;
      plan.boats.forEach((boat, i) => {
        const drift = still ? 0 : Math.sin(time * 0.12 + boat.phase) * 0.7;
        const at = boat.x + drift;
        place.position.set(at, landAt(at) + (still ? 0 : Math.sin(time * 1.3 + boat.phase) * 0.012), plan.riverAt(boat.river, at));
        place.rotation.set(0, boat.phase % 2 > 1 ? 0.2 : Math.PI - 0.15, still ? 0 : Math.sin(time * 1.1 + boat.phase) * 0.05);
        place.scale.setScalar(1.15);
        place.updateMatrix();
        boats.setMatrixAt(i, place.matrix);
      });
      boats.instanceMatrix.needsUpdate = true;
      const seen = (item, far) => clamp((Math.hypot(item.x - camera.x, item.y - camera.y, item.z - camera.z) - 2.6) / 2) * clamp((far - Math.hypot(item.x - x, item.z - z)) / 3);
      if (hung) {
        stars.forEach((item, i) => {
          place.position.set(item.x, landAt(item.x) + item.y, item.z);
          place.rotation.set(0, still ? 0.2 : Math.sin(time * 0.5 + item.phase) * 0.7, 0);
          place.scale.setScalar(Math.max(0.0001, item.size * seen(item, REACH + reach + 4)));
          place.updateMatrix();
          hung.setMatrixAt(i, place.matrix);
        });
        hung.instanceMatrix.needsUpdate = true;
      }
      [[flock, gulls, 0.26], [squad, darts, 0.42]].forEach(([mesh, list, bank]) => {
        if (!mesh) return;
        list.forEach((item, i) => {
          const turn = (still ? 0 : time * item.pace) + item.phase;
          const way = Math.sign(item.pace);
          place.position.set(item.x + Math.cos(turn) * item.reach, landAt(item.x) + item.y + (still ? 0 : Math.sin(time * 0.9 + item.phase) * 0.12), item.z + Math.sin(turn) * item.reach * 0.6);
          place.rotation.set(0, Math.atan2(-Math.sin(turn) * way, Math.cos(turn) * 0.6 * way), -bank * way);
          place.scale.setScalar(Math.max(0.0001, item.size * seen(item, REACH + reach + 4)));
          place.updateMatrix();
          mesh.setMatrixAt(i, place.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      });
      const glow = Math.max(dusk, lit * 0.8);
      world.uniforms.glow.value = 0.12 + glow * 0.68;
      world.uniforms.clock.value = still ? 0 : time;
      lamps.forEach((material) => { material.emissiveIntensity = glow * 0.95; });
      if (halo) {
        halo.visible = glow > 0.02;
        halo.material.opacity = Math.max(dusk * 0.62, lit * 0.3);
      }
      isFirst = false;
      return moved;
    },

    street: (many) => Object.keys(HOUSES).map((kind) => {
      const mesh = new THREE.InstancedMesh(HOUSES[kind](), facadeOf(kind), many);
      for (let i = 0; i < many; i += 1) mesh.setColorAt(i, new THREE.Color(WALLS[(i * 2 + kind.length) % WALLS.length]));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    }),
  };
}
