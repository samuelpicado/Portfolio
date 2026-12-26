import { search } from '../base/mind-search.js';

const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const RAYS = Array.from({ length: 64 }, (_, square) => WAYS.map(([up, right]) => {
  const ray = [];
  for (let row = (square >> 3) + up, column = (square & 7) + right; row >= 0 && row < 8 && column >= 0 && column < 8; row += up, column += right) ray.push(row * 8 + column);
  return ray;
}).filter((ray) => ray.length > 1));

export function begin({ first = 0 } = {}) {
  const board = Array(64).fill(-1);
  [[27, 1], [28, 0], [35, 0], [36, 1]].forEach(([square, side]) => { board[square] = side; });
  return { board, side: first };
}

export function flips({ board, side }, square) {
  if (board[square] >= 0) return [];
  const all = [];
  for (const ray of RAYS[square]) {
    let i = 0;
    while (i < ray.length && board[ray[i]] === 1 - side) i += 1;
    if (i && i < ray.length && board[ray[i]] === side) for (let k = 0; k < i; k += 1) all.push(ray[k]);
  }
  return all;
}

const spots = (state) => {
  const list = [];
  for (let square = 0; square < 64; square += 1) if (state.board[square] < 0 && flips(state, square).length) list.push(square);
  return list;
};
export function moves(state) {
  const list = spots(state);
  return list.length ? list : [-1];
}

export function play(state, square) {
  const { side } = state;
  if (square < 0) return { ...state, side: 1 - side };
  const board = state.board.slice();
  flips(state, square).forEach((some) => { board[some] = side; });
  board[square] = side;
  return { board, side: 1 - side };
}

export const countOf = ({ board }) => [0, 1].map((side) => board.filter((some) => some === side).length);
export function verdict(state) {
  if (spots(state).length || spots({ ...state, side: 1 - state.side }).length) return undefined;
  const [one, other] = countOf(state);
  return { winner: one === other ? undefined : Number(other > one), why: 'full' };
}

const WORTH = [
  120, -24, 18, 6, 6, 18, -24, 120,
  -24, -46, -5, -4, -4, -5, -46, -24,
  18, -5, 9, 3, 3, 9, -5, 18,
  6, -4, 3, 2, 2, 3, -4, 6,
];
const rules = {
  moves, play, verdict,
  value(state) {
    const { board } = state;
    let sum = 0;
    let placed = 0;
    let count = 0;
    board.forEach((side, square) => {
      if (side < 0) return;
      placed += 1;
      const worth = WORTH[square < 32 ? square : 63 - square];
      sum += side ? -worth : worth;
      count += side ? -1 : 1;
    });
    const reach = spots({ board, side: 0 }).length - spots({ board, side: 1 }).length;
    return placed > 52 ? count * 30 + sum : sum + reach * 7;
  },
};
const LEVELS = {
  easy: { depth: 1, time: 100, noise: 60, slip: 0.25 },
  normal: { depth: 2, time: 350, noise: 12 },
  hard: { depth: 30, time: 850 },
};
export const think = (state, level) => search(rules, state, LEVELS[level]);
