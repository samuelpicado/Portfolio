import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { clamp, CUES, mix, playAct, smooth, span, SPOTS } from './pair-acts.js';
import { createDresser } from './pair-body.js';
import { createEmotes } from './pair-emotes.js';
import { createHer } from './pair-her.js';
import { createHim } from './pair-him.js';
import { createMeet } from './pair-meet.js';
import { createMoods } from './pair-moods.js';
import { createNeedleHold } from './pair-needle.js';
import { createPaper } from './pair-paper.js';
import { HOLE, TURN } from './pair-sewing.js';
import { PAD } from './pair-shows.js';

const NEAR = 0.1;
const SEEN = 1.9;
const TAU = Math.PI * 2;
const TALK = { risa: 0.9, bostezo: 0, canto: 1.5, susurro: 0 };
const LINT = ['#fff3ee', '#ffd3e2', '#ff8fb8'];

export function* createPair(kit, plan, stops, { sizeOf, isWide, puffs, tracks }) {
  const root = new THREE.Group();
  const cloth = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.42, depth: 0.42, rim: 0.7, isTailored: true });
  const SIZE = isWide ? 1.02 : 0.9;
  const both = [yield* createHim(cloth)];
  yield;
  both.push(yield* createHer(cloth));
  yield;
  const paper = createPaper(kit);
  const moods = createMoods();
  const emotes = createEmotes(kit, SIZE);
  root.add(...both.map((own) => own.root), paper.root, emotes.root);

  const rests = stops.map((stop, i) => {
    const { x, z } = plan.places[i];
    if (stop.kind === 'start') return [[x - 0.28, z + 0.34], [x + 0.62, z + 0.42]];
    if (stop.kind === 'chapter') return [[x - 1.15, z - 0.75], [x + 1.15, z - 0.75]];
    if (stop.kind === 'end') return [[x - 0.62, z + 0.42], [x + 0.62, z + 0.42]];
    const half = stop.photos.length ? sizeOf(stop.photos[0])[0] / 2 : 0.85;
    return isWide ? [[x - half - 0.34, z + 0.2], [x + half + 0.34, z + 0.28]] : [[x - half + 0.24, z + 0.5], [x + half - 0.24, z + 0.56]];
  });

  const poses = both.map(() => ({}));
  const ride = {};
  const meet = createMeet(plan, poses, SIZE);
  const needle = createNeedleHold(plan, SIZE);
  const { hold } = needle;
  const lastCall = [-9, -9];
  let feel = [];
  let met = 0;
  const seen = { x: 0, z: 0, since: -9 };
  let gait = 0;
  let before = 0;
  let distance = 0;
  let wasAt;
  let strokes = 0;
  let wasLeg = 0;
  let wasPart = 0;
  let wasSeam = { hole: 0, isPulled: false, isTight: false, at: -9 };
  const noises = [];
  let now = 0;
  const noise = (who, what) => {
    noises.push({ ...what, x: poses[who].x, y: poses[who].y, z: poses[who].z });
    if (what.kind === 'say') dresser.weights[what.who ?? who].talk = now + (TALK[what.name] ?? 0.34);
  };
  const dresser = createDresser(both, { size: SIZE, plan, puffs, tracks, noise });

  function along(leg, p) {
    return (ahead, aside) => {
      const long = plan.long(leg);
      const here = plan.pathAt(leg + clamp(p + ahead / long, 0, 1));
      const lift = plan.bridgeAt(here.x, here.z);
      const off = aside * (1 - smooth(clamp(lift / 0.12)) * 0.46);
      const x = here.x + Math.cos(here.turn) * off;
      const z = here.z - Math.sin(here.turn) * off;
      return { x, z, turn: here.turn, y: plan.landAt(x) + lift };
    };
  }

  function chart(progress, time) {
    const leg = Math.min(plan.legs - 1, Math.floor(progress));
    const p = progress - leg;
    const act = plan.acts[leg];
    const near = along(leg, p);
    const isEnd = act === 'heart';
    const wait = stops[leg].kind === 'moment' && plan.isDeep(leg) ? 0.07 : 0;
    const link = feel[0]?.link ?? 0;
    const spots = [near(...SPOTS.him), near(mix(SPOTS.her[0], SPOTS.him[0] - 0.3, link), mix(SPOTS.her[1], 0.16 + 0.3 * SIZE, link))];
    spots.forEach((from, i) => {
      Object.keys(poses[i]).forEach((name) => { delete poses[i][name]; });
      Object.assign(poses[i], from, { gait: 1, pitch: 0, roll: 0, lean: 0.1 });
    });
    Object.keys(ride).forEach((name) => { delete ride[name]; });
    distance = plan.travelled(progress);
    const tilt = playAct(act, { him: poses[0], her: poses[1], ride, along: near, at: (t) => plan.pathAt(leg + clamp(t, 0, 0.9999)), p, time, distance }) ?? 0;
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
      pose.y = mix(pose.y, plan.landAt(pose.x) + (isRaised ? PAD.high - PAD.sink * meet.pressed[i] : 0), rest);
      pose.lean *= 1 - rest;
      pose.ahead = pose.turn;
    });
    return { act, p, leg, tilt, done };
  }

  function cue(leg, p) {
    if (leg === wasLeg) {
      const [low, high] = [Math.min(p, wasPart), Math.max(p, wasPart)];
      if (high - low < 0.2) (CUES[plan.acts[leg]] ?? []).forEach(([at, what]) => { if (at > low && at <= high) noise(what.who ?? 0, what); });
    }
    wasLeg = leg;
    wasPart = p;
  }

  const glance = (time) => {
    const t = (time - seen.since) / SEEN;
    return t > 0 && t < 1 ? Math.min(smooth(clamp(t / 0.16)), 1 - smooth(clamp((t - 0.72) / 0.28))) : 0;
  };

  function hearSeam({ seam, busy }, time) {
    const hole = Math.floor(seam.pierced + HOLE);
    const [isPulled, isTight] = [seam.back > 0.06, seam.back > 0.58];
    const isHeard = busy > 0.7 && gait > 0.3 && time - wasSeam.at > 0.1;
    let at = wasSeam.at;
    if (isHeard && hole > wasSeam.hole && seam.isPushing) {
      const { x, y, z } = plan.seamAt(hole);
      noise(0, { kind: 'stitch' });
      LINT.forEach((color, i) => puffs.add({ x, y: y + 0.02, z, size: 0.016 + i * 0.004, side: (i - 1) * 0.24, up: 0.34 + i * 0.1, ahead: 0.1, long: 0.4, color }));
      at = time;
    } else if (isHeard && isPulled && !wasSeam.isPulled) {
      noise(0, { kind: 'foley', list: [['yarn', { level: 0.34, rate: 1.08 }]] });
      at = time;
    } else if (isHeard && isTight && !wasSeam.isTight) {
      noise(0, { kind: 'foley', list: [['cloth', { level: 0.22, rate: 1.3 }]] });
      at = time;
    }
    wasSeam = { hole, isPulled, isTight, at };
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
      const isStomping = meet.settle({ time, seconds, still });
      meet.gather(time);
      poses.forEach((pose, i) => {
        pose.press = meet.pressed[i];
        if (raised > 0 && news.done > 0.5) {
          pose.leap = Math.max(pose.leap ?? 0, still ? 0 : Math.abs(Math.sin(time * 3.2 + i * 0.5)) * 0.22 * raised);
          pose.cheer = raised;
        }
      });
      const near = Math.min(stops.length - 1, Math.round(progress));
      const isBusy = raised > 0 || meet.pressed.some((level) => level > 0.04) || meet.lively(time) || time - seen.since < SEEN;
      const isStrolling = gait > 0.4 && poses.every((pose) => pose.rest < 0.05 && pose.gait > 0.95 && !pose.wide && !pose.sit && !pose.hang && !pose.squat && !pose.lay && !pose.cheer);
      feel = moods.move({ time, seconds, still, rest: poses.map(({ rest }) => rest), isBusy, isStrolling, stop: stops[near], at: near, act: news.act, p: news.p, haste: Math.abs(speed) });
      const wish = moods.wished();
      if (wish && !still) meet.begin(wish, time);
      meet.feel(feel, time);
      const sight = glance(time);
      if (sight > 0.3) feel.forEach((mood) => { mood.brow = Math.max(mood.brow, 0.7); });

      const passed = wasAt === undefined || Math.abs(distance - wasAt) > 3 ? 0 : Math.abs(distance - wasAt);
      const { seam, busy } = needle.move({ one: poses[0], progress, time: still ? 0 : time, run: dresser.weights[0].run, seconds, still });
      const link = feel[0].link;
      if (link > 0) {
        const [a, b] = poses;
        const swing = Math.sin(dresser.weights[0].phase) * 0.09 * dresser.weights[0].walk;
        const at = { x: (a.x + b.x) / 2 + Math.sin(a.ahead) * swing, y: (a.y + b.y) / 2 + (0.335 + Math.abs(swing) * 0.3) * SIZE, z: (a.z + b.z) / 2 + Math.cos(a.ahead) * swing };
        a.grasp = [undefined, { at, out: 0.3, level: link }];
        b.grasp = [{ at, out: 0.3, level: link }];
      }
      if (poses[1].cling) poses[1].grasp = [-1, 1].map((side) => ({ who: 0, spot: [side * 0.06, 0.4, 0.145], out: 0.6, level: poses[1].cling }));

      const isBack = speed < -0.04 && !still;
      const sewing = busy > 0.01 ? { seam, level: busy, beat: (seam.spot / TURN) * TAU } : undefined;
      both.forEach((own, i) => dresser.body(i, poses[i], feel[i], {
        time, seconds, still, look, isBack, gait, passed, sewing: i ? undefined : sewing,
        inwardSight: { turn: Math.atan2(seen.x - poses[i].x, seen.z + 0.6 - poses[i].z), level: sight },
      }));
      both.forEach((own, i) => dresser.arms(i, poses[i], feel[i], { time: still ? 0 : time, seconds, still, distance, hold }));
      wasAt = distance;
      paper.move(ride);
      emotes.move({ poses, moods: feel, time: still ? 0 : time, seconds, level: 1 - whole });
      moods.said().forEach((what) => noise(what.who, what));
      hearSeam(hold, time);
      const stroke = needle.strokeAt(time);
      if ((poses[0].row ?? 0) > 0.6 && stroke !== strokes) noise(0, { kind: 'foley', list: [['oar', { level: 0.5 }]] });
      strokes = stroke;
      const moved = Math.abs(progress - before) > 1e-5 || gait > 0.02 || meet.lively(time) || isStomping || moods.isReplying();
      before = progress;
      return { moved, noises: noises.splice(0), tilt: news.tilt, act: news.act, p: news.p, leg: news.leg };
    },

    notice({ x, z }, time) {
      moods.stir(time);
      Object.assign(seen, { x, z, since: time });
    },
    stir(time) { moods.stir(time); },

    call(who, time) {
      if (meet.isOn(time)) return undefined;
      const isTogether = time - lastCall[1 - who] < 1.5 && poses.every(({ rest }) => rest > 0.98);
      moods.calm(time);
      lastCall[who] = time;
      if (isTogether) {
        const kind = met % 2 ? 'five' : 'hug';
        met += 1;
        moods.hush();
        lastCall.fill(-9);
        meet.begin(kind, time);
        return kind;
      }
      return moods.reply(who, time) ? 'hello' : undefined;
    },
    fiveAt: meet.fiveAt,

    levels: meet.pressed,
    press: meet.press,
    rejoice(time) {
      meet.rejoice(time);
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
