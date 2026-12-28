import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { createCrowd } from './crowd.js';
import { ball, block, box, ring, rod } from './shapes.js';
import { clamp, smooth } from './pair-acts.js';
import { gapOf, solid } from './room.js';
import { dressed, DYE } from './world-things.js';

const PACE = 0.62;
const HURRY = 1.7;
const CLEAR = { doll: 0.36, cart: 0.3, pace: 10 };
const WHEEL = 0.062;
const AXLES = [[-0.112, 0.13], [0.112, 0.13], [-0.112, -0.13], [0.112, -0.13]];
const HUES = ['#e8357f', '#4fb0a8', '#ffb84d', '#9b6fd0', '#4d9fd8'];
const REACH = 14.5;
const AXLE = 0.146;
const deckAt = (far) => (far < 0.93 ? 0.083 + 0.05 * Math.cos((far / 0.86) * 1.3) : 0.088 * smooth(clamp((1.05 - far) / 0.12)));
const seamAt = (far) => 0.128 * (1 - smooth(clamp((far - 0.2) / 0.3)));

function junctionsOf(roads) {
  const list = [];
  roads.forEach((one, i) => roads.slice(i + 1).forEach((two, k) => one.points.slice(1).forEach(([x, z], a) => two.points.slice(1).forEach(([u, v], b) => {
    const [[px, pz], [qx, qz]] = [one.points[a], two.points[b]];
    const [dx, dz, ex, ez] = [x - px, z - pz, u - qx, v - qz];
    const cross = dx * ez - dz * ex;
    if (Math.abs(cross) < 1e-9) return;
    const s = ((qx - px) * ez - (qz - pz) * ex) / cross;
    const t = ((qx - px) * dz - (qz - pz) * dx) / cross;
    if (s < 0 || s >= 1 || t < 0 || t >= 1) return;
    list.push({ at: { [i]: one.lengths[a] + s * Math.hypot(dx, dz), [i + 1 + k]: two.lengths[b] + t * Math.hypot(ex, ez) }, owner: undefined });
  }))));
  return list;
}

function spotOf({ points, lengths, long }, at) {
  const goal = clamp(at, 0, long);
  let i = Math.min(points.length - 2, Math.floor((goal / long) * (points.length - 1)));
  while (i > 0 && lengths[i] > goal) i -= 1;
  while (i < points.length - 2 && lengths[i + 1] < goal) i += 1;
  const part = (goal - lengths[i]) / (lengths[i + 1] - lengths[i] || 1);
  const [[x, z], [a, b]] = [points[i], points[i + 1]];
  return { x: x + (a - x) * part, z: z + (b - z) * part, turn: Math.atan2(a - x, b - z) };
}

const cart = () => dressed([
  [block(0.44, 0.1, 0.24, 0.035).rotateY(Math.PI / 2), DYE, [0, 0.118, 0]],
  [box(0.246, 0.014, 0.446), '#fffaf5', [0, 0.112, 0]],
  [block(0.2, 0.13, 0.2, 0.04).rotateY(Math.PI / 2), '#fff3ee', [0, 0.215, 0.05]],
  [block(0.23, 0.026, 0.23, 0.012).rotateY(Math.PI / 2), DYE, [0, 0.29, 0.05]],
  ...[-1, 1].map((side) => [box(0.006, 0.066, 0.12), '#7c4a78', [side * 0.101, 0.222, 0.05]]),
  [box(0.14, 0.066, 0.006), '#7c4a78', [0, 0.222, 0.151]],
  ...[-1, 1].flatMap((side) => [[ball(0.02, 8, 6), '#fff0c4', [side * 0.075, 0.125, 0.222], [], 1, { glow: 1.6 }], [ball(0.013, 6, 5), '#ff5f7c', [side * 0.085, 0.125, -0.222], [], 1, { glow: 1.2 }]]),
  [box(0.1, 0.02, 0.012), '#ffd07c', [0, 0.098, 0.226]],
  ...[['#ff7fae', -0.05, -0.1], ['#8fdccb', 0.052, -0.13], ['#ffd36b', 0, -0.165]].flatMap(([color, x, z], i) => [[ball(0.05, 9, 7), color, [x, 0.195 + (i % 2) * 0.014, z]], [ring(0.05, 0.005, 4, 14), '#fffaf5', [x, 0.195 + (i % 2) * 0.014, z], [0.6 + i, 0.4, 0]]]),
  ...[-1, 1].map((side) => [box(0.012, 0.05, 0.19), '#c98b5f', [side * 0.112, 0.185, -0.12]]),
  [box(0.236, 0.05, 0.012), '#c98b5f', [0, 0.185, -0.215]],
  [rod(0.004, 0.13, 4), '#e8b75d', [0.075, 0.36, 0.0], [], 1, { sway: 2 }],
  [ball(0.014, 6, 5), DYE, [0.075, 0.43, 0], [], 1, { sway: 2 }],
]);
const wheel = () => dressed([
  [rod(WHEEL, 0.03, 14).rotateZ(Math.PI / 2), '#ffd07c'],
  [ring(WHEEL * 0.92, 0.0115, 4, 14).rotateY(Math.PI / 2), '#e8b75d'],
  ...[-1, 1].flatMap((side) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => [rod(0.0085, 0.005, 5).rotateZ(Math.PI / 2), '#7c4a78', [side * 0.0165, y * 0.017, z * 0.017]])),
]);

export function createTraffic(plan, ink) {
  const root = new THREE.Group();
  const roads = plan.roads.map((points, i) => {
    const lengths = [0];
    points.slice(1).forEach(([x, z], i) => lengths.push(lengths[i] + Math.hypot(x - points[i][0], z - points[i][1])));
    const [long, shores] = [lengths.at(-1), plan.shores[i]];
    const free = [[]];
    for (let at = 0; plan.blocks.length && at <= long; at += 0.12) {
      const { x, z } = spotOf({ points, lengths, long }, at);
      const wheel = solid(x, z, { r: CLEAR.cart + 0.06, high: 9 });
      if (plan.blocks.every((body) => gapOf(wheel, body) > 0)) free.at(-1).push(at);
      else if (free.at(-1).length) free.push([]);
    }
    const runs = free.filter((run) => run.length).map((run) => [run[0], run.at(-1)]);
    const isLoop = !shores.some(Boolean) && runs.length < 2;
    return { points, lengths, long, shores, isLoop, run: runs.reduce((most, run) => (run[1] - run[0] > most[1] - most[0] ? run : most), runs[0] ?? [0, long]) };
  });
  const carts = roads.flatMap(({ long, isLoop }, road) => [...Array(isLoop ? Math.max(1, Math.round(long / 24)) : 1).keys()].map((i, _, { length }) => ({
    road, way: road % 2 ? 1 : -1, at: (long * (i + 0.3 + ((road * 0.618) % 0.5))) / length, speed: 0, spin: 0, hop: 0, turn: undefined, poked: -9, tint: (road * 3 + i * 2) % HUES.length, wait: 0,
  })));
  if (!carts.length) return { root, noises: () => [], things: () => [], move() {} };
  const crowd = (geometry, many) => {
    const mesh = createCrowd(geometry, ink, many);
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  };
  const bodies = crowd(cart(), carts.length);
  const wheels = crowd(wheel(), carts.length * 4);
  carts.forEach(({ tint }, i) => bodies.setColorAt(i, new THREE.Color(HUES[tint])));
  const junctions = junctionsOf(roads);
  const heightAt = (x, z) => plan.landAt(x) + Math.max(
    plan.crossings.reduce((most, one) => Math.max(most, deckAt(Math.hypot(one.x - x, one.z - z))), 0),
    plan.bumps.reduce((most, one) => Math.max(most, seamAt(Math.hypot(one.x - x, one.z - z))), 0),
  );
  const whole = new THREE.Object3D();
  whole.rotation.order = 'YXZ';
  const part = new THREE.Object3D();
  const noises = [];

  return {
    root,
    noises: () => noises.splice(0),
    things: () => carts.filter(({ size }) => size > 0.6).map((own) => ({ own, what: 'small', name: 'cart', x: own.x, y: own.y, z: own.z, tall: 0.42, color: HUES[own.tint] })),

    move({ x, z, time, seconds, still, lifted, folk }) {
      root.visible = lifted < 0.98;
      if (!root.visible) return false;
      carts.forEach((own, i) => {
        const road = roads[own.road];
        const { long, shores, isLoop, run: [first, last] } = road;
        const spot = spotOf(road, own.at);
        const heading = spot.turn + (own.way < 0 ? Math.PI : 0);
        const [ahead, aside] = [[Math.sin(heading), Math.cos(heading)], [Math.cos(heading), -Math.sin(heading)]];
        const isNear = Math.hypot(spot.x - x, spot.z - z) < REACH + 2;
        let room = 9;
        let rush = 0;
        const near = [];
        if (!still && isNear) {
          [...folk, ...carts.filter((other) => other !== own && other.road === own.road && other.x !== undefined)].forEach((one) => {
            const [dx, dz] = [one.x - spot.x, one.z - spot.z];
            const front = dx * ahead[0] + dz * ahead[1];
            const side = Math.abs(dx * aside[0] + dz * aside[1]);
            const wide = one.wide ?? 0;
            if (one.isGate && front < 0.5 + wide) {
              if (front > -0.3 - wide && side < 0.52) rush = 1;
              return;
            }
            if (!one.isGate && one.speed === undefined) near.push([front, side, CLEAR.cart + (one.wide ?? CLEAR.doll)]);
            if (front > -0.1 - wide && front < 1.7 + wide && side < 0.52 + wide) room = Math.min(room, front - 0.42 - wide);
          });
        }
        const [on, off] = [1, -1].map((side) => {
          let slip = 0;
          for (let turn = 0; turn < 3; turn += 1) {
            near.forEach(([front, aside, wide]) => {
              const half = Math.sqrt(Math.max(0, wide * wide - aside * aside));
              if (Math.abs(front - slip) < half) slip = front + half * side;
            });
          }
          const goal = own.at + slip * own.way;
          return slip * side > 0 && !isLoop && (goal < first || goal > last) ? 9 : Math.max(0, slip * side);
        });
        own.side = Math.min(on, off) > 0 ? (on < off + 0.2 * (own.side ?? 0) ? 1 : -1) : 0;
        const away = own.side > 0 ? on : -off * Number(own.side < 0);
        junctions.forEach((junction) => {
          const spotAt = junction.at[own.road];
          if (spotAt === undefined) return;
          const left = (spotAt - own.at) * own.way;
          if (left < -0.62 || left > 1.5) {
            if (junction.owner === own) junction.owner = undefined;
            return;
          }
          junction.owner ??= own;
          if (junction.owner !== own && left > 0) room = Math.min(room, left - 0.72);
        });
        if (shores[own.way > 0 ? 1 : 0] || (own.way > 0 ? last < long - 0.2 : first > 0.2)) room = Math.min(room, (own.way > 0 ? last - own.at : own.at - first) + 0.3);
        const goal = rush ? PACE * HURRY * smooth(clamp((room + 0.3) / 0.6)) : PACE * smooth(clamp(room / 0.8));
        const was = own.speed;
        own.speed += (goal - own.speed) * (1 - Math.exp(-seconds * (goal < own.speed ? 7 : 2.4)));
        if (goal < 0.05 && own.speed < 0.04) {
          if (!own.wait && Math.hypot(spot.x - x, spot.z - z) < 8) {
            own.poked = time - 0.02;
            noises.push({ kind: 'foley', x: spot.x, y: 0, z: spot.z, list: [['button', { level: 0.34, rate: 0.9 }], ['button', { level: 0.3, late: 0.14, rate: 1.14 }]] });
          }
          own.wait = 1;
        } else if (own.speed > 0.3) own.wait = 0;
        if (!still) {
          const step = own.speed * seconds + clamp(away, -seconds * CLEAR.pace, seconds * CLEAR.pace);
          own.at += step * own.way;
          own.spin += step / WHEEL;
          if (isLoop && (own.at < 0 || own.at > long)) own.at = own.at < 0 ? long : 0;
          else if (!isLoop && (own.at < first || own.at > last)) [own.at, own.way] = [clamp(own.at, first, last), own.at < first ? 1 : -1];
        }
        own.turn = own.turn === undefined ? heading : own.turn + Math.atan2(Math.sin(heading - own.turn), Math.cos(heading - own.turn)) * (1 - Math.exp(-seconds * 6));
        const t = time - own.poked;
        const jolt = still || t > 1.4 ? 0 : Math.sin(t * 18) * Math.exp(-t * 4);
        const hum = still ? 0 : Math.sin(time * 23 + i) * 0.0022 * clamp(own.speed * 2);
        const ends = clamp((Math.min(shores[0] ? 9 : own.at, shores[1] ? 9 : long - own.at) - 0.2) / 0.8);
        const size = ends * clamp((REACH - Math.hypot(spot.x - x, spot.z - z)) / 2.2);
        const [front, rear] = [1, -1].map((side) => heightAt(spot.x + ahead[0] * AXLE * side, spot.z + ahead[1] * AXLE * side));
        const slope = Math.atan2(front - rear, AXLE * 2);
        const back = (own.speed - was) / Math.max(0.008, seconds);
        Object.assign(own, { x: spot.x, z: spot.z, y: (front + rear) / 2, size: size * 1.12 });
        whole.position.set(own.x, own.y + hum + Math.max(0, jolt) * 0.1, own.z);
        whole.rotation.set(clamp(-back * 0.03, -0.07, 0.1) + jolt * 0.05 - slope, own.turn, Math.sin(heading - own.turn) * 0.3 + jolt * 0.08);
        whole.scale.setScalar(Math.max(0.0001, own.size));
        whole.updateMatrix();
        bodies.setMatrixAt(i, whole.matrix);
        whole.rotation.set(-slope, own.turn, 0);
        whole.position.y = own.y;
        whole.updateMatrix();
        AXLES.forEach(([a, b], k) => {
          part.position.set(a, WHEEL, b);
          part.rotation.set(own.spin, 0, 0);
          part.updateMatrix();
          part.matrix.premultiply(whole.matrix);
          wheels.setMatrixAt(i * 4 + k, part.matrix);
        });
      });
      bodies.instanceMatrix.needsUpdate = true;
      wheels.instanceMatrix.needsUpdate = true;
      return !still && carts.some(({ size, speed }) => size > 0.1 && speed > 0.05);
    },
  };
}
