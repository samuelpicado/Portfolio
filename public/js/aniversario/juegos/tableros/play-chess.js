import * as rules from './rules-chess.js';
import {
  arcProfile, ball, checks, heartPieces, joined, lathe, letterFrame, ringPart, scatter, settle, sheet, slab, TAU, THREE, tray, trayPieces,
} from '../base/table-set.js';

const { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, kindOf, sideOf } = rules;
const NAMES = { [PAWN]: 'peón', [KNIGHT]: 'caballo', [BISHOP]: 'alfil', [ROOK]: 'torre', [QUEEN]: 'dama', [KING]: 'rey' };
const WORTH = { [PAWN]: 1, [KNIGHT]: 3, [BISHOP]: 3, [ROOK]: 5, [QUEEN]: 9, [KING]: 0 };
const TALL = { [PAWN]: 0.7, [ROOK]: 0.82, [KNIGHT]: 0.98, [BISHOP]: 1.04, [QUEEN]: 1.2, [KING]: 1.42 };
const place = (square) => [(square & 7) - 3.5, (square >> 3) - 3.5];
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;

const foot = (radius) => [[0, 0], [radius, 0], [radius, 0.07], [radius * 0.93, 0.1], [radius * 0.93, 0.13], [radius * 0.7, 0.19]];
function horse() {
  const shape = new THREE.Shape();
  shape.moveTo(0.21, 0);
  shape.bezierCurveTo(0.27, 0.16, 0.27, 0.34, 0.2, 0.46);
  shape.lineTo(0.225, 0.485);
  shape.bezierCurveTo(0.19, 0.55, 0.15, 0.6, 0.1, 0.635);
  shape.lineTo(0.115, 0.665);
  shape.lineTo(0.045, 0.665);
  shape.lineTo(0.03, 0.775);
  shape.lineTo(-0.045, 0.665);
  shape.bezierCurveTo(-0.11, 0.625, -0.165, 0.555, -0.2, 0.49);
  shape.bezierCurveTo(-0.245, 0.43, -0.29, 0.395, -0.31, 0.345);
  shape.bezierCurveTo(-0.32, 0.295, -0.29, 0.26, -0.245, 0.262);
  shape.bezierCurveTo(-0.2, 0.265, -0.18, 0.3, -0.13, 0.305);
  shape.bezierCurveTo(-0.075, 0.31, -0.03, 0.33, -0.005, 0.355);
  shape.bezierCurveTo(0, 0.27, -0.13, 0.19, -0.19, 0);
  shape.closePath();
  return slab(shape, 0.17, 0.055, { segments: 6, curve: 14 }).rotateX(Math.PI / 2);
}

const mane = () => [[0.262, 0.5, 0.05], [0.262, 0.585, 0.052], [0.238, 0.665, 0.052], [0.205, 0.74, 0.05], [0.158, 0.81, 0.047], [0.1, 0.862, 0.042], [0.262, 0.415, 0.047]]
  .map(([x, z, size]) => ball(size, [0, 0, 0], 20).scale(1, 1.15, 1).translate(x, 0, z));

const crown = (count, radius, height, size) => Array.from({ length: count }, (_, i) => ball(size, [Math.cos((i / count) * TAU) * radius, Math.sin((i / count) * TAU) * radius, height], 16));
const PIECES = {
  [PAWN]: () => [lathe([...foot(0.29), [0.12, 0.3], [0.095, 0.4], [0.17, 0.43], [0.17, 0.46], [0.1, 0.48], ...arcProfile(0.57, 0.145, -0.9, Math.PI / 2)])],
  [ROOK]: () => [
    lathe([...foot(0.325), [0.19, 0.3], [0.175, 0.56], [0.25, 0.6], [0.25, 0.72], [0.17, 0.72], [0.17, 0.65], [0, 0.65]]),
    ...Array.from({ length: 6 }, (_, i) => ringPart(0.175, 0.252, (i / 6) * TAU + 0.16, ((i + 1) / 6) * TAU - 0.16, 0.09, 0.765)),
  ],
  [KNIGHT]: () => [lathe([...foot(0.325), [0.2, 0.22], [0.19, 0.25], [0, 0.25]]), horse().translate(0.02, 0, 0.21), ...mane(), ball(0.024, [-0.09, -0.135, 0.74], 14), ball(0.024, [-0.09, 0.135, 0.74], 14)],
  [BISHOP]: () => [
    lathe([...foot(0.315), [0.135, 0.34], [0.105, 0.55], [0.19, 0.58], [0.19, 0.61], [0.12, 0.635], [0.165, 0.7], [0.172, 0.77], [0.13, 0.87], [0.06, 0.955], [0, 0.96]]),
    ball(0.05, [0, 0, 0.985], 20),
  ],
  [QUEEN]: () => [
    lathe([...foot(0.345), [0.16, 0.36], [0.115, 0.66], [0.215, 0.69], [0.215, 0.725], [0.135, 0.755], [0.16, 0.86], [0.235, 1.01], [0.2, 1.02], [0.12, 0.97], [0, 1.03]]),
    ...crown(9, 0.216, 1.03, 0.035), ball(0.062, [0, 0, 1.08], 22),
  ],
  [KING]: (kit) => [
    lathe([...foot(0.355), [0.17, 0.36], [0.125, 0.7], [0.225, 0.73], [0.225, 0.765], [0.145, 0.795], [0.165, 0.9], [0.225, 1.03], [0.21, 1.06], [0.1, 1.11], [0, 1.12]]),
    kit.heartShape(0.34, 1.1).rotateX(Math.PI / 2).translate(0, 0, 1.27),
  ],
};
const modelOf = (stage, kind) => stage.model(`chess-${kind}`, () => joined(PIECES[kind](stage.kit).map((part) => [part, undefined])));
const TRAY = { wide: 8, tall: 8, thick: 0.5, rim: 0.5 };

export default {
  rules,
  tilt: [0.47, 0.68],
  size: [9.3, 9.3, 0.9],
  thick: 0.5,

  pieces: (stage) => [...trayPieces(TRAY), ...heartPieces, ...Object.keys(PIECES).map((kind) => () => modelOf(stage, kind))],

  create({ stage, hands, sound, coatsOf, pictures, ask }) {
    const { coats } = stage;
    tray(stage, TRAY);
    sheet(stage, checks(stage), 8, 8);
    letterFrame(stage, 8, TRAY.rim);
    scatter(stage, pictures, [9]);
    let pieces = Array(64);
    let taken = [];
    const paint = (side) => coats[coatsOf[side]];
    const make = (code) => {
      const piece = new THREE.Group();
      stage.add(modelOf(stage, kindOf(code)), paint(sideOf(code)), { parent: piece, turn: [0, 0, sideOf(code) && kindOf(code) === KNIGHT ? Math.PI : 0] });
      piece.userData.code = code;
      stage.world.add(piece);
      return piece;
    };
    const spotOf = (square, label, isTall) => ({ id: square, x: place(square)[0], y: place(square)[1], label, r: 0.46, tall: isTall ? TALL[isTall] : 0 });
    const lay = (code) => {
      const side = sideOf(code);
      const row = taken.filter((some) => sideOf(some) === side);
      taken.push(code);
      return { at: [(side ? 1 : -1) * (3.75 - row.length * 0.36), (side ? -1 : 1) * 4.62, -0.1], size: 0.46 };
    };
    async function capture(square, delay = 0) {
      const piece = pieces[square];
      pieces[square] = undefined;
      const { at, size } = lay(piece.userData.code);
      await stage.wait(stage.isStill ? 0 : delay);
      sound.play('clack', 0.7);
      stage.tween(420, (part) => piece.scale.setScalar(1 + (size - 1) * part));
      return stage.hop(piece, at, { duration: 420, arc: 1.3 });
    }
    let lastMove;
    const marksFor = (option, list) => {
      const marks = lastMove ? lastMove.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'last', size: 1.1 })) : [];
      if (option) list.forEach(({ x, y, isTake }) => marks.push({ x, y, kind: isTake ? 'take' : 'goal', size: 1 }));
      return marks;
    };

    return {
      set({ board }, moves = []) {
        pieces.forEach((piece) => { if (piece) stage.release(piece); });
        [...stage.world.children].filter(({ userData }) => userData.code).forEach((piece) => stage.release(piece));
        taken = [];
        lastMove = moves.length ? [moves.at(-1).from, moves.at(-1).to] : undefined;
        pieces = board.map((code, square) => {
          if (!code) return undefined;
          const piece = make(code);
          settle(piece, [...place(square), 0]);
          return piece;
        });
        const start = [0, 8, 2, 2, 2, 1, 1];
        [0, 1].forEach((side) => [PAWN, KNIGHT, BISHOP, ROOK, QUEEN].forEach((kind) => {
          const missing = start[kind] - board.filter((code) => code === kind + side * 8).length;
          for (let i = 0; i < missing; i += 1) {
            const { at, size } = lay(kind + side * 8);
            const piece = make(kind + side * 8);
            piece.position.set(...at);
            piece.scale.setScalar(size);
          }
        }));
        stage.mark(marksFor());
      },

      note: (state) => (rules.isCheck(state) ? 'Jaque' : ''),
      async ask(state, moves) {
        const sources = [...new Set(moves.map(({ from }) => from))].map((square) => spotOf(square, `${NAMES[kindOf(state.board[square])]} en ${nameOf(square)}`, kindOf(state.board[square])));
        const { from, to, isDragged } = await hands.move({
          sources, marksFor, rise: 0.42,
          pieceOf: (square) => pieces[square],
          targetsOf: (square) => [...new Map(moves.filter((move) => move.from === square).map((move) => [move.to, move])).values()].map((move) => ({
            ...spotOf(move.to, `${nameOf(move.to)}${move.taken >= 0 ? `, captura ${NAMES[kindOf(state.board[move.taken])]}` : ''}`, move.taken === move.to ? kindOf(state.board[move.taken]) : 0), isTake: move.taken >= 0,
          })),
        });
        const found = moves.filter((move) => move.from === from && move.to === to);
        let [move] = found;
        if (found.length > 1) {
          const turns = await ask('Tu peón llegó. ¿En qué se convierte?', [[QUEEN, 'Dama'], [ROOK, 'Torre'], [BISHOP, 'Alfil'], [KNIGHT, 'Caballo']]);
          move = found.find((some) => some.turns === Number(turns));
        }
        return { ...move, isDragged };
      },

      async show(state, move, next) {
        const piece = pieces[move.from];
        const goal = [...place(move.to), 0];
        lastMove = [move.from, move.to];
        stage.mark([]);
        const isJump = kindOf(piece.userData.code) === KNIGHT;
        const far = Math.hypot(piece.position.x - goal[0], piece.position.y - goal[1]);
        const time = move.isDragged ? 150 : 250 + far * 52;
        const fallen = move.taken >= 0 ? capture(move.taken, move.isDragged ? 40 : time * 0.72) : undefined;
        pieces[move.from] = undefined;
        const [, corner] = [undefined, move.to > move.from ? [move.from + 3, move.from + 1] : [move.from - 4, move.from - 1]];
        await stage.hop(piece, goal, { duration: time, arc: move.isDragged ? 0 : isJump ? 1.1 : 0.34 });
        sound.play('place', move.taken >= 0 ? 1 : 0.7);
        settle(piece, goal);
        pieces[move.to] = piece;
        if (move.isCastle) {
          const rook = pieces[corner[0]];
          pieces[corner[0]] = undefined;
          await stage.hop(rook, [...place(corner[1]), 0], { duration: 340, arc: 1.2 });
          sound.play('place', 0.8);
          settle(rook, [...place(corner[1]), 0]);
          pieces[corner[1]] = rook;
        }
        if (move.turns) {
          const grown = make(next.board[move.to]);
          settle(grown, goal);
          sound.play('fit', 1);
          await stage.tween(360, (part) => {
            piece.scale.setScalar(Math.max(0.01, 1 - part));
            grown.scale.setScalar(Math.max(0.01, part));
            grown.rotation.z = (1 - part) * 3;
          });
          stage.release(piece);
          pieces[move.to] = grown;
        }
        await fallen;
        stage.mark(marksFor());
      },

      async end(state, { why, winner }) {
        const square = state.board.findIndex((code) => code === KING + state.side * 8);
        const king = pieces[square];
        if (why === 'mate') {
          sound.play('clack', 1);
          await stage.tween(620, (part) => {
            king.rotation.y = (state.side ? 1 : -1) * part * part * 1.5;
            king.position.z = Math.sin(part * Math.PI) * 0.12 + part * 0.24;
          });
          sound.play('place', 1);
        }
        return { at: place(winner === undefined ? square : state.board.findIndex((code) => code === KING + winner * 8)) };
      },
      tell: ({ why }) => ({
        mate: 'Jaque mate.', stuck: 'Rey ahogado: no queda ninguna jugada legal.', calm: 'Cincuenta jugadas sin capturas ni peones.', again: 'La misma posición salió tres veces.', bare: 'No quedan piezas para dar mate.',
      }[why]),
      worth: ({ board }) => board.reduce((sum, code) => sum + (code ? WORTH[kindOf(code)] * (sideOf(code) ? -1 : 1) : 0), 0),
    };
  },
};
