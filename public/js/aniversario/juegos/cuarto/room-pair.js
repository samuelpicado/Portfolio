import { THREE } from '../base/table-set.js';
import { once } from '../base/model-parts.js';
import { heartOf } from '../base/model-trinkets.js';
import { DOOR, originOf, sideOf, SIZES } from './room-themes.js';
import { clamp, smooth, wrap } from '../base/model-kit.js';

const SIZE = 1.46;
const SPEED = 2.5;
const LONG = 6;
const HELD = 0.56;
const VIEW = -0.62;
const MEET = [2, -0.58];
const ENTER = [0.3, -0.62];
const HEARTS = 16;
const PINKS = ['#f47f6a', '#f8cca5', '#fce8d6', '#ff7d6e'];
const nothing = () => {};

const blank = () => ({
  head: [0, 0, 0], body: [0, 0, 0], free: [0, 0, 0], hair: [0, 0, 0], bend: [0, 0], eyes: [0, 0], feet: [], holds: [], hold: undefined, lift: 0, squash: 0, crouch: 0, turn: 0, toward: 0, aside: 0, brow: 0, shut: 0, gape: 1, flare: 0, perk: 0, link: 0, fist: 0, look: 0, level: 0, quirk: 0, pose: 0, joy: false, isOne: false, puff: false, mouth: 'smile', emote: undefined,
});

export const viewOf = (stage, room) => {
  const { scale, width, height } = stage.view;
  const side = sideOf(room);
  const isUpright = height > width;
  const at = [originOf(room) + side * (isUpright ? 1.98 : 2.2), -0.42];
  const [low, high] = [-0.02, isUpright ? 2.5 : 2.42];
  return {
    size: isUpright ? [1.9, 1.5, high] : [2.9, 1.3, high], at, thick: -low, tilts: isUpright ? [1.14, 1.14] : [1.2, 1.2], turn: VIEW * side, center: [at[0] * scale, at[1] * scale, 1.2 * scale],
  };
};

export const stageOf = (stage, room) => {
  const side = sideOf(room);
  const { tilts: [tilt] } = viewOf(stage, room);
  return { at: [side * MEET[0], MEET[1], 0], turn: VIEW * side, focus: { at: [-side * 0.15, 0, 1.02], size: [1.65, 1.9], tilt } };
};

export async function createCouple(kit, { hear, inTurns }) {
  const { stage } = kit;
  const [{ createHim }, { createHer }, { createDresser }, { createMeet }, { perform }, { HUG }, { crafted }] = await Promise.all([
    import('../../mapa/aventura/pair-him.js'), import('../../mapa/aventura/pair-her.js'), import('../../mapa/aventura/pair-body.js'), import('../../mapa/aventura/pair-meet.js'), import('../../mapa/aventura/pair-moods.js'), import('../../mapa/aventura/pair-gestures.js'), import('../../mapa/aventura/craft.js'),
  ]);
  const material = stage.keep(crafted(new THREE.MeshLambertMaterial({ vertexColors: true }), { size: 0.42, depth: 0.42, rim: 0.7, isTailored: true }));
  const both = [];
  for (const create of [createHim, createHer]) {
    const steps = create(material);
    let made;
    await inTurns(function* build() { made = yield* steps; });
    both.push(made);
  }
  const frame = new THREE.Group();
  const stand = new THREE.Group();
  stand.rotation.x = Math.PI / 2;
  stand.add(...both.map(({ root }) => root));
  frame.add(stand);
  frame.visible = false;
  stage.world.add(frame);

  const poses = both.map(() => ({}));
  const plan = { landAt: () => 0, bridgeAt: () => 0 };
  const meet = createMeet(plan, poses, SIZE);
  const noise = (who, { kind, force = 0.6, list }) => {
    if (kind === 'step') hear('wood-knock', 0.16 + force * 0.16, who ? 1.5 : 1.2);
    if (kind === 'land') hear('wood-low', 0.3, 1.2);
    if (kind === 'foley') list.forEach(([name, options]) => hear(name, options?.level, options?.rate));
  };
  const dresser = createDresser(both, { size: SIZE, plan, puffs: { add: nothing, ring: nothing }, tracks: { add: nothing }, noise });
  const hold = { palms: [], grip: 0, swap: 0, pair: 0, hands: [new THREE.Vector3(), new THREE.Vector3()], way: new THREE.Vector3(0, 1, 0) };
  const spots = [{}, {}];
  const hearts = PINKS.map((color) => stage.keep(new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.22, shininess: 80 })));
  const rising = Array.from({ length: HEARTS }, (_, i) => {
    const mesh = stage.add(once('hug heart', () => heartOf(0.16, 0.02).clone()), hearts[i % PINKS.length], { parent: frame, casts: false });
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.setScalar(0.001);
    return { mesh, since: -9, x: 0, y: 0, spin: 0, long: 2 };
  });

  let clock = 0;
  let begun;
  let hugged;
  let isReady = false;
  let sent = 0;
  const toLocal = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const local = (x, y) => {
    point.set(x, y, 0).applyMatrix4(toLocal);
    return [point.x, -point.y];
  };

  function advance(seconds, still) {
    const host = begun.room;
    const guest = 1 - host;
    const moods = [blank(), blank()];
    const moved = [0, 0];
    const since = clock - begun.at;
    const { path } = begun;
    const walked = Math.max(0, since - begun.wait) * SPEED;
    let left = walked;
    let leg = 0;
    while (leg < path.length - 2 && left > path[leg].long) {
      left -= path[leg].long;
      leg += 1;
    }
    const part = Math.min(1, left / path[leg].long);
    const [from, to] = [path[leg].at, path[leg + 1].at];
    const isThere = leg === path.length - 2 && part >= 1;
    const spot = spots[guest];
    const next = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
    moved[guest] = Math.hypot(next[0] - (spot.x ?? next[0]), next[1] - (spot.z ?? next[1]));
    [spot.x, spot.z] = next;
    const heading = Math.atan2(to[0] - from[0], to[1] - from[1]);
    spot.ahead = spot.ahead === undefined ? heading : spot.ahead + wrap(heading - spot.ahead) * (1 - Math.exp(-seconds * 11));
    spot.rest = clamp((spot.rest ?? 0) + (isThere ? seconds * 5 : 0));
    if (isThere && hugged === undefined) hugged = clock;
    const { home, enter, run } = begun;
    const come = begun.isStill ? 1 : Math.min(1, (since * SPEED) / run);
    const own = spots[host];
    const place = enter.map((value, i) => value + (home[i] - value) * come);
    const aim = come < 1 ? Math.atan2(home[0] - enter[0], home[1] - enter[1]) : Math.atan2(from[0] - home[0], from[1] - home[1]);
    moved[host] = Math.hypot(place[0] - (own.x ?? place[0]), place[1] - (own.z ?? place[1]));
    Object.assign(own, {
      x: place[0], z: place[1], ahead: own.ahead === undefined ? aim : own.ahead + wrap(aim - own.ahead) * (1 - Math.exp(-seconds * 11)), rest: begun.isStill ? 1 : clamp((own.rest ?? 0) + (come < 1 ? 0 : seconds * 6)),
    });
    const cheered = since - (begun.isStill ? 0.35 : run / SPEED + 0.12);
    const glad = clamp(cheered * 3) * (hugged === undefined ? 1 : 1 - clamp((clock - hugged) * 4));
    poses.forEach((pose, i) => {
      const { x, z, ahead, rest } = spots[i];
      Object.keys(pose).forEach((name) => { delete pose[name]; });
      Object.assign(pose, { x, y: 0, z, ahead, rest, gait: 1 - rest, pitch: 0, roll: 0, lean: 0.12 });
    });
    const waiting = poses[host];
    waiting.cheer = glad * 0.86;
    waiting.leap = still ? 0 : Math.abs(Math.sin(cheered * 6.4)) * 0.16 * glad;
    waiting.inward = 1;
    waiting.facing = 0.9;
    Object.assign(moods[host], { mouth: cheered < 0.15 ? 'oh' : 'laugh', brow: 0.9, joy: cheered > 0.55 });
    Object.assign(moods[guest], { mouth: 'laugh', brow: 0.8 });
    poses[guest].wave = hugged === undefined ? smooth(clamp((since - begun.wait) * 4)) * 0.9 * (1 - smooth(clamp((walked - begun.long + 0.9) * 2))) : 0;
    if (hugged !== undefined) {
      const passed = (clock - hugged) / LONG;
      const t = Math.min(HELD, passed);
      meet.begin('hug', 0);
      meet.gather(t * LONG);
      moods.forEach((mood, who) => {
        perform(mood, HUG, t, clock, who);
        mood.level = 1;
      });
      if (!isReady && passed > 0.2) {
        isReady = true;
        begun.done();
      }
    }
    both.forEach((own, i) => dresser.body(i, poses[i], moods[i], {
      time: clock, seconds, still, look: [0, 0], isBack: false, gait: 1, passed: moved[i], sewing: undefined, inwardSight: { turn: 0, level: 0 },
    }));
    both.forEach((own, i) => dresser.arms(i, poses[i], moods[i], { time: clock, seconds, still, distance: clock, hold }));
  }

  function float(seconds) {
    if (hugged !== undefined && clock - hugged > 0.9 && clock - sent > 0.34) {
      const own = rising.find(({ since }) => clock - since > 2.6);
      if (own) {
        sent = clock;
        Object.assign(own, { since: clock, x: (Math.random() - 0.5) * 0.7, y: 0.1 - Math.random() * 0.3, spin: (Math.random() - 0.5) * 1.6, long: 2 + Math.random() * 0.6 });
      }
    }
    rising.forEach((own) => {
      const t = (clock - own.since) / own.long;
      if (t < 0 || t > 1) {
        own.mesh.scale.setScalar(0.001);
        return;
      }
      own.mesh.position.set(own.x + Math.sin(t * 7 + own.spin * 3) * 0.08, own.y, 1.36 + t * 1.15);
      own.mesh.rotation.y = Math.sin(t * 6 + own.spin) * 0.6;
      own.mesh.scale.setScalar(Math.max(0.001, Math.min(1, t * 7) * (1 - smooth(clamp((t - 0.7) / 0.3))) * (0.7 + Math.abs(own.spin) * 0.4)));
    });
    return seconds;
  }

  return {
    frame,
    start({ room, still = false, wait = 0.55 }) {
      const side = sideOf(room);
      const [x, y] = [originOf(room) + side * MEET[0], MEET[1]];
      frame.position.set(x, y, 0);
      frame.rotation.z = VIEW * side;
      frame.updateMatrix();
      toLocal.copy(frame.matrix).invert();
      const wall = originOf(room) + side * (SIZES.wide / 2);
      const way = room ? -1 : 1;
      const stops = [[wall + side * 1.05, DOOR.at + 0.1], [wall + side * 0.05, DOOR.at], [wall - side * 0.5, DOOR.at - 0.22]].map(([px, py]) => local(px, py));
      stops.push([way * 0.56, 0]);
      const path = stops.map((at, i) => ({ at, long: i < stops.length - 1 ? Math.hypot(stops[i + 1][0] - at[0], stops[i + 1][1] - at[1]) : 0 }));
      const home = [-way * 0.56, 0];
      const enter = local(originOf(room) + side * ENTER[0], ENTER[1]);
      frame.visible = true;
      return new Promise((done) => {
        begun = { room, at: clock, wait, path, long: path.reduce((sum, { long }) => sum + long, 0), home, enter, run: Math.hypot(home[0] - enter[0], home[1] - enter[1]), isStill: still, done };
        if (still) {
          Object.assign(spots[1 - room], { x: way * 0.56, z: 0, ahead: 0, rest: 1 });
          begun.wait = -20;
          hugged = clock - LONG * 0.4;
        }
        advance(0.016, true);
      });
    },
    move(passed, still = false) {
      if (!begun) return;
      const seconds = Math.min(0.05, passed);
      clock += seconds;
      advance(Math.max(0.001, seconds), still);
      float(seconds);
    },
    say(name) { hear(name, 0.7); },
  };
}
