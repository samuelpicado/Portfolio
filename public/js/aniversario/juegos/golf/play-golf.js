import { inTurns } from '../base/model-parts.js';
import { back, clamp, createKit, smooth } from '../base/model-kit.js';
import { neat, reach } from '../base/steady.js';
import { THREE } from '../base/table-set.js';
import { createSpray } from '../base/table-spray.js';
import { BEAT, strike } from './golf-ball.js';
import { createCourse, readyScenes } from './golf-course.js';
import {
  BALL, CUP, edgeOf, isInside,
} from './golf-ground.js';
import { HOLES } from './golf-holes.js';
import { hitOf, OBSTACLES } from './golf-sounds.js';
import {
  createBall, createGuide, createPutter, createTrail,
} from './golf-tools.js';
import {
  ballOf, begin, callOf, hit, holeOf, isFinished, LIMIT, nextHole, parOf, pickHoles, relative, tee, totalOf,
} from './rules-golf.js';

const SUN = [-2.6, -2.2, 9.2];
const SHORTEST = 14;
const LONGEST = 168;
const SWING = 0.5;
const LIFTED = 0.115;
const AWAY = 0.62;
const TICK = Math.PI / 90;
const MOVES = 1500;
const BREATH = 12;
const VEIL = 260;
const ROLLS = [['roll-felt', 0.26], ['roll-rail', 0.2]];
const NOISES = ['roll-felt', 'roll-rail', 'putt', 'brick', 'hole', 'boing', 'pipe', 'toot', 'glass-tap', 'splash', 'step-sand', 'wood-knock', 'bead', 'cloth', 'leaf'];
const nothing = () => {};
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

let waiting;
function takeHoles(map, count, random, isRehearsal) {
  const isReady = waiting?.map === map && waiting.count === count && !isRehearsal;
  const holes = isReady ? waiting.holes : pickHoles(map, count, random);
  waiting = isRehearsal ? { map, count, holes } : undefined;
  return holes;
}

function cardOf(state, names, isLast) {
  const table = document.createElement('div');
  table.className = 'golf-card';
  const rows = state.mode === 'versus' ? [0, 1] : [0];
  const width = state.holes.length > 6 ? 6 : state.holes.length;
  const line = (label, cells, name) => {
    const row = document.createElement('tr');
    row.className = name;
    const head = document.createElement('th');
    head.scope = 'row';
    head.textContent = label;
    row.append(head, ...cells.map(([text, kind = '']) => {
      const cell = document.createElement(name === 'is-head' ? 'th' : 'td');
      if (name === 'is-head') cell.scope = 'col';
      cell.className = kind;
      cell.textContent = text;
      return cell;
    }));
    return row;
  };
  for (let from = 0; from < state.holes.length; from += width) {
    const part = state.holes.slice(from, from + width);
    const block = document.createElement('table');
    block.append(line('Hoyo', part.map((_, i) => [from + i + 1, from + i === state.at && !isLast ? 'is-now' : '']), 'is-head'));
    block.append(line('Par', part.map((hole) => [HOLES[hole].par]), 'is-par'));
    rows.forEach((who) => block.append(line(names[who], part.map((hole, i) => {
      const shots = state.card[who][from + i];
      if (shots === undefined) return ['', ''];
      const away = shots - HOLES[hole].par;
      return [shots, shots === 1 ? 'is-ace' : away < 0 ? 'is-under' : away > 0 ? 'is-over' : ''];
    }), `is-player is-${who}`)));
    table.append(block);
  }
  const sums = document.createElement('p');
  sums.className = 'golf-sums';
  const played = state.card[0].length;
  sums.append(...rows.map((who) => {
    const item = document.createElement('span');
    item.className = `is-${who}`;
    const total = totalOf(state, who);
    const strong = document.createElement('strong');
    strong.textContent = plural(total, 'golpe', 'golpes');
    item.append(`${names[who]}: `, strong, played ? `, ${relative(total - parOf(state, played)).toLowerCase()}` : '');
    return item;
  }));
  table.append(sums);
  return table;
}

async function play(ctx, kept) {
  const {
    stage, hands, sound, mode, say, showTurn, showCard, setBar, press, keep, reducedMotion, isRehearsal, isUpright, isFar, seat: mine, names, first, settings, coatsOf, cheer, spotOf, decide, random, expect,
  } = ctx;
  const map = settings?.map ?? 'garden';
  const count = Number(settings?.holes ?? 6);
  const isLong = settings?.guide !== 'short';
  let state = kept?.state ?? begin({ mode, holes: takeHoles(map, count, random, isRehearsal), first });
  const hear = isRehearsal ? nothing : (name, loud = 0.5, rate, late) => sound.foley([[name, { level: loud, rate, late }]]);
  const rosters = mode === 'versus' ? names : [mode === 'team' ? 'Ustedes' : 'Tú'];

  stage.view.scale = 6 / 6.6;
  stage.world.scale.setScalar(stage.view.scale);
  await stage.bound(readyScenes(state.holes.map((hole) => HOLES[hole].map)));
  const course = createCourse(stage, { isUpright });
  const tools = new THREE.Group();
  stage.world.add(tools);
  const kit = createKit(stage);
  const coats = mode === 'versus' ? coatsOf : ['rose'];
  const balls = coats.map((coat) => createBall(stage, tools, coat));
  const putters = (mode === 'solo' ? ['rose'] : ['rose', 'chrome']).map((coat) => createPutter(kit, tools, coat));
  const guide = createGuide(stage, tools);
  const spray = createSpray(stage, tools);
  const trails = coats.map((coat) => createTrail(stage, tools, coat));
  let quiet = 0;
  function hum(speed = 0, isMetal = false) {
    clearTimeout(quiet);
    const force = clamp(speed / 5);
    ROLLS.forEach(([name, most], i) => sound.hold(name, force > 0.015 && Number(isMetal) === i ? most * (0.1 + 0.9 * force ** 0.8) : 0, 0.72 + force * 0.62));
    if (speed) quiet = setTimeout(hum, 140);
  }

  let made;
  let coming;
  let time = state.clock;
  let rate = 1;
  let isRolling = false;
  let isMoving = false;
  let isHandy = false;
  let shown = [];

  function clear() {
    guide.hide();
    putters.forEach((putter) => { putter.visible = false; });
  }
  const topAt = (x, y) => made.ground.height(x, y) + made.ground.sink(x, y);
  const ballAt = (i) => {
    const { x, y } = state.balls[i];
    return [x, y, topAt(x, y)];
  };
  function place() {
    state.balls.forEach((ball, i) => {
      const { root } = balls[i];
      root.visible = ball.isOn && !ball.isIn;
      root.scale.setScalar(1);
      if (ball.isOn) balls[i].set(ball.x, ball.y, topAt(ball.x, ball.y) + BALL);
    });
  }

  async function lay(slot, breath) {
    const hole = holeOf({ ...state, at: slot });
    const next = course.lay(state.holes[slot], slot, hole);
    next.group.visible = false;
    const now = stage.session;
    for (const job of next.jobs) {
      while (breath && (isRolling || isHandy)) await stage.wait(120);
      await inTurns(stage, [job], breath);
      if (now !== stage.session) return next;
    }
    next.update(0);
    next.drift(0, 0);
    if (breath) {
      await stage.renderer.compileAsync(next.group, stage.camera, stage.scene).catch(nothing);
    }
    return next;
  }
  const isBusy = () => made.ground.movers.length > 0;

  const poseOf = ({ frame, group }) => ({ ...frame, center: [group.position.x * stage.view.scale, 0, 0] });
  function light(x) {
    const [c, s] = [Math.cos(stage.view.turn), Math.sin(stage.view.turn)];
    stage.shine([SUN[0] * c - SUN[1] * s, SUN[0] * s + SUN[1] * c, SUN[2]], [x, 0]);
  }
  function settle() {
    tools.position.x = made.group.position.x;
    made.group.visible = true;
    course.settle(made.slot);
    made.face(stage.view.turn);
    light(made.group.position.x);
  }
  const session = stage.session;
  window.addEventListener('resize', function again() {
    if (session !== stage.session) window.removeEventListener('resize', again);
    else setTimeout(() => { if (session === stage.session && made && !isMoving) settle(); }, 80);
  });

  let stopTide = nothing;
  let stopRide = nothing;
  function awaken() {
    stopTide();
    stopRide();
    made.update(time);
    if (!reducedMotion.matches) stopTide = stage.live((passed, now) => made.drift(passed, now), { isCalm: true });
    else stopTide = nothing;
    stopRide = isBusy() ? stage.live((passed) => {
      if (isRolling) return;
      time += passed * rate;
      made.update(time);
    }) : nothing;
  }
  async function meetClock(goal) {
    if (!isBusy()) {
      time = goal;
      return;
    }
    const from = time;
    rate = 0;
    await stage.tween(Math.min(700, 180 + Math.abs(goal - from) * 140), (part) => {
      time = from + (goal - from) * part;
      made.update(time);
    }, { isKept: true });
    rate = 1;
  }

  const screenWay = ([x, y, z], dx, dy) => {
    const from = stage.project(x + tools.position.x, y, z + BALL);
    const to = stage.onLevel(from.x + dx * 80, from.y + dy * 80, z + BALL);
    const [wx, wy] = [to.x - tools.position.x - x, to.y - y];
    const long = reach(wx, wy) || 1;
    return { dx: neat(wx / long, 1e4), dy: neat(wy / long, 1e4) };
  };

  function foresee(shot) {
    const i = ballOf(state);
    const lone = state.balls.map((ball, k) => (k === i ? ball : { ...ball }));
    const calm = { ...made.ground, movers: [] };
    const { frames } = strike(calm, lone, i, { ...shot, clock: 0 }, isLong ? 1.9 : 0.62);
    const most = (isLong ? 3.1 : 1.05) * (0.42 + shot.power * 0.9);
    const spots = [];
    let [gone, next] = [0, 0.24];
    for (let k = 1; k < frames.length && spots.length < 44; k += 1) {
      const [[ax, ay, az], [bx, by, bz, isAway]] = [frames[k - 1][i], frames[k][i]];
      const step = reach(bx - ax, by - ay);
      while (step && gone + step >= next) {
        if (next > most) return spots;
        const part = (next - gone) / step;
        const [x, y] = [ax + (bx - ax) * part, ay + (by - ay) * part];
        if (reach(x - made.hole.cup[0], y - made.hole.cup[1]) < CUP || isAway) return spots;
        spots.push([x, y, az + (bz - az) * part, ...made.ground.slope(x, y)]);
        next += 0.125;
      }
      gone += step;
    }
    return spots;
  }

  function standAt(shot) {
    const i = ballOf(state);
    const [x, y] = ballAt(i);
    const want = BALL + 0.035 + shot.power * SWING;
    const { ground } = made;
    const check = (away) => {
      let lift = 0;
      for (const aside of [-0.13, 0, 0.13]) {
        for (const depth of [0, 0.105]) {
          const [px, py] = [x - shot.dx * (away + depth) - shot.dy * aside, y - shot.dy * (away + depth) + shot.dx * aside];
          if (ground.blocks.some(({ spots }) => isInside(spots, px, py) || edgeOf(spots, px, py) < 0.02) || ground.rounds.some(({ at, r }) => reach(at[0] - px, at[1] - py) < r + 0.02)) return undefined;
          if (!isInside(ground.lane.spots, px, py) || edgeOf(ground.lane.spots, px, py) < 0.02) lift = LIFTED;
        }
      }
      return lift;
    };
    let away = want;
    let lift = check(away);
    while (lift === undefined && away > BALL + 0.02) {
      away -= 0.03;
      lift = check(away);
    }
    const [px, py] = [x - shot.dx * away, y - shot.dy * away];
    return { away, x: px, y: py, z: (lift ? 0 : topAt(px, py)) + (lift ?? 0.02), turn: Math.atan2(shot.dy, shot.dx) };
  }
  const whoNow = () => (mode === 'solo' ? 0 : state.side);
  function pose(shot) {
    const putter = putters[Math.min(whoNow(), putters.length - 1)];
    const { x, y, z, turn } = standAt(shot);
    putter.visible = true;
    putter.scale.setScalar(1);
    putter.position.set(x, y, z);
    putter.rotation.z = turn;
    return putter;
  }
  function aimAt(shot) {
    shown = foresee(shot);
    guide.show(shown, shot.power, ballAt(ballOf(state)));
    pose(shot);
  }

  function askShot(share) {
    const i = ballOf(state);
    const { cup } = made.hole;
    let held;
    let shot;
    const [bx, by] = ballAt(i);
    const long = reach(cup[0] - bx, cup[1] - by) || 1;
    let wanted = { dx: neat((cup[0] - bx) / long, 1e4), dy: neat((cup[1] - by) / long, 1e4), power: 0.4 };
    return new Promise((resolve) => {
      const letGo = (event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        rest();
        drop();
      };
      const rest = () => {
        isHandy = false;
        window.removeEventListener('keydown', letGo, true);
      };
      const drop = () => {
        shot = undefined;
        clear();
        share({ aim: null });
      };
      const send = (some) => {
        hands.end();
        isHandy = false;
        resolve({ ...some, clock: neat(time, 1000) });
      };
      const show = (some) => {
        const isNew = !shot;
        shot = some;
        aimAt(some);
        share({ aim: [some.dx, some.dy, some.power] }, 90);
        if (isNew) hear('cloth', 0.12, 1.5);
      };
      hands.roam({
        read: () => {
          const [x, y, z] = ballAt(i);
          return [{
            id: 'ball', x: x + tools.position.x, y, z: z + BALL, r: 0.16, label: 'Tu pelota. Con las flechas giras y cambias la fuerza; con Enter golpeas.',
          }];
        },
        over: () => 'grab',
        down(now) {
          isHandy = true;
          held = now;
          window.addEventListener('keydown', letGo, true);
        },
        drag(now) {
          if (!isHandy) return;
          const [x, y] = [held.x - now.x, held.y - now.y];
          const pull = Math.hypot(x, y);
          if (pull < SHORTEST) {
            if (shot) drop();
            return;
          }
          const most = Math.min(LONGEST, stage.view.height * 0.24);
          show({ ...screenWay(ballAt(i), x / pull, y / pull), power: neat(clamp((pull - SHORTEST) / (most - SHORTEST), 0.02, 1), 1000) });
        },
        up(now, press, isLost) {
          if (!isHandy) return;
          rest();
          if (!shot) return;
          if (isLost) drop();
          else send(shot);
        },
        steer(from, [across, down]) {
          const angle = -across * TICK;
          const [c, s] = [Math.cos(angle), Math.sin(angle)];
          wanted = { dx: neat(wanted.dx * c - wanted.dy * s, 1e4), dy: neat(wanted.dx * s + wanted.dy * c, 1e4), power: neat(clamp(wanted.power - down * 0.03, 0.04, 1), 1000) };
          show(wanted);
          return from.id;
        },
        key() { send(shot ?? wanted); },
        cancel() {
          if (!shot) return false;
          drop();
          return true;
        },
      });
    });
  }

  async function swing(shot) {
    clear();
    const putter = pose(shot);
    const [bx, by] = ballAt(ballOf(state));
    const [x, y, z] = putter.position.toArray();
    const [tx, ty] = [bx - shot.dx * (BALL + 0.004), by - shot.dy * (BALL + 0.004)];
    const low = topAt(tx, ty);
    await stage.tween(90 + (1 - shot.power) * 90, (part) => {
      const now = part * part;
      putter.position.set(x + (tx - x) * now, y + (ty - y) * now, z + (low - z) * now);
    }, { ease: (part) => part });
    const more = 0.05 + shot.power * 0.2;
    stage.tween(150, (part) => putter.position.set(tx + shot.dx * more * part, ty + shot.dy * more * part, low + 0.02 * part), { ease: (part) => 1 - (1 - part) ** 2 }).then(() => {
      const end = putter.position.clone();
      return stage.tween(260, (part) => {
        putter.position.z = end.z + part * 0.7;
        putter.scale.setScalar(Math.max(0.001, 1 - part));
        if (part >= 1) putter.visible = false;
      }, { delay: 60, ease: (part) => part * part });
    });
  }

  function pop(ball, size) {
    const { root } = balls[ball];
    stage.tween(220, (part) => {
      const tall = 1 - Math.sin(part * Math.PI) * size * (1 - part * 0.4);
      root.scale.set(2 - tall, 2 - tall, tall);
    }, { ease: (part) => part }).then(() => root.scale.setScalar(1));
  }

  function heed(event, frames) {
    const { kind, ball, force } = event;
    const [x, y, z] = frames[Math.min(frames.length - 1, event.at)][ball];
    const loud = clamp(force);
    if (['wall', 'post', 'spinner', 'mill', 'gate'].includes(kind) && loud > 0.45) spray.burst('spark', [x, y, z + BALL], { high: 1.5, wide: 0.55, count: 7, size: 0.013, long: 380 });
    if (['wall', 'post', 'shuttle', 'gate'].includes(kind) || (event.look && kind !== 'train')) hitOf(event, made.hole.coat).forEach((some) => hear(...some));
    if (kind === 'knock') hear('glass-tap', 0.2 + loud * 0.7, 0.62);
    else if (kind === 'bumper') {
      if (!event.look) hear('boing', 0.3 + loud * 0.5);
      spray.ripple([x, y, z + 0.004], { wide: 0.34, color: '#f8cba3' });
      const top = made.bumpers[event.round];
      if (top) stage.tween(260, (part) => {
        const push = Math.sin(part * Math.PI) * 0.16;
        top.scale.set(1 + push, 1 + push, 1 - push * 0.8);
      }, { ease: (part) => 1 - (1 - part) ** 2 });
      navigator.vibrate?.(8);
    } else if ((kind === 'mill' || kind === 'spinner') && !event.look) hear('wood-knock', 0.2 + loud * 0.6, 0.86);
    else if (kind === 'train') {
      hear('brick', 0.2 + loud * 0.5, 1.2);
      hear('toot', 0.34, 1, 0.06);
    } else if (kind === 'in') hear('pipe', 0.2 + loud * 0.4);
    else if (kind === 'out') hear('pipe', 0.12 + loud * 0.24, 1.5);
    else if (kind === 'rim') hear('hole', 0.1 + loud * 0.24, 1.7);
    else if (kind === 'land') hear('brick', 0.08 + loud * 0.3, 0.7);
    else if (kind === 'cup') {
      hear('hole', 0.55);
      navigator.vibrate?.(16);
    } else if (kind === 'splash') {
      hear('splash', 0.3 + loud * 0.4);
      spray.burst('water', [x, y, -0.05], { high: 2.4, wide: 0.7 });
      spray.ripple([x, y, -0.062]);
      balls[ball].root.visible = false;
      navigator.vibrate?.(18);
    }
  }

  function roll(shot, run) {
    const { frames, events } = run;
    const last = frames.length - 1;
    const past = balls.map(({ root }) => [root.position.x, root.position.y]);
    const deep = balls.map(({ root }) => root.position.z - BALL);
    let [spent, next] = [0, 0];
    let isSandy = false;
    isRolling = true;
    return new Promise((resolve) => {
      const stop = stage.live((passed) => {
        spent += passed;
        let [fast, isMetal] = [0, false];
        const at = Math.min(last, spent / BEAT);
        const k = Math.min(last - 1, Math.floor(at));
        const part = at - k;
        frames[Math.max(0, k)].forEach((from, i) => {
          if (!state.balls[i].isOn) return;
          const to = frames[Math.min(last, k + 1)][i];
          const [x, y, z] = [0, 1, 2].map((c) => from[c] + (to[c] - from[c]) * part);
          const { root } = balls[i];
          if (from[3] === 1) {
            const loop = made.hole.rails?.find((rail) => rail.loop)?.loop;
            const isRound = loop && Math.abs(x - loop.x) < loop.radius + 0.02 && z > 0.02;
            const [ux, uz] = isRound ? [(loop.x - x) / loop.radius, (loop.radius - z) / loop.radius] : [0, 1];
            balls[i].set(x + ux * BALL, y, z + uz * BALL);
          } else balls[i].set(x, y, z + BALL + (from[3] ? 0 : made.ground.sink(x, y)));
          if (from[3] === 2 || to[3] === 2) root.visible = false;
          else if (!events.some(({ kind, ball, at: when }) => kind === 'splash' && ball === i && when <= at)) root.visible = true;
          const speed = passed ? Math.hypot(x - past[i][0], y - past[i][1], z - deep[i]) / passed : 0;
          fast = Math.max(fast, root.visible ? speed : 0);
          isMetal ||= root.visible && from[3] === 1;
          if (!reducedMotion.matches) trails[i].step(passed, root.visible && speed > 0.9 && speed < 30 ? [x, y, root.position.z - BALL * 0.72] : undefined);
          deep[i] = z;
          balls[i].roll(x - past[i][0], y - past[i][1]);
          past[i] = [x, y];
        });
        hum(fast, isMetal);
        while (next < events.length && events[next].at <= at + 1) {
          heed(events[next], frames);
          next += 1;
        }
        const own = frames[Math.max(0, k)][ballOf(state)];
        const inSand = !own[3] && made.ground.isSandy(own[0], own[1]);
        if (inSand && !isSandy) {
          hear(made.hole.sands[0].look === 'leaves' ? 'leaf' : 'step-sand', 0.6);
          if (!made.hole.sands[0].look) spray.burst('sand', [own[0], own[1], 0], { high: 1.1, wide: 0.5, count: 16, size: 0.016, long: 460 });
        }
        isSandy = inSand;
        const cup = made.hole.cup;
        made.flag.raise(frames[Math.max(0, k)].some(([x, y, , mode], i) => state.balls[i].isOn && !mode && reach(x - cup[0], y - cup[1]) < AWAY));
        time = shot.clock + Math.min(spent, last * BEAT);
        if (isBusy()) made.update(time);
        if (spent < last * BEAT) return;
        stop();
        hum();
        trails.forEach((trail) => trail.clear());
        isRolling = false;
        resolve();
      });
    });
  }

  function tell(note) {
    const who = whoNow();
    showTurn({ mode, who, note });
    return who;
  }
  const strokeNote = () => {
    const shots = state.shots[ballOf(state)];
    return `Golpe ${shots + 1} de ${LIMIT}`;
  };
  const save = () => keep({ state });
  const barNow = () => setBar({ text: `Hoyo ${state.at + 1} de ${state.holes.length}${isUpright ? '' : `: ${made.hole.name}`}, par ${made.hole.par}`, buttons: [{ id: 'card', label: 'Marcador' }] });
  const showScore = (some, more) => showCard({ says: 'Marcador', body: cardOf(some, rosters, some !== state), buttons: [['close', 'Cerrar']], ...more });
  let isOpen = false;
  async function watchBar() {
    for (;;) {
      await press('card');
      if (isOpen) continue;
      isOpen = true;
      await showScore(state, { title: 'Marcador' });
      isOpen = false;
      hands.refresh();
    }
  }

  async function dropIn(i) {
    const { root } = balls[i];
    const { x, y } = state.balls[i];
    const base = topAt(x, y) + BALL;
    root.visible = true;
    hear('bead', 0.24, 0.6, 0.22);
    await stage.tween(330, (part) => {
      const fall = part < 0.72 ? 1 - (part / 0.72) ** 2 : Math.sin(((part - 0.72) / 0.28) * Math.PI) * 0.12;
      balls[i].set(x, y, base + fall * 0.7);
      root.scale.setScalar(clamp(part * 5, 0.001));
    }, { ease: (part) => part });
    balls[i].set(x, y, base);
  }

  async function turn() {
    const isNew = !state.balls[ballOf(state)].isOn;
    state = tee(state, made.ground);
    const i = ballOf(state);
    save();
    const who = tell(strokeNote());
    const isAway = isFar && who !== mine;
    say(`${mode === 'solo' || who === mine ? 'Te toca.' : `Le toca a ${names[who]}.`} ${strokeNote()}.`);
    if (isNew) await dropIn(i);
    if (!state.shots.some(Boolean) && !state.at && !isAway) tell('Arrastra hacia atrás y suelta');
    const value = await stage.bound(decide(who, 'shot', askShot, {
      watch({ aim: some }) {
        if (!some) clear();
        else aimAt({ dx: some[0], dy: some[1], power: some[2] });
      },
    }));
    const shot = { dx: value.dx, dy: value.dy, power: value.power, clock: value.clock };
    if (isAway) {
      hands.end();
      await meetClock(shot.clock);
    } else time = shot.clock;
    rate = 0;
    const {
      run, next, wet, fresh, isOver,
    } = hit(state, made.ground, shot);
    await swing(shot);
    hear('putt', 0.24 + shot.power * 0.6, 0.94 + shot.power * 0.1);
    pop(i, 0.05 + shot.power * 0.1);
    navigator.vibrate?.(Math.round(5 + shot.power * 9));
    await roll(shot, run);
    rate = 1;
    state = next;
    time = state.clock;
    for (const ball of wet) {
      const isOwn = ball === i;
      tell(isOwn ? 'Al agua: un golpe más' : 'La pelota vuelve a su sitio');
      await stage.wait(reducedMotion.matches ? 200 : 520);
      if (state.balls[ball].isOn) await dropIn(ball);
    }
    for (const { ball, isIn, shots } of fresh) {
      const text = callOf(shots, made.hole.par, isIn);
      let isBig = false;
      const whose = mode === 'versus' ? `${names[ball]}: ` : '';
      showTurn({ mode, who: mode === 'versus' ? ball : who, note: isIn ? text : 'Siete golpes, a otra cosa' });
      say(`${whose}${text}.`);
      if (isIn) {
        const [x, y, z] = made.ground.cup;
        spray.burst(shots <= made.hole.par ? 'spark' : 'rose', [x, y, z + 0.05], { high: 2.9, wide: 0.62, long: 900 });
        spray.ripple([x, y, z + 0.004], { wide: 0.5, color: shots <= made.hole.par ? '#ffe9a0' : '#fce8d6' });
        if (shots <= made.hole.par) sound.play('charm', 0.4);
        isBig = shots === 1 || shots < made.hole.par;
        if (isBig) cheer?.(spotOf([x + made.group.position.x, y, z]));
      }
      const { root } = balls[ball];
      if (!isIn) {
        await stage.tween(300, (part) => root.scale.setScalar(Math.max(0.001, 1 - back(part))));
        root.visible = false;
      }
      await stage.wait(reducedMotion.matches ? 300 : isBig ? 1750 : 900);
      root.visible = false;
      root.scale.setScalar(1);
    }
    made.flag.raise(false);
    return isOver;
  }

  async function advance(isLast, card) {
    const { name, par } = made.hole;
    const shots = card.card.map((row) => row.at(-1));
    const lines = mode === 'versus' ? (shots[0] === shots[1] ? `Los dos con ${plural(shots[0], 'golpe', 'golpes')}.` : `${names[Number(shots[1] < shots[0])]} lo hizo en ${plural(Math.min(...shots), 'golpe', 'golpes')} y ${names[Number(shots[1] > shots[0])]} en ${Math.max(...shots)}.`) : `${shots[0] > LIMIT ? 'Se quedó en ocho' : `${mode === 'team' ? 'Lo hicieron' : 'Lo hiciste'} en ${plural(shots[0], 'golpe', 'golpes')}`}: ${callOf(shots[0], par, shots[0] <= LIMIT).replace(/[¡!]/g, '').toLowerCase()}.`;
    isOpen = true;
    await showCard({
      title: name, text: lines, body: cardOf(card, rosters, true), buttons: [['next', isLast ? 'Ver el resultado' : 'Siguiente hoyo']],
    });
    isOpen = false;
  }

  async function veil(from, to) {
    if (reducedMotion.matches) return;
    await stage.bound(stage.renderer.domElement.animate({ opacity: [from, to] }, { duration: VEIL, easing: 'ease-out', fill: 'forwards' }).finished.catch(nothing));
  }
  async function travel() {
    showTurn({ mode });
    setBar();
    clear();
    balls.forEach(({ root }) => { root.visible = false; });
    const old = made;
    made = await stage.bound(coming);
    isMoving = true;
    const isFarOff = made.hole.map !== old.hole.map;
    if (isFarOff) {
      sound.play('paper', 0.2, 0.6);
      await veil(1, 0);
    }
    made.group.visible = true;
    made.face(made.frame.turns[Number(stage.view.width > stage.view.height)]);
    course.settle(old.slot, made.slot);
    time = state.clock;
    made.update(time);
    stopRide();
    stopTide();
    const glides = stage.live((passed, now) => {
      if (reducedMotion.matches) return;
      made.drift(passed, now);
      old.drift(passed, now);
    });
    if (isFarOff) {
      stage.glide(poseOf(made));
      settle();
    } else {
      sound.play('paper', 0.2, 0.6);
      await stage.glide(poseOf(made), MOVES, {
        ease: smooth,
        onStep(part) { light(old.group.position.x + (made.group.position.x - old.group.position.x) * part); },
      });
    }
    glides();
    isMoving = false;
    settle();
    old.drop();
    course.settle(made.slot);
    if (isFarOff) {
      await stage.wait(60);
      await veil(0, 1);
      stage.renderer.domElement.getAnimations().forEach((some) => some.cancel());
    }
    awaken();
    prepare();
  }
  function prepare() {
    coming = state.at + 1 < state.holes.length ? lay(state.at + 1, BREATH) : undefined;
    coming?.catch(console.warn);
  }

  made = await lay(state.at);
  await inTurns(stage, kit.jobs());
  if (isFinished(state)) return undefined;
  stage.glide(poseOf(made));
  settle();
  clear();
  place();
  awaken();
  await stage.compile();
  if (isRehearsal) return new Promise(nothing);
  sound.stock([...new Set([...NOISES, ...OBSTACLES])]);
  watchBar();
  prepare();
  barNow();
  for (;;) {
    while (!(await turn())) barNow();
    const over = nextHole(state);
    const isLast = isFinished(over);
    if (isLast) expect(over.side, { winner: winnerOf(over) });
    else expect(over.side);
    state = over;
    if (!isLast) save();
    await advance(isLast, over);
    if (isLast) break;
    await travel();
    barNow();
  }
  setBar();
  keep();
  showTurn({ mode });
  return endOf();

  function winnerOf(some) {
    if (mode !== 'versus') return 0;
    const [one, other] = [0, 1].map((who) => totalOf(some, who));
    return one === other ? undefined : Number(other < one);
  }
  function endOf() {
    const [x, y, z] = made.ground.cup;
    const at = [x + made.group.position.x, y, z];
    const par = parOf(state);
    if (mode === 'versus') {
      const totals = [0, 1].map((who) => totalOf(state, who));
      const winner = winnerOf(state);
      return winner === undefined
        ? { winner, title: 'Empate', text: `Los dos terminaron con ${totals[0]} golpes en ${state.holes.length} hoyos.`, at }
        : { winner, text: `${names[winner]} terminó con ${totals[winner]} golpes y ${names[1 - winner]} con ${totals[1 - winner]}.`, at };
    }
    const total = totalOf(state);
    const isGood = total <= par;
    return {
      winner: isGood ? 0 : undefined, title: isGood ? '¡Campo superado!' : 'Campo terminado', text: `${mode === 'team' ? 'Lo terminaron' : 'Lo terminaste'} en ${total} golpes, ${relative(total - par).toLowerCase()}.`, at, mark: -total, markOf: [map === 'garden' ? '' : map, state.holes.length === 12 ? 'doce' : ''].filter(Boolean).join('-') || undefined, again: 'Otra ronda', look: 'Ver el campo',
    };
  }
}

export default {
  thick: 0,
  tilt: [0.36, 0.5],
  hasSign: true,
  isLate: true,
  bar: ['Marcador'],
  rules: {},
  scene: { from: SUN, isBare: true, shaded: 6.6 },
  frame: () => ({ size: [3, 6.6, 0.1], at: [0, 0] }),
  play,
};
