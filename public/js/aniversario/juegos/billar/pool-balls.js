import { neat } from '../base/steady.js';
import {
  BALL, LONG, pocketAt, WALLS, WIDE,
} from './pool-bed.js';

export const BEAT = 1 / 60;
const PARTS = 8;
const STEP = BEAT / PARTS;
const PATIENT = 60 * 26;
const SLIDE = 7.4;
const ROLL = 0.66;
const TWIRL = 26;
const QUIET = 0.045;
const [SPRING, GRIP] = [0.95, 0.17];
const LEAST = 0.9;
const MOST = 28;
const CROWD = 500;
const SOFT = 160;
const STIFF = 1.4e8;
const YIELD = 0.9;
const SNUG = 0.012;
const BRISK = 0.8;
const near = BALL * 2;

export const paceOf = (power) => LEAST + (MOST - LEAST) * (0.42 * power + 0.58 * power * power);
const isMoving = (ball) => ball.vx !== 0 || ball.vy !== 0 || ball.wx !== 0 || ball.wy !== 0;

function drag(ball) {
  if (ball.wz) ball.wz = Math.abs(ball.wz) <= TWIRL * STEP ? 0 : ball.wz - Math.sign(ball.wz) * TWIRL * STEP;
  const [ux, uy] = [ball.vx - BALL * ball.wy, ball.vy + BALL * ball.wx];
  const slip = Math.sqrt(ux * ux + uy * uy);
  if (slip > 3.5 * SLIDE * STEP) {
    const [ax, ay] = [(-ux / slip) * SLIDE * STEP, (-uy / slip) * SLIDE * STEP];
    ball.vx += ax;
    ball.vy += ay;
    ball.wx += (2.5 / BALL) * ay;
    ball.wy -= (2.5 / BALL) * ax;
    return;
  }
  ball.vx -= (2 / 7) * ux;
  ball.vy -= (2 / 7) * uy;
  const pace = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  const left = pace - ROLL * STEP;
  if (left < QUIET) {
    [ball.vx, ball.vy, ball.wx, ball.wy] = [0, 0, 0, 0];
    return;
  }
  ball.vx *= left / pace;
  ball.vy *= left / pace;
  ball.wx = -ball.vy / BALL;
  ball.wy = ball.vx / BALL;
}

function meetBall(one, other, most) {
  const [px, py] = [other.x - one.x, other.y - one.y];
  const [vx, vy] = [one.vx - other.vx, one.vy - other.vy];
  const closing = px * vx + py * vy;
  if (closing <= 1e-9) return Infinity;
  const apart = px * px + py * py - near * near;
  if (apart <= 0) return 0;
  const pace = vx * vx + vy * vy;
  const under = closing * closing - pace * apart;
  if (under < 0) return Infinity;
  const at = (closing - Math.sqrt(under)) / pace;
  return at <= most ? Math.max(0, at) : Infinity;
}

function meetWall(ball, wall, most) {
  const closing = ball.vx * wall.nx + ball.vy * wall.ny;
  let least = Infinity;
  if (closing < -1e-9) {
    const away = (ball.x - wall.ax) * wall.nx + (ball.y - wall.ay) * wall.ny;
    const at = (BALL - away) / closing;
    if (away > -BALL * 0.5 && at <= most) {
      const time = Math.max(0, at);
      const along = (ball.x + ball.vx * time - wall.ax) * wall.tx + (ball.y + ball.vy * time - wall.ay) * wall.ty;
      if (along >= 0 && along <= wall.long) least = time;
    }
  }
  return least;
}
function meetTip(ball, x, y, most) {
  const [px, py] = [x - ball.x, y - ball.y];
  const closing = px * ball.vx + py * ball.vy;
  if (closing <= 1e-9) return Infinity;
  const apart = px * px + py * py - BALL * BALL;
  if (apart <= 0) return 0;
  const pace = ball.vx * ball.vx + ball.vy * ball.vy;
  const under = closing * closing - pace * apart;
  if (under < 0) return Infinity;
  const at = (closing - Math.sqrt(under)) / pace;
  return at <= most ? Math.max(0, at) : Infinity;
}

function knock(one, other) {
  const [px, py] = [other.x - one.x, other.y - one.y];
  const long = Math.sqrt(px * px + py * py) || 1;
  const [nx, ny] = [px / long, py / long];
  const closing = (one.vx - other.vx) * nx + (one.vy - other.vy) * ny;
  const push = closing * (closing < 0.05 ? 0.5 : (1 + SPRING) / 2);
  one.vx -= push * nx;
  one.vy -= push * ny;
  other.vx += push * nx;
  other.vy += push * ny;
  return closing;
}
function bounce(ball, nx, ny) {
  const closing = -(ball.vx * nx + ball.vy * ny);
  const [tx, ty] = [-ny, nx];
  const along = ball.vx * tx + ball.vy * ty;
  const spring = Math.max(0.62, 0.88 - closing * 0.013);
  const slip = along - BALL * ball.wz;
  const rub = Math.min(GRIP * (1 + spring) * closing, Math.abs(slip) * (2 / 7)) * -Math.sign(slip);
  ball.wz -= (2.5 / BALL) * rub;
  ball.vx = nx * closing * spring + tx * (along + rub);
  ball.vy = ny * closing * spring + ty * (along + rub);
  ball.wx = ball.wx * 0.2 + (-ball.vy / BALL) * 0.62;
  ball.wy = ball.wy * 0.2 + (ball.vx / BALL) * 0.62;
  return closing;
}

function isPacked(balls, moving) {
  return moving.some((i) => {
    const ball = balls[i];
    const pace = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (pace < BRISK) return false;
    return balls.some((other, k) => {
      if (k === i || !other.isOn) return false;
      const [px, py] = [other.x - ball.x, other.y - ball.y];
      const away = Math.sqrt(px * px + py * py);
      if (away > near + pace * STEP * 1.5 || (px * (ball.vx - other.vx) + py * (ball.vy - other.vy)) / away < BRISK) return false;
      return balls.some((more, m) => m !== i && m !== k && more.isOn && Math.abs(more.x - other.x) < near + SNUG && Math.abs(more.y - other.y) < near + SNUG && (more.x - other.x) ** 2 + (more.y - other.y) ** 2 < (near + SNUG) ** 2);
    });
  });
}
function squeeze(balls, held, onTouch, onRail) {
  const time = STEP / SOFT;
  const pairs = [];
  balls.forEach((one, i) => balls.forEach((other, k) => {
    if (k > i && one.isOn && other.isOn && Math.abs(one.x - other.x) < 0.42 && Math.abs(one.y - other.y) < 0.42) pairs.push([i, k]);
  }));
  for (let turn = 0; turn < SOFT; turn += 1) {
    for (let p = 0; p < pairs.length; p += 1) {
      const [i, k] = pairs[p];
      const [one, other] = [balls[i], balls[k]];
      const [px, py] = [other.x - one.x, other.y - one.y];
      const square = px * px + py * py;
      const key = i * 16 + k;
      if (square >= near * near) held.delete(key);
      else {
        const away = Math.sqrt(square);
        const [nx, ny] = [px / away, py / away];
        const deep = near - away;
        const closing = (one.vx - other.vx) * nx + (one.vy - other.vy) * ny;
        if (!held.has(key)) {
          held.add(key);
          if (closing > 0) onTouch(i, k, closing);
        }
        const push = STIFF * deep * Math.sqrt(deep) * (closing > 0 ? 1 : YIELD) * time;
        one.vx -= push * nx;
        one.vy -= push * ny;
        other.vx += push * nx;
        other.vy += push * ny;
      }
    }
    balls.forEach((ball, i) => {
      if (!ball.isOn || (!ball.vx && !ball.vy)) return;
      if (Math.abs(ball.x) > LONG - near || Math.abs(ball.y) > WIDE - near) {
        WALLS.forEach((wall) => { if (meetWall(ball, wall, time) <= time) onRail(i, bounce(ball, wall.nx, wall.ny)); });
      }
      ball.x += ball.vx * time;
      ball.y += ball.vy * time;
    });
  }
}

function* rolling(start, {
  dx, dy, power, sx = 0, sy = 0,
}, { isBlind = false, longest = PATIENT } = {}) {
  const balls = start.map(({ x, y, isOn }) => ({
    x, y, isOn, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0,
  }));
  const pace = paceOf(power);
  const whirl = (1.25 * pace) / BALL;
  Object.assign(balls[0], {
    vx: dx * pace, vy: dy * pace, wx: -dy * whirl * sy, wy: dx * whirl * sy, wz: -whirl * sx,
  });
  const events = [];
  const frames = [];
  const sunk = [];
  const railed = new Set();
  let first;
  let isTouched = false;
  const held = new Set();
  let frame = 0;
  const tell = (event) => { if (!isBlind) events.push({ at: frame, ...event }); };
  const keep = () => {
    if (isBlind) return;
    const row = new Float32Array(balls.length * 5);
    balls.forEach((ball, i) => row.set([ball.x, ball.y, ball.wx, ball.wy, ball.wz], i * 5));
    frames.push(row);
  };
  keep();
  let moving = [0];
  const touch = (i, k, force) => {
    if (i === 0 && !isTouched) [first, isTouched] = [k, true];
    if (force > 0.05) tell({ kind: 'ball', ball: i, other: k, force });
  };
  const rub = (i, force) => {
    if (isTouched) railed.add(i);
    if (force > 0.08) tell({ kind: 'rail', ball: i, force });
  };
  while (frame < longest) {
    for (let part = 0; part < PARTS; part += 1) {
      moving = [];
      for (let i = 0; i < balls.length; i += 1) {
        const ball = balls[i];
        if (!ball.isOn) continue;
        if (isMoving(ball)) {
          drag(ball);
          if (isMoving(ball)) moving.push(i);
        }
      }
      if (!moving.length) break;
      let left = STEP;
      if (held.size || isPacked(balls, moving)) {
        squeeze(balls, held, touch, rub);
        moving = balls.flatMap((ball, i) => (ball.isOn && isMoving(ball) ? [i] : []));
        left = 0;
      }
      for (let turn = 0; turn < CROWD && left > 0; turn += 1) {
        let least = left;
        let hit;
        for (let m = 0; m < moving.length; m += 1) {
          const i = moving[m];
          const ball = balls[i];
          const stretch = (Math.abs(ball.vx) + Math.abs(ball.vy)) * left + near + 0.02;
          for (let k = 0; k < balls.length; k += 1) {
            const other = balls[k];
            if (k === i || !other.isOn || (k < i && isMoving(other))) continue;
            const room = stretch + (Math.abs(other.vx) + Math.abs(other.vy)) * left;
            if (Math.abs(other.x - ball.x) > room || Math.abs(other.y - ball.y) > room) continue;
            const at = meetBall(ball, other, least);
            if (at < least || (at === 0 && !hit)) [least, hit] = [at, { i, k }];
          }
          if (Math.abs(ball.x) > LONG - stretch || Math.abs(ball.y) > WIDE - stretch) {
            for (let w = 0; w < WALLS.length; w += 1) {
              const wall = WALLS[w];
              const at = meetWall(ball, wall, least);
              if (at < least) [least, hit] = [at, { i, nx: wall.nx, ny: wall.ny, isNose: wall.isNose }];
              const tip = meetTip(ball, wall.ax, wall.ay, least);
              if (tip < least) [least, hit] = [tip, { i, x: wall.ax, y: wall.ay }];
              const end = meetTip(ball, wall.bx, wall.by, least);
              if (end < least) [least, hit] = [end, { i, x: wall.bx, y: wall.by }];
            }
          }
          if (least === 0 && hit) break;
        }
        for (let m = 0; m < moving.length; m += 1) {
          const ball = balls[moving[m]];
          ball.x += ball.vx * least;
          ball.y += ball.vy * least;
        }
        left -= least;
        if (!hit) break;
        const ball = balls[hit.i];
        if (hit.k !== undefined) {
          const force = knock(ball, balls[hit.k]);
          if (!moving.includes(hit.k)) moving.push(hit.k);
          touch(...(hit.k ? [hit.i, hit.k] : [0, hit.i]), force);
        } else {
          let { nx, ny } = hit;
          if (nx === undefined) {
            nx = (ball.x - hit.x) / BALL;
            ny = (ball.y - hit.y) / BALL;
          }
          rub(hit.i, bounce(ball, nx, ny));
        }
      }
      for (let m = 0; m < moving.length; m += 1) {
        const i = moving[m];
        const ball = balls[i];
        if (Math.abs(ball.x) < LONG - 0.25 && Math.abs(ball.y) < WIDE - 0.12) continue;
        const pocket = pocketAt(ball.x, ball.y);
        if (pocket < 0) continue;
        sunk.push({ ball: i, pocket });
        tell({
          kind: 'pocket', ball: i, pocket, force: Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy), x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy,
        });
        ball.isOn = false;
      }
    }
    frame += 1;
    keep();
    if (!moving.length) break;
    yield;
  }
  return {
    frames, events, sunk, first, railed: railed.size, length: frame, balls: balls.map(({ x, y, isOn }) => ({ x: neat(x, 1e5), y: neat(y, 1e5), isOn })),
  };
}

export function prepare(start, shot, options) {
  const steps = rolling(start, shot, options);
  let run;
  return function advance(spare = Infinity) {
    const limit = performance.now() + spare;
    while (!run) {
      const { done, value } = steps.next();
      if (done) run = value;
      else if (spare !== Infinity && performance.now() > limit) return undefined;
    }
    return run;
  };
}
export const strike = (start, shot, options) => prepare(start, shot, options)();
