import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { clamp, mix, mixTurn, smooth, ZIP, zipAt } from './pair-acts.js';
import { DYE, dressed } from './world-things.js';

const TAU = Math.PI * 2;
const DARK = '#43204a';
const STEEL = '#c3cad8';
const SEEN = 11.5;
const JUMP = 1.05;
const CROUCH = 0.15;
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const ball = (radius, wide = 14, tall = 10) => new THREE.SphereGeometry(radius, wide, tall);
const ring = (radius, thick, sides = 6, many = 22) => new THREE.TorusGeometry(radius, thick, sides, many);
const facet = (radius, detail = 1) => {
  const shape = new THREE.OctahedronGeometry(radius, detail);
  shape.computeVertexNormals();
  return shape;
};
const eyes = (apart, y, z, size) => [-1, 1].flatMap((side) => [
  [ball(size, 10, 8), '#ffffff', [side * apart, y, z]],
  [ball(size * 0.62, 9, 7), DARK, [side * apart, y, z + size * 0.55]],
  [ball(size * 0.22, 6, 5), '#ffffff', [side * apart + size * 0.2, y + size * 0.24, z + size * 1.05]],
]);

const KINDS = {
  bug: {
    dyes: ['#ff7d5c', '#ffb84d', '#3fb0a4', '#e8357f', '#8a78ea'], size: 1.25, pace: 0.95, shadow: true,
    body: () => dressed([
      [new THREE.LatheGeometry([[0.001, 0.04], [0.13, 0.045], [0.146, 0.075], [0.118, 0.125], [0.056, 0.142], [0.001, 0.143]].map(([x, y]) => new THREE.Vector2(x, y)), 26), DYE],
      [ring(0.134, 0.014, 6, 28), DYE, [0, 0.086, 0], [Math.PI / 2, 0, 0]],
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [rod(0.014, 0.01, 10), DARK, [x * 0.032, 0.142, z * 0.032]]),
      ...[1, -1].map((side) => [box(0.1, 0.012, 0.014), '#ffffff', [0, 0.149, 0], [0, (side * Math.PI) / 4, 0]]),
      [ball(0.064), DARK, [0, 0.085, 0.142]],
      ...eyes(0.031, 0.108, 0.187, 0.024),
      ...[-1, 1].map((side) => [ball(0.014, 8, 6), '#ff8fa8', [side * 0.05, 0.074, 0.186], [], [1, 0.6, 0.5]]),
      [new THREE.TorusGeometry(0.014, 0.0035, 5, 9, Math.PI), '#ffe3ee', [0, 0.078, 0.203], [0, 0, Math.PI]],
      [ring(0.112, 0.006, 5, 30), DYE, [0, 0.13, 0], [Math.PI / 2, 0, 0]],
      [cord([[0.032, 0.146, -0.032], [0.06, 0.158, -0.07], [0.05, 0.13, -0.13], [0.075, 0.09, -0.165]], 0.0048, { segments: 12, sides: 4 }), '#ffffff'],
      ...[-1, 1].flatMap((side) => [
        [cord([[side * 0.02, 0.13, 0.15], [side * 0.045, 0.2, 0.17], [side * 0.07, 0.225, 0.21]], 0.005, { segments: 8, sides: 4 }), DARK],
        [ball(0.016, 8, 6), '#ffd36b', [side * 0.07, 0.225, 0.21]],
      ]),
    ]),
    limb: () => dressed([[box(0.016, 0.085, 0.016), DARK, [0, -0.034, 0]], [ball(0.013, 7, 5), DARK, [0, -0.078, 0]]]),
    spots: [-1, 1].flatMap((side) => [-0.07, 0.005, 0.08].map((z, i) => ({ at: [side * 0.1, 0.075, z], side, i }))),
    bend: ({ side, i }, { stride, gait }) => [Math.sin(stride + i * 2.1 + (side > 0 ? Math.PI : 0)) * 0.7 * gait, 0, side * 0.62],
  },
  crab: {
    dyes: ['#ff8f6b', '#ff7fa8', '#ffb84d'], size: 1.2, pace: 0.8, shadow: true, isSideways: true,
    body: () => dressed([
      [facet(0.15), DYE, [0, 0.11, 0], [0, 0.4, 0], [1.25, 0.56, 0.86]],
      [facet(0.1), '#fff3ee', [0, 0.088, 0.05], [0, 0.4, 0], [1.2, 0.5, 0.9]],
      ...[-1, 1].map((side) => [rod(0.008, 0.075, 6), DYE, [side * 0.055, 0.2, 0.06]]),
      ...[-1, 1].map((side) => [box(0.12, 0.003, 0.005), '#ffe9e4', [side * 0.06, 0.172, -0.012], [0.12, side * 0.5, -side * 0.42]]),
      ...[-1, 1].map((side) => [facet(0.03, 0), '#fff3ee', [side * 0.035, 0.19, -0.045], [0, side * 0.6, 0], [1.3, 0.5, 0.8]]),
      ...eyes(0.055, 0.242, 0.065, 0.03),
      [new THREE.TorusGeometry(0.02, 0.005, 5, 10, Math.PI), DARK, [0, 0.128, 0.129], [0, 0, Math.PI]],
      ...[-1, 1].map((side) => [ball(0.019, 8, 6), '#ff9db4', [side * 0.07, 0.128, 0.115], [], [1, 0.6, 0.4]]),
    ]),
    limb: () => dressed([[facet(0.062, 0), DYE, [0, 0.055, 0], [], [0.42, 1, 0.3]]]),
    spots: [-1, 1].flatMap((side) => [
      ...[-0.06, 0, 0.05].map((z, i) => ({ at: [side * 0.13, 0.1, z], side, i, size: 0.95 })),
      { at: [side * 0.15, 0.13, 0.07], side, i: 3, size: 1.75 },
    ]),
    bend: ({ side, i }, { stride, gait, fear, time }) => (i === 3
      ? [0.35, 0, -side * (1 - fear * 0.75 + Math.sin(time * (3 + fear * 14) + side) * (0.12 + fear * 0.2))]
      : [Math.sin(stride + i * 2.2 + side) * 0.3 * gait, 0, -side * (2.1 + Math.cos(stride + i * 2.2 + side) * 0.35 * gait)]),
  },
  snail: {
    dyes: ['#4d9fd8', '#e8357f', '#6fc7b2', '#ff7d5c'], size: 1.35, pace: 0.22, shadow: true,
    body: () => dressed([
      [rod(0.135, 0.1, 30), DYE, [0, 0.165, -0.02], [0, 0, Math.PI / 2]],
      ...[-1, 1].flatMap((side) => [
        [ring(0.122, 0.012, 6, 30), '#fff3ee', [side * 0.05, 0.165, -0.02], [0, Math.PI / 2, 0]],
        [rod(0.072, 0.012, 24), '#fff3ee', [side * 0.052, 0.165, -0.02], [0, 0, Math.PI / 2]],
        [rod(0.03, 0.022, 16), '#ffb84d', [side * 0.056, 0.165, -0.02], [0, 0, Math.PI / 2]],
      ]),
      [box(0.085, 0.02, 0.4), '#ffd36b', [0, 0.014, 0.0]],
      [box(0.09, 0.026, 0.026), STEEL, [0, 0.014, -0.205]],
      [box(0.09, 0.03, 0.008), STEEL, [0, 0.004, -0.219]],
      ...[-1, 1].flatMap((side) => Array.from({ length: 10 }, (_, i) => [box(0.004, 0.014, 0.004), '#7a4a2c', [side * 0.0575, 0.165 + Math.cos((i / 10) * TAU) * 0.098, -0.02 + Math.sin((i / 10) * TAU) * 0.098], [(i / 10) * TAU, 0, 0]])),
      ...Array.from({ length: 9 }, (_, i) => [box(i % 2 ? 0.03 : 0.05, 0.004, 0.007), '#7a4a2c', [i % 2 ? 0.026 : 0.016, 0.026, -0.175 + i * 0.04]]),
    ]),
    limb: () => dressed([
      [box(0.075, 0.15, 0.018), '#ffd36b', [0, 0.07, 0.012], [0.16, 0, 0]],
      [ball(0.056), '#ffd36b', [0, 0.16, 0.03]],
      ...eyes(0.027, 0.178, 0.072, 0.021),
      ...[-1, 1].flatMap((side) => [[rod(0.005, 0.07, 5), '#e0a93c', [side * 0.026, 0.235, 0.02], [0, 0, -side * 0.24]], [ball(0.013, 7, 5), '#e8357f', [side * 0.035, 0.272, 0.02]]]),
      [new THREE.TorusGeometry(0.014, 0.004, 5, 9, Math.PI), DARK, [0, 0.147, 0.083], [0, 0, Math.PI]],
    ]),
    spots: [{ at: [0, 0.02, 0.17], side: 0, i: 0 }],
    bend: (spot, { stride, gait, time }) => [Math.sin(stride) * 0.12 * gait + 0.05, Math.sin(time * 0.8) * 0.4 * (1 - gait), 0],
    grow: (spot, { fear }) => 1 - fear * 0.86,
  },
  hog: {
    dyes: ['#8a78ea', '#ff7fa8', '#6fc7b2'], size: 1.25, pace: 0.5, shadow: true,
    body: () => dressed([
      [ball(0.16, 24, 16), DYE, [0, 0.13, 0], [], [1, 0.76, 1.08]],
      ...[0, 1, 2].map((i) => [ring(0.161, 0.006, 5, 36), '#fff3ee', [0, 0.13, 0], [0, (i / 3) * Math.PI, 0], [1, 0.76, 1.08]]),
      ...Array.from({ length: 22 }, (_, i) => {
        const [turn, high] = [i * 2.39996, 0.12 + (0.88 * (i + 0.5)) / 22];
        const flat = Math.sqrt(1 - high * high);
        const way = new THREE.Vector3(Math.sin(turn) * flat, high, Math.cos(turn) * flat).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.62);
        way.y = Math.max(0.1, way.y);
        way.normalize();
        const own = new THREE.Object3D();
        own.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
        own.position.set(way.x * 0.13, 0.13 + way.y * 0.1, way.z * 0.14);
        own.updateMatrix();
        const tone = ['#ffd36b', '#ffffff', '#e8357f', '#3fb0a4'][i % 4];
        return [[rod(0.0055, 0.13, 5).translate(0, 0.075, 0).applyMatrix4(own.matrix), STEEL], [ball(0.02, 8, 6).translate(0, 0.145, 0).applyMatrix4(own.matrix), tone]];
      }).flat(),
      [ball(0.082), '#ffe0c4', [0, 0.1, 0.135], [], [1, 0.9, 0.9]],
      ...eyes(0.034, 0.122, 0.196, 0.018),
      [ball(0.016, 9, 7), '#e8357f', [0, 0.1, 0.214]],
      ...[-1, 1].flatMap((side) => [[ball(0.026, 10, 8), DYE, [side * 0.062, 0.178, 0.118], [], [1, 1, 0.55]], [ball(0.015, 8, 6), '#ffc9b0', [side * 0.063, 0.178, 0.131], [], [1, 1, 0.4]]]),
      [new THREE.TorusGeometry(0.012, 0.003, 5, 9, Math.PI), DARK, [0, 0.081, 0.212], [0, 0, Math.PI]],
      ...[-1, 1].map((side) => [ball(0.017, 8, 6), '#ff9db4', [side * 0.056, 0.088, 0.19], [], [1, 0.6, 0.5]]),
    ]),
    limb: () => dressed([[ball(0.036, 10, 8), '#6b3a63', [0, -0.01, 0.008], [], [0.9, 0.8, 1.25]]]),
    spots: [-1, 1].flatMap((side) => [-0.08, 0.08].map((z, i) => ({ at: [side * 0.085, 0.036, z], side, i }))),
    bend: ({ side, i }, { stride, gait }) => [Math.sin(stride + (i ? Math.PI : 0) + (side > 0 ? Math.PI : 0)) * 0.8 * gait, 0, 0],
    grow: (spot, { fear }) => Math.max(0.01, 1 - fear * 1.1),
  },
  moth: {
    dyes: ['#ffd36b', '#ff9fc9', '#c7b4ff', '#9fe3d6'], size: 1.3, pace: 0.6, isFlying: true,
    body: () => dressed([
      [new THREE.CapsuleGeometry(0.028, 0.09, 4, 10).rotateX(Math.PI / 2), '#fff3ee', [], [], 1, { glow: 0.4 }],
      [ball(0.036), '#fff3ee', [0, 0.012, 0.075], [], 1, { glow: 0.3 }],
      ...eyes(0.019, 0.026, 0.1, 0.013),
      ...[0, 1].map((i) => [ring(0.03, 0.007, 5, 16), '#e8b75d', [0, 0, -0.012 - i * 0.03]]),
      ...[-1, 1].map((side) => [cord([[side * 0.012, 0.04, 0.09], [side * 0.03, 0.09, 0.12], [side * 0.06, 0.105, 0.125], [side * 0.062, 0.085, 0.13]], 0.004, { segments: 10, sides: 4 }), '#e8b75d']),
    ]),
    limb: () => dressed([
      [ball(0.105, 16, 8), DYE, [0.1, 0, 0.03], [0, 0.35, 0], [1, 0.05, 0.72], { glow: 0.85 }],
      [ball(0.07, 14, 8), DYE, [0.075, -0.004, -0.07], [0, -0.5, 0], [1, 0.06, 0.75], { glow: 0.7 }],
      [ball(0.03, 10, 6), '#ffffff', [0.13, 0.002, 0.035], [], [1, 0.2, 1], { glow: 1.1 }],
    ]),
    spots: [-1, 1].map((side) => ({ at: [side * 0.018, 0.012, 0], side, i: 0 })),
    bend: ({ side }, { time, seed }) => [0, side < 0 ? Math.PI : 0, 0.25 + Math.sin(time * 17 + seed) * 0.75],
  },
};

const isAiry = ({ what }) => !['thing', 'mark', 'prop'].includes(what);

export function createCritters(plan, ink) {
  const root = new THREE.Group();
  const crews = Object.entries(KINDS).flatMap(([name, kind]) => {
    const spots = plan.critters.filter((own) => own.kind === name);
    if (!spots.length) return [];
    const [body, limbs] = [[kind.body(), 1], [kind.limb(), kind.spots.length]].map(([shape, many]) => {
      const mesh = new THREE.InstancedMesh(shape, ink, spots.length * many);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = Boolean(kind.shadow) && many === 1;
      mesh.frustumCulled = false;
      root.add(mesh);
      return mesh;
    });
    const tones = kind.dyes.map((color) => new THREE.Color(color));
    const list = spots.map(({ x, z, seed, spots: haunts }, i) => {
      const tone = tones[Math.floor(seed * tones.length) % tones.length];
      body.setColorAt(i, tone);
      kind.spots.forEach((_, k) => limbs.setColorAt(i * kind.spots.length + k, tone));
      return {
        name, tone, home: [x, z], haunts, at: 0, x, z, y: 0, goal: [x, z], turn: seed * TAU, seed: seed * 10, next: seed * 3, gait: 0, stride: 0, fear: 0, poked: -9, size: kind.size * (0.9 + ((seed * 7) % 1) * 0.25), color: `#${tone.getHexString()}`, isSeen: true, turns: 0, over: 0,
      };
    });
    return [{ kind, body, limbs, list, key: '' }];
  });
  const [seat, joint, whole] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Matrix4()];
  seat.rotation.order = 'YXZ';
  joint.rotation.order = 'YXZ';
  const wires = plan.acts.flatMap((act, leg) => {
    if (act !== 'zip') return [];
    const [from, to] = [plan.spotAt(leg, ZIP.from), plan.spotAt(leg, ZIP.to)];
    return Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t, y: zipAt(t) - 0.2, tall: 0.4, reach: 0.56 };
    });
  });
  const noises = [];
  const chance = (own) => {
    own.turns += 1;
    return Math.abs(Math.sin(own.seed * 91.7 + own.turns * 37.3) * 4375.5) % 1;
  };

  function keepAway(own, others, soft) {
    others.forEach(({ x, z, y, tall, reach }) => {
      if (own.y + 0.2 < y || own.y - 0.2 > y + tall) return;
      const [dx, dz] = [own.x - x, own.z - z];
      const far = Math.hypot(dx, dz) || 0.001;
      if (far >= reach) return;
      const push = ((reach - far) / far) * soft;
      own.x += dx * push;
      own.z += dz * push;
    });
  }

  function think(own, kind, { time, seconds, folk, ride, isPassing, swarm }) {
    let [near, who] = [99, undefined];
    folk.forEach((one) => {
      const far = Math.hypot(one.x - own.x, one.z - own.z);
      if (far < near) [near, who] = [far, one];
    });
    const isScared = isPassing && near < 1 && !kind.isFlying;
    own.fear += (Number(isScared || time - own.poked < 0.5) - own.fear) * (1 - Math.exp(-seconds * (isScared ? 12 : 1.6)));
    if (own.fear > 0.5 && !own.isJumpy && time - own.poked > 0.6) noises.push({ kind: 'scare', name: own.name, x: own.x, y: 0.2, z: own.z });
    own.isJumpy = own.fear > (own.isJumpy ? 0.2 : 0.5);
    if (kind.isFlying) {
      const isDrawn = near < 2.6 && who && !who.hang;
      const turn = time * (0.7 + own.seed * 0.03) + own.seed;
      const [cx, cz] = isDrawn ? [who.x, who.z] : own.home;
      const reach = isDrawn ? 0.86 : 0.5 + Math.sin(time * 0.3 + own.seed) * 0.16;
      const goal = [cx + Math.cos(turn) * reach, cz + (isDrawn ? 0.62 + Math.sin(turn * 1.3) * 0.26 : Math.sin(turn * 1.3) * reach * 0.7)];
      const soft = 1 - Math.exp(-seconds * 1.7);
      const [dx, dz] = [(goal[0] - own.x) * soft, (goal[1] - own.z) * soft];
      own.x += dx;
      own.z += dz;
      own.turn = mixTurn(own.turn, Math.atan2(dx, dz), 1 - Math.exp(-seconds * 4));
      const firm = 1 - Math.exp(-seconds * 14);
      keepAway(own, folk.map((one) => ({ x: one.x, z: one.z, y: one.y - plan.landAt(one.x), tall: 1.7, reach: 0.9 })), firm);
      if (ride?.grown > 0) keepAway(own, [{ x: ride.x, z: ride.z, y: ride.y - plan.landAt(ride.x) - 0.3, tall: 1.1, reach: 1.5 }], firm);
      keepAway(own, plan.aloft.stars.map((star) => ({ x: star.x, z: star.z, y: star.y - star.size * 0.6, tall: star.size * 1.2, reach: 0.42 + star.size * 0.5 })), firm);
      keepAway(own, wires.filter((wire) => Math.abs(wire.x - own.x) < 1 && Math.abs(wire.z - own.z) < 1), firm);
      keepAway(own, swarm.filter((other) => other !== own).map((other) => ({ x: other.x, z: other.z, y: other.y - 0.2, tall: 0.4, reach: 0.62 })), firm * 0.5);
      const over = Math.max(...[0, 0.35, 0.7].map((late) => plan.room.topAt(own.x + (dx / seconds || 0) * late, own.z + (dz / seconds || 0) * late, 0.56, isAiry))) - plan.landAt(own.x);
      own.over += (over - own.over) * (1 - Math.exp(-seconds * (over > own.over ? 7 : 2)));
      own.y = Math.max(0.92 + (isDrawn ? 0.36 : 0), own.over + 0.34) + Math.sin(time * 1.7 + own.seed) * 0.16;
      return;
    }
    const isStill = own.name === 'snail' || own.name === 'hog';
    const hasArrived = Math.hypot(own.goal[0] - own.x, own.goal[1] - own.z) < 0.03;
    const go = (at) => {
      own.at = at;
      own.goal = [own.haunts[at].x, own.haunts[at].z];
    };
    if (isScared && !isStill && hasArrived) {
      const farOf = (at) => Math.hypot(own.haunts[at].x - who.x, own.haunts[at].z - who.z);
      const away = own.haunts[own.at].next.reduce((best, at) => (farOf(at) > farOf(best) + 0.05 ? at : best), own.at);
      if (away !== own.at) go(away);
      own.next = time + 1.2;
    } else if (time > own.next && hasArrived) {
      const { next } = own.haunts[own.at];
      go(next[Math.floor(chance(own) * next.length)]);
      own.next = time + 2 + chance(own) * 3.6;
    }
    const [dx, dz] = [own.goal[0] - own.x, own.goal[1] - own.z];
    const far = Math.hypot(dx, dz);
    const isHidden = isStill && own.fear > 0.25;
    const pace = far < 0.02 || isHidden ? 0 : kind.pace * (isScared ? 2 : 0.55) * clamp(far * 5, 0.3, 1);
    own.gait += (Math.min(1, pace * 3) - own.gait) * (1 - Math.exp(-seconds * 12));
    if (pace) {
      const step = Math.min(far, pace * seconds);
      own.x += (dx / far) * step;
      own.z += (dz / far) * step;
      own.stride += (step / 0.05) * 1.5;
      const way = Math.atan2(dx, dz) + (kind.isSideways ? Math.PI / 2 : 0);
      own.turn = mixTurn(own.turn, way, 1 - Math.exp(-seconds * 9));
    } else if (near < 2.4 && who) own.turn = mixTurn(own.turn, Math.atan2(who.x - own.x, who.z - own.z), 1 - Math.exp(-seconds * 2.4));
  }

  function lay({ kind, body, limbs }, own, i, time) {
    const jump = clamp((time - own.poked) / JUMP);
    const air = clamp((jump - CROUCH) / (0.72 - CROUCH));
    const leap = jump < 1 ? 4 * air * (1 - air) * 0.5 : 0;
    const settle = clamp((jump - 0.72) / 0.28);
    const press = jump >= 1 ? 0 : jump < CROUCH ? -Math.sin((jump / CROUCH) * Math.PI * 0.75) * 0.34 : settle > 0 ? -Math.sin(settle * 11) * Math.exp(-settle * 3.4) * 0.3 : (1 - air) * 0.24;
    const curl = own.name === 'hog' ? own.fear : 0;
    const bob = Math.abs(Math.sin(own.stride)) * 0.012 * own.gait + (own.name === 'bug' ? Math.sin(time * 2 + own.seed) * 0.002 : 0);
    seat.position.set(own.x, plan.landAt(own.x) + own.y + leap + bob, own.z);
    seat.rotation.set(curl * Math.sin(time * 9 + own.seed) * 0.12, own.turn + smooth(jump < 1 ? air : 0) * TAU, kind.isFlying ? Math.sin(time * 2.1 + own.seed) * 0.16 : Math.sin(own.stride * 0.5) * 0.05 * own.gait);
    seat.scale.set(own.size * (1 - press * 0.5 - curl * 0.05), own.size * mix(1 + press, 1.16, curl), own.size * (1 - press * 0.5 - curl * 0.1));
    seat.updateMatrix();
    body.setMatrixAt(i, seat.matrix);
    const state = { stride: own.stride, gait: Math.max(own.gait, leap * 2), fear: own.fear, time, seed: own.seed };
    kind.spots.forEach((spot, k) => {
      joint.position.set(...spot.at);
      joint.rotation.set(...kind.bend(spot, state));
      joint.scale.setScalar((spot.size ?? 1) * (kind.grow?.(spot, state) ?? 1));
      joint.updateMatrix();
      limbs.setMatrixAt(i * kind.spots.length + k, whole.multiplyMatrices(seat.matrix, joint.matrix));
    });
  }

  return {
    root,
    noises: () => noises.splice(0),
    move({ x, z, time, seconds, folk, ride, isPassing, still, lifted }) {
      crews.forEach((crew) => {
        crew.list.forEach((own) => { own.isSeen = Math.hypot(own.x - x, own.z - z) < SEEN + lifted * 60; });
        const shown = crew.list.filter(({ isSeen }) => isSeen);
        const each = crew.kind.spots.length;
        crew.body.count = shown.length;
        crew.limbs.count = shown.length * each;
        [crew.body, crew.limbs].forEach((mesh) => { mesh.visible = shown.length > 0; });
        if (!shown.length) return;
        const key = shown.map(({ seed }) => seed).join();
        if (key !== crew.key) {
          crew.key = key;
          shown.forEach(({ tone }, i) => {
            crew.body.setColorAt(i, tone);
            for (let k = 0; k < each; k += 1) crew.limbs.setColorAt(i * each + k, tone);
          });
          crew.body.instanceColor.needsUpdate = true;
          crew.limbs.instanceColor.needsUpdate = true;
        }
        shown.forEach((own, i) => {
          if (!still && lifted < 0.5) think(own, crew.kind, { time, seconds, folk, ride, isPassing, swarm: shown });
          else if (crew.kind.isFlying) own.y ||= 0.95;
          lay(crew, own, i, still ? 0 : time);
        });
        crew.body.instanceMatrix.needsUpdate = true;
        crew.limbs.instanceMatrix.needsUpdate = true;
      });
    },
    things: () => crews.flatMap(({ list }) => list.filter(({ isSeen }) => isSeen).map((own) => ({
      own, what: 'critter', name: own.name, x: own.x, y: plan.landAt(own.x) + own.y, z: own.z, tall: 0.3 * own.size, color: own.color,
    }))),
  };
}
