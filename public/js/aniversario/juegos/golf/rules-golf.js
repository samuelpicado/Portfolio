import { neat, reach } from '../base/steady.js';
import { BALL, edgeOf, isInside } from './golf-ground.js';
import { HOLES, MAPS } from './golf-holes.js';
import { strike } from './golf-ball.js';

export const LIMIT = 7;
const APART = BALL * 2 + 0.012;
const AROUND = Array.from({ length: 48 }, (_, i) => {
  const [ring, side] = [1 + Math.floor(i / 8), i % 8];
  const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]][side];
  return [dx * ring * 0.09, dy * ring * 0.09];
});
const empty = () => ({ x: 0, y: 0, isOn: false, isIn: false });

export const holeOf = (state) => HOLES[state.holes[state.at]];
export const parOf = (state, upTo = state.holes.length) => state.holes.slice(0, upTo).reduce((sum, i) => sum + HOLES[i].par, 0);
export const totalOf = (state, who = 0) => state.card[who].reduce((sum, shots) => sum + shots, 0);
export const ballOf = (state) => (state.balls.length > 1 ? state.side : 0);

const holesOf = (map) => HOLES.flatMap((hole, i) => (hole.map === map ? [i] : []));
export function pickHoles(map, count, random) {
  const draw = (bag) => bag.splice(Math.floor(random() * bag.length), 1)[0];
  if (map !== 'mix') {
    const bag = holesOf(map);
    if (count >= bag.length) return bag;
    return Array.from({ length: count }, () => draw(bag)).sort((one, other) => one - other);
  }
  const left = [...MAPS];
  const maps = Array.from({ length: Math.min(count, left.length) }, () => draw(left));
  return maps.flatMap((name, i) => {
    const bag = holesOf(name);
    return Array.from({ length: Math.floor(count / maps.length) + Number(i < count % maps.length) }, () => draw(bag));
  });
}

export function begin({ mode, holes, first }) {
  const many = mode === 'versus' ? 2 : 1;
  return {
    mode, holes, at: 0, first, side: mode === 'solo' ? 0 : first, turns: 0, clock: 0, shots: Array(many).fill(0), done: Array(many).fill(false), balls: Array.from({ length: many }, empty), card: Array.from({ length: many }, () => []),
  };
}

function isFree(ground, x, y, others) {
  if (!isInside(ground.lane.spots, x, y) || edgeOf(ground.lane.spots, x, y) < BALL + 0.01 || ground.isWet(x, y)) return false;
  if (ground.blocks.some(({ spots }) => isInside(spots, x, y) || edgeOf(spots, x, y) < BALL + 0.01)) return false;
  if (ground.rounds.some(({ at, r }) => reach(at[0] - x, at[1] - y) < r + BALL + 0.01)) return false;
  return others.every((ball) => reach(ball.x - x, ball.y - y) >= APART);
}
export function freeSpot(ground, { x, y }, others) {
  const near = others.filter(({ isOn, isIn }) => isOn && !isIn);
  if (near.every((ball) => reach(ball.x - x, ball.y - y) >= APART)) return { x, y };
  const [dx, dy] = AROUND.find(([ax, ay]) => isFree(ground, x + ax, y + ay, near)) ?? [0, 0];
  return { x: neat(x + dx, 1e4), y: neat(y + dy, 1e4) };
}

export function tee(state, ground) {
  const i = ballOf(state);
  if (state.balls[i].isOn) return state;
  const [x, y] = ground.hole.tee;
  const balls = state.balls.map((ball, k) => (k === i ? { ...freeSpot(ground, { x, y }, state.balls.filter((_, other) => other !== i)), isOn: true, isIn: false } : ball));
  return { ...state, balls };
}

export function hit(state, ground, shot) {
  const own = ballOf(state);
  const run = strike(ground, state.balls, own, shot);
  const next = structuredClone(state);
  next.shots[own] += 1;
  next.clock = run.clock;
  const wet = run.balls.map((ball, i) => (ball.isWet ? i : -1)).filter((i) => i >= 0);
  if (wet.includes(own)) next.shots[own] += 1;
  next.balls = run.balls.map(({ x, y, isOn, isIn }) => ({ x, y, isOn, isIn }));
  wet.forEach((i) => Object.assign(next.balls[i], freeSpot(ground, state.balls[i], next.balls.filter((_, k) => k !== i))));
  const fresh = [];
  next.balls.forEach((ball, i) => {
    if (next.done[i]) return;
    const isLost = i === own && !ball.isIn && next.shots[i] >= LIMIT;
    if (!ball.isIn && !isLost) return;
    next.done[i] = true;
    next.shots[i] = ball.isIn ? next.shots[i] : LIMIT + 1;
    ball.isOn = false;
    fresh.push({ ball: i, isIn: ball.isIn, shots: next.shots[i] });
  });
  next.turns += 1;
  if (next.mode === 'team' || (next.balls.length > 1 && !next.done[1 - own])) next.side = 1 - next.side;
  return { run, next, wet, fresh, isOver: next.done.every(Boolean) };
}

export function nextHole(state) {
  const next = structuredClone(state);
  next.card.forEach((row, i) => row.push(state.shots[i]));
  const many = next.balls.length;
  next.at += 1;
  Object.assign(next, { shots: Array(many).fill(0), done: Array(many).fill(false), balls: Array.from({ length: many }, empty), clock: 0 });
  if (next.mode === 'versus') next.side = (next.first + next.at) % 2;
  return next;
}
export const isFinished = (state) => state.at >= state.holes.length;

export function callOf(shots, par, isIn = true) {
  if (!isIn) return 'Siete golpes: se pasa al siguiente';
  if (shots === 1) return '¡Hoyo en uno!';
  const away = shots - par;
  if (away <= -2) return `¡${-away} bajo par!`;
  return { '-1': '¡Uno bajo par!', 0: 'Par', 1: 'Uno sobre par', 2: 'Dos sobre par' }[away] ?? `${away} sobre par`;
}
export const relative = (away) => (away === 0 ? 'Al par' : `${Math.abs(away)} ${away < 0 ? 'bajo' : 'sobre'} par`);
