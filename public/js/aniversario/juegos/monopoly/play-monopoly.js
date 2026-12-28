import { casePieces, openCase } from './monopoly-case.js';
import { CARDS, CELLS, GROUPS } from './monopoly-cells.js';
import { answer, decide, offerName, propose } from './monopoly-mind.js';
import { NOTES } from './monopoly-paint.js';
import {
  angleOf, BIG, buildBoard, fewest, handy, pieces, placeOf, shrunkAt, spotOf, THICK, WIDE,
} from './monopoly-props.js';
import {
  actionsOf, bidsOf, dealEditor, dealWords, deedOf, estateOf, lotHead, money,
} from './monopoly-sheets.js';
import { FIGURES, sizeOf, USUAL } from './monopoly-tokens.js';
import {
  able, apply, BAIL, BANK, begin, deciderOf, HOTEL, isFair, isLot, LOTS, lotsOf, reachOf, tradersOf, verdict,
} from './rules-monopoly.js';
import { createDie, throwDie } from '../base/table-dice.js';
import { rounded, scatter, slab, THREE } from '../base/table-set.js';

const WEB = 2;
const [GAP, COLUMN, ROOM] = [0.35, 4.3, 0.95];
const FIRST = WIDE / 2;
const DICE = [[2.2, -2.95, 0.3], [3.2, -2.5, -0.4]];
const BANK_AT = [-2, 2.75];
const TILTS = [0.3, 0.44];
const GIFTS = { 15: 3, 30: 2, 0: 0 };
const REST = 25;
const NAMES = Object.keys(GROUPS);

const countOf = (mode, settings) => (mode === 'versus' && settings?.guest === 'yes' ? 3 : 2);

function layoutOf(width, height, count) {
  if (height > width) {
    const spare = ((height / width) * ROOM - 1) * (WIDE + 0.3);
    const tall = Math.min(4.1, Math.max(2.25, spare / count - GAP));
    const isDouble = tall > 3;
    const big = isDouble ? Math.min(1.36, tall / 2.9) : 1;
    const row = (top) => {
      const middle = top - tall / 2;
      return {
        big,
        tag: [2.3 * big - FIRST, middle + 1.02 * big],
        notes: (kind) => [(0.6 + (kind % 4) * 1.04 + (kind > 3 ? 0.52 : 0)) * big - FIRST, middle + (kind > 3 ? -0.54 : 0.06) * big],
        deeds: isDouble
          ? (i, k) => [FIRST - 6.9 + (i % 5) * 1.5, middle + (Math.floor(i / 5) ? -0.72 : 1.18) - k * 0.24]
          : (i, k) => [FIRST - 8.2 + i * 0.87, middle + 0.4 - k * 0.24],
        center: [0, middle],
      };
    };
    const above = (k) => FIRST + (GAP + tall) * (k + 1);
    const areas = [row(-FIRST - GAP), row(above(0)), ...(count > 2 ? [row(above(1))] : [])];
    const [top, low] = [above(count - 2), -FIRST - GAP - tall];
    return { areas, size: [WIDE + 0.3, top - low, 0.5], at: [0, (top + low) / 2], photos: [] };
  }
  const block = (left, top) => ({
    big: 1,
    tag: [left + COLUMN / 2, top - 0.3],
    notes: (kind) => [left + 0.62 + (kind % 4) * 1.03 + (kind > 3 ? 0.5 : 0), top - (kind > 3 ? 1.62 : 1.04)],
    deeds: (i, k) => [left + 0.46 + (i % 5) * 0.85, top - 2.5 - Math.floor(i / 5) * 1.72 - k * 0.25],
    center: [left + COLUMN / 2, top - 2.4],
  });
  const [left, right] = [-FIRST - GAP - COLUMN, FIRST + GAP];
  const [high, low] = [FIRST - 0.1, -0.7];
  const areas = [block(left, low), block(right, low), ...(count > 2 ? [block(right, high)] : [])];
  return {
    areas,
    size: [WIDE + (COLUMN + GAP) * 2 + 0.2, WIDE, 0.5],
    at: [0, 0],
    photos: [[left + COLUMN / 2, 3.35, 0.08], ...(count > 2 ? [] : [[right + COLUMN / 2, 3.35, -0.07]])],
  };
}

async function play(ctx, kept) {
  const {
    stage, hands, sound, mode, names: people, pictures, data, first, level, settings, setBar, press, ask, say, showTurn, showCard, hideCard, keep, random,
  } = ctx;
  const count = countOf(mode, settings);
  const layout = layoutOf(stage.view.width, stage.view.height, count);
  const coatsOf = mode === 'versus' ? ['rose', 'chrome', 'gold'] : ['rose', 'gold'];
  const custom = Array.isArray(data.calles) ? data.calles : [];
  const streets = CELLS.flatMap(({ kind }, cell) => (kind === 'street' ? [cell] : []));
  const names = CELLS.map(({ name }, cell) => String(custom[streets.indexOf(cell)] || name));
  const rounds = Number(settings.rounds);
  let state = kept?.state ?? begin({
    count, humans: mode === 'versus' ? 2 : 1, first, limit: rounds, gifts: GIFTS[rounds] ?? 0, isAuctioned: settings.auction !== 'no',
  });
  let refused = kept?.refused ?? [];
  let patience = kept?.patience ?? 0;
  const known = kept?.figures ?? [];
  const figures = state.out.map((_, side) => (FIGURES[known[side]] ? known[side] : USUAL[coatsOf[side]]));
  const save = () => keep({
    state, refused, patience, figures,
  });
  const pace = stage.isStill ? 0.4 : 1;
  const pause = (time) => stage.wait(time * pace);

  const isWeb = (side) => (mode === 'versus' ? side === WEB : side === 1);
  const whoOf = (side) => (isWeb(side) ? WEB : mode === 'team' ? state.turns[0] % 2 : side);
  const callOf = (side) => (side === BANK ? 'el banco' : isWeb(side) ? 'la web' : mode === 'versus' ? people[side] : mode === 'team' ? 'ustedes' : 'ti');
  const titleOf = (side) => (isWeb(side) ? 'La web' : mode === 'versus' ? people[side] : mode === 'team' ? 'Ustedes' : 'Tú');
  const form = (side) => (isWeb(side) || mode === 'versus' ? 0 : mode === 'team' ? 2 : 1);
  const says = (side, ...forms) => forms[form(side)];
  const givesOf = (side) => `${titleOf(side)} ${says(side, 'da', 'das', 'dan')}`;
  const tell = (side, note, title) => {
    showTurn({ mode, isBig: true, who: whoOf(side), title, note });
    say(`${titleOf(side)}: ${note}.`);
  };

  const board = buildBoard(stage, names);
  const seen = { owner: CELLS.map(() => BANK), houses: CELLS.map(() => 0), pawned: CELLS.map(() => false) };

  const bankTray = () => {
    const shape = rounded(4.5, 1.5, 0.16);
    shape.holes.push(rounded(4.34, 1.34, 0.1, THREE.Path));
    return shape;
  };
  stage.add(slab(rounded(4.42, 1.42, 0.13), 0.05, 0.015, { segments: 3 }), stage.coats.deep, { at: [...BANK_AT, 0.035] });
  stage.add(slab(bankTray(), 0.2, 0.03, { segments: 4 }), stage.coats.gold, { at: [...BANK_AT, 0.11] });
  NOTES.forEach((_, kind) => {
    const pile = board.pile(kind, [BANK_AT[0] - 1.62 + (kind % 4) * 1.08 + (kind > 3 ? 0.54 : 0), BANK_AT[1] + (kind > 3 ? -0.32 : 0.32)], 0.06);
    pile.root.rotation.z = 0;
    pile.set(9 + ((kind * 5) % 4));
  });
  const bankTag = stage.tag('Banco', [BANK_AT[0], BANK_AT[1] - 1, 0.02], 'is-spot');

  const purses = layout.areas.map((area, side) => ({
    area, cash: state.cash[side], piles: NOTES.map((_, kind) => board.pile(kind, area.notes(kind), -THICK, area.big)), tag: stage.tag('', [...area.tag, -THICK], `is-purse is-${coatsOf[side]}`),
  }));
  function fill(side) {
    const { cash, piles, tag } = purses[side];
    handy(cash).forEach((many, kind) => piles[kind].set(many));
    tag.set(`${titleOf(side)} ${money(cash)}`);
    stage.stir();
  }
  const purseAt = (side) => (side === BANK ? [...BANK_AT, 0.4] : [...purses[side].area.notes(1), 0.3 - THICK]);
  async function fly(from, to, amount) {
    if (stage.isStill) return;
    const [start, goal] = [purseAt(from), purseAt(to)];
    await Promise.all(fewest(amount).map(async (kind, i) => {
      const bill = board.bill(kind);
      bill.position.set(start[0] + (i % 3) * 0.16, start[1] - (i % 2) * 0.12, start[2] + i * 0.02);
      bill.rotation.z = (i % 3) * 0.14 - 0.14;
      await stage.hop(bill, [goal[0] + (i % 3) * 0.2, goal[1] - (i % 2) * 0.14, goal[2] + i * 0.02], { duration: 520, delay: i * 48, arc: 1.7 });
      stage.release(bill);
    }));
  }
  function flash(side, amount) {
    const tag = stage.tag(`${amount > 0 ? '+' : '−'}${money(Math.abs(amount))}`, [...purses[side].area.center, 0.3], `is-fate ${amount > 0 ? 'is-win' : 'is-lose'}`);
    if (!stage.isStill) {
      tag.element.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
      tag.element.animate({ transform: ['scale(.7)', 'none'] }, { duration: 260, easing: 'cubic-bezier(.2, 0, 0, 1)', composite: 'add' });
    }
    pause(1500).then(() => stage.untag(tag));
  }
  async function move(from, to, amount) {
    sound.play('paper', 0.22, 0.6);
    if (from !== BANK) {
      purses[from].cash -= amount;
      fill(from);
      flash(from, -amount);
    }
    await fly(from, to, amount);
    if (to === BANK) return;
    purses[to].cash += amount;
    fill(to);
    flash(to, amount);
    sound.play('chip', 0.7);
  }

  const deeds = {};
  const tabs = {};
  const deedHome = (cell) => {
    const side = seen.owner[cell];
    const held = NAMES.filter((name) => GROUPS[name].cells.some((mate) => seen.owner[mate] === side));
    const { group } = CELLS[cell];
    const k = GROUPS[group].cells.filter((mate) => seen.owner[mate] === side).indexOf(cell);
    return { at: [...layout.areas[side].deeds(held.indexOf(group), k), 0.02 + k * 0.03 - THICK], turn: seen.pawned[cell] ? Math.PI : 0 };
  };
  const rest = [...BANK_AT, 0.5];
  function arrange(isQuick) {
    return Promise.all(LOTS.map(async (cell) => {
      const side = seen.owner[cell];
      if (side === BANK) {
        if (tabs[cell]) {
          stage.release(tabs[cell]);
          delete tabs[cell];
        }
        const deed = deeds[cell];
        if (!deed) return;
        delete deeds[cell];
        await stage.hop(deed, rest, { duration: 420, arc: 1 });
        stage.release(deed);
        return;
      }
      if (tabs[cell]?.userData.side !== side) {
        if (tabs[cell]) stage.release(tabs[cell]);
        tabs[cell] = board.tab(cell, coatsOf[side]);
        tabs[cell].userData.side = side;
      }
      tabs[cell].scale.y = seen.pawned[cell] ? 0.4 : 1;
      const { at, turn } = deedHome(cell);
      const isNew = !deeds[cell];
      deeds[cell] ??= board.deed(cell, layout.areas[side].big);
      const deed = deeds[cell];
      if (isQuick) {
        deed.position.set(...at);
        deed.rotation.y = turn;
        return;
      }
      if (isNew) deed.position.set(...rest);
      const isFar = deed.position.distanceTo(new THREE.Vector3(...at)) > 0.01;
      const from = deed.rotation.y;
      if (!isFar && from === turn) return;
      await Promise.all([
        stage.hop(deed, at, { duration: isFar ? 520 : 360, arc: from === turn ? 1.1 : 0.8 }),
        from !== turn && stage.tween(360, (part) => { deed.rotation.y = from + (turn - from) * part; }),
      ]);
    }));
  }

  const built = CELLS.map(() => []);
  async function raise(cell, isQuick) {
    const now = seen.houses[cell];
    const own = built[cell];
    const isHotel = now === HOTEL;
    const goal = isHotel ? 1 : now;
    if (own.isHotel !== isHotel) {
      own.splice(0).forEach(stage.release);
      own.isHotel = isHotel;
    }
    while (own.length > goal) {
      const old = own.pop();
      if (isQuick || stage.isStill) stage.release(old);
      else stage.hop(old, [old.position.x, old.position.y, 2.4], { duration: 260, arc: 0 }).then(() => stage.release(old));
    }
    const falling = [];
    while (own.length < goal) {
      const mesh = board.building(isHotel);
      const at = board.homeOf(cell, isHotel ? HOTEL : own.length);
      mesh.rotation.z = angleOf(cell);
      own.push(mesh);
      if (isQuick) mesh.position.set(...at);
      else {
        mesh.position.set(at[0], at[1], 3);
        falling.push(stage.hop(mesh, at, { duration: 340, arc: 0, ease: (part) => part * part }).then(() => sound.play('place', isHotel ? 1 : 0.7)));
      }
    }
    await Promise.all(falling);
  }

  const tokens = kept ? figures.map((name, side) => board.token(name, coatsOf[side])) : [];
  const placed = { at: [...state.at], held: state.held.map(Boolean), out: [...state.out] };
  function poseOf(side) {
    const cell = placed.at[side];
    const mates = placed.at.map((_, other) => other).filter((other) => !placed.out[other] && placed.at[other] === cell && placed.held[other] === placed.held[side]);
    const count = mates.length;
    return {
      at: spotOf(side, {
        cell, isHeld: placed.held[side], order: mates.indexOf(side), count,
      }),
      lean: FIGURES[figures[side]].isAhead ? angleOf(cell) : 0,
      size: BIG * sizeOf(figures[side]) * shrunkAt(cell, count),
    };
  }
  function stand(isQuick) {
    return Promise.all(tokens.map((token, side) => {
      token.visible = !placed.out[side];
      if (placed.out[side]) return undefined;
      const { at, lean, size } = poseOf(side);
      if (isQuick) {
        token.position.set(...at);
        token.rotation.z = lean;
        token.scale.setScalar(size);
        return undefined;
      }
      const from = token.scale.x;
      return Promise.all([
        token.position.distanceTo(new THREE.Vector3(...at)) > 0.01 && stage.hop(token, at, { duration: 200, arc: 0.14, lean }),
        Math.abs(from - size) > 0.001 && stage.tween(200, (part) => token.scale.setScalar(from + (size - from) * part)),
      ]);
    }));
  }

  const dice = DICE.map(([x, y, lean], i) => {
    const die = createDie(stage, { size: 0.66, sound, coat: i ? 'ivory' : 'blush' });
    die.put(state.dice[i], [x, y, 0.01], lean);
    return die;
  });
  async function toss(values) {
    await Promise.all(dice.map(async (die, i) => {
      const [x, y] = DICE[i];
      if (i) await stage.wait(70 * pace);
      await die.roll(values[i], { from: [x + 2.6, y - 2.9 + i * 0.8], to: [x + (Math.random() - 0.5) * 0.24, y + (Math.random() - 0.5) * 0.24], z: 0.01, high: 2.6 });
    }));
  }

  function restore() {
    Object.assign(seen, { owner: [...state.owner], houses: [...state.houses], pawned: [...state.pawned] });
    arrange(true);
    CELLS.forEach((_, cell) => { raise(cell, true); });
    stand(true);
    purses.forEach((_, side) => fill(side));
    if (layout.photos.length) scatter(stage, pictures, [WIDE], { places: layout.photos, size: 3.7 });
  }

  const WHY = {
    go: (side) => says(side, 'Pasa por la Salida y cobra $200', 'Pasas por la Salida y cobras $200', 'Pasan por la Salida y cobran $200'),
    rent: (side, { to, amount }) => `${says(side, 'Paga', 'Pagas', 'Pagan')} ${money(amount)} de renta a ${callOf(to)}`,
    tax: (side, { amount }) => `${says(side, 'Paga', 'Pagas', 'Pagan')} ${money(amount)} al banco`,
    repairs: (side, { amount }) => `${says(side, 'Paga', 'Pagas', 'Pagan')} ${money(amount)} en arreglos`,
    bail: (side) => says(side, 'Paga $50 y sale de la cárcel', 'Pagas $50 y sales de la cárcel', 'Pagan $50 y salen de la cárcel'),
    fee: (side, { amount }) => `${says(side, 'Paga', 'Pagas', 'Pagan')} ${money(amount)} por recibirla hipotecada`,
  };
  async function draw({ side, deck, index }) {
    const { group, top, rest: home } = board.decks[deck];
    sound.play('flip', true);
    if (!stage.isStill) {
      const [x, y] = [group.position.x, group.position.y];
      await stage.tween(520, (part) => {
        top.position.set(-x * part * 0.8, -y * part * 0.8, home[2] + part * 3 + Math.sin(part * Math.PI) * 0.6);
        top.rotation.set(0, Math.PI * part, 0);
      });
    }
    const text = CARDS[deck][index].text.replace(/\{(\d+)\}/, (_, cell) => names[cell]);
    stage.wait(170).then(() => {
      top.visible = false;
      stage.stir();
    });
    await showCard({
      title: deck === 'luck' ? 'Suerte' : 'Buzón', text, note: isWeb(side) ? 'Le salió a la web.' : '', buttons: [['on', 'Seguir']], lasts: isWeb(side) ? 4200 : 0,
    });
    top.visible = true;
    top.position.set(...home);
    top.rotation.set(0, 0, 0);
    stage.stir();
  }

  const show = {
    async walk({ side, path, isJump }) {
      placed.held[side] = false;
      const quick = isJump && path.length > 6;
      for (const cell of path) {
        placed.at[side] = cell;
        const { at, lean } = poseOf(side);
        await stage.hop(tokens[side], at, { duration: quick ? 78 : 170, arc: quick ? 0.3 : 0.46, lean });
        sound.play('place', 0.42);
      }
      await stand();
    },
    async pay({
      from, to, amount, why, cell,
    }) {
      const side = why === 'go' ? to : from;
      if (WHY[why]) tell(side, WHY[why](side, { from, to, amount, cell }));
      await move(from, to, amount);
      if (WHY[why]) await pause(420);
    },
    card: draw,
    async lock({ side }) {
      tell(side, says(side, 'Va a la cárcel', 'Vas a la cárcel', 'Van a la cárcel'));
      placed.at[side] = 10;
      placed.held[side] = true;
      const { at, lean } = poseOf(side);
      await stage.hop(tokens[side], at, { duration: 900, arc: 2.6, lean });
      sound.play('locked');
      await stand();
      await pause(500);
    },
    async speed({ side }) {
      tell(side, says(side, 'Tres dobles seguidos: iba demasiado rápido', 'Tres dobles seguidos: ibas demasiado rápido', 'Tres dobles seguidos: iban demasiado rápido'));
      await pause(1100);
    },
    async free({ side, why }) {
      if (why === 'doubles') tell(side, says(side, 'Sacó dobles y sale de la cárcel', 'Sacaste dobles y sales de la cárcel', 'Sacaron dobles y salen de la cárcel'));
      if (why === 'pass') tell(side, says(side, 'Usa su carta y sale de la cárcel', 'Usas tu carta y sales de la cárcel', 'Usan su carta y salen de la cárcel'));
      placed.held[side] = false;
      sound.play('fit', 1);
      await stand();
      await pause(why === 'bail' ? 100 : 700);
    },
    async stuck({ side }) {
      tell(side, says(side, 'Sin dobles: sigue en la cárcel', 'Sin dobles: sigues en la cárcel', 'Sin dobles: siguen en la cárcel'));
      await pause(1100);
    },
    async sold({ cell, side, amount, isDirect }) {
      if (side === BANK) {
        showTurn({ mode, isBig: true, who: whoOf(state.side), title: 'Nadie la quiso', note: `${names[cell]} sigue libre` });
        await pause(1200);
        return;
      }
      seen.owner[cell] = side;
      tell(side, `${isDirect ? says(side, 'Compra', 'Compras', 'Compran') : says(side, 'Gana', 'Ganas', 'Ganan')} ${names[cell]}${isDirect ? '' : ` por ${money(amount)}`}`);
      sound.play('fit', 0.6);
      await arrange();
      await pause(350);
    },
    async fold({ side, isPoor }) {
      if (!isWeb(side)) return;
      tell(side, isPoor ? 'No le alcanza y se retira' : 'Se retira de la subasta');
      await pause(700);
    },
    async bid({ side, amount }) {
      sound.play('clack', 0.6);
      if (!isWeb(side)) return;
      tell(side, `Ofrece ${money(amount)}`);
      await pause(800);
    },
    async build({ side, cell, count: many }) {
      seen.houses[cell] = many;
      if (isWeb(side)) tell(side, `Construye ${many === HOTEL ? 'un hotel' : 'una casa'} en ${names[cell]}`);
      await raise(cell);
      if (isWeb(side)) await pause(350);
    },
    async sell({ side, cell, count: many }) {
      seen.houses[cell] = many;
      if (isWeb(side)) tell(side, `Vende construcciones en ${names[cell]}`);
      sound.play('pick');
      await raise(cell);
      if (isWeb(side)) await pause(300);
    },
    async pawn({ side, cell }) {
      seen.pawned[cell] = true;
      if (isWeb(side)) tell(side, `Hipoteca ${names[cell]}`);
      sound.play('flip', false);
      await arrange();
    },
    async redeem({ side, cell }) {
      seen.pawned[cell] = false;
      if (isWeb(side)) tell(side, `Levanta la hipoteca de ${names[cell]}`);
      sound.play('flip', true);
      await arrange();
    },
    async trade({ from, to, give, take }) {
      give.cells.forEach((cell) => { seen.owner[cell] = to; });
      take.cells.forEach((cell) => { seen.owner[cell] = from; });
      showTurn({ mode, isBig: true, who: whoOf(from), title: 'Trato hecho', note: `Entre ${callOf(from)} y ${callOf(to)}` });
      sound.play('beat');
      await arrange();
    },
    async broke({ side, to, cells }) {
      tell(side, says(side, 'Se quedó sin dinero y quiebra', 'Te quedaste sin dinero y quiebras', 'Se quedaron sin dinero y quiebran'));
      sound.play('thud');
      cells.forEach((cell) => {
        seen.owner[cell] = to;
        seen.houses[cell] = 0;
        if (to === BANK) seen.pawned[cell] = false;
        raise(cell);
      });
      placed.out[side] = true;
      await Promise.all([arrange(), stand()]);
      await pause(900);
    },
    auction() {},
    turn() {},
  };

  function check() {
    LOTS.forEach((cell) => { if (seen.houses[cell] !== state.houses[cell]) { seen.houses[cell] = state.houses[cell]; raise(cell, true); } });
    if (LOTS.some((cell) => seen.owner[cell] !== state.owner[cell] || seen.pawned[cell] !== state.pawned[cell])) {
      Object.assign(seen, { owner: [...state.owner], pawned: [...state.pawned] });
      arrange(true);
    }
    purses.forEach((purse, side) => {
      if (purse.cash === state.cash[side]) return;
      purse.cash = state.cash[side];
      fill(side);
    });
  }
  async function run(move) {
    const { state: next, events } = apply(state, move);
    const { side } = state;
    patience += 1;
    const who = whoOf(side);
    state = next;
    save();
    if (move.kind === 'roll') {
      await toss(move.dice);
      const total = move.dice[0] + move.dice[1];
      const isDouble = move.dice[0] === move.dice[1];
      const note = `${says(side, 'Sacó', 'Sacaste', 'Sacaron')} ${total}${isDouble ? ', con dobles' : ''}`;
      showTurn({ mode, isBig: true, who, note });
      say(`${titleOf(side)}: ${note}.`);
    }
    for (const event of events) await show[event.kind](event);
    check();
  }

  const priceTag = stage.tag('', [0, 0, 0], 'is-aim is-price');
  priceTag.element.hidden = true;
  const canHover = matchMedia('(hover: hover)').matches;
  function onHover(option) {
    if (!canHover) return;
    priceTag.element.hidden = !option || !isLot(option.id);
    if (priceTag.element.hidden) return;
    const cell = option.id;
    priceTag.at = [option.x, option.y + 0.9, 0.3];
    priceTag.set(`${names[cell]} ${money(CELLS[cell].price)}`);
    stage.stir();
  }
  const ownerWords = (cell) => {
    const side = state.owner[cell];
    if (side === BANK) return '';
    const houses = state.houses[cell];
    return `, de ${titleOf(side)}${state.pawned[cell] ? ', hipotecada' : houses === HOTEL ? ', con hotel' : houses ? `, con ${houses} ${houses === 1 ? 'casa' : 'casas'}` : ''}`;
  };
  const lotSpots = () => LOTS.map((cell) => {
    const [x, y] = placeOf(cell);
    return { id: cell, x, y, z: 0, r: 0.5, label: `${names[cell]}${ownerWords(cell)}` };
  });

  async function showLot(cell, side) {
    for (;;) {
      const owner = state.owner[cell];
      const card = deedOf(state, cell, names, owner === BANK ? '' : titleOf(owner));
      let chosen;
      const acts = owner === side ? actionsOf(state, side, cell, (move) => {
        chosen = move;
        hideCard();
      }) : [];
      if (acts.length) {
        const row = document.createElement('div');
        row.className = 'estate-acts';
        row.append(...acts);
        card.append(row);
      }
      await showCard({ body: card, says: `${names[cell]}${ownerWords(cell)}`, note: owner === BANK ? `Está libre. Cuesta ${money(CELLS[cell].price)}.` : '', buttons: [['close', 'Cerrar']] });
      if (!chosen) return;
      await run(chosen);
      if (state.phase === 'debt') return;
    }
  }

  async function openEstate(side) {
    const body = document.createElement('div');
    let isBusy = false;
    const fillIn = () => body.replaceChildren(estateOf(state, side, names, async (move) => {
      if (isBusy) return;
      isBusy = true;
      const top = body.firstElementChild?.scrollTop ?? 0;
      await run(move);
      isBusy = false;
      fillIn();
      body.firstElementChild.scrollTop = top;
      tellCash();
    }));
    const purse = document.createElement('p');
    purse.className = 'board-note';
    const tellCash = () => { purse.textContent = `${says(side, 'Tiene', 'Tienes', 'Tienen')} ${money(state.cash[side])}.`; };
    fillIn();
    tellCash();
    const whole = document.createElement('div');
    whole.className = 'estate-sheet';
    whole.append(purse, body);
    await showCard({ title: mode === 'versus' ? `Las calles de ${titleOf(side)}` : says(side, 'Sus calles', 'Tus calles', 'Sus calles'), body: whole, buttons: [['close', 'Listo']] });
  }

  async function answerOf(trade) {
    const { from, to } = trade;
    if (isWeb(to)) {
      const reply = answer(state, trade, level);
      if (reply.isOk) return trade;
      showTurn({ mode, isBig: true, who: WEB, title: 'La web no acepta', note: reply.asked ? 'Pero tiene otra idea' : 'Pide algo mejor' });
      if (!reply.asked) {
        await showCard({ title: 'La web no acepta', text: 'Prueba con otra calle o con más dinero.', buttons: [['on', 'Entendido']] });
        return undefined;
      }
      const choice = await showCard({ title: 'La web aceptaría esto', body: dealWords(state, reply.asked, { names, givesOf }), buttons: [['yes', 'Hacer el trato'], ['no', 'No']] });
      return choice === 'yes' ? reply.asked : undefined;
    }
    showTurn({ mode, isBig: true, who: whoOf(to), title: mode === 'versus' ? `Decide ${titleOf(to)}` : says(to, 'Decide', 'Tú decides', 'Ustedes deciden'), note: `Trato de ${callOf(from)}` });
    const choice = await showCard({
      title: `${titleOf(from)} ${says(from, 'propone', 'propones', 'proponen')} un trato`, body: dealWords(state, trade, { names, givesOf }), note: mode === 'versus' ? `${titleOf(to)}, ¿aceptas?` : '', buttons: [['yes', 'Aceptar'], ['no', 'No, gracias']],
    });
    return choice === 'yes' ? trade : undefined;
  }

  async function openDeal(from) {
    const partners = tradersOf(state);
    let trade;
    const editor = dealEditor(state, { from, partners, names, callOf, givesOf }, (now) => {
      trade = { kind: 'trade', from, to: now.to, give: now.give, take: now.take };
      const button = document.querySelector('.board-card [data-id="send"]');
      if (button) button.disabled = !isFair(state, trade);
    });
    const choice = await showCard({ title: 'Proponer un trato', body: editor, buttons: [['send', 'Proponer', { isOff: true }], ['close', 'Cancelar']] });
    if (choice !== 'send') return undefined;
    return answerOf(trade);
  }

  async function askTurn(side) {
    const { phase } = state;
    const isHeld = phase === 'roll' && state.held[side] > 0;
    const isAgain = phase === 'roll' && state.doubles > 0;
    const notes = phase === 'end' ? says(side, 'Puede construir antes de seguir', 'Puedes construir antes de seguir', 'Pueden construir antes de seguir') : isHeld ? `En la cárcel, intento ${state.held[side]} de 3` : isAgain ? says(side, 'Sacó dobles: tira otra vez', 'Sacaste dobles: tira otra vez', 'Sacaron dobles: tiren otra vez') : state.limit ? `Turno ${state.turns[side] + 1} de ${state.limit}` : says(side, 'Tira los dados', 'Tira los dados', 'Tiren los dados');
    tell(side, notes);
    const buttons = phase === 'end' ? [{ id: 'end', label: 'Terminar turno', isMain: true }] : [{ id: 'roll', label: 'Tirar', isMain: true }];
    if (isHeld && state.passes[side].length) buttons.push({ id: 'pass', label: 'Usar carta' });
    else if (isHeld && state.cash[side] >= BAIL) buttons.push({ id: 'bail', label: `Pagar ${money(BAIL)}` });
    buttons.push({ id: 'estate', label: 'Calles' }, { id: 'deal', label: 'Trato' });
    setBar({ buttons });
    const options = lotSpots();
    if (phase === 'roll') options.unshift({ id: 'roll', x: (DICE[0][0] + DICE[1][0]) / 2, y: (DICE[0][1] + DICE[1][1]) / 2, z: 0.3, r: 0.95, label: 'Tirar los dados' });
    const choice = await Promise.race([hands.pick(options, { onHover, focus: 'roll' }), press(...buttons.map(({ id }) => id))]);
    hands.end();
    onHover();
    setBar();
    if (choice === 'roll') return { kind: 'roll', dice: [throwDie(random), throwDie(random)] };
    if (choice === 'estate') await openEstate(side);
    else if (choice === 'deal') return openDeal(side);
    else if (typeof choice === 'number') await showLot(choice, side);
    else return { kind: choice };
    return undefined;
  }

  async function askBuy(side) {
    const { wants } = state;
    const { price } = CELLS[wants];
    const cash = state.cash[side];
    tell(side, says(side, `Llega a ${names[wants]}`, `Llegas a ${names[wants]}`, `Llegan a ${names[wants]}`));
    const buttons = [['buy', `Comprar por ${money(price)}`, { isOff: cash < price }]];
    if (cash < price && reachOf(state, side) >= price) buttons.push(['raise', 'Conseguir dinero']);
    buttons.push(['refuse', state.isAuctioned ? 'Subastar' : 'Dejarla libre']);
    const choice = await showCard({ body: deedOf(state, wants, names), says: names[wants], note: `${says(side, 'Tiene', 'Tienes', 'Tienen')} ${money(cash)}.`, buttons });
    if (choice !== 'raise') return { kind: choice };
    await openEstate(side);
    return undefined;
  }

  async function askBid(side) {
    const { cell, amount, leader } = state.bid;
    const isAlone = state.bid.inside.filter(Boolean).length === 1;
    tell(side, amount ? `Gana ${callOf(leader)} con ${money(amount)}` : 'Subasta: ofrece o pasa', mode === 'versus' ? `Ofrece ${titleOf(side)}` : says(side, '', 'Tu oferta', 'Su oferta'));
    const list = bidsOf(state, side);
    const choice = await showCard({
      isQuiet: true,
      body: lotHead(cell, names, amount ? `${titleOf(leader)} ${says(leader, 'ofrece', 'ofreces', 'ofrecen')} ${money(amount)}` : `Se subasta. Normalmente cuesta ${money(CELLS[cell].price)}`),
      says: names[cell],
      note: `${mode === 'versus' ? `${titleOf(side)} tiene` : says(side, '', 'Tienes', 'Tienen')} ${money(state.cash[side])}.${isAlone ? ' Nadie más la quiere.' : ''}`,
      buttons: [...list.map((value) => [`+${value}`, money(value)]), ['fold', 'Pasar']],
    });
    return choice === 'fold' ? { kind: 'fold' } : { kind: 'bid', amount: Number(choice.slice(1)) };
  }

  async function askDebt(side) {
    const [{ amount, to }] = state.debts;
    const isLost = reachOf(state, side) < amount;
    tell(side, `${says(side, 'Debe', 'Debes', 'Deben')} ${money(amount)} a ${callOf(to)}`.replace('a el banco', 'al banco'));
    let chosen;
    const body = document.createElement('div');
    body.className = 'estate-sheet';
    body.append(estateOf(state, side, names, (move) => {
      chosen = move;
      hideCard();
    }));
    const choice = await showCard({
      isQuiet: true,
      title: `${says(side, 'Faltan', 'Te faltan', 'Les faltan')} ${money(amount - state.cash[side])}`,
      text: isLost ? 'Ni vendiéndolo todo alcanza. Queda proponer un trato o rendirse.' : `${says(side, 'Vende o hipoteca', 'Vende o hipoteca', 'Vendan o hipotequen')} para pagar ${money(amount)}.`,
      body,
      buttons: [...(isLost ? [['quit', 'Rendirse']] : []), ['deal', 'Proponer un trato']],
    });
    if (chosen) return chosen;
    if (choice === 'quit') return { kind: 'quit' };
    return choice === 'deal' ? openDeal(side) : undefined;
  }

  const askMove = (side) => ({ buy: askBuy, auction: askBid, debt: askDebt }[state.phase] ?? askTurn)(side);

  async function webMove(side) {
    const { phase } = state;
    if (phase === 'roll' && !state.doubles) {
      tell(side, state.held[side] ? `En la cárcel, intento ${state.held[side]} de 3` : state.limit ? `Turno ${state.turns[side] + 1} de ${state.limit}` : 'Tira los dados');
    }
    if (['roll', 'end'].includes(phase) && patience > REST) {
      const offer = propose(state, side, level, refused);
      if (offer) {
        patience = 0;
        await pause(500);
        const trade = await answerOf(offer);
        if (trade) return trade;
        refused = [...refused, offerName(offer)].slice(-40);
        save();
      }
    }
    const move = decide(state, side, level);
    if (phase === 'buy') tell(side, `Llega a ${names[state.wants]}`);
    if (phase === 'debt') tell(side, 'Junta dinero para pagar');
    await pause({ roll: 750, buy: 850, end: 420, auction: 450, debt: 500 }[phase]);
    return move.kind === 'roll' ? { ...move, dice: [throwDie(random), throwDie(random)] } : move;
  }

  function tellEnd({ winner, isBroke, wealth }) {
    const at = [...placeOf(winner === undefined ? 0 : state.at[winner]), 0.4];
    const turns = Math.max(...state.turns);
    if (winner === undefined) return { winner, at: [0, 0, 0.4], text: `Terminaron iguales, con ${money(wealth[0])} cada quien.` };
    const loser = state.out.findIndex(Boolean);
    const own = `${titleOf(winner)} ${says(winner, 'terminó', 'terminaste', 'terminaron')} con ${money(wealth[winner])} entre dinero y calles`;
    const others = wealth.map((value, side) => (side === winner || state.out[side] ? '' : ` ${titleOf(side)}, con ${money(value)}.`)).join('');
    const text = isBroke ? `${titleOf(loser)} ${says(loser, 'quebró', 'quebraste', 'quebraron')} en ${turns} ${turns === 1 ? 'turno' : 'turnos'}. ${own}.${others}` : `${own}.${others}`;
    return { winner: mode === 'versus' ? winner : Number(winner !== 0), at, text, ...(mode === 'versus' && isWeb(winner) && { title: 'Ganó la web' }), ...(mode !== 'versus' && !winner && state.limit && { mark: wealth[0], markOf: state.limit }) };
  }

  async function chooseFigures() {
    const sides = state.out.map((_, side) => side);
    const humans = sides.filter((side) => !isWeb(side)).sort((one, other) => Number(other === state.side) - Number(one === state.side));
    const order = [...humans, ...sides.filter(isWeb)];
    const showcase = openCase(stage, coatsOf[order[0]]);
    bankTag.element.hidden = true;
    stage.render();
    await stage.drawn;
    showcase.show();
    let turn = 0;
    const undo = async () => {
      sound.play('paper', 0.24, 0.5);
      do {
        turn -= 1;
        await showcase.back(figures[order[turn]]);
      } while (isWeb(order[turn]));
    };
    for (;;) {
      const side = order[turn];
      if (side === undefined) {
        const starts = isWeb(state.side) ? 'Empieza la web' : says(state.side, `Empieza ${titleOf(state.side)}`, 'Empiezas tú', 'Empiezan ustedes');
        showTurn({ mode, isBig: true, who: whoOf(state.side), title: 'Todo listo', note: starts });
        say(`Todo listo. ${starts}.`);
        if (await ask('', [['start', 'Empezar'], ['back', 'Deshacer']]) === 'start') break;
        setBar();
        await undo();
        continue;
      }
      showcase.dress(coatsOf[side]);
      let name;
      if (isWeb(side)) {
        setBar();
        const left = showcase.free();
        name = left[Math.floor(Math.random() * left.length)];
        tell(side, `Se queda con ${FIGURES[name].called}`);
        await pause(700);
      } else {
        tell(side, says(side, 'Toca tu figura favorita', 'Toca la que más te guste', 'Una para los dos'), says(side, `Elige ${titleOf(side)}`, 'Elige tu figura', 'Elijan su figura'));
        setBar({ buttons: turn ? [{ id: 'back', label: 'Deshacer' }] : [] });
        name = await Promise.race([hands.pick(showcase.options(), { onHover: (option) => showcase.rise(option?.id) }), press('back')]);
        hands.end();
        showcase.rise();
        if (name === 'back') {
          await undo();
          continue;
        }
      }
      setBar();
      sound.play('pick');
      figures[side] = name;
      const { at, lean } = poseOf(side);
      tokens[side] = await showcase.take(name, { at, turn: lean }, titleOf(side));
      sound.play('place', 0.8);
      turn += 1;
    }
    setBar();
    sound.play('paper', 0.3, 0.6);
    await showcase.close();
    bankTag.element.hidden = false;
  }

  restore();
  stage.render();
  if (!kept) await chooseFigures();
  for (;;) {
    if (state.phase === 'over') {
      keep();
      hands.end();
      setBar();
      await pause(700);
      showTurn({ mode });
      return tellEnd(verdict(state));
    }
    const side = deciderOf(state);
    const isIdle = state.phase === 'end' && !lotsOf(state, side).some((cell) => { const can = able(state, side, cell); return can.build || can.redeem; });
    let move;
    if (isWeb(side)) move = await webMove(side);
    else if (isIdle) {
      await pause(600);
      move = { kind: 'end' };
    } else move = await askMove(side);
    if (move) await run(move);
  }
}

export default {
  thick: THICK,
  tilt: TILTS,
  hasSign: true,
  bar: ['Tirar', 'Pagar $50', 'Calles', 'Trato'],
  frame(width, height, mode, settings) {
    const { size, at } = layoutOf(width, height, countOf(mode, settings));
    return { size, at };
  },
  pieces: (stage) => [...pieces(stage), ...casePieces],
  play,
};
