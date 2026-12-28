import { randomInt } from 'node:crypto';
import { Refusal } from './refusal.mjs';

const KEYS = 24;
const RESULTS = 12;
const LONGEST = 40;
const HEAVIEST = 6e4;
const HEAVIEST_STEP = 1e4;

export const weigh = (value) => JSON.stringify(value ?? null).length;
export const isSeat = (seat) => seat === 0 || seat === 1;
const isPlain = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isWord = (value) => typeof value === 'string' && value.length > 0 && value.length <= LONGEST;
const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const isTurn = (turn) => turn === null || isSeat(turn);

const refuse = () => new Refusal(400, 'La jugada no llegó bien.');
function check(match) {
  if (weigh([match.state, match.log]) > HEAVIEST) throw refuse();
  return match;
}

export function close(match, over) {
  if (!over) return { over: null };
  if (over.winner !== null && !isSeat(over.winner)) throw refuse();
  return { over: { winner: over.winner }, results: [...match.results, { id: match.id, winner: over.winner }].slice(-RESULTS) };
}

export function witness(match, name) {
  if (!match.over || match.seen.includes(name)) return match;
  const seen = [...match.seen, name];
  return seen.length < match.seats.length ? { ...match, seen } : null;
}

export function openScript({ state = null, turn = null }, starter) {
  if (!isTurn(turn) || (state !== null && !isPlain(state))) throw refuse();
  return check({
    state, turn, starter, base: 0, draws: 0, log: [], keys: [], seed: randomInt(2 ** 31), isMet: false,
  });
}

function advance(match, by, { key, turn, over }) {
  if (turn !== undefined && !isTurn(turn)) throw refuse();
  return {
    ...match,
    ...close(match, over),
    step: match.step + 1,
    keys: [...match.keys, key].slice(-KEYS),
    turn: turn === undefined ? match.turn : turn,
    isMet: match.isMet || by !== match.starter,
    last: { kind: 'add', by },
  };
}

function trim(match, top) {
  if (!top || !(top.base > match.base || (top.base === match.base && !match.state))) return {};
  if (!isPlain(top.state) || !isCount(top.base) || !isCount(top.draws) || top.base > match.step) throw refuse();
  return {
    state: top.state, base: top.base, draws: top.draws, log: match.log.filter(({ step }) => step >= top.base),
  };
}

export const SCRIPT_ORDERS = {
  add(match, name, {
    step, key, label, value, top, turn, over, isFree,
  }) {
    const by = match.seats.indexOf(name);
    if (!isWord(key) || !isWord(label) || weigh(value) > HEAVIEST_STEP) throw refuse();
    if (match.keys.includes(key)) return match;
    if (match.over || (!isFree && match.step !== step)) return undefined;
    const event = {
      step: match.step, by, key, label, value, ...(isFree && { isFree: true }),
    };
    const shorter = trim(match, top);
    const next = { ...advance(match, by, { key, turn, over }), ...shorter };
    return check({
      ...next, log: [...next.log, event], said: { event, ...(shorter.state && { top: { state: shorter.state, base: shorter.base, draws: shorter.draws } }) },
    });
  },

  patch(match, name, {
    key, set, turn, over,
  }) {
    const by = match.seats.indexOf(name);
    if (!isWord(key) || !isPlain(set) || weigh(set) > HEAVIEST_STEP) throw refuse();
    if (match.keys.includes(key)) return match;
    if (match.over) return undefined;
    const state = new Map(Object.entries(match.state ?? {}));
    Object.entries(set).forEach(([name, value]) => {
      state.delete(name);
      if (value !== null) state.set(name, value);
    });
    return check({ ...advance(match, by, { key, turn, over }), state: Object.fromEntries(state), said: { set, key, by } });
  },

  turn(match, name, { step, turn }) {
    if (!isTurn(turn)) throw refuse();
    return match.step !== step || match.over || match.turn === turn ? match : { ...match, turn, said: {} };
  },

  end(match, name, { step, winner }) {
    if (match.over) {
      const next = witness(match, name);
      return next && next !== match ? { ...next, said: {} } : next;
    }
    if (match.step !== step) return undefined;
    return { ...match, ...close(match, { winner }), seen: [name], said: {} };
  },
};

export const toMore = (before, {
  id, version, step, turn, over, seen, results, last, isMet, at, said,
}) => ({
  id, from: before.version, version, step, turn, over, seen, results, last, isMet, at, ...said,
});
