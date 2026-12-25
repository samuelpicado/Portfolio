import { search } from './mind-search.js';

export const isQueen = (code) => (code & 3) === 2;
export const sideOf = (code) => code >> 2;
const isIn = (row, column) => row >= 0 && row < 8 && column >= 0 && column < 8;
const WAYS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

export function begin({ first = 0 } = {}) {
  const board = Array(64).fill(0);
  for (let square = 0; square < 64; square += 1) {
    const row = square >> 3;
    if ((row + square) % 2) continue;
    if (row < 3) board[square] = 1;
    if (row > 4) board[square] = 5;
  }
  return { board, side: first, calm: 0 };
}

function takes(board, from) {
  const code = board[from];
  const side = sideOf(code);
  const found = [];
  const open = board.slice();
  open[from] = 0;
  const isRival = (square, taken) => open[square] && sideOf(open[square]) !== side && !taken.includes(square);
  const follow = (square, path, taken) => {
    let isLast = true;
    const [row, column] = [square >> 3, square & 7];
    for (const [up, right] of WAYS) {
      if (!isQueen(code) && up !== (side ? -1 : 1)) continue;
      let i = 1;
      while (isQueen(code) && isIn(row + up * i, column + right * i) && !open[(row + up * i) * 8 + column + right * i]) i += 1;
      if (!isIn(row + up * (i + 1), column + right * (i + 1))) continue;
      const rival = (row + up * i) * 8 + column + right * i;
      if (!isRival(rival, taken)) continue;
      for (let k = i + 1; isIn(row + up * k, column + right * k); k += 1) {
        const to = (row + up * k) * 8 + column + right * k;
        if (open[to]) break;
        isLast = false;
        follow(to, [...path, to], [...taken, rival]);
        if (!isQueen(code)) break;
      }
    }
    if (isLast && taken.length) found.push({ from, path, taken });
  };
  follow(from, [], []);
  return found;
}

export function moves({ board, side }) {
  const own = [];
  board.forEach((code, square) => { if (code && sideOf(code) === side) own.push(square); });
  const jumps = own.flatMap((square) => takes(board, square));
  if (jumps.length) {
    const worth = ({ taken }) => taken.length * 100 + taken.filter((square) => isQueen(board[square])).length;
    const most = Math.max(...jumps.map(worth));
    return jumps.filter((jump) => worth(jump) === most);
  }
  return own.flatMap((from) => {
    const [row, column] = [from >> 3, from & 7];
    const list = [];
    for (const [up, right] of WAYS) {
      if (!isQueen(board[from]) && up !== (side ? -1 : 1)) continue;
      for (let i = 1; isIn(row + up * i, column + right * i); i += 1) {
        const to = (row + up * i) * 8 + column + right * i;
        if (board[to]) break;
        list.push({ from, path: [to], taken: [] });
        if (!isQueen(board[from])) break;
      }
    }
    return list;
  });
}

export function play({ board, side, calm }, { from, path, taken }) {
  const next = board.slice();
  const to = path.at(-1);
  const code = next[from];
  next[from] = 0;
  taken.forEach((square) => { next[square] = 0; });
  next[to] = to >> 3 === (side ? 0 : 7) ? 2 + side * 4 : code;
  return { board: next, side: 1 - side, calm: taken.length || !isQueen(code) ? 0 : calm + 1 };
}

export function verdict(state) {
  if (!moves(state).length) return { winner: 1 - state.side, why: state.board.some((code) => code && sideOf(code) === state.side) ? 'stuck' : 'bare' };
  return state.calm >= 40 ? { why: 'calm' } : undefined;
}

const rules = {
  moves, play, verdict,
  isLoud: (state) => moves(state)[0]?.taken.length > 0,
  value({ board }) {
    let sum = 0;
    board.forEach((code, square) => {
      if (!code) return;
      const row = sideOf(code) ? 7 - (square >> 3) : square >> 3;
      const column = square & 7;
      const worth = isQueen(code) ? 330 : 100 + row * 4 + (row === 0 ? 14 : 0) + (column > 1 && column < 6 ? 4 : 0);
      sum += sideOf(code) ? -worth : worth;
    });
    return sum;
  },
};
const LEVELS = {
  easy: { depth: 1, time: 100, noise: 90, slip: 0.2 },
  normal: { depth: 4, time: 400, noise: 14 },
  hard: { depth: 30, time: 900 },
};
export const think = (state, level) => search(rules, state, LEVELS[level]);
