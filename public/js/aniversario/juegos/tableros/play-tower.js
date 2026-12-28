import { createPhysics } from '../../comun/block-physics.js';
import { daresOf } from './path-dares.js';
import {
  ables, begin, choose, FLOORS, freeSeats, frictionOf, HALF, HIGH, PACE, poseOf, put, restOf, take,
} from './rules-tower.js';
import {
  hasMoved, listOf, pack, unpack,
} from './tower-frames.js';
import { blockOf, hidesDare, paintTimber, setTable, TABLE, towerPieces } from './tower-props.js';
import { shuffled } from '../base/shuffle.js';
import { THREE } from '../base/table-set.js';

const WEB = 2;
const BLOCKS = FLOORS * 3;
const STEP = 1 / 60;
const BUDGET = 13;
const WIDTH = 4.7;
const SCALE = 0.4;
const BASE = -1.3;
const HEAD = 1.7;
const HEAD_UPRIGHT = 2.3;
const LOOSENED = 0.36;
const FALLEN = 0.78;
const FEW = 6;
const AWAY = 4.2;
const LOWEST = 1.43;
const HIGHEST = 0.62;
const SIDES = ['izquierda', 'centro', 'derecha'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const FRAME = 90;
const POINTING = 220;
const GLIDE = 0.12;
const nothing = () => {};

function overlap(axes, at, one, other) {
  const [dx, dy] = [at[other * 3] - at[one * 3], at[other * 3 + 1] - at[one * 3 + 1]];
  const spread = (body, x, y) => [0, 1, 2].reduce((sum, k) => sum + Math.abs(axes[body * 9 + k * 3] * x + axes[body * 9 + k * 3 + 1] * y) * HALF[k], 0);
  return [one, other].every((body) => [0, 1].every((k) => {
    const [x, y] = [axes[body * 9 + k * 3], axes[body * 9 + k * 3 + 1]];
    return Math.abs(dx * x + dy * y) < spread(one, x, y) + spread(other, x, y);
  }));
}

function play(ctx, kept) {
  const {
    stage, hands, sound, names, mode, level, settings, data, pictures, showTurn, showCard, hideCard, say, keep, seat: mine, isFar, decide, random, expect,
  } = ctx;
  const { view, world } = stage;
  const physics = createPhysics(HALF, { most: BLOCKS, radius: TABLE - 0.1 });
  const {
    at, spin, axes, speed, whirl, isOn, grip,
  } = physics;
  const past = kept?.state;
  let floors = past?.floors ?? begin();
  let side = past?.side ?? ctx.first;
  let count = past?.count ?? 0;
  let asked = past?.asked ?? 0;
  const faces = past?.faces ?? shuffled(Array(BLOCKS).keys(), random);
  const isDaring = settings.kind === 'dares' && mode !== 'solo';
  const dares = daresOf(data, ctx.isFar);
  const order = past?.order ?? shuffled(dares.keys(), random);
  const isDare = (block) => isDaring && hidesDare(faces[block]);

  if (past) grip.forEach((_, i) => { if (i < BLOCKS) physics.add(past.at.slice(i * 3, i * 3 + 3), past.spin.slice(i * 4, i * 4 + 4), past.grip[i]); });
  else {
    floors.forEach((floor, k) => floor.forEach((block, i) => {
      const pose = poseOf(k, i - 1);
      physics.add([pose.at[0] + (random() - 0.5) * 0.03, pose.at[1] + (random() - 0.5) * 0.03, pose.at[2]], pose.turn, frictionOf(random));
    }));
  }

  setTable(stage, pictures);
  const wood = stage.painting('timber', paintTimber);
  const timber = stage.keep(new THREE.MeshLambertMaterial({ map: wood }));
  const lit = stage.keep(new THREE.MeshLambertMaterial({ map: wood, emissive: '#ff2f9e', emissiveIntensity: 0.3 }));
  const blocks = faces.map((face, i) => stage.add(blockOf(stage, face, isDare(i)), timber));
  const ghostly = [0.2, 0.5].map((opacity) => stage.keep(new THREE.MeshBasicMaterial({
    color: '#e0008f', transparent: true, opacity, depthWrite: false,
  })));
  const ghosts = [0, 1, 2].map(() => {
    const ghost = stage.add(blockOf(stage, 0, false), ghostly[0], { casts: false, gets: false, order: 2 });
    ghost.visible = false;
    return ghost;
  });

  const goal = {
    turn: past?.turn ?? 0.62, tilt: 1.2, zoom: 1, mid: 0.5,
  };
  const look = { ...goal };
  const before = { at: at.slice(), spin: spin.slice() };
  let time = 0;
  let cost = 2;
  let stopLive;
  let isRunning = false;
  let current = -1;
  let dropped = 0;
  let glowing;
  let heard = 0;
  let scraped = 0;
  let worry = 0;
  let isOver = false;
  let crash;
  let tellCrash;
  let onStep = nothing;
  let glide;
  let isWatching = false;
  let feel = nothing;
  let seen = {};
  let sentAt = 0;
  const tellTurn = (some) => showTurn({ mode, isBig: true, ...some });
  const isInHand = () => current >= 0 && !isOn[current];
  const topOf = () => floors.length * HIGH;
  const headOf = () => (view.height > view.width ? HEAD_UPRIGHT : HEAD);

  function aim() {
    const full = topOf() + headOf() - BASE;
    const tall = full / look.zoom;
    const middle = clamp(look.mid * full + BASE, BASE + tall / 2, BASE + full - tall / 2);
    const wide = WIDTH / look.zoom;
    view.size = [wide, wide, middle + tall / 2];
    view.thick = tall / 2 - middle;
    view.lift = middle * view.scale;
    view.tilt = look.tilt;
    view.tilts = [look.tilt, look.tilt];
    world.rotation.z = look.turn;
    stage.refit();
  }
  const isSettled = () => Object.keys(goal).every((key) => Math.abs(goal[key] - look[key]) < 0.0008);

  function draw(part) {
    blocks.forEach((mesh, i) => {
      if (!isOn[i]) return;
      const [a, q] = [i * 3, i * 4];
      const mix = (list, old, k) => old[k] + (list[k] - old[k]) * part;
      mesh.position.set(mix(at, before.at, a), mix(at, before.at, a + 1), mix(at, before.at, a + 2));
      mesh.quaternion.set(mix(spin, before.spin, q), mix(spin, before.spin, q + 1), mix(spin, before.spin, q + 2), mix(spin, before.spin, q + 3)).normalize();
    });
  }

  function listen() {
    const now = performance.now();
    const { knocks } = physics;
    if (!knocks.length || now - heard < 26) return;
    heard = now;
    const hardest = knocks.reduce((most, some) => (some.force > most.force ? some : most));
    if (hardest.onFloor) sound.play('place', clamp(hardest.force / 14, 0.12, 0.9));
    sound.play('timber', clamp(hardest.force / 9, 0.14, 1.1));
  }

  const poseNow = () => ({ at: listOf(at, BLOCKS * 3), spin: listOf(spin, BLOCKS * 4) });
  const crashNow = () => ({ ...poseNow(), speed: listOf(speed, BLOCKS * 3), whirl: listOf(whirl, BLOCKS * 3) });
  function shift(list, lasts = GLIDE) {
    blocks.forEach((mesh, i) => {
      if (!isOn[i]) return;
      before.at.set(mesh.position.toArray(), i * 3);
      before.spin.set(mesh.quaternion.toArray(), i * 4);
    });
    list.forEach((some) => { if (isOn[some.block]) physics.put(some.block, some.at, some.spin); });
    glide = { spent: 0, lasts };
    wake();
  }
  const adopt = (pose, lasts) => shift(blocks.map((_, i) => ({ block: i, at: pose.at.slice(i * 3, i * 3 + 3), spin: pose.spin.slice(i * 4, i * 4 + 4) })), lasts);

  function begunAt() {
    return { id: Math.random().toString(36).slice(2, 7), at: at.slice(), spin: spin.slice(), moved: new Set() };
  }
  function show(more = {}) {
    if (!isFar || feel === nothing) return;
    Object.assign(seen.words, more);
    for (let i = 0; i < BLOCKS; i += 1) if (isOn[i] && !seen.moved.has(i) && hasMoved(physics, seen, i)) seen.moved.add(i);
    sentAt = performance.now();
    feel({ id: seen.id, ...seen.words, frame: pack(physics, [...seen.moved].filter((i) => isOn[i])) }, physics.isAsleep ? POINTING : undefined);
  }
  function streamNow() {
    if (feel !== nothing && !physics.isAsleep && performance.now() - sentAt > FRAME) show();
  }

  const dropOf = (block, floor) => HIGH * (floor + 0.5) - at[block * 3 + 2];
  const fallen = () => floors.flatMap((floor, k) => floor.filter((block) => block >= 0 && block !== current && isOn[block] && dropOf(block, k) > FALLEN));
  function check() {
    if (isOver || !fallen().length) return;
    isOver = true;
    physics.drop();
    onStep = nothing;
    tellCrash('crash');
  }

  function run(passed) {
    const isGliding = Boolean(glide);
    if (glide) {
      glide.spent += passed;
      draw(Math.min(1, glide.spent / glide.lasts));
      if (glide.spent >= glide.lasts) {
        glide = undefined;
        before.at.set(at);
        before.spin.set(spin);
      }
    }
    const isStill = isGliding || isWatching;
    time = isStill ? 0 : Math.min(time + passed, STEP * clamp(Math.floor(BUDGET / cost), 1, 3) + 0.001);
    while (time >= STEP) {
      const since = performance.now();
      time -= STEP;
      before.at.set(at);
      before.spin.set(spin);
      if (physics.step()) {
        cost += (performance.now() - since - cost) * 0.1;
        listen();
        check();
        onStep();
      }
    }
    if (!isStill) draw(physics.isAsleep ? 1 : time / STEP);
    streamNow();
    if (!isSettled()) {
      const part = stage.isStill ? 1 : 1 - Math.exp(-passed * 13);
      Object.keys(goal).forEach((key) => { look[key] += (goal[key] - look[key]) * part; });
      if (isSettled()) {
        Object.assign(look, goal);
        aim();
        hands.refresh();
      } else aim();
    } else if (!glide && (isWatching || physics.isAsleep)) {
      stopLive();
      isRunning = false;
    }
  }
  function wake() {
    if (isRunning) return;
    isRunning = true;
    time = 0;
    stopLive = stage.live(run);
  }

  function glow(block) {
    if (glowing === block) return;
    if (glowing !== undefined) blocks[glowing].material = timber;
    glowing = block;
    if (block !== undefined) blocks[block].material = lit;
    show({ glow: block ?? -1 });
    stage.stir();
  }

  function hit({ x, y }) {
    const strike = (px, py) => {
      const { origin, direction } = stage.rayAt(px, py);
      let least = Infinity;
      let found;
      for (let i = 0; i < BLOCKS; i += 1) {
        if (!isOn[i]) continue;
        let [near, far] = [0, Infinity];
        for (let k = 0; k < 3 && near <= far; k += 1) {
          const o = i * 9 + k * 3;
          const away = (at[i * 3] - origin.x) * axes[o] + (at[i * 3 + 1] - origin.y) * axes[o + 1] + (at[i * 3 + 2] - origin.z) * axes[o + 2];
          const along = direction.x * axes[o] + direction.y * axes[o + 1] + direction.z * axes[o + 2];
          const [one, other] = [(away - HALF[k]) / along, (away + HALF[k]) / along];
          near = Math.max(near, Math.min(one, other));
          far = Math.min(far, Math.max(one, other));
        }
        if (near <= far && near < least) [least, found] = [near, i];
      }
      return found;
    };
    return strike(x, y) ?? strike(x - 9, y) ?? strike(x + 9, y);
  }

  const directions = () => [[Math.cos(look.turn), -Math.sin(look.turn)], [-Math.sin(look.turn), -Math.cos(look.turn)]];
  function unitAt(block) {
    const [[x, y]] = directions();
    const [px, py, pz] = at.subarray(block * 3, block * 3 + 3);
    const [one, other] = [stage.project(px - x / 2, py - y / 2, pz), stage.project(px + x / 2, py + y / 2, pz)];
    return Math.max(8, Math.hypot(one.x - other.x, one.y - other.y));
  }
  const longOf = (block) => [axes[block * 9], axes[block * 9 + 1]];

  const isNear = () => goal.zoom > 1.25;
  const nearest = () => clamp((view.width / view.height) * 3.6, 2.2, 3.4);
  const settleMid = (mid) => { goal.mid = clamp(mid, 0.5 / goal.zoom, 1 - 0.5 / goal.zoom); };
  const orbit = {
    pinch(factor, middle, shift = { x: 0, y: 0 }) {
      const next = clamp(goal.zoom * factor, 1, nearest());
      const up = clamp((view.height - middle.y) / view.height, 0, 1);
      const mid = goal.mid + (up - 0.5) * (1 / goal.zoom - 1 / next);
      goal.zoom = next;
      settleMid(mid + (isNear() ? shift.y / view.height / next : 0));
      goal.turn += shift.x * 0.0085;
      if (!isNear()) goal.tilt = clamp(goal.tilt - shift.y * 0.0034, HIGHEST, LOWEST);
      wake();
    },
    start: () => ({ ...goal }),
    drag(from, now, held) {
      const [across, down] = [now.x - held.x, now.y - held.y];
      goal.turn = from.turn + across * 0.0085;
      if (isNear()) settleMid(from.mid + down / view.height / goal.zoom);
      else goal.tilt = clamp(from.tilt - down * 0.0034, HIGHEST, LOWEST);
      wake();
    },
  };

  const isClear = (block) => {
    for (let i = 0; i < BLOCKS; i += 1) {
      if (i !== block && isOn[i] && Math.abs(at[i * 3 + 2] - at[block * 3 + 2]) < 1.6 && overlap(axes, at, block, i)) return false;
    }
    return true;
  };

  function watchPull(home, tell) {
    const spot = at.subarray(current * 3, current * 3 + 3);
    const floor = floors.findIndex((some) => some.includes(current));
    dropped = 0;
    let steps = 0;
    let last = 0;
    return () => {
      steps += 1;
      const gone = Math.hypot(spot[0] - home[0], spot[1] - home[1]);
      if (Math.abs(gone - last) > 0.34 && performance.now() - scraped > 90) {
        last = gone;
        scraped = performance.now();
        sound.play('scrape', clamp(0.5 + grip[current], 0.5, 1));
      }
      dropped = dropOf(current, floor) > LOOSENED ? dropped + 1 : 0;
      if (steps % 3 === 0 && ((gone > 0.9 && isClear(current)) || gone > AWAY || dropped > 45)) tell(current);
    };
  }

  function sway(home) {
    let most = 0;
    floors.forEach((floor) => floor.forEach((block) => {
      if (block < 0 || block === current || !isOn[block]) return;
      most = Math.max(most, Math.hypot(at[block * 3] - home[block * 3], at[block * 3 + 1] - home[block * 3 + 1]));
    }));
    return most;
  }
  function fear(home) {
    const now = performance.now();
    if (now - worry < 720 || sway(home) < 0.24) return;
    worry = now;
    sound.play('thud');
    navigator.vibrate?.(14);
  }

  const labelOf = ({ level: floor, seat }) => `Piso ${floor + 1}, ${SIDES[seat + 1]}`;

  function pullByHand() {
    const free = new Map(ables(floors).map((one) => [one.block, one]));
    const homes = at.slice();
    return new Promise((resolve) => {
      let grab;
      let from;
      const tell = (block) => {
        onStep = nothing;
        physics.drop();
        glow();
        hands.end();
        resolve(block);
      };
      const start = (block) => {
        const home = [...at.subarray(block * 3, block * 3 + 3)];
        current = block;
        glow(block);
        const hold = physics.hold(block, { fastest: 6.4 });
        const watch = watchPull(home, tell);
        const { seat } = free.get(block);
        grab = { block, home, hold, long: longOf(block), seat, unit: unitAt(block), away: undefined };
        onStep = () => {
          watch();
          fear(homes);
          if (!grab || grab.away === undefined) return;
          grab.reach += STEP * 5.4;
          hold.pull += 4;
          hold.to[0] = grab.home[0] + grab.away[0] * grab.reach;
          hold.to[1] = grab.home[1] + grab.away[1] * grab.reach;
        };
        wake();
      };
      const pullTo = (now, held) => {
        const [right, near] = directions();
        const [across, down] = [(now.x - held.x) / grab.unit, (now.y - held.y) / grab.unit / Math.max(0.36, Math.cos(look.tilt))];
        const want = [right[0] * across + near[0] * down, right[1] * across + near[1] * down];
        const { long, home, hold, seat } = grab;
        const along = (want[0] * long[0] + want[1] * long[1]) * 1.25;
        const wide = [-long[1], long[0]];
        let aside = want[0] * wide[0] + want[1] * wide[1];
        const [inX, inY] = [home[0], home[1]];
        const isOutward = seat !== 0 && (wide[0] * inX + wide[1] * inY) * aside > 0;
        aside *= isOutward && Math.abs(aside) > Math.abs(along) ? 1.1 : 0.12;
        hold.to[0] = home[0] + long[0] * along + wide[0] * aside;
        hold.to[1] = home[1] + long[1] * along + wide[1] * aside;
        const gone = [at[grab.block * 3] - home[0], at[grab.block * 3 + 1] - home[1]];
        const far = Math.hypot(...gone);
        const byLength = Math.abs(gone[0] * long[0] + gone[1] * long[1]);
        if (byLength > 1.7 || far - byLength > 0.72) Object.assign(grab, { away: gone.map((value) => value / far), reach: far });
      };
      const nudge = (block) => {
        const long = longOf(block);
        const home = [...at.subarray(block * 3, block * 3 + 3)];
        current = block;
        const hold = physics.hold(block, { fastest: 2.2, pull: 240 });
        const way = long[0] * directions()[1][0] + long[1] * directions()[1][1] > 0 ? 1 : -1;
        hold.to = [home[0] + long[0] * way * 0.16, home[1] + long[1] * way * 0.16, home[2]];
        let steps = 0;
        onStep = () => {
          steps += 1;
          if (steps < 16) return;
          onStep = nothing;
          physics.drop();
          const isLoose = Math.hypot(at[block * 3] - home[0], at[block * 3 + 1] - home[1]) > 0.07;
          sound.play(isLoose ? 'scrape' : 'timber', isLoose ? 0.9 : 0.24);
          tellTurn({ who: whoNow(), note: isLoose ? 'Ese está flojo' : 'Ese está apretado' });
        };
        wake();
      };
      const letGo = () => {
        if (!grab || grab.away) return;
        physics.drop();
        onStep = watchPull(grab.home, tell);
        grab = undefined;
        glow();
        hands.refresh();
      };
      let touched;
      hands.roam({
        read: () => [...free.values()].map((one) => ({
          ...one, id: one.block, x: at[one.block * 3], y: at[one.block * 3 + 1], z: at[one.block * 3 + 2], r: 0.4, label: labelOf(one),
        })),
        pinch: orbit.pinch,
        down(now) {
          if (grab?.away) return;
          touched = hit(now);
          from = orbit.start();
          if (free.has(touched)) glow(touched);
        },
        drag(now, held) {
          if (!held.isFar || grab?.away) return;
          if (!free.has(touched)) {
            orbit.drag(from, now, held);
            return;
          }
          if (!grab) start(touched);
          pullTo(now, held);
        },
        over(now) {
          if (grab) return 'grabbing';
          const block = hit(now);
          glow(free.has(block) ? block : undefined);
          return free.has(block) ? 'grab' : 'move';
        },
        up(now, held, isLost) {
          if (grab) letGo();
          else {
            glow();
            if (isLost || held.isFar || touched === undefined) return;
            if (free.has(touched)) nudge(touched);
            else tellTurn({ who: whoNow(), note: 'Los de arriba no se sacan' });
          }
        },
        steer({ level: floor, seat, block }, [across, down]) {
          const list = [...free.values()];
          const near = list.filter((one) => (across ? one.level === floor && Math.sign(one.seat - seat) === across : Math.sign(floor - one.level) === down));
          const cost = (one) => Math.abs(one.level - floor) * 4 + Math.abs(one.seat - seat);
          return near.length ? near.reduce((best, one) => (cost(one) < cost(best) ? one : best)).block : block;
        },
        focus: ({ block }) => glow(block),
        key({ block }) {
          if (grab) return;
          start(block);
          const long = longOf(block);
          const near = directions()[1];
          const way = long[0] * near[0] + long[1] * near[1] > 0 ? 1 : -1;
          Object.assign(grab, { away: long.map((value) => value * way), reach: 0 });
        },
      });
    });
  }

  function pullByWeb() {
    const homes = at.slice();
    const refused = new Set();
    let tries = 0;
    return new Promise((resolve) => {
      const attempt = async () => {
        const one = choose(floors, physics, level, refused);
        const { block } = one;
        glow(block);
        sound.play('pick');
        await stage.wait(stage.isStill ? 200 : 620);
        if (isOver) return;
        current = block;
        const home = [...at.subarray(block * 3, block * 3 + 3)];
        const long = longOf(block);
        const [right, near] = directions();
        const lean = (long[0] * right[0] + long[1] * right[1]) * 0.8 + long[0] * near[0] + long[1] * near[1];
        const way = lean > 0 ? 1 : -1;
        const hold = physics.hold(block, { fastest: PACE[level] });
        let steps = 0;
        const watch = watchPull(home, () => {
          onStep = nothing;
          physics.drop();
          glow();
          resolve(block);
        });
        onStep = () => {
          steps += 1;
          const reach = Math.min(5, steps * STEP * PACE[level]);
          hold.to[0] = home[0] + long[0] * way * reach;
          hold.to[1] = home[1] + long[1] * way * reach;
          const gone = Math.hypot(at[block * 3] - home[0], at[block * 3 + 1] - home[1]);
          const isStuck = steps > 300 && gone < 2;
          if (steps > 200) hold.pull += 12;
          if (tries < 3 && (isStuck || (level !== 'easy' && gone < 0.9 && sway(homes) > 0.2))) {
            tries += 1;
            refused.add(block);
            onStep = nothing;
            physics.drop();
            homes.set(at);
            glow();
            attempt();
            return;
          }
          fear(homes);
          watch();
        };
        wake();
      };
      attempt();
    });
  }

  const [turner, upright] = [new THREE.Quaternion(), new THREE.Quaternion()];
  function fly(block, spot, turn, { duration = 420, arc = 0, ease } = {}) {
    const mesh = blocks[block];
    const [start, end] = [mesh.position.clone(), new THREE.Vector3(...spot)];
    const [first, last] = [mesh.quaternion.clone(), new THREE.Quaternion(...turn)];
    if (first.dot(last) < 0) last.set(-last.x, -last.y, -last.z, -last.w);
    const turning = {};
    mesh.userData.flight = turning;
    return stage.tween(duration, (part) => {
      if (mesh.userData.flight !== turning) return;
      mesh.position.lerpVectors(start, end, part);
      mesh.position.z += Math.sin(part * Math.PI) * arc;
      mesh.quaternion.slerpQuaternions(first, last, part);
    }, { ease });
  }

  function lift(block) {
    current = block;
    isOn[block] = 0;
    physics.wake();
    wake();
    floors = take(floors, block);
    sound.play('launch', 0.3);
    navigator.vibrate?.(8);
  }

  const above = (rest) => [rest.at[0], rest.at[1], rest.at[2] + 0.95];
  function restsNow() {
    return freeSeats(floors).map((seat) => ({ ...seat, rest: restOf(floors, at, spin, seat) }));
  }

  function placeIn({ level: floor, seat, rest }, isRough) {
    const loose = isRough ? 0.09 : 0.03;
    turner.set(...rest.turn).multiply(upright.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (Math.random() - 0.5) * loose));
    return {
      level: floor, seat, spot: [rest.at[0] + (Math.random() - 0.5) * loose, rest.at[1] + (Math.random() - 0.5) * loose, rest.at[2] + 0.025], turn: turner.toArray(),
    };
  }
  async function lower(block, {
    level: floor, seat, spot, turn,
  }) {
    await fly(block, spot, turn, { duration: 330 });
    physics.put(block, spot, turn);
    before.at.set(spot, block * 3);
    before.spin.set(turn, block * 4);
    isOn[block] = 1;
    floors = put(floors, block, { level: floor, seat });
    current = -1;
    sound.play('timber', 0.62);
    sound.play('place', 0.3);
    navigator.vibrate?.(10);
    physics.wake();
    wake();
  }

  function offer(block) {
    const seats = restsNow();
    const some = {
      seats,
      aimed: seats.length === 3 ? 1 : 0,
      point(i) {
        const isNew = some.aimed !== i;
        if (!seats[i]) return;
        some.aimed = i;
        ghosts.forEach((ghost, k) => { ghost.material = ghostly[Number(k === i)]; });
        if (isNew) sound.play('pick');
        fly(block, above(seats[i].rest), seats[i].rest.turn, { duration: isNew ? 170 : 460, arc: isNew ? 0 : 0.8 });
        show({ aim: i });
      },
    };
    ghosts.forEach((ghost, i) => {
      ghost.visible = i < seats.length;
      if (!ghost.visible) return;
      ghost.position.set(...seats[i].rest.at);
      ghost.quaternion.set(...seats[i].rest.turn);
      ghost.material = ghostly[Number(i === some.aimed)];
    });
    fly(block, above(seats[some.aimed].rest), seats[some.aimed].rest.turn, { duration: 520, arc: 1 });
    return some;
  }
  const hideGhosts = () => ghosts.forEach((ghost) => { ghost.visible = false; });

  function placeByHand(block) {
    const offered = offer(block);
    const { seats, point } = offered;
    const back = { ...goal };
    Object.assign(goal, { tilt: Math.min(goal.tilt, 0.98), zoom: Math.max(goal.zoom, 1.9), mid: 1 });
    wake();
    return new Promise((resolve) => {
      let from;
      let isTurning = false;
      const seatAt = ({ x, y }) => {
        const { origin, direction } = stage.rayAt(x, y);
        const part = (topOf() + 0.2 - origin.z) / direction.z;
        if (part < 0) return undefined;
        const [px, py] = [origin.x + direction.x * part, origin.y + direction.y * part];
        const away = seats.map(({ rest }) => {
          const [dx, dy] = [px - rest.at[0], py - rest.at[1]];
          const angle = Math.atan2(rest.turn[2], rest.turn[3]) * 2;
          return Math.max(0, Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)) - 1.5) + Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
        });
        const least = Math.min(...away);
        return least < 2 ? away.indexOf(least) : undefined;
      };
      const finish = async (i) => {
        hands.end();
        hideGhosts();
        if (i !== offered.aimed) {
          offered.aimed = i;
          await fly(block, above(seats[i].rest), seats[i].rest.turn, { duration: 150 });
        }
        if (isOver) return;
        stage.wait(340).then(() => {
          if (isOver) return;
          Object.assign(goal, { tilt: back.tilt, zoom: back.zoom, mid: back.mid });
          wake();
        });
        resolve(placeIn(seats[i], false));
      };
      hands.roam({
        read: () => seats.map((one, i) => ({
          id: i, x: one.rest.at[0], y: one.rest.at[1], z: one.rest.at[2], r: 0.5, label: `Poner en el piso ${one.level + 1}, ${SIDES[one.seat + 1]}`,
        })),
        pinch: orbit.pinch,
        down(now) {
          const i = seatAt(now);
          isTurning = i === undefined;
          from = orbit.start();
          if (!isTurning && i !== offered.aimed) point(i);
        },
        drag(now, held) {
          if (isTurning) {
            if (held.isFar) orbit.drag(from, now, held);
            return;
          }
          const i = seatAt(now);
          if (i !== undefined && i !== offered.aimed) point(i);
        },
        over(now) {
          const i = seatAt(now);
          if (i !== undefined && i !== offered.aimed) point(i);
          return i === undefined ? 'move' : 'pointer';
        },
        up(now, held, isLost) {
          if (!isTurning && !isLost && seatAt(now) !== undefined) finish(seatAt(now));
        },
        steer: ({ id }, [across, down]) => clamp(id + (across || down), 0, seats.length - 1),
        focus: ({ id }) => { if (id !== offered.aimed) point(id); },
        key: ({ id }) => finish(id),
      });
    });
  }

  async function placeByWeb(block) {
    const seats = restsNow();
    const one = seats[Math.floor(seats.length / 2)];
    await fly(block, above(one.rest), one.rest.turn, { duration: 760, arc: 1.2 });
    return placeIn(one, level === 'easy');
  }

  const settle = async (most) => {
    const since = performance.now();
    while (!physics.isAsleep && performance.now() - since < most) await stage.wait(60);
  };
  const whoNow = () => (mode === 'solo' && side ? WEB : side);
  const save = () => keep({
    state: {
      floors, side, count, asked, faces, order, ...poseNow(), grip: listOf(grip, BLOCKS), ...(!isFar && { turn: goal.turn }),
    },
  });

  async function act(who, label, work, watch) {
    let own;
    const value = await stage.bound(decide(who, label, async (share) => {
      seen = { ...begunAt(), words: {} };
      feel = share;
      const done = await Promise.race([work(), crash]);
      feel = nothing;
      own = done === 'crash' ? { crash: crashNow() } : done;
      return own;
    }, { watch }));
    if (value.crash && value !== own) {
      adopt(value.crash, 0.05);
      speed.set(value.crash.speed);
      whirl.set(value.crash.whirl);
    }
    return { ...value, isOwn: value === own };
  }

  function lookAround() {
    let from;
    hands.roam({
      read: () => [],
      pinch: orbit.pinch,
      down() { from = orbit.start(); },
      drag(now, held) { if (held.isFar) orbit.drag(from, now, held); },
      over: () => 'move',
      up() {},
    });
  }
  function mirrorOf({ onAim = nothing, onGrab = nothing } = {}) {
    const home = begunAt();
    let [last, heardAt, rubbed] = [home.id, 0, 0];
    return ({
      id, frame, glow: lit = -1, aim: aimed,
    }) => {
      if (isOver) return;
      const now = performance.now();
      const list = frame ? unpack(frame) : [];
      const isAgain = id !== last && last !== home.id;
      last = id;
      if (isAgain) adopt(home);
      if (lit !== (glowing ?? -1)) glow(lit < 0 ? undefined : lit);
      if (list.length) shift(list, clamp((now - heardAt) / 800, 0.1, 0.32));
      heardAt = now;
      if (lit >= 0 && list.some(({ block }) => block === lit)) {
        onGrab();
        const gone = Math.hypot(at[lit * 3] - home.at[lit * 3], at[lit * 3 + 1] - home.at[lit * 3 + 1]);
        if (Math.abs(gone - rubbed) > 0.34) {
          rubbed = gone;
          sound.play('scrape', clamp(0.5 + grip[lit], 0.5, 1));
        }
      }
      if (aimed !== undefined) onAim(aimed);
    };
  }

  async function turn() {
    const who = whoNow();
    const isAway = isFar && who !== mine;
    isWatching = isAway;
    if (isFar) save();
    const note = who === WEB ? 'Busca uno flojo' : count ? `${count} ${count === 1 ? 'bloque subido' : 'bloques subidos'}` : isAway ? 'Está eligiendo un bloque' : 'Arrastra un bloque para sacarlo';
    tellTurn({ who, note });
    say(`${who === WEB ? 'Le toca a la web.' : mode === 'solo' || who === mine ? 'Te toca.' : `Le toca a ${names[who]}.`} ${note}.`);
    if (isAway) lookAround();
    let hasTold = false;
    const pulled = await act(who, 'pull', async () => ({ block: await (who === WEB ? pullByWeb() : pullByHand()), ...(isFar && { pose: poseNow() }) }), mirrorOf({
      onGrab() {
        if (!hasTold) tellTurn({ who, note: 'Está sacando un bloque' });
        hasTold = true;
      },
    }));
    if (pulled.crash) return true;
    const { block } = pulled;
    if (!pulled.isOwn) {
      glow();
      adopt(pulled.pose);
      await stage.wait(GLIDE * 1000);
    }
    lift(block);
    let isRepeated = false;
    if (isDare(block)) {
      const top = topOf();
      tellTurn({ who, note: 'Salió un reto' });
      fly(block, [0, 0, top + 1.1], blocks[block].quaternion.toArray(), { duration: 620, arc: 1 });
      const text = dares[order[asked % order.length] % dares.length].replaceAll('{otro}', names[1 - side]).replaceAll('{yo}', names[side]);
      asked += 1;
      const title = `Reto para ${names[side]}`;
      let isAnswered = false;
      if (isAway) {
        stage.wait(900).then(() => {
          if (!isAnswered) showCard({ title, text, note: `Si ${names[side]} no lo cumple, saca otro bloque.`, buttons: [['close', 'Cerrar']] });
        });
      }
      const answer = await act(who, 'dare', async () => {
        await settle(2600);
        return {
          isDone: await showCard({
            title, text, note: 'Si no lo cumples, sacas otro bloque.', buttons: [['yes', 'Cumplido'], ['no', 'Mejor no']],
          }) === 'yes',
        };
      }, mirrorOf());
      isAnswered = true;
      if (isAway || answer.crash) hideCard();
      if (answer.crash) return true;
      isRepeated = !answer.isDone;
    }
    if (who !== WEB) tellTurn({ who, note: isAway ? 'Busca dónde ponerlo' : 'Ahora ponlo arriba' });
    const offered = isAway ? offer(block) : undefined;
    const placed = await act(who, 'put', () => (who === WEB ? placeByWeb(block) : placeByHand(block)), mirrorOf({
      onAim(i) { if (i !== offered?.aimed) offered?.point(i); },
    }));
    hideGhosts();
    if (placed.crash) return true;
    await lower(block, placed);
    const rested = await act(who, 'rest', async () => {
      await settle(3200);
      return isFar ? { pose: poseNow() } : {};
    }, mirrorOf());
    if (rested.crash) return true;
    count += 1;
    if (!isRepeated) side = 1 - side;
    if (isFar) {
      expect(side);
      adopt(rested.pose);
      physics.rest();
      hands.end();
    } else save();
    return false;
  }

  async function fall() {
    isOver = true;
    isWatching = false;
    hands.end();
    glow();
    hideGhosts();
    const who = whoNow();
    if (isInHand()) {
      const mesh = blocks[current];
      mesh.userData.flight = undefined;
      physics.put(current, mesh.position.toArray(), mesh.quaternion.toArray());
      before.at.set(mesh.position.toArray(), current * 3);
      before.spin.set(mesh.quaternion.toArray(), current * 4);
      isOn[current] = 1;
    }
    physics.wake();
    keep();
    showTurn({ mode });
    navigator.vibrate?.([40, 30, 90]);
    Object.assign(goal, { zoom: 1, mid: 0.2, tilt: Math.min(goal.tilt, 1.08) });
    wake();
    await stage.wait(1500);
    await settle(2400);
    lookAround();
    const tall = floors.filter((floor) => floor.some((block) => block >= 0)).length;
    const many = `${count} ${count === 1 ? 'bloque' : 'bloques'}`;
    if (mode === 'team') return { text: count ? `Entre los dos subieron ${many} y la torre llegó a ${tall} pisos.` : 'No llegaron a subir ningún bloque.', title: count ? '¡Se cayó!' : 'Se cayó a la primera', at: [0, 0, 1], mark: count };
    const lost = await stage.bound(decide(WEB, 'fell', async () => Math.max(1, fallen().length)));
    const some = lost === 1 ? 'cayó un bloque' : `cayeron ${lost} bloques`;
    const [whole, part] = who === WEB ? ['La web tumbó la torre', 'A la web se le'] : mode === 'solo' || side === mine ? ['Tumbaste la torre', 'Se te'] : [`${names[side]} tumbó la torre`, `A ${names[side]} se le`];
    const fault = lost < FEW ? `${part} ${some}` : whole;
    return { winner: mode === 'solo' ? Number(who !== WEB) : 1 - side, text: count ? `${fault} después de subir ${many}. La torre llegó a ${tall} pisos.` : `${fault} a la primera.`, at: [0, 0, 1] };
  }

  async function raise() {
    if (past || stage.isStill) return;
    blocks.forEach((mesh, i) => { mesh.position.z += 7 + Math.floor(i / 3) * 0.5; });
    await stage.drawn;
    await Promise.all(floors.map((floor, k) => {
      const high = blocks[floor[0]].position.z - at[floor[0] * 3 + 2];
      return stage.tween(340, (part) => floor.forEach((block) => { blocks[block].position.z = at[block * 3 + 2] + high * (1 - part); }), { delay: 80 + k * 46, ease: (part) => part * part }).then(() => sound.play('timber', 0.3 + k * 0.012));
    }));
  }

  async function game() {
    crash = new Promise((resolve) => { tellCrash = resolve; });
    if (isFar) physics.rest();
    draw(1);
    aim();
    await raise();
    wake();
    if (past && !isFar) await settle(1200);
    while (!(await turn()));
    return fall();
  }
  return game();
}

export default {
  frame: (width, height) => ({ size: [WIDTH, WIDTH, FLOORS * HIGH + (height > width ? HEAD_UPRIGHT : HEAD)], at: [0, 0] }),
  thick: -BASE,
  tilt: [1.2, 1.2],
  scene: {
    span: WIDTH * SCALE, from: [-3.1, -4, 8.6], isRound: true, isBare: true,
  },
  pieces: (stage) => towerPieces(stage),
  play,
};
