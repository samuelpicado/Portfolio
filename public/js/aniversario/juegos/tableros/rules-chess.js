export const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
export const kindOf = (code) => code & 7;
export const sideOf = (code) => code >> 3;
const [LEAP, PASSING, CASTLE] = [1, 2, 3];
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const HOME = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
const isIn = (row, column) => row >= 0 && row < 8 && column >= 0 && column < 8;

const RAYS = [];
const LEAPS = [];
const STEPS = [];
for (let square = 0; square < 64; square += 1) {
  const [row, column] = [square >> 3, square & 7];
  RAYS.push(WAYS.map(([up, right]) => {
    const ray = [];
    for (let i = 1; isIn(row + up * i, column + right * i); i += 1) ray.push((row + up * i) * 8 + column + right * i);
    return ray;
  }));
  const near = (jumps) => jumps.filter(([up, right]) => isIn(row + up, column + right)).map(([up, right]) => (row + up) * 8 + column + right);
  STEPS.push(near(WAYS));
  LEAPS.push(near([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]));
}

const pack = (from, to, turns = 0, kind = 0) => from | (to << 6) | (turns << 12) | (kind << 15);
const fromOf = (move) => move & 63;
const toOf = (move) => (move >> 6) & 63;
const turnsOf = (move) => (move >> 12) & 7;
const kindOfMove = (move) => move >> 15;

function isHit(board, square, by) {
  const own = by * 8;
  const [row, column] = [square >> 3, square & 7];
  const behind = by ? 1 : -1;
  if (isIn(row + behind, column - 1) && board[(row + behind) * 8 + column - 1] === PAWN + own) return true;
  if (isIn(row + behind, column + 1) && board[(row + behind) * 8 + column + 1] === PAWN + own) return true;
  for (const some of LEAPS[square]) if (board[some] === KNIGHT + own) return true;
  for (const some of STEPS[square]) if (board[some] === KING + own) return true;
  for (let way = 0; way < 8; way += 1) {
    const slider = (way < 4 ? ROOK : BISHOP) + own;
    for (const some of RAYS[square][way]) {
      const code = board[some];
      if (!code) continue;
      if (code === slider || code === QUEEN + own) return true;
      break;
    }
  }
  return false;
}

function pseudo({ board, side, rights, passing }, isOnlyTakes) {
  const moves = [];
  const up = side ? -8 : 8;
  const last = side ? 0 : 7;
  const pawn = (from, to, kind) => {
    if (to >> 3 === last) [QUEEN, KNIGHT, ROOK, BISHOP].forEach((turns) => moves.push(pack(from, to, turns, kind)));
    else moves.push(pack(from, to, 0, kind));
  };
  for (let from = 0; from < 64; from += 1) {
    const code = board[from];
    if (!code || code >> 3 !== side) continue;
    const kind = code & 7;
    if (kind === PAWN) {
      const ahead = from + up;
      if (!board[ahead] && (!isOnlyTakes || ahead >> 3 === last)) {
        pawn(from, ahead);
        if (!isOnlyTakes && from >> 3 === (side ? 6 : 1) && !board[ahead + up]) moves.push(pack(from, ahead + up, 0, LEAP));
      }
      for (const right of [-1, 1]) {
        const column = (from & 7) + right;
        if (column < 0 || column > 7) continue;
        const to = ahead + right;
        if (board[to] && board[to] >> 3 !== side) pawn(from, to);
        else if (to === passing) moves.push(pack(from, to, 0, PASSING));
      }
      continue;
    }
    const reach = (to) => {
      const other = board[to];
      if (other ? other >> 3 !== side : !isOnlyTakes) moves.push(pack(from, to));
      return other;
    };
    if (kind === KNIGHT) LEAPS[from].forEach(reach);
    else if (kind === KING) STEPS[from].forEach(reach);
    else {
      const [first, end] = [kind === BISHOP ? 4 : 0, kind === ROOK ? 4 : 8];
      for (let way = first; way < end; way += 1) {
        for (const to of RAYS[from][way]) if (reach(to)) break;
      }
    }
    if (kind === KING && !isOnlyTakes && (rights >> (side * 2)) & 3) {
      const clear = (squares) => squares.every((some) => !board[some]);
      const calm = (squares) => squares.every((some) => !isHit(board, some, 1 - side));
      if ((rights >> (side * 2)) & 1 && clear([from + 1, from + 2]) && calm([from, from + 1, from + 2])) moves.push(pack(from, from + 2, 0, CASTLE));
      if ((rights >> (side * 2)) & 2 && clear([from - 1, from - 2, from - 3]) && calm([from, from - 1, from - 2])) moves.push(pack(from, from - 2, 0, CASTLE));
    }
  }
  return moves;
}

const CORNERS = { 0: 2, 7: 1, 4: 3, 56: 8, 63: 4, 60: 12 };
function advance({ board, side, rights, kings }, move) {
  const [from, to, turns, kind] = [fromOf(move), toOf(move), turnsOf(move), kindOfMove(move)];
  const next = board.slice();
  const code = next[from];
  next[to] = turns ? turns + side * 8 : code;
  next[from] = 0;
  if (kind === PASSING) next[to + (side ? 8 : -8)] = 0;
  if (kind === CASTLE) {
    const [rook, spot] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
    next[spot] = next[rook];
    next[rook] = 0;
  }
  const places = [...kings];
  if ((code & 7) === KING) places[side] = to;
  return {
    board: next, side: 1 - side, rights: rights & ~(CORNERS[from] ?? 0) & ~(CORNERS[to] ?? 0), passing: kind === LEAP ? (from + to) / 2 : -1, kings: places,
  };
}

const isSafe = (next, side) => !isHit(next.board, next.kings[side], 1 - side);
const legal = (now) => pseudo(now).filter((move) => isSafe(advance(now, move), now.side));
const canPass = (state) => state.passing >= 0 && legal(state).some((move) => kindOfMove(move) === PASSING);
const keyOf = (state) => `${state.board.join('')}|${state.side}${state.rights}${canPass(state) ? state.passing : -1}`;

export function begin({ first = 0 } = {}) {
  const board = Array(64).fill(0);
  HOME.forEach((kind, column) => {
    board[column] = kind;
    board[8 + column] = PAWN;
    board[48 + column] = PAWN + 8;
    board[56 + column] = kind + 8;
  });
  const state = { board, white: first, side: 0, rights: 15, passing: -1, kings: [4, 60], calm: 0 };
  return { ...state, seen: [keyOf(state)] };
}

const unpack = ({ board, side }, move) => {
  const [from, to, kind] = [fromOf(move), toOf(move), kindOfMove(move)];
  const isPassing = kind === PASSING;
  const at = isPassing ? to + (side ? 8 : -8) : to;
  return { code: move, from, to, turns: turnsOf(move), isCastle: kind === CASTLE, taken: board[at] ? at : -1 };
};
export const moves = (state) => legal(state).map((move) => unpack(state, move));

export function play(state, { code }) {
  const { board } = state;
  const isFresh = (board[fromOf(code)] & 7) === PAWN || board[toOf(code)] > 0;
  const next = advance(state, code);
  const key = keyOf(next);
  return { ...next, white: state.white, calm: isFresh ? 0 : state.calm + 1, seen: isFresh ? [key] : [...state.seen, key] };
}

export const seatOf = ({ white = 0 } = {}, side) => side ^ white;
export const isCheck = ({ board, kings, side }) => isHit(board, kings[side], 1 - side);

export function verdict(state) {
  const { board, side, calm, seen } = state;
  if (!legal(state).length) return isCheck(state) ? { winner: 1 - side, why: 'mate' } : { why: 'stuck' };
  if (calm >= 100) return { why: 'calm' };
  if (seen.filter((key) => key === seen.at(-1)).length > 2) return { why: 'again' };
  const left = board.flatMap((code, square) => (code && kindOf(code) !== KING ? [{ kind: kindOf(code), shade: ((square >> 3) + square) % 2 }] : []));
  const isLone = left.length < 2 && left.every(({ kind }) => kind === KNIGHT || kind === BISHOP);
  if (isLone || left.every(({ kind, shade }) => kind === BISHOP && shade === left[0].shade)) return { why: 'bare' };
  return undefined;
}

const WORTH = [0, 100, 320, 332, 500, 910, 0];
const middle = (row, column) => 3.5 - Math.max(Math.abs(row - 3.5), Math.abs(column - 3.5));
const PLACES = Array.from({ length: 7 }, (_, kind) => Array.from({ length: 64 }, (__, square) => {
  const [row, column] = [square >> 3, square & 7];
  const center = middle(row, column);
  if (kind === PAWN) return [0, 0, 4, 10, 18, 34, 62, 0][row] + (row < 5 ? center * 5 : 0) - (row === 1 && (column === 3 || column === 4) ? 18 : 0);
  if (kind === KNIGHT) return center * 15 - 30 - (row === 0 ? 6 : 0);
  if (kind === BISHOP) return center * 7 - 8 - (row === 0 ? 10 : 0);
  if (kind === ROOK) return (row === 6 ? 18 : 0) + (row === 0 && (column === 3 || column === 4) ? 8 : 0);
  if (kind === QUEEN) return center * 4 - 6;
  return 0;
}));
const KING_EARLY = Array.from({ length: 64 }, (_, square) => {
  const [row, column] = [square >> 3, square & 7];
  return -row * 22 + (row === 0 && (column === 6 || column === 2) ? 28 : 0) - (column > 2 && column < 5 ? 10 : 0);
});
const KING_LATE = Array.from({ length: 64 }, (_, square) => middle(square >> 3, square & 7) * 14 - 20);

function value({ board }) {
  let heavy = 0;
  let sum = 0;
  for (let square = 0; square < 64; square += 1) {
    const code = board[square];
    if (!code) continue;
    const kind = code & 7;
    const own = code >> 3 ? square ^ 56 : square;
    if (kind > PAWN && kind < KING) heavy += WORTH[kind];
    const worth = WORTH[kind] + PLACES[kind][own];
    sum += code >> 3 ? -worth : worth;
  }
  return { sum, table: heavy > 2600 ? KING_EARLY : KING_LATE };
}
const judge = (now) => {
  const { sum, table } = value(now);
  const total = sum + table[now.kings[0]] - table[now.kings[1] ^ 56];
  return now.side ? -total : total;
};

const LEVELS = {
  easy: { depth: 1, time: 120, noise: 130, slip: 0.18 },
  normal: { depth: 2, time: 450, noise: 28, slip: 0 },
  hard: { depth: 12, time: 1300, noise: 0, slip: 0 },
};
export function think(state, level) {
  const { depth: deepest, time, noise, slip } = LEVELS[level];
  const now = { ...state, board: Int8Array.from(state.board) };
  const all = legal(now);
  if (Math.random() < slip) return unpack(state, all[Math.floor(Math.random() * all.length)]);
  const stop = performance.now() + time;
  let nodes = 0;
  let isLate = false;
  const rank = ({ board }, move) => {
    const taken = board[toOf(move)];
    return (taken ? WORTH[taken & 7] * 10 - WORTH[board[fromOf(move)] & 7] + 5000 : 0) + WORTH[turnsOf(move)];
  };
  const sorted = (some, list) => list.map((move) => [rank(some, move), move]).sort((a, b) => b[0] - a[0]).map(([, move]) => move);
  const tooLate = () => {
    nodes += 1;
    if (!(nodes & 511) && performance.now() > stop) isLate = true;
    return isLate;
  };
  function settle(some, low, high) {
    const still = judge(some);
    if (still >= high || tooLate()) return still;
    let best = still;
    for (const move of sorted(some, pseudo(some, true))) {
      const next = advance(some, move);
      if (!isSafe(next, some.side)) continue;
      const worth = -settle(next, -high, -Math.max(low, best));
      if (worth > best) best = worth;
      if (best >= high) break;
    }
    return best;
  }
  function look(some, depth, low, high, far) {
    if (tooLate()) return 0;
    const isChecked = isHit(some.board, some.kings[some.side], 1 - some.side);
    if (depth <= 0 && !isChecked) return settle(some, low, high);
    let best = -Infinity;
    for (const move of sorted(some, pseudo(some))) {
      const next = advance(some, move);
      if (!isSafe(next, some.side)) continue;
      const worth = -look(next, depth - 1, -high, -Math.max(low, best), far + 1);
      if (worth > best) best = worth;
      if (best >= high || isLate) break;
    }
    if (best === -Infinity) return isChecked ? far - 90000 : 0;
    return best;
  }
  const seen = new Set(state.seen);
  let order = sorted(now, all);
  let choice = order[0];
  for (let depth = 0; depth < deepest; depth += 1) {
    let best = -Infinity;
    let found = choice;
    for (const move of order) {
      const next = advance(now, move);
      const floor = noise ? -Infinity : best;
      let worth = -look(next, depth, -Infinity, -floor, 1) + (Math.random() - 0.5) * noise;
      if (isLate) break;
      if (seen.has(keyOf({ ...next, board: Array.from(next.board) })) && worth > 0) worth = Math.min(worth, 0);
      if (worth > best) [best, found] = [worth, move];
    }
    if (isLate) break;
    choice = found;
    order = [choice, ...order.filter((move) => move !== choice)];
    if (best > 80000) break;
  }
  return unpack(state, choice);
}
