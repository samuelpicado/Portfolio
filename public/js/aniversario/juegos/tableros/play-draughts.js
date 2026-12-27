import * as rules from './rules-draughts.js';
import {
  checks, heartPieces, joined, lathe, scatter, settle, sheet, THREE, tray, trayPieces,
} from '../base/table-set.js';

const { isQueen, sideOf } = rules;
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;
const HIGH = 0.2;

const TRAY = { wide: 8, tall: 8, thick: 0.5, rim: 0.42 };

const manOf = (stage) => stage.model('draughts-man', () => {
  const disc = lathe([
    [0, 0], [0.38, 0], [0.4, 0.03], [0.4, 0.15], [0.375, 0.19], [0.335, 0.19], [0.32, 0.165], [0.29, 0.165], [0.275, 0.19], [0.255, 0.19], [0.24, 0.155], [0, 0.155],
  ], { segments: 80, bevel: 0.01 });
  const badge = stage.kit.heartShape(0.3, 0.42).translate(0, 0, 0.17);
  return joined([[disc, undefined], [badge, undefined]]);
});
const crownOf = (stage) => stage.model('draughts-crown', () => joined([
  [lathe([[0.2, 0], [0.215, 0], [0.215, 0.05], [0.245, 0.17], [0.225, 0.17], [0.19, 0.06], [0.2, 0]], { segments: 64, bevel: 0.006 }), undefined],
  ...Array.from({ length: 6 }, (_, i) => [new THREE.SphereGeometry(0.036, 18, 12), [Math.cos((i / 6) * Math.PI * 2) * 0.235, Math.sin((i / 6) * Math.PI * 2) * 0.235, 0.185]]),
]));

export default {
  rules,
  tilt: [0.5, 0.7],
  size: [9.2, 9.2, 0.3],
  thick: 0.5,

  pieces: (stage) => [...trayPieces(TRAY), ...heartPieces, () => manOf(stage), () => crownOf(stage)],

  create({
    stage, hands, sound, coatsOf, pictures, isUpright, link,
  }) {
    const { coats } = stage;
    const way = link?.seat === 1 ? -1 : 1;
    const place = (square) => [((square & 7) - 3.5) * way, ((square >> 3) - 3.5) * way];
    tray(stage, TRAY);
    sheet(stage, checks(stage), 8, 8);
    scatter(stage, pictures, [9]);
    const [man, crown] = [manOf(stage), crownOf(stage)];
    let pieces = Array(64);
    let taken = [0, 0];
    const crownCoat = (side) => (coatsOf[side] === 'gold' ? coats.rose : coats.gold);
    function crownIt(piece, side) {
      piece.userData.crown = stage.add(crown, crownCoat(side), { parent: piece, at: [0, 0, HIGH - 0.02] });
      return piece.userData.crown;
    }
    function make(code) {
      const side = sideOf(code);
      const piece = new THREE.Group();
      stage.add(man, coats[coatsOf[side]], { parent: piece });
      if (isQueen(code)) crownIt(piece, side);
      piece.userData.isPiece = true;
      stage.world.add(piece);
      return piece;
    }
    const layAt = (side) => {
      const i = taken[side];
      taken[side] += 1;
      const to = side ? way : -way;
      const [along, away, high] = [to * (3.4 - (i % 6) * 0.86), to * 4.92, -0.5 + Math.floor(i / 6) * HIGH];
      return isUpright ? [along, away + to * 0.1, high] : [away, along, high];
    };
    const spotOf = (square, label) => ({ id: square, x: place(square)[0], y: place(square)[1], label, r: 0.48, z: 0.1 });
    let trail = [];
    let fallen = [];
    const marksFor = (option, list) => [
      ...trail.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'last', size: 1.1 })),
      ...(option ? list.map(({ x, y, isTake }) => ({ x, y, kind: isTake ? 'take' : 'goal' })) : list ?? []).filter(({ kind }) => kind),
    ];

    async function jump(piece, path, victims, isFirstDone) {
      for (const [i, square] of path.entries()) {
        const goal = [...place(square), 0];
        const far = Math.hypot(piece.position.x - goal[0], piece.position.y - goal[1]);
        const isNear = isFirstDone && i === 0;
        await stage.hop(piece, goal, { duration: isNear ? 130 : 220 + far * 46, arc: isNear ? 0 : victims[i] === undefined ? 0.16 : 0.72 });
        sound.play('place', victims[i] === undefined ? 0.6 : 0.9);
        if (victims[i] !== undefined) {
          fallen.push(pieces[victims[i]]);
          pieces[victims[i]] = undefined;
        }
      }
    }
    async function clear(side) {
      const gone = fallen;
      fallen = [];
      if (gone.length > 1) sound.play('clack', 0.6);
      await Promise.all(gone.map((piece, i) => stage.hop(piece, layAt(side), { duration: 460, arc: 1.5, delay: 60 + i * 70 })));
    }

    return {
      way,
      pieceAt: (square) => pieces[square],

      set({ board }, moves = []) {
        [...stage.world.children].filter(({ userData }) => userData.isPiece).forEach((piece) => stage.release(piece));
        taken = [0, 0];
        fallen = [];
        trail = moves.length ? [moves.at(-1).from, moves.at(-1).path.at(-1)] : [];
        pieces = board.map((code, square) => {
          if (!code) return undefined;
          const piece = make(code);
          piece.userData.side = sideOf(code);
          settle(piece, [...place(square), 0]);
          return piece;
        });
        [0, 1].forEach((side) => {
          for (let missing = 12 - board.filter((code) => code && sideOf(code) === side).length; missing > 0; missing -= 1) make(1 + side * 4).position.set(...layAt(side));
        });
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
        stage.mark([]);
        await jump(piece, move.path.slice(done), move.taken.slice(done), move.isDragged);
        pieces[move.from] = undefined;
        pieces[to] = piece;
        settle(piece, [...place(to), 0]);
        await clear(1 - state.side);
        trail = [move.from, to];
        if (isQueen(next.board[to]) && !piece.userData.crown) {
          const top = crownIt(piece, state.side);
          sound.play('fit', 1);
          await stage.tween(460, (part) => {
            top.position.z = HIGH - 0.02 + (1 - part) * 1.4;
            top.rotation.z = (1 - part) * 4;
            top.scale.setScalar(0.4 + part * 0.6);
          });
        }
        stage.mark(marksFor());
      },

      async end(state, { winner }) {
        const square = state.board.findIndex((code) => code && sideOf(code) === (winner ?? 0));
        return { at: place(Math.max(0, square)) };
      },
      tell: ({ why }, { board }, winner) => {
        const left = winner === undefined ? 0 : board.filter((code) => code && sideOf(code) === winner).length;
        return { bare: `Se comió todas las fichas y le quedaron ${left}.`, stuck: 'El otro lado se quedó sin jugadas.', calm: 'Cuarenta jugadas de damas sin comer.', duel: 'Tres damas contra una, y en trece jugadas nadie ganó.', again: 'La misma posición salió tres veces.' }[why];
      },
    };
  },
};
