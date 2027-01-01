import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { PLACE } from '../lugares/places.js';
import { crafted } from './craft.js';
import { clamp, CUES, mix, smooth } from './pair-acts.js';
import { createDresser } from './pair-body.js';
import { createCards } from './pair-cards.js';
import { createEmotes } from './pair-emotes.js';
import { createHer } from './pair-her.js';
import { createHim } from './pair-him.js';
import { createMeet } from './pair-meet.js';
import { createMoods } from './pair-moods.js';
import { createNeedleHold } from './pair-needle.js';
import { createPaper } from './pair-paper.js';
import { createRoute, sizeFor } from './pair-route.js';
import { HOLE, TURN } from './pair-sewing.js';
import { PAD } from './pair-shows.js';
import { pushOut } from './room.js';

const SEEN = 1.9;
const SHEET = 0.09;
const GIRTH = 0.27;
const TAU = Math.PI * 2;
const TALK = { risa: 0.9, bostezo: 0, canto: 1.5, susurro: 0 };
const LINT = ['#fff3ee', '#ffd3e2', '#ff8fb8'];

export function* createPair(kit, plan, stops, { isWide, puffs, tracks }) {
  const root = new THREE.Group();
  const cloth = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.42, depth: 0.42, rim: 0.7, isTailored: true });
  const SIZE = sizeFor(isWide);
  const both = [yield* createHim(cloth)];
  yield;
  both.push(yield* createHer(cloth));
  yield;
  const paper = createPaper(kit);
  const moods = createMoods();
  const emotes = createEmotes(kit, SIZE);
  root.add(...both.map((own) => own.root), paper.root, emotes.root);

  const poses = both.map(() => ({}));
  const cards = createCards(plan);
  const spot = new THREE.Vector3();
  const ride = {};
  const walk = createRoute(plan, stops, SIZE);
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

  function chart(progress, time) {
    distance = plan.travelled(progress);
    const news = walk(progress, { time, distance, link: feel[0]?.link ?? 0 }, poses, ride);
    cards.tall(progress).forEach((card) => poses.forEach((pose) => {
      pushOut(card, spot.copy(pose), GIRTH * SIZE);
      pose.x = mix(pose.x, spot.x, card.firm);
      pose.z = mix(pose.z, spot.z, card.firm);
    }));
    [...plan.prints, ...cards.flat(progress)].forEach(({ x, z, lean, half: [broad, tall] }) => poses.forEach((pose) => {
      const [dx, dz] = [pose.x - x, pose.z - z];
      if (Math.hypot(dx, dz) > broad + tall) return;
      const [a, b] = [dx * Math.cos(lean) - dz * Math.sin(lean), dx * Math.sin(lean) + dz * Math.cos(lean)];
      const out = Math.max(Math.abs(a) - broad, Math.abs(b) - tall);
      if (pose.y - plan.landAt(pose.x) < SHEET) pose.y = Math.max(pose.y, plan.landAt(pose.x) + SHEET * (1 - smooth(clamp((out - 0.14) / 0.2))));
    }));
    if (stops[news.stop].kind === 'chapter') poses.forEach((pose, i) => { pose.y += (PAD.high - PAD.sink * meet.pressed[i]) * pose.rest; });
    return news;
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
    ride,

    move({ progress, seconds, time, still, speed, look, raised, whole }) {
      now = time;
      const news = chart(progress, still ? 0 : time);
      cue(news.leg, news.p);
      const isGoing = Math.abs(speed) > 0.03 && news.p > 0.001;
      gait += ((isGoing && !still ? clamp(Math.abs(speed) * 3.2, 0.45, 1) : 0) - gait) * (1 - Math.exp(-seconds * 10));
      const isStomping = meet.settle({ time, seconds, still });
      const near = Math.min(stops.length - 1, Math.round(progress));
      meet.gather(time, stops[near].kind === 'place' ? PLACE.share : undefined);
      poses.forEach((pose, i) => {
        pose.press = meet.pressed[i];
        if (raised > 0 && news.done > 0.5) {
          pose.leap = Math.max(pose.leap ?? 0, still ? 0 : Math.abs(Math.sin(time * 3.2 + i * 0.5)) * 0.22 * raised);
          pose.cheer = raised;
        }
      });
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

    stuff() {
      const [{ x, z, wide = 0 }] = poses;
      return [
        ...plan.gates.filter(({ at, reach }) => Math.abs(wasLeg + wasPart - at) < reach),
        ...(ride.grown > 0 && ride.y - plan.landAt(ride.x) < 1.2 ? [{ x: ride.x, z: ride.z, wide: 0.9 }] : []),
        ...(wide > 0 ? [{ x, z, wide: 0.7 }] : []),
      ];
    },
    middle() { return [(poses[0].x + poses[1].x) / 2, poses[0].y, Math.max(poses[0].z, poses[1].z)]; },
  };
}
