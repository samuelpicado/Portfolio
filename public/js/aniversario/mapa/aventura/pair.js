import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { clamp, CUES, mix, mixTurn, playAct, smooth, span } from './pair-acts.js';
import { PAD } from './pair-shows.js';
import { createEmotes } from './pair-emotes.js';
import { cadenceOf, createFooting, ruleOf, stanceOf } from './pair-gait.js';
import { createDedal, createPliego, createScarf } from './pair-models.js';
import { createMoods } from './pair-moods.js';
import { holdArm, standLeg } from './pair-rig.js';

const NEAR = 0.1;
const STOMP = 0.3;
const PARTY = 3.4;
const FIVE = 2.3;
const ALONE = { felt: 1, paper: 2.2 };
const TAU = Math.PI * 2;
const IDLE = [
  [[undefined, undefined], [[0.205, 0.325, 0.045, 1.35], undefined], [[0.09, 0.315, 0.2, 0.9], undefined]],
  [[[0.03, 0.345, 0.225, 0.8], [0.03, 0.335, 0.215, 0.8]], [[0.15, 0.4, 0.17, 0.7], undefined], [[0.225, 0.3, 0.02, 0.5], [0.225, 0.3, 0.02, 0.5]]],
];
const TALK = { risa: 0.9, bostezo: 0, canto: 1.5, susurro: 0 };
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
const glide = (from, to, seconds, rate) => from + (to - from) * (1 - Math.exp(-seconds * rate));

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
  const weights = both.map(() => ({
    up: 0, speed: 0, y: undefined, rate: 0, brow: 0, shut: 0, gaze: [0, 0], glad: 0, mouth: 'smile', talk: -9, hasPuffed: false, springs: {}, turn: undefined, phase: 0, pace: 0, slow: 0, run: 0, going: false, busy: 0, skid: 0, hands: [0, 1].map(() => ({ x: 0, y: 0, z: 0, out: 0, level: 0 })),
  }));
  const footings = [createFooting(0), createFooting(1)];
  const seen = { x: 0, z: 0, since: -9 };
  const sighted = [0, 0];
  const facing = [1, 1];
  let gait = 0;
  let before = 0;
  let distance = 0;
  let wasAt;
  let flaps = 0;
  let wasFolded = false;
  let strokes = 0;
  let stitched = 0;
  const noises = [];
  let now = 0;
  const noise = (who, what) => {
    noises.push({ ...what, x: poses[who].x, y: poses[who].y, z: poses[who].z });
    if (what.kind === 'say') weights[what.who ?? who].talk = now + (TALK[what.name] ?? 0.34);
  };
  const [spot, way, aim, tip, hand, sole] = Array.from({ length: 6 }, () => new THREE.Vector3());
  const [flat, sloped, twist] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ')];
  const inside = new THREE.Matrix4();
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
    const hasLanded = own.rate < -1.2 && rate > -0.4 && !pose.sit && !pose.fold;
    if (hasLanded) noise(i, { kind: 'land', who: i, force: -own.rate });
    if (hasLanded) puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 7, size: 0.035 + Math.min(4, -own.rate) * 0.012, reach: 0.5 + Math.min(4, -own.rate) * 0.16 });
    own.rate = rate;
    const steps = Math.max(1, Math.ceil(seconds / 0.012));
    const [stiff, damp] = i ? [290, 11] : [215, 14];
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
    const inWater = pose.shape === 'boat' || pose.row;
    taps.forEach(({ foot, isSoft }) => {
      if (inWater || pose.fold || pose.sit || pose.hang) return;
      const { x, z } = footings[i].spots[foot];
      const [wx, wz] = [at.x + (cos * x + sin * z) * SIZE, at.z + (-sin * x + cos * z) * SIZE];
      const isOn = plan.bridgeAt(pose.x, pose.z) > 0.02;
      noise(i, { kind: 'step', who: i, force: isSoft ? 0.34 : 0.6 + moving * 0.25 + run * 0.15, isOn });
      own.speed += (i ? 0.7 : 2) * (isSoft ? 0.5 : 0.6 + run * 0.6);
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
    own.eyes.position.x = weight.gaze[0] * 0.012;
    own.eyes.position.y = own.eyeline + weight.gaze[1] * 0.008;
    own.brows.forEach((bone, k) => {
      const side = k ? 1 : -1;
      const lone = mood.quirk && k === mood.quirk - 1 ? 0.016 : 0;
      bone.position.y = own.browline + weight.brow * (weight.brow < 0 ? 0.009 : 0.02) + weight.gaze[1] * 0.004 + lone;
      bone.rotation.z = -side * weight.brow * (weight.brow < 0 ? 0.38 : 0.12);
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
      bone.scale.set(wide * (0.5 + pop * 0.5), wide * pop * (name === 'laugh' ? 1 + Math.sin(time * 15) * 0.12 : chat), wide);
    });
    const smile = Math.max(weight.glad, wanted === 'laugh' ? 0.8 : wanted === 'smile' ? 0.25 : 0);
    const plump = still ? smile : spring(weight.springs, 'plump', smile, seconds, 260, 17);
    own.cheeks.scale.set(1 + plump * 0.03, 1 + plump * 0.3, 1 + plump * 0.5);
    own.cheeks.position.y = own.blush + plump * 0.007;
  }

  function dressLegs(own, pose, i, { base: at, seconds, time, still, walk, run, tip: high, mood, tuck }) {
    const { body, legs } = own;
    const hang = pose.hang ?? 0;
    const sit = pose.sit ?? 0;
    const leap = smooth(clamp(((pose.leap ?? 0) + Math.max(0, mood.lift - 0.045)) / 0.09));
    const air = Math.max(sit, hang, leap, pose.air ?? 0);
    const airy = (side, k) => {
      const kick = Math.sin(time * 5 + k * 2.4 + i);
      if (sit > 0.01 && !hang) return { x: side * 0.1, y: own.ankle + 0.035 + (pose.row ?? 0) * 0.09 + Math.sin(time * 3.1 + k * Math.PI) * 0.012, z: 0.2 - (pose.row ?? 0) * 0.04, turn: side * 0.24, pitch: -0.4 + Math.sin(time * 3.1 + k * Math.PI) * 0.12 };
      if (hang > 0.01) return { x: side * 0.07, y: own.ankle - 0.03 + (pose.climb ?? 0) * (0.05 + Math.sin(time * 9 + k * Math.PI) * 0.05), z: kick * 0.045 - 0.02, turn: side * 0.1, pitch: 0.75 + kick * 0.12 };
      return { x: side * (0.075 + tuck * 0.02), y: own.ankle - 0.012 + tuck * 0.075 + (k ? 0 : tuck * 0.02), z: -0.03 - tuck * 0.05 + (k ? 0.03 : -0.01), turn: side * 0.12, pitch: 0.7 - tuck * 0.1 };
    };
    const foot = footings[i];
    const stance = stanceOf(i, still ? 0 : mood.pose);
    const taps = foot.move({ seconds, still, base: at, size: SIZE, phase: weights[i].phase, walk, run, air, airy, stance, tip: high });
    body.updateMatrix();
    inside.copy(body.matrix).invert();
    flat.copy(body.quaternion).invert();
    legs.forEach((leg, k) => {
      const { x, y, z, turn, pitch } = foot.spots[k];
      const [dx, dy, dz, tilt] = mood.feet[k] ?? [0, 0, 0, 0];
      sole.set(x + dx, y + dy + own.ankle * (1 - air), z + dz).applyMatrix4(inside);
      standLeg(leg, own.legLong, sole);
      leg.foot.quaternion.copy(flat).multiply(sloped.setFromEuler(twist.set(pitch + tilt, turn, 0)));
      leg.foot.scale.set(1 / body.scale.x, 1 / body.scale.y, 1 / body.scale.z);
    });
    stamp(pose, i, { taps, base: at, run, moving: walk });
  }

  function dressArms(own, pose, i, { time, seconds, still, rest, walk, run, phase, mood, soft, cheer, high }) {
    const { body, arms } = own;
    const weight = weights[i];
    const wide = pose.wide ?? 0;
    const hang = pose.hang ?? 0;
    const beat = time * 1.9 + i * 1.4;
    const lag = Math.cos(phase - 0.38);
    const isLoose = 1 - clamp(Math.max(cheer, wide, hang, pose.wave ?? 0, pose.lay ?? 0, high * 4, pose.sit ?? 0));
    const idle = IDLE[i][mood.pose % IDLE[i].length];
    arms.forEach((limb, k) => {
      const { side, arm, elbow, wrist } = limb;
      const swung = (k ? -1 : 1) * lag * (i ? 0.62 : 0.85) * mix(0.8, 1.15, run) * walk;
      let x = mix(swung, 0, wide) + walk * run * 0.12;
      let z = (i ? 0.18 : 0.24) + rest * (0.05 + Math.sin(beat - 0.5) * 0.02) + walk * (i ? 0.26 : 0.2) + wide * (1.15 + Math.sin(distance * 3 + k) * 0.2) + weight.skid * 0.9;
      let y = 0;
      let bent = 0.22 + walk * mix(0.25, 1.15, run) + Math.max(0, -swung) * 0.5 + wide * 0.1 - weight.skid * 0.2;
      let inward = 0.08 + walk * run * 0.1 - wide * 0.25;
      z += cheer * 2.3;
      inward -= cheer * (0.42 + Math.sin(time * 11 + k * 1.4) * 0.22);
      bent *= 1 - cheer * 0.8;
      const up = Math.max(hang, (pose.climb ?? 0) * 0.8);
      x = mix(x, -Math.PI + (pose.climb ? Math.sin(time * 9 + k * Math.PI) * 0.3 * pose.climb : 0), up);
      z = mix(z, 0.42, up);
      bent = mix(bent, (pose.climb ?? 0) * (0.5 + Math.sin(time * 9 + k * Math.PI) * 0.4), up);
      inward = mix(inward, 0, up);
      if (pose.lay) {
        x = mix(x, -1 + Math.sin(distance * 5 + k * 1.5) * 0.3, pose.lay);
        z = mix(z, 0, pose.lay);
        bent = mix(bent, 0.5 + Math.sin(distance * 5 + k * 1.5 - 0.7) * 0.34, pose.lay);
      }
      if (pose.wave && k === (i ? 0 : 1)) {
        z = mix(z, 2.35 + Math.sin(time * 11) * 0.12, pose.wave);
        inward = mix(inward, -0.3 - Math.sin(time * 11 - 0.7) * 0.55, pose.wave);
      }
      const isFree = i ? !mood.isOne || !k : !k;
      if (isFree) {
        x += mood.free[0];
        z += mood.free[1];
        y += side * mood.free[2];
        bent += mood.bend[0];
        inward += mood.bend[1];
      }
      arm.rotation.set(x, y, side * z);
      elbow.rotation.set(-bent, 0, -side * inward);
      arm.scale.y = 1 + hang * (1.55 + Math.sin(time * 4 + i) * 0.05);
      wrist.scale.y = 1 / arm.scale.y;
      const [flopX, flopZ] = [soft(`flop${k}`, x, 150, 11) - x, soft(`fan${k}`, z, 150, 11) - z];
      wrist.rotation.set(clamp(flopX * 0.9, -0.8, 0.8) - weight.skid * 0.5, 0, side * clamp(flopZ * 0.9 + (i ? 0.18 : 0), -0.8, 0.8));

      const held = mood.holds[k] ?? (isFree ? mood.hold : undefined);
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
      const grip = i ? 0 : Math.max(0, hold.grip - cheer) * (1 - hang) * (k ? 0.5 + Math.cos(mood.turn) * 0.5 : (1 - pose.rest * 0.999) * (1 - clamp(palm.level) * 0.999));
      if (grip > 0) holdArm(limb, own.armLong, body.worldToLocal(aim.copy(hand)), grip, 0.4);
    });
  }

  function dressPose(own, pose, i, { time, seconds, still, look, isBack }) {
    const { root: base, body, head } = own;
    const mood = feel[i];
    const weight = weights[i];
    const { springs } = weight;
    const rule = ruleOf(i);
    const soft = (name, goal, stiff, damp) => (still ? goal : spring(springs, name, goal, seconds, stiff, damp));
    const inward = i ? -1 : 1;
    const jog = pose.jog ?? 0;
    const inAct = pose.sit || pose.hang || pose.fold || pose.wide;

    const passed = wasAt === undefined || Math.abs(distance - wasAt) > 3 ? 0 : Math.abs(distance - wasAt);
    weight.pace = glide(weight.pace, jog ? 2.4 : (passed / Math.max(seconds, 0.004)) * pose.gait, seconds, 14);
    weight.slow = glide(weight.slow, weight.pace, seconds, 3.4);
    const walk = jog ? Math.min(1, jog) : clamp(pose.gait * gait) * smooth(clamp(weight.pace / 0.55));
    const rest = pose.rest * (1 - walk * 0.6);
    weight.run = glide(weight.run, smooth(clamp((weight.pace - 1.9) / 2.6)), seconds, 7);
    const { run } = weight;
    if (!still) weight.phase += Math.min(0.9, cadenceOf(i, weight.pace, run) * seconds) * Math.min(1, walk * 3);
    const phase = weight.phase;
    const thrust = still || inAct ? 0 : clamp(weight.pace - weight.slow, -3, 3);
    weight.skid = glide(weight.skid, clamp(-thrust * 0.6 - 0.25) * (inAct ? 0 : 1), seconds, 12);
    if (walk > 0.3 !== weight.going) {
      weight.going = walk > 0.3;
      if (!still && !inAct) weight.speed += weight.going ? 2.6 : 3.4;
    }
    weight.busy = still ? 0 : glide(weight.busy, mood.level, seconds, 8);

    facing[i] += ((isBack && !inAct ? -1 : 1) - facing[i]) * (1 - Math.exp(-seconds * 9));
    const heading = pose.ahead + (1 - facing[i]) * Math.PI * 0.5;
    let turn = mixTurn(heading, inward * (0.34 + mood.toward * 1.1) + look[0] * 0.16, smooth(pose.rest));
    if (pose.inward) turn = mixTurn(turn, inward * Math.PI * 0.5 * (pose.homeward && jog > 0.05 ? -1 : 1), smooth(clamp(pose.inward * 1.6)));
    turn += (pose.spin ?? 0) + mood.turn;
    const beat = still ? 0 : time * 1.9 + i * 1.4;
    const sit = pose.sit ?? 0;
    const leap = (pose.leap ?? 0) + mood.lift;
    const tip = pose.sit || pose.hang ? 0 : Math.min(leap, 0.045);
    base.position.set(pose.x + mood.aside, pose.y + leap - tip, pose.z);
    base.rotation.set(pose.pitch, turn, pose.roll);
    base.scale.setScalar(SIZE);
    const faced = weight.turn ?? turn;
    weight.turn = turn;
    const turning = clamp(Math.atan2(Math.sin(turn - faced), Math.cos(turn - faced)) / Math.max(seconds, 0.004), -9, 9);
    const drag = soft('drag', pose.fold ? 0 : turning, 70, 9);

    const sin = Math.sin(phase);
    const bounce = -Math.cos(2 * (phase - mix(0.35, 1.1, run)));
    const trail = Math.cos(phase - 0.38);
    const squat = Math.max(pose.squat ?? 0, (pose.press ?? 0) * 0.5);
    const press = squat + mood.squash + weigh(pose, i, { seconds, still });
    const lead = still ? stanceOf(i, 0).hip : soft('hip', stanceOf(i, mood.pose).hip * rest + footings[i].leaning() * 0.35 * rest, 60, 10);
    body.position.set(
      lead - sin * rule.sway * walk,
      (bounce * 0.5 + 0.5) * mix(...rule.bob, run) * walk - mix(...rule.drop, run) * walk - squat * 0.085 - Math.max(0, press - squat) * 0.022 - sit * 0.12 + tip / SIZE - weight.skid * 0.03,
      -weight.skid * 0.035,
    );
    const lean = soft('lean', pose.lean * walk * mix(0.7, 2.2, run) + thrust * (thrust < 0 ? 0.13 : 0.1), 95, 9.5);
    body.rotation.set(
      lean + squat * 0.22 + mood.body[0],
      mood.body[1] - trail * mix(0.1, 0.17, run) * walk,
      sin * rule.roll * walk + mood.body[2] - drag * mix(0.012, 0.024, walk) - lead * 0.9 * rest,
    );
    const puff = Math.sin(beat) * 0.012 * rest;
    const broad = Math.max(0.7, 1 + press * 0.055 - puff * 0.5);
    body.scale.set(broad, Math.max(0.34, 1 - press * 0.1 + puff + (bounce * 0.5) * 0.02 * walk), broad);

    const glance = still ? 0 : smooth(clamp(Math.sin(time * 0.42 + i * 2.4) * 3 - 1.7));
    const aside = clamp(Math.atan2(Math.sin(sighted[i] - base.rotation.y), Math.cos(sighted[i] - base.rotation.y)), -1.15, 1.15) * sight(time) * pose.rest;
    head.rotation.set(
      mood.head[0] + weight.speed * 0.006 - body.rotation.x * 0.72 + rest * (look[1] * 0.18 + Math.sin(beat * 0.5) * 0.03) - (pose.cheer ?? 0) * 0.25 + Math.cos(2 * (phase - mix(0.35, 1.1, run)) - 0.9) * mix(0.02, 0.045, run) * walk,
      mood.head[1] + mood.look * inward * 0.75 + aside + rest * (look[0] * 0.3 + glance * (i ? 0.75 : -0.75) * (1 - weight.busy)) - (body.rotation.y - mood.body[1]) * 0.85 + drag * 0.045,
      mood.head[2] + rest * (Math.sin(beat * 0.37 + i) * 0.05 + lead * 1.1) - (sin * rule.roll) * walk * 0.7 + Math.sin(phase - 0.8) * (i ? 0.05 : 0.026) * walk - drag * 0.02,
    );
    head.position.y = own.neck + (still ? 0 : soft('neck', -weight.speed * 0.0007, 210, 13));

    const slot = Math.floor(time * 0.62 + i * 0.5) + i * 7;
    const dart = chance(slot) * 2 - 1;
    const isDarting = !still && Math.abs(dart) > 0.42;
    const wander = isDarting ? dart * 0.8 * rest * (1 - weight.busy) : 0;
    const climb = isDarting ? (chance(slot + 3) * 2 - 1) * 0.6 * rest * (1 - weight.busy) : 0;
    const winks = time * 0.27 + i * 0.43;
    const swap = (time * 0.62 + i * 0.5) % 1;
    const blink = Math.min(shutAt(winks % 1), chance(Math.floor(winks) + i) > 0.62 ? shutAt((winks % 1) - 0.052) : 1, isDarting && Math.abs(dart) > 0.8 ? shutAt(swap * 0.5) : 1);
    const cheer = Math.max(pose.cheer ?? 0, pose.five ?? 0);
    dressFace(own, mood, weight, {
      seconds, time: still ? 0 : time, cheer, still, blink: still ? 1 : blink,
      gaze: [head.rotation.y * 1.5 + look[0] * 0.5 * rest + wander + drag * 0.12 + mood.eyes[0], climb - look[1] * 0.4 * rest - mood.head[0] * 1.2 + mood.eyes[1] - walk * 0.15],
    });

    if (mood.puff && !weight.hasPuffed) puffs.ring({ x: pose.x, y: pose.y, z: pose.z, many: 6, size: 0.04, reach: 0.6 });
    weight.hasPuffed = mood.puff;

    const at = { x: base.position.x, z: base.position.z, turn };
    const tuck = clamp(1 - Math.abs(weight.rate) / 1.9) * smooth(clamp(leap / 0.16));
    dressLegs(own, pose, i, { base: at, seconds, time: still ? 0 : time, still, walk, run, tip: (tip / 0.045) * 0.55, mood, tuck });

    base.updateMatrixWorld(true);
    dressArms(own, pose, i, { time: still ? 0 : time, seconds, still, rest, walk, run, phase, mood, soft, cheer, high: Math.max(0, leap - 0.05) });
    dressTrim(own, pose, { time, still, soft, weight, mood, walk, run, rest, phase, drag, press });
  }

  function dressTrim(own, pose, { time, still, soft, weight, mood, walk, run, rest, phase, drag, press }) {
    const wind = still ? 0 : Math.sin(time * 1.35) * 0.6 + Math.sin(time * 2.9) * 0.4;
    const drop = clamp(weight.rate, -3, 3);
    const jolt = Math.sin(phase * 2 - 0.9) * walk;
    if (own.hat) {
      const hop = soft('hop', Math.max(0, -weight.up) * 0.022 + (mood.brow > 0.85 && mood.mouth === 'oh' ? 0.03 : 0), 230, 13);
      own.hat.position.y = 0.215 + mood.hat[0] + Math.max(-0.004, hop);
      own.hat.rotation.set(-0.12 + mood.hat[1] + soft('brim', -weight.speed * 0.004 - walk * mix(0.03, 0.08, run), 130, 8), 0, 0.09 + mood.hat[2] + soft('hat', Math.sin(phase - 1.1) * 0.055 * walk - drag * 0.03, 120, 7));
      own.fringe.rotation.set(soft('fringe', -drop * 0.09 + jolt * 0.13 - walk * run * 0.2, 170, 9), 0, soft('lock', drag * 0.05 + wind * 0.03, 90, 7));
      own.bag.rotation.set(soft('bag', -walk * 0.12 + jolt * 0.2 - press * 0.05, 120, 7), 0, soft('strap', Math.max(0, drag * 0.05) + Math.abs(jolt) * 0.16 + Math.max(0, -drop) * 0.12 + 0.02, 110, 7));
      own.strand.rotation.set(soft('strand', walk * 0.6 + jolt * 0.24 - drop * 0.18 + wind * 0.04, 60, 5), 0, soft('loose', -drag * 0.12 + Math.sin(phase - 1.2) * 0.3 * walk + wind * 0.08, 50, 4.6));
      own.tassel.rotation.set(soft('tassel', -walk * 0.2 + jolt * 0.3 - drop * 0.1, 120, 7), 0, soft('swing', -drag * 0.07 + Math.sin(phase - 1) * 0.24 * walk + wind * 0.05 * rest, 90, 6));
      return;
    }
    const breeze = still ? 0 : Math.max(0, Math.sin(time * 7.3) * 0.5 + 0.5) * run * walk;
    const flare = soft('flare', clamp(Math.abs(drag) * 0.035 + Math.max(0, -drop) * 0.13 + mood.flare, 0, 0.42), 120, 9);
    own.skirt.scale.set(1 + flare, 1 - flare * 0.24, 1 + flare);
    own.skirt.rotation.set(soft('skirt', -walk * mix(0.03, 0.1, run) + jolt * 0.045, 90, 7), soft('twist', -drag * 0.05 + Math.cos(phase - 0.7) * 0.12 * walk, 80, 7), soft('sway', -drag * 0.012 + Math.sin(phase - 0.9) * 0.07 * walk + wind * 0.012, 70, 6));
    own.bow.rotation.set(soft('knot', walk * 0.16 + jolt * 0.2 - drop * 0.12, 150, 8), 0, soft('tie', Math.sin(phase - 1.2) * 0.14 * walk - drag * 0.03, 110, 7));
    own.bow.scale.x = 1 + soft('wings', jolt * 0.12 + Math.max(0, -drop) * 0.12, 160, 8);
    own.bag.rotation.set(soft('bag', -walk * 0.1 + jolt * 0.24, 110, 6), 0, soft('strap', Math.min(0, drag * 0.05) - Math.abs(jolt) * 0.18 - Math.max(0, -drop) * 0.16 - 0.02, 100, 6));
    const open = soft('cover', walk * mix(0.05, 0.3, run) + breeze * 0.2 + Math.max(0, -drop) * 0.16 + Math.max(0, drag) * 0.05 + mood.leaf, 85, 6.5);
    own.cover.rotation.y = Math.max(0, open);
    own.leaf.rotation.y = Math.max(0, open * 0.55 + (still ? 0 : Math.sin(time * 9.7) * 0.07 * run * walk));
    own.mark.rotation.set(0.24 + soft('ribbon', walk * mix(0.45, 1, run) + jolt * 0.2 - drop * 0.16, 48, 5.5), 0, soft('tail', drag * 0.2 + Math.sin(phase - 1.3) * 0.22 * walk + wind * 0.09 * rest, 42, 5));
    const perk = soft('perk', clamp(weight.brow, -0.4, 1) * 0.5 + mood.ear + (weight.talk > time ? 0.12 : 0) + Math.abs(jolt) * 0.14, 300, 13);
    own.dogEar.quaternion.setFromAxisAngle(way.set(Math.SQRT1_2, -Math.SQRT1_2, 0), -clamp(perk, -0.08, 1.35));
  }

  function sight(time) {
    const t = (time - seen.since) / 1.9;
    return t > 0 && t < 1 ? Math.min(smooth(clamp(t / 0.16)), 1 - smooth(clamp((t - 0.72) / 0.28))) : 0;
  }

  function changeShape(pose, { time, still }) {
    const t = clamp(pose.fold);
    const isFolded = t > 0.5;
    paper.body.visible = !isFolded;
    paper.skin.visible = !isFolded;
    if (isFolded !== wasFolded && !still) puffs.ring({ x: pose.x, y: pose.y + 0.3, z: pose.z, many: 6, size: 0.03, reach: 0.8, color: '#efeaff' });
    wasFolded = isFolded;
    if (!isFolded && t > 0) {
      const [crouch, press] = [bell(t / 0.24), smooth(clamp((t - 0.08) / 0.4))];
      paper.body.scale.multiply(way.set(mix(1, 0.92, press), mix(1, 0.62, press) - crouch * 0.12, mix(1, 0.07, press)));
      paper.body.position.y += press * 0.14;
      paper.body.rotation.x *= 1 - press;
      paper.body.rotation.y += press * Math.PI * 0.5;
    }
    const part = clamp((t - 0.5) * 2);
    const open = part >= 1 ? 1 : 1 + 1.9 * (part - 1) ** 3 + 0.9 * (part - 1) ** 2;
    Object.entries(paper.shapes).forEach(([name, shape]) => {
      shape.visible = isFolded && name === pose.shape;
      if (!shape.visible) return;
      shape.scale.set(Math.max(0.07, open), mix(0.7, 1, smooth(part)), mix(0.6, 1, smooth(part)));
      shape.rotation.y = (1 - smooth(part)) * -Math.PI * 0.5;
      shape.position.y = (1 - smooth(part)) * 0.14;
    });
    if (paper.shapes.crane.visible) paper.wings.forEach((wing, k) => { wing.rotation.z = (k ? 1 : -1) * (0.25 + Math.sin(time * 15) * 0.75 * part); });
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

  both.forEach((own) => {
    own.neck = own.head.position.y;
    own.eyeline = own.eyes.position.y;
  });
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
      now = time;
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
      feel = moods.move({ time, seconds, still, rest: poses.map(({ rest }) => rest), isBusy, isStrolling: gait > 0.6 && poses.every((pose) => pose.rest < 0.05 && pose.gait > 0.95 && !pose.wide && !pose.fold && !pose.sit && !pose.hang && !pose.squat && !pose.lay && !pose.cheer), stop: stops[near], at: near, act: news.act, p: news.p, haste: Math.abs(speed) });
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
      both.forEach((own, i) => dressPose(own, poses[i], i, { time, seconds, still, look, isBack }));
      wasAt = distance;
      changeShape(poses[1], { time, still });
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
