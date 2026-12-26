import { CELLS, GROUPS } from './monopoly-cells.js';
import {
  able, BANK, costOf, feesOf, hasGroup, HOTEL, isLoose, leastBid, lotsOf, matesOf, pawnOf, redeemOf, rentOf,
} from './rules-monopoly.js';

const STEP = 10;
export const money = (amount) => `$${amount}`;
const element = (name, className, text) => {
  const some = document.createElement(name);
  if (className) some.className = className;
  if (text !== undefined) some.textContent = text;
  return some;
};
const tintOf = (cell) => GROUPS[CELLS[cell].group].color;
const housesIn = (count) => (count === HOTEL ? 'un hotel' : count === 1 ? '1 casa' : `${count} casas`);

function rentRows(state, cell) {
  const { kind, rents } = CELLS[cell];
  const side = state.owner[cell];
  const count = state.houses[cell];
  const own = side === BANK ? 0 : matesOf(cell).filter((mate) => state.owner[mate] === side).length;
  const isLive = side !== BANK && !state.pawned[cell];
  if (kind === 'ride') return [1, 2, 3, 4].map((many) => [many === 1 ? 'Con 1 transporte' : `Con ${many} transportes`, money(25 * 2 ** (many - 1)), isLive && own === many]);
  if (kind === 'service') return [['Con 1 servicio', '4 veces los dados', isLive && own === 1], ['Con los 2', '10 veces los dados', isLive && own === 2]];
  const isWhole = side !== BANK && hasGroup(state, side, cell);
  return [
    ['Sin casas', money(rents[0]), isLive && !count && !isWhole],
    ['Con todo el color', money(rents[0] * 2), isLive && !count && isWhole],
    ...[1, 2, 3, 4, HOTEL].map((many) => [many === HOTEL ? 'Con hotel' : `Con ${housesIn(many)}`, money(rents[many]), isLive && count === many]),
  ];
}

export function deedOf(state, cell, names, ownerName) {
  const card = element('div', 'deed');
  card.style.setProperty('--tint', tintOf(cell));
  card.dataset.group = CELLS[cell].group;
  card.append(element('h2', '', names[cell]));
  const table = element('table');
  const body = element('tbody');
  rentRows(state, cell).forEach(([says, value, isNow]) => {
    const row = element('tr');
    row.toggleAttribute('data-now', isNow);
    row.append(Object.assign(element('th', '', says), { scope: 'row' }), element('td', '', value));
    body.append(row);
  });
  table.append(body);
  card.append(table);
  const cost = costOf(cell);
  card.append(element('p', 'deed-note', `${cost ? `Cada casa cuesta ${money(cost)}. ` : ''}Si se hipoteca, da ${money(pawnOf(cell))}.`));
  if (ownerName) card.append(element('p', 'deed-owner', state.pawned[cell] ? `De ${ownerName}, hipotecada: no cobra renta.` : `De ${ownerName}.`));
  return card;
}

const ACTS = {
  build: (state, cell) => [state.houses[cell] === HOTEL - 1 ? 'Hotel' : 'Casa', -costOf(cell)],
  sell: (state, cell) => [state.houses[cell] === HOTEL ? 'Vender hotel' : 'Vender casa', costOf(cell) / 2],
  pawn: (_, cell) => ['Hipotecar', pawnOf(cell)],
  redeem: (_, cell) => ['Levantar', -redeemOf(cell)],
};

export function actionsOf(state, side, cell, onAct) {
  const can = able(state, side, cell);
  return Object.keys(ACTS).filter((kind) => can[kind]).map((kind) => {
    const [says, gain] = ACTS[kind](state, cell);
    const button = element('button', `lot-act is-${kind}`);
    button.type = 'button';
    button.append(element('span', '', says), element('b', '', `${gain > 0 ? '+' : '−'}${money(Math.abs(gain))}`));
    button.addEventListener('click', () => onAct({ kind, cell }));
    return button;
  });
}

const stateWords = (state, side, cell) => {
  if (state.pawned[cell]) return 'Hipotecada';
  if (CELLS[cell].kind === 'service') return `Renta: ${hasGroup(state, side, cell) ? 10 : 4} veces los dados`;
  const count = state.houses[cell];
  return `${count ? `Con ${housesIn(count)}. ` : ''}Renta ${money(rentOf(state, cell))}`;
};

export function estateOf(state, side, names, onAct) {
  const list = element('div', 'estate');
  const own = lotsOf(state, side);
  if (!own.length) list.append(element('p', '', 'Todavía no hay calles aquí.'));
  Object.entries(GROUPS).forEach(([name, { cells, color }]) => {
    const mine = cells.filter((cell) => own.includes(cell));
    if (!mine.length) return;
    const group = element('section', 'estate-group');
    group.style.setProperty('--tint', color);
    group.dataset.group = name;
    group.toggleAttribute('data-whole', mine.length === cells.length);
    mine.forEach((cell) => {
      const row = element('div', 'estate-lot');
      row.toggleAttribute('data-pawned', state.pawned[cell]);
      const words = element('p');
      words.append(element('b', '', names[cell]), element('span', '', stateWords(state, side, cell)));
      const acts = element('div', 'estate-acts');
      acts.append(...actionsOf(state, side, cell, onAct));
      row.append(words, acts);
      group.append(row);
    });
    list.append(group);
  });
  return list;
}

export function dealEditor(state, { from, partners, names, callOf, givesOf, start }, onChange) {
  const editor = element('div', 'deal');
  const now = start ?? { to: partners[0], give: { cells: [], cash: 0, passes: 0 }, take: { cells: [], cash: 0, passes: 0 } };
  const column = (key) => {
    const side = key === 'give' ? from : now.to;
    const part = now[key];
    const place = element('section', 'deal-side');
    place.append(element('h3', '', givesOf(side)));
    const range = element('input');
    Object.assign(range, { type: 'range', min: 0, max: Math.floor(state.cash[side] / STEP) * STEP, step: STEP, value: part.cash });
    range.setAttribute('aria-label', `Dinero que da ${callOf(side)}`);
    const shown = element('output', '', money(part.cash));
    range.addEventListener('input', () => {
      part.cash = Number(range.value);
      shown.textContent = money(part.cash);
      onChange(now);
    });
    const cash = element('div', 'deal-cash');
    cash.append(shown, range);
    const lots = element('div', 'deal-lots');
    lotsOf(state, side).forEach((cell) => {
      const chip = element('button', 'lot-chip');
      Object.assign(chip, { type: 'button', disabled: !isLoose(state, cell) });
      chip.style.setProperty('--tint', tintOf(cell));
      chip.append(element('i'), element('span', '', `${names[cell]}${state.pawned[cell] ? ' (hipotecada)' : ''}`));
      chip.setAttribute('aria-pressed', part.cells.includes(cell));
      chip.addEventListener('click', () => {
        part.cells = part.cells.includes(cell) ? part.cells.filter((some) => some !== cell) : [...part.cells, cell];
        chip.setAttribute('aria-pressed', part.cells.includes(cell));
        onChange(now);
      });
      lots.append(chip);
    });
    if (state.passes[side].length) {
      const chip = element('button', 'lot-chip is-pass');
      chip.type = 'button';
      chip.append(element('i'), element('span', '', 'Carta para salir de la cárcel'));
      chip.setAttribute('aria-pressed', Boolean(part.passes));
      chip.addEventListener('click', () => {
        part.passes = 1 - part.passes;
        chip.setAttribute('aria-pressed', Boolean(part.passes));
        onChange(now);
      });
      lots.append(chip);
    }
    if (!lots.childElementCount) lots.append(element('p', '', 'Sin calles'));
    place.append(cash, lots);
    return place;
  };
  const sides = element('div', 'deal-sides');
  const draw = () => {
    sides.replaceChildren(column('give'), column('take'));
    onChange(now);
  };
  if (partners.length > 1) {
    const choice = element('div', 'deal-partners');
    partners.forEach((side) => {
      const button = element('button', 'games-plain', `Con ${callOf(side)}`);
      button.type = 'button';
      button.setAttribute('aria-pressed', side === now.to);
      button.addEventListener('click', () => {
        now.to = side;
        now.take = { cells: [], cash: 0, passes: 0 };
        [...choice.children].forEach((some) => some.setAttribute('aria-pressed', some === button));
        draw();
      });
      choice.append(button);
    });
    editor.append(choice);
  }
  editor.append(sides);
  draw();
  return editor;
}

export function dealWords(state, trade, { names, givesOf }) {
  const place = element('div', 'deal-sides is-read');
  [[trade.from, trade.give, trade.take], [trade.to, trade.take, trade.give]].forEach(([side, part, got]) => {
    const column = element('section', 'deal-side');
    column.append(element('h3', '', givesOf(side)));
    const lots = element('div', 'deal-lots');
    if (part.cash) lots.append(element('b', 'deal-money', money(part.cash)));
    part.cells.forEach((cell) => {
      const chip = element('span', 'lot-chip');
      chip.style.setProperty('--tint', tintOf(cell));
      chip.append(element('i'), element('span', '', `${names[cell]}${state.pawned[cell] ? ' (hipotecada)' : ''}`));
      lots.append(chip);
    });
    if (part.passes) lots.append(element('span', 'lot-chip is-pass', 'Carta para salir de la cárcel'));
    if (!lots.childElementCount) lots.append(element('p', '', 'Nada'));
    column.append(lots);
    const fees = feesOf(state, got.cells);
    if (fees) column.append(element('p', 'deed-note', `Y paga ${money(fees)} al banco por lo hipotecado.`));
    place.append(column);
  });
  return place;
}

export function bidsOf(state, side) {
  const { amount } = state.bid;
  const cash = state.cash[side];
  const list = (amount ? [10, 50, 100] : [10, 60, 120]).map((more) => amount + more).filter((value) => value <= cash);
  if (!list.length && cash >= leastBid(state)) list.push(cash);
  return list;
}

export function lotHead(cell, names, text) {
  const head = element('div', 'lot-head');
  head.style.setProperty('--tint', tintOf(cell));
  head.append(element('h2', '', names[cell]), element('p', '', text));
  return head;
}
