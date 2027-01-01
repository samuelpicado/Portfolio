import {
  cardShape, paintBack, paintCard,
} from './card-deck.js';
import {
  START, VALUES, able, activeOf, advise, apply, bankOf, begin, countOf, fewest, handy, isNatural, limitsOf, purseOf, verdict,
} from './rules-twentyone.js';
import { scatter, THREE } from '../base/table-set.js';
import {
  CHIP, chipPieces, createChips, createHeap, createShoe, createTray, feltShape, layoutOf, paintChips, paintFelt, paintGlow, tablePieces,
} from './twentyone-props.js';

const WEB = 2;
const HOUSE = -1;
const RIM = 0.45;
const MOST_FACES = 34;
const ACTS = { hit: 'Pedir', stand: 'Quedarse', double: 'Doblar', split: 'Separar' };
const TIPS = {
  hit: 'Conviene pedir', stand: 'Conviene quedarse', double: 'Conviene doblar', split: 'Conviene separar', no: 'No conviene pagarlo',
};
const NAMES = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'jota', 'reina', 'rey'];
const SUITS = ['corazones', 'picas', 'diamantes', 'tréboles'];
const nameOf = (card) => `${NAMES[card % 13]} de ${SUITS[Math.floor(card / 13)]}`;
const seatsIn = (mode) => (mode === 'solo' ? 1 : 2);
const kindOf = (value) => VALUES.indexOf(value);
const flatFor = (some) => some.map(kindOf);

async function play(ctx, kept) {
  const {
    stage, hands, sound, cheer, names, pictures, mode, first, settings, ask, setBar, press, say, showTurn, keep, seat: own, decide, random, expect,
  } = ctx;
  const { width, height } = stage.view;
  const layout = layoutOf(width, height, seatsIn(mode));
  const big = layout.card;
  const hasTips = settings.tips === 'on';
  let state = kept?.state ?? begin({
    mode, first, rounds: Number(settings.rounds), random,
  });
  if (own === undefined && state.phase === 'done' && !verdict(state)) state = apply(state, { kind: 'next' }, random).state;
  const lastBets = kept?.lastBets ?? [0, 0];
  const pace = stage.isStill ? 0.45 : 1;
  const pause = (time) => stage.wait(time * pace);

  const [body, rail, trim] = tablePieces(layout).map((make) => make());
  stage.add(body, stage.coats.deep, { at: [0, 0, -0.3] });
  stage.add(rail, stage.coats.walnut, { at: [0, 0, -0.02] });
  stage.add(trim, stage.coats.gold, { at: [0, 0, 0.004] });
  const felt = stage.keep(new THREE.MeshLambertMaterial({ map: stage.painting(`felt-${layout.isUpright}-${seatsIn(mode)}`, () => paintFelt(layout)) }));
  stage.add(feltShape(layout), felt, { casts: false });
  scatter(stage, pictures, [layout.wide, layout.tall]);

  const skinOf = (map) => stage.keep(stage.kit.shiny({
    map, color: '#f8f8f5', roughness: 0.46, envMapIntensity: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.34, specularIntensity: 0.35,
  }));
  const back = skinOf(stage.painting('card-back', paintBack));
  const shape = stage.model('card', cardShape);
  const faces = new Map();
  function faceOf(card) {
    if (faces.has(card)) {
      const skin = faces.get(card);
      faces.delete(card);
      faces.set(card, skin);
      return skin;
    }
    const skin = skinOf(stage.picture(paintCard(card)));
    faces.set(card, skin);
    stage.renderer.initTexture(skin.map);
    if (faces.size > MOST_FACES) {
      const onTable = new Set(allCards().map((some) => some.userData.card));
      const old = [...faces.keys()].find((some) => !onTable.has(some) && some !== card);
      if (old !== undefined) {
        faces.get(old).map.dispose();
        faces.get(old).dispose();
        faces.delete(old);
      }
    }
    return skin;
  }
  let warming = 0;
  async function warm(count) {
    warming += 1;
    const own = warming;
    const next = state.shoe.slice(-count).reverse();
    for (const card of next) {
      if (own !== warming) return;
      if (!faces.has(card)) {
        faceOf(card);
        await stage.wait(40);
      }
    }
  }

  const chips = createChips(stage, stage.keep(stage.kit.shiny({
    map: stage.painting('chips', paintChips), color: '#f8f7f4', roughness: 0.4, envMapIntensity: 0.16, clearcoat: 0.35, clearcoatRoughness: 0.3, specularIntensity: 0.4,
  })));
  const tray = createTray(stage, chips, layout.tray);
  const shoe = createShoe(stage, back, layout.shoe);
  const heap = createHeap(stage, shape, [back, back], layout.heap);
  heap.set(state.used);
  const glow = stage.add(new THREE.PlaneGeometry(1, 1), stage.keep(new THREE.MeshBasicMaterial({ map: stage.painting('glow', paintGlow), transparent: true, depthWrite: false })), { at: [0, 0, 0.012], casts: false, gets: false, order: 2 });
  glow.visible = false;

  const dealer = [];
  const table = layout.seats.map(() => []);
  function allCards() { return [...dealer, ...table.flat().flatMap(({ cards }) => cards)]; }

  const flatTurn = (lean, isDown) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, isDown ? Math.PI : 0, lean, 'ZYX'));
  function spotsOf(side, at) {
    if (side === HOUSE) {
      const { x, y, room } = layout.dealer;
      const count = dealer.length;
      const step = Math.min(big * 1.06, (room - big) / Math.max(1, count - 1));
      const line = dealer.map((_, i) => (i < 2 ? 1 - i : i));
      const wide = Math.max(1, count - 1) * step;
      return dealer.map((card, i) => ({ at: [x - wide / 2 + (count === 1 ? wide : line[i] * step), y, 0.016 + line[i] * 0.016], lean: 0, isDown: card.userData.isDown }));
    }
    const { x, y } = layout.seats[side];
    const own = table[side];
    const isPair = own.length > 1;
    const middle = x + (isPair ? (at ? 1 : -1) * layout.apart : 0);
    const { cards } = own[at];
    const isWide = cards.at(-1)?.userData.isAcross;
    const count = cards.length;
    const more = isWide ? big * 0.36 : 0;
    const room = layout.room[Number(isPair)] - big - more;
    const step = Math.min(big * (isPair ? 0.36 : 0.46), room / Math.max(1, count - 1));
    const wide = (count - 1) * step + more;
    return cards.map((card, i) => {
      const isAcross = Boolean(card.userData.isAcross);
      return { at: [middle - wide / 2 + i * step + (isAcross ? more : 0), y, 0.016 + i * 0.016], lean: isAcross ? Math.PI / 2 : 0, isDown: false };
    });
  }
  function pose(card, spot, { duration = 260, arc = 0, delay = 0, via } = {}) {
    const goalAt = new THREE.Vector3(...spot.at);
    const goalTurn = spot.turn ?? flatTurn(spot.lean, spot.isDown);
    const token = {};
    card.userData.flight = token;
    if (!duration) {
      card.position.copy(goalAt);
      card.quaternion.copy(goalTurn);
      return Promise.resolve();
    }
    let from;
    return stage.tween(duration, (part, time) => {
      if (card.userData.flight !== token) return;
      from ??= { at: card.position.clone(), turn: card.quaternion.clone() };
      card.position.lerpVectors(from.at, goalAt, part);
      card.position.z += Math.sin(part * Math.PI) * arc;
      if (via) {
        const early = Math.sin(Math.min(1, time * 2.2) * Math.PI) * 0.3;
        card.position.x += via[0] * early;
        card.position.y += via[1] * early;
      }
      const turned = Math.min(1, Math.max(0, (time - 0.12) / 0.8));
      card.quaternion.slerpQuaternions(from.turn, goalTurn, turned * turned * (3 - 2 * turned));
    }, { delay });
  }
  const settleHand = (side, at, options) => {
    const cards = side === HOUSE ? dealer : table[side][at].cards;
    const spots = spotsOf(side, at);
    return Promise.all(cards.map((card, i) => pose(card, spots[i], { duration: 220, ...options?.(card, i) })));
  };
  function makeCard(card, { isDown = false, isAcross = false } = {}) {
    const mesh = stage.add(shape, [faceOf(card), back]);
    mesh.scale.set(big, big, 1);
    Object.assign(mesh.userData, { card, isDown, isAcross });
    return mesh;
  }

  const totals = new Map();
  const wordsOf = (cards) => {
    const { total, isSoft } = countOf(cards);
    return isSoft && total < 21 ? `${total - 10} o ${total}` : String(total);
  };
  function tellTotal(side, at, isFinal = false) {
    const key = `${side}/${at}`;
    const group = side === HOUSE ? dealer : table[side]?.[at]?.cards;
    const seen = group?.filter(({ userData }) => !userData.isDown) ?? [];
    if (!seen.length) return;
    const [spot] = spotsOf(side, at).sort((one, other) => one.at[0] - other.at[0]);
    const place = [spot.at[0] - big * 0.26, spot.at[1] - big * 0.5, 0.05];
    if (!totals.has(key)) totals.set(key, stage.tag('', place, 'is-total'));
    const tag = totals.get(key);
    tag.at = place;
    const values = seen.map(({ userData }) => userData.card);
    const isSplit = side !== HOUSE && table[side].length > 1;
    tag.set(isNatural({ cards: values, isSplit }) && seen.length === group.length ? 'Blackjack' : isFinal ? String(countOf(values).total) : wordsOf(values));
    tag.element.toggleAttribute('data-bust', countOf(values).isBust);
    stage.stir();
  }
  const forget = (key) => {
    if (!totals.has(key)) return;
    stage.untag(totals.get(key));
    totals.delete(key);
  };

  const purses = state.banks.map((bank, i) => {
const seat = mode === 'team' ? layout.shared : layout.seats[i];
    const title = mode === 'versus' ? names[i] : mode === 'team' ? 'Ustedes' : 'Tus fichas';
    return {
      seat, title, amount: bank, stacks: VALUES.map(() => []), tag: stage.tag(`${title} ${bank}`, [...seat.tag, 0.02], 'is-purse'),
    };
  });
  const chipAt = ([x, y], k) => [x + Math.sin(k * 2.3) * 0.012, y + Math.cos(k * 1.7) * 0.012, 0.012 + CHIP.high * (k + 0.5)];
  const bankAt = ({ seat }, kind, k) => chipAt([seat.bank[0] + (VALUES.length - 1 - kind) * seat.pitch, seat.bank[1]], k);
  const priced = (purse) => purse.tag.set(`${purse.title} ${purse.amount}`);
  const clink = (level = 1, delay = 0) => { stage.wait(delay).then(() => sound.play('chip', level)); };

  async function toTray(list, { apart = 26 } = {}) {
    await Promise.all(list.map((chip, i) => chips.send(chip, tray.from(chip.kind), { duration: 420, delay: i * apart, arc: 0.6, tip: Math.PI / 2 }).then(() => chips.drop(chip))));
  }
  function tidy(purse) {
    const goal = handy(purse.amount);
    const work = [];
    purse.stacks.forEach((stack, kind) => {
      if (stack.length > goal[kind]) work.push(toTray(stack.splice(goal[kind])));
      while (stack.length < goal[kind]) {
        const chip = chips.make(kind, tray.from(kind), { tip: Math.PI / 2 });
        stack.push(chip);
        work.push(chips.send(chip, bankAt(purse, kind, stack.length - 1), { duration: 460, delay: 40 + stack.length * 28 }));
      }
    });
    priced(purse);
    if (work.length) clink(0.7, 380 * pace);
    return Promise.all(work);
  }
  function takeFrom(purse, values) {
    return flatFor(values).map((kind) => purse.stacks[kind].pop() ?? chips.make(kind, bankAt(purse, kind, 0)));
  }

  const bets = layout.seats.map(() => [[], []]);
  const betAt = (side, at, k) => chipAt(layout.seats[side].bets[at], k);
  function stackBet(side, at, options) {
    const list = bets[side][at].sort((one, other) => other.kind - one.kind);
    return Promise.all(list.map((chip, k) => {
      const spot = betAt(side, at, k);
      return Math.hypot(...spot.map((value, axis) => value - chip.at[axis])) < 0.01 && !chip.flight ? undefined : chips.send(chip, spot, { duration: 320, ...options });
    }));
  }
  async function raise(side, at, amount) {
    const purse = purses[purseOf(state, side)];
    purse.amount -= amount;
    bets[side][at].push(...takeFrom(purse, fewest(amount)));
    clink(1, 280 * pace);
    await stackBet(side, at);
    tidy(purse);
  }
  async function collect(purse, list) {
    if (!list.length) return;
    list.forEach((chip) => purse.stacks[chip.kind].push(chip));
    clink(1, 360 * pace);
    await Promise.all(purse.stacks.flatMap((stack, kind) => stack.map((chip, k) => (list.includes(chip) ? chips.send(chip, bankAt(purse, kind, k), { duration: 440, delay: list.indexOf(chip) * 24 }) : undefined))));
    await tidy(purse);
  }

  function light(side, at) {
    glow.visible = side !== undefined;
    if (!glow.visible) return;
    const spots = spotsOf(side, at);
    const xs = spots.map((spot) => spot.at[0]);
    const isWide = side !== HOUSE && table[side][at].cards.at(-1).userData.isAcross;
    const [left, right] = [Math.min(...xs) - big * 0.5, Math.max(...xs) + big * (isWide ? 0.7 : 0.5)];
    glow.position.set((left + right) / 2, spots[0].at[1], 0.012);
    glow.scale.set((right - left) * 1.36, big * 1.4 * 1.24, 1);
    stage.stir();
  }

  function restore() {
    state.dealer.forEach((card, i) => dealer.push(makeCard(card, { isDown: i === 1 && state.phase !== 'done' })));
    if (dealer.length) {
      settleHand(HOUSE, 0, () => ({ duration: 0 }));
      tellTotal(HOUSE, 0);
    }
    state.seats.forEach(({ hands: own, safe }, side) => {
      own.forEach(({ cards, isDoubled }) => table[side].push({ cards: cards.map((card, i) => makeCard(card, { isAcross: isDoubled && i === 2 })) }));
      own.forEach(({ cards, bet }, at) => {
        if (cards.length) {
          settleHand(side, at, () => ({ duration: 0 }));
          tellTotal(side, at);
        }
        if (state.phase !== 'done') bets[side][at] = flatFor(fewest(bet)).map((kind, k) => chips.make(kind, betAt(side, at, k)));
      });
      if (safe) bets[side][1] = flatFor(fewest(safe)).map((kind, k) => chips.make(kind, betAt(side, 1, k)));
    });
    purses.forEach((purse) => handy(purse.amount).forEach((count, kind) => {
      for (let k = 0; k < count; k += 1) purse.stacks[kind].push(chips.make(kind, bankAt(purse, kind, k)));
    }));
  }
  async function pourIn() {
    if (kept || stage.isStill) return;
    const all = purses.flatMap((purse) => purse.stacks.flatMap((stack, kind) => stack.map((chip, k) => ({ chip, spot: bankAt(purse, kind, k), order: kind * 2 + k }))));
    all.forEach(({ chip }) => { chips.put(chip, [chip.at[0], chip.at[1], 6]); });
    await stage.drawn;
    all.forEach(({ order }, i) => { if (i % 3 === 0) clink(0.6, 300 + order * 42); });
    await Promise.all(all.map(({ chip, spot, order }) => chips.send(chip, spot, { duration: 380, delay: 60 + order * 42, arc: 0 })));
  }

  const isYou = mode === 'solo';
  const callOf = (side) => (isYou ? '' : `${names[side]}: `);
  const fateWords = ({ fate, won, bet }) => ({
    natural: `Blackjack, gana ${won}`, win: `Gana ${won}`, push: 'Empate', lose: `Pierde ${bet}`, bust: `Se pasó, pierde ${bet}`,
  }[fate]);

  const heapAt = () => heap.at ?? [-layout.wide / 2 - 1.6, layout.tray.at[1], 0.3];
  const show = {
    async card({ side, at, card, isHidden, isAcross }) {
      const mesh = makeCard(card, { isDown: isHidden, isAcross });
      const { mouth } = shoe;
      mesh.position.set(...mouth.at);
      mesh.quaternion.setFromEuler(new THREE.Euler(...mouth.turn, 'ZYX')).multiply(flatTurn(0, true));
      if (side === HOUSE) dealer.push(mesh);
      else table[side][at].cards.push(mesh);
      sound.play('deal', 1, 0);
      await settleHand(side, at, (some) => (some === mesh ? { duration: 430, arc: 0.55, via: mouth.way } : { duration: 260 }));
      tellTotal(side, at);
      if (side !== HOUSE) say(`${callOf(side)}${nameOf(card)}.`);
      else if (!isHidden) say(`La web: ${nameOf(card)}.`);
    },
    async safe({ side, amount }) {
      await raise(side, 1, amount);
    },
    async peek({ isDealt }) {
      const hole = dealer[1];
      showTurn({ mode, isBig: true, who: WEB, note: 'Mira su carta tapada' });
      light();
      await pause(350);
      const [, spot] = spotsOf(HOUSE, 0);
      const lifted = flatTurn(0, true).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.62));
      sound.play('paper', 0.25, 0.4);
      await pose(hole, { at: [spot.at[0], spot.at[1] + 0.12, 0.46], turn: lifted }, { duration: 260 });
      await pause(420);
      await pose(hole, spot, { duration: 220 });
      if (!isDealt) say('La web no tiene blackjack.');
      await pause(180);
    },
    async unsafe({ sides }) {
      await Promise.all(sides.map((side) => toTray(bets[side][1].splice(0))));
      await pause(200);
    },
    async double({ side, at, amount }) {
      await raise(side, at, amount);
    },
    async split({ side, amount }) {
      const [hand] = table[side];
      table[side].push({ cards: [hand.cards.pop()] });
      forget(`${side}/0`);
      light();
      sound.play('paper', 0.24, 0.5);
      await Promise.all([settleHand(side, 0), settleHand(side, 1), raise(side, 1, amount)]);
    },
    async reveal() {
      light();
      showTurn({ mode, isBig: true, who: WEB, note: 'Voltea su carta' });
      await pause(300);
      const hole = dealer[1];
      hole.userData.isDown = false;
      sound.play('flip', true);
      await settleHand(HOUSE, 0, (some) => (some === hole ? { duration: 380, arc: 0.75 } : {}));
      tellTotal(HOUSE, 0);
      await pause(320);
    },
    async settle({ results, safes }) {
      light();
      const cards = dealer.map(({ userData }) => userData.card);
      const { total, isBust } = countOf(cards);
      const title = isNatural({ cards }) ? 'La web tiene blackjack' : isBust ? `La web se pasó con ${total}` : `La web tiene ${total}`;
      showTurn({ mode, isBig: true, who: WEB, title, note: `Ronda ${state.round} de ${state.rounds}` });
      const best = results.some(({ fate }) => fate === 'natural');
      say(`${title}. ${results.map((some) => `${callOf(some.side)}${fateWords(some)}`).join('. ')}.`);
      await pause(260);
      const fates = results.map((some) => {
        const { side, at, fate, won, bet } = some;
        const spots = spotsOf(side, at);
        const x = (spots[0].at[0] + spots.at(-1).at[0]) / 2;
        const tag = stage.tag({ natural: `Blackjack +${won}`, win: `Gana ${won}`, push: 'Empate', lose: `Pierde ${bet}`, bust: 'Se pasó' }[fate], [x, spots[0].at[1] + 0.12, 0.1], `is-fate is-${fate}`);
        if (!stage.isStill) {
          const timing = { duration: 260, easing: 'cubic-bezier(.2, 0, 0, 1)' };
          tag.element.animate({ opacity: [0, 1] }, timing);
          tag.element.animate({ transform: ['scale(.7)', 'none'] }, { ...timing, composite: 'add' });
        }
        return tag;
      });
      results.forEach(({ side, at }) => tellTotal(side, at, true));
      tellTotal(HOUSE, 0, true);
      totals.set('fates', fates);
      if (best) {
        const { side, at } = results.find(({ fate }) => fate === 'natural');
        const spot = spotsOf(side, at)[0].at;
        const { x, y } = stage.project(...spot);
        const box = stage.renderer.domElement.getBoundingClientRect();
        cheer({ x: box.left + x, y: box.top + y, wide: 120, count: 18, force: 1, coat: side && mode === 'versus' ? 'chrome' : 'pink' });
        sound.play('arrive');
        navigator.vibrate?.([12, 60, 16]);
      } else if (results.some(({ won }) => won)) sound.play('complete');
      else if (results.every(({ fate }) => fate === 'lose' || fate === 'bust')) sound.play('beat');
      await pause(320);
      await Promise.all(results.map(async ({ side, at, won, back, bet }, i) => {
        await pause(i * 160);
        const purse = purses[purseOf(state, side)];
        const own = bets[side][at].splice(0);
        if (!won && !back) {
          await toTray(own);
          return;
        }
        purse.amount += won + back;
        const paid = flatFor(fewest(won)).map((kind) => chips.make(kind, tray.from(kind), { tip: Math.PI / 2 }));
        const [x, y] = layout.seats[side].bets[at];
        if (paid.length) {
          clink(1, 400 * pace);
          await Promise.all(paid.map((chip, k) => chips.send(chip, chipAt([x + 0.2, y + 0.52], k), { duration: 460, delay: k * 40 })));
          await pause(bet ? 220 : 0);
        }
        await collect(purse, [...own, ...paid]);
      }));
      await Promise.all(safes.map(async ({ side, bet, won }) => {
        const purse = purses[purseOf(state, side)];
        purse.amount += bet + won;
        await collect(purse, [...bets[side][1].splice(0), ...flatFor(fewest(won)).map((kind) => chips.make(kind, tray.from(kind), { tip: Math.PI / 2 }))]);
      }));
    },
    async sweep() {
      totals.get('fates')?.forEach(stage.untag);
      totals.delete('fates');
      [...totals.keys()].forEach(forget);
      const all = allCards();
      dealer.length = 0;
      table.forEach((own) => { own.length = 0; });
      const goal = heapAt();
      sound.play('paper', 0.34, 0.5);
      await Promise.all(all.map((mesh, i) => pose(mesh, { at: [goal[0], goal[1], goal[2] + 0.02 + i * 0.015], lean: heap.turn, isDown: true }, { duration: 420, arc: 0.5, delay: i * 22 })));
      all.forEach((mesh) => mesh.removeFromParent());
      heap.set(state.used + all.length);
    },
    async shuffle() {
      showTurn({ mode, isBig: true, who: WEB, title: 'La web baraja', note: 'Se mezclan las cuatro barajas' });
      say('Se barajan las cartas.');
      const from = heapAt();
      heap.set(0);
      if (stage.isStill) {
        sound.play('riffle');
        await pause(1500);
        return;
      }
      const pack = Array.from({ length: 16 }, (_, i) => {
        const mesh = stage.add(shape, [back, back]);
        mesh.scale.set(big, big, 1);
        mesh.position.set(from[0], from[1], from[2] + i * 0.02);
        mesh.quaternion.copy(flatTurn(heap.turn, true));
        return mesh;
      });
      const y = layout.seats[0].y + 0.3;
      const cut = (apart, delay) => Promise.all(pack.map((mesh, i) => pose(mesh, {
        at: [(i % 2 ? 1 : -1) * big * 0.62, y, 0.03 + Math.floor(i / 2) * 0.03], lean: (i % 2 ? -1 : 1) * 0.1, isDown: true,
      }, { duration: 250, arc: apart, delay: i * delay })));
      const riffle = () => Promise.all(pack.map((mesh, i) => pose(mesh, { at: [0, y, 0.03 + i * 0.03], lean: 0, isDown: true }, { duration: 190, arc: 0.34, delay: i * 17 })));
      await cut(0.7, 14);
      sound.play('riffle');
      await riffle();
      await cut(0.1, 0);
      await riffle();
      await pause(120);
      const { mouth } = shoe;
      const inside = new THREE.Quaternion().setFromEuler(new THREE.Euler(...mouth.turn, 'ZYX')).multiply(flatTurn(0, true));
      await Promise.all(pack.map((mesh, i) => pose(mesh, { at: mouth.at, turn: inside }, { duration: 380, arc: 0.5, delay: (pack.length - i) * 16 }).then(() => mesh.removeFromParent())));
    },
    bet: () => undefined,
  };

  async function run(move) {
    const { state: next, events } = apply(state, move, random);
    if (move.kind === 'stand') sound.play('clack', 0.4);
    if (move.kind === 'bet') lastBets[state.side] = move.amount;
    expect(callerOf(next), verdict(next));
    keep({ state: next, lastBets });
    const deals = events.filter(({ kind }) => kind === 'card').map(({ card }) => card);
    for (const card of deals.slice(0, 2)) faceOf(card);
    let isOpening = move.kind === 'bet' || move.kind === 'insure';
    if (move.kind === 'bet' && deals.length) showTurn({ mode, isBig: true, who: WEB, title: 'La web reparte', note: `Ronda ${state.round} de ${state.rounds}` });
    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      const isStart = isOpening && move.kind === 'bet' && event.kind === 'card' && i <= 1 + (table.filter((own) => own.length).length + 1) * 2;
      if (isStart) {
        const work = show.card(event);
        await pause(270);
        if (events[i + 1]?.kind !== 'card') await work;
      } else {
        if (event.kind === 'card' && event.side === HOUSE) showTurn({ mode, isBig: true, who: WEB, note: `Tiene ${countOf(dealer.map(({ userData }) => userData.card)).total} y pide` });
        await show[event.kind](event);
        if (event.kind === 'card' && event.side === HOUSE) await pause(420);
      }
      if (event.kind === 'reveal') isOpening = false;
    }
    state = next;
  }

  const callerOf = ({ phase, side, first: opener }) => (phase === 'done' && mode !== 'solo' ? 1 - opener : side);
  async function takeBet() {
    const { side } = state;
    const purse = purses[purseOf(state, side)];
    const { least, most } = limitsOf(state);
    const bank = bankOf(state, side);
    const pile = bets[side][0];
    let amount = 0;
    let last;
    const put = (value) => {
      amount += value;
      purse.amount = bank - amount;
      pile.push(...takeFrom(purse, fewest(value)));
      clink(1, 240 * pace);
      stackBet(side, 0);
      tidy(purse);
    };
    const takeBack = (list) => {
      list.forEach((chip) => {
        pile.splice(pile.indexOf(chip), 1);
        amount -= VALUES[chip.kind];
        purse.stacks[chip.kind].push(chip);
        chips.send(chip, bankAt(purse, chip.kind, purse.stacks[chip.kind].length - 1), { duration: 320 });
      });
      purse.amount = bank - amount;
      clink(0.8, 260 * pace);
      stackBet(side, 0);
      tidy(purse);
    };
    const reach = (goal) => {
      while (amount > goal && pile.length) takeBack([pile.at(-1)]);
      if (amount < goal) put(goal - amount);
    };
    if (bank <= least) put(bank);
    const seat = layout.seats[side];
    async function askBet(share) {
      for (;;) {
        const options = VALUES.map((value, kind) => ({ value, kind, many: purse.stacks[kind].length }))
          .filter(({ value, many }) => many && amount + value <= most)
          .map(({ value, kind, many }) => ({
            id: `+${value}`, x: bankAt(purse, kind, 0)[0], y: purse.seat.bank[1], z: many * CHIP.high, r: 0.33, label: `Apostar ${value} más`, kind,
          }));
        if (amount && bank > least) options.push({ id: '-', x: seat.bets[0][0], y: seat.bets[0][1], z: pile.length * CHIP.high, r: 0.42, label: 'Quitar la última ficha' });
        const again = Math.min(lastBets[side], most);
        const buttons = [{ id: 'go', label: amount >= least ? `Apostar ${amount}` : `Mínimo ${least}`, isMain: true, isOff: amount < least }];
        if (amount && bank > least) buttons.push({ id: 'none', label: 'Quitar todo' });
        else if (!amount && again >= least) buttons.push({ id: 'same', label: `Repetir ${again}` });
        setBar({ buttons });
        const choice = await Promise.race([
          options.length ? hands.pick(options, {
            focus: last,
            onHover(option) {
              purse.stacks.forEach((stack, kind) => {
                const top = stack.at(-1);
                const isUp = option?.kind === kind;
                if (!top || Boolean(top.isUp) === isUp) return;
                top.isUp = isUp;
                const [x, y, z] = bankAt(purse, kind, stack.length - 1);
                chips.send(top, [x, y, z + (isUp ? 0.12 : 0)], { duration: 120, arc: 0 });
              });
            },
          }) : new Promise(() => {}),
          press('go', 'none', 'same'),
        ]);
        last = choice;
        if (choice === 'go') break;
        if (choice === 'none') takeBack([...pile]);
        else if (choice === 'same') put(again);
        else if (choice === '-') takeBack([pile.at(-1)]);
        else put(Number(choice.slice(1)));
        share({ bet: amount });
        say(`Apuesta: ${amount}.`);
      }
      hands.end();
      setBar();
      return amount;
    }
    reach(await decide(side, 'bet', askBet, { watch: ({ bet }) => reach(bet) }));
    if (pile.length > 8) {
      const less = flatFor(fewest(amount));
      const old = pile.splice(0);
      less.forEach((kind, k) => pile.push(chips.make(kind, betAt(side, 0, k))));
      old.forEach(chips.drop);
    }
    table[side].push({ cards: [] });
    return { kind: 'bet', amount };
  }

  async function askSafe() {
    const { side } = state;
    const price = Math.floor(activeOf(state).bet / 2);
    light(side, 0);
    const isTaken = await decide(side, 'insure', async () => {
      const choice = await ask('', [['no', 'Sin seguro'], ['yes', `Seguro por ${price}`]]);
      setBar();
      return choice === 'yes';
    });
    return { kind: 'insure', isTaken };
  }

  async function askAct() {
    const { side, at } = state;
    light(side, at);
    const [x, y] = shoe.mouth.at;
    const kind = await decide(side, 'act', async () => {
      const fromShoe = hands.pick([{ id: 'hit', x, y, z: 0.4, r: 0.7, label: 'Pedir carta' }]);
      const choice = await Promise.race([fromShoe, ask('', able(state).map((id) => [id, ACTS[id]]))]);
      hands.end();
      setBar();
      return choice;
    });
    return { kind };
  }

  const noteOf = () => {
    if (state.phase === 'bet') return `Ronda ${state.round} de ${state.rounds}: ${own === undefined || state.side === own ? 'toca tus fichas' : 'pone su apuesta'}`;
    if (state.phase === 'insure') return hasTips ? TIPS.no : 'La web muestra un as. ¿Seguro?';
    if (hasTips) return TIPS[advise(state)];
    const hand = activeOf(state);
    const isPair = state.seats[state.side].hands.length > 1;
    return `${isYou || state.side === own ? 'Tienes' : 'Tiene'} ${wordsOf(hand.cards)}${isPair ? ` en la ${state.at ? 'segunda' : 'primera'} mano` : ''}`;
  };

  function tellEnd({ winner, isBroke }) {
    const [one] = state.banks;
    const rounds = `${state.round} ${state.round === 1 ? 'ronda' : 'rondas'}`;
    const count = (amount) => `${amount} ${amount === 1 ? 'ficha' : 'fichas'}`;
    const seat = layout.seats[winner === 1 && mode === 'versus' ? 1 : 0];
    const at = [seat.x, seat.y, 0.2];
    if (mode === 'versus') {
      if (winner === undefined) return { winner, at, text: one ? `Terminaron iguales, con ${count(one)} cada quien.` : 'Los dos se quedaron sin fichas en la misma ronda.' };
      const [best, worst] = [state.banks[winner], state.banks[1 - winner]];
      const debt = best - worst;
      const owes = `${names[1 - winner]} le debe ${debt} ${debt === 1 ? 'beso' : 'besos'}.`;
      return { winner, at, text: isBroke && !worst ? `${names[1 - winner]} se quedó sin fichas en ${rounds}. ${owes}` : `Terminó con ${count(best)} y ${names[1 - winner]} con ${worst}. ${owes}` };
    }
    const [had, left] = isYou ? ['Empezaste', 'Te quedaste'] : ['Empezaron', 'Se quedaron'];
    if (!one) return { winner: 1, at, text: `${left} sin fichas en ${rounds}.` };
    const text = `${had} con ${START} fichas y ${isYou ? 'terminaste' : 'terminaron'} con ${one}.`;
    return { winner, at, text, ...(one > START && { mark: one, markOf: state.rounds }) };
  }

  restore();
  await pourIn();
  stage.render();
  for (;;) {
    const over = verdict(state);
    if (over) {
      keep();
      hands.end();
      setBar();
      await pause(1300);
      showTurn({ mode });
      return tellEnd(over);
    }
    const { side, phase } = state;
    keep({ state, lastBets });
    if (phase === 'done') {
      warm(8);
      if (own !== undefined) showTurn({ mode, isBig: true, who: callerOf(state), note: `Ronda ${state.round} de ${state.rounds}` });
      await decide(callerOf(state), 'next', async () => {
        await ask('', [['next', 'Siguiente ronda']]);
        setBar();
        return true;
      });
      await run({ kind: 'next' });
      continue;
    }
    const note = noteOf();
    showTurn({ mode, isBig: true, who: side, note });
    say(`${isYou ? 'Te toca.' : `Le toca a ${names[side]}.`} ${note}.`);
    if (phase === 'bet') warm(8);
    const move = await (phase === 'bet' ? takeBet() : phase === 'insure' ? askSafe() : askAct());
    warming += 1;
    light();
    await run(move);
  }
}

const mostOf = ({ wide, tall }) => [wide + RIM * 2, tall + RIM * 2, 0.5];
export default {
  thick: 0.48,
  tilt: [0.34, 0.6],
  hasSign: true,
  bar: Object.values(ACTS),
  frame: (width, height, mode) => ({ size: mostOf(layoutOf(width, height, seatsIn(mode))), at: [0, 0] }),
  pieces: (stage, [width, height], mode) => [...tablePieces(layoutOf(width, height, seatsIn(mode))), ...chipPieces(stage), () => stage.model('card', cardShape)],
  play,
};
