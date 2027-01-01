import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { cord } from '../../lobby/lobby-kit.js';
import { clamp, mix, smooth } from './pair-acts.js';
import { pencil } from './pair-props.js';
import { pencilAt, RAINBOW, rainbowOf } from './pair-stages.js';
import { solid } from './room.js';
import { createWorldInk, dressed, DYE, tintsOf } from './world-things.js';

const TAU = Math.PI * 2;
const LAST = 5.2;
const KITES = -6.6;
export const PAD = { high: 0.1, sink: 0.055 };
const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const chance = (seed) => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

const curveOf = (turn, size) => [16 * Math.sin(turn) ** 3 * size, (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * size * 0.94];
const plump = (size) => new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 48 }, (_, i) => new THREE.Vector2(...curveOf((i / 48) * TAU, size * 0.88)))), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.013, bevelSize: 0.016, bevelSegments: 3 });

const PADS = [
  () => {
    const holes = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    return [
      [rod(0.5, 0.03, 36), '#c4306c', [0, 0.015, 0]],
      [rod(0.43, 0.07, 36, 0.41), '#3fb0a4', [0, 0.055, 0]],
      [new THREE.TorusGeometry(0.385, 0.036, 8, 40), '#7cd3c6', [0, 0.088, 0], [Math.PI / 2, 0, 0]],
      ...holes.map(([x, z]) => [rod(0.045, 0.006, 14), '#1f6d66', [x * 0.095, 0.092, z * 0.095]]),
      [cord([[-0.095, 0.09, -0.095], [0, 0.112, 0], [0.095, 0.09, 0.095]], 0.017, { segments: 10, sides: 6 }), '#fff3ee'],
      [cord([[0.095, 0.09, -0.095], [0, 0.118, 0], [-0.095, 0.09, 0.095]], 0.017, { segments: 10, sides: 6 }), '#fff3ee'],
    ];
  },
  () => [
    [rod(0.5, 0.03, 36), '#c4306c', [0, 0.015, 0]],
    [rod(0.43, 0.07, 36, 0.41), '#8a78ea', [0, 0.055, 0]],
    [new THREE.TorusGeometry(0.385, 0.036, 8, 40), '#b9aaf8', [0, 0.088, 0], [Math.PI / 2, 0, 0]],
    [plump(0.021), '#ff4f9a', [0, 0.086, 0.012], [-Math.PI / 2, 0, 0]],
    ...Array.from({ length: 14 }, (_, i) => {
      const [x, y] = curveOf((i / 14) * TAU, 0.0162);
      const [nextX, nextY] = curveOf(((i + 0.55) / 14) * TAU, 0.0162);
      return [cord([[x, 0.121, 0.012 - y], [(x + nextX) / 2, 0.128, 0.012 - (y + nextY) / 2], [nextX, 0.121, 0.012 - nextY]], 0.0065, { segments: 5, sides: 5 }), '#fff3ee'];
    }),
  ],
];

const kite = () => {
  const face = (x) => {
    const geometry = new THREE.BufferGeometry();
    const spots = [[0, 0.46, 0.02], [0, -0.52, 0.02], [x, 0.08, -0.05]];
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...spots, spots[0], spots[2], spots[1]].flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
  };
  const tail = [[0, -0.52, 0.02], [0.09, -0.74, 0], [-0.07, -0.98, 0], [0.08, -1.22, 0], [0, -1.42, 0]];
  return dressed([
    [face(0.36), DYE], [face(-0.36), '#fff3ee'],
    [rod(0.011, 1, 5), '#c98b4f', [0, -0.03, 0.026]], [rod(0.011, 0.7, 5), '#c98b4f', [0, 0.08, -0.03], [0, 0, Math.PI / 2]],
    [cord(tail, 0.01, { segments: 24, sides: 4 }), '#fff3ee'],
    ...tail.slice(1).flatMap(([x, y], i) => [-1, 1].map((side) => [rod(0.075, 0.012, 3), i % 2 ? '#ffc35c' : DYE, [x + side * 0.055, y, 0], [Math.PI / 2, side * Math.PI * 0.5, 0]])),
    [cord([[0, 0.05, 0.03], [0.1, -1.4, 0.7], [0.5, -4.6, 1.3]], 0.005, { segments: 14, sides: 3 }), '#ffffff'],
  ]);
};

const skyLantern = () => dressed([
  [new THREE.LatheGeometry([[0.15, 0], [0.2, 0.12], [0.24, 0.3], [0.21, 0.42], [0.1, 0.5], [0.001, 0.52]].map(([x, y]) => new THREE.Vector2(x, y)), 10), DYE, [], [], 1, { glow: 1.25 }],
  [new THREE.LatheGeometry([[0.001, 0.02], [0.14, 0.015]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(Math.PI), '#fff3b8', [0, 0.04, 0], [], 1, { glow: 1.6 }],
  [new THREE.TorusGeometry(0.152, 0.012, 5, 18), '#c98b4f', [0, 0.005, 0], [Math.PI / 2, 0, 0]],
]);

export function* createShows(kit, plan, stops, { isWide, school, pod }) {
  const root = new THREE.Group();
  const ink = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const world = createWorldInk();
  const crowded = createWorldInk(world.uniforms).material;
  world.uniforms.glow.value = 0.85;
  const place = new THREE.Object3D();
  place.rotation.order = 'YXZ';

  const crowd = (shape, tones, many, own) => {
    const mesh = new THREE.InstancedMesh(shape(), crowded, many);
    const colors = tintsOf(tones);
    for (let i = 0; i < many; i += 1) mesh.setColorAt(i, colors[i % colors.length]);
    mesh.frustumCulled = false;
    own.add(mesh);
    return mesh;
  };
  const set = (mesh, i, size, tall = 1) => {
    place.scale.setScalar(Math.max(0.0001, size));
    place.scale.y *= Math.max(0.0001, tall);
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
  };

  const MAKERS = [
    (own, seed, i) => {
      const many = isWide ? 8 : 5;
      const mesh = crowd(kite, 'pencil', many, own);
      const wide = isWide ? 11.5 : 5.4;
      const [low, high] = isWide ? [1.95, 0.75] : [2.7, 1.4];
      const { x: middle, z: front } = plan.places[i];
      const lines = Array.from({ length: many }, (_, k) => {
        const pick = (n) => chance(seed + k * 3.1 + n);
        const size = 0.72 + pick(5) * 0.34;
        const spots = Array.from({ length: 80 }, (__, n) => [((k + 0.5) / many - 0.5) * wide + (pick(2) - 0.5) * 0.8 + Math.sin(n * 2.4) * n * 0.02, KITES - pick(4) * 1.5 - Math.abs(Math.cos(n * 2.4)) * n * 0.02]);
        const isFree = ([x, z]) => {
          const [a, b] = [middle + x, front + z];
          const y = plan.landAt(a);
          return plan.room.isFree([solid(a, b, { hx: 0.18, r: 0.4 * size, low: y + 0.2, high: y + low + high + 0.6 }), solid(a + 0.12, b + 0.56 * size, { hx: 0.16, hz: 0.6 * size, r: 0.06, low: y + 0.1, high: y + 1.8 })], { gap: 0.02 });
        };
        const [x, z] = spots.find(isFree) ?? spots[0];
        return { x, z, y: low + pick(3) * high, late: pick(1) * 1.3, size };
      });
      const act = (t, time) => {
        school?.ring(t, time);
        lines.forEach(({ x, y, z, late, size }, k) => {
          const rise = smooth(clamp((t - 1.2 - late) / 2.1));
          place.position.set(x + Math.sin(time * 0.7 + k) * 0.18, mix(0.3, y, rise) + Math.sin(time * 1.1 + k * 2) * 0.1, z);
          place.rotation.set(-0.12, Math.sin(time * 0.6 + k) * 0.35, Math.sin(time * 1.3 + k * 1.7) * 0.16 + (1 - rise) * Math.sin(t * 9 + k) * 0.5);
          set(mesh, k, Math.min(1, rise * 2.4) * size);
        });
        mesh.instanceMatrix.needsUpdate = true;
      };
      act.last = 7.5;
      return act;
    },
    (own, seed, i) => pod.show(own, i),
    (own, seed, i) => {
      const tones = ['#f0436b', '#ff9a4a', '#ffd257', '#6fc7a0', '#5aaae6', '#9b6fd0'];
      const isSnug = plan.snug[i];
      const outer = rainbowOf(isWide, isSnug);
      const steps = 64;
      const strokes = tones.map((color, k) => {
        const reach = outer - k * RAINBOW.gap;
        const line = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => {
          const turn = Math.PI * (1 - i / 32);
          return new THREE.Vector3(Math.cos(turn) * reach, Math.sin(turn) * reach * RAINBOW.flat, -RAINBOW.back + Math.sin(i * 1.7 + k) * 0.004);
        }));
        const band = new THREE.Mesh(new THREE.TubeGeometry(line, steps, RAINBOW.thick, 7), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.16 }));
        band.castShadow = true;
        own.add(band);
        const tool = new THREE.Group();
        const mesh = new THREE.Mesh(dressed(pencil(1.15, color, 0.105).map(([shape, tone, [x, y, z], turn, size]) => [shape, tone, [x, y - 1.15, z], turn, size])), ink);
        mesh.castShadow = true;
        tool.add(mesh);
        own.add(tool);
        return { band, tool, line, k };
      });
      return (t, time) => strokes.forEach(({ band, tool, line, k }) => {
        const drawn = smooth(clamp((t - 0.5 - k * 0.12) / 1.75));
        const landed = smooth(clamp((t - 2.5 - k * 0.12) / 0.7));
        band.geometry.setDrawRange(0, Math.floor(drawn * steps) * 7 * 6);
        band.visible = drawn > 0;
        const at = line.getPointAt(clamp(drawn));
        const rest = pencilAt(isWide, k, isSnug);
        const show = smooth(clamp(t / 0.5));
        const hop = Math.sin(landed * Math.PI) * 0.8;
        tool.scale.setScalar(Math.max(0.001, show));
        tool.position.set(mix(at.x, rest, landed), mix(at.y, 1.15 + Math.abs(Math.sin(time * 1.6 + k * 0.8)) * 0.05, landed) + hop + (1 - show) * 1.4, mix(0.16 - RAINBOW.back, -RAINBOW.rest, landed));
        tool.rotation.set(mix(Math.PI * 0.74, 0, landed), 0, mix(Math.sin(t * 22 + k) * 0.12 * (drawn < 1 ? 1 : 0) - 0.4, 0, landed));
      });
    },
    (own, seed) => {
      const many = isWide ? 30 : 20;
      const mesh = crowd(skyLantern, 'lantern', many, own);
      const wide = isWide ? 13 : 5.8;
      return (t, time) => {
        for (let i = 0; i < many; i += 1) {
          const pick = (k) => chance(seed + i * 2.7 + k);
          const late = pick(1) * 1.5;
          const rise = clamp((t - late) / (2.4 + pick(2) * 1.4));
          const eased = 1 - (1 - rise) ** 2.2;
          const x = (pick(3) - 0.5) * wide;
          const float = Math.sin(time * 0.6 + i * 1.3);
          place.position.set(x + float * 0.16 + Math.sin(rise * 5 + i) * 0.25 * (1 - rise), mix(0.1, isWide ? 1.7 + pick(4) * 2 : 1.9 + pick(4) * 2.7, eased) + Math.sin(time * 0.45 + i) * 0.12, -1.6 - pick(5) * 5.6);
          place.rotation.set(0, i + time * 0.2, float * 0.08);
          set(mesh, i, smooth(clamp((t - late) / 0.4)) * (0.66 + pick(6) * 0.5));
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
    },
  ];

  const padShapes = PADS.map((make) => dressed(make()));
  const sets = stops.map((stop, i) => {
    if (stop.kind !== 'chapter') return undefined;
    const { x, z } = plan.places[i];
    const pads = plan.pads[i].map((spot, who) => {
      const mesh = new THREE.Mesh(padShapes[who], ink);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(spot.x, plan.landAt(spot.x), spot.z);
      root.add(mesh);
      return mesh;
    });
    const own = new THREE.Group();
    own.position.set(x, plan.landAt(x), z);
    own.visible = false;
    root.add(own);
    return { own, pads, zone: plan.zones[i], since: undefined, act: undefined };
  });
  for (const [i, set] of sets.entries()) {
    if (!set) continue;
    const made = MAKERS[set.zone](set.own, i * 17.3 + 5, i);
    set.act = typeof made === 'function' ? made : yield* made;
    yield;
  }

  return {
    root,
    zoneOf: (i) => sets[i]?.zone,

    start(i, time) {
      if (sets[i]) sets[i].since = time;
    },

    move({ progress, time, still, levels }) {
      let moved = false;
      const here = Math.round(progress);
      sets.forEach((set, i) => {
        if (!set) return;
        set.pads.forEach((mesh, who) => { mesh.scale.y = 1 - (i === here ? levels[who] : 0) * 0.52; });
        const isOn = set.since !== undefined;
        const t = isOn ? (still ? 60 : time - set.since) : 0;
        set.own.visible = isOn && Math.abs(progress - i) < 2.2;
        if (!set.own.visible) return;
        set.act(t, still ? 0 : time, still);
        moved ||= t < (set.act.last ?? LAST);
      });
      return moved;
    },
  };
}
