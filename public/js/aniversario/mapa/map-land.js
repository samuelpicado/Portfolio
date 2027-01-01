import * as THREE from '../../../assets/librerias/three.module.min.js';
import { crafted } from './aventura/craft.js';
import { breezy } from './aventura/world-life.js';
import { createGiants } from './aventura/giants.js';
import { slab } from '../lobby/lobby-kit.js';
import { board } from '../lobby/lobby-paint.js';
import { createGround } from './aventura/world-ground.js';
import { createCrowd, gather } from './aventura/crowd.js';
import { LANDMARKS } from './aventura/landmarks.js';
import { createMeadow } from './aventura/meadow.js';
import { moveSpots, turnSides } from './aventura/pair-tailor.js';
import { createSchool } from './aventura/school.js';
import { rod } from './aventura/shapes.js';
import { createTown } from './aventura/town.js';
import { createTraffic } from './aventura/traffic.js';
import { buildThing, createWorldInk, dart, gull, hangingStar, isWorldThing, kite, SIGHTS, tintsOf } from './aventura/world-things.js';
import { WORLDS } from './aventura/worlds.js';
import { MODELS } from './lugares/place-models.js';
import { PLACES } from './lugares/places.js';
import { paintHouse, paintWater } from './map-paint.js';

const TAU = Math.PI * 2;
const TILE = 8;
const REACH = 16.5;
const SHAKE = 1.5;
const WAKING = { near: 1.4, far: 4.2 };
const AFTER = 7;
const DETAIL = 5.2;
const IDLE = 5;
const BRUSH = 1.05;
const HARD = new Set(['tall', 'wide', 'shop', 'hut', 'books', 'bucket', 'eraser', 'shell', 'starfish', 'clip', 'mailbox', 'bench', 'castle', 'sharpener']);
const LIGHTS = new Set(['lamp', 'lantern', 'candle', 'toadstool']);
const TALL = { bush: 0.55, shell: 0.3, starfish: 0.2, bucket: 0.45, eraser: 0.35, clip: 0.5, pin: 0.5, candle: 0.5, pencil: 1.6, crayon: 1.3, palm: 1.4, lantern: 1.4, mailbox: 0.75, bench: 0.5, castle: 0.75, sharpener: 0.45, toadstool: 0.75 };
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const seat = new THREE.Object3D();
export function assemble(pieces) {
  const sizes = pieces.map(([{ index, attributes: { position } }]) => (index ?? position).count);
  const many = sizes.reduce((sum, count) => sum + count, 0);
  const [spots, sides, tones] = Array.from({ length: 3 }, () => new Float32Array(many * 3));
  const ink = new THREE.Color();
  let from = 0;
  pieces.forEach(([source, color, [x = 0, y = 0, z = 0] = [], [a = 0, b = 0, c = 0] = [], scale = 1], k) => {
    seat.position.set(x, y, z);
    seat.rotation.set(a, b, c);
    if (Array.isArray(scale)) seat.scale.set(...scale);
    else seat.scale.setScalar(scale);
    seat.updateMatrix();
    const { index, attributes } = source;
    const [places, normals, own] = [attributes.position.array, attributes.normal.array, attributes.color?.array];
    const { r, g, b: blue } = ink.set(color);
    const until = from + sizes[k] * 3;
    for (let i = 0, at = from; at < until; i += 1, at += 3) {
      const spot = (index ? index.array[i] : i) * 3;
      for (let n = 0; n < 3; n += 1) {
        spots[at + n] = places[spot + n];
        sides[at + n] = normals[spot + n];
      }
      tones[at] = r * (own?.[spot] ?? 1);
      tones[at + 1] = g * (own?.[spot + 1] ?? 1);
      tones[at + 2] = blue * (own?.[spot + 2] ?? 1);
    }
    moveSpots(spots, seat.matrix, from, until);
    turnSides(sides, seat.matrix, from, until);
    from = until;
  });
  seat.scale.setScalar(1);
  const geometry = new THREE.BufferGeometry();
  Object.entries({ position: spots, normal: sides, color: tones }).forEach(([name, list]) => geometry.setAttribute(name, new THREE.BufferAttribute(list, 3)));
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
    [pleated(arc(0.17, 0.44, -Math.PI / 2, Math.PI / 2, 5), 8, 0.88), '#ffffff', [0.27, 0, 0.12]],
    [new THREE.CylinderGeometry(0.018, 0.026, 0.26, 5), '#a06a55', [0.13, 0.32, 0.06], [0.2, 0, -0.9]],
    ...Array.from({ length: 11 }, (_, i) => {
      const [turn, up] = [i * 2.4, 1 - (i + 0.5) * (1.7 / 11)];
      return [berry(), '#ffffff', [Math.sin(turn) * Math.cos(up) * 0.385, 0.76 + Math.sin(up) * 0.385, Math.cos(turn) * Math.cos(up) * 0.385], [], 0.82];
    }),
  ]),
  pine: () => assemble([
    [trunk, '#a06a55', [0, 0.16, 0]],
    [pleated([[0.42, 0.26], [0.001, 0.86]], 9, 0.8), '#ffffff'],
    [pleated([[0.33, 0.56], [0.001, 1.1]], 9, 0.8), '#ffffff'],
    [pleated([[0.23, 0.84], [0.001, 1.34]], 9, 0.8), '#ffffff'],
    ...[[0.4, 0.27, 9], [0.315, 0.57, 7], [0.22, 0.85, 5]].flatMap(([reach, y, many]) => Array.from({ length: many }, (_, i) => [berry(), '#ffffff', [Math.sin((i / many) * Math.PI * 2 + y) * reach, y, Math.cos((i / many) * Math.PI * 2 + y) * reach], [], 0.56])),
    [berry(), '#ffffff', [0, 1.36, 0], [0.4, 0, 0.6], 1.15],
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

export function* createLand(kit, plan, pod, name) {
  const root = new THREE.Group();
  const { edges, wide, panels, landAt } = plan;
  const deep = edges.near - edges.far;
  const middle = [(edges.left + edges.right) / 2, (edges.near + edges.far) / 2];
  const world = createWorldInk();
  const { uniforms: weather } = world;

  const sky = { value: 1 };
  const floor = [];

  function flat(geometry, material, order) {
    Object.assign(material, { depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order;
    mesh.receiveShadow = true;
    floor.push(mesh);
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
  const sheet = new THREE.Mesh(ground, createGround(kit, plan, TILE, weather.clock, sky));
  sheet.renderOrder = -20;
  sheet.receiveShadow = true;
  floor.push(sheet);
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

  const drawn = (options) => crafted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...options }), { size: 1.1, rim: 0, isPaper: true });
  const plain = () => [0, 0];
  if (creases.length) flat(assemble(creases.map((x, i) => [strip([[x, edges.near], [x, edges.far]], () => 0.022, plain), i % 2 ? '#ffffff' : '#edb9c9'])), drawn(), -18);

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
  const wet = () => {
    const material = new THREE.MeshLambertMaterial({ map: water, side: THREE.DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.clock = weather.clock;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBank;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBank = vec3(uv.y, position.xz);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBank;\nuniform float clock;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float shore = min(vBank.x, 1.0 - vBank.x);
          float lap = sin(vBank.y * 5.3 + vBank.z * 3.1 + clock * 0.9) * 0.014 + sin(vBank.y * 12.7 - clock * 1.3) * 0.007;
          float soft = fwidth(shore) + 0.004;
          float deep = smoothstep(0.1, 0.42, shore);
          diffuseColor.rgb *= mix(vec3(1.09, 1.07, 1.03), vec3(0.87, 0.94, 0.99), deep);
          float foam = 1.0 - smoothstep(0.045 + lap - soft, 0.045 + lap + soft, shore);
          float wake = 0.115 + lap * 1.6 + 0.018 * sin(clock * 0.8);
          foam = max(foam, (1.0 - smoothstep(0.007, 0.007 + soft, abs(shore - wake))) * 0.7 * step(0.0, sin(vBank.y * 9.0 + clock * 0.4)));
          vec2 gleam = vBank.yz * 3.4 + vec2(clock * 0.21, 0.0);
          float spark = pow(max(0.0, sin(gleam.x * 2.1) * sin(gleam.y * 2.7 + sin(gleam.x))), 24.0) * (0.5 + 0.5 * sin(clock * 2.6 + gleam.x * 5.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.995, 0.985), clamp(foam * 0.92 + spark * 0.8 * deep, 0.0, 1.0));`);
    };
    material.customProgramCacheKey = () => 'mapa-agua';
    return material;
  };
  plan.rivers.forEach((river) => {
    const across = [...new Set([...Array.from({ length: 81 }, (_, i) => edges.left + (wide * i) / 80), ...creases])].sort((a, b) => a - b);
    const line = across.map((x) => [x, plan.riverAt(river, x)]);
    flat(strip(line, () => river.half + 0.13, () => [0, 0]), colored('#f8dcc0'), -14);
    flat(strip(line, () => river.half, (i, side) => [across[i] / 5.6, (side + 1) / 2]), wet(), -13);
  });
  plan.ponds.forEach((pond) => {
    const line = pond.map(({ x, z }) => [x, z]);
    const sums = pond.reduce((all, { x, z }, i) => [...all, i ? all[i - 1] + Math.hypot(x - pond[i - 1].x, z - pond[i - 1].z) : 0], []);
    flat(strip(line, (i) => pond[i].half + 0.15, () => [0, 0]), colored('#fff3df'), -14);
    flat(strip(line, (i) => pond[i].half, (i, side) => [sums[i] / 5.6, (side + 1) / 2]), wet(), -10.5);
  });
  if (plan.roads.length) {
    flat(assemble(plan.roads.map((road) => [strip(road, () => 0.25, plain), '#f0b4c8'])), drawn(), -12);
    flat(assemble(plan.roads.map((road) => [strip(road, () => 0.2, plain), '#fffaf7'])), drawn(), -11);
    if (plan.quays.length) {
      const disc = ({ x, z }, r) => strip(Array.from({ length: 17 }, (_, i) => [x, z - r * Math.cos((i / 16) * Math.PI)]), (i) => Math.max(0.001, r * Math.sin((i / 16) * Math.PI)), plain);
      const rim = ({ x, z, r }, i) => [i, i + 0.52].map((k) => [x + Math.cos((k / 9) * Math.PI * 2) * r * 0.62, z + Math.sin((k / 9) * Math.PI * 2) * r * 0.62]);
      flat(assemble(plan.quays.map((quay) => [disc(quay, quay.r), '#f0b4c8'])), drawn(), -12);
      flat(assemble(plan.quays.flatMap((quay) => [[disc(quay, quay.r - 0.05), '#fffaf7'], ...Array.from({ length: 9 }, (_, i) => [strip(rim(quay, i), () => 0.012, plain), '#ef9dbb'])])), drawn(), -11);
    }
    const isClear = (x, z) => plan.quays.every((quay) => Math.hypot(quay.x - x, quay.z - z) > quay.r) && plan.zebras.every((zebra) => Math.hypot(zebra.x - x, zebra.z - z) > 0.42);
    const dashes = plan.roads.flatMap((road) => road.slice(1).flatMap(([x, z], i) => {
      const [a, b] = road[i];
      const many = Math.max(1, Math.round(Math.hypot(x - a, z - b) / 0.34));
      return Array.from({ length: many }, (_, k) => [(k + 0.24) / many, (k + 0.76) / many].map((t) => [a + (x - a) * t, b + (z - b) * t]));
    })).filter(([[x, z]]) => isClear(x, z));
    const bars = plan.zebras.flatMap(({ x, z, turn }) => [-0.135, -0.045, 0.045, 0.135].map((aside) => [-0.2, 0.2].map((along) => [
      x + Math.cos(turn) * aside + Math.sin(turn) * along, z - Math.sin(turn) * aside + Math.cos(turn) * along,
    ])));
    flat(assemble([...dashes.map((line) => [strip(line, () => 0.012, plain), '#ef9dbb']), ...bars.map((line) => [strip(line, () => 0.026, plain), '#e8357f'])]), drawn(), -10);
  }

  const solid = (geometry, material, parent = root) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const crowded = createWorldInk(weather).material;
  const leafy = crafted(breezy(new THREE.MeshLambertMaterial({ vertexColors: true }), weather.clock));
  const giants = createGiants(plan, world.material);
  root.add(giants.root);
  yield;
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
  const groves = [];
  for (const [kind, list] of Object.entries(kinds)) {
    const isWorld = isWorldThing(kind);
    const material = isWorld ? crowded : HOUSES[kind] ? facadeOf(kind) : leafy;
    const mesh = createCrowd(isWorld ? buildThing(kind) : (HOUSES[kind] ?? TREES[kind])(), material, list.length);
    const tones = isWorld ? tintsOf(kind) : HOUSES[kind] ? WALLS : LEAVES;
    mesh.castShadow = kind !== 'bush';
    mesh.receiveShadow = isWorld || Boolean(HOUSES[kind]);
    root.add(mesh);
    groves.push({
      kind,
      mesh,
      layers: [[mesh, 'tone']],
      list: list.map((item) => ({
        ...item, tone: new THREE.Color(tones[Math.floor(item.tint * tones.length)]), matrix: new THREE.Matrix4(), slot: -1, isShown: false, isFresh: false, y: landAt(item.x), up: 0, speed: 0, hop: 0, poked: -9, bend: 0, isBusy: false, isSoft: !HARD.has(kind), color: `#${new THREE.Color(tones[Math.floor(item.tint * tones.length)]).getHexString()}`,
      })),
    });
    if (groves.length % 7 === 0) yield;
  }
  yield;

  const town = createTown(plan, crowded, groves.filter(({ kind }) => HOUSES[kind]));
  const traffic = createTraffic(plan, crowded);
  yield;
  const meadow = createMeadow(plan, weather);
  yield;
  root.add(town.root, traffic.root, meadow.root);

  const school = plan.school && createSchool(kit, world.material, crowded, name);
  const places = [...plan.landmarks, ...(school ? [{ ...plan.school, kind: 'school' }] : [])];
  const marks = places.map(({ x, z, kind, y = landAt(x), size = 1 }) => {
    const isWhale = kind === 'whale';
    const { root: own, live } = kind === 'school' ? school : isWhale ? pod.sight({ x, z }) : (SIGHTS[kind] ?? LANDMARKS[kind])(world.material);
    own.position.set(x, y, z);
    own.scale.setScalar(0.001);
    if (!isWhale) own.traverse((child) => {
      child.castShadow = true;
      child.receiveShadow = true;
    });
    root.add(own);
    return { root: own, live, kind, x, y, z, size, up: 0, speed: 0, turn: 0, poked: -9, spin: 0, isFirm: kind === 'school' };
  });
  const sites = plan.sites.map(({ id, x, y, z, size }) => {
    const own = new THREE.Group();
    own.position.set(x, y, z);
    own.visible = false;
    root.add(own);
    return { root: own, kind: 'place', id, x, y, z, size, up: 0, speed: 0, turn: 0, poked: -9, spin: 0, isFirm: true, isAway: true };
  });
  marks.push(...sites);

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

  const { stars, gulls, darts, kites } = plan.aloft;
  const [hung, flock, squad, soaring] = [[stars, hangingStar, 'lantern'], [gulls, gull, 'lantern'], [darts, dart, 'pencil'], [kites, kite, 'pencil']].map(([list, shape, dye]) => {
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

  const beams = plan.items.filter(({ kind }) => LIGHTS.has(kind));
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
      spot.scale.setScalar(kind === 'candle' || kind === 'toadstool' ? 0.9 + size : 2.3 * size + 0.5);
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
  const giveOf = ({ give, way, turn }) => {
    if (!give) return 0;
    const at = ((((way + turn) / TAU) * 8) % 8 + 8) % 8;
    return Math.min(give[Math.floor(at)], give[Math.ceil(at) % 8]);
  };
  let isFirst = true;
  const wave = { x: 0, z: 0, since: -99 };
  let isLit = false;
  let lit = 0;
  const noises = [];

  return {
    root,
    noises: () => [...noises.splice(0), ...traffic.noises()],
    middle,
    wide,
    deep,
    crowded,
    school,
    floor: { floor, sky, clock: weather.clock },

    settle(id, made) {
      const site = sites.find((own) => own.id === id);
      const { root: own, live } = MODELS[PLACES[id].model][1](kit, world.material, crowded, made);
      own.traverse((child) => {
        if (!child.isMesh || child.userData.isGlow) return;
        child.castShadow = !child.userData.isSpark;
        child.receiveShadow = true;
        const { ranges } = child.geometry.userData;
        if (!ranges) return;
        child.onBeforeRender = () => child.geometry.setDrawRange(...ranges[site.isFar ? 2 : 0]);
        child.onBeforeShadow = () => child.geometry.setDrawRange(...ranges[site.isFar ? 2 : 1]);
      });
      site.root.add(own);
      site.live = live;
      return { root: site.root, show() { site.isAway = false; } };
    },

    wake({ x, z, zone }, time) {
      Object.assign(wave, { x, z, since: time });
      if (!zone) isLit = true;
    },

    things() {
      return [
        ...groves.flatMap(({ list }) => list.filter(({ up }) => up > 0.6).map((own) => ({
          own, what: LIGHTS.has(own.kind) ? 'light' : HOUSES[own.kind] || own.kind === 'hut' || own.kind === 'books' ? 'house' : own.isSoft ? 'plant' : 'small', name: own.kind, x: own.x, y: own.y, z: own.z, tall: (TALL[own.kind] ?? 1.1) * own.size, color: own.color,
        }))),
        ...marks.filter(({ up }) => up > 0.6).flatMap((own) => (own.kind === 'school' ? [-1.7, -0.5, 1.41] : own.kind === 'place' ? [-1.5, 0, 1.5] : [0]).map((aside) => ({ own, what: 'mark', name: own.id ?? own.kind, x: own.x + aside * own.size, y: own.y, z: own.z, tall: aside ? 1.4 : 2.3, color: '#ffe3a6' }))),
        ...plan.clouds.map((own) => ({ own, what: 'cloud', name: 'cloud', x: own.x, y: landAt(own.x) + own.y - 0.2 * own.size, z: own.z, tall: 0.95 * own.size, color: '#bfe6f4' })),
        ...giants.things(),
        ...traffic.things(),
      ];
    },

    move({ seconds, time, x, z, reach, dusk, lifted, camera, still, folk, stuff }) {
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
        return lifted < 0.5 && front > 1 && front < (thing.id ? 13.6 : 10) && Math.abs(thing.x - x) < 5.6;
      };
      const goalOf = (thing) => (!thing.isAway && !(thing.root && blocks(thing)) && Math.hypot(thing.x - x, thing.z - z) < REACH + reach + (thing.tint ?? 0) * 1.4 ? 1 : 0);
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
      groves.forEach(({ layers, list }) => {
        let changed = false;
        list.forEach((item) => {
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
          const lean = Math.min(item.bend * 0.55, item.bend ? giveOf(item) : 0);
          place.position.set(item.x, item.y - 0.01 + hop * 0.34 + Math.max(0, shake) * 0.12, item.z);
          place.rotation.set(-1.45 * (1 - Math.min(1, item.up)) + (lean ? Math.cos(item.way) * lean : 0), item.turn, (lean ? -Math.sin(item.way) * lean : 0) + shake * (item.isSoft ? 0.2 : 0.06));
          const broad = item.size * Math.min(1, item.up * 1.8) * (1 - shake * 0.09);
          place.scale.set(broad, item.size * up, broad);
          place.updateMatrix();
          item.matrix.copy(place.matrix);
          item.isShown = item.up > 0.001;
          item.isFresh = true;
          changed = true;
        });
        if (changed) gather(list, layers);
        moved ||= changed;
      });
      if (moved) town.move(lifted);
      meadow.move({ x, z, lifted, folk });
      moved = traffic.move({ x, z, time, seconds, still, lifted, folk: stuff }) || moved;
      marks.forEach((mark) => {
        const shake = shakeOf(mark);
        if (advance(mark) || shake || mark.isBusy) {
          const [broad, tall] = [-0.06, 0.1].map((give) => Math.max(0.001, mark.up * mark.size * (1 + shake * give * (mark.isFirm ? 0.3 : 1))));
          mark.root.scale.set(broad, tall, broad);
          mark.root.rotation.x = -1.3 * (1 - Math.min(1, mark.up));
          mark.root.rotation.z = mark.isFirm ? 0 : shake * 0.05;
          moved = true;
        }
        mark.isBusy = Boolean(shake);
        if (!still && !mark.id) mark.spin += seconds * 7 * Math.exp(-Math.max(0, time - mark.poked) * 0.9);
        mark.root.visible = mark.up > 0.01;
        if (!mark.root.visible || !mark.live) return;
        mark.isFar = lifted > 0.5 || Math.hypot(mark.x - x, mark.z - z) > (mark.isFar ? DETAIL : DETAIL + 0.6);
        const isNews = time - mark.poked < AFTER;
        const near = mark.id ? (1 - clamp((Math.hypot(mark.x - x, mark.z - z - 3.2) - WAKING.near) / (WAKING.far - WAKING.near))) * (1 - lifted) : 0;
        mark.idle = near || isNews ? 0 : ((mark.idle ?? 0) + 1) % IDLE;
        if (mark.id && mark.idle > 1) return;
        mark.live(still ? 2 : time + mark.spin, { time, since: time - mark.poked, folk, still, near, dusk });
      });
      plan.clouds.forEach((item, i) => {
        const near = Math.hypot(item.x - camera.x, item.y - camera.y, item.z - camera.z);
        const shown = clamp((near - 5) / 2.6) * clamp((camera.y - item.y + 9) / 3);
        const shake = shakeOf({ poked: item.poked ?? -9 });
        place.position.set(item.x + (still ? 0 : Math.sin(time * 0.16 + item.phase) * 0.16), landAt(item.x) + item.y, item.z);
        place.rotation.set(0, still ? 0 : Math.sin(time * 0.23 + item.phase) * 0.12, 0);
        place.scale.set(Math.max(0.0001, item.size * shown * (1 + shake * 0.12)), Math.max(0.0001, item.size * shown * (1 - shake * 0.2)), Math.max(0.0001, item.size * shown));
        place.updateMatrix();
        clouds.setMatrixAt(i, place.matrix);
      });
      clouds.instanceMatrix.needsUpdate = true;
      plan.boats.forEach((boat, i) => {
        const drift = still ? 0 : Math.sin(time * 0.12 + boat.phase) * boat.drift;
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
      if (soaring) {
        kites.forEach((item, i) => {
          const beat = still ? 0 : time + item.phase * 3;
          place.position.set(item.x, landAt(item.x), item.z);
          place.rotation.set(Math.sin(beat * 0.6) * 0.05 + Math.sin(beat * 2.3) * 0.012, Math.sin(beat * 0.31) * 0.34, Math.sin(beat * 0.8) * 0.09 + Math.sin(beat * 2.9) * 0.018);
          const isBehind = Math.max(lifted, clamp((z - item.z + 0.2) / 1.4));
          place.scale.setScalar(Math.max(0.0001, item.size * isBehind * seen({ ...item, y: 2.4 }, REACH + reach + 2)));
          place.updateMatrix();
          soaring.setMatrixAt(i, place.matrix);
        });
        soaring.instanceMatrix.needsUpdate = true;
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
      weather.glow.value = 0.12 + glow * 0.68;
      weather.clock.value = still ? 0 : time;
      lamps.forEach((material) => { material.emissiveIntensity = glow * 0.95; });
      if (halo) {
        halo.visible = glow > 0.02;
        halo.material.opacity = Math.max(dusk * 0.62, lit * 0.3);
      }
      isFirst = false;
      return moved;
    },
  };
}
