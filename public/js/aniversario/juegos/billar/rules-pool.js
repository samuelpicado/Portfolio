import { neat, reach } from '../base/steady.js';
import {
  BALL, FOOT, HEAD, isFree, LONG, look, MOUTHS, WIDE,
} from './pool-bed.js';
import { prepare, strike } from './pool-balls.js';

const SNUG = BALL * 2 + 0.001;
const LOOSE = 0.0004;
const ROW = Math.sqrt(3) / 2;
const RAILED = 4;
const EIGHT = 8;
export const kindOf = (ball) => (ball === EIGHT ? 2 : Number(ball > EIGHT));
export const NAMES = ['lisas', 'rayadas'];
const OWN = [[1, 2, 3, 4, 5, 6, 7], [9, 10, 11, 12, 13, 14, 15]];

function rack(random) {
  const mixed = (list) => {
    const rest = [...list];
    return list.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0]);
  };
  const [plain, striped] = OWN.map(mixed);
  const [low, high] = random() < 0.5 ? [plain, striped] : [striped, plain];
  const spots = Array(15);
  spots[4] = EIGHT;
  spots[10] = low.pop();
  spots[14] = high.pop();
  const rest = mixed([...low, ...high]);
  for (let i = 0; i < 15; i += 1) spots[i] ??= rest.pop();
  const balls = Array(16);
  balls[0] = { x: HEAD, y: 0, isOn: true };
  let at = 0;
  for (let row = 0; row < 5; row += 1) {
    for (let i = 0; i <= row; i += 1) {
      balls[spots[at]] = { x: neat(FOOT + row * SNUG * ROW + random() * LOOSE), y: neat((i - row / 2) * SNUG + (random() - 0.5) * LOOSE), isOn: true };
      at += 1;
    }
  }
  return balls;
}

export const begin = ({ first = 0, random, call = 'free' }) => ({
  balls: rack(random), side: first, breaker: first, own: null, phase: 'break', hand: 'head', call, shots: 0, turns: 0,
});
export const targetsOf = (state, side = state.side) => {
  const { balls, own } = state;
  if (own === null) return balls.flatMap(({ isOn }, i) => (isOn && i && i !== EIGHT ? [i] : []));
  const left = OWN[side ? 1 - own : own].filter((i) => balls[i].isOn);
  return left.length ? left : [EIGHT];
};
export const groupOf = (state, side) => (state.own === null ? undefined : side ? 1 - state.own : state.own);
export const isOnEight = (state) => state.own !== null && targetsOf(state)[0] === EIGHT;
export const isRight = (state, ball) => state.phase === 'break' || targetsOf(state).includes(ball);

export function settle(balls, x, y, { hand = 'free', but = 0 } = {}) {
  const most = hand === 'head' ? HEAD : LONG - BALL;
  const inside = (px, py) => [Math.min(most, Math.max(BALL - LONG, px)), Math.min(WIDE - BALL, Math.max(BALL - WIDE, py))];
  const [sx, sy] = inside(x, y);
  if (isFree(balls, sx, sy, but)) return { x: neat(sx, 1e4), y: neat(sy, 1e4) };
  let least = Infinity;
  let found = { x: HEAD, y: 0 };
  for (let ring = 1; ring < 60; ring += 1) {
    const far = ring * 0.03;
    if (far > least) break;
    for (let i = 0; i < 32; i += 1) {
      const angle = (i / 32) * Math.PI * 2;
      const [px, py] = inside(sx + Math.cos(angle) * far, sy + Math.sin(angle) * far).map((value) => neat(value, 1e4));
      const away = reach(px - sx, py - sy);
      if (away < least && isFree(balls, px, py, but)) [least, found] = [away, { x: px, y: py }];
    }
  }
  return found;
}
function respot(balls) {
  for (let x = FOOT; x <= LONG - BALL; x += 0.02) if (isFree(balls, x, 0, EIGHT)) return { x: neat(x), y: 0, isOn: true };
  for (let x = FOOT; x >= BALL - LONG; x -= 0.02) if (isFree(balls, x, 0, EIGHT)) return { x: neat(x), y: 0, isOn: true };
  return { x: FOOT, y: 0, isOn: true };
}

export const placed = (state, { x, y }) => ({ ...state, balls: state.balls.map((ball, i) => (i || x === undefined ? ball : { x, y, isOn: true })) });

export function judge(state, run, pocket) {
  const { side, phase } = state;
  const targets = targetsOf(state);
  const sunk = run.sunk.filter(({ ball }) => ball);
  const isBreak = phase === 'break';
  let foul;
  if (run.sunk.some(({ ball }) => !ball)) foul = 'white';
  else if (run.first === undefined) foul = 'air';
  else if (!isBreak && !targets.includes(run.first)) foul = 'wrong';
  else if (!isBreak && !sunk.length && !run.railed) foul = 'rail';
  const eight = sunk.find(({ ball }) => ball === EIGHT);
  const next = { ...state, balls: run.balls, shots: state.shots + 1, turns: state.turns + (state.side ? 0 : 1), hand: null, phase: 'play' };
  const news = { foul, sunk, side };
  if (isBreak && !foul && !sunk.length && run.railed < RAILED) return { next, news: { ...news, isSoft: true } };
  if (eight && !isBreak) {
    const isWon = !foul && targets[0] === EIGHT && (state.call !== 'called' || eight.pocket === pocket);
    const winner = isWon ? side : 1 - side;
    const why = isWon ? 'eight' : foul === 'white' ? 'both' : targets[0] !== EIGHT ? 'early' : foul ? 'foul' : 'pocket';
    return { next: { ...next, over: { winner, why } }, news: { ...news, over: { winner, why } } };
  }
  if (eight) {
    next.balls = next.balls.map((ball, i) => (i === EIGHT ? respot(next.balls) : ball));
    news.isBack = true;
  }
  const colored = sunk.filter(({ ball }) => ball !== EIGHT);
  if (state.own === null && !isBreak && !foul && colored.length) {
    const kind = kindOf(colored[0].ball);
    next.own = side ? 1 - kind : kind;
    news.isPicked = true;
  }
  const mine = groupOf(next, side);
  const goesOn = !foul && (isBreak ? sunk.length > 0 : colored.some(({ ball }) => mine === undefined || kindOf(ball) === mine));
  if (!goesOn) next.side = 1 - side;
  if (foul) {
    next.hand = isBreak ? 'head' : 'free';
    if (foul === 'white') next.balls = next.balls.map((ball, i) => (i ? ball : { ...settle(next.balls, HEAD, 0, { hand: 'head' }), isOn: true }));
  }
  return { next, news: { ...news, goesOn } };
}
export function setOff(state, shot) {
  const ready = state.hand ? placed(state, shot) : state;
  const advance = prepare(ready.balls, shot);
  return {
    ready,
    advance,
    end() {
      const run = advance();
      return { run, ...judge(ready, run, shot.pocket) };
    },
  };
}
export function play(state, shot) {
  const { ready, end } = setOff(state, shot);
  return { ready, ...end() };
}
export const again = (state, random) => ({ ...begin({ first: 1 - state.breaker, random, call: state.call }), shots: state.shots, turns: state.turns });

const wayTo = (x, y, tx, ty) => {
  const long = reach(tx - x, ty - y) || 1;
  return [(tx - x) / long, (ty - y) / long, long];
};
function aims(balls, x, y, targets) {
  const found = [];
  targets.forEach((ball) => {
    const { x: bx, y: by } = balls[ball];
    MOUTHS.forEach(([px, py], pocket) => {
      const [gx, gy, far] = wayTo(bx, by, px, py);
      if (pocket % 3 === 1 && Math.abs(gy) < 0.42) return;
      const seen = look(balls, bx, by, gx, gy, [0, ball]);
      if (seen.pocket !== pocket && !(seen.ball === undefined && seen.far > far - 0.06)) return;
      const [tx, ty] = [bx - gx * BALL * 2, by - gy * BALL * 2];
      if (Math.abs(tx) > LONG - BALL * 0.98 || Math.abs(ty) > WIDE - BALL * 0.98) return;
      const [dx, dy, near] = wayTo(x, y, tx, ty);
      const full = dx * gx + dy * gy;
      if (full < 0.2) return;
      const first = look(balls, x, y, dx, dy, [0]);
      if (first.ball !== ball) return;
      const hard = (far * near) / (full * full) + (1 - full) * 2.4;
      found.push({ ball, pocket, dx, dy, near, far, full, hard });
    });
  });
  return found.sort((one, other) => one.hard - other.hard);
}
const EASE = { easy: { stray: 0.036, tries: 2, paces: 1 }, normal: { stray: 0.012, tries: 5, paces: 3 }, hard: { stray: 0.0016, tries: 9, paces: 5 } };
const bend = (dx, dy, by) => {
  const long = Math.sqrt(1 + by * by);
  return { dx: neat((dx - dy * by) / long), dy: neat((dy + dx * by) / long) };
};

function worth(state, shot, random) {
  const { next, news, run } = play(state, shot);
  if (news.over) return news.over.winner === state.side ? 1000 : -1000;
  if (news.isSoft) return -60;
  let value = news.foul ? -80 : 0;
  value += news.sunk.reduce((sum, { ball }) => sum + (ball === EIGHT ? 0 : groupOf(next, state.side) === undefined || kindOf(ball) === groupOf(next, state.side) ? 24 : -14), 0);
  const { x, y, isOn } = next.balls[0];
  if (!isOn) return value;
  const mine = aims(next.balls, x, y, targetsOf(next, next.side));
  const ease = mine.length ? 26 / (1 + mine[0].hard * 0.6) + Math.min(3, mine.length) : 0;
  return value + (next.side === state.side ? 20 + ease : -ease * 0.8) - run.length * 0.002 + random() * 0.4;
}

export function think(state, level = 'normal', random = Math.random) {
  const { stray, tries, paces } = EASE[level] ?? EASE.normal;
  const wild = () => (random() + random() + random() - 1.5) * stray * 1.15;
  const called = (shot, pocket) => ({ ...shot, pocket });
  if (state.phase === 'break') {
    const y = neat((random() - 0.5) * 1.5, 1e3);
    const [dx, dy] = wayTo(HEAD, y, FOOT - 0.04, neat((random() - 0.5) * 0.05, 1e4));
    return {
      x: HEAD, y, ...bend(dx, dy, wild() * 0.4), power: level === 'easy' ? 0.82 : 0.98, sx: 0, sy: 0.12,
    };
  }
  const targets = targetsOf(state);
  const spots = [];
  if (state.hand) {
    targets.forEach((ball) => {
      const { x: bx, y: by } = state.balls[ball];
      MOUTHS.forEach(([px, py]) => {
        const [gx, gy] = wayTo(bx, by, px, py);
        [0.75, 1.3].forEach((away) => [-0.2, 0, 0.2].forEach((aside) => {
          const [x, y] = [bx - gx * away - gy * aside, by - gy * away + gx * aside].map((value) => neat(value, 1e4));
          if (isFree(state.balls, x, y) && (state.hand !== 'head' || x <= HEAD)) spots.push({ x, y });
        }));
      });
    });
    const home = settle(state.balls, HEAD, 0, { hand: state.hand });
    spots.push(home);
  } else spots.push({ x: state.balls[0].x, y: state.balls[0].y });
  let options = spots.flatMap((spot) => aims(placed(state, spot).balls, spot.x, spot.y, targets).slice(0, 4).map((aim) => ({ ...aim, spot })));
  options = options.sort((one, other) => one.hard - other.hard).slice(0, tries);
  const list = options.flatMap(({
    spot, dx, dy, near, far, full, pocket,
  }) => {
    const need = Math.min(0.8, 0.13 + (far / full + near * 0.5) * 0.052);
    return [[0, 0], [0.16, 0], [0.05, -0.6], [0.05, 0.6], [0.3, -0.3]].slice(0, paces).map(([more, sy]) => called({
      ...(state.hand ? spot : {}), dx: neat(dx), dy: neat(dy), power: neat(Math.min(1, need + more), 1e3), sx: 0, sy,
    }, pocket));
  });
  const spot = spots.at(-1);
  if (list.length < 3) {
    const from = placed(state, spot).balls;
    const count = level === 'easy' ? 60 : 180;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const [dx, dy] = [neat(Math.cos(angle)), neat(Math.sin(angle))];
      const seen = look(from, spot.x, spot.y, dx, dy, [0]);
      if (seen.pocket !== undefined || (seen.ball !== undefined && !targets.includes(seen.ball))) continue;
      list.push(called({ ...(state.hand ? spot : {}), dx, dy, power: seen.ball === undefined ? 0.42 : 0.3, sx: 0, sy: 0 }, 0));
    }
  }
  const ready = state;
  let most = -Infinity;
  let best = list[0] ?? { ...(state.hand ? spot : {}), dx: 1, dy: 0, power: 0.4, sx: 0, sy: 0, pocket: 0 };
  list.forEach((shot) => {
    const value = worth(ready, shot, random);
    if (value > most) [most, best] = [value, shot];
  });
  return { ...best, ...bend(best.dx, best.dy, wild()) };
}
