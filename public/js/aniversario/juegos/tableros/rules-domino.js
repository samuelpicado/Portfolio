export const HAND = 7;
const shuffled = (list) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const k = Math.floor(Math.random() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  return all;
};
export const DOTS = (tile) => tile[0] + tile[1];
const isDouble = ([one, other]) => one === other;
const rank = (tile) => (isDouble(tile) ? 100 + tile[0] : DOTS(tile) + tile[1] / 10);

export function begin({ points = [0, 0], first } = {}) {
  const set = shuffled(Array.from({ length: 7 }, (_, one) => Array.from({ length: one + 1 }, (_ignored, other) => [other, one])).flat());
  const hands = [set.slice(0, HAND), set.slice(HAND, HAND * 2)];
  const best = hands.map((hand) => Math.max(...hand.map(rank)));
  return {
    hands, pile: set.slice(HAND * 2), chain: [], side: first ?? Number(best[1] > best[0]), passes: 0, points, lacks: [[], []], opener: first === undefined ? Math.max(...best) : undefined,
  };
}

export const ends = ({ chain }) => (chain.length ? [chain[0].tile[0], chain.at(-1).tile[1]] : []);
export function moves(state) {
  const hand = state.hands[state.side];
  if (!state.chain.length) return hand.map((_, i) => ({ i, end: 1 })).filter(({ i }) => state.opener === undefined || rank(hand[i]) === state.opener);
  const [left, right] = ends(state);
  return hand.flatMap((tile, i) => [
    ...(tile.includes(left) ? [{ i, end: 0 }] : []),
    ...(tile.includes(right) && !(left === right && tile.includes(left)) ? [{ i, end: 1 }] : []),
  ]);
}

export function play(state, { i, end }) {
  const { side } = state;
  const tile = state.hands[side][i];
  const hands = state.hands.map((hand, own) => (own === side ? hand.filter((_, k) => k !== i) : hand));
  let chain;
  if (!state.chain.length) chain = [{ tile, side, isFirst: true }];
  else if (end) {
    const open = ends(state)[1];
    chain = [...state.chain, { tile: tile[0] === open ? tile : [tile[1], tile[0]], side }];
  } else {
    const open = ends(state)[0];
    chain = [{ tile: tile[1] === open ? tile : [tile[1], tile[0]], side }, ...state.chain];
  }
  return { ...state, hands, chain, side: 1 - side, passes: 0 };
}

export function draw(state) {
  const [tile, ...pile] = state.pile;
  return { ...state, pile, hands: state.hands.map((hand, own) => (own === state.side ? [...hand, tile] : hand)) };
}
export const pass = (state) => ({ ...state, side: 1 - state.side, passes: state.passes + 1, lacks: state.lacks.map((own, side) => (side === state.side ? ends(state) : own)) });
export const sumOf = (hand) => hand.reduce((sum, tile) => sum + DOTS(tile), 0);

export function verdict(state) {
  const done = state.hands.findIndex((hand) => !hand.length);
  const sums = state.hands.map(sumOf);
  if (done >= 0) return { why: 'out', winner: done, won: sums[1 - done], sums };
  if (state.passes < 2) return undefined;
  if (sums[0] === sums[1]) return { why: 'shut', winner: undefined, won: 0, sums };
  const winner = Number(sums[1] < sums[0]);
  return { why: 'shut', winner, won: sums[1 - winner], sums };
}

export function choose(state, list, level) {
  if (level === 'easy' && Math.random() < 0.6) return list[Math.floor(Math.random() * list.length)];
  const hand = state.hands[state.side];
  const seen = Array(7).fill(0);
  [...hand, ...state.chain.map(({ tile }) => tile)].forEach(([one, other]) => {
    seen[one] += 1;
    if (one !== other) seen[other] += 1;
  });
  const lacking = state.lacks[1 - state.side];
  const worth = (move) => {
    const tile = hand[move.i];
    const next = play(state, move);
    const [left, right] = ends(next);
    const mine = next.hands[state.side];
    const follow = mine.filter((some) => some.includes(left) || some.includes(right)).length;
    let sum = DOTS(tile) * 0.6 + (isDouble(tile) ? 3 : 0) + follow * 2.2;
    if (!mine.length) sum += 100;
    if (level === 'hard') {
      const theirs = [left, right].reduce((all, value) => all + (lacking.includes(value) ? -1.5 : 7 - seen[value]), 0);
      sum -= theirs * 1.6;
      if (left === right) sum += (7 - seen[left]) ? 1 : 6;
      const variety = new Set(mine.flat()).size;
      sum += variety * 0.7;
    }
    return sum + Math.random() * 0.4;
  };
  return list.map((move) => [worth(move), move]).sort(([one], [other]) => other - one)[0][1];
}

export function layOut(chain, wide) {
  if (!chain.length) return [];
  const start = Math.max(0, chain.findIndex(({ isFirst }) => isFirst));
  const spots = Array(chain.length);
  const wasDouble = isDouble(chain[start].tile);
  spots[start] = { x: 0, y: 0, turn: wasDouble ? Math.PI / 2 : 0, half: wasDouble ? [0.5, 1] : [1, 0.5] };
  [1, -1].forEach((way) => {
    const facing = way > 0 ? 0 : Math.PI;
    let direction = way;
    let [edge, y] = [spots[start].half[0] * way, 0];
    let isTall = wasDouble;
    for (let i = start + way; i >= 0 && i < chain.length; i += way) {
      const double = isDouble(chain[i].tile);
      const long = double ? 1 : 2;
      if (Math.abs(edge + direction * long) > wide / 2 && edge * direction > 0) {
        const x = edge - direction * 0.5;
        const down = -way;
        const from = y + down * (isTall ? 1 : 0.5);
        spots[i] = { x, y: from + down, turn: (Math.PI / 2) * down + facing, half: [0.5, 1] };
        y = from + down * 1.5;
        direction = -direction;
        edge = x + direction * 0.5;
        isTall = false;
        continue;
      }
      spots[i] = { x: edge + (direction * long) / 2, y, turn: double ? Math.PI / 2 : (direction > 0 ? 0 : Math.PI) + facing, half: double ? [0.5, 1] : [1, 0.5] };
      edge += direction * long;
      isTall = double;
    }
  });
  return spots;
}
