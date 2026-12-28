import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { clamp, mix, mixTurn, smooth } from './pair-acts.js';
import { cadenceOf, createFooting, ruleOf, stanceOf } from './pair-gait.js';
import { graspTurn, holdArm, setHand, standLeg } from './pair-rig.js';

const TAU = Math.PI * 2;
const SEAT = 0.075;
const BAR = 1.1;
const IDLE = [
  [[undefined, undefined], [[0.158, 0.342, 0.045, 1.3], undefined], [[0.09, 0.372, 0.142, 1], undefined]],
  [[[0.022, 0.335, 0.148, 0.8], [0.022, 0.33, 0.152, 0.8]], [[0.088, 0.4, 0.135, 0.9], undefined], [[0.03, 0.42, 0.142, 1], [0.12, 0.45, 0.128, 1]]],
];

export function spring(own, name, goal, seconds, stiff, damp) {
  const state = (own[name] ??= { at: goal, speed: 0 });
  const steps = Math.max(1, Math.ceil(seconds / 0.012));
  for (let k = 0; k < steps; k += 1) {
    state.speed += ((goal - state.at) * stiff - state.speed * damp) * (seconds / steps);
    state.at += state.speed * (seconds / steps);
  }
  return state.at;
}
const shutAt = (t) => (t > 0 && t < 0.035 ? Math.abs(t / 0.0175 - 1) : 1);
const chance = (seed) => Math.abs(Math.sin(seed * 91.7) * 4375.5) % 1;
const glide = (from, to, seconds, rate) => from + (to - from) * (1 - Math.exp(-seconds * rate));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function createDresser(both, { size, plan, puffs, tracks, noise }) {
  both.forEach((own) => {
    own.neck = own.head.position.y;
    own.eyeline = own.eyes.position.y;
    own.seat = own.legs[0].thigh.position.y - SEAT;
    own.shoulders = own.arms[0].arm.position.y;
  });
  const weights = both.map(() => ({
    up: 0, speed: 0, y: undefined, rate: 0, brow: 0, shut: 0, gaze: [0, 0], glad: 0, mouth: 'smile', talk: -9, hasPuffed: false, springs: {}, turn: undefined, phase: 0, pace: 0, slow: 0, run: 0, walk: 0, facing: 1, going: false, busy: 0, skid: 0, hands: [0, 1].map(() => ({ x: 0, y: 0, z: 0, out: 0, level: 0, curl: 0.24 })),
  }));
  const footings = [createFooting(0), createFooting(1)];
  const [aim, sole] = [new THREE.Vector3(), new THREE.Vector3()];
  const [flat, sloped, twist] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ')];
  const inside = new THREE.Matrix4();
  const flop = new THREE.Euler(0, 0, 0, 'YXZ');
  const grasp = new THREE.Quaternion();
  const [joint, inner, reachOf] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

  function weigh(pose, i, { seconds, still }) {
    const own = weights[i];
    const y = pose.y + (pose.leap ?? 0);
    const was = own.y ?? y;
    own.y = y;
    if (still || Math.abs(y - was) > 0.8) {
      Object.assign(own, { up: 0, speed: 0, rate: 0 });
      return 0;
    }
    const rate = clamp((y - was) / Math.max(seconds, 0.004), -6, 6);
    own.speed += (rate - own.rate) * 6.2;
    if (own.rate < -1.2 && rate > -0.4 && !pose.sit) {
      noise(i, { kind: 'land', who: i, force: -own.rate });
      puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 7, size: 0.035 + Math.min(4, -own.rate) * 0.012, reach: 0.5 + Math.min(4, -own.rate) * 0.16 });
    }
    own.rate = rate;
    const steps = Math.max(1, Math.ceil(seconds / 0.012));
    const [stiff, damp] = i ? [265, 12.5] : [215, 14];
    for (let k = 0; k < steps; k += 1) {
      own.speed += (-own.up * stiff - own.speed * damp) * (seconds / steps);
      own.up += own.speed * (seconds / steps);
    }
    own.up = clamp(own.up, -2, 2.4);
    return own.up;
  }

  function stamp(pose, i, { taps, base: at, run, moving }) {
    const own = weights[i];
    const [sin, cos] = [Math.sin(at.turn), Math.cos(at.turn)];
    taps.forEach(({ foot, isSoft }) => {
      if (pose.sit || pose.hang) return;
      const { x, z } = footings[i].spots[foot];
      const [wx, wz] = [at.x + (cos * x + sin * z) * size, at.z + (-sin * x + cos * z) * size];
      const isOn = plan.bridgeAt(pose.x, pose.z) > 0.02;
      noise(i, { kind: 'step', who: i, force: isSoft ? 0.34 : 0.6 + moving * 0.25 + run * 0.15, isOn });
      own.speed += (i ? 1.3 : 2) * (isSoft ? 0.5 : 0.6 + run * 0.6);
      if (isSoft || pose.wide) return;
      if (!isOn && !pose.leap) tracks.add(i, { x: wx, z: wz, turn: at.turn + footings[i].spots[foot].turn });
      puffs.add({ x: wx - sin * 0.05, y: pose.y + 0.03, z: wz - cos * 0.05, size: 0.026 + run * 0.02, up: 0.14 + run * 0.1, side: -sin * (0.2 + run * 0.4), ahead: -cos * (0.2 + run * 0.4), long: 0.45 + run * 0.15 });
    });
  }

  function dressFace(own, mood, weight, { seconds, time, cheer, blink, gaze, still }) {
    const ease = (rate) => (still ? 1 : 1 - Math.exp(-seconds * rate));
    weight.brow += (mood.brow + cheer * 0.6 - weight.brow) * ease(15);
    weight.shut += (mood.shut - weight.shut) * ease(17);
    weight.glad += (Number(mood.joy || cheer > 0.55) - weight.glad) * ease(24);
    const arcs = clamp(weight.glad * 2 - 1);
    own.glad.scale.set(Math.max(0.001, 0.8 + arcs * 0.2), Math.max(0.001, arcs ** 0.6), 1).multiplyScalar(arcs > 0.02 ? 1 : 0.001);
    const open = Math.max(0.07, blink * (1 - weight.shut * 0.93) * (1 - clamp(weight.glad * 2) * 0.93));
    const awe = clamp(weight.brow - 0.45) * (mood.mouth === 'oh' ? 0.3 : 0.1);
    const frown = clamp(-weight.brow) * 0.2;
    own.eyes.scale.set(1 + awe * 0.5 + (1 - open) * 0.08, open * (1 + awe - frown), 1).multiplyScalar(arcs > 0.02 ? 0.001 : 1);
    gaze.forEach((goal, k) => { weight.gaze[k] += (clamp(goal, -1, 1) - weight.gaze[k]) * ease(20); });
    own.eyes.position.x = weight.gaze[0] * 0.01;
    own.eyes.position.y = own.eyeline + weight.gaze[1] * 0.007;
    own.brows.forEach((bone, k) => {
      const side = k ? 1 : -1;
      const lone = mood.quirk && k === mood.quirk - 1 ? 0.014 : 0;
      bone.position.y = own.browline[k] + weight.brow * (weight.brow < 0 ? 0.008 : 0.017) + weight.gaze[1] * 0.004 + lone;
      bone.rotation.z = -side * weight.brow * (weight.brow < 0 ? 0.3 : 0.1);
    });
    const isTalking = time < weight.talk && !mood.joy;
    const wanted = cheer > 0.4 ? 'laugh' : isTalking && mood.mouth !== 'laugh' ? 'oh' : mood.mouth;
    if (weight.mouth !== wanted) {
      weight.mouth = wanted;
      weight.springs.pop = { at: 0.45, speed: 5 };
    }
    const pop = still ? 1 : spring(weight.springs, 'pop', 1, seconds, 520, 26);
    Object.entries(own.mouths).forEach(([name, bone]) => {
      if (name !== wanted) {
        bone.scale.setScalar(0.001);
        return;
      }
      const chat = isTalking ? 0.55 + Math.abs(Math.sin(time * 17)) * 0.5 : 1;
      const wide = name === 'oh' ? mood.gape * (isTalking ? 0.72 : 1) : 1;
      bone.scale.set(wide * (0.5 + pop * 0.5), wide * pop * (name === 'laugh' ? 1 + Math.sin(time * 15) * 0.1 : chat), wide);
    });
    const smile = Math.max(weight.glad, wanted === 'laugh' ? 0.8 : wanted === 'smile' ? 0.25 : 0);
    const plump = still ? smile : spring(weight.springs, 'plump', smile, seconds, 260, 17);
    own.cheeks.scale.set(1 + plump * 0.02, 1 + plump * 0.24, 1 + plump * 0.025);
    own.cheeks.position.y = own.blush + plump * 0.006;
  }

  function dressLegs(own, pose, i, { base: at, seconds, time, still, walk, run, tip: high, mood, tuck }) {
    const { body, legs } = own;
    const [hang, sit, row] = [pose.hang ?? 0, pose.sit ?? 0, pose.row ?? 0];
    const leap = smooth(clamp(((pose.leap ?? 0) + Math.max(0, mood.lift - 0.045)) / 0.09));
    const air = Math.max(sit, hang, leap, pose.air ?? 0);
    const airy = (side, k) => {
      const kick = Math.sin(time * 5 + k * 2.4 + i);
      const swing = Math.sin(time * 3.1 + k * Math.PI);
      if (sit > 0.01 && !hang) return { x: side * 0.088, y: own.ankle - (pose.deep ?? 0) + 0.006 + swing * 0.006, z: 0.205 - (pose.deep ?? 0) * 0.35 - row * 0.02, turn: side * 0.22, pitch: -0.34 + swing * 0.1 + (pose.deep ?? 0) * 1.4 };
      if (hang > 0.01) return { x: side * 0.066, y: own.ankle - 0.03 + (pose.climb ?? 0) * (0.05 + Math.sin(time * 9 + k * Math.PI) * 0.05), z: kick * 0.045 - 0.02, turn: side * 0.1, pitch: 0.75 + kick * 0.12 };
      return { x: side * (0.07 + tuck * 0.02), y: own.ankle - 0.012 + tuck * 0.075 + (k ? 0 : tuck * 0.02), z: -0.03 - tuck * 0.05 + (k ? 0.03 : -0.01), turn: side * 0.12, pitch: 0.7 - tuck * 0.1 };
    };
    const slope = pose.slope ?? 0;
    const foot = footings[i];
    const stance = stanceOf(i, still ? 0 : mood.pose);
    const taps = foot.move({ seconds, still, base: at, size, phase: weights[i].phase, walk, run, air, airy, stance, tip: high });
    body.updateMatrix();
    inside.copy(body.matrix).invert();
    flat.copy(body.quaternion).invert();
    legs.forEach((leg, k) => {
      const { x, y, z, turn, pitch } = foot.spots[k];
      const [dx, dy, dz, tilt] = mood.feet[k] ?? [0, 0, 0, 0];
      sole.set(x + dx, y + dy + own.ankle * (1 - air) - Math.tan(slope) * z, z + dz).applyMatrix4(inside);
      standLeg(leg, own.legLong, sole);
      leg.foot.quaternion.copy(flat).multiply(sloped.setFromEuler(twist.set(pitch + tilt + slope, turn, 0)));
      leg.foot.scale.set(1 / body.scale.x, 1 / body.scale.y, 1 / body.scale.z);
    });
    stamp(pose, i, { taps, base: at, run, moving: walk });
  }

  function dressTrim(own, i, { time, still, soft, weight, mood, walk, run, phase, drag }) {
    const wind = still ? 0 : Math.sin(time * 1.35 + i) * 0.6 + Math.sin(time * 2.9) * 0.4;
    const drop = clamp(weight.rate, -3, 3);
    const jolt = Math.sin(phase * 2 - 0.9) * walk;
    const pitch = own.body.rotation.x + own.head.rotation.x;
    const roll = own.body.rotation.z + own.head.rotation.z;
    const [blown, aside, tucked] = mood.hair;
    const lift = Math.abs(blown) + mood.perk * 0.3 + Math.max(0, -drop) * 0.14 + run * walk * 0.18;
    if (!i) {
      own.fringe.rotation.set(clamp(-soft('fringe', lift + jolt * 0.07 + Math.max(0, weight.speed) * 0.004, 190, 10), -0.8, 0.05), 0, soft('lock', drag * 0.035 + wind * 0.025 + aside * 0.4 - roll * 0.12, 90, 7));
      own.tuft.rotation.set(clamp(-soft('tuft', lift * 1.3 + jolt * 0.16 - Math.max(0, drop) * 0.1, 150, 6.5), -0.9, 0.22), 0, soft('whirl', drag * 0.06 + wind * 0.06 + Math.sin(phase - 1.1) * 0.08 * walk + aside * 0.6, 95, 5.5));
      return;
    }
    const back = walk * mix(0.05, 0.42, run) + Math.max(0, -drop) * 0.2 - Math.max(0, drop) * 0.05 + blown * 0.62 + mood.flare * 0.7 + Math.abs(drag) * 0.035 - clamp(pitch, -0.6, 0.28) * 0.55;
    const swing = Math.sin(phase - 0.7) * 0.085 * walk - drag * 0.05 + aside * 0.45 + wind * 0.022 - roll * 0.55;
    [[0.42, 95, 10], [0.6, 62, 7], [0.72, 44, 5.2]].forEach(([share, stiff, damp], k) => {
      own.mane[k].rotation.set(clamp(soft(`mane${k}`, back * share + jolt * 0.03 * k, stiff, damp), -0.1, 1.3), 0, soft(`veil${k}`, swing * share, stiff * 0.9, damp * 0.9));
    });
    own.locks.forEach(({ side, top, end }, k) => {
      const tuck = k ? 0 : tucked;
      const outward = clamp(Math.max(0, -drop) * 0.09 + Math.abs(drag) * 0.02 + mood.flare * 0.5 + Math.max(0, blown) * 0.2, 0, 0.7);
      const flow = walk * mix(0.03, 0.4, run) - clamp(pitch, -0.3, 0.6) * 0.62 + jolt * 0.05 + blown * 0.5 + tuck * 0.32;
      top.rotation.set(soft(`top${k}`, flow, 90, 9), 0, side * soft(`out${k}`, outward, 90, 8) + soft(`sway${k}`, swing * 0.62, 80, 7.5));
      end.rotation.set(soft(`end${k}`, flow * 0.75 + tuck * 0.2, 52, 5.6), 0, soft(`tip${k}`, swing * 0.9 + side * outward * 0.5, 46, 5));
    });
    own.wisps.forEach((wisp, k) => {
      const side = k ? 1 : -1;
      wisp.rotation.set(clamp(-soft(`wisp${k}`, lift * 0.7 + jolt * 0.08, 170, 9), -0.7, 0.05), 0, soft(`curl${k}`, side * lift * 0.2 + swing * 0.5, 100, 7));
    });
    own.bow.rotation.set(soft('bow', jolt * 0.12 - Math.max(0, -drop) * 0.1, 150, 8), 0, soft('knot', Math.sin(phase - 1.2) * 0.12 * walk - drag * 0.03, 110, 7));
    own.tails.forEach((tail, k) => {
      const away = Math.max(0, own.body.rotation.x * 0.9) + walk * mix(0.08, 0.3, run) * (0.6 + Math.sin(phase * 2 - 1.4 - k * 0.5) * 0.4) + Math.max(0, -drop) * 0.24 + mood.flare * 0.5;
      tail.rotation.set(-Math.max(0, soft(`tail${k}`, away, 80, 6)), 0, soft(`wave${k}`, swing * 1.1 - own.body.rotation.z * 0.8, 60, 5));
    });
  }

  return {
    weights,

    body(i, pose, mood, { time, seconds, still, look, isBack, gait, passed, sewing, inwardSight }) {
      const own = both[i];
      const weight = weights[i];
      const { root: base, body, head } = own;
      const rule = ruleOf(i);
      const soft = (name, goal, stiff, damp) => (still ? goal : spring(weight.springs, name, goal, seconds, stiff, damp));
      const inward = i ? -1 : 1;
      const jog = pose.jog ?? 0;
      const sit = pose.sit ?? 0;
      const inAct = pose.sit || pose.hang || pose.wide;

      weight.pace = glide(weight.pace, jog ? 2.4 : (passed / Math.max(seconds, 0.004)) * pose.gait, seconds, 14);
      weight.slow = glide(weight.slow, weight.pace, seconds, 3.4);
      const walk = jog ? Math.min(1, jog) : clamp(pose.gait * gait) * smooth(clamp(weight.pace / 0.55));
      const rest = pose.rest * (1 - walk * 0.6);
      weight.walk = walk;
      weight.run = glide(weight.run, smooth(clamp((weight.pace - 1.9) / 2.6)), seconds, 7);
      const { run } = weight;
      if (!still) weight.phase += Math.min(0.9, cadenceOf(i, weight.pace, run) * seconds) * Math.min(1, walk * 3);
      if (sewing && !still && !isBack && !jog) weight.phase += wrap(sewing.beat - weight.phase) * (1 - Math.exp(-seconds * 6)) * Math.min(1, walk * 2) * (1 - run) * sewing.level;
      const { phase } = weight;
      const thrust = still || inAct ? 0 : clamp(weight.pace - weight.slow, -3, 3);
      weight.skid = glide(weight.skid, clamp(-thrust * 0.6 - 0.25) * (inAct ? 0 : 1), seconds, 12);
      if (walk > 0.3 !== weight.going) {
        weight.going = walk > 0.3;
        if (!still && !inAct) weight.speed += weight.going ? 2.6 : 3.4;
      }
      weight.busy = still ? 0 : glide(weight.busy, mood.level, seconds, 8);

      weight.facing += ((isBack && !inAct ? -1 : 1) - weight.facing) * (1 - Math.exp(-seconds * 9));
      const heading = pose.ahead + (1 - weight.facing) * Math.PI * 0.5;
      let turn = mixTurn(heading, inward * (0.34 + mood.toward * 1.1) + look[0] * 0.16, smooth(pose.rest));
      if (pose.inward) turn = mixTurn(turn, inward * (pose.facing ?? Math.PI / 2) * (pose.homeward && jog > 0.05 ? -1 : 1), smooth(clamp(pose.inward * 1.6)));
      turn += mood.turn;
      const beat = still ? 0 : time * 1.9 + i * 1.4;
      const leap = (pose.leap ?? 0) + mood.lift;
      const tip = pose.sit || pose.hang ? 0 : Math.min(leap, 0.045);
      base.position.set(pose.x + mood.aside, pose.y + leap - tip, pose.z);
      base.rotation.set(pose.pitch, turn, pose.roll);
      if (pose.hang) {
        aim.set(0, BAR * size, 0).applyEuler(base.rotation);
        base.position.addScaledVector(aim, -pose.hang);
        base.position.y += BAR * size * pose.hang;
      }
      base.scale.setScalar(size);
      const faced = weight.turn ?? turn;
      weight.turn = turn;
      const drag = soft('drag', clamp(wrap(turn - faced) / Math.max(seconds, 0.004), -9, 9), 70, 9);

      const sew = sewing ? sewing.level * (1 - run * 0.6) : 0;
      const pose2 = sewing?.seam.body;
      const sin = Math.sin(phase);
      const bounce = -Math.cos(2 * (phase - mix(0.35, 1.1, run)));
      const trail = Math.cos(phase - 0.38);
      const squat = Math.max(pose.squat ?? 0, (pose.press ?? 0) * 0.5);
      const press = squat + mood.squash + weigh(pose, i, { seconds, still });
      const lead = still ? stanceOf(i, 0).hip : soft('hip', stanceOf(i, mood.pose).hip * rest + footings[i].leaning() * 0.35 * rest, 60, 10);
      body.position.set(
        lead - sin * rule.sway * walk,
        (bounce * 0.5 + 0.5) * mix(...rule.bob, run) * walk - mix(...rule.drop, run) * walk - (squat + mood.crouch) * 0.085 - Math.max(0, press - squat) * 0.022 - sit * own.seat + tip / size - weight.skid * 0.03 - (pose2 ? pose2.crouch * 0.06 * sew : 0),
        -weight.skid * 0.035,
      );
      const lean = soft('lean', pose.lean * walk * mix(0.7, 2.2, run) + thrust * (thrust < 0 ? 0.13 : 0.1), 95, 9.5);
      const stroke = pose.row ? Math.cos(time * 2.6) * 0.13 * pose.row : 0;
      body.rotation.set(
        lean + squat * 0.22 + mood.body[0] + (pose.bow ?? 0) + stroke + (pose2 ? pose2.lean * sew : 0),
        mood.body[1] - trail * mix(0.1, 0.17, run) * walk * (1 - sew * 0.7) + (pose2 ? pose2.twist * sew : 0),
        sin * rule.roll * walk + mood.body[2] - drag * mix(0.012, 0.024, walk) - lead * 0.9 * rest,
      );
      const puff = Math.sin(beat) * 0.01 * rest;
      const broad = Math.max(0.7, 1 + press * 0.045 - puff * 0.5);
      body.scale.set(broad, Math.max(0.4, 1 - press * 0.085 + puff + (bounce * 0.5) * 0.018 * walk), broad);

      const glance = still ? 0 : smooth(clamp(Math.sin(time * 0.42 + i * 2.4) * 3 - 1.7));
      const aside = clamp(wrap(inwardSight.turn - turn), -1.15, 1.15) * inwardSight.level * pose.rest;
      head.rotation.set(
        mood.head[0] + weight.speed * 0.005 - body.rotation.x * 0.72 + rest * (look[1] * 0.18 + Math.sin(beat * 0.5) * 0.03) - (pose.cheer ?? 0) * 0.2 + Math.cos(2 * (phase - mix(0.35, 1.1, run)) - 0.9) * mix(0.02, 0.045, run) * walk + (pose2 ? pose2.look * sew : 0),
        mood.head[1] + mood.look * inward * 0.75 + aside + rest * (look[0] * 0.3 + glance * (i ? 0.75 : -0.75) * (1 - weight.busy)) - (body.rotation.y - mood.body[1]) * 0.85 + drag * 0.045 - sew * 0.2 * (1 - (sewing?.seam.rise ?? 0) * 0.5),
        mood.head[2] + rest * (Math.sin(beat * 0.37 + i) * 0.045 + lead * 1.1) - (sin * rule.roll) * walk * 0.7 + Math.sin(phase - 0.8) * (i ? 0.04 : 0.026) * walk - drag * 0.02,
      );
      head.position.y = own.neck + (still ? 0 : soft('neck', -weight.speed * 0.0006, 210, 13));

      const slot = Math.floor(time * 0.62 + i * 0.5) + i * 7;
      const dart = chance(slot) * 2 - 1;
      const isDarting = !still && Math.abs(dart) > 0.42;
      const calm = rest * (1 - weight.busy);
      const wander = isDarting ? dart * 0.8 * calm : 0;
      const climb = isDarting ? (chance(slot + 3) * 2 - 1) * 0.6 * calm : 0;
      const winks = time * 0.27 + i * 0.43;
      const swap = (time * 0.62 + i * 0.5) % 1;
      const blink = Math.min(shutAt(winks % 1), chance(Math.floor(winks) + i) > 0.62 ? shutAt((winks % 1) - 0.052) : 1, isDarting && Math.abs(dart) > 0.8 ? shutAt(swap * 0.5) : 1);
      dressFace(own, mood, weight, {
        seconds, time: still ? 0 : time, cheer: Math.max(pose.cheer ?? 0, pose.glee ?? 0), still, blink: still ? 1 : blink,
        gaze: [head.rotation.y * 1.5 + look[0] * 0.5 * rest + wander + drag * 0.12 + mood.eyes[0], climb - look[1] * 0.4 * rest - mood.head[0] * 1.2 + mood.eyes[1] - walk * 0.15 - sew * 0.5 * (1 - (sewing?.seam.rise ?? 0) * 1.4)],
      });
      if (mood.puff && !weight.hasPuffed) puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 6, size: 0.04, reach: 0.6 });
      weight.hasPuffed = mood.puff;

      const tuck = clamp(1 - Math.abs(weight.rate) / 1.9) * smooth(clamp(leap / 0.16));
      dressLegs(own, pose, i, { base: { x: base.position.x, z: base.position.z, turn }, seconds, time: still ? 0 : time, still, walk, run, tip: (tip / 0.045) * 0.55, mood, tuck });
      dressTrim(own, i, { time, still, soft, weight, mood, walk, run, phase, drag });
      base.updateMatrixWorld(true);
      Object.assign(weight, { rest, high: Math.max(0, leap - 0.05), sew });
    },

    arms(i, pose, mood, { time, seconds, still, distance, hold }) {
      const own = both[i];
      const { root: base, body, arms } = own;
      const weight = weights[i];
      const { walk, run, phase, rest, high } = weight;
      const [wide, hang, cheer] = [pose.wide ?? 0, pose.hang ?? 0, pose.cheer ?? 0];
      const soft = (name, goal, stiff, damp) => (still ? goal : spring(weight.springs, name, goal, seconds, stiff, damp));
      const beat = time * 1.9 + i * 1.4;
      const lag = Math.cos(phase - 0.38);
      const isLoose = 1 - clamp(Math.max(cheer, wide, hang, pose.wave ?? 0, pose.lay ?? 0, high * 4, pose.sit ?? 0));
      const idle = IDLE[i][mood.pose % IDLE[i].length];
      arms.forEach((limb, k) => {
        const { side, arm, elbow } = limb;
        const swung = (k ? -1 : 1) * lag * (i ? 0.66 : 0.8) * mix(0.8, 1.15, run) * walk;
        let x = mix(swung, 0, wide) + walk * run * 0.12;
        let z = (i ? 0.2 : 0.22) + rest * (0.04 + Math.sin(beat - 0.5) * 0.02) + walk * (i ? 0.2 : 0.12) + wide * (1.15 + Math.sin(distance * 3 + k) * 0.2) + weight.skid * 0.9;
        let y = 0;
        let bent = 0.24 + walk * mix(0.25, 1.15, run) + Math.max(0, -swung) * 0.5 + wide * 0.1 - weight.skid * 0.2;
        let inward = 0.08 + walk * run * 0.1 - wide * 0.25;
        z += cheer * 2.3;
        inward -= cheer * (0.42 + Math.sin(time * 11 + k * 1.4) * 0.22);
        bent *= 1 - cheer * 0.8;
        const up = Math.max(hang, (pose.climb ?? 0) * 0.8);
        x = mix(x, -Math.PI + (pose.climb ? Math.sin(time * 9 + k * Math.PI) * 0.3 * pose.climb : 0), up);
        z = mix(z, 0.34, up);
        bent = mix(bent, (pose.climb ?? 0) * (0.5 + Math.sin(time * 9 + k * Math.PI) * 0.4), up);
        inward = mix(inward, 0, up);
        if (pose.lay) {
          x = mix(x, -1 + Math.sin(distance * 5 + k * 1.5) * 0.3, pose.lay);
          z = mix(z, 0, pose.lay);
          bent = mix(bent, 0.5 + Math.sin(distance * 5 + k * 1.5 - 0.7) * 0.34, pose.lay);
        }
        if (pose.wave && k === (i || hold.swap > 0.5 ? 0 : 1)) {
          z = mix(z, 2.35 + Math.sin(time * 11) * 0.12, pose.wave);
          inward = mix(inward, -0.3 - Math.sin(time * 11 - 0.7) * 0.55, pose.wave);
        }
        const isFree = i ? !mood.isOne || !k : k === (hold.swap > 0.5 ? 0 : 1);
        if (isFree) {
          x += mood.free[0];
          z += mood.free[1];
          y += side * mood.free[2];
          bent += mood.bend[0];
          inward += mood.bend[1];
        }
        arm.position.y = own.shoulders + hang * 0.03;
        arm.rotation.set(x, y, side * z);
        elbow.rotation.set(-bent, 0, -side * inward);
        arm.scale.y = 1 + hang * (1.3 + Math.sin(time * 4 + i) * 0.04);
        const [flopX, flopZ] = [soft(`flop${k}`, x, 150, 11) - x, soft(`fan${k}`, z, 150, 11) - z];
        flop.set(clamp(flopX * 0.9, -0.8, 0.8) - weight.skid * 0.5, 0, side * clamp(flopZ * 0.9, -0.8, 0.8));

        const asked = mood.holds[k] ?? (isFree ? mood.hold : undefined);
        const given = pose.palms?.[k] ?? (i ? undefined : hold.palms[k]);
        const held = asked && (asked[4] ?? 1) * 1.4 > (given?.[4] ?? 0) ? asked : given;
        const goal = held ?? idle[k];
        const level = held ? (held[4] ?? 1) : goal ? rest * isLoose * (1 - weight.busy) : 0;
        const palm = weight.hands[k];
        if (goal) {
          const rate = still || palm.level < 0.03 ? 999 : held ? 26 : 7;
          palm.x = glide(palm.x, goal[0] * side, seconds, rate);
          palm.y = glide(palm.y, goal[1], seconds, rate);
          palm.z = glide(palm.z, goal[2], seconds, rate);
          palm.out = glide(palm.out, goal[3], seconds, rate);
        }
        palm.level = still ? level : glide(palm.level, level, seconds, held ? 22 : 9);
        if (palm.level > 0.01) holdArm(limb, own.armLong, aim.set(palm.x, palm.y, palm.z), smooth(clamp(palm.level)), palm.out);
        let gripped = 0;
        const touch = pose.grasp?.[k];
        const taken = touch ? touch.level : 0;
        if (!i) {
          const grip = Math.max(0, hold.grip - cheer) * (1 - hang) * (k ? Math.max(hold.pair, hold.swap) : 1 - hold.swap) * (1 - clamp(asked ? palm.level : 0) * 0.999) * (1 - taken);
          if (grip > 0) {
            joint.setFromMatrixPosition(arm.matrixWorld);
            inner.set(-side, 0, 0).transformDirection(base.matrixWorld);
            reachOf.copy(graspTurn(grasp, limb, joint, hold.hands[k], hold.way, inner)).multiplyScalar(size * limb.palm);
            holdArm(limb, own.wristLong, body.worldToLocal(aim.copy(hold.hands[k]).sub(reachOf)), grip, k ? 0.6 : 0.5);
          }
          gripped = grip;
        }
        if (taken > 0) {
          if (touch.at) aim.copy(touch.at);
          else aim.set(...touch.spot).applyMatrix4(both[touch.who].body.matrixWorld);
          holdArm(limb, own.armLong, body.worldToLocal(aim), smooth(clamp(taken)), touch.out);
        }
        const easy = (0.2 + rest * Math.sin(beat * 0.7 + k * 1.3) * 0.05 + walk * mix(0.1, 0.5, run)) * (1 - Math.max(pose.wave ?? 0, wide, held ? 0.6 : 0));
        const shut = Math.max(easy, gripped * 0.86, hang * 0.92, (pose.climb ?? 0) * 0.8, cheer * (i ? 0 : 0.9), isFree || mood.holds[k] ? mood.fist : 0);
        const goalCurl = mix(shut, touch?.curl ?? 0.3, clamp(taken));
        palm.curl = still ? goalCurl : glide(palm.curl, goalCurl, seconds, 16);
        setHand(limb, size, flop, grasp, smooth(clamp(gripped)), clamp(palm.curl, 0, 1));
      });
    },
  };
}
