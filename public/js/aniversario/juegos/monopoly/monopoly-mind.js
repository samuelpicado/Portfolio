import { CELLS, GROUPS } from './monopoly-cells.js';
import {
  able, BAIL, BANK, costOf, feesOf, hasGroup, isFair, isLoose, leastBid, LOTS, lotsOf, matesOf, redeemOf, rentOf, sidesOf,
} from './rules-monopoly.js';

const WAYS = {
  easy: { spare: 480, wants: 0.5, harm: 0.1, margin: -40, lazy: 0.45 },
  normal: { spare: 150, wants: 0.98, harm: 0.5, margin: 20, lazy: 0 },
  hard: { spare: 15, wants: 1.12, harm: 0.4, margin: 10, lazy: 0 },
};
const RIDES = [0, 200, 460, 800, 1240];
const SERVICES = [0, 120, 300];
const AHEAD = 12;
const TEN = 10;
const roundUp = (value) => Math.ceil(value / TEN) * TEN;

function groupWorth(state, side, name) {
  const { cells, pull } = GROUPS[name];
  const own = cells.filter((cell) => state.owner[cell] === side);
  const debt = own.filter((cell) => state.pawned[cell]).reduce((total, cell) => total + redeemOf(cell), 0);
  if (name === 'ride') return RIDES[own.length] - debt;
  if (name === 'service') return SERVICES[own.length] - debt;
  const price = own.reduce((total, cell) => total + CELLS[cell].price, 0);
  const built = own.reduce((total, cell) => total + state.houses[cell] * costOf(cell), 0);
  if (own.length === cells.length) return price * (1.7 + pull * 0.55) + built * 1.3 - debt;
  const others = new Set(cells.map((cell) => state.owner[cell]).filter((owner) => owner !== side && owner !== BANK));
  const isOpen = !others.size;
  const isWall = others.size === 1 && cells.length - own.length === cells.filter((cell) => state.owner[cell] !== side && state.owner[cell] !== BANK).length;
  return price * (isOpen ? 0.95 + own.length * 0.18 : isWall ? 1.2 : 0.95) - debt;
}
const estateOf = (state, side) => Object.keys(GROUPS).reduce((total, name) => total + groupWorth(state, side, name), 0);

function withOwner(state, changes) {
  const owner = [...state.owner];
  changes.forEach(([cell, side]) => { owner[cell] = side; });
  return { ...state, owner };
}

export function worthOf(state, side, cell) {
  const name = CELLS[cell].group;
  const mine = groupWorth(withOwner(state, [[cell, side]]), side, name) - groupWorth(withOwner(state, [[cell, BANK]]), side, name);
  const fear = Math.max(0, ...sidesOf(state).filter((other) => other !== side).map((other) => {
    const others = matesOf(cell).filter((mate) => mate !== cell);
    return CELLS[cell].kind === 'street' && others.every((mate) => state.owner[mate] === other) ? CELLS[cell].price * 0.8 : 0;
  }));
  return mine + fear;
}

function dangerOf(state, side) {
  const from = state.at[side];
  let most = 0;
  for (let step = 2; step <= AHEAD; step += 1) {
    const cell = (from + step) % CELLS.length;
    if (CELLS[cell].price && state.owner[cell] !== side) most = Math.max(most, rentOf(state, cell, { total: 7 }));
    if (CELLS[cell].kind === 'tax') most = Math.max(most, CELLS[cell].amount);
  }
  return most;
}

function improve(state, side, way) {
  const cash = state.cash[side] - way.spare;
  const own = lotsOf(state, side);
  const redeemable = own.filter((cell) => able(state, side, cell).redeem && cash >= redeemOf(cell));
  const key = redeemable.find((cell) => CELLS[cell].kind === 'street' && hasGroup(state, side, cell));
  if (key !== undefined) return { kind: 'redeem', cell: key };
  const gain = (cell) => {
    const { rents } = CELLS[cell];
    const count = state.houses[cell];
    const now = count ? rents[count] : rents[0] * 2;
    return ((rents[count + 1] - now) / costOf(cell)) * GROUPS[CELLS[cell].group].pull;
  };
  const [best] = own.filter((cell) => able(state, side, cell).build && cash >= costOf(cell)).sort((one, other) => gain(other) - gain(one));
  if (best !== undefined) return { kind: 'build', cell: best };
  const [cheap] = redeemable.filter((cell) => cash >= redeemOf(cell) + 200).sort((one, other) => redeemOf(one) - redeemOf(other));
  return cheap === undefined ? undefined : { kind: 'redeem', cell: cheap };
}

function raise(state, side) {
  const own = lotsOf(state, side);
  const loose = own.filter((cell) => able(state, side, cell).pawn);
  const cost = (cell) => (hasGroup(state, side, cell) ? 1000 : 0) + (CELLS[cell].kind === 'ride' ? 90 : 0) + matesOf(cell).filter((mate) => state.owner[mate] === side).length * 60 + rentOf(state, cell, { total: 7 });
  const [pawn] = loose.sort((one, other) => cost(one) - cost(other));
  const [house] = own.filter((cell) => able(state, side, cell).sell).sort((one, other) => GROUPS[CELLS[one].group].pull - GROUPS[CELLS[other].group].pull || rentOf(state, one) - rentOf(state, other));
  if (pawn !== undefined && (cost(pawn) < 1000 || house === undefined)) return { kind: 'pawn', cell: pawn };
  if (house !== undefined) return { kind: 'sell', cell: house };
  return { kind: 'quit' };
}

function gainOf(state, side, { from, to, give, take }) {
  const after = withOwner(state, [...give.cells.map((cell) => [cell, to]), ...take.cells.map((cell) => [cell, from])]);
  const [lost, got] = side === from ? [give, take] : [take, give];
  return {
    own: estateOf(after, side) - estateOf(state, side) + got.cash - lost.cash - feesOf(state, got.cells) + (got.passes - lost.passes) * 40,
    rival: estateOf(after, side === from ? to : from) - estateOf(state, side === from ? to : from),
    isHurt: state.cash[side] + got.cash - lost.cash < 30,
  };
}

export function answer(state, trade, level) {
  const way = WAYS[level] ?? WAYS.normal;
  const { own, rival, isHurt } = gainOf(state, trade.to, trade);
  const score = own - Math.max(0, rival) * way.harm - way.margin;
  if (score >= 0 && !isHurt) return { isOk: true };
  const more = roundUp(Math.max(TEN, -score));
  const { take, give, from } = trade;
  const back = Math.min(take.cash, more);
  const asked = { ...trade, take: { ...take, cash: take.cash - back }, give: { ...give, cash: give.cash + more - back } };
  return { isOk: false, asked: !isHurt && give.cells.length + take.cells.length && asked.give.cash <= state.cash[from] && isFair(state, asked) ? asked : undefined };
}

export const offerName = ({ to, give, take }) => [to, ...give.cells, '/', ...take.cells].join(',');
export function propose(state, side, level, refused = []) {
  const way = WAYS[level] ?? WAYS.normal;
  const streets = Object.values(GROUPS).filter(({ cost }) => cost);
  const missing = (one, other) => streets.flatMap(({ cells }) => {
    const left = cells.filter((cell) => state.owner[cell] !== one);
    return left.length === 1 && state.owner[left[0]] === other && isLoose(state, left[0]) ? left : [];
  });
  const offers = sidesOf(state).filter((other) => other !== side).flatMap((to) => {
    const wanted = missing(side, to);
    const offered = missing(to, side);
    const spare = lotsOf(state, side).filter((cell) => isLoose(state, cell) && !hasGroup(state, side, cell) && !offered.includes(cell));
    return wanted.flatMap((take) => [...offered.map((cell) => [cell]), ...spare.map((cell) => [cell]), []].filter((give) => !give.some((cell) => matesOf(take).includes(cell))).map((give) => {
      const trade = { kind: 'trade', from: side, to, give: { cells: give, cash: 0, passes: 0 }, take: { cells: [take], cash: 0, passes: 0 } };
      const mine = gainOf(state, side, trade);
      const theirs = gainOf(state, to, trade);
      const gap = theirs.own - Math.max(0, theirs.rival) * 0.45;
      const cash = gap < 0 ? roundUp(-gap + 10) : 0;
      return { trade: { ...trade, give: { ...trade.give, cash } }, score: mine.own - Math.max(0, mine.rival) * way.harm - cash, cash };
    }));
  }).filter(({ trade, score, cash }) => score > way.margin && cash <= state.cash[side] - 60 && isFair(state, trade) && !refused.includes(offerName(trade)));
  const [best] = offers.sort((one, other) => other.score - one.score);
  return best?.trade;
}
export function think(state, side, level, random) {
  const way = WAYS[level] ?? WAYS.normal;
  const { phase, cash } = state;
  if (phase === 'debt') return raise(state, side);
  if (phase === 'auction') {
    const { cell, amount } = state.bid;
    const most = Math.min(cash[side] - way.spare / 3, worthOf(state, side, cell) * way.wants);
    const least = leastBid(state);
    const jump = amount < most * 0.45 ? 50 : amount < most * 0.75 ? 20 : TEN;
    const next = amount ? Math.min(amount + jump, Math.floor(most)) : Math.max(least, roundUp(most * 0.3));
    return next >= least && next <= most ? { kind: 'bid', amount: next } : { kind: 'fold' };
  }
  if (phase === 'buy') {
    const { wants } = state;
    const { price } = CELLS[wants];
    if (cash[side] < price) return { kind: 'refuse' };
    const isKey = worthOf(state, side, wants) > price * 1.5;
    const left = cash[side] - price;
    const isFine = left >= (isKey ? 0 : way.spare * 0.6);
    const isLazy = !isKey && random() < way.lazy;
    return { kind: isFine && !isLazy ? 'buy' : 'refuse' };
  }
  const better = improve(state, side, way);
  if (better) return better;
  if (phase === 'end') return { kind: 'end' };
  if (state.held[side]) {
    const free = LOTS.filter((cell) => state.owner[cell] === BANK).length;
    const isRisky = dangerOf(state, side) > 200;
    const wantsOut = level === 'easy' ? cash[side] > 700 : free > 3 || !isRisky;
    if (wantsOut && state.passes[side].length) return { kind: 'pass' };
    if (wantsOut && cash[side] >= BAIL + way.spare) return { kind: 'bail' };
  }
  return { kind: 'roll' };
}
