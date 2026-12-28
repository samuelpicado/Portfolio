import {
  begin, choose, draw, ends, layOut, moves, pass, play, verdict,
} from './rules-domino.js';
import { FINE } from '../../comun/sharpness.js';
import {
  ball, drawHeart, joined, rounded, scatter, sheet, slab, THREE, tray, trayPieces,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

const WEB = 2;
const HALF = 0.22;
const APART = 1.07;
const CELL = [320, 160];
const CLOSE = 1.6;
const INKS = ['', '#e0008f', '#7a35c9', '#0b8580', '#cc3d2e', '#2a61cc', '#4a1443'];
const DOTS = {
  2: [[-1, 1], [1, -1]],
  3: [[-1, 1], [0, 0], [1, -1]],
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  6: [[-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1]],
};
const keyOf = ([one, other]) => (one < other ? `${one}${other}` : `${other}${one}`);
const SET = Array.from({ length: 7 }, (_, one) => Array.from({ length: 7 - one }, (_ignored, more) => [one, one + more])).flat();

function paintSet() {
  const [wide, tall] = CELL;
  return blank(wide * 7 * CLOSE, tall * 5 * CLOSE, (brush) => {
    brush.scale(CLOSE, CLOSE);
    const dent = (x, y, radius, color) => {
      brush.fillStyle = color;
      brush.beginPath();
      brush.arc(x, y, radius, 0, Math.PI * 2);
      brush.fill();
      const deep = brush.createLinearGradient(x - radius * 0.7, y - radius * 0.7, x + radius * 0.7, y + radius * 0.7);
      deep.addColorStop(0, 'rgba(30, 0, 26, .5)');
      deep.addColorStop(0.55, 'rgba(30, 0, 26, 0)');
      deep.addColorStop(1, 'rgba(255, 255, 255, .38)');
      brush.fillStyle = deep;
      brush.fill();
    };
    SET.forEach((tile, i) => {
      const [left, top] = [(i % 7) * wide, Math.floor(i / 7) * tall];
      const coat = brush.createLinearGradient(left, top, left + wide * 0.4, top + tall);
      coat.addColorStop(0, '#fffdf8');
      coat.addColorStop(1, '#ffeee6');
      brush.fillStyle = coat;
      brush.fillRect(left, top, wide, tall);
      const middle = left + wide / 2;
      brush.fillStyle = 'rgba(94, 28, 74, .34)';
      brush.fillRect(middle - 3, top + 20, 6, tall - 40);
      brush.fillStyle = 'rgba(255, 255, 255, .9)';
      brush.fillRect(middle + 3, top + 20, 2.5, tall - 40);
      tile.forEach((value, k) => {
        const [x, y] = [left + wide * (k ? 0.75 : 0.25), top + tall / 2];
        if (value === 1) {
          drawHeart(brush, x, y + 3, 62, INKS[1]);
          drawHeart(brush, x + 2, y + 6, 50, 'rgba(255, 120, 200, .35)');
        } else DOTS[value]?.forEach(([across, up]) => dent(x + across * 40, y - up * 40, 16.5, INKS[value]));
      });
    });
    const top = tall * 4;
    const back = brush.createLinearGradient(0, top, wide * 0.5, top + tall);
    back.addColorStop(0, '#f0189f');
    back.addColorStop(1, '#c4007c');
    brush.fillStyle = back;
    brush.fillRect(0, top, wide, tall);
    brush.strokeStyle = 'rgba(255, 214, 238, .75)';
    brush.lineWidth = 3;
    brush.beginPath();
    brush.roundRect(16, top + 16, wide - 32, tall - 32, 16);
    brush.stroke();
    drawHeart(brush, wide / 2, top + tall / 2 + 3, 66, '#ffd9ee');
    drawHeart(brush, wide * 0.25, top + tall / 2 + 2, 26, 'rgba(255, 217, 238, .6)');
    drawHeart(brush, wide * 0.75, top + tall / 2 + 2, 26, 'rgba(255, 217, 238, .6)');
    ['#fff1e8', '#d3007f', '#e9b44c'].forEach((color, i) => {
      brush.fillStyle = color;
      brush.fillRect(wide * (i + 1), top, wide, tall);
    });
  });
}

const cellAt = (index, u, v) => [((index % 7) + 0.004 + u * 0.992) / 7, 1 - (Math.floor(index / 7) + 0.004 + (1 - v) * 0.992) / 5];
function covered(geometry, index, isPlain) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, ...cellAt(index, isPlain ? 0.5 : uv.getX(i), isPlain ? 0.5 : uv.getY(i)));
  return geometry;
}
function buildTile(index) {
  const front = covered(slab(rounded(1.96, 0.95, 0.11), 0.16, 0.05, { segments: 4, curve: 9 }), 29, true);
  const back = covered(slab(rounded(1.96, 0.95, 0.11), 0.1, 0.04, { segments: 4, curve: 9 }), 30, true);
  const pin = covered(ball(0.062, [0, 0, 0], 20), 31, true);
  return joined([
    [front, [0, 0, HALF - 0.13]], [back, [0, 0, 0.09 - HALF]], [pin, [0, 0, HALF - 0.022]],
    [covered(new THREE.PlaneGeometry(1.8, 0.8), index), [0, 0, HALF + 0.002]],
    [covered(new THREE.PlaneGeometry(1.8, 0.8).rotateY(Math.PI), 28), [0, 0, -HALF - 0.002]],
  ]);
}

function paintCloth(wide, tall) {
  const unit = Math.min(144, FINE / Math.max(wide, tall));
  return blank(Math.round(wide * unit), Math.round(tall * unit), (brush, width, height) => {
    const coat = brush.createRadialGradient(width * 0.42, height * 0.4, unit, width / 2, height / 2, Math.max(width, height) * 0.62);
    coat.addColorStop(0, '#9b3a86');
    coat.addColorStop(1, '#6b1f5f');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, width, height);
    for (let i = 0; i < 9000; i += 1) {
      brush.fillStyle = i % 2 ? 'rgba(255, 190, 232, .05)' : 'rgba(30, 0, 28, .06)';
      brush.fillRect(Math.random() * width, Math.random() * height, unit * (0.01 + Math.random() * 0.052), unit * 0.0125);
    }
    brush.strokeStyle = 'rgba(255, 205, 232, .42)';
    brush.lineWidth = unit * 0.045;
    brush.beginPath();
    brush.roundRect(unit * 0.32, unit * 0.32, width - unit * 0.64, height - unit * 0.64, unit * 0.5);
    brush.stroke();
  });
}

const zonesOf = (width, height) => {
  const isUpright = height > width;
  if (isUpright) {
    const [wide, tall] = [11.8, Math.min(21, Math.max(16.5, (11.8 * height * 1.02) / width))];
    return { isUpright, wide, tall };
  }
  const tall = 13.2;
  return { isUpright, wide: Math.min(27, Math.max(20, ((tall * width) / height) * 0.84)), tall };
};

const tileOf = (stage, i) => stage.model(`tile-${i}`, () => buildTile(i));
const trayOf = (wide, tall) => ({ wide, tall, thick: 0.7, rim: 0.45, radius: 0.8 });
const railOf = (wide) => slab(rounded(wide - 0.9, 0.34, 0.15), 0.26, 0.05, { segments: 4, curve: 12 });

export default {
  thick: 0.7,
  tilt: [0.3, 0.6],
  frame(width, height) {
    const { wide, tall } = zonesOf(width, height);
    return { size: [wide + 1, tall + 1, 1.2], at: [0, 0] };
  },
  pieces(stage, size) {
    const { wide, tall } = zonesOf(...size);
    return [...trayPieces(trayOf(wide, tall)), () => railOf(wide), ...SET.map((_, i) => () => tileOf(stage, i))];
  },

  async play({
    stage, hands, sound, pictures, mode, level, settings, names, setBar, press, say, showTurn, showCard, keep, seat, decide, random, expect,
  }, kept) {
    const { isUpright, wide, tall } = zonesOf(stage.view.width, stage.view.height);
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

    tray(stage, trayOf(wide, tall));
    sheet(stage, stage.painting(`cloth-${wide}-${tall}`, () => paintCloth(wide, tall)), wide, tall, { gloss: false });
    scatter(stage, pictures, [wide * (isUpright ? 1 : 0.86), tall]);
    const skin = stage.keep(stage.kit.shiny({ map: stage.painting('tiles', paintSet), color: '#f8f1f5', roughness: 0.5, envMapIntensity: 0.12, clearcoat: 0.22, clearcoatRoughness: 0.3, specularIntensity: 0.4 }));
    const tiles = Object.fromEntries(SET.map((tile, i) => [keyOf(tile), stage.add(tileOf(stage, i), skin)]));
    const rail = railOf(wide);
    const rows = isUpright ? 2 : 1;
    const lines = Array.from({ length: rows }, (_, row) => -tall / 2 + 1.5 + row * 2.5);
    const rails = lines.map((y) => stage.add(rail, stage.coats.gold, { at: [0, y + 0.5, 0.18] }));
    const pileTag = stage.tag('', [0, 0, 0.6], 'is-pit');

    let front = mode === 'versus' ? seat ?? state.side : 0;
    let isOpen = !isPassed;
    let isShown = false;

    function chainPlaces(chain, handRows) {
      const left = -wide / 2 + 0.55;
      const right = isUpright ? wide / 2 - 0.55 : wide / 2 - 4.7;
      const low = isUpright ? lines[handRows - 1] + 1.5 : -tall / 2 + 3;
      const high = isUpright ? tall / 2 - 3.65 : tall / 2 - 1.75;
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
        return { at: [x + spot.x * scale, y + spot.y * scale, HALF * scale], turn: [0, 0, spot.turn + (one > other ? Math.PI : 0)], scale };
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
        const tip = isOpen ? 0.42 : 0.3;
        return hand.map((tile, i) => {
          const row = deep - 1 - Math.floor(i / per);
          const inRow = Math.min(per, count - Math.floor(i / per) * per);
          const isUp = able?.has(i);
          return {
            at: [((i % per) - (inRow - 1) / 2) * scale * APART, lines[row] + (isUp ? 0.34 : 0), (Math.sin(tip) + HALF) * scale + (isUp ? 0.3 : 0)], turn: [tip, isOpen ? 0 : Math.PI, Math.PI / 2], scale,
          };
        });
      }
      const scale = isUpright ? 0.72 : 0.92;
      const step = Math.min(scale * APART, (wide - 1.2 - scale) / Math.max(1, count - 1));
      const tip = isShown ? 0.35 : 1.05;
      return hand.map((tile, i) => ({ at: [(i - (count - 1) / 2) * step, tall / 2 - (isShown ? 1.15 : 0.7), Math.sin(tip) * scale + HALF * scale * Math.cos(tip)], turn: [tip, isShown ? 0 : Math.PI, Math.PI / 2], scale }));
    }
    function pilePlaces() {
      return state.pile.map((tile, i) => {
        const back = state.pile.length - 1 - i;
        const lean = Math.sin(tile[0] * 12.9 + tile[1] * 7.7) * 0.05;
        if (isUpright) return { at: [-wide / 2 + 0.95 + back * 0.755, tall / 2 - 2.62, HALF * 0.7], turn: [0, Math.PI, Math.PI / 2 + lean], scale: 0.7 };
        return { at: [wide / 2 - 3.35 + (back % 2) * 2, tall / 2 - 2.9 - Math.floor(back / 2) * 1.06, HALF * 0.92], turn: [0, Math.PI, lean], scale: 0.92 };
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
    function arrange({ able, duration = 300, delayOf = () => 0, arcOf = () => 0 } = {}) {
      const all = places(able);
      const deep = rowsOf(state.hands[front].length);
      rails.forEach((some, i) => { some.visible = i < deep; });
      pileTag.set(state.pile.length || '');
      pileTag.element.hidden = !state.pile.length;
      const [last, next] = pilePlaces().slice(0, 2);
      if (last) pileTag.at = isUpright ? [last.at[0] + 0.95, last.at[1], 0.2] : [wide / 2 - 2.35, last.at[1] - (next && next.at[1] !== last.at[1] ? 1.25 : 1.15), 0.1];
      return Promise.all(Object.entries(all).map(([tile, place]) => pose(tile, place, { duration, delay: delayOf(tile, place), arc: arcOf(tile, place) })));
    }

    async function deal() {
      const { hands: held, pile } = state;
      state = { ...state, hands: [[], []], pile: [...held.flat(), ...pile] };
      const wasOpen = isOpen;
      isOpen = false;
      const stack = (tile) => {
        const seed = Math.sin(tile[0] * 91.7 + tile[1] * 47.3);
        return { at: [seed * wide * 0.24, Math.cos(tile[0] * 53.1 + tile[1] * 31.9) * tall * 0.2, HALF + 0.02], turn: [0, Math.PI, seed * 9], scale: 0.9 };
      };
      pileTag.element.hidden = true;
      sound.play('spill', 700);
      await Promise.all(SET.map((tile) => pose(keyOf(tile), stack(tile), { duration: 520, arc: 0.6 })));
      state = { ...state, hands: held, pile };
      sound.play('deal', 14, 45);
      const order = Object.fromEntries([...held[0].flatMap((tile, i) => [tile, held[1][i]]), ...pile].map((tile, i) => [keyOf(tile), i]));
      await arrange({ duration: 420, delayOf: (tile) => order[tile] * 32, arcOf: () => 1.2 });
      isOpen = wasOpen;
      sound.play('flip', true);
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
        marksFor: (option, goals) => (option ? goals.map(({ x, y }) => ({ x, y, z: 0.45, kind: 'goal', size: 1.7 })) : []),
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
      await arrange({ duration: 380, arcOf: (some) => (some === own ? 1.6 : 0) });
      sound.play('clack', isDouble ? 1.3 : 1);
      if (isDouble) navigator.vibrate?.(20);
    }

    async function drawUntil(side) {
      const isHidden = mode !== 'versus' && side;
      let taken = 0;
      while (!moves(state).length && state.pile.length) {
        const own = keyOf(state.pile[0]);
        state = draw(state);
        taken += 1;
        sound.play('pick');
        await arrange({ duration: isHidden ? 300 : 360, arcOf: (some) => (some === own ? 1.5 : 0) });
        sound.play('clack', 0.35);
        if (seat === undefined) keep({ state, turns });
      }
      return taken;
    }

    async function closeRound(over) {
      const { winner, won, why, sums } = over;
      isShown = true;
      isOpen = true;
      sound.play('flip', true);
      await arrange({ duration: 420, arcOf: (tile, { kind }) => (kind === 'back' || kind === 'front' ? 0.8 : 0) });
      if (winner !== undefined) state = { ...state, points: state.points.map((sum, side) => sum + (side === winner ? won : 0)) };
      await stage.wait(stage.isStill ? 400 : 1300);
      const dots = (sum) => `${sum} ${sum === 1 ? 'punto' : 'puntos'}`;
      const other = mode === 'versus' ? names[1 - winner] : winner ? (mode === 'team' ? 'ustedes' : 'ti') : 'la web';
      const text = why === 'out'
        ? `${phrase(winner, 'se quedó sin fichas', 'te quedaste sin fichas', 'se quedaron sin fichas')}. A ${other} ${mode === 'versus' || !winner ? 'le' : mode === 'team' ? 'les' : 'te'} ${won === 1 ? 'quedaba' : 'quedaban'} ${dots(won)} en la mano.`
        : winner === undefined ? `El juego se cerró con ${dots(sums[0])} en cada mano.` : `El juego se cerró: ${dots(sums[winner])} contra ${sums[1 - winner]}.`;
      return text;
    }

    if (kept) await arrange({ duration: 0 });
    else {
      SET.forEach((tile, i) => pose(keyOf(tile), { at: [((i % 7) - 3) * 1.1, (Math.floor(i / 7) - 1.5) * 1.1, HALF], turn: [0, Math.PI, 0], scale: 0.5 }, { duration: 0 }));
      await stage.bound(stage.drawn);
      await deal();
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
            sound.play('flip', false);
            await arrange({ duration: 260, arcOf: (tile, { kind }) => (kind === 'front' ? 0.6 : 0) });
          }
          front = side;
          sound.play('paper', 0.4, 0.6);
          await arrange({ duration: 460, arcOf: (tile, { kind }) => (kind === 'front' ? 1.4 : kind === 'back' ? 0.5 : 0) });
        }
        setBar({ text: `Solo ${names[side]} puede mirar`, buttons: [{ id: 'see', label: 'Ver mis fichas', isMain: true }] });
        await press('see');
        setBar();
        isOpen = true;
        sound.play('flip', true);
        await arrange({ duration: 300, arcOf: (tile, { kind }) => (kind === 'front' ? 0.6 : 0) });
      }
      let list = moves(state);
      if (!list.length && state.pile.length) {
        if (who === WEB) await stage.wait(stage.isStill ? 200 : 600);
        else {
          await decide(who, 'draw', async () => {
            setBar({ text: 'Ninguna ficha va', buttons: [{ id: 'draw', label: 'Robar del pozo', isMain: true }] });
            await Promise.race([hands.pick([{ id: 'draw', x: isUpright ? -wide / 2 + 2 : wide / 2 - 2.35, y: isUpright ? tall / 2 - 2.62 : tall / 2 - 3.4, r: 2, label: 'Robar del pozo' }]), press('draw')]);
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
        sound.play('clack', 0.4);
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
