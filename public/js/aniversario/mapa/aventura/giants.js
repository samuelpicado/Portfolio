import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord, rounded, slab } from '../../lobby/lobby-kit.js';
import { assemble } from '../map-land.js';
import { crafted } from './craft.js';
import { bodyOf, createRoom, edgeOf, solid } from './room.js';
import { dressed } from './world-things.js';

function wound(at, steps, thick, wide) {
  const [spots, faces] = [[], []];
  const corners = [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]];
  corners.forEach(([a, b, c, d], side) => {
    for (let i = 0; i <= steps; i += 1) {
      const [turn, reach] = at(i / steps);
      [[a, b], [c, d]].forEach(([up, along]) => {
        const far = reach + (up * thick) / 2;
        spots.push(Math.cos(turn) * far, Math.sin(turn) * far, (along * wide) / 2);
      });
      if (i === steps) continue;
      const own = (side * (steps + 1) + i) * 2;
      faces.push(own, own + 1, own + 2, own + 1, own + 3, own + 2);
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

const TAU = Math.PI * 2;
const GAP = 1.7;
const OUT = 0.55;
const PLANK = 3.1;
const WOODS = ['#b0754a', '#a96d43', '#b87e53', '#a4683f', '#b37950'];
const STEEL = '#c3cad8';
const GOLD = '#e8b75d';
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 24, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const ball = (radius, wide = 24, tall = 16) => new THREE.SphereGeometry(radius, wide, tall);
const ring = (radius, thick, sides = 8, many = 40) => new THREE.TorusGeometry(radius, thick, sides, many);
const lathe = (points, sides = 30) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y)), sides);

function button(radius, color, place, turn = [], light = '#ffffff') {
  const own = new THREE.Object3D();
  own.position.set(...place);
  own.rotation.set(...[0, 1, 2].map((i) => turn[i] ?? 0));
  own.updateMatrix();
  const at = (shape, tone) => [shape.applyMatrix4(own.matrix), tone];
  return [
    at(rod(radius, radius * 0.26, 28), color),
    at(ring(radius * 0.92, radius * 0.12, 8, 30).rotateX(Math.PI / 2).translate(0, radius * 0.12, 0), color),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => at(rod(radius * 0.11, 0.02, 10).translate(x * radius * 0.24, radius * 0.135, z * radius * 0.24), '#43204a')),
    at(box(radius * 0.72, radius * 0.07, radius * 0.1).rotateY(Math.PI / 4).translate(0, radius * 0.16, 0), light),
    at(box(radius * 0.72, radius * 0.07, radius * 0.1).rotateY(-Math.PI / 4).translate(0, radius * 0.18, 0), light),
  ];
}

function spool(color, [x, y, z], size = 1) {
  return [
    ...[0.07, 1.53].map((up) => [rod(0.62 * size, 0.14 * size), '#c98b4f', [x, y + up * size, z]]),
    [rod(0.44 * size, 1.36 * size), color, [x, y + 0.8 * size, z]],
    ...Array.from({ length: 13 }, (_, i) => [ring(0.45 * size, 0.055 * size, 5, 28), color, [x, y + (0.2 + i * 0.1) * size, z], [Math.PI / 2, (i % 2 ? 0.05 : -0.05), 0]]),
    [rod(0.14 * size, 0.02, 14), '#6b3f22', [x, y + 1.61 * size, z]],
  ];
}

const pin = (color, [x, y, z], [a, c]) => {
  const own = new THREE.Object3D();
  own.position.set(x, y, z);
  own.rotation.set(a, 0, c);
  own.updateMatrix();
  return [[rod(0.018, 0.8, 6).translate(0, 0.3, 0).applyMatrix4(own.matrix), STEEL], [ball(0.1, 12, 9).translate(0, 0.72, 0).applyMatrix4(own.matrix), color]];
};

const GIANTS = {
  yarn: () => [
    [ball(1.18), '#e8357f', [0, 1.16, 0]],
    ...Array.from({ length: 30 }, (_, i) => [ring(1.17 - (i % 3) * 0.012, 0.062, 6, 44), ['#f0578f', '#d92a74', '#ff7fae'][i % 3], [0, 1.16, 0], [(i % 5) * 0.62 + i * 0.05, Math.floor(i / 5) * 0.56, i * 0.21]]),
    [cord([[0.7, 0.1, 0.9], [1.3, 0.06, 1.3], [2.1, 0.06, 0.9], [2.5, 0.06, 1.6], [3.2, 0.06, 1.3]], 0.062, { segments: 50, sides: 7 }), '#f0578f'],
    ...[-1, 1].flatMap((side) => [
      [rod(0.055, 3.6, 12, 0.05), '#d9a673', [side * 0.42, 2.06, 0.1], [0.12, 0, side * 0.42]],
      [ball(0.13, 14, 10), side > 0 ? '#3fb0a4' : '#ffb84d', [side * -0.33, 3.72, 0.32]],
    ]),
  ],
  scissors: () => {
    const blade = new THREE.Shape();
    [[-0.05, 2.3], [0.2, 2.24], [0.23, 1.4], [0.02, 0]].forEach(([x, y], i) => blade[i ? 'lineTo' : 'moveTo'](x, y));
    return [-1, 1].flatMap((side) => {
      const own = new THREE.Object3D();
      own.position.set(0, 2.12, side * 0.05);
      own.rotation.z = side * 0.2;
      own.updateMatrix();
      const at = (shape, color) => [shape.applyMatrix4(own.matrix), color];
      const cut = new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
      return [
        at(cut.scale(side, 1, 1).translate(0, -2.1, -0.025), STEEL),
        at(rod(0.12, 0.92, 14, 0.09).translate(side * -0.13, 0.62, 0), '#3fb0a4'),
        at(ring(0.46, 0.12, 12, 34).scale(0.86, 1.16, 1).translate(side * -0.34, 1.5, 0), '#3fb0a4'),
      ];
    }).concat([[rod(0.13, 0.26, 20).rotateX(Math.PI / 2), GOLD, [0, 2.14, 0]], [box(0.17, 0.035, 0.02), '#a86c38', [0, 2.14, 0.135], [0, 0, 0.5]]]);
  },
  tape: () => {
    const reachAt = (t) => 0.42 + t * 0.92;
    const coil = [[wound((t) => [t * TAU * 5, reachAt(t)], 210, 0.05, 0.62).translate(0, 1.36, 0), '#ffd36b'], ...Array.from({ length: 62 }, (_, i) => {
      const t = 0.42 + (i / 62) * 0.58;
      const [turn, reach] = [t * TAU * 5, reachAt(t) + 0.026];
      return [box(0.02, 0.012, i % 5 ? 0.14 : 0.28), i % 5 ? '#7a4a2c' : '#e8357f', [Math.cos(turn) * reach, 1.36 + Math.sin(turn) * reach, i % 5 ? 0.23 : 0.16], [0, 0, turn + Math.PI / 2]];
    })];
    const strip = Array.from({ length: 26 }, (_, i) => [box(0.17, 0.045, 0.62), '#ffd36b', [1.2 + i * 0.165, 0.05 + Math.max(0, Math.sin(i * 0.42 - 0.6)) * 0.3, 0], [0, 0, Math.cos(i * 0.42 - 0.6) * 0.42 * (Math.sin(i * 0.42 - 0.6) > 0 ? 1 : 0.12)]]);
    const ticks = Array.from({ length: 26 }, (_, i) => [box(0.028, 0.02, i % 5 ? 0.16 : 0.32), '#7a4a2c', [1.2 + i * 0.165, 0.082 + Math.max(0, Math.sin(i * 0.42 - 0.6)) * 0.3, i % 5 ? 0.22 : 0.14]]);
    return [...coil, ...strip, ...ticks, [box(0.09, 0.1, 0.66), STEEL, [5.5, 0.06, 0]]];
  },
  cushion: () => [
    [ball(1.4), '#8a78ea', [0, 0.82, 0], [], [1, 0.62, 1]],
    ...Array.from({ length: 5 }, (_, i) => [ring(1.41, 0.035, 6, 48), '#efeaff', [0, 0.82, 0], [0, (i / 5) * Math.PI, 0], [1, 0.62, 1]]),
    ...button(0.3, '#ffb84d', [0, 1.7, 0]),
    ...pin('#e8357f', [0.6, 1.5, 0.4], [0.3, -0.3]), ...pin('#3fb0a4', [-0.62, 1.48, 0.5], [0.34, 0.36]), ...pin('#ffd36b', [0.2, 1.58, 0.8], [0.52, -0.05]),
    ...pin('#ffffff', [-0.3, 1.62, -0.5], [-0.3, 0.22]), ...pin('#ff7d5c', [0.86, 1.34, -0.3], [-0.12, -0.52]), ...pin('#4d9fd8', [-0.95, 1.26, -0.1], [0, 0.56]),
  ],
  tin: () => [
    [rod(1.24, 1.5, 40), '#4d9fd8', [0, 0.75, 0]],
    [rod(1.26, 0.5, 40), '#fff3ee', [0, 0.78, 0]],
    ...[0.06, 0.5, 1.06, 1.48].map((y) => [ring(1.25, 0.045, 7, 48), GOLD, [0, y, 0], [Math.PI / 2, 0, 0]]),
    ...Array.from({ length: 14 }, (_, i) => [ball(0.075, 10, 8), i % 2 ? '#e8357f' : '#ffb84d', [Math.sin((i / 14) * TAU) * 1.27, 0.78, Math.cos((i / 14) * TAU) * 1.27]]),
    ...[['#e8357f', 0.5, 0.3, 0.2], ['#ffd36b', -0.5, 0.36, -0.3], ['#6fc7b2', 0.1, -0.5, 0.3], ['#fff3ee', -0.1, 0.1, 0.12], ['#9b6fd0', -0.62, -0.4, 0.4]].flatMap(([color, x, z, lean], i) => button(0.46, color, [x, 1.56 + (i % 3) * 0.1, z], [lean, 0, -lean * 0.8], '#ff9dba')),
    ...button(0.72, '#ff7d5c', [1.66, 0.68, 0.5], [Math.PI / 2 - 0.24, 0.0, -0.5]),
    ...button(0.5, '#6fc7b2', [2.3, 0.09, 1.1]), ...button(0.4, '#ffb84d', [-1.7, 0.08, 0.9]),
  ],
  cloth: () => ['#ff9dba', '#8fdccb', '#ffd36b', '#8a78ea', '#ff7d5c'].flatMap((color, i) => {
    const [wide, deep, turn, y] = [2.9 - i * 0.16, 1.9 - i * 0.08, (i % 2 ? 0.09 : -0.07) * (1 + i * 0.3), 0.2 + i * 0.36];
    return [
      ...[-0.085, 0.085].map((up) => [slab(rounded(deep, 0.15, 0.07), wide, 0.02, { segments: 2, curve: 5 }), color, [0, y + up, 0], [0, Math.PI / 2 + turn, 0]]),
      [rod(0.165, deep * 0.98, 16).rotateX(Math.PI / 2), color, [Math.cos(turn) * -wide * 0.5, y, Math.sin(turn) * wide * 0.5], [0, turn, 0]],
      ...Array.from({ length: 7 }, (_, k) => {
        const along = (k / 6 - 0.5) * wide * 0.8;
        return [box(0.2, 0.03, 0.02), '#ffffff', [Math.cos(turn) * along + Math.sin(turn) * (deep / 2 + 0.03), y + 0.085, -Math.sin(turn) * along + Math.cos(turn) * (deep / 2 + 0.03)], [0, turn, 0]];
      }),
    ];
  }),
  spools: () => [...spool('#3fb0a4', [0, 0, 0], 1.35), ...spool('#ffb84d', [1.7, 0, 0.5], 1), ...spool('#9b6fd0', [-1.55, 0, 0.7], 0.86), ...spool('#e8357f', [0.2, 2.18, 0], 0.9)],
};
const ORDER = ['yarn', 'tape', 'cloth', 'scissors', 'tin', 'cushion', 'spools'];

export function createGiants(plan, ink) {
  const root = new THREE.Group();
  const { edges } = plan;
  const [wide, deep] = [edges.right - edges.left, edges.near - edges.far];
  const [x, z] = [(edges.left + edges.right) / 2, (edges.near + edges.far) / 2];
  const wood = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 4.6, depth: 0.2, rim: 0 });
  const many = Math.ceil((wide + 90) / PLANK);
  const table = new THREE.Mesh(assemble(Array.from({ length: many }, (_, i) => {
    const long = deep + 90;
    const plank = new THREE.PlaneGeometry(PLANK - 0.05, long, 1, 1).rotateX(-Math.PI / 2).translate((i * 1.37) % 9, 0, (i * 5.3) % 17);
    return [plank, WOODS[(i * 5) % WOODS.length], [(i - many / 2) * PLANK - ((i * 1.37) % 9), 0, -((i * 5.3) % 17)]];
  })), wood);
  table.position.set(x, -0.12, z);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(wide + 90, deep + 90).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5f3520' }));
  under.position.set(x, -0.16, z);
  root.add(under);
  table.receiveShadow = true;
  root.add(table);

  const room = createRoom();
  room.take([
    solid(x, edges.far + 0.92, { hx: wide * 1.32, hz: 0.98, low: -1, high: 4 }),
    solid(x, z, { hx: wide / 2 + 0.3, hz: deep / 2 + 0.3, low: -1, high: 9 }),
  ]);
  const spots = [];
  const line = (from, to, turn, placeAt) => {
    let at = 0;
    while (at < Math.abs(to - from)) {
      const i = spots.length;
      const own = { kind: ORDER[(i * 3 + Math.floor(i / 7)) % ORDER.length], size: 1.12 + ((i * 0.618) % 1) * 0.5, turn: turn + Math.sin(i * 2.7) * 0.4, y: -0.12 };
      const flat = bodyOf(own.kind, { ...own, x: 0, z: 0 });
      const [a, b] = placeAt(flat, from + Math.sign(to - from) * at, OUT + (i % 2) * 0.8);
      const body = bodyOf(own.kind, { ...own, x: a, z: b });
      if (!room.isFree(body, { gap: 0.3 })) {
        at += 0.4;
        continue;
      }
      room.take(body);
      spots.push({ ...own, x: a, z: b, sway: Math.min(0.12, 0.26 / Math.max(...flat.map((one) => Math.hypot(one.x, one.z) + one.reach))) });
      at += (turn ? edgeOf(flat, 0, 1) + edgeOf(flat, 0, -1) : edgeOf(flat, 1, 0) + edgeOf(flat, -1, 0)) + GAP + ((i * 0.37) % 1) * 1.5;
    }
  };
  line(edges.near - 6, edges.far - 1, 0.5, (body, at, out) => [edges.left - out - edgeOf(body, 1, 0), at - edgeOf(body, 0, 1)]);
  line(edges.near - 7.6, edges.far - 1, -0.5, (body, at, out) => [edges.right + out + edgeOf(body, -1, 0), at - edgeOf(body, 0, 1)]);
  line(edges.left + 1, edges.right - 3, 0, (body, at, out) => [at + edgeOf(body, -1, 0), edges.far - out - edgeOf(body, 0, 1)]);
  const shapes = {};
  const parts = spots.map((spot, i) => {
    const { kind, size } = spot;
    shapes[kind] ??= dressed(GIANTS[kind]());
    const mesh = new THREE.Mesh(shapes[kind], ink);
    mesh.position.set(spot.x, spot.y, spot.z);
    mesh.rotation.y = spot.turn;
    mesh.scale.setScalar(size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return { ...spot, mesh, poked: -9, seed: (i * 0.618) % 1 };
  });
  return {
    root,
    move({ x: near, z: ahead, far, time, still }) {
      parts.forEach((own) => {
        const { mesh, size, turn, seed, sway } = own;
        mesh.visible = Math.hypot(own.x - near, own.z - ahead) < far;
        if (!mesh.visible || still) return;
        const beat = (time * 0.11 + seed) % 1;
        const since = Math.min(time - own.poked, beat * 9);
        const level = since === beat * 9 ? 0.4 : 1;
        const shake = since < 1.6 ? Math.sin(since * 15) * Math.exp(-since * 3.2) * level : 0;
        const hop = since < 0.5 ? 4 * (since / 0.5) * (1 - since / 0.5) * 0.36 * level : 0;
        mesh.position.y = -0.12 + hop;
        mesh.rotation.set(0, turn + shake * sway, shake * 0.05);
        mesh.scale.set(size * (1 - shake * 0.07), size * (1 + shake * 0.12), size * (1 - shake * 0.07));
      });
    },
    things: () => parts.filter(({ mesh }) => mesh.visible).map((own) => ({ own, what: 'giant', name: own.kind, x: own.x, y: -0.12, z: own.z, tall: 2.4 * own.size, color: '#ffe3c4' })),
  };
}
