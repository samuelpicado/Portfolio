import { search } from '../base/mind-search.js';

export const storeOf = (side) => 6 + side * 7;
export const pitsOf = (side) => [0, 1, 2, 3, 4, 5].map((i) => i + side * 7);
export const facing = (pit) => 12 - pit;

export const begin = ({ first = 0 } = {}) => ({ pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], side: first });
export const moves = ({ pits, side }) => pitsOf(side).filter((pit) => pits[pit]);

export function trace({ pits, side }, pit) {
  const next = pits.slice();
  const steps = [];
  let place = pit;
  for (let left = next[pit]; left; left -= 1) {
    place = (place + 1) % 14;
    if (place === storeOf(1 - side)) place = (place + 1) % 14;
    steps.push(place);
  }
  next[pit] = 0;
  steps.forEach((some) => { next[some] += 1; });
  const isOwn = pitsOf(side).includes(place);
  const taken = isOwn && next[place] === 1 && next[facing(place)] ? [place, facing(place)] : [];
  if (taken.length) {
    next[storeOf(side)] += next[taken[0]] + next[taken[1]];
    taken.forEach((some) => { next[some] = 0; });
  }
  const isAgain = place === storeOf(side);
  const sweep = [];
  if ([0, 1].some((some) => pitsOf(some).every((one) => !next[one]))) {
    [0, 1].forEach((some) => pitsOf(some).forEach((one) => {
      if (!next[one]) return;
      sweep.push([one, storeOf(some)]);
      next[storeOf(some)] += next[one];
      next[one] = 0;
    }));
  }
  return { steps, taken, sweep, isAgain, next: { pits: next, side: isAgain && !sweep.length ? side : 1 - side } };
}
export const play = (state, pit) => trace(state, pit).next;

export function verdict({ pits }) {
  if (pits.some((count, pit) => count && pit !== 6 && pit !== 13)) return undefined;
  return { winner: pits[6] === pits[13] ? undefined : Number(pits[13] > pits[6]), why: 'empty' };
}

const rules = {
  moves: (state) => moves(state).sort((a, b) => b - a), play, verdict,
  value: ({ pits }) => (pits[6] - pits[13]) * 10 + pitsOf(0).reduce((sum, pit) => sum + pits[pit], 0) - pitsOf(1).reduce((sum, pit) => sum + pits[pit], 0),
};
const LEVELS = {
  easy: { depth: 1, time: 100, noise: 45, slip: 0.25 },
  normal: { depth: 4, time: 300, noise: 9 },
  hard: { depth: 40, time: 700 },
};
export const think = (state, level) => search(rules, state, LEVELS[level]);
