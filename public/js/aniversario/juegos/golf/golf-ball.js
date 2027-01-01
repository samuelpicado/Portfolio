import { neat, reach } from '../base/steady.js';
import { BALL, CUP, DEPTH } from './golf-ground.js';

const STEP = 1 / 240;
const EVERY = 4;
export const BEAT = STEP * EVERY;
const PULL = 11;
const ROLL = (PULL * 5) / 7;
const TURF = 1.25;
const SAND = 7.5;
const ICE = 0.3;
const FLING = 1.5;
const DRAG = 0.16;
const WALL = 0.8;
const LONGEST = 16;
const PATIENT = 26;
const SLOWEST = 0.35;
export const FASTEST = 7.4;

export const paceOf = (power) => SLOWEST + (FASTEST - SLOWEST) * power * (0.56 + 0.44 * power);

function meet(ball, nx, ny, bounce, vx = 0, vy = 0) {
  const into = (ball.vx - vx) * nx + (ball.vy - vy) * ny;
  if (into >= 0) return 0;
  ball.vx -= (1 + bounce) * into * nx;
  ball.vy -= (1 + bounce) * into * ny;
  const along = -ball.vx * ny + ball.vy * nx;
  ball.vx += along * ny * 0.03;
  ball.vy -= along * nx * 0.03;
  return -into;
}

function touchLine(ball, ax, ay, bx, by, thick) {
  const [dx, dy] = [bx - ax, by - ay];
  const part = Math.max(0, Math.min(1, ((ball.x - ax) * dx + (ball.y - ay) * dy) / (dx * dx + dy * dy)));
  const [x, y] = [ball.x - ax - dx * part, ball.y - ay - dy * part];
  const away = reach(x, y);
  return away < BALL + thick && away > 1e-9 ? { nx: x / away, ny: y / away, deep: BALL + thick - away } : undefined;
}
function touchArc(ball, { x, y, radius, ax, ay, bx, by, way }) {
  const [dx, dy] = [ball.x - x, ball.y - y];
  const away = reach(dx, dy);
  if (Math.abs(away - radius) >= BALL || away < 1e-9) return undefined;
  const [ux, uy] = [dx / away, dy / away];
  if ((ax * uy - ay * ux) * way < 0 || (ux * by - uy * bx) * way < 0) return undefined;
  const side = away < radius ? -1 : 1;
  return { nx: ux * side, ny: uy * side, deep: BALL - Math.abs(away - radius) };
}

export function strike(ground, start, who, {
  dx, dy, power, clock,
}, longest = PATIENT) {
  const [cupX, cupY, cupZ] = ground.cup;
  const balls = start.map((ball) => ({
    ...ball, z: ball.isOn ? ground.height(ball.x, ball.y) : 0, vx: 0, vy: 0, vz: 0, isAir: false, isDown: Boolean(ball.isIn), isStill: true, last: 0,
  }));
  const pace = paceOf(power);
  const mine = balls[who];
  mine.vx = dx * pace;
  mine.vy = dy * pace;
  mine.isStill = false;
  const events = [];
  const frames = [];
  const tell = (kind, ball, force = 1, more) => {
    const i = balls.indexOf(ball);
    events.push({ at: frames.length, kind, ball: i, force: Math.min(1, force), ...more });
  };
  const note = () => frames.push(balls.map((ball) => [ball.x, ball.y, ball.z, ball.rail ? (ball.rail.own.isHidden ? 2 : 1) : 0]));

  function bump(ball, touch, bounce, {
    vx = 0, vy = 0, kind = 'wall', kick = 0, look,
  } = {}) {
    ball.x += touch.nx * touch.deep;
    ball.y += touch.ny * touch.deep;
    const force = meet(ball, touch.nx, touch.ny, bounce, vx, vy);
    if (kick && force > 0.05) {
      ball.vx += touch.nx * kick;
      ball.vy += touch.ny * kick;
    }
    if (force > 0.12) tell(kind, ball, force / 4, { look });
    return force;
  }

  function ride(ball) {
    const { own } = ball.rail;
    const { slope } = own.at(Math.max(0, Math.min(own.long, ball.rail.s)));
    ball.rail.pace -= ROLL * slope * STEP;
    const drag = 0.5 * STEP;
    ball.rail.pace = Math.abs(ball.rail.pace) <= drag ? 0 : ball.rail.pace - Math.sign(ball.rail.pace) * drag;
    if (ball.rail.pace) ball.rail.heading = Math.sign(ball.rail.pace);
    else if (Math.abs(slope) < 0.07) ball.rail.pace = ball.rail.heading * 0.4;
    ball.rail.s += ball.rail.pace * STEP;
    const { s } = ball.rail;
    if (s <= 0 || s >= own.long) {
      const end = own.ends[s <= 0 ? 0 : 1];
      const out = Math.max(0.35, Math.abs(ball.rail.pace)) * 0.96;
      ball.x = end.at[0] - end.way[0] * (BALL + 0.015);
      ball.y = end.at[1] - end.way[1] * (BALL + 0.015);
      ball.z = ground.height(ball.x, ball.y);
      ball.vx = -end.way[0] * out;
      ball.vy = -end.way[1] * out;
      ball.vz = 0;
      ball.isAir = false;
      tell('out', ball, out / 5);
      ball.rail = undefined;
      return;
    }
    const spot = own.at(s);
    ball.rail.aside *= 0.97;
    ball.x = spot.x + ball.rail.nx * ball.rail.aside;
    ball.y = spot.y + ball.rail.ny * ball.rail.aside;
    ball.z = spot.z;
  }

  function board(ball) {
    if (ball.isAir) return false;
    return ground.rails.some((own) => own.ends.some((end) => {
      if (end.isShut) return false;
      const [x, y] = [ball.x - end.at[0], ball.y - end.at[1]];
      const ahead = x * end.way[0] + y * end.way[1];
      const aside = -x * end.way[1] + y * end.way[0];
      const pace = ball.vx * end.way[0] + ball.vy * end.way[1];
      if (pace < 0.02 || Math.abs(aside) > own.mouth || ahead < -BALL * 1.05 || ahead > 0.12) return false;
      ball.rail = {
        own, s: end.from + end.sign * 0.002, pace: end.sign * pace, heading: end.sign, aside, nx: -end.way[1], ny: end.way[0],
      };
      tell('in', ball, pace / 5, { rail: ground.rails.indexOf(own) });
      return true;
    }));
  }

  function drop(ball, away) {
    const [ux, uy] = away > 1e-9 ? [(ball.x - cupX) / away, (ball.y - cupY) / away] : [0, 0];
    const over = ball.z + BALL - cupZ;
    if (over > 0) {
      const gap = CUP - away;
      const size = Math.sqrt(gap * gap + over * over);
      if (size < BALL && size > 1e-9) {
        const [nr, nz] = [-gap / size, over / size];
        const deep = BALL - size;
        ball.x += ux * nr * deep;
        ball.y += uy * nr * deep;
        ball.z += nz * deep;
        const into = (ball.vx * ux + ball.vy * uy) * nr + ball.vz * nz;
        if (into < 0) {
          const push = -(into < -0.5 ? 1.3 : 1) * into;
          ball.vx += ux * nr * push;
          ball.vy += uy * nr * push;
          ball.vz += nz * push;
          if (into < -0.6) tell('rim', ball, -into / 4);
        }
      }
      return;
    }
    if (!ball.isCaught) {
      ball.isCaught = true;
      tell('cup', ball, reach(ball.vx, ball.vy) / 4 + 0.3);
    }
    if (away > CUP - BALL) {
      const deep = away - (CUP - BALL);
      ball.x -= ux * deep;
      ball.y -= uy * deep;
      const into = ball.vx * ux + ball.vy * uy;
      if (into > 0) {
        ball.vx -= 1.45 * into * ux;
        ball.vy -= 1.45 * into * uy;
        if (into > 0.3) tell('rattle', ball, into / 3);
      }
    }
    if (ball.z > cupZ - DEPTH) return;
    ball.z = cupZ - DEPTH;
    if (ball.vz < -0.7) {
      tell('rattle', ball, -ball.vz / 3);
      ball.vz *= -0.32;
    } else ball.vz = 0;
    ball.vx *= 0.96;
    ball.vy *= 0.96;
    if (!ball.vz && reach(ball.vx, ball.vy) < 0.12) {
      ball.isDown = true;
      ball.isStill = true;
      ball.isIn = true;
    }
  }

  function sinkIn(ball) {
    tell('splash', ball, 0.5 + reach(ball.vx, ball.vy) / 8);
    ball.isWet = true;
    ball.isStill = true;
    ball.vx = 0;
    ball.vy = 0;
  }

  function roll(ball) {
    if (ball.rail) {
      ride(ball);
      return;
    }
    const away = reach(ball.x - cupX, ball.y - cupY);
    const isOver = away < CUP && ball.z < cupZ + 0.05;
    const before = ball.z;
    if (ball.isAir || isOver || ball.isCaught) {
      ball.isAir = true;
      ball.vz -= PULL * STEP;
    } else {
      const [gx, gy] = ground.slope(ball.x, ball.y);
      const hold = ground.isSandy(ball.x, ball.y) ? SAND : ground.isSlick(ball.x, ball.y) ? ICE : TURF;
      const flow = ground.flowAt(ball.x, ball.y);
      const disc = ground.discAt(ball.x, ball.y);
      ball.vx -= ROLL * gx * STEP;
      ball.vy -= ROLL * gy * STEP;
      if (flow) {
        ball.vx += flow[0] * STEP;
        ball.vy += flow[1] * STEP;
      }
      if (disc) {
        ball.vx += ((ball.x - disc.at[0]) / disc.r) * FLING * STEP;
        ball.vy += ((ball.y - disc.at[1]) / disc.r) * FLING * STEP;
      }
      const [sx, sy] = disc ? [-disc.spin * (ball.y - disc.at[1]), disc.spin * (ball.x - disc.at[0])] : [0, 0];
      ball.vx -= sx;
      ball.vy -= sy;
      const pace = reach(ball.vx, ball.vy);
      const less = (hold + DRAG * pace) * STEP;
      if (pace <= less) {
        ball.vx = 0;
        ball.vy = 0;
        if (!disc && !flow && ROLL * reach(gx, gy) <= hold) {
          ball.isStill = true;
          return;
        }
      } else {
        ball.vx -= (ball.vx / pace) * less;
        ball.vy -= (ball.vy / pace) * less;
      }
      ball.vx += sx;
      ball.vy += sy;
    }
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    if (ball.isCaught || isOver) {
      ball.z += ball.vz * STEP;
      const now = reach(ball.x - cupX, ball.y - cupY);
      if (ball.isCaught || now < CUP) {
        drop(ball, now);
        return;
      }
    } else if (ball.isAir) ball.z += ball.vz * STEP;
    const floor = ground.height(ball.x, ball.y);
    if (!ball.isAir) {
      const fall = ball.vz - PULL * STEP;
      const free = before + fall * STEP;
      if (free > floor + 0.0006) {
        ball.isAir = true;
        ball.vz = fall;
        ball.z = free;
      } else {
        ball.vz = (floor - before) / STEP;
        ball.z = floor;
      }
    } else if (ball.z <= floor) {
      const [gx, gy] = ground.slope(ball.x, ball.y);
      const size = Math.sqrt(gx * gx + gy * gy + 1);
      const into = (-gx * ball.vx - gy * ball.vy + ball.vz) / size;
      ball.z = floor;
      if (into < 0) {
        const push = (-(into < -0.7 ? 1.34 : 1) * into) / size;
        ball.vx -= gx * push;
        ball.vy -= gy * push;
        ball.vz += push;
        if (into < -0.5) tell('land', ball, -into / 4);
      }
      if (into >= -0.7) {
        ball.isAir = false;
        ball.vz = gx * ball.vx + gy * ball.vy;
      }
    }
    if (!ball.isAir && ground.isWet(ball.x, ball.y)) sinkIn(ball);
  }

  function clash(ball, time) {
    if (ball.rail || ball.isCaught || ball.isWet || board(ball)) return;
    for (let i = 0; i < ground.lines.length; i += 1) {
      const { from, to, look } = ground.lines[i];
      const touch = touchLine(ball, from[0], from[1], to[0], to[1], 0);
      if (touch) bump(ball, touch, WALL, { look });
    }
    for (let i = 0; i < ground.arcs.length; i += 1) {
      const touch = touchArc(ball, ground.arcs[i]);
      if (touch) bump(ball, touch, WALL, { look: ground.arcs[i].look });
    }
    ground.cliffs.forEach(({ from, to, low, high }) => {
      if (ball.z > high - 0.012) return;
      const touch = touchLine(ball, from[0], from[1], to[0], to[1], 0);
      if (!touch) return;
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      const part = Math.max(0, Math.min(1, ((ball.x - from[0]) * dx + (ball.y - from[1]) * dy) / (dx * dx + dy * dy)));
      if (ball.z > low + (high - low) * part * part - 0.012) return;
      bump(ball, { ...touch, deep: Math.min(0.006, touch.deep) }, WALL);
    });
    ground.rounds.forEach(({
      at: [x, y], r, kick, look,
    }, i) => {
      const [dx, dy] = [ball.x - x, ball.y - y];
      const away = reach(dx, dy);
      if (away >= r + BALL || away < 1e-9) return;
      const force = bump(ball, { nx: dx / away, ny: dy / away, deep: r + BALL - away }, kick ? 0.85 : 0.6, { kind: kick ? 'bumper' : 'post', kick, look });
      if (kick && force > 0.12) events.at(-1).round = i;
    });
    ground.movers.forEach((mover) => {
      if (!mover.zone(ball.x, ball.y)) return;
      if (mover.holds?.(ball.x, ball.y, time)) {
        const [ox, oy] = mover.wayOut(ball.x, ball.y);
        ball.x += ox * 0.008;
        ball.y += oy * 0.008;
        ball.vx = ox * 0.9;
        ball.vy = oy * 0.9;
        ball.isStill = false;
        return;
      }
      mover.bodies(time).forEach(({
        ax, ay, bx, by, thick, cx, cy, vx, vy, spin,
      }) => {
        const touch = touchLine(ball, ax, ay, bx, by, thick);
        if (!touch) return;
        ball.isStill = false;
        ball.isHit = true;
        const [x, y] = [ball.x - touch.nx * BALL - cx, ball.y - touch.ny * BALL - cy];
        bump(ball, touch, 0.45, { vx: vx - spin * y, vy: vy + spin * x, kind: mover.kind, look: mover.look });
        if (!mover.way) return;
        const [ox, oy] = mover.wayOut(ball.x, ball.y);
        const want = 0.35 + reach(vx, vy) * 0.6;
        const more = want - (ball.vx * ox + ball.vy * oy);
        if (more <= 0) return;
        ball.vx += ox * more;
        ball.vy += oy * more;
      });
    });
  }

  function knock() {
    const [one, other] = balls;
    if (!other || !one.isOn || !other.isOn || one.rail || other.rail || one.isDown || other.isDown || one.isWet || other.isWet || one.isCaught || other.isCaught) return;
    const [dx, dy, dz] = [other.x - one.x, other.y - one.y, other.z - one.z];
    const away = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (away >= BALL * 2 || away < 1e-9) return;
    const flat = reach(dx, dy) || 1e-9;
    const [nx, ny] = [dx / flat, dy / flat];
    const deep = (BALL * 2 - away) / 2;
    one.x -= nx * deep;
    one.y -= ny * deep;
    other.x += nx * deep;
    other.y += ny * deep;
    const into = (one.vx - other.vx) * nx + (one.vy - other.vy) * ny;
    if (into <= 0) return;
    const push = into * 0.96;
    one.vx -= push * nx;
    one.vy -= push * ny;
    other.vx += push * nx;
    other.vy += push * ny;
    one.isStill = false;
    other.isStill = false;
    if (into > 0.06) tell('knock', one, into / 4);
  }

  const crossing = (ball) => ground.movers.find((mover) => mover.placeAt && mover.zone(ball.x, ball.y));
  const isLively = (ball) => ball.isOn && !ball.isDown && !ball.isWet;
  let time = clock;
  let marks = [];
  note();
  for (let step = 1; step * STEP < longest; step += 1) {
    time += STEP;
    balls.forEach((ball) => {
      if (!isLively(ball)) return;
      if (!ball.isStill) roll(ball);
      if (isLively(ball)) clash(ball, time);
    });
    knock();
    if (step % EVERY) continue;
    note();
    if (step % 240 === 0) {
      balls.forEach((ball, i) => {
        const mark = marks[i];
        const mover = mark && ball.isHit && isLively(ball) && !ball.isCaught && !ball.rail && reach(ball.x - mark[0], ball.y - mark[1]) < 0.3 ? ground.movers.find(({ zone }) => zone(ball.x, ball.y)) : undefined;
        ball.held = mover ? (ball.held ?? 0) + 1 : 0;
        ball.isHit = false;
        ball.wait = ball.isStill && isLively(ball) && !ball.isCaught && crossing(ball) ? (ball.wait ?? 0) + 1 : 0;
        if (ball.wait >= 2) {
          const [ox, oy] = crossing(ball).wayOut(ball.x, ball.y);
          ball.vx = ox * 0.9;
          ball.vy = oy * 0.9;
          ball.isStill = false;
          ball.wait = 0;
          return;
        }
        if (ball.held >= 3) {
          const [ox, oy] = mover.wayOut(ball.x, ball.y);
          ball.vx = ox * 0.9;
          ball.vy = oy * 0.9;
          ball.isStill = false;
          ball.held = 0;
          return;
        }
        if (mark && isLively(ball) && !ball.isCaught && !ball.rail && reach(ball.x - mark[0], ball.y - mark[1]) < 0.02) {
          ball.isStill = true;
          ball.isAir = false;
        }
      });
      marks = balls.map((ball) => [ball.x, ball.y]);
    }
    const isLate = step * STEP > LONGEST;
    if (balls.every((ball) => !isLively(ball) || (ball.isStill && (!ground.movers.some((mover) => mover.zone(ball.x, ball.y)) || step * STEP > PATIENT - 0.1)))) break;
    if (isLate) balls.forEach((ball) => {
      if (!isLively(ball) || ball.isStill || ball.rail || ball.isCaught) return;
      ball.vx *= 0.97;
      ball.vy *= 0.97;
    });
  }
  return {
    frames, events, clock: neat(time, 1000), balls: balls.map(({ x, y, isOn, isIn, isWet }, i) => (isWet ? { ...start[i], isWet: true } : { x: neat(x, 1e4), y: neat(y, 1e4), isOn, isIn: Boolean(isIn) })),
  };
}
