import {
  begin, choose, draw, ends, layOut, moves, pass, play, sumOf, verdict,
} from './rules-domino.js';
import { createSpray } from '../base/table-spray.js';
import { THREE } from '../base/table-set.js';
import {
  createTable, createWash, leanOn, lipsOf, pieces, pileSpot, topOf, zonesOf,
} from './domino-table.js';
import { buildTile, HALF, SET } from './domino-tiles.js';

const WEB = 2;
const APART = 1.04;
const NOISES = ['tile-set', 'tile-rack', 'tile-slide', 'tile-turn', 'tile-wash'];
const keyOf = ([one, other]) => (one < other ? `${one}${other}` : `${other}${one}`);
const tileOf = (stage, i) => stage.model(`tile-${i}`, () => buildTile(stage.kit, SET[i]));
const mixed = (list) => list.map((some) => [Math.random(), some]).sort(([one], [other]) => one - other).map(([, some]) => some);

export default {
  thick: 0.56,
  tilt: [0.3, 0.6],
  frame(width, height) {
    const { wide, tall } = zonesOf(width, height);
    return { size: [wide + 1, tall + 1, 1.2], at: [0, 0] };
  },
  pieces(stage, size) {
    return [...pieces(zonesOf(...size)), ...SET.map((_, i) => () => tileOf(stage, i))];
  },

  async play({
    stage, hands, sound, pictures, mode, level, settings, names, setBar, press, say, showTurn, showCard, keep, seat, decide, random, expect,
  }, kept) {
    const zones = zonesOf(stage.view.width, stage.view.height);
    const { isUpright, wide, tall } = zones;
    sound.stock(NOISES);
    const hear = (name, level, rate, late) => sound.foley?.([[name, { level, rate, late }]]);
    const goal = Number(settings.goal ?? 0);
    let state = kept?.state ?? begin({ random });
    const isPassed = mode === 'versus' && seat === undefined;
    let turns = kept?.turns ?? 0;
    const whoOf = (side) => (mode === 'versus' ? side : side ? WEB : mode === 'team' ? turns % 2 : 0);
    const phrase = (side, one, you, all) => {
      if (mode === 'versus') return `${names[side]} ${one}`;
      if (side) return `La web ${one}`;
      const words = mode === 'team' ? all : you;
      return words[0].toUpperCase() + words.slice(1);
    };

    const lips = lipsOf(zones);
    const chainRoom = (handRows) => {
      const [left, right] = [-wide / 2 + 0.55, isUpright ? wide / 2 - 0.55 : wide / 2 - 4.75];
      return [left, right, topOf(lips.near[handRows - 1]) + 0.3, isUpright ? tall / 2 - 3.75 : lips.far - 0.62];
    };
    const [fromX, toX, fromY, toY] = chainRoom(1);
    const racks = createTable(stage, zones, { middle: [(fromX + toX) / 2, (fromY + toY) / 2], pictures });
    const skin = stage.keep(stage.kit.shiny({
      color: '#fcf7f4', vertexColors: true, roughness: 0.42, envMapIntensity: 0.2, clearcoat: 0.3, clearcoatRoughness: 0.28, specularIntensity: 0.45,
    }));
    const tiles = Object.fromEntries(SET.map((tile, i) => [keyOf(tile), stage.add(tileOf(stage, i), skin)]));
    const spray = createSpray(stage, stage.world);
    const wash = createWash(zones);
    const rows = lips.near.length;
    const pileTag = stage.tag('', [0, 0, 0.6], 'is-pit');

    let front = mode === 'versus' ? seat ?? state.side : 0;
    let isOpen = !isPassed;
    let isShown = false;
    let last;
    const sums = [0, 1].map(() => {
      const tag = stage.tag('', [0, 0, 0], 'is-pit');
      tag.element.hidden = true;
      return tag;
    });

    function chainPlaces(chain, handRows) {
      const [left, right, low, high] = chainRoom(handRows);
      const [roomWide, roomTall] = [right - left, high - low];
      const spots = layOut(chain, roomWide);
      if (!spots.length) return [];
      const edge = (axis, way) => Math.max(...spots.map((spot) => way * spot[axis] + spot.half[axis === 'x' ? 0 : 1]));
      const [toLeft, toRight, toLow, toHigh] = [edge('x', -1), edge('x', 1), edge('y', -1), edge('y', 1)];
      const scale = Math.min(1, roomTall / (toLow + toHigh));
      const slip = (less, more, room) => (Math.max(less, more) * scale <= room / 2 ? 0 : ((less - more) * scale) / 2);
      const [x, y] = [(left + right) / 2 + slip(toLeft, toRight, roomWide), (low + high) / 2 + slip(toLow, toHigh, roomTall)];
      return spots.map((spot, i) => {
        const [one, other] = chain[i].tile;
        return { at: [x + spot.x * scale, y + spot.y * scale, HALF * scale + 0.004], turn: [0, 0, spot.turn + (one > other ? Math.PI : 0)], scale };
      });
    }
    const rowsOf = (count) => Math.min(rows, Math.max(1, Math.ceil(count / 8)));
    function handPlaces(side, able) {
      const hand = state.hands[side];
      const count = hand.length;
      if (side === front) {
        const deep = rowsOf(count);
        const per = Math.max(Math.ceil(count / deep), 1);
        const scale = Math.min(1.22, (wide - 1) / (per * APART));
        return hand.map((tile, i) => {
          const row = deep - 1 - Math.floor(i / per);
          const inRow = Math.min(per, count - Math.floor(i / per) * per);
          const { tip, y, z } = leanOn(lips.near[row], zones, scale, able?.has(i) ? 0.34 : 0);
          return { at: [((i % per) - (inRow - 1) / 2) * scale * APART, y, z], turn: [tip, isOpen ? 0 : Math.PI, Math.PI / 2], scale };
        });
      }
      const scale = Math.min(isUpright ? 0.72 : 0.92, (wide - 1) / (count * APART));
      const { tip, y, z } = leanOn(lips.far, { ...zones, isFar: true }, scale);
      return hand.map((tile, i) => ({ at: [(i - (count - 1) / 2) * scale * APART, y, z], turn: [tip, isShown ? 0 : Math.PI, Math.PI / 2], scale }));
    }
    function pilePlaces() {
      return state.pile.map((tile, i) => {
        const { x, y, scale } = pileSpot(zones, state.pile.length - 1 - i);
        const lean = Math.sin(tile[0] * 12.9 + tile[1] * 7.7) * 0.035;
        return { at: [x, y, HALF * scale + 0.004], turn: [0, Math.PI, (isUpright ? Math.PI / 2 : 0) + lean], scale };
      });
    }
    function places(able) {
      const all = {};
      const put = (list, spots, kind) => list.forEach((tile, i) => { all[keyOf(tile)] = { ...spots[i], kind }; });
      const deep = rowsOf(state.hands[front].length);
      put(state.chain.map(({ tile }) => tile), chainPlaces(state.chain, deep), 'chain');
      put(state.pile, pilePlaces(), 'pile');
      [0, 1].forEach((side) => put(state.hands[side], handPlaces(side, able), side === front ? 'front' : 'back'));
      return all;
    }

    const euler = new THREE.Euler();
    function pose(tile, place, { duration = 300, arc = 0, delay = 0 } = {}) {
      const piece = tiles[tile];
      piece.userData.home = place.at;
      const turn = new THREE.Quaternion().setFromEuler(euler.set(...place.turn));
      const isHere = piece.position.distanceTo(new THREE.Vector3(...place.at)) < 0.004 && piece.quaternion.angleTo(turn) < 0.004 && Math.abs(piece.scale.x - place.scale) < 0.002;
      if (isHere) return undefined;
      const token = {};
      piece.userData.hop = token;
      if (!duration) {
        piece.position.set(...place.at);
        piece.quaternion.copy(turn);
        piece.scale.setScalar(place.scale);
        return undefined;
      }
      const goalAt = new THREE.Vector3(...place.at);
      const begun = {};
      return stage.tween(duration, (part, time) => {
        if (piece.userData.hop !== token) return;
        if (!begun.at) Object.assign(begun, { at: piece.position.clone(), turn: piece.quaternion.clone(), scale: piece.scale.x });
        piece.position.lerpVectors(begun.at, goalAt, part);
        piece.position.z += Math.sin(part * Math.PI) * arc;
        piece.quaternion.slerpQuaternions(begun.turn, turn, Math.min(1, time * 1.15));
        piece.scale.setScalar(begun.scale + (place.scale - begun.scale) * part);
      }, { delay });
    }
    let shownRacks = 1;
    racks.forEach((rack, i) => { rack.visible = !i; });
    function setRacks(many) {
      if (many === shownRacks) return;
      racks.forEach((rack, i) => {
        if ((i < many) === (i < shownRacks)) return;
        rack.visible = true;
        const isIn = i < many;
        stage.tween(300, (part) => {
          rack.position.z = (isIn ? 1 - part : part) * 3.2;
          rack.scale.setScalar(isIn ? 0.4 + part * 0.6 : 1 - part * 0.6);
          if (part >= 1) rack.visible = i < shownRacks;
        });
      });
      shownRacks = many;
    }
    const markLast = () => {
      const place = last && chainPlaces(state.chain, rowsOf(state.hands[front].length))[state.chain.findIndex(({ tile }) => keyOf(tile) === last)];
      return place ? [{ x: place.at[0], y: place.at[1], kind: 'last', size: 2.9 * place.scale }] : [];
    };
    function arrange({ able, duration = 300, delayOf = () => 0, arcOf = () => 0 } = {}) {
      const all = places(able);
      const deep = rowsOf(state.hands[front].length);
      setRacks(deep);
      pileTag.set(state.pile.length || '');
      pileTag.element.hidden = !state.pile.length;
      const [next] = pilePlaces();
      if (next) pileTag.at = isUpright ? [next.at[0] + 0.98, next.at[1], 0.2] : [wide / 2 - 2.33, next.at[1] - 0.88, 0.1];
      return Promise.all(Object.entries(all).map(([tile, place]) => pose(tile, place, { duration, delay: delayOf(tile, place), arc: arcOf(tile, place) })));
    }

    async function deal(isNew) {
      const { hands: held, pile } = state;
      state = { ...state, hands: [[], []], pile: [...held.flat(), ...pile] };
      const wasOpen = isOpen;
      isOpen = false;
      pileTag.element.hidden = true;
      sums.forEach((tag) => { tag.element.hidden = true; });
      last = undefined;
      stage.mark([]);
      setRacks(1);
      const order = mixed(SET);
      const ring = (tile, time) => wash(order.indexOf(tile), time);
      if (isNew) SET.forEach((tile) => pose(keyOf(tile), ring(tile, 0), { duration: 0 }));
      else {
        hear('tile-slide', 0.5);
        await Promise.all(SET.map((tile, i) => pose(keyOf(tile), ring(tile, 0), { duration: 460, arc: 0.8 + (i % 7) * 0.34, delay: (i % 4) * 30 })));
      }
      hear('tile-wash', 0.62);
      await stage.tween(980, (part) => SET.forEach((tile) => pose(keyOf(tile), ring(tile, part), { duration: 0 })));
      state = { ...state, hands: held, pile };
      const turns = Object.fromEntries([...held[0].flatMap((tile, i) => [tile, held[1][i]]), ...pile].map((tile, i) => [keyOf(tile), i]));
      for (let i = 0; i < 14; i += 1) hear('tile-rack', 0.24 + (i % 2) * 0.08, 0.94 + ((i * 5) % 7) * 0.02, 0.36 + i * 0.032);
      await arrange({ duration: 420, delayOf: (tile) => turns[tile] * 32, arcOf: () => 1.7 });
      isOpen = wasOpen;
      if (isOpen) hear('tile-turn', 0.5);
      await arrange({ duration: 320, delayOf: (tile, { kind, at }) => (kind === 'front' ? (at[0] + wide / 2) * 12 : 0), arcOf: (tile, { kind }) => (kind === 'front' ? 0.7 : 0) });
    }

    async function pickTile(list, share) {
      const { side } = state;
      const hand = state.hands[side];
      const able = new Set(list.map(({ i }) => i));
      await arrange({ able, duration: 200 });
      const [left, right] = ends(state);
      const spots = handPlaces(side, able);
      const sources = [...able].map((i) => ({ id: i, x: spots[i].at[0], y: spots[i].at[1], z: spots[i].at[2], r: spots[i].scale * 0.95, label: `Ficha ${hand[i][0]} y ${hand[i][1]}` }));
      const targets = Object.fromEntries(list.map((move) => {
        const next = play(state, move);
        const places = chainPlaces(next.chain, rowsOf(hand.length));
        const place = move.end ? places.at(-1) : places[0];
        const now = chainPlaces(state.chain, rowsOf(hand.length));
        const spot = place.scale === now[0]?.scale || !now.length ? place : (move.end ? now.at(-1) : now[0]);
        return [`${move.i}/${move.end}`, { id: move.end, x: spot.at[0], y: spot.at[1], z: 0.02, r: 1.1, label: state.chain.length ? `Poner junto al ${move.end ? right : left}` : 'Poner en el centro' }];
      }));
      hands.heed(({ from: lifted = null }) => share({ lifted }));
      const { from, to } = await hands.move({
        sources,
        targetsOf: (i) => [0, 1].map((end) => targets[`${i}/${end}`]).filter(Boolean),
        pieceOf: (i) => tiles[keyOf(hand[i])],
        rise: 0.7,
        marksFor: (option, goals) => [...markLast(), ...(option ? goals.map(({ x, y }) => ({ x, y, z: 0.45, kind: 'goal', size: 1.7 })) : [])],
        auto: (goals) => (goals.length === 1 ? goals[0] : undefined),
      });
      hands.heed();
      return { i: from, end: to };
    }
    function watchTile({ lifted }) {
      const { side } = state;
      handPlaces(side).forEach((place, i) => {
        const [x, y, z] = place.at;
        pose(keyOf(state.hands[side][i]), i === lifted ? { ...place, at: [x, y - 0.42, z + 0.4] } : place, { duration: 180 });
      });
    }
    function endOf(next) {
      const over = verdict(next);
      if (!over) return undefined;
      const points = next.points.map((sum, side) => sum + (side === over.winner ? over.won : 0));
      if (goal && Math.max(...points) < goal) return undefined;
      return { winner: goal ? Number(points[1] > points[0]) : over.winner };
    }

    async function put(move) {
      const tile = state.hands[state.side][move.i];
      const next = play(state, move);
      state = next;
      const own = keyOf(tile);
      const isDouble = tile[0] === tile[1];
      last = own;
      stage.mark([]);
      await arrange({ duration: 380, arcOf: (some) => (some === own ? 1.6 : 0) });
      hear('tile-set', isDouble ? 1 : 0.74, isDouble ? 0.9 : 1);
      stage.mark(markLast());
      if (!isDouble) return;
      navigator.vibrate?.(20);
      const [x, y] = tiles[own].userData.home;
      spray.ripple([x, y, 0.02], { wide: 1.7, color: '#ffd9ee' });
    }

    async function drawUntil(side) {
      const isHidden = mode !== 'versus' && side;
      let taken = 0;
      while (!moves(state).length && state.pile.length) {
        const own = keyOf(state.pile[0]);
        state = draw(state);
        taken += 1;
        hear('tile-slide', 0.5);
        await arrange({ duration: isHidden ? 300 : 360, arcOf: (some) => (some === own ? 1.5 : 0) });
        hear('tile-rack', 0.46);
        stage.mark(markLast());
        if (seat === undefined) keep({ state, turns });
      }
      return taken;
    }

    async function closeRound(over) {
      const { winner, won, why, sums: left } = over;
      isShown = true;
      isOpen = true;
      stage.mark([]);
      hear('tile-turn', 0.6);
      await arrange({ duration: 420, arcOf: (tile, { kind }) => (kind === 'back' || kind === 'front' ? 0.8 : 0) });
      sums.forEach((tag, side) => {
        const isNear = side === front;
        const held = handPlaces(side);
        tag.element.hidden = !held.length;
        tag.set(sumOf(state.hands[side]));
        tag.element.setAttribute('aria-label', `${sumOf(state.hands[side])} puntos en la mano`);
        const edge = Math.max(0, ...held.map(({ at, scale }) => at[0] + scale * 0.5));
        tag.at = [Math.min(wide / 2 - 0.5, edge + 0.62), isNear ? lips.near[0] + 1.1 : lips.far + 0.7, 0.6];
      });
      stage.stir();
      if (winner !== undefined) state = { ...state, points: state.points.map((sum, side) => sum + (side === winner ? won : 0)) };
      await stage.wait(stage.isStill ? 400 : 1300);
      const dots = (sum) => `${sum} ${sum === 1 ? 'punto' : 'puntos'}`;
      const other = mode === 'versus' ? names[1 - winner] : winner ? (mode === 'team' ? 'ustedes' : 'ti') : 'la web';
      const text = why === 'out'
        ? `${phrase(winner, 'se quedó sin fichas', 'te quedaste sin fichas', 'se quedaron sin fichas')}. A ${other} ${mode === 'versus' || !winner ? 'le' : mode === 'team' ? 'les' : 'te'} ${won === 1 ? 'quedaba' : 'quedaban'} ${dots(won)} en la mano.`
        : winner === undefined ? `El juego se cerró con ${dots(left[0])} en cada mano.` : `El juego se cerró: ${dots(left[winner])} contra ${left[1 - winner]}.`;
      return text;
    }

    if (kept) await arrange({ duration: 0 });
    else {
      SET.forEach((tile, i) => pose(keyOf(tile), wash(i, 0), { duration: 0 }));
      await stage.bound(stage.drawn);
      await deal(true);
    }
    stage.render();
    let note = '';
    for (;;) {
      const { side } = state;
      const who = whoOf(side);
      keep({ state, turns });
      const score = goal ? `Van ${state.points[0]} a ${state.points[1]}` : '';
      const opening = state.chain.length || state.opener === undefined ? '' : state.opener >= 100 ? `Abre el doble ${state.opener - 100}` : 'Abre la ficha más alta';
      const line = note || opening || score;
      showTurn({ mode, who, note: line });
      say([who === WEB ? 'Le toca a la web.' : mode === 'solo' ? 'Te toca.' : `Le toca a ${names[who]}.`, line].filter(Boolean).join(' '));
      note = '';
      if (isPassed && (front !== side || !isOpen)) {
        if (front !== side) {
          if (isOpen) {
            isOpen = false;
            hear('tile-turn', 0.5, 0.92);
            await arrange({ duration: 260, arcOf: (tile, { kind }) => (kind === 'front' ? 0.6 : 0) });
          }
          front = side;
          hear('tile-slide', 0.5);
          await arrange({ duration: 460, arcOf: (tile, { kind }) => (kind === 'front' ? 1.4 : kind === 'back' ? 0.5 : 0) });
        }
        setBar({ text: `Solo ${names[side]} puede mirar`, buttons: [{ id: 'see', label: 'Ver mis fichas', isMain: true }] });
        await press('see');
        setBar();
        isOpen = true;
        hear('tile-turn', 0.55);
        await arrange({ duration: 300, arcOf: (tile, { kind }) => (kind === 'front' ? 0.6 : 0) });
      }
      let list = moves(state);
      if (!list.length && state.pile.length) {
        if (who === WEB) await stage.wait(stage.isStill ? 200 : 600);
        else {
          await decide(who, 'draw', async () => {
            setBar({ text: 'Ninguna ficha va', buttons: [{ id: 'draw', label: 'Robar del pozo', isMain: true }] });
            await Promise.race([hands.pick([{ id: 'draw', x: pilePlaces()[0].at[0], y: pilePlaces()[0].at[1], r: 1.2, label: 'Robar del pozo' }]), press('draw')]);
            hands.end();
            setBar();
            return true;
          });
          let ahead = state;
          while (!moves(ahead).length && ahead.pile.length) ahead = draw(ahead);
          const isStuck = !moves(ahead).length;
          expect(isStuck ? 1 - who : who, isStuck && endOf(pass(ahead)));
        }
        const taken = await drawUntil(side);
        note = `${phrase(side, 'robó', 'robaste', 'robaron')} ${taken === 1 ? 'una ficha' : `${taken} fichas`}`;
        list = moves(state);
      }
      if (!list.length) {
        note = phrase(side, 'pasa', 'pasas', 'pasan');
        showTurn({ mode, who, note });
        say(`${note}.`);
        hear('tile-rack', 0.5, 0.8);
        await stage.wait(stage.isStill ? 300 : 1100);
        state = pass(state);
      } else {
        let move;
        if (who === WEB) {
          await stage.wait(stage.isStill ? 200 : 700);
          move = choose(state, list, level, random);
        } else {
          if (note) showTurn({ mode, who, note });
          note = '';
          move = await decide(who, 'tile', (share) => pickTile(list, share), { watch: watchTile });
          expect(1 - who, endOf(play(state, move)));
        }
        await put(move);
      }
      if (!side) turns += 1;
      const over = verdict(state);
      if (!over) continue;
      const text = await closeRound(over);
      const { points } = state;
      const isLast = !goal || Math.max(...points) >= goal;
      if (isLast) {
        keep();
        const winner = goal ? Number(points[1] > points[0]) : over.winner;
        return { winner, text: goal ? `${text} En total, ${points[winner]} puntos contra ${points[1 - winner]}.` : text, at: [0, -tall / 2 + 1.5, 0.5] };
      }
      const next = begin({ random, points, first: over.winner ?? 1 - side });
      keep({ state: next, turns });
      const title = over.winner === undefined ? 'Nadie suma' : mode === 'versus' ? `Mano para ${names[over.winner]}` : over.winner ? 'Mano para la web' : mode === 'team' ? 'Mano para ustedes' : 'Mano para ti';
      await showCard({ title, text, note: `Van ${points[0]} a ${points[1]}. Gana quien llegue a ${goal}.`, buttons: [['on', 'Siguiente mano']] });
      state = next;
      isShown = false;
      isOpen = !isPassed;
      if (isPassed) front = state.side;
      note = '';
      await deal();
    }
  },
};
