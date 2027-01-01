import { inTurns } from '../base/model-parts.js';
import {
  clamp, createKit, smooth, wrap,
} from '../base/model-kit.js';
import { neat } from '../base/steady.js';
import { THREE } from '../base/table-set.js';
import { createSpray } from '../base/table-spray.js';
import {
  BALL, HEAD, look, MOUTHS, POCKETS,
} from './pool-bed.js';
import { BEAT, strike } from './pool-balls.js';
import { createSide, createTray } from './pool-side.js';
import {
  BOTTOM, createBed, HOLE, OUTER_LONG, OUTER_WIDE, TOP,
} from './pool-table.js';
import {
  createBalls, createClinks, createCue, createSight,
} from './pool-tools.js';
import {
  again, begin, groupOf, isOnEight, isRight, kindOf, NAMES, placed, setOff, settle, targetsOf, think,
} from './rules-pool.js';

const SUN = [1.5, 4.4, 8.4];
const WEB = 2;
const DRAWN = 0.86;
const SHY = 12;
const TICK = Math.PI / 360;
const STEADY = 260;
const SPARE = 5;
const LONGWAY = 4.4;
const [ASIDE, FAINT] = [7, 0.035];
const NOISES = ['roll-felt', 'cue', 'clack', 'cushion', 'pocket', 'bead', 'cloth', 'wood-clack'];
const FOULS = {
  white: 'la blanca entró', air: 'la blanca no tocó ninguna bola', wrong: 'tocó primero la bola equivocada', rail: 'ninguna bola llegó a la banda',
};
const nothing = () => {};

async function play(ctx, kept) {
  const {
    stage, hands, sound, mode, say, showTurn, setBar, setSide, keep, reducedMotion, isRehearsal, isFar, seat: mine, names, namesOf, coatsOf, first, settings, cheer, spotOf, decide, random, expect, ponder, isUpright,
  } = ctx;
  const isLong = settings?.guide !== 'short';
  let state = kept?.state ?? begin({ first, random, call: settings?.call });
  const hear = isRehearsal ? nothing : (name, loud = 0.5, rate, late) => sound.foley([[name, { level: loud, rate, late }]]);
  const nameOf = (side) => (mode === 'versus' ? names[side] : side ? 'La web' : mode === 'team' ? 'Ustedes' : 'Tú');
  const isMany = (side) => mode === 'team' && !side;
  const isYou = (side) => mode === 'solo' && !side;
  const whoOf = (some = state) => (mode === 'versus' ? some.side : some.side ? WEB : mode === 'team' ? some.turns % 2 : 0);
  const coatOf = (side) => (mode === 'versus' ? (side ? 'chrome' : 'rose') : side ? 'gold' : 'rose');

  const bed = createBed(stage, settings?.cloth);
  const tools = new THREE.Group();
  stage.world.add(tools);
  const { balls, jobs: ballJobs } = createBalls(stage, tools, isUpright ? -Math.PI / 2 : 0);
  const kit = createKit(stage);
  const cues = ['rose', mode === 'versus' ? 'chrome' : 'gold'].map((coat) => createCue(kit, tools, coat));
  const sight = createSight(stage, tools);
  const spray = createSpray(stage, tools);
  const clinks = createClinks(stage, tools);
  const tray = createTray();
  let actions = {};
  const panel = createSide({
    onSpin: (...spin) => actions.spin?.(...spin), onPull: (power) => actions.pull?.(power), onRelease: (power) => actions.release?.(power), onStart: () => actions.start?.(),
  });
  let quiet = 0;
  function hum(speed = 0) {
    clearTimeout(quiet);
    const force = clamp(speed / 11);
    sound.hold('roll-felt', force > 0.01 ? 0.03 + 0.3 * force ** 0.8 : 0, 0.8 + force * 0.5);
    if (speed) quiet = setTimeout(hum, 140);
  }
  let isRolling = false;
  let hinted = Boolean(kept);

  const place = (some = state) => some.balls.forEach((ball, i) => {
    balls[i].root.visible = ball.isOn;
    balls[i].root.scale.setScalar(1);
    if (ball.isOn) balls[i].set(ball.x, ball.y);
  });
  const cueNow = () => cues[state.side];
  const hideCues = () => cues.forEach(({ root }) => { root.visible = false; });

  function showTray(some = state) {
    const rows = [0, 1].map((side) => {
      const kind = groupOf(some, side);
      const own = kind === undefined ? (side ? [9, 10, 11, 12, 13, 14, 15] : [1, 2, 3, 4, 5, 6, 7]) : kind ? [9, 10, 11, 12, 13, 14, 15] : [1, 2, 3, 4, 5, 6, 7];
      const left = own.filter((ball) => some.balls[ball].isOn).length;
      const list = own.map((ball) => ({ ball, isIn: !some.balls[ball].isOn }));
      return {
        name: kind === undefined ? NAMES[side][0].toUpperCase() + NAMES[side].slice(1) : nameOf(side), kind: kind === undefined ? 'open' : coatOf(side), balls: kind !== undefined && !left ? [...list, { ball: 8, isIn: !some.balls[8].isOn }] : list, words: kind === undefined ? `quedan ${left}` : left ? `${NAMES[kind]}, faltan ${left}` : 'solo falta la 8',
      };
    });
    tray.set({ rows, side: some.own === null ? undefined : some.side });
  }

  async function flash(text, kind = 'rose') {
    const tag = stage.tag(text, [0, 0, 0.3], `pool-word is-${kind}`);
    setTimeout(() => { if (tag.element.isConnected) stage.untag(tag); }, 1900);
  }

  function linesOf(some, shot) {
    const { x, y } = some.balls[0];
    const { dx, dy } = shot;
    const seen = look(some.balls, x, y, dx, dy, [0]);
    const ghost = [seen.x, seen.y];
    const lines = { way: [[x + dx * BALL * 1.1, y + dy * BALL * 1.1], [seen.x - dx * BALL, seen.y - dy * BALL]], ghost };
    if (seen.far < BALL * 2.1) lines.way = undefined;
    if (seen.pocket !== undefined) return { ...lines, way: [lines.way?.[0] ?? [x, y], ghost], isWrong: true, seen };
    const most = isLong ? 1.7 : 0.55;
    if (seen.ball === undefined) {
      if (!isLong) return { ...lines, seen };
      const lone = strike([{ x, y, isOn: true }], { ...shot, power: Math.max(0.4, shot.power) }, { longest: 260 });
      const turn = lone.events.find(({ kind }) => kind === 'rail');
      if (!turn || turn.at + 5 >= lone.frames.length) return { ...lines, seen };
      const [one, other] = [lone.frames[turn.at + 1], lone.frames[turn.at + 5]];
      const [rx, ry] = [other[0] - one[0], other[1] - one[1]];
      const pace = Math.hypot(rx, ry) || 1;
      const [ux, uy] = [rx / pace, ry / pace];
      const far = Math.min(0.9, look(some.balls, one[0], one[1], ux, uy, [0]).far);
      return { ...lines, rebound: [[one[0] + ux * BALL, one[1] + uy * BALL], [one[0] + ux * (BALL + far), one[1] + uy * (BALL + far)]], seen };
    }
    const ball = some.balls[seen.ball];
    const [nx, ny] = [(ball.x - seen.x) / (BALL * 2), (ball.y - seen.y) / (BALL * 2)];
    const full = clamp(dx * nx + dy * ny);
    const run = look(some.balls, ball.x, ball.y, nx, ny, [0, seen.ball]);
    const far = Math.min(run.far, most * (0.3 + 0.7 * full));
    const shove = [[ball.x + nx * BALL, ball.y + ny * BALL], [ball.x + nx * (BALL + far), ball.y + ny * (BALL + far)]];
    const [tx, ty] = [dx - nx * full, dy - ny * full];
    const thin = Math.hypot(tx, ty);
    let after;
    if (thin > 0.06) {
      const [ux, uy] = [tx / thin, ty / thin];
      const away = Math.min(look(some.balls, seen.x, seen.y, ux, uy, [0, seen.ball]).far, most * 0.62 * thin);
      after = [[seen.x + ux * BALL, seen.y + uy * BALL], [seen.x + ux * (BALL + away), seen.y + uy * (BALL + away)]];
    }
    return { ...lines, shove, after, isWrong: !isRight(state, seen.ball), seen, way2: [nx, ny], run };
  }
  function onScreen([x, y], [nx, ny]) {
    const [from, to] = [stage.project(x, y, BALL), stage.project(x + nx, y + ny, BALL)];
    const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return [(to.x - from.x) / long, (to.y - from.y) / long];
  }
  let lit;
  function callAt(pocket) {
    if (lit !== undefined && lit !== pocket) bed.glow(lit, 0);
    lit = pocket;
    if (pocket === undefined) {
      sight.aim();
      return;
    }
    bed.glow(pocket, 1);
    const { x, y, r } = POCKETS[pocket];
    sight.aim([x, y], r + 0.075);
  }
  const isCalling = () => state.call === 'called' && isOnEight(state);
  function show(shot, white) {
    const some = placed(state, white);
    const { x, y } = some.balls[0];
    balls[0].root.visible = true;
    balls[0].set(x, y);
    const lines = linesOf(some, shot);
    sight.show(lines);
    const cue = cueNow();
    cue.root.visible = true;
    cue.set(x, y, shot.dx, shot.dy, BALL + 0.045 + shot.power * DRAWN);
    panel.look(lines.way2 && { ball: lines.seen.ball, way: onScreen(lines.ghost, lines.way2), isWrong: lines.isWrong });
    stage.stir();
    return lines;
  }
  function clear() {
    sight.hide();
    callAt();
    panel.look();
  }

  const aimHome = (some) => {
    const { x, y } = some.balls[0];
    const near = targetsOf(some).map((ball) => some.balls[ball]).sort((one, other) => Math.hypot(one.x - x, one.y - y) - Math.hypot(other.x - x, other.y - y))[0] ?? { x: x + 1, y };
    const long = Math.hypot(near.x - x, near.y - y) || 1;
    return state.phase === 'break' ? { dx: 1, dy: 0 } : { dx: neat((near.x - x) / long), dy: neat((near.y - y) / long) };
  };

  function askShot(share) {
    let white = { x: state.balls[0].x, y: state.balls[0].y };
    const home = aimHome(state);
    const shot = { ...home, power: 0, sx: 0, sy: 0 };
    let pocket;
    let isLocked = false;
    let held;
    let steady = { ...home };
    let since = performance.now();
    let pace = 1;
    let lastStep = 0;
    const now = () => ({
      dx: neat(shot.dx), dy: neat(shot.dy), power: neat(shot.power, 1e3), sx: shot.sx, sy: shot.sy, ...(state.hand ? white : {}), ...(isCalling() ? { pocket } : {}),
    });
    const draw = (isQuiet) => {
      const lines = show(shot, white);
      if (isCalling() && !isLocked) {
        if (lines.seen.ball === 8) {
          const { run } = lines;
          pocket = run.pocket ?? MOUTHS.map(([x, y], i) => [i, Math.hypot(x - run.x, y - run.y)]).sort((one, other) => one[1] - other[1])[0][0];
        } else pocket ??= 0;
      }
      if (isCalling()) callAt(pocket);
      if (!isQuiet) {
        const { dx, dy, power, sx, sy } = now();
        share({ aim: [dx, dy, power, sx, sy, white.x, white.y, pocket ?? -1] }, 90);
      }
    };
    const turnTo = (dx, dy) => {
      const long = Math.hypot(dx, dy);
      if (long < 1e-6) return;
      const time = performance.now();
      if (time - since > STEADY) steady = { dx: shot.dx, dy: shot.dy };
      since = time;
      [shot.dx, shot.dy] = [dx / long, dy / long];
      draw();
    };
    const aimAt = ({ x, y }) => {
      const spot = stage.onLevel(x, y, BALL);
      if (Math.hypot(spot.x - white.x, spot.y - white.y) > BALL * 0.8) turnTo(spot.x - white.x, spot.y - white.y);
    };
    const whereWhite = () => stage.project(white.x, white.y, BALL);
    const isByWhite = ({ x, y }) => {
      const spot = whereWhite();
      return state.hand && Math.hypot(spot.x - x, spot.y - y) < Math.max(held?.kind === 'touch' ? 30 : 18, stage.perUnit(0, 0) * BALL * 1.5);
    };
    const bearing = ({ x, y }) => {
      const spot = stage.onLevel(x, y, BALL);
      return Math.atan2(spot.y - white.y, spot.x - white.x);
    };
    const setPower = (value) => {
      shot.power = value;
      panel.setPower(value);
      draw();
    };
    return new Promise((resolve) => {
      const letGo = (event) => {
        if (event.key !== 'Escape' || held?.act !== 'pull') return;
        event.preventDefault();
        event.stopPropagation();
        rest();
        setPower(0);
      };
      const rest = () => {
        held = undefined;
        window.removeEventListener('keydown', letGo, true);
      };
      const send = () => {
        const value = now();
        rest();
        hands.end();
        actions = {};
        panel.toggle(false);
        resolve(value);
      };
      actions = {
        spin(sx, sy) {
          [shot.sx, shot.sy] = [sx, sy];
          draw();
        },
        start() {
          if (performance.now() - since < STEADY && held?.kind !== 'touch') [shot.dx, shot.dy] = [steady.dx, steady.dy];
          since = 0;
          draw();
        },
        pull(power) {
          shot.power = power;
          draw();
        },
        release(power) {
          shot.power = power;
          if (power > FAINT) send();
          else setPower(0);
        },
      };
      panel.setSpin(0, 0);
      panel.setPower(0);
      panel.toggle(true);
      hands.roam({
        read() {
          const { x, y } = white;
          return [{ id: 'shot', x, y, z: BALL, r: 0.19, label: 'Tu tiro. Izquierda y derecha giran el taco, arriba da más fuerza, abajo menos y Enter tira.' }, ...(state.hand ? [{ id: 'place', x, y, z: BALL, r: 0.26, label: 'La blanca. Con las flechas la mueves de sitio.' }] : [])];
        },
        over(spot) {
          if (isByWhite(spot)) return 'grab';
          aimAt(spot);
          return 'crosshair';
        },
        down(spot) {
          held = { ...spot, time: performance.now() };
          if (isByWhite(spot)) {
            held.act = 'place';
            const { x, y } = whereWhite();
            [held.ox, held.oy] = [spot.x - x, spot.y - y];
            hear('bead', 0.12, 0.7);
            return;
          }
          const mouth = isCalling() ? POCKETS.map(({ x, y }, i) => {
            const at = stage.project(x, y, TOP);
            return [i, Math.hypot(at.x - spot.x, at.y - spot.y)];
          }).sort((one, other) => one[1] - other[1])[0] : undefined;
          if (mouth && mouth[1] < Math.max(24, stage.perUnit(0, 0) * 0.34)) {
            held.act = 'call';
            pocket = mouth[0];
            isLocked = true;
            hear('bead', 0.14, 0.9);
            draw();
          } else if (spot.kind === 'mouse') {
            held.act = 'pull';
            const [bx, by] = onScreen([white.x, white.y], [shot.dx, shot.dy]);
            [held.bx, held.by] = [bx, by];
            window.addEventListener('keydown', letGo, true);
          } else {
            held.act = 'turn';
            held.at = bearing(spot);
          }
        },
        drag(spot, press) {
          if (!held) return;
          if (held.act === 'place') {
            const at = stage.onLevel(spot.x - held.ox, spot.y - held.oy, BALL);
            white = settle(state.balls, at.x, at.y, { hand: state.hand });
            draw();
          } else if (held.act === 'pull') {
            const away = (held.x - spot.x) * held.bx + (held.y - spot.y) * held.by;
            setPower(neat(clamp((away - SHY) / Math.min(210, stage.view.height * 0.3)), 1e3));
          } else if (held.act === 'turn' && press.isFar) {
            const time = performance.now();
            const { x, y } = whereWhite();
            const at = bearing(spot);
            if (held.px !== undefined && Math.hypot(spot.x - x, spot.y - y) > 26) {
              const gone = Math.hypot(spot.x - held.px, spot.y - held.py) / Math.max(4, time - held.time);
              const gain = 0.3 + 0.7 * smooth(clamp((gone - 0.05) / 0.35));
              const angle = Math.atan2(shot.dy, shot.dx) + wrap(at - held.at) * gain;
              turnTo(Math.cos(angle), Math.sin(angle));
            }
            Object.assign(held, { at, time, px: spot.x, py: spot.y });
          }
        },
        up(spot, press, isLost) {
          const was = held;
          rest();
          if (!was) return;
          if (was.act === 'pull') {
            if (!isLost && shot.power > FAINT) send();
            else setPower(0);
          } else if (was.act === 'turn' && !press.isFar && !isLost) aimAt(spot);
          else if (was.act === 'place') hands.refresh();
        },
        steer(from, [across, down]) {
          const time = performance.now();
          pace = time - lastStep < 160 ? Math.min(12, pace * 1.22) : 1;
          lastStep = time;
          if (from.id === 'place') {
            const at = whereWhite();
            const goal = stage.onLevel(at.x + across * 7, at.y + down * 7, BALL);
            white = settle(state.balls, goal.x, goal.y, { hand: state.hand });
            draw();
            hands.refresh();
          } else if (across) {
            const angle = Math.atan2(shot.dy, shot.dx) - across * TICK * pace;
            turnTo(Math.cos(angle), Math.sin(angle));
          } else setPower(neat(clamp(shot.power - down * 0.03), 1e3));
          return from.id;
        },
        key({ id }) {
          if (id !== 'shot') return;
          if (shot.power < FAINT) setPower(0.4);
          send();
        },
        cancel() {
          if (!shot.power) return false;
          setPower(0);
          return true;
        },
      });
      draw();
    });
  }

  async function enterCue(white, { dx, dy }) {
    const cue = cueNow();
    if (reducedMotion.matches) return;
    await stage.tween(320, (part) => {
      cue.root.visible = true;
      cue.set(white.x, white.y, dx, dy, BALL + 0.045 + (1 - part) * ASIDE);
    }, { ease: (part) => 1 - (1 - part) ** 3 });
  }
  async function swing(shot, advance) {
    const { x, y } = state.balls[0];
    const cue = cueNow();
    const { dx, dy, power } = shot;
    cue.root.visible = true;
    sight.hide();
    const from = BALL + 0.045 + power * DRAWN;
    await stage.tween(74 + (1 - power) * 110, (part) => {
      cue.set(x, y, dx, dy, from + (BALL + 0.004 - from) * part * part);
      advance(SPARE);
    }, { ease: (part) => part });
    stage.tween(120, (part) => cue.set(x, y, dx, dy, BALL + 0.004 - part * (0.05 + power * 0.16)), { ease: (part) => 1 - (1 - part) ** 2 })
      .then(() => stage.tween(420, (part) => {
        cue.set(x, y, dx, dy, BALL - 0.05 - power * 0.16 + part * ASIDE);
        if (part >= 1) cue.root.visible = false;
      }, { delay: 90, ease: (part) => part * part * part }));
  }

  function fall(event) {
    const { ball, pocket, x, y, vx, vy } = event;
    const { x: px, y: py, r } = POCKETS[pocket];
    const some = balls[ball];
    const pace = Math.min(5, Math.hypot(vx, vy));
    const deepAt = (high) => {
      const part = clamp((-0.04 - high) / (-0.04 - BOTTOM));
      return (r - BALL * 0.96) * (1 - part) + Math.max(0.004, r * HOLE - BALL) * part;
    };
    let [bx, by, sx, sy, z, sz] = [x, y, vx, vy, BALL, 0];
    if (pace < event.force) [sx, sy] = [(vx / event.force) * pace, (vy / event.force) * pace];
    let spent = 0;
    const stop = stage.live((passed) => {
      spent += passed;
      for (let part = 0; part < 4; part += 1) {
        const time = passed / 4;
        const [ox, oy] = [bx - px, by - py];
        const away = Math.hypot(ox, oy);
        if (away > r * 0.55 && z > -0.02) {
          sx -= (ox / away) * 26 * time;
          sy -= (oy / away) * 26 * time;
        }
        if (away < r) {
          sz -= 24 * time;
          z += sz * time;
        }
        bx += sx * time;
        by += sy * time;
        const [nx, ny] = [bx - px, by - py];
        const now = Math.hypot(nx, ny);
        const deep = deepAt(z);
        const out = (sx * nx + sy * ny) / (now || 1);
        if (now > deep && out > 0) {
          sx -= (nx / now) * out * 1.45;
          sy -= (ny / now) * out * 1.45;
        }
        if (now > deep && z < BALL * 0.7) {
          bx = px + (nx / now) * deep;
          by = py + (ny / now) * deep;
          sz *= 1 - 5 * time;
        }
      }
      some.set(bx, by, z);
      some.spin(-sy / BALL, sx / BALL, 0, passed);
      if (z > BOTTOM - BALL * 1.1 && spent < 1.4) return;
      stop();
      some.root.visible = false;
    });
    hear('pocket', 0.26 + clamp(event.force / 12) * 0.5, 0.96 + (ball % 3) * 0.04);
    if (ball) {
      tray.sink(ball);
      stage.wait(120).then(() => spray.ripple([px, py, TOP + 0.02], { wide: r * 1.7, color: '#ffd3ea' }));
      stage.tween(760, (part) => bed.glow(pocket, Math.max(lit === pocket ? 1 : 0, 1 - part)), { ease: (part) => part });
    }
    navigator.vibrate?.(14);
  }

  function roll(run) {
    const { frames, events } = run;
    const last = frames.length - 1;
    const gone = new Set();
    let [spent, next, clacked, bumped] = [0, 0, -1, -1];
    isRolling = true;
    return new Promise((resolve) => {
      const stop = stage.live((passed) => {
        const speed = 1 + clamp((spent - LONGWAY) / 2.4) * 1.1;
        const time = passed * speed;
        spent += time;
        const at = Math.min(last, spent / BEAT);
        const k = Math.min(last - 1, Math.floor(at));
        const part = at - k;
        const [from, to] = [frames[Math.max(0, k)], frames[Math.min(last, k + 1)]];
        let pace = 0;
        while (next < events.length && events[next].at <= at) {
          const event = events[next];
          next += 1;
          if (event.kind === 'pocket') {
            gone.add(event.ball);
            fall(event);
          } else if (event.kind === 'ball') {
            const loud = clamp(event.force / 17);
            if (spent - clacked > 0.017 || loud > 0.6) hear('clack', 0.05 + loud ** 0.75 * 0.85, 0.94 + loud * 0.1 + (event.other % 4) * 0.02);
            clacked = spent;
            if (loud > 0.34) {
              const row = frames[Math.min(last, event.at + 1)];
              const [one, two] = [event.ball, event.other].map((some) => [row[some * 5], row[some * 5 + 1]]);
              clinks.flash((one[0] + two[0]) / 2, (one[1] + two[1]) / 2, loud);
            }
          } else if (spent - bumped > 0.03 && event.force > 0.3) {
            hear('cushion', 0.06 + clamp(event.force / 15) * 0.6, 0.9 + (event.ball % 5) * 0.03);
            bumped = spent;
          }
        }
        for (let i = 0; i < 16; i += 1) {
          if (!balls[i].root.visible || gone.has(i)) continue;
          const o = i * 5;
          balls[i].set(from[o] + (to[o] - from[o]) * part, from[o + 1] + (to[o + 1] - from[o + 1]) * part);
          balls[i].spin(from[o + 2], from[o + 3], from[o + 4], time);
          pace += Math.hypot(to[o] - from[o], to[o + 1] - from[o + 1]) / BEAT;
        }
        hum(at < last ? pace : 0);
        if (at < last) return;
        stop();
        isRolling = false;
        resolve();
      });
    });
  }
  async function dropIn(ball, { x, y }) {
    const some = balls[ball];
    some.root.visible = true;
    hear('bead', 0.26, 0.62, 0.2);
    await stage.tween(300, (part) => {
      const drop = part < 0.72 ? 1 - (part / 0.72) ** 2 : Math.sin(((part - 0.72) / 0.28) * Math.PI) * 0.1;
      some.set(x, y, BALL + drop * 0.7);
      some.root.scale.setScalar(1 + drop * 0.35);
    }, { ease: (part) => part });
    some.set(x, y);
    some.root.scale.setScalar(1);
  }
  async function rackUp() {
    const from = balls.map(({ root }) => root.position.clone());
    hear('wood-clack', 0.4, 0.7, 0.3);
    state.balls.forEach((_, i) => {
      balls[i].root.visible = true;
      balls[i].face();
    });
    await stage.tween(620, (part) => state.balls.forEach(({ x, y }, i) => balls[i].set(from[i].x + (x - from[i].x) * part, from[i].y + (y - from[i].y) * part)));
    place();
  }

  const groupWords = () => {
    if (state.phase === 'break') return 'Saque';
    const kind = groupOf(state, state.side);
    if (kind === undefined) return 'Mesa abierta';
    return isOnEight(state) ? 'A por la 8' : NAMES[kind][0].toUpperCase() + NAMES[kind].slice(1);
  };
  const noteOf = () => (state.phase !== 'break' && state.hand ? `Bola en mano. ${groupWords()}` : groupWords());
  function tell(note) {
    const who = whoOf();
    showTurn({ mode, who, note });
    return who;
  }
  const save = () => keep({ state });

  async function webShot(shot) {
    let white = { x: state.balls[0].x, y: state.balls[0].y };
    if (state.hand && shot.x !== undefined) {
      const from = white;
      await stage.tween(420, (part) => {
        white = { x: from.x + (shot.x - from.x) * part, y: from.y + (shot.y - from.y) * part };
        balls[0].set(white.x, white.y);
      });
      white = { x: shot.x, y: shot.y };
    }
    const some = placed(state, white);
    const home = aimHome(some);
    const [from, to] = [Math.atan2(home.dy, home.dx), Math.atan2(shot.dy, shot.dx)];
    const turn = wrap(to - from);
    await enterCue(white, home);
    await stage.tween(420 + Math.min(700, Math.abs(turn) * 420), (part) => {
      const angle = from + turn * part;
      show({ ...shot, dx: Math.cos(angle), dy: Math.sin(angle), power: 0 }, white);
      if (isCalling()) callAt(shot.pocket);
    });
    await stage.wait(reducedMotion.matches ? 60 : 220);
    await stage.tween(300 + shot.power * 260, (part) => {
      show({ ...shot, power: shot.power * part }, white);
      panel.setPower(shot.power * part);
      if (isCalling()) callAt(shot.pocket);
    });
    await stage.wait(reducedMotion.matches ? 40 : 130);
  }

  async function turn() {
    save();
    showTray();
    const who = tell(noteOf());
    const isAway = isFar && who !== mine && who !== WEB;
    const whose = who === WEB ? 'Le toca a la web.' : mode === 'solo' || (isFar && who === mine) ? 'Te toca.' : `Le toca a ${names[who]}.`;
    say(`${whose} ${noteOf()}.`);
    let shot;
    if (who === WEB) {
      [shot] = await stage.bound(Promise.all([decide(WEB, 'shot', () => ponder(state)), stage.wait(reducedMotion.matches ? 100 : 380)]));
      await webShot(shot);
    } else {
      if (!hinted && !isAway) {
        hinted = true;
        tell(window.matchMedia('(pointer: fine)').matches ? 'Apunta, aprieta y jala hacia atrás' : 'Gira con el dedo y baja el corazón');
      }
      const home = aimHome(state);
      if (!isAway) await enterCue(state.balls[0], home);
      else show({ ...home, power: 0, sx: 0, sy: 0 }, state.balls[0]);
      shot = await stage.bound(decide(who, 'shot', askShot, {
        watch({ aim }) {
          const [dx, dy, power, sx, sy, x, y, pocket] = aim;
          show({ dx, dy, power, sx, sy }, state.hand ? { x, y } : {});
          panel.setSpin(sx, sy);
          panel.setPower(power);
          if (isCalling() && pocket >= 0) callAt(pocket);
        },
      }));
      if (isAway && !reducedMotion.matches) {
        await stage.tween(120, () => show(shot, state.hand ? shot : {}));
        await stage.wait(90);
      }
    }
    panel.setPower(0);
    panel.look();
    if (who !== WEB) tell(noteOf());
    const before = state;
    const { ready, advance, end } = setOff(state, shot);
    state = ready;
    place();
    await swing(shot, advance);
    const { run, next, news } = end();
    hear('cue', 0.2 + shot.power * 0.7, 0.95 + shot.power * 0.1);
    navigator.vibrate?.(Math.round(6 + shot.power * 12));
    if (shot.power > 0.3) spray.burst('water', [ready.balls[0].x - shot.dx * BALL, ready.balls[0].y - shot.dy * BALL, BALL], { size: 0.009, high: 0.6, wide: 0.5, count: 10, long: 340 });
    await roll(run);
    clear();
    return { next, news, before };
  }

  async function after({ next, news, before }) {
    const { side } = before;
    const who = whoOf(before);
    if (news.isSoft) {
      state = again(next, random);
      expect(whoOf(state));
      showTurn({ mode, who, note: 'Saque flojo: se repite' });
      say('Saque flojo. Se vuelve a sacar.');
      flash('Se repite el saque', 'plain');
      await stage.wait(reducedMotion.matches ? 200 : 900);
      hideCues();
      await rackUp();
      return;
    }
    state = next;
    expect(state.over ? undefined : whoOf(state), state.over ? { winner: state.over.winner } : undefined);
    showTray(state);
    if (state.over) return;
    if (news.isBack) {
      balls[8].root.visible = true;
      await dropIn(8, state.balls[8]);
    }
    const words = [];
    if (news.foul) {
      words.push(`Falta: ${FOULS[news.foul]}`);
      flash('Falta', 'plain');
      hear('cloth', 0.3, 0.7);
      navigator.vibrate?.([10, 50, 10]);
    } else if (news.isPicked) {
      const kind = groupOf(state, side);
      words.push(isYou(side) ? `Eres de ${NAMES[kind]}` : `${nameOf(side)} ${isMany(side) ? 'son' : 'es'} de ${NAMES[kind]}`);
      flash(`${NAMES[kind][0].toUpperCase()}${NAMES[kind].slice(1)}`, coatOf(side));
      sound.play('charm', 0.34);
    } else if (news.goesOn && !news.isBack) {
      const own = news.sunk.filter(({ ball }) => groupOf(state, side) === undefined || kindOf(ball) === groupOf(state, side)).length;
      if (own > 1) flash(own > 2 ? `¡${own} de un tiro!` : '¡Dos de un tiro!', coatOf(side));
      if (own > 1 && who !== WEB) cheer?.(spotOf(MOUTHS[news.sunk[0].pocket]));
      if (isOnEight(state) && !isOnEight(before)) words.push('Solo falta la 8');
    }
    if (words.length) {
      showTurn({ mode, who, note: words.join('. ') });
      say(`${words.join('. ')}.`);
    }
    if (news.foul === 'white') await dropIn(0, state.balls[0]);
    else place();
    if (words.length) await stage.wait(reducedMotion.matches ? 500 : 1150);
  }

  function endOf() {
    const { winner, why } = state.over;
    const shooter = why === 'eight' ? winner : 1 - winner;
    const many = isMany(shooter);
    const did = isYou(shooter) ? 'Metiste' : `${nameOf(shooter)} ${many ? 'metieron' : 'metió'}`;
    const text = {
      eight: `${did} la 8 y ${isYou(shooter) ? 'cerraste' : many ? 'cerraron' : 'cerró'} la mesa.`,
      early: `${did} la 8 antes de tiempo.`,
      both: `${did} la 8 y la blanca se fue detrás.`,
      foul: `${did} la 8 con falta.`,
      pocket: `${did} la 8 en otra tronera.`,
    }[why];
    return { winner, text, at: [0, 0], coat: coatsOf[winner], names: namesOf, look: 'Ver la mesa' };
  }

  await inTurns(stage, bed.jobs);
  await inTurns(stage, ballJobs);
  await inTurns(stage, kit.jobs());
  stage.shine(SUN);
  place();
  hideCues();
  if (state.over) return undefined;
  if (isRehearsal) {
    cues.forEach(({ root, set }, i) => {
      root.visible = true;
      set(HEAD, i * 0.4, 1, 0, 0.2);
    });
    sight.show({
      way: [[-1, 0], [0, 0]], shove: [[0, 0], [0.4, 0.2]], after: [[0, 0], [0.2, -0.4]], rebound: [[1, 0], [1.4, 0.3]], ghost: [0, 0], isWrong: true,
    });
    callAt(0);
    clinks.ready(true);
    await stage.compile();
    return new Promise(nothing);
  }
  showTray();
  setBar({ body: tray.root });
  setSide(panel.root);
  panel.toggle(false);
  clear();
  await stage.compile();
  sound.stock(NOISES);
  while (!state.over) await after(await turn());
  keep();
  hideCues();
  clear();
  panel.toggle(false);
  showTurn({ mode });
  await stage.wait(reducedMotion.matches ? 200 : 700);
  return endOf();
}

export default {
  thick: 0.4,
  tilt: [0, 0],
  hasSign: true,
  isLate: true,
  bar: ['Mesa'],
  rules: { think },
  scene: { from: SUN, shaded: 4.4, fov: 8, turns: [-Math.PI / 2, 0] },
  frame: () => ({ size: [OUTER_LONG * 2, OUTER_WIDE * 2, TOP], at: [0, 0] }),
  play,
};
