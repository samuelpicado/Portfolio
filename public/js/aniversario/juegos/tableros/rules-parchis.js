export const GOAL = 72;
export const LANE = 64;
const ROUND = 68;
const SAFE = new Set([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68]);

export const isSafe = (square) => SAFE.has(square);
export const squareOf = (seat, step) => (step < 1 || step > LANE ? 0 : ((4 + seat * 17 + step - 1) % ROUND) + 1);

export function begin({ seats, first, each = 4 }) {
  return {
    steps: Array.from({ length: 4 }, (_, seat) => (seats.includes(seat) ? Array(each).fill(0) : [])), came: [[], [], [], []], beat: 0, seats, seat: first, sixes: 0, last: -1, owed: [],
  };
}

const on = ({ steps }, square) => steps.flatMap((own, seat) => own.flatMap((step, piece) => (squareOf(seat, step) === square ? [{ seat, piece }] : [])));
export function isWall(state, square) {
  const here = on(state, square);
  return here.length > 1 && here[0].seat === here[1].seat;
}

export function reach(state, piece, count) {
  const { seat, steps } = state;
  const from = steps[seat][piece];
  if (from === GOAL) return undefined;
  if (!from) {
    if (count !== 5) return undefined;
    const here = on(state, squareOf(seat, 1));
    if (here.filter((some) => some.seat === seat).length > 1) return undefined;
    const others = here.filter((some) => some.seat !== seat);
    if (here.length < 2) return { piece, from, to: 1, taken: [] };
    const cameAt = (some) => state.came?.[some.seat]?.[some.piece] ?? 0;
    return { piece, from, to: 1, taken: [others.reduce((one, other) => (cameAt(other) > cameAt(one) ? other : one))] };
  }
  const to = from + count;
  if (to > GOAL) return undefined;
  for (let step = from + 1; step <= Math.min(to, LANE); step += 1) if (isWall(state, squareOf(seat, step))) return undefined;
  if (to === GOAL) return { piece, from, to, taken: [] };
  if (to > LANE) return steps[seat].filter((step) => step === to).length > 1 ? undefined : { piece, from, to, taken: [] };
  const square = squareOf(seat, to);
  const here = on(state, square);
  const others = here.filter((some) => some.seat !== seat);
  if (isSafe(square)) return here.length > 1 ? undefined : { piece, from, to, taken: [] };
  return { piece, from, to, taken: others };
}

export function worthOf({ seat, steps }, die) {
  return die === 6 && steps[seat].every((step) => step > 0) ? 7 : die;
}

export function moves(state, count, isRoll) {
  const { seat, steps } = state;
  const all = steps[seat].map((_, piece) => reach(state, piece, count)).filter(Boolean);
  if (isRoll && count === 5) {
    const out = all.filter(({ from }) => !from);
    if (out.length) return out.slice(0, 1);
  }
  if (isRoll && count >= 6) {
    const open = all.filter(({ from }) => from && from <= LANE && isWall(state, squareOf(seat, from)));
    if (open.length) return open.filter((some, i) => open.findIndex(({ from }) => from === some.from) === i);
  }
  return all.filter((some, i) => all.findIndex(({ from }) => from === some.from) === i);
}

export function play(state, { piece, to, taken }) {
  const steps = state.steps.map((own) => [...own]);
  steps[state.seat][piece] = to;
  taken.forEach((some) => { steps[some.seat][some.piece] = 0; });
  const beat = (state.beat ?? 0) + 1;
  const came = (state.came ?? [[], [], [], []]).map((own) => [...own]);
  came[state.seat][piece] = beat;
  return { ...state, steps, came, beat, last: piece, owed: [...state.owed, ...taken.map(() => 20), ...(to === GOAL ? [10] : [])] };
}

export function pass(state) {
  const at = state.seats.indexOf(state.by ?? state.seat);
  return { ...state, seat: state.seats[(at + 1) % state.seats.length], by: undefined, sixes: 0, last: -1, owed: [] };
}

export function sendHome(state) {
  const { seat, last, steps } = state;
  const step = steps[seat][last];
  if (last < 0 || !step || step > LANE) return undefined;
  return { ...state, steps: steps.map((own, some) => (some === seat ? own.map((value, piece) => (piece === last ? 0 : value)) : own)) };
}

export const isDone = ({ steps }, seat) => steps[seat].every((step) => step === GOAL);
export function helped(state) {
  const { seat, seats } = state;
  const mate = (seat + 2) % 4;
  if (seats.length < 4 || !isDone(state, seat) || isDone(state, mate)) return state;
  return { ...state, seat: mate, by: state.by ?? seat, last: -1 };
}

function peril(state, seat, step, isMate) {
  const square = squareOf(seat, step);
  if (!square || isSafe(square) || isWall(state, square)) return 0;
  let sum = 0;
  state.steps.forEach((own, other) => {
    if (other === seat || isMate(other)) return;
    own.forEach((from) => {
      if (from > LANE) return;
      if (!from) return;
      const ahead = (square - squareOf(other, from) + ROUND) % ROUND;
      if (!ahead || from + ahead > LANE) return;
      if (ahead <= 7) sum += 0.17;
      else if (ahead === 10 || ahead === 20) sum += 0.05;
    });
  });
  return Math.min(1, sum);
}

export function choose(state, list, { level, isMate = () => false }) {
  if (level === 'easy' && Math.random() < 0.55) return list[Math.floor(Math.random() * list.length)];
  const { seat } = state;
  const worth = (move) => {
    const next = play(state, move);
    let sum = move.taken.reduce((all, { seat: other, piece }) => all + (isMate(other) ? -30 : 26 + state.steps[other][piece] * 0.8), 0);
    if (move.to === GOAL) sum += 22;
    if (!move.from) sum += 18;
    if (move.to > LANE && move.from <= LANE) sum += 12;
    sum += move.to * 0.05;
    if (level === 'hard') {
      next.steps[seat].forEach((step) => { sum -= peril(next, seat, step, isMate) * (10 + step * 0.9); });
      state.steps[seat].forEach((step) => { sum += peril(state, seat, step, isMate) * (10 + step * 0.9); });
    } else {
      sum += (peril(state, seat, move.from, isMate) - peril(next, seat, move.to, isMate)) * (8 + move.to * 0.5);
    }
    const square = squareOf(seat, move.to);
    if (square && isSafe(square)) sum += 5;
    if (square && isWall(next, square)) sum += 6;
    if (move.from && move.from <= LANE && isWall(state, squareOf(seat, move.from))) sum -= 5;
    return sum + Math.random() * 0.5;
  };
  return list.map((move) => [worth(move), move]).sort(([one], [other]) => other - one)[0][1];
}
