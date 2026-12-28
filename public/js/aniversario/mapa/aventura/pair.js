import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { clamp, CUES, mix, mixTurn, playAct, smooth, span } from './pair-acts.js';
import { PAD } from './pair-shows.js';
import { createEmotes } from './pair-emotes.js';
import { createDedal, createPliego, createScarf } from './pair-models.js';
import { createMoods } from './pair-moods.js';

const NEAR = 0.1;
const STOMP = 0.3;
const PARTY = 3.4;
const FIVE = 2.3;
const ALONE = { felt: 1, paper: 2.2 };
const TAU = Math.PI * 2;
const DOWN = new THREE.Vector3(0, -1, 0);
const bell = (t) => Math.sin(clamp(t) * Math.PI);

function spring(own, name, goal, seconds, stiff, damp) {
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

export function createPair(kit, plan, stops, { sizeOf, isWide, puffs, tracks }) {
  const root = new THREE.Group();
  const ink = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.42, depth: 0.42, rim: 0.7 });
  const lacquer = new THREE.MeshStandardMaterial({ color: '#ff2f92', roughness: 0.24, metalness: 0.18, envMap: kit.gold.envMap, envMapIntensity: 0.9 });
  const SIZE = isWide ? 0.98 : 0.86;
  const felt = createDedal(kit, ink, lacquer);
  const sheet = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.5, depth: 0.3, rim: 0.55, isPaper: true });
  const paper = createPliego(kit, sheet, lacquer);
  const scarf = createScarf(ink);
  const moods = createMoods();
  const emotes = createEmotes(kit, SIZE);
  root.add(felt.root, paper.root, scarf.mesh, emotes.root);
  const both = [felt, paper];

  const rests = stops.map((stop, i) => {
    const { x, z } = plan.places[i];
    if (stop.kind === 'start') return [[x - 0.28, z + 0.34], [x + 0.62, z + 0.42]];
    if (stop.kind === 'chapter') return [[x - 1.15, z - 0.75], [x + 1.15, z - 0.75]];
    if (stop.kind === 'end') return [[x - 0.62, z + 0.42], [x + 0.62, z + 0.42]];
    const half = stop.photos.length ? sizeOf(stop.photos[0])[0] / 2 : 0.85;
    return isWide ? [[x - half - 0.34, z + 0.2], [x + half + 0.34, z + 0.28]] : [[x - half + 0.24, z + 0.5], [x + half - 0.24, z + 0.56]];
  });

  const poses = both.map(() => ({}));
  const calls = both.map(() => ({ since: -9, last: 0 }));
  const five = { since: -9 };
  const pressed = [0, 0];
  const stomps = both.map(() => ({ since: -9, isOn: false }));
  let party = -9;
  let feel = [];
  const weights = both.map(() => ({ up: 0, speed: 0, y: undefined, rate: 0, step: 0, brow: 0, shut: 0, gaze: 0, hasPuffed: false, springs: {}, turn: undefined }));
  const seen = { x: 0, z: 0, since: -9 };
  const sighted = [0, 0];
  const facing = [1, 1];
  let gait = 0;
  let before = 0;
  let distance = 0;
  let flaps = 0;
  let strokes = 0;
  let stitched = 0;
  const noises = [];
  const noise = (who, what) => noises.push({ ...what, x: poses[who].x, y: poses[who].y, z: poses[who].z });
  const [spot, way, aim, tip, hand] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const [turned, wanted] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const hold = { x: 0, y: 0, z: 0, lean: 0, turn: 0, level: 0 };

  function along(leg, p) {
    return (ahead, aside) => {
      const long = plan.long(leg);
      const here = plan.pathAt(leg + clamp(p + ahead / long, 0, 1));
      const x = here.x + Math.cos(here.turn) * aside;
      const z = here.z - Math.sin(here.turn) * aside;
      return { x, z, turn: here.turn, y: plan.landAt(x) + plan.bridgeAt(here.x, here.z) };
    };
  }

  function chart(progress, time) {
    const leg = Math.min(plan.legs - 1, Math.floor(progress));
    const p = progress - leg;
    const act = plan.acts[leg];
    const near = along(leg, p);
    const isEnd = act === 'heart';
    const wait = stops[leg].kind === 'moment' && plan.isDeep(leg) ? 0.07 : 0;
    const [one, other] = [near(-0.52, 0.06), near(-0.75, 0.34)];
    [one, other].forEach((from, i) => {
      Object.keys(poses[i]).forEach((name) => { delete poses[i][name]; });
      Object.assign(poses[i], from, { gait: 1, pitch: 0, roll: 0, lean: 0.12, fold: 0 });
    });
    distance = plan.travelled(progress);
    const tilt = playAct(act, { felt: poses[0], paper: poses[1], along: near, at: (t) => plan.pathAt(leg + clamp(t, 0, 0.9999)), p, time, distance }) ?? 0;
    const calm = isEnd
      ? [1 - smooth(clamp(p / 0.05)), 1 - smooth(clamp(p / 0.05))]
      : [0, 1].map(() => Math.max(1 - smooth(clamp((p - wait) / NEAR)), smooth(clamp((p - 1 + NEAR) / NEAR))));
    const stop = !isEnd && p > 0.5 ? leg + 1 : leg;
    const done = isEnd ? smooth(span(p, 0.94, 1)) : 0;
    poses.forEach((pose, i) => {
      const [x, z] = rests[Math.min(stops.length - 1, stop)][i];
      const rest = Math.max(calm[i], done);
      pose.rest = rest;
      pose.x = mix(pose.x, x, rest);
      pose.z = mix(pose.z, z, rest);
      const isRaised = stops[Math.min(stops.length - 1, stop)].kind === 'chapter';
      pose.y = mix(pose.y, plan.landAt(pose.x) + (isRaised ? PAD.high - PAD.sink * pressed[i] : 0), rest);
      pose.lean *= 1 - rest;
      pose.ahead = pose.turn;
    });
    return { act, p, leg, tilt, done };
  }

  const base = (i) => both[i].root.rotation.y;

  function weigh(pose, i, { seconds, still, stride, isMoving }) {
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
    const inWater = pose.shape === 'boat' || pose.row;
    const hasLanded = own.rate < -1.2 && rate > -0.4 && !pose.sit && !pose.fold;
    if (hasLanded) noise(i, { kind: 'land', who: i, force: -own.rate });
    if (hasLanded) puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 7, size: 0.035 + Math.min(4, -own.rate) * 0.012, reach: 0.5 + Math.min(4, -own.rate) * 0.16 });
    own.rate = rate;
    const steps = Math.max(1, Math.ceil(seconds / 0.012));
    for (let k = 0; k < steps; k += 1) {
      own.speed += (-own.up * 240 - own.speed * 13) * (seconds / steps);
      own.up += own.speed * (seconds / steps);
    }
    own.up = clamp(own.up, -2, 2.4);
    const step = Math.floor(stride / Math.PI + 0.5);
    if (step !== own.step && isMoving > 0.3 && !inWater && !pose.wide) {
      const side = step % 2 ? 0.08 : -0.08;
      const isOn = plan.bridgeAt(pose.x, pose.z) > 0.02;
      noise(i, { kind: 'step', who: i, force: 0.6 + isMoving * 0.4, isOn });
      if (!isOn && !pose.leap && !pose.fold && !pose.sit && !pose.hang) tracks.add(i, { x: pose.x + Math.cos(pose.turn) * side + Math.sin(pose.turn) * 0.05, z: pose.z - Math.sin(pose.turn) * side + Math.cos(pose.turn) * 0.05, turn: base(i) });
      puffs.add({ x: pose.x + Math.cos(pose.turn) * side - Math.sin(pose.turn) * 0.1, y: pose.y + 0.03, z: pose.z - Math.sin(pose.turn) * side - Math.cos(pose.turn) * 0.1, size: 0.034, up: 0.16, side: -Math.sin(pose.turn) * 0.3, ahead: -Math.cos(pose.turn) * 0.3, long: 0.5 });
    }
    own.step = step;
    return own.up;
  }

  function dressFace(own, mood, weight, { seconds, time, cheer, blink, gaze }) {
    const soft = 1 - Math.exp(-seconds * 15);
    weight.brow += (mood.brow + cheer * 0.6 - weight.brow) * soft;
    weight.shut += (mood.shut - weight.shut) * soft;
    const isGlad = mood.joy || cheer > 0.55;
    own.eyes.visible = !isGlad;
    own.glad.visible = isGlad;
    own.eyes.scale.y = Math.max(0.07, blink * (1 - weight.shut * 0.93));
    weight.gaze += (clamp(gaze, -1, 1) - weight.gaze) * soft;
    own.eyes.position.x = weight.gaze * 0.011;
    own.brows.forEach((mesh, k) => {
      const side = k ? 1 : -1;
      mesh.position.y = own.browline + weight.brow * (weight.brow < 0 ? 0.009 : 0.02);
      mesh.rotation.z = -side * weight.brow * (weight.brow < 0 ? 0.38 : 0.12);
    });
    const wanted = cheer > 0.4 ? 'laugh' : mood.mouth;
    Object.entries(own.mouths).forEach(([name, mesh]) => {
      mesh.visible = name === wanted;
      if (!mesh.visible) return;
      if (name === 'oh') mesh.scale.setScalar(mood.gape);
      if (name === 'laugh') mesh.scale.y = 1 + Math.sin(time * 15) * 0.12;
    });
  }

  function swing(limb, x, y, z, target, level, body) {
    turned.setFromEuler(limb.rotation.set(x, y, z));
    if (level > 0) {
      aim.copy(target);
      body.worldToLocal(aim).sub(limb.position).normalize();
      turned.slerp(wanted.setFromUnitVectors(DOWN, aim), level);
    }
    limb.quaternion.copy(turned);
  }

  function dressPose(own, pose, i, { time, seconds, still, stride, look, isBack }) {
    const { root: base, body, head, arms, legs } = own;
    const mood = feel[i];
    const { springs } = weights[i];
    const soft = (name, goal, stiff, damp) => (still ? goal : spring(springs, name, goal, seconds, stiff, damp));
    const inward = i ? -1 : 1;
    const isMoving = clamp(pose.gait * gait);
    const rest = pose.rest * (1 - isMoving * 0.6);
    const inAct = pose.sit || pose.hang || pose.fold || pose.wide;
    facing[i] += ((isBack && !inAct ? -1 : 1) - facing[i]) * (1 - Math.exp(-seconds * 9));
    const heading = pose.ahead + (1 - facing[i]) * Math.PI * 0.5;
    const turn = mixTurn(heading, inward * (0.34 + mood.toward * 1.1) + look[0] * 0.16, smooth(pose.rest));
    const beat = still ? 0 : time * 1.9 + i * 1.4;
    const air = pose.sit ?? 0;
    const hang = pose.hang ?? 0;
    const leap = pose.leap ?? 0;
    base.position.set(pose.x + mood.aside, pose.y + leap + mood.lift, pose.z);
    base.rotation.set(pose.pitch, turn + (pose.spin ?? 0) + mood.turn, pose.roll);
    base.scale.setScalar(SIZE);
    const faced = weights[i].turn ?? turn;
    weights[i].turn = turn;
    const turning = clamp(Math.atan2(Math.sin(turn - faced), Math.cos(turn - faced)) / Math.max(seconds, 0.004), -7, 7);
    const drag = soft('drag', pose.spin || pose.fold ? 0 : turning, 70, 9);
    const [sin, cos] = [Math.sin(stride), Math.cos(stride)];
    const trail = Math.sin(stride - 0.42);
    const squat = Math.max(pose.squat ?? 0, (pose.press ?? 0) * 0.5);
    body.position.x = -sin * 0.014 * isMoving;
    body.position.y = Math.abs(cos) * 0.045 * isMoving - squat * 0.075 - air * 0.12;
    const press = squat + mood.squash + weigh(pose, i, { seconds, still, stride, isMoving });
    body.rotation.set(soft('lean', pose.lean * isMoving, 95, 8.5) + squat * 0.2 + mood.body[0], mood.body[1] + trail * 0.09 * isMoving, sin * 0.05 * isMoving + mood.body[2] - drag * 0.016);
    const puff = Math.sin(beat) * 0.012 * rest;
    const broad = Math.max(0.7, 1 + press * 0.07 - puff * 0.5);
    body.scale.set(broad, Math.max(0.34, 1 - press * 0.13 + puff), broad);
    const glance = still ? 0 : smooth(clamp(Math.sin(time * 0.42 + i * 2.4) * 3 - 1.7));
    const aside = clamp(Math.atan2(Math.sin(sighted[i] - base.rotation.y), Math.cos(sighted[i] - base.rotation.y)), -1.15, 1.15) * sight(time) * pose.rest;
    head.rotation.set(
      mood.head[0] + weights[i].speed * 0.006 - body.rotation.x * 0.7 + rest * (look[1] * 0.18 + Math.sin(beat * 0.5) * 0.03) - (pose.cheer ?? 0) * 0.25,
      mood.head[1] + mood.look * inward * 0.75 + aside + rest * (look[0] * 0.3 + glance * (i ? 0.75 : -0.75) * (1 - mood.level)) - trail * 0.07 * isMoving - drag * 0.05,
      mood.head[2] + rest * Math.sin(beat * 0.37 + i) * 0.05 + Math.sin(stride - 0.8) * 0.035 * isMoving - drag * 0.02,
    );
    const winks = time * 0.27 + i * 0.43;
    const blink = Math.min(shutAt(winks % 1), chance(Math.floor(winks) + i) > 0.62 ? shutAt((winks % 1) - 0.052) : 1);
    const dart = chance(Math.floor(time * 0.62 + i * 0.5) + i * 7) * 2 - 1;
    const wander = !still && Math.abs(dart) > 0.45 ? dart * 0.7 * rest * (1 - mood.level) : 0;
    dressFace(own, mood, weights[i], { seconds, time: still ? 0 : time, cheer: Math.max(pose.cheer ?? 0, pose.five ?? 0), gaze: head.rotation.y * 1.6 + look[0] * 0.5 * rest + wander - drag * 0.12, blink: still ? 1 : blink });
    if (own.hat) {
      own.hat.position.y = 0.215 + mood.hat[0] + Math.max(0, -weights[i].up) * 0.022;
      own.hat.rotation.z = 0.09 + mood.hat[2] + soft('hat', Math.sin(stride - 1.1) * 0.05 * isMoving + drag * 0.03, 120, 7);
      own.hat.rotation.x = -0.12 + soft('brim', -weights[i].speed * 0.004 - isMoving * 0.05, 130, 8);
    }
    if (own.mark) {
      own.mark.rotation.x = 0.24 + soft('ribbon', isMoving * (0.85 + Math.sin(stride * 2 - 0.9) * 0.2) - weights[i].rate * 0.16, 48, 5.5);
      own.mark.rotation.z = soft('sway', -drag * 0.2 + Math.sin(stride - 1.3) * 0.22 * isMoving + (still ? 0 : Math.sin(time * 1.35) * 0.07 * rest), 42, 5);
    }
    if (mood.puff && !weights[i].hasPuffed) puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 6, size: 0.04, reach: 0.6 });
    weights[i].hasPuffed = mood.puff;

    legs.forEach((limb, k) => {
      const step = (k ? 1 : -1) * sin * 0.85 * isMoving;
      limb.rotation.set(mix(step, -1.4, air) + hang * (0.18 + Math.sin(time * 5 + k * 2.4 + i) * 0.16) - squat * 0.5 * (k ? 1 : -1) - k * mood.foot * 0.8, 0, (k ? 1 : -1) * air * 0.22);
      limb.position.y = own.hipY + squat * 0.05 + Math.max(0, (k ? -1 : 1) * cos) * 0.026 * isMoving;
    });

    base.updateMatrixWorld(true);
    const wide = pose.wide ?? 0;
    const cheer = Math.max(pose.cheer ?? 0, pose.five ?? 0);
    arms.forEach((limb, k) => {
      const side = k ? 1 : -1;
      const swung = -side * trail * 0.8 * isMoving;
      let x = mix(swung, 0, wide);
      let z = side * (0.16 + rest * (0.06 + Math.sin(beat - 0.5) * 0.022) + Math.abs(Math.cos(stride - 0.42)) * 0.07 * isMoving + wide * (1.15 + Math.sin(distance * 3 + k) * 0.2) + cheer * 2.3);
      const up = Math.max(hang, (pose.climb ?? 0) * 0.8);
      x = mix(x, -Math.PI + (pose.climb ? Math.sin(time * 9 + k * Math.PI) * 0.3 * pose.climb : 0), up);
      z = mix(z, side * 0.12, up);
      if (pose.lay) {
        x = mix(x, -1.15 + Math.sin(distance * 5 + k * 1.5) * 0.35, pose.lay);
        z = mix(z, 0, pose.lay);
      }
      if (pose.wave && k === (i ? 0 : 1)) z = mix(z, side * (2.5 + Math.sin(time * 11) * 0.35), pose.wave);
      const grip = i ? 0 : Math.max(0, hold.grip - cheer) * (1 - hang) * (k ? 0.5 + Math.cos(mood.turn) * 0.5 : 1 - pose.rest * 0.999);
      const isFree = i ? !mood.isOne || !k : !k;
      if (isFree) {
        x += mood.free[0];
        z += side * mood.free[1];
      }
      swing(limb, x, isFree ? side * mood.free[2] : 0, z, hand, grip, body);
    });
  }

  function sight(time) {
    const t = (time - seen.since) / 1.9;
    return t > 0 && t < 1 ? Math.min(smooth(clamp(t / 0.16)), 1 - smooth(clamp((t - 0.72) / 0.28))) : 0;
  }

  function changeShape(pose, { time }) {
    const t = clamp(pose.fold);
    const isFolded = t > 0.5;
    paper.body.visible = !isFolded;
    const size = Math.max(0.02, smooth(Math.abs(t * 2 - 1)));
    if (!isFolded) {
      paper.body.scale.multiply(way.set(size, size ** 0.6, size));
      paper.body.rotation.y = (1 - size) * Math.PI;
    }
    Object.entries(paper.shapes).forEach(([name, shape]) => {
      shape.visible = isFolded && name === pose.shape;
      if (!shape.visible) return;
      shape.scale.setScalar(size);
      shape.rotation.y = (1 - size) * -Math.PI;
    });
    if (paper.shapes.crane.visible) paper.wings.forEach((wing, k) => { wing.rotation.z = (k ? 1 : -1) * (0.25 + Math.sin(time * 15) * 0.75); });
  }

  function react(time) {
    calls.forEach((call, i) => {
      const t = (time - call.since) / (i ? ALONE.paper : ALONE.felt);
      if (t < 0 || t > 1) return;
      const pose = poses[i];
      const calm = pose.rest;
      if (i) {
        const round = smooth(clamp((t - 0.16) / 0.68)) * TAU;
        pose.shape = 'crane';
        pose.fold = Math.max(pose.fold, Math.min(smooth(clamp(t / 0.16)), 1 - smooth(clamp((t - 0.84) / 0.16))) * calm);
        pose.leap = bell(t) ** 0.7 * 1.15 * calm;
        pose.x += Math.sin(round) * 0.42 * calm;
        pose.z += (1 - Math.cos(round)) * 0.22 * calm;
        pose.spin = round * calm;
      } else {
        pose.leap = 4 * clamp((t - 0.12) / 0.7) * (1 - clamp((t - 0.12) / 0.7)) * 0.62;
        pose.squat = bell(t / 0.14) * 0.9 + bell((t - 0.82) / 0.18) * 0.8;
        pose.spin = smooth(clamp((t - 0.14) / 0.62)) * TAU;
        pose.cheer = bell((t - 0.1) / 0.75);
      }
    });
    stomps.forEach(({ since }, i) => {
      const t = (time - since) / STOMP;
      if (t < 0 || t > 1) return;
      const pose = poses[i];
      pose.leap = Math.max(pose.leap ?? 0, 4 * t * (1 - t) * 0.36);
      pose.cheer = Math.max(pose.cheer ?? 0, bell(t) * 0.5);
    });
    const glad = (time - party) / PARTY;
    if (glad >= 0 && glad <= 1) {
      const level = Math.min(1, glad * 8, (1 - glad) * 5);
      poses.forEach((pose, i) => {
        pose.leap = Math.max(pose.leap ?? 0, Math.abs(Math.sin((time - party) * 6.6 + i * 0.5)) * 0.24 * level);
        pose.cheer = Math.max(pose.cheer ?? 0, level);
      });
    }
    const t = (time - five.since) / FIVE;
    if (t < 0 || t > 1) return;
    const [a, b] = poses;
    const center = [(a.x + b.x) / 2, Math.max(a.z, b.z) + 0.14];
    const closer = Math.min(smooth(clamp(t / 0.3)), 1 - smooth(clamp((t - 0.66) / 0.34)));
    poses.forEach((pose, i) => {
      const side = i ? 1 : -1;
      const calm = pose.rest;
      const from = pose.x;
      pose.x = mix(pose.x, center[0] + side * 0.27, closer * calm);
      pose.z = mix(pose.z, center[1], closer * calm);
      pose.y = plan.landAt(pose.x);
      pose.leap = 4 * span(t, 0.34, 0.6) * (1 - span(t, 0.34, 0.6)) * 0.4;
      pose.five = Math.min(smooth(span(t, 0.28, 0.42)), 1 - smooth(span(t, 0.6, 0.72)));
      pose.fold = 0;
      const isGoing = t < 0.3 || t > 0.66;
      pose.jog = isGoing ? Math.abs(from - center[0]) * 1.4 * bell(t < 0.3 ? t / 0.3 : (t - 0.66) / 0.34) : 0;
      pose.inward = closer * calm;
      pose.homeward = t > 0.66;
    });
  }

  both.forEach((own) => { own.hipY = own.legs[0].position.y; });
  let wasLeg = 0;
  let wasPart = 0;

  function cue(leg, p) {
    if (leg === wasLeg) {
      const [low, high] = [Math.min(p, wasPart), Math.max(p, wasPart)];
      if (high - low < 0.2) (CUES[plan.acts[leg]] ?? []).forEach(([at, what]) => { if (at > low && at <= high) noise(what.who ?? 0, what); });
    }
    wasLeg = leg;
    wasPart = p;
  }

  return {
    root,
    hold,
    poses,

    move({ progress, seconds, time, still, speed, look, raised, whole }) {
      const news = chart(progress, still ? 0 : time);
      cue(news.leg, news.p);
      const isGoing = Math.abs(speed) > 0.03 && news.p > 0.001;
      gait += ((isGoing && !still ? clamp(Math.abs(speed) * 3.2, 0.45, 1) : 0) - gait) * (1 - Math.exp(-seconds * 10));
      stomps.forEach(({ since, isOn }, i) => {
        const goal = isOn && (still || time - since > STOMP * 0.9) ? 1 : 0;
        pressed[i] = still ? goal : pressed[i] + (goal - pressed[i]) * (1 - Math.exp(-seconds * 24));
      });
      react(time);
      poses.forEach((pose, i) => {
        pose.press = pressed[i];
        if (raised > 0 && news.done > 0.5) {
          pose.leap = Math.max(pose.leap ?? 0, still ? 0 : Math.abs(Math.sin(time * 3.2 + i * 0.5)) * 0.22 * raised);
          pose.cheer = raised;
        }
      });
      const near = Math.min(stops.length - 1, Math.round(progress));
      const isBusy = raised > 0 || pressed.some((level) => level > 0.04) || time - five.since < FIVE || time - party < PARTY || time - seen.since < 1.9 || calls.some(({ since }, i) => time - since < (i ? ALONE.paper : ALONE.felt));
      feel = moods.move({ time, seconds, still, rest: poses.map(({ rest }) => rest), isBusy, stop: stops[near], at: near, act: news.act, p: news.p, haste: Math.abs(speed) });
      if (sight(time) > 0.3) feel.forEach((mood) => { mood.brow = Math.max(mood.brow, 0.7); });
      poses.forEach((pose, i) => { sighted[i] = Math.atan2(seen.x - pose.x, seen.z + 0.6 - pose.z); });
      const [one] = poses;
      const [sin, cos] = [Math.sin(one.ahead), Math.cos(one.ahead)];
      const beat = plan.sewing(progress);
      const here = plan.pathAt(progress);
      const [lance, hook, row, rest] = [one.lance ?? 0, one.hook ?? 0, one.row ?? 0, one.rest];
      const high = one.y + (one.leap ?? 0);
      const free = Math.max(lance, hook, row);
      const sew = { x: here.x, y: here.y + 0.03 + Math.sin(beat * TAU) * 0.07, z: here.z, lean: Math.PI / 2 + 0.52 + Math.cos(beat * TAU) * 0.13, turn: here.turn };
      const stand = { x: one.x + 0.3 * SIZE, y: high + 0.01, z: one.z + 0.1, lean: Math.PI + 0.06, turn: 0.7 };
      const spear = { x: one.x + sin * 0.92 + cos * 0.2, y: high + 0.62, z: one.z + cos * 0.92 - sin * 0.2, lean: Math.PI / 2 - 0.12, turn: one.ahead };
      const trolley = { x: one.x - cos * 0.5, y: high + 1.03, z: one.z + sin * 0.5, lean: Math.PI / 2, turn: one.ahead - Math.PI / 2 };
      const oar = { x: one.x + cos * 0.5 + sin * 0.2, y: high + 0.06 + Math.max(0, Math.sin(time * 2.6)) * 0.12, z: one.z - sin * 0.5 + cos * (0.2 + Math.cos(time * 2.6) * 0.16), lean: Math.PI * 0.86, turn: one.ahead + 1.2 };
      const act = hook >= lance && hook >= row ? trolley : row >= lance ? oar : spear;
      ['x', 'y', 'z', 'lean'].forEach((name) => { hold[name] = mix(mix(sew[name], act[name], free), stand[name], rest); });
      hold.turn = mixTurn(mixTurn(sew.turn, act.turn, free), stand.turn, rest);
      hold.grip = 1;
      hold.level = rest;
      const slope = hold.lean - Math.PI;
      way.set(Math.sin(hold.turn) * Math.sin(slope), Math.cos(slope), Math.cos(hold.turn) * Math.sin(slope));
      tip.set(hold.x, hold.y, hold.z);
      hand.copy(tip).addScaledVector(way, mix(mix(0.6, 0.72, free), 0.42, rest));

      const isBack = speed < -0.04 && !still;
      both.forEach((own, i) => {
        const pose = poses[i];
        const jog = pose.jog ?? 0;
        const kept = gait;
        if (jog) gait = Math.min(1, jog);
        const stride = jog ? time * 13 + i : distance * 4.7 + i * 1.3;
        dressPose(own, pose, i, { time, seconds, still, stride, look, isBack });
        gait = kept;
        if (pose.inward) {
          own.root.rotation.y = mixTurn(own.root.rotation.y, (i ? -1 : 1) * Math.PI * 0.5 * (pose.homeward && jog > 0.05 ? -1 : 1), smooth(clamp(pose.inward * 1.6)));
          own.root.updateMatrixWorld(true);
        }
      });
      changeShape(poses[1], { time });
      emotes.move({ poses, moods: feel, time: still ? 0 : time, seconds, level: 1 - whole });
      spot.set(-0.03, 0.56, -0.13).applyMatrix4(felt.body.matrixWorld);
      scarf.move({ from: spot, turn: felt.root.rotation.y, seconds: Math.min(seconds, 0.034), time, floor: plan.landAt(one.x), size: SIZE });
      moods.said().forEach((what) => noise(what.who, what));
      const [stroke, flap, stitch] = [Math.floor((time * 2.6) / TAU), Math.floor((time * 15) / (TAU * 1.5)), Math.floor(beat + 0.25)];
      if (row > 0.6 && stroke !== strokes) noise(0, { kind: 'foley', list: [['oar', { level: 0.5 }]] });
      if (paper.shapes.crane.visible && flap !== flaps) noise(1, { kind: 'foley', list: [['paper-flap', { level: 0.5 }]] });
      if (stitch !== stitched && gait > 0.3 && free < 0.1 && rest < 0.3) noise(0, { kind: 'stitch' });
      [strokes, flaps, stitched] = [stroke, flap, stitch];
      const moved = Math.abs(progress - before) > 1e-5 || gait > 0.02 || time - five.since < FIVE || time - party < PARTY || stomps.some(({ since }) => time - since < 1) || calls.some(({ since }, i) => time - since < (i ? ALONE.paper : ALONE.felt));
      before = progress;
      return { moved, noises: noises.splice(0), tilt: news.tilt, act: news.act, p: news.p, leg: news.leg };
    },

    notice({ x, z }, time) {
      moods.stir(time);
      Object.assign(seen, { x, z, since: time });
    },
    stir(time) { moods.stir(time); },

    call(who, time) {
      const [mine, others] = [calls[who], calls[1 - who]];
      moods.calm(time);
      if (time - five.since < FIVE) return undefined;
      const isTogether = time - others.last < 1.5 && poses.every(({ rest }) => rest > 0.98);
      mine.last = time;
      if (isTogether) {
        five.since = time;
        calls.forEach((call) => { call.since = -9; call.last = -9; });
        return 'five';
      }
      if (time - mine.since < (who ? ALONE.paper : ALONE.felt)) return undefined;
      mine.since = time;
      noise(who, { kind: 'say', who, name: 'hola', level: 1.1 });
      noise(who, { kind: 'foley', list: [who ? ['paper-fold', { level: 0.7 }] : ['cloth', { level: 0.5, late: 0.08 }]] });
      return who ? 'paper' : 'felt';
    },
    fiveAt: FIVE * 0.46,

    levels: pressed,
    press(who, isOn, time) {
      const own = stomps[who];
      if (isOn && !own.isOn) own.since = time;
      own.isOn = isOn;
    },
    rejoice(time) {
      party = time;
      [0, 1].forEach((who) => noise(who, { kind: 'say', who, name: 'risa', level: 1 }));
    },

    boxOf(who, project) {
      const { x, y, z, leap = 0 } = poses[who];
      const tall = 1.08 * SIZE;
      const [low, high] = [project(x, y + leap, z), project(x, y + leap + tall, z)];
      const height = low[1] - high[1];
      return { left: (low[0] + high[0]) / 2 - height * 0.32, top: high[1], width: height * 0.64, height, rest: poses[who].rest };
    },

    middle() { return [(poses[0].x + poses[1].x) / 2, poses[0].y, Math.max(poses[0].z, poses[1].z)]; },
  };
}
