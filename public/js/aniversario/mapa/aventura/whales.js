import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { strand, tailored } from './pair-tailor.js';
import { createLagoon, createTear } from './pools.js';
import { lathe, ring, TAU } from './shapes.js';
import { createWhale, poseWhale, tailOf } from './whale-model.js';

const HOME = { reach: 1.24, size: 0.74, float: 0.115, every: 13 };
const SHOW = {
  hem: [0, 0.42], big: [0.55, 2.15], small: [1.08, 2.46], rise: [2.95, 3.2], heart: [3.9, 5.25], burst: 6.35, dive: [6.6, 6.78], away: 1.3, shut: [8.1, 7.92], sew: [8.5, 9.75], patch: 9.6, back: 8.0, last: 10.6, rest: 5.7,
};
const HITS = [[0.64, -1, 0.95], [1.16, 1, 0.62], [1.95, 1, 1.25], [2.3, -1, 0.8], [3.02, 1, 0.42], [3.26, -1, 0.36], [7.46, 1, 0.8], [7.64, -1, 0.6]];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;
const span = (t, from, to) => clamp((t - from) / (to - from));
const bell = (t) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0);
const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-t * 5.2) * Math.cos(t * 7.4));
const chance = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const blinkAt = (time) => {
  const t = (time % 4.1) / 0.24;
  return t < 1 ? Math.sin(t * Math.PI) : 0;
};
const heartAt = (turn, size) => [16 * Math.sin(turn) ** 3 * size, (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * size];

function plume(ink) {
  const curls = Array.from({ length: 7 }, (_, i) => {
    const turn = (i / 7) * TAU + 0.3;
    const [out, high] = [0.17 + (i % 2) * 0.06, 0.5 + (i % 3) * 0.07];
    const line = [[0, 0], [0.02, high * 0.5], [out * 0.7, high * 0.94], [out * 1.7, high], [out * 2.2, high * 0.76], [out * 1.86, high * 0.6], [out * 1.55, high * 0.7], [out * 1.68, high * 0.8]];
    return [strand(line.map(([far, y]) => [Math.cos(turn) * far, y, Math.sin(turn) * far]), { wide: 0.034, thick: 0.02, segments: 26, sides: 6, root: 0.55, tip: 0.4, swell: 0.4, center: [Math.cos(turn) * 9, 0.2, Math.sin(turn) * 9] }), i % 2 ? '#ffffff' : '#8fd4ee', [], [], 1, ['shiny']];
  });
  const mesh = new THREE.Mesh(tailored(curls), ink);
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = true;
  mesh.scale.setScalar(0.001);
  return mesh;
}

function createSpray(many, ink, shape) {
  const mesh = new THREE.InstancedMesh(shape, ink, many);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const spot = new THREE.Object3D();
  const [up, way] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  const white = new THREE.Color('#ffffff');
  for (let i = 0; i < many; i += 1) mesh.setColorAt(i, white);
  let next = 0;
  return {
    mesh,
    many,
    begin() { next = 0; },
    put(x, y, z, size, vx = 0, vy = 1, vz = 0, long = 1) {
      if (next >= many || size <= 0.0005) return;
      spot.position.set(x, y, z);
      spot.quaternion.setFromUnitVectors(up, way.set(vx, vy, vz).normalize());
      spot.scale.set(size, size * long, size);
      spot.updateMatrix();
      mesh.setMatrixAt(next, spot.matrix);
      next += 1;
    },
    end() {
      mesh.count = next;
      mesh.visible = next > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

const tearShape = () => lathe([[0.001, -1], [0.5, -0.84], [0.82, -0.48], [0.88, -0.1], [0.7, 0.34], [0.42, 0.8], [0.18, 1.26], [0.001, 1.6]], 9);

function fountain(spray, { x, y, z }, time, level, { many = 22, high = 2.5, size = 0.032, seed = 0 } = {}) {
  if (level <= 0.01) return;
  for (let i = 0; i < many; i += 1) {
    const p = (time * 0.92 + i / many) % 1;
    const age = p * 0.95;
    const turn = chance(i * 3.7 + seed) * TAU;
    const [lift, push] = [high * level * (0.72 + chance(i * 5.1 + seed) * 0.4), 0.16 + chance(i * 7.9 + seed) * 0.42];
    const drop = y + lift * age - 3.4 * age * age;
    if (drop < y - 0.55) continue;
    spray.put(x + Math.cos(turn) * push * age, drop, z + Math.sin(turn) * push * age, size * (0.6 + chance(i + seed) * 0.8) * Math.min(1, p * 9) * level, Math.cos(turn) * push, lift - 6.8 * age, Math.sin(turn) * push, 1.25);
  }
}

function burst(spray, { x, y, z }, age, power, { many = 20, seed = 0, floor = 0, size = 0.045, wide = 1 } = {}, rings) {
  if (age <= 0 || age > 2.1) return;
  for (let i = 0; i < many; i += 1) {
    const pick = (k) => chance(seed * 13.7 + i * 3.1 + k * 7.7);
    const turn = (i / many) * TAU + pick(1) * 0.5;
    const [push, lift] = [(0.55 + pick(2) * 1.35) * power * wide, (1.7 + pick(3) * 2.5) * Math.sqrt(power)];
    const from = 0.42 * wide;
    const drop = lift * age - 4.9 * age * age;
    const land = lift / 4.9;
    const at = (t) => [x + Math.cos(turn) * (from + push * t), z + Math.sin(turn) * (from + push * t)];
    const own = size * (0.55 + pick(4) * 0.9);
    if (drop > floor - y) {
      const [a, b] = at(age);
      spray.put(a, y + drop, b, own * Math.min(1, age * 12), Math.cos(turn) * push, lift - 9.8 * age, Math.sin(turn) * push, 1 + Math.min(0.7, Math.abs(lift - 9.8 * age) * 0.16));
    } else if (rings && age - land < 0.55) {
      const p = clamp((age - land) / 0.55);
      const [a, b] = at(land);
      rings.put(a, y + 0.02, b, own * (1.1 + p * 2.8) * (1 - p ** 4), 0, 1, 0, 1 - p);
    }
  }
}

export function* createPod(plan, { isWide, puffs }) {
  const isShown = plan.pools.some(Boolean);
  if (!isShown && !plan.landmarks.some(({ kind }) => kind === 'whale')) return undefined;
  const [skin, plain, crowd] = Array.from({ length: 3 }, () => crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.42, depth: 0.42, rim: 0.7, isTailored: true }));
  const glass = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#ffffff', shininess: 90, emissive: '#7fc4e4', emissiveIntensity: 0.22 });
  const big = yield* createWhale(skin, 'big');
  yield;
  const small = isShown ? yield* createWhale(skin, 'small') : undefined;
  yield;
  const [bigPlume, smallPlume] = [big, small].map((whale) => {
    if (!whale) return undefined;
    const mesh = plume(plain);
    whale.vent.add(mesh);
    return mesh;
  });
  const blow = (mesh, level, time) => {
    const own = Math.max(0.001, level);
    mesh.visible = level > 0.01;
    mesh.scale.set(own * (0.86 + Math.sin(time * 9) * 0.04), own * (1 + Math.sin(time * 12) * 0.05), own * (0.86 + Math.sin(time * 9 + 1) * 0.04));
  };
  const drop = tearShape();
  const water = new THREE.Color('#bfe9f8');
  const dyed = (spray, colorAt) => {
    for (let i = 0; i < spray.many; i += 1) spray.mesh.setColorAt(i, colorAt(i));
    return spray;
  };
  const spot = new THREE.Vector3();
  let [trip, clock] = [undefined, { value: 0 }];
  let shoot;
  const waiting = [];
  yield;

  function sight({ x, z }) {
    const root = new THREE.Group();
    const lagoon = createLagoon({ reach: HOME.reach, seed: 2.4, ink: plain });
    const spray = dyed(createSpray(isWide ? 44 : 30, glass, drop), () => water);
    root.add(lagoon.root, spray.mesh);
    const near = plan.places.reduce((best, place) => (Math.hypot(place.x - x, place.z - z) < Math.hypot(best.x - x, best.z - z) ? place : best));
    const way = near.x >= x ? 1 : -1;
    let gaze = 0;
    return {
      root,
      live(clock, { time, since, folk, still }) {
        const gone = trip;
        trip = undefined;
        const isAway = gone !== undefined && (gone > SHOW.big[0] - 0.05 && gone < SHOW.back);
        const dip = gone === undefined ? 0 : isAway ? 1 : gone < 1 ? smooth(clamp(gone / 0.5)) : 1 - spring((gone - SHOW.back) / 1.1);
        if (!isAway && big.root.parent !== root) root.add(big.root);
        const t = still ? 2.2 : time;
        const c = (t + 4) % HOME.every;
        const isGlad = !still && since < 3.2;
        const puff = Math.max(bell(span(c, 0.2, 2.7)) ** 0.6, isGlad ? bell(span(since, 0.15, 2.3)) ** 0.5 : 0) * (1 - dip);
        const lifted = (own, at) => smooth(span(own, at, at + 1.15)) * (1 - span(own, at + 1.5, at + 1.63));
        const [hit, poked] = [c - 8.13, isGlad ? since - 2.03 : -1];
        const tail = Math.max(lifted(c, 6.5), isGlad ? lifted(since, 0.4) : 0);
        const after = (age) => (age > 0 && age < 1.4 ? Math.exp(-age * 4) * Math.cos(age * 15) : 0);
        const shock = after(hit) + after(poked);
        const breath = Math.sin(t * 0.95);
        const [sx, sz] = [Math.sin(t * 0.21) * 0.1, Math.cos(t * 0.17) * 0.07];
        const turn = (way > 0 ? -0.52 : Math.PI + 0.52) + Math.sin(t * 0.16) * 0.2;
        const seen = folk.reduce((best, one) => {
          const [a, b] = [one.x - x, one.z - z];
          const far = Math.hypot(a, b);
          return far < best.far ? { far, turn: Math.atan2(-b, a) } : best;
        }, { far: 7 });
        const goal = seen.turn === undefined ? Math.sin(t * 0.43) * 0.2 : clamp(Math.atan2(Math.sin(seen.turn - turn), Math.cos(seen.turn - turn)), -0.5, 0.5);
        gaze += (goal - gaze) * (still ? 1 : 0.045);
        const { root: body } = big;
        if (!isAway) {
          body.visible = true;
          body.scale.setScalar(HOME.size);
          body.position.set(sx, HOME.float + breath * 0.022 - tail * 0.05 + shock * 0.03 - dip * 1.25, sz);
          body.rotation.set(Math.sin(t * 0.7) * 0.035, turn, 0.05 + Math.cos(t * 0.95) * 0.03 - tail * 0.16 - dip * 0.5);
          poseWhale(big, {
            sway: Math.sin(t * 0.8) * 0.1, beat: 0.12 + Math.sin(t * 1.25) * 0.08 + tail * 0.42 + shock * 0.12, turn: gaze, nod: breath * 0.03, blink: blinkAt(t), joy: isGlad ? 1 : 0, open: isGlad ? 0.22 * bell(span(since, 0, 3.2)) ** 0.5 : 0,
            lift: [0.12 + Math.sin(t * 1.1) * 0.16, 0.12 + Math.sin(t * 1.1 + 0.8) * 0.16], flap: Math.sin(t * 1.25 - 0.7) * 0.14 + tail * 0.3 - shock * 0.4,
          });
          blow(bigPlume, puff * 0.9, t);
        }
        const [hx, hz] = [Math.cos(turn), -Math.sin(turn)];
        const fluke = { x: sx - hx * 0.92, z: sz - hz * 0.92 };
        const step = 2.3;
        const waves = still ? [{ x: sx, z: sz, age: 0.6, power: 0.4 }] : [2, 1, 0].map((k) => ({ x: sx + hx * 0.5, z: sz + hz * 0.5, age: (t % step) + k * step, power: 0.42 }));
        [hit, poked].forEach((age) => { if (age > 0 && age < 4) waves.push({ ...fluke, age, power: 1.25 }); });
        if (gone !== undefined && gone < 3) waves.push({ x: sx, z: sz, age: Math.max(0, gone - 0.3), power: 1.3 });
        if (gone > SHOW.back) waves.push({ x: sx, z: sz, age: gone - SHOW.back - 0.1, power: 1.3 });
        lagoon.move({ time: t, waves, hull: { x: sx + hx * 0.04, z: sz + hz * 0.04, turn: -turn, long: 0.77, wide: 0.335, level: 1 - smooth(clamp(dip * 1.6)) } });
        spray.begin();
        if (!isAway && puff > 0.02) {
          root.updateWorldMatrix(true, false);
          big.vent.updateWorldMatrix(true, false);
          root.worldToLocal(spot.setFromMatrixPosition(big.vent.matrixWorld));
          fountain(spray, spot, t, puff, { many: isWide ? 24 : 16, high: 2.3, size: 0.026 });
        }
        [hit, poked].forEach((age) => burst(spray, { ...fluke, y: 0.07 }, age, 0.72, { many: isWide ? 18 : 12, seed: 4, size: 0.034, wide: 0.55 }));
        spray.end();
      },
    };
  }

  function* show(own, i) {
    const { x, z } = plan.places[i];
    const ground = plan.landAt(x);
    const spots = plan.pools[i];
    const tears = [];
    for (const [k, pool] of spots.entries()) {
      const tear = createTear({ x: pool.x, z: pool.z, reach: pool.reach, seed: i * 3.1 + k * 7.3 + 1, side: k, tail: tailored(tailOf(k ? 'big' : 'small')), ink: plain, crowd, sink: (a) => plan.landAt(pool.x + a) - plan.landAt(pool.x) });
      tear.root.position.set(pool.x - x, plan.landAt(pool.x) - ground, pool.z - z);
      own.add(tear.root);
      waiting.push({ ...tear.plot, y: plan.landAt(pool.x) });
      tears.push(tear);
      yield;
    }
    const [left, right] = tears.map(({ root, top }) => ({ x: root.position.x, y: root.position.y + top, z: root.position.z }));
    const size = isWide ? [1.02, 1.06] : [0.8, 0.84];
    const spray = dyed(createSpray(isWide ? 190 : 120, glass, drop), (k) => (k % 5 ? water : new THREE.Color('#ffffff')));
    const beads = createSpray(isWide ? 112 : 88, glass, new THREE.SphereGeometry(1, 12, 9));
    const each = beads.many / 2;
    const [pinks, blues] = [['#ff6fa3', '#ffc2d8', '#ffffff'], ['#4f86e0', '#a9ccf6', '#ffffff']].map((list) => list.map((color) => new THREE.Color(color)));
    dyed(beads, (k) => (k < each ? pinks : blues)[k % 5 === 4 ? 2 : k % 2]);
    const rings = dyed(createSpray(isWide ? 60 : 40, crowd, tailored([[ring(1, 0.16, 5, 18).rotateX(Math.PI / 2).scale(1, 0.4, 1), '#8fd4ee']])), () => new THREE.Color('#ffffff'));
    own.add(spray.mesh, beads.mesh, rings.mesh, small.root);
    small.root.visible = false;
    const [tall, calf] = isWide ? [2.15, 1.45] : [2.75, 1.85];
    const deep = 1.35;
    const middle = { x: 0, y: isWide ? 2.46 : 3.45, z: (left.z + right.z) / 2 - 0.2, size: isWide ? 0.041 : 0.046 };
    const leaps = [
      { whale: big, from: left, to: right, high: tall, when: SHOW.big, near: -0.1, size: size[0] },
      { whale: small, from: right, to: left, high: calf, when: SHOW.small, near: isWide ? 0.5 : 0.35, size: size[1] },
    ];
    const pathAt = ({ from, to, high, near }, u) => ({ x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) + 4 * u * (1 - u) * (high + deep) - deep, z: mix(from.z, to.z, u) + Math.sin(u * Math.PI) * near });
    const leapAt = (own2, t, time) => {
      const { whale, from, to, high, when, size: grown } = own2;
      const u = span(t, ...when);
      const at = pathAt(own2, u);
      const [dx, dz] = [to.x - from.x, to.z - from.z + Math.cos(u * Math.PI) * Math.PI * own2.near];
      const slope = Math.atan2(4 * (1 - 2 * u) * (high + deep), Math.hypot(dx, dz));
      const stretch = 0.09 * Math.exp(-((u - 0.12) ** 2) * 60) + 0.05 * Math.exp(-((u - 0.86) ** 2) * 60) - 0.045 * bell(span(u, 0.35, 0.65));
      const { root } = whale;
      root.position.set(at.x, at.y, at.z);
      root.rotation.set((dx > 0 ? -1 : 1) * (0.32 * bell(u)), Math.atan2(-dz, dx), slope * 0.94);
      root.scale.set(grown * (1 + stretch), grown * (1 - stretch * 0.5), grown * (1 - stretch * 0.5));
      const spread = bell(span(u, 0.12, 0.92));
      const kick = Math.sin((t - when[0]) * 13) * (0.34 - 0.16 * spread);
      poseWhale(whale, { arch: -0.25 + spread * 0.95, beat: kick, flap: -kick * 0.9, sway: Math.sin(time * 5) * 0.05, open: 0.42 * spread, joy: u > 0.3 && u < 0.8 ? 1 : 0, lift: [0.75 * spread, 0.75 * spread], fold: [0.5 * (1 - spread), 0.5 * (1 - spread)] });
      return bell(span(u, 0.3, 0.78));
    };
    const stayAt = (whale, home, t, time, up, down, grown, way) => {
      const risen = spring((t - up) / 0.95);
      const gone = span(t, down, down + SHOW.away);
      const wave = bell(span(t, 5.2, 6.7)) ** 0.5;
      const bob = Math.sin(time * 2.1 + way) * 0.03;
      const { root } = whale;
      const yaw = (way > 0 ? -0.5 : Math.PI + 0.5) + Math.sin(time * 0.9) * 0.05;
      const pitch = mix(1.1, 0.34, clamp(risen)) + Math.sin(time * 1.7) * 0.03 + 0.22 * bell(span(gone, 0, 0.3)) - smooth(clamp((gone - 0.08) / 0.62)) * 1.56;
      const slid = (gone ** 1.7) * 2.15 * grown;
      const ahead = 0.1 + slid * Math.cos(pitch);
      root.position.set(home.x + Math.cos(yaw) * ahead, home.y + mix(-1.5, 0.16 * grown, risen) * (1 - gone) + bob * (1 - gone) + 0.24 * bell(span(gone, 0, 0.42)) + slid * Math.sin(pitch), home.z - Math.sin(yaw) * ahead);
      root.rotation.set(way * 0.16 * (1 - gone), yaw, pitch);
      root.scale.setScalar(grown);
      const near = way > 0 ? 1 : 0;
      const hello = [0.25 + Math.sin(time * 2.1) * 0.1, 0.25 + Math.sin(time * 2.1 + 1) * 0.1];
      hello[near] += wave * (0.75 + Math.sin(time * 11) * 0.5);
      poseWhale(whale, { arch: -0.1 + bell(clamp(gone * 1.1)) * 0.8, beat: gone > 0 ? 0.5 * smooth(clamp((gone - 0.3) / 0.4)) - 0.2 * bell(gone) : Math.sin(time * 2.4) * 0.12, flap: gone > 0 ? Math.sin(gone * 9) * 0.4 : 0, nod: Math.sin(time * 1.7) * 0.05, blink: blinkAt(time + way), joy: t > SHOW.heart[0] + 0.5 && t < down ? 1 : 0, open: 0.3 * bell(span(t, SHOW.heart[1] - 0.4, down)) ** 0.5, lift: hello });
      return bell(span(t, SHOW.heart[0] - 0.12, SHOW.heart[1] + 0.35)) ** 0.4;
    };
    const vents = [new THREE.Vector3(), new THREE.Vector3()];
    const ventOf = (whale, to) => {
      whale.vent.updateWorldMatrix(true, false);
      return own.worldToLocal(to.setFromMatrixPosition(whale.vent.matrixWorld));
    };
    const trail = (from, way, s, beat, to) => {
      if (s < 0.4) {
        const u = s / 0.4;
        const [a, b] = [from, { x: middle.x, y: middle.y - 17 * middle.size, z: middle.z }];
        const [cx, cy] = [mix(a.x, b.x, 0.32), Math.max(a.y, b.y) + 0.3];
        return to.set((1 - u) ** 2 * a.x + 2 * u * (1 - u) * cx + u * u * b.x, (1 - u) ** 2 * a.y + 2 * u * (1 - u) * cy + u * u * b.y, mix(a.z, b.z, u));
      }
      const [hx, hy] = heartAt(Math.PI * (1 - (s - 0.4) / 0.6), middle.size * beat);
      return to.set(middle.x + way * hx, middle.y + hy, middle.z);
    };
    const bead = new THREE.Vector3();
    let [before, plays] = [99, 0];

    const act = (since, time, still) => {
      const t = still ? SHOW.rest : since;
      if (t < before && !still) plays += 1;
      const isFresh = plays < 2;
      const isOver = t > SHOW.last + 12;
      if (!still && !isOver) {
        HITS.forEach(([at, side, power], k) => {
          if (before < at && t >= at && t - at < 0.2 && power > 0.5) {
            const pool = side < 0 ? left : right;
            puffs.ring({ x: x + pool.x, y: ground + pool.y + 0.1, z: z + pool.z, many: 9, size: 0.09 * power + 0.03, reach: 1.5 * power, color: k % 2 ? '#ffffff' : '#dff4fb' });
          }
        });
      }
      before = t;
      trip = t < SHOW.last || still ? t : undefined;
      const isOut = t > SHOW.big[0] - 0.05 && t < SHOW.back;
      if (isOut && big.root.parent !== own) own.add(big.root);
      if (t < SHOW.last && small.root.parent !== own) own.add(small.root);
      const levels = [[big, SHOW.big, 0, right, 1, bigPlume], [small, SHOW.small, 1, left, -1, smallPlume]].map(([whale, [from, to], k, home, side, mesh]) => {
        if (whale.root.parent !== own) return 0;
        const down = SHOW.dive[k];
        const isLeaping = t > from && t < to;
        const isStaying = t >= SHOW.rise[k] - 0.05 && t < down + SHOW.away;
        whale.root.visible = isLeaping || isStaying;
        if (!whale.root.visible) return 0;
        const level = isLeaping ? leapAt(leaps[k], t, time) : stayAt(whale, home, t, time, SHOW.rise[k], down, size[k], -side);
        blow(mesh, isLeaping ? level * 0.9 : level * 0.75, time);
        return level;
      });

      const hits = HITS.map(([at, side, power]) => ({ age: t - at, side, power }));
      tears.forEach((tear, k) => {
        const side = k ? 1 : -1;
        const start = k ? 0.52 : 0;
        const opened = k ? 0.98 : 0.46;
        const mine = hits.filter((hit) => hit.side === side && hit.age > 0);
        const last = mine.filter(({ power }) => power > 0.5).at(-1);
        const waves = mine.filter(({ age }) => age < 4).map(({ age, power }) => ({ x: 0, z: 0, age, power: power * 1.2 }));
        const isHome = t > 2.9 && t < SHOW.dive[1 - k] + SHOW.away;
        if (isHome) [1, 0].forEach((j) => waves.push({ x: 0, z: 0, age: ((still ? 0.7 : t) % 1.3) + j * 1.3, power: 0.5 }));
        const swell = smooth(span(t, start, opened)) * (1 - span(t, opened, opened + 0.16));
        const open = t < SHOW.shut[k] ? span(t, opened, opened + 0.42) : 1 - smooth(span(t, SHOW.shut[k], SHOW.shut[k] + 0.55));
        const sewn = t > SHOW.sew[0] - 0.1 ? span(t, SHOW.sew[0] - k * 0.1, SHOW.sew[1] - k * 0.1) : isFresh ? 0 : 1 - span(t, start, start + 0.3);
        const patched = t > SHOW.patch - 0.1 ? span(t, SHOW.patch - k * 0.12, SHOW.patch - k * 0.12 + 1) : isFresh ? 0 : 1 - span(t, start, start + 0.2);
        const wet = last ? Math.min(1, last.age * 3) * (1 - smooth(span(t, SHOW.shut[k] + 1, SHOW.last + 9))) : 0;
        tear.move({
          time, clock: clock.value, open, swell, sewn, wet, patched, waves, hem: isFresh ? span(t, start, opened) : 1,
          hit: last && last.age < 1 ? { age: last.age, power: last.power * (isWide ? 0.92 : 0.86) } : undefined,
          hull: { x: 0.03, z: 0.05, turn: k ? 0.72 : -0.72, long: 0.52 * size[1 - k] * (k ? 1 : 0.7), wide: 0.42 * size[1 - k] * (k ? 1 : 0.72), level: isHome ? Math.min(1, (t - 2.9) * 2) * (1 - span(t, SHOW.dive[1 - k] + SHOW.away - 0.4, SHOW.dive[1 - k] + SHOW.away)) : 0 },
        });
      });

      spray.begin();
      rings.begin();
      beads.begin();
      if (t < SHOW.last && !still) {
        hits.forEach(({ age, side, power }, k) => burst(spray, side < 0 ? left : right, age, power, { many: Math.round((isWide ? 30 : 19) * Math.min(1, power + 0.1)), seed: k + 2, size: isWide ? 0.05 : 0.046 }, rings));
        leaps.forEach((leap, k) => {
          for (let d = 0; d < (isWide ? 16 : 10); d += 1) {
            const u = 0.16 + (d / 16) * 0.72;
            const age = t - mix(...leap.when, u);
            if (age < 0 || age > 0.9) continue;
            const at = pathAt(leap, u);
            const y = at.y - 0.3 - 4.9 * age * age;
            if (y > 0) spray.put(at.x + (chance(d + k * 9) - 0.5) * 0.9, y, at.z + (chance(d * 3 + k) - 0.5) * 0.4, 0.034 * (0.6 + chance(d * 5) * 0.8), 0, 1, 0, 1.5);
          }
        });
        [[big, bigPlume], [small, smallPlume]].forEach(([whale], k) => {
          if (levels[k] > 0.05 && whale.root.visible) fountain(spray, ventOf(whale, vents[k]), time, levels[k], { many: isWide ? 18 : 12, high: 2.4, size: 0.034, seed: k * 40 });
        });
      }
      const [from, to] = SHOW.heart;
      if (t > from && t < SHOW.burst + 1.6) {
        ventOf(small, vents[1]);
        if (big.root.parent === own) ventOf(big, vents[0]);
        const fall = t - SHOW.burst;
        const late = (to - from) * 0.62;
        const pace = 1 / ((to - from) * 0.42);
        const built = span(t, to - 0.1, to + 0.2);
        const beat = 1 + built * 0.055 * Math.max(0, Math.sin((still ? 0 : time) * 6.2)) ** 3 + 0.14 * bell(span(t, to - 0.05, to + 0.35)) + 0.1 * smooth(span(t, SHOW.burst - 0.16, SHOW.burst));
        [[vents[1], -1], [vents[0], 1]].forEach(([vent, way]) => {
          for (let k = 0; k < each; k += 1) {
            const goal = 1 - 0.6 * (k / (each - 1));
            const s = still ? goal : Math.min(goal, (t - from - (k / each) * late) * pace);
            if (s <= 0) {
              beads.put(0, -9, 0, 0.001);
              continue;
            }
            trail(vent, way, s, beat, bead);
            const own2 = (isWide ? 0.045 : 0.048) * (k % 5 === 4 ? 0.72 : 1) * Math.min(1, s * 12) * (1 + 0.5 * bell(span(t, to + (k / each) * 0.4, to + (k / each) * 0.4 + 0.22)));
            if (fall > 0) {
              const [vx, vy] = [(bead.x - middle.x) * (1.1 + chance(k) * 0.9), (bead.y - middle.y) * 0.9 + 1.2 + chance(k * 3 + way) * 1.1];
              bead.x += vx * fall;
              bead.y += vy * fall - 4.4 * fall * fall;
              bead.z += (chance(k * 7 + way) - 0.5) * 1.2 * fall;
              const land = 0.03;
              if (bead.y < land) {
                beads.put(0, -9, 0, 0.001);
                continue;
              }
            }
            beads.put(bead.x, bead.y, bead.z, own2);
          }
        });
      }
      spray.end();
      rings.end();
      beads.end();
    };
    act.last = SHOW.last;
    return act;
  }

  return {
    sight,
    show,
    dig(camera, weather) { [shoot, clock] = [camera, weather]; },
    shoot() { waiting.splice(0).forEach((plot) => plot.lay(shoot(plot))); },
  };
}
