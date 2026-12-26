import { CARDS, CELLS, GROUPS } from './monopoly-cells.js';

export const BANK = -1;
export const START = 1500;
export const SALARY = 200;
export const BAIL = 50;
export const JAIL = 10;
export const HOTEL = 5;
const [HOUSES, HOTELS] = [32, 12];
const TRIES = 3;
const LEAST = 10;

const shuffled = (list) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const k = Math.floor(Math.random() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  return all;
};
const sum = (list) => list.reduce((total, value) => total + value, 0);

export const isLot = (cell) => Boolean(CELLS[cell]?.price);
export const LOTS = CELLS.map((_, cell) => cell).filter(isLot);
export const matesOf = (cell) => GROUPS[CELLS[cell].group].cells;
export const pawnOf = (cell) => CELLS[cell].price / 2;
export const redeemOf = (cell) => Math.ceil(pawnOf(cell) * 1.1);
export const feeOf = (cell) => Math.ceil(pawnOf(cell) * 0.1);
export const costOf = (cell) => GROUPS[CELLS[cell].group].cost;
export const lotsOf = (state, side) => LOTS.filter((cell) => state.owner[cell] === side);
export const hasGroup = (state, side, cell) => matesOf(cell).every((mate) => state.owner[mate] === side);
export const sidesOf = (state) => state.out.map((_, side) => side).filter((side) => !state.out[side]);
const isBuilt = (state, cell) => matesOf(cell).some((mate) => state.houses[mate]);
const housesLeft = ({ houses }) => HOUSES - sum(houses.filter((count) => count < HOTEL));
const hotelsLeft = ({ houses }) => HOTELS - houses.filter((count) => count === HOTEL).length;

export function begin({ count = 2, humans = 2, first = 0, limit = 0, gifts = 0, isAuctioned = true } = {}) {
  const each = (value) => Array.from({ length: count }, () => value);
  const state = {
    humans, limit, isAuctioned, cash: each(START), at: each(0), held: each(0), turns: each(0), out: each(false), passes: each(0).map(() => []), owner: CELLS.map(() => BANK), houses: CELLS.map(() => 0), pawned: CELLS.map(() => false), decks: { luck: shuffled(CARDS.luck.keys()), mail: shuffled(CARDS.mail.keys()) }, side: first, doubles: 0, dice: [1, 1], mood: 'roll', phase: 'roll', debts: [], lots: [], steps: 0,
  };
  shuffled(LOTS).slice(0, gifts * count).forEach((cell, i) => {
    state.owner[cell] = i % count;
    state.cash[i % count] -= CELLS[cell].price;
  });
  return state;
}

export function wealthOf(state, side) {
  return state.cash[side] + sum(lotsOf(state, side).map((cell) => (state.pawned[cell] ? pawnOf(cell) : CELLS[cell].price) + state.houses[cell] * (costOf(cell) ?? 0)));
}

export function reachOf(state, side) {
  return state.cash[side] + sum(lotsOf(state, side).map((cell) => (state.pawned[cell] ? 0 : pawnOf(cell)) + (state.houses[cell] * (costOf(cell) ?? 0)) / 2));
}

export function rentOf(state, cell, { total = sum(state.dice), isCard = false } = {}) {
  const { kind, rents } = CELLS[cell];
  const side = state.owner[cell];
  if (side === BANK || state.pawned[cell]) return 0;
  const many = matesOf(cell).filter((mate) => state.owner[mate] === side).length;
  if (kind === 'ride') return 25 * 2 ** (many - 1) * (isCard ? 2 : 1);
  if (kind === 'service') return total * (isCard || many === 2 ? 10 : 4);
  const count = state.houses[cell];
  return rents[count] * (!count && hasGroup(state, side, cell) ? 2 : 1);
}

export function verdict(state) {
  const sides = sidesOf(state);
  const isBroke = state.out.slice(0, state.humans).some(Boolean) || sides.length === 1;
  const isTime = Boolean(state.limit) && sides.every((side) => state.turns[side] >= state.limit);
  if (!isBroke && !isTime) return undefined;
  const wealth = state.out.map((isOut, side) => (isOut ? 0 : wealthOf(state, side)));
  const most = Math.max(...wealth);
  const best = wealth.flatMap((value, side) => (value === most && !state.out[side] ? [side] : []));
  return { winner: best.length === 1 ? best[0] : undefined, isBroke, wealth };
}

export function able(state, side, cell) {
  const none = { build: false, sell: false, pawn: false, redeem: false };
  if (!isLot(cell) || state.owner[cell] !== side) return none;
  const mates = matesOf(cell);
  const count = state.houses[cell];
  const cash = state.cash[side];
  const levels = mates.map((mate) => state.houses[mate]);
  const isFree = ['roll', 'end'].includes(state.phase) && state.side === side;
  return {
    build: isFree && CELLS[cell].kind === 'street' && hasGroup(state, side, cell) && !mates.some((mate) => state.pawned[mate]) && count < HOTEL && count === Math.min(...levels) && cash >= costOf(cell) && (count === HOTEL - 1 ? hotelsLeft(state) > 0 : housesLeft(state) > 0),
    sell: count > 0 && count === Math.max(...levels),
    pawn: !state.pawned[cell] && !isBuilt(state, cell),
    redeem: isFree && state.pawned[cell] && cash >= redeemOf(cell),
  };
}

export const isLoose = (state, cell) => state.owner[cell] !== BANK && !isBuilt(state, cell);

export const feesOf = (state, cells) => sum(cells.filter((cell) => state.pawned[cell]).map(feeOf));

export function isFair(state, { from, to, give, take }) {
  const holds = (side, part) => part.cash >= 0 && part.cash <= state.cash[side] && part.passes <= state.passes[side].length && part.cells.every((cell) => state.owner[cell] === side && isLoose(state, cell));
  const isEmpty = (part) => !part.cells.length && !part.cash && !part.passes;
  const paysFees = (side, gone, got) => state.cash[side] - gone.cash + got.cash >= feesOf(state, got.cells);
  return from !== to && !state.out[to] && holds(from, give) && holds(to, take) && !(isEmpty(give) && isEmpty(take)) && paysFees(from, give, take) && paysFees(to, take, give);
}

function pay(state, events, from, to, amount, why, more) {
  if (!amount) return;
  if (from !== BANK) state.cash[from] -= amount;
  if (to !== BANK) state.cash[to] += amount;
  events.push({ kind: 'pay', from, to, amount, why, ...more });
}
const owe = (state, side, to, amount, why, more) => { if (amount) state.debts.push({ side, to, amount, why, ...more }); };

function lock(state, events) {
  const { side } = state;
  Object.assign(state, { doubles: 0, mood: 'end', steps: 0 });
  state.at[side] = JAIL;
  state.held[side] = 1;
  events.push({ kind: 'lock', side });
}

function walk(state, events, steps, isJump = false) {
  const { side } = state;
  const from = state.at[side];
  const way = Math.sign(steps);
  const path = Array.from({ length: Math.abs(steps) }, (_, i) => (from + way * (i + 1) + CELLS.length) % CELLS.length);
  state.at[side] = path.at(-1);
  events.push({ kind: 'walk', side, path, isJump });
  if (way > 0 && path.includes(0)) pay(state, events, BANK, side, SALARY, 'go');
}
const aheadTo = (from, cell) => (cell - from + CELLS.length) % CELLS.length || CELLS.length;

function draw(state, events, deck) {
  const { side } = state;
  const index = state.decks[deck].shift();
  const card = CARDS[deck][index];
  events.push({ kind: 'card', side, deck, index });
  if (card.pass) {
    state.passes[side].push(deck);
    return;
  }
  state.decks[deck].push(index);
  const from = state.at[side];
  if (card.get) pay(state, events, BANK, side, card.get, 'card');
  else if (card.give) owe(state, side, BANK, card.give, 'card');
  else if (card.each) {
    sidesOf(state).filter((other) => other !== side).forEach((other) => {
      if (card.each > 0) owe(state, other, side, card.each, 'card');
      else owe(state, side, other, -card.each, 'card');
    });
  } else if (card.repairs) {
    const own = lotsOf(state, side).map((cell) => state.houses[cell]);
    owe(state, side, BANK, sum(own.map((count) => (count === HOTEL ? card.repairs[1] : count * card.repairs[0]))), 'repairs');
  } else if (card.arrest) lock(state, events);
  else if (card.back) {
    walk(state, events, -card.back, true);
    land(state, events);
  } else {
    const cell = card.near ? GROUPS[card.near].cells.map((some) => [aheadTo(from, some), some]).sort(([one], [other]) => one - other)[0][1] : card.go;
    walk(state, events, aheadTo(from, cell), true);
    land(state, events, Boolean(card.near));
  }
}

function land(state, events, isCard = false) {
  const { side } = state;
  const cell = state.at[side];
  const { kind, amount } = CELLS[cell];
  if (isLot(cell)) {
    const owner = state.owner[cell];
    if (owner === BANK) state.wants = cell;
    else if (owner !== side) owe(state, side, owner, rentOf(state, cell, { isCard }), 'rent', { cell });
  } else if (kind === 'tax') owe(state, side, BANK, amount, 'tax', { cell });
  else if (kind === 'arrest') lock(state, events);
  else if (kind === 'luck' || kind === 'mail') draw(state, events, kind);
}

function settle(state, events) {
  for (;;) {
    const next = state.debts.findIndex(({ side, amount }, i) => state.cash[side] >= amount && state.debts.findIndex((debt) => debt.side === side) === i);
    if (next < 0) return;
    const [{ side, to, amount, why, cell }] = state.debts.splice(next, 1);
    pay(state, events, side, to, amount, why, { cell });
  }
}

function nextSide(state, from) {
  let side = from;
  do side = (side + 1) % state.out.length; while (state.out[side]);
  return side;
}

function pass(state, events) {
  state.turns[state.side] += 1;
  Object.assign(state, { side: nextSide(state, state.side), doubles: 0, mood: 'roll', steps: 0, wants: undefined });
  events.push({ kind: 'turn', side: state.side });
}

function openLot(state, events) {
  const cell = state.lots.shift();
  state.bid = { cell, amount: 0, leader: BANK, side: nextSide(state, state.side), inside: state.out.map((isOut) => !isOut) };
  events.push({ kind: 'auction', cell });
  seekBidder(state, events, true);
}

function give(state, side, cell) {
  state.owner[cell] = side;
  if (side !== BANK && state.pawned[cell]) owe(state, side, BANK, feeOf(cell), 'fee', { cell });
}

export const leastBid = ({ bid }) => (bid.amount ? bid.amount + 1 : LEAST);

function seekBidder(state, events, isFirst = false) {
  const { bid } = state;
  const isDone = () => {
    const inside = bid.inside.filter(Boolean).length;
    return !inside || (inside === 1 && bid.inside[bid.leader]);
  };
  if (!isFirst) bid.side = nextSide(state, bid.side);
  while (!isDone() && (!bid.inside[bid.side] || bid.side === bid.leader || state.cash[bid.side] < leastBid(state))) {
    if (bid.inside[bid.side] && bid.side !== bid.leader) {
      bid.inside[bid.side] = false;
      events.push({ kind: 'fold', side: bid.side, isPoor: true });
    }
    bid.side = nextSide(state, bid.side);
  }
  if (!isDone()) return;
  const { cell, amount, leader } = bid;
  state.bid = undefined;
  if (leader !== BANK) {
    pay(state, events, leader, BANK, amount, 'bid', { cell });
    give(state, leader, cell);
  }
  events.push({ kind: 'sold', cell, side: leader, amount });
}

function follow(state, events) {
  for (;;) {
    settle(state, events);
    if (verdict(state)) {
      state.phase = 'over';
      return;
    }
    if (state.debts.length) {
      state.phase = 'debt';
      return;
    }
    if (state.bid) {
      state.phase = 'auction';
      return;
    }
    if (state.steps) {
      const { steps } = state;
      state.steps = 0;
      walk(state, events, steps);
      land(state, events);
    } else if (state.lots.length) openLot(state, events);
    else break;
  }
  state.phase = state.wants === undefined ? state.mood : 'buy';
}

function roll(state, events, dice) {
  const { side } = state;
  const isDouble = dice[0] === dice[1];
  const total = sum(dice);
  state.dice = dice;
  if (state.held[side]) {
    state.mood = 'end';
    if (isDouble) {
      state.held[side] = 0;
      events.push({ kind: 'free', side, why: 'doubles' });
    } else if (state.held[side] < TRIES) {
      state.held[side] += 1;
      events.push({ kind: 'stuck', side });
      return;
    } else {
      state.held[side] = 0;
      owe(state, side, BANK, BAIL, 'bail');
      events.push({ kind: 'free', side, why: 'tries' });
    }
    state.steps = total;
    return;
  }
  state.doubles = isDouble ? state.doubles + 1 : 0;
  if (state.doubles === TRIES) {
    events.push({ kind: 'speed', side });
    lock(state, events);
    return;
  }
  state.mood = isDouble ? 'roll' : 'end';
  state.steps = total;
}

function sell(state, events, cell) {
  const side = state.owner[cell];
  const half = costOf(cell) / 2;
  const mates = matesOf(cell);
  if (state.houses[cell] === HOTEL && housesLeft(state) < HOTEL - 1) {
    const room = housesLeft(state) + sum(mates.map((mate) => state.houses[mate] % HOTEL));
    const level = Math.min(HOTEL - 1, Math.floor(room / mates.length));
    const gone = sum(mates.map((mate) => state.houses[mate] - level));
    mates.forEach((mate) => {
      events.push({ kind: 'sell', side, cell: mate, count: level });
      state.houses[mate] = level;
    });
    pay(state, events, BANK, side, gone * half, 'sell');
    return;
  }
  state.houses[cell] -= 1;
  events.push({ kind: 'sell', side, cell, count: state.houses[cell] });
  pay(state, events, BANK, side, half, 'sell');
}

function quit(state, events) {
  const [{ side, to }] = state.debts;
  const cells = lotsOf(state, side);
  state.cash[side] += sum(cells.map((cell) => (state.houses[cell] * (costOf(cell) ?? 0)) / 2));
  cells.forEach((cell) => { state.houses[cell] = 0; });
  events.push({ kind: 'broke', side, to, cells });
  pay(state, events, side, to, state.cash[side], 'broke');
  state.out[side] = true;
  state.held[side] = 0;
  state.debts = state.debts.filter((debt) => debt.side !== side && debt.to !== side);
  state.passes[side].splice(0).forEach((deck) => {
    if (to === BANK) state.decks[deck].push(CARDS[deck].findIndex(({ pass: isPass }) => isPass));
    else state.passes[to].push(deck);
  });
  cells.forEach((cell) => {
    if (to === BANK) {
      state.pawned[cell] = false;
      if (state.isAuctioned) state.lots.push(cell);
    }
    give(state, to, cell);
  });
  if (side === state.side && !verdict(state)) pass(state, events);
}

function trade(state, events, { from, to, give: given, take }) {
  events.push({ kind: 'trade', from, to, give: given, take });
  [[from, to, given], [to, from, take]].forEach(([one, other, part]) => {
    if (part.cash) pay(state, events, one, other, part.cash, 'trade');
    state.passes[other].push(...state.passes[one].splice(0, part.passes));
    part.cells.forEach((cell) => give(state, other, cell));
  });
}

export function apply(before, move) {
  const state = structuredClone(before);
  const events = [];
  const { side } = state;
  const { cell } = move;
  if (move.kind === 'roll') roll(state, events, move.dice);
  else if (move.kind === 'bail') {
    state.held[side] = 0;
    pay(state, events, side, BANK, BAIL, 'bail');
    events.push({ kind: 'free', side, why: 'bail' });
  } else if (move.kind === 'pass') {
    const deck = state.passes[side].shift();
    state.decks[deck].push(CARDS[deck].findIndex(({ pass: isPass }) => isPass));
    state.held[side] = 0;
    events.push({ kind: 'free', side, why: 'pass' });
  } else if (move.kind === 'buy') {
    const { wants } = state;
    pay(state, events, side, BANK, CELLS[wants].price, 'buy', { cell: wants });
    state.owner[wants] = side;
    state.wants = undefined;
    events.push({ kind: 'sold', cell: wants, side, amount: CELLS[wants].price, isDirect: true });
  } else if (move.kind === 'refuse') {
    if (state.isAuctioned) state.lots.push(state.wants);
    state.wants = undefined;
  } else if (move.kind === 'bid') {
    Object.assign(state.bid, { amount: move.amount, leader: state.bid.side });
    events.push({ kind: 'bid', side: state.bid.side, amount: move.amount });
    seekBidder(state, events);
  } else if (move.kind === 'fold') {
    state.bid.inside[state.bid.side] = false;
    events.push({ kind: 'fold', side: state.bid.side });
    seekBidder(state, events);
  } else if (move.kind === 'build') {
    pay(state, events, state.owner[cell], BANK, costOf(cell), 'build', { cell });
    state.houses[cell] += 1;
    events.push({ kind: 'build', side: state.owner[cell], cell, count: state.houses[cell] });
  } else if (move.kind === 'sell') sell(state, events, cell);
  else if (move.kind === 'pawn') {
    state.pawned[cell] = true;
    events.push({ kind: 'pawn', side: state.owner[cell], cell });
    pay(state, events, BANK, state.owner[cell], pawnOf(cell), 'pawn', { cell });
  } else if (move.kind === 'redeem') {
    pay(state, events, state.owner[cell], BANK, redeemOf(cell), 'redeem', { cell });
    state.pawned[cell] = false;
    events.push({ kind: 'redeem', side: state.owner[cell], cell });
  } else if (move.kind === 'trade') trade(state, events, move);
  else if (move.kind === 'quit') quit(state, events);
  else if (move.kind === 'end') pass(state, events);
  follow(state, events);
  return { state, events };
}

export const deciderOf = ({ phase, side, debts, bid }) => (phase === 'debt' ? debts[0].side : phase === 'auction' ? bid.side : side);
export const tradersOf = (state) => sidesOf(state).filter((side) => side !== deciderOf(state));
