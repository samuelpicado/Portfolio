import { dice } from '../comun/dice.js';
import { PATTERNS } from './jar-paint.js';
import { REST } from './jar-rest.js';

const SHELF = 'frasco-monton';
const MOST = REST.length;
export const COLORS = ['#ffb3d0', '#ffeccd', '#ffd87a', '#bfe5da', '#cfc4fb', '#ff8fb8'];
export const GILT = '#ffd36b';

const numberOf = (id) => Number(id.slice(1)) - 1;
const isPose = (pose) => Array.isArray(pose) && pose.length === 7 && pose.every(Number.isFinite);

function readPoses() {
  try {
    const poses = JSON.parse(localStorage.getItem(SHELF) ?? '{}');
    return Object.values(poses).every(isPose) ? poses : {};
  } catch {
    return {};
  }
}
export function keepPoses(slots) {
  try {
    const fine = (value) => Math.round(value * 1e4) / 1e4;
    localStorage.setItem(SHELF, JSON.stringify(Object.fromEntries(slots.map(({ id, pose }) => [id, pose.map(fine)]))));
  } catch (problem) {
    console.warn(problem);
  }
}

export function lookOf(id, { read = {}, used = {} } = {}) {
  const number = numberOf(id);
  const paper = COLORS[number % COLORS.length];
  return { paper, tint: used[id] ? GILT : paper, print: (number * 7 + Math.floor(number / 6)) % PATTERNS, heart: Boolean(read[id]) };
}

export function layNotes(ids, marks) {
  const saved = readPoses();
  const isKnown = ids.every((id) => saved[id]);
  const roll = dice(36);
  const mixed = [...ids].sort().map((id) => [roll(), id]).sort(([a], [b]) => a - b).map(([, id]) => id);
  return mixed.slice(0, MOST).map((id, i) => ({ id, pose: isKnown ? saved[id] : [...REST[i]], ...lookOf(id, marks) }));
}
