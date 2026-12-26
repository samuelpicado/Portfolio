export const START = 100;
const LEAST = 5;
export const VALUES = [1, 5, 25, 100];
const DECKS = 4;
const RESERVE = 52;
const STAND = 17;
const GOAL = 21;

const rankOf = (card) => card % 13;
export const worthOf = (card) => (rankOf(card) ? Math.min(10, rankOf(card) + 1) : 11);

export function countOf(cards) {
  let total = cards.reduce((sum, card) => sum + worthOf(card), 0);
  let soft = cards.filter((card) => !rankOf(card)).length;
  while (total > GOAL && soft) {
    total -= 10;
    soft -= 1;
  }
  return { total, isSoft: soft > 0, isBust: total > GOAL };
}
export const isNatural = ({ cards, isSplit }) => cards.length === 2 && !isSplit && countOf(cards).total === GOAL;

function newShoe(random = Math.random) {
  const shoe = Array.from({ length: DECKS * 52 }, (_, i) => i % 52);
  for (let i = shoe.length - 1; i > 0; i -= 1) {
    const k = Math.floor(random() * (i + 1));
    [shoe[i], shoe[k]] = [shoe[k], shoe[i]];
  }
  return shoe;
}

export function fewest(amount) {
  const chips = [];
  let rest = amount;
  [...VALUES].reverse().forEach((value) => {
    for (; rest >= value; rest -= value) chips.push(value);
  });
  return chips;
}

export function handy(amount) {
  const ones = amount % 5;
  const inFives = (amount - ones) / 5;
  let fives = inFives % 5;
  if (fives < 3 && inFives - fives >= 5) fives += 5;
  const inQuarters = (inFives - fives) / 5;
  let quarters = inQuarters % 4;
  if (quarters < 2 && inQuarters - quarters >= 4) quarters += 4;
  return [ones, fives, quarters, (inQuarters - quarters) / 4];
}

export const purseOf = (state, side) => (state.mode === 'team' ? 0 : side);
export const bankOf = (state, side) => state.banks[purseOf(state, side)];
const orderOf = ({ mode, first }) => (mode === 'solo' ? [0] : [first, 1 - first]);
export const activeOf = (state) => state.seats[state.side]?.hands[state.at];

export function limitsOf(state) {
  const bank = bankOf(state, state.side);
  const isSharing = state.mode === 'team' && state.side === orderOf(state)[0] && bank >= LEAST * 2;
  return { least: Math.min(LEAST, bank), most: isSharing ? bank - LEAST : bank };
}

const emptySeats = (mode) => Array.from({ length: mode === 'solo' ? 1 : 2 }, () => ({ hands: [], safe: 0 }));

export function begin({ mode, first = 0, rounds = 10, random }) {
  const opener = mode === 'solo' ? 0 : first;
  return {
    mode, rounds, round: 1, first: opener, side: opener, at: 0, phase: 'bet', banks: mode === 'versus' ? [START, START] : [START], seats: emptySeats(mode), dealer: [], shoe: newShoe(random), used: 0,
  };
}

export function able(state) {
  const hand = activeOf(state);
  if (state.phase !== 'act' || !hand) return [];
  const isFirst = hand.cards.length === 2;
  const canRaise = isFirst && bankOf(state, state.side) >= hand.bet;
  const isPair = isFirst && worthOf(hand.cards[0]) === worthOf(hand.cards[1]);
  return ['hit', 'stand', ...(canRaise ? ['double'] : []), ...(canRaise && isPair && !hand.isSplit ? ['split'] : [])];
}

export function advise(state) {
  if (state.phase === 'insure') return 'no';
  const can = able(state);
  const { cards } = activeOf(state);
  const { total, isSoft } = countOf(cards);
  const shown = worthOf(state.dealer[0]);
  const within = (low, high) => shown >= low && shown <= high;
  const raise = (other = 'hit') => (can.includes('double') ? 'double' : other);
  if (can.includes('split')) {
    const pair = worthOf(cards[0]);
    const isWorth = {
      2: within(2, 7), 3: within(2, 7), 4: within(5, 6), 6: within(2, 6), 7: within(2, 7), 8: true, 9: within(2, 9) && shown !== 7, 11: true,
    }[pair];
    if (isWorth) return 'split';
  }
  if (isSoft) {
    if (total >= 19) return 'stand';
    if (total === 18) return within(3, 6) ? raise('stand') : within(2, 8) ? 'stand' : 'hit';
    return within({ 17: 3, 16: 4, 15: 4 }[total] ?? 5, 6) ? raise() : 'hit';
  }
  if (total >= 17) return 'stand';
  if (total >= 13) return within(2, 6) ? 'stand' : 'hit';
  if (total === 12) return within(4, 6) ? 'stand' : 'hit';
  if (total === 11) return within(2, 10) ? raise() : 'hit';
  if (total === 10) return within(2, 9) ? raise() : 'hit';
  return total === 9 && within(3, 6) ? raise() : 'hit';
}

export function apply(before, move, random) {
  const state = structuredClone(before);
  const events = [];
  const tell = (kind, some) => events.push({ kind, ...some });
  const pay = (side, amount) => { state.banks[purseOf(state, side)] += amount; };
  const seats = orderOf(state).map((side) => ({ side, seat: state.seats[side] }));

  const draw = (side, at, some) => {
    const card = state.shoe.pop();
    const cards = side < 0 ? state.dealer : state.seats[side].hands[at].cards;
    cards.push(card);
    tell('card', { side, at, card, place: cards.length - 1, ...some });
  };
  const isOver = ({ cards, isDone }) => isDone || countOf(cards).total >= GOAL;

  function settle() {
    const { total, isBust } = countOf(state.dealer);
    const isDealt = isNatural({ cards: state.dealer });
    const results = seats.flatMap(({ side, seat }) => seat.hands.map((hand, at) => {
      const own = countOf(hand.cards).total;
      let fate = 'lose';
      if (own > GOAL) fate = 'bust';
      else if (isNatural(hand)) fate = isDealt ? 'push' : 'natural';
      else if (isDealt) fate = 'lose';
      else if (isBust || own > total) fate = 'win';
      else if (own === total) fate = 'push';
      const won = { natural: Math.ceil(hand.bet * 1.5), win: hand.bet }[fate] ?? 0;
      const back = won || fate === 'push' ? hand.bet : 0;
      pay(side, won + back);
      return { side, at, fate, bet: hand.bet, won, back };
    }));
    const safes = seats.filter(({ seat }) => seat.safe).map(({ side, seat }) => {
      const won = seat.safe * 2;
      pay(side, won + seat.safe);
      return { side, bet: seat.safe, won };
    });
    state.phase = 'done';
    tell('settle', { results, safes });
  }

  function finish() {
    tell('reveal');
    const isAlive = seats.some(({ seat }) => seat.hands.some((hand) => !isNatural(hand) && !countOf(hand.cards).isBust));
    if (isAlive) while (countOf(state.dealer).total < STAND) draw(-1, 0);
    settle();
  }

  function advance() {
    const spots = seats.flatMap(({ side, seat }) => seat.hands.map((hand, at) => ({ side, at, hand })));
    const next = spots.find(({ hand }) => !isOver(hand));
    if (next) Object.assign(state, { phase: 'act', side: next.side, at: next.at });
    else finish();
  }

  function peek() {
    const shown = worthOf(state.dealer[0]);
    const isDealt = isNatural({ cards: state.dealer });
    if (shown >= 10) tell('peek', { isDealt });
    if (!isDealt) {
      const lost = seats.filter(({ seat }) => seat.safe).map(({ side }) => side);
      if (lost.length) tell('unsafe', { sides: lost });
      lost.forEach((side) => { state.seats[side].safe = 0; });
    }
    if (isDealt) finish();
    else advance();
  }

  function askSafe(from) {
    const next = worthOf(state.dealer[0]) === 11 && seats.slice(from).find(({ side, seat }) => {
      const half = Math.floor((seat.hands[0]?.bet ?? 0) / 2);
      return half && bankOf(state, side) >= half;
    });
    if (next) Object.assign(state, { phase: 'insure', side: next.side, at: 0 });
    else peek();
  }

  function deal() {
    const playing = seats.filter(({ seat }) => seat.hands.length);
    for (let i = 0; i < 2; i += 1) {
      playing.forEach(({ side }) => draw(side, 0));
      draw(-1, 0, { isHidden: i === 1 });
    }
    askSafe(0);
  }

  const place = seats.findIndex(({ side }) => side === state.side);
  if (move.kind === 'bet') {
    pay(state.side, -move.amount);
    state.seats[state.side].hands = [{ cards: [], bet: move.amount }];
    tell('bet', { side: state.side, amount: move.amount });
    const next = seats[place + 1];
    if (next && bankOf(state, next.side)) state.side = next.side;
    else deal();
  } else if (move.kind === 'insure') {
    if (move.isTaken) {
      const amount = Math.floor(state.seats[state.side].hands[0].bet / 2);
      pay(state.side, -amount);
      state.seats[state.side].safe = amount;
      tell('safe', { side: state.side, amount });
    }
    askSafe(place + 1);
  } else if (move.kind === 'next') {
    tell('sweep', { count: state.dealer.length + state.seats.reduce((sum, { hands }) => sum + hands.reduce((all, { cards }) => all + cards.length, 0), 0) });
    state.used += events[0].count;
    Object.assign(state, { round: state.round + 1, dealer: [], seats: emptySeats(state.mode), at: 0, phase: 'bet' });
    if (state.mode !== 'solo') state.first = 1 - state.first;
    state.side = state.first;
    if (state.shoe.length < RESERVE) {
      Object.assign(state, { shoe: newShoe(random), used: 0 });
      tell('shuffle');
    }
  } else {
    const { side, at } = state;
    const { hands } = state.seats[side];
    const hand = hands[at];
    if (move.kind === 'hit') draw(side, at);
    else if (move.kind === 'stand') hand.isDone = true;
    else if (move.kind === 'double') {
      pay(side, -hand.bet);
      tell('double', { side, at, amount: hand.bet });
      Object.assign(hand, { bet: hand.bet * 2, isDone: true, isDoubled: true });
      draw(side, at, { isAcross: true });
    } else {
      pay(side, -hand.bet);
      const isAces = !rankOf(hand.cards[0]);
      hands[0] = { cards: [hand.cards[0]], bet: hand.bet, isSplit: true, isDone: isAces };
      hands[1] = { cards: [hand.cards[1]], bet: hand.bet, isSplit: true, isDone: isAces };
      tell('split', { side, amount: hand.bet });
      draw(side, 0);
      draw(side, 1);
    }
    advance();
  }
  return { state, events };
}

export function verdict({
  phase, mode, banks, round, rounds,
}) {
  if (phase !== 'done') return undefined;
  const isBroke = banks.some((bank) => !bank);
  if (!isBroke && round < rounds) return undefined;
  const [one, other] = mode === 'versus' ? banks : [banks[0], START];
  return { winner: one === other ? undefined : Number(other > one), isBroke };
}
