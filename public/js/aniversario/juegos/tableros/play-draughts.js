import * as rules from './rules-draughts.js';
import {
  fly, RACKED, rackedBoard, toned, tonedCoat,
} from '../base/table-racks.js';
import {
  checks, joined, lathe, scatter, settle, sheet, THREE,
} from '../base/table-set.js';
import { createSpray } from '../base/table-spray.js';

const { isQueen, sideOf } = rules;
const never = () => new Promise(() => {});
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;
const HIGH = 0.2;
const LOW = 0.155;
const BOARD = rackedBoard('draughts', { long: 1.5, seed: 61 });
const NOISES = ['disc-wood', 'disc-take', 'disc-slide', 'crown'];

const manOf = (stage) => stage.model('draughts-man', () => {
  const disc = lathe([
    [0, 0], [0.38, 0], [0.4, 0.03], [0.404, 0.06], [0.392, 0.085], [0.392, 0.105], [0.404, 0.13], [0.4, 0.16], [0.375, 0.19], [0.335, 0.19], [0.32, 0.16], [0.29, 0.16], [0.275, 0.19], [0.255, 0.19], [0.24, LOW], [0, LOW],
  ], { segments: 80, bevel: 0.009 });
  const badge = stage.kit.heartShape(0.32, 0.36).translate(0, 0, LOW + 0.004);
  return toned(joined([[disc, undefined], [badge, undefined]]), (away, z) => {
    if (away > 0.285 && away < 0.325 && z < 0.176) return 0.5;
    if (away > 0.386 && z > 0.078 && z < 0.112) return 0.6;
    if (away > 0.37 && z < 0.02) return 0.7;
    return away < 0.235 && z > LOW + 0.006 ? Math.min(1, 0.58 + (z - LOW) * 15) : 1;
  });
});
const POINTS = 7;
const crownOf = (stage) => stage.model('draughts-crown', () => {
  const wall = lathe([[0.2, 0], [0.325, 0], [0.338, 0.016], [0.325, 0.036], [0.29, 0.044], [0.286, 0.08], [0.326, 0.25], [0.3, 0.25], [0.254, 0.08], [0.25, 0.044], [0.2, 0.032], [0.2, 0]], { segments: POINTS * 16, bevel: 0.006 });
  const { position } = wall.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const turn = (Math.atan2(y, x) / (Math.PI * 2) + 1) * POINTS;
    const peak = Math.abs((turn % 1) - 0.5) * 2;
    if (z > 0.1) position.setZ(i, 0.1 + (z - 0.1) * (0.08 + 0.92 * peak ** 1.25));
  }
  return joined([[wall, undefined], ...Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * Math.PI * 2;
    return [new THREE.SphereGeometry(0.042, 20, 14), [Math.cos(angle) * 0.314, Math.sin(angle) * 0.314, 0.262]];
  })]);
});
const SEAT = HIGH - 0.012;

export default {
  rules,
  tilt: [0.5, 0.7],
  size: RACKED.size,
  thick: RACKED.thick,
  isLong: true,

  pieces: (stage) => [...BOARD.pieces(stage), () => manOf(stage), () => crownOf(stage)],

  create({
    stage, hands, sound, coatsOf, pictures, isUpright, link, reducedMotion,
  }) {
    sound.stock(NOISES);
    const hear = (name, level, rate, late) => sound.foley([[name, { level, rate, late }]]);
    const { coats } = stage;
    const way = link?.seat === 1 ? -1 : 1;
    const place = (square) => [((square & 7) - 3.5) * way, ((square >> 3) - 3.5) * way];
    const board = BOARD.create(stage, { coats: coatsOf, near: link?.seat === 1 ? 1 : 0, isUpright });
    sheet(stage, checks(stage), 8.04, 8.04, { z: 0.003 });
    const [wide, tall] = RACKED.span;
    scatter(stage, pictures, isUpright ? [9.2, wide] : [wide, tall]);
    const spray = createSpray(stage, stage.world);
    const [man, crown] = [manOf(stage), crownOf(stage)];
    const skins = coatsOf.map((name) => tonedCoat(stage, name));
    const [flatly, standing] = [new THREE.Quaternion(), board.stand(false)];
    let pieces = Array(64);
    let taken = [[], []];
    const crownCoat = (side) => (coatsOf[side] === 'gold' ? coats.rose : coats.gold);
    const own = [0, 1].map((side) => Array.from({ length: 12 }, () => {
      const piece = new THREE.Group();
      stage.add(man, skins[side], { parent: piece });
      const top = stage.add(crown, crownCoat(side), { parent: piece, at: [0, 0, SEAT] });
      top.visible = false;
      Object.assign(piece.userData, { side, crown: top });
      stage.world.add(piece);
      return piece;
    }));
    let isSet = false;
    const tally = [0, 1].map((side) => stage.tag('', board.tagAt(side, 2.45), `is-count is-${coatsOf[1 - side]}`));
    const count = () => tally.forEach((tag, side) => {
      const many = taken[1 - side].length;
      tag.element.hidden = !many;
      if (many > Number(tag.element.textContent) && !reducedMotion?.matches) tag.element.animate({ transform: ['scale(1.25)', 'scale(1)'] }, { duration: 240, easing: 'cubic-bezier(.2, 0, 0, 1)', composite: 'add' });
      tag.set(many);
      tag.element.setAttribute('aria-label', many === 1 ? 'Una ficha comida' : `${many} fichas comidas`);
    });

    const layAt = (side, i) => {
      const [x, y, z] = board.stall(1 - side, i, 0.272);
      const back = new THREE.Vector3(0, 0, -0.1).applyQuaternion(standing);
      return [x + back.x, y + back.y, z - 0.01];
    };
    const spotOf = (square, label) => ({ id: square, x: place(square)[0], y: place(square)[1], label, r: 0.48, z: 0.1 });
    let trail = [];
    let fallen = [];
    let era = 0;
    let isMidway = false;
    const marksFor = (option, list) => [
      ...trail.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'last', size: 1.1 })),
      ...(option ? list.map(({ x, y, isTake }) => ({ x, y, kind: isTake ? 'take' : 'goal' })) : list ?? []).filter(({ kind }) => kind),
    ];

    async function jump(piece, path, victims, isFirstDone) {
      const now = era;
      for (const [i, square] of path.entries()) {
        const goal = [...place(square), 0];
        const far = Math.hypot(piece.position.x - goal[0], piece.position.y - goal[1]);
        const isNear = isFirstDone && i === 0;
        await stage.hop(piece, goal, { duration: isNear ? 130 : 220 + far * 46, arc: isNear ? 0 : victims[i] === undefined ? 0.16 : 0.72 });
        if (now !== era) return never();
        hear('disc-wood', victims[i] === undefined ? 0.5 : 0.7);
        if (victims[i] !== undefined) {
          fallen.push(pieces[victims[i]]);
          pieces[victims[i]] = undefined;
        }
      }
      return undefined;
    }
    async function clear(side) {
      const gone = fallen;
      fallen = [];
      await Promise.all(gone.map((piece, i) => {
        piece.userData.crown.visible = false;
        taken[side].push(piece);
        return fly(stage, piece, layAt(side, taken[side].length - 1), standing, { duration: 520, arc: 1.5, delay: 40 + i * 110 }).then(() => {
          hear('disc-take', 0.5, 0.96 + i * 0.05);
          count();
        });
      }));
    }

    return {
      way,
      pieceAt: (square) => pieces[square],
      isMidway: () => isMidway,

      set({ board: codes }, moves = []) {
        const quick = !isSet;
        isSet = true;
        isMidway = false;
        era += 1;
        fallen = [];
        trail = moves.length ? [moves.at(-1).from, moves.at(-1).path.at(-1)] : [];
        const before = pieces;
        pieces = Array(64);
        const free = own.map((some) => new Set(some));
        codes.forEach((code, square) => {
          if (!code || before[square]?.userData.side !== sideOf(code)) return;
          pieces[square] = before[square];
          free[sideOf(code)].delete(before[square]);
        });
        codes.forEach((code, square) => {
          if (!code || pieces[square]) return;
          const [rest, gone] = [[...free[sideOf(code)]], taken[sideOf(code)]];
          const piece = rest.find((some) => !gone.includes(some)) ?? gone.findLast((some) => rest.includes(some));
          free[sideOf(code)].delete(piece);
          pieces[square] = piece;
        });
        let hasMoved = false;
        const put = (piece, at, turn) => {
          if (quick) {
            settle(piece, at);
            piece.quaternion.copy(turn);
            return;
          }
          const far = piece.position.distanceTo(new THREE.Vector3(...at));
          hasMoved ||= far > 0.5;
          fly(stage, piece, at, turn, { duration: far > 0.5 ? 420 : 140, arc: far > 0.5 ? 0.9 : 0 });
        };
        codes.forEach((code, square) => {
          if (!code) return;
          pieces[square].userData.crown.visible = isQueen(code);
          put(pieces[square], [...place(square), 0], flatly);
        });
        taken = free.map((rest, side) => [...taken[side].filter((piece) => rest.has(piece)), ...[...rest].filter((piece) => !taken[side].includes(piece))]);
        taken.forEach((some, side) => some.forEach((piece, i) => {
          piece.userData.crown.visible = false;
          put(piece, layAt(side, i), standing);
        }));
        if (hasMoved) hear('disc-slide', 0.4);
        count();
        stage.mark(marksFor());
      },

      note(state) {
        if (rules.moves(state)[0]?.taken.length) return 'Hay que comer';
        const left = rules.PATIENCE - Math.floor(state.duel / 2);
        return state.duel ? `Tres damas contra una: ${left === 1 ? 'queda 1 jugada' : `quedan ${left} jugadas`}` : '';
      },
      async ask(state, moves) {
        const isTake = moves[0].taken.length > 0;
        const from = [...new Set(moves.map((move) => move.from))];
        const first = await hands.move({
          sources: from.map((square) => spotOf(square, `${isQueen(state.board[square]) ? 'Dama' : 'Ficha'} en ${nameOf(square)}`)),
          rise: 0.3,
          pieceOf: (square) => pieces[square],
          marksFor: (option, list) => (option ? marksFor(option, list) : [...marksFor(), ...(isTake ? list.map(({ x, y }) => ({ x, y, z: HIGH + 0.02, kind: 'able', size: 1 })) : [])]),
          targetsOf: (square) => [...new Set(moves.filter((move) => move.from === square).map(({ path }) => path[0]))].map((to) => ({ ...spotOf(to, `${nameOf(to)}${isTake ? ', come' : ''}`), isTake })),
        });
        let left = moves.filter((move) => move.from === first.from && move.path[0] === first.to);
        const piece = pieces[first.from];
        let done = 0;
        while (left.length > 1 && left.some(({ path }) => path.length > done + 1)) {
          if (!done) {
            isMidway = true;
            await jump(piece, [first.to], [left[0].taken[0]], first.isDragged);
            pieces[first.from] = undefined;
          }
          done += 1;
          const next = [...new Set(left.map(({ path }) => path[done]))];
          let to = next[0];
          if (next.length > 1) {
            stage.mark(next.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'take' })));
            to = await hands.pick(next.map((square) => spotOf(square, `Seguir a ${nameOf(square)}`)));
          }
          left = left.filter(({ path }) => path[done] === to);
          await jump(piece, [to], [left[0].taken[done]]);
          if (left.length === 1 || left.every(({ path }) => path.length === done + 1)) {
            done += 1;
            break;
          }
        }
        return { ...left[0], done, piece, isDragged: first.isDragged && !done };
      },

      async show(state, move, next) {
        const piece = move.piece ?? pieces[move.from];
        const done = move.done ?? 0;
        const to = move.path.at(-1);
        isMidway = false;
        stage.mark([]);
        await jump(piece, move.path.slice(done), move.taken.slice(done), move.isDragged);
        pieces[move.from] = undefined;
        pieces[to] = piece;
        settle(piece, [...place(to), 0]);
        await clear(1 - state.side);
        trail = [move.from, to];
        const top = piece.userData.crown;
        if (isQueen(next.board[to]) && !top.visible) {
          top.visible = true;
          hear('crown', 0.5);
          await stage.tween(520, (part) => {
            top.position.z = SEAT + (1 - part) * 1.4;
            top.rotation.z = (1 - part) * 4;
            top.scale.setScalar(0.4 + part * 0.6);
          });
          spray.ripple([...place(to), 0.06], { wide: 0.8, color: '#ffe3a0' });
          spray.burst('spark', [...place(to), HIGH + 0.1], { size: 0.03, high: 1.9, wide: 0.9, count: 18 });
        }
        stage.mark(marksFor());
      },

      async end(state, { winner }) {
        const won = [...pieces.entries()].filter(([, piece]) => piece?.userData.side === (winner ?? 0));
        const far = (square) => Math.hypot(...place(square));
        if (winner !== undefined) await Promise.all(won.map(([square, piece]) => stage.hop(piece, [...place(square), 0], { duration: 420, arc: 0.5, delay: far(square) * 90 })));
        return { at: place(won[0]?.[0] ?? 0) };
      },
      tell: ({ why }, { board }, winner) => {
        const left = winner === undefined ? 0 : board.filter((code) => code && sideOf(code) === winner).length;
        return { bare: `Se comió todas las fichas y le ${left === 1 ? 'quedó una' : `quedaron ${left}`}.`, stuck: 'El otro lado se quedó sin jugadas.', calm: 'Cuarenta jugadas de damas sin comer.', duel: 'Tres damas contra una, y en trece jugadas nadie ganó.', again: 'La misma posición salió tres veces.' }[why];
      },
    };
  },
};
