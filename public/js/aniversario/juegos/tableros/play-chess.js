import * as rules from './rules-chess.js';
import { checks, letterFrame, scatter, sheet, THREE, tray, trayPieces } from '../base/table-set.js';
import { addBadge, createOffer, markMaps } from './chess-marks.js';
import { LEANING, modelOf, modelPieces, pieceCoats, TALL } from './chess-pieces.js';

const { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, kindOf, sideOf } = rules;
const NAMES = { [PAWN]: 'peón', [KNIGHT]: 'caballo', [BISHOP]: 'alfil', [ROOK]: 'torre', [QUEEN]: 'dama', [KING]: 'rey' };
const WORTH = { [PAWN]: 1, [KNIGHT]: 3, [BISHOP]: 3, [ROOK]: 5, [QUEEN]: 9, [KING]: 0 };
const START = { [KNIGHT]: 2, [BISHOP]: 2, [ROOK]: 2, [QUEEN]: 1 };
const CHOICES = [[QUEEN, 'Dama'], [KNIGHT, 'Caballo'], [ROOK, 'Torre'], [BISHOP, 'Alfil']].map(([kind, label]) => ({ kind, label, tall: TALL[kind] }));
const TRAY = { wide: 8, tall: 8, thick: 0.5, rim: 0.5 };
const CHECKS = { light: ['#f8ecd6', '#eedcbb'], dark: ['#bd8f63', '#a5774d'], seams: ['rgba(255, 255, 255, .8)', 'rgba(84, 50, 22, .34)'] };
const SMALL = 0.53;
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;
const kingOf = (board, side) => board.indexOf(KING + side * 8);

export default {
  rules,
  tilt: [0.32, 0.46],
  thick: 0.5,
  scene: { span: 7.3, from: [-4.9, 2.6, 8] },
  frame: (width, height) => ({ size: height > width ? [9.2, 11.5, 0.9] : [11.4, 9.2, 0.9], at: [0, 0] }),

  pieces: (stage) => [...trayPieces(TRAY), ...modelPieces.map((make) => () => make(stage))],

  create({
    stage, hands, sound, pictures, isUpright, mode, say, link,
  }, start) {
    const isTurned = link ? rules.seatOf(start, link.seat) === 1 : mode !== 'versus' && rules.seatOf(start, 0) === 1;
    const way = isTurned ? -1 : 1;
    const coats = pieceCoats(stage);
    const maps = markMaps(stage);
    tray(stage, TRAY);
    sheet(stage, checks(stage, 'chess-checks', CHECKS), 8, 8);
    letterFrame(stage, 8, TRAY.rim, isTurned);
    scatter(stage, pictures, isUpright ? [9.2, 10.6] : [9.6]);
    const alarm = stage.add(new THREE.PlaneGeometry(1, 1), stage.keep(new THREE.MeshBasicMaterial({ map: maps.alarm, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), { casts: false, gets: false, order: 2 });
    alarm.visible = false;
    const leads = [0, 1].map(() => stage.tag('', [0, 0, 0], 'is-lead'));

    const place = (square) => [((square & 7) - 3.5) * way, ((square >> 3) - 3.5) * way];
    const homeOf = (square) => [...place(square), 0];
    const isSame = (one, other) => one.every((value, i) => Math.abs(value - other[i]) < 1e-3);
    const all = new Set();
    let pieces = [];
    let lastMove;
    let offer;
    let badges = [];

    const make = (code) => {
      const piece = new THREE.Group();
      stage.add(modelOf(stage, kindOf(code)), coats[sideOf(code)], { parent: piece });
      piece.userData.code = code;
      stage.world.add(piece);
      all.add(piece);
      return piece;
    };
    const slotOf = (side, line, i) => {
      const up = side === (isTurned ? 1 : 0) ? 1 : -1;
      const [along, across] = [4.2 - i * 0.5, 4.98 + line * 0.47];
      return isUpright ? [-along, up * across, -TRAY.thick] : [across, up * along, -TRAY.thick];
    };
    function takenOf(board, side) {
      const count = (kind) => board.filter((code) => code === kind + side * 8).length;
      const kinds = [QUEEN, ROOK, BISHOP, KNIGHT];
      const grown = kinds.reduce((sum, kind) => sum + Math.max(0, count(kind) - START[kind]), 0);
      const line = kinds.flatMap((kind) => Array(Math.max(0, START[kind] - count(kind))).fill(kind));
      return [Array(Math.max(0, 8 - count(PAWN) - grown)).fill(PAWN), line];
    }
    function goalsOf(board) {
      const goals = board.flatMap((code, square) => (code ? [{ code, at: homeOf(square), size: 1 }] : []));
      const sum = board.reduce((total, code) => total + (code ? WORTH[kindOf(code)] * (sideOf(code) ? -1 : 1) : 0), 0);
      [0, 1].forEach((side) => {
        const lines = takenOf(board, side);
        lines.forEach((line, i) => line.forEach((kind, k) => goals.push({ code: kind + side * 8, at: slotOf(side, i, k), size: SMALL })));
        const more = side ? sum : -sum;
        const [one, other] = [0, 1].map((i) => slotOf(side, i, Math.max(...lines.map(({ length }) => length)) + 0.2));
        const lead = leads[side];
        lead.set(more > 0 ? `+${more}` : '');
        lead.element.hidden = more <= 0;
        lead.at = [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2, -TRAY.thick];
      });
      return goals;
    }
    function grow(piece, size, time) {
      const from = piece.scale.x;
      return stage.tween(time, (part) => piece.scale.setScalar(Math.max(0.01, from + (size - from) * part)));
    }
    function arrange(board, time = 0) {
      const left = new Set(all);
      const goals = goalsOf(board);
      goals.forEach((goal) => {
        goal.piece = [...left].find(({ userData }) => userData.code === goal.code && isSame(userData.home, goal.at));
        left.delete(goal.piece);
      });
      const moving = goals.filter(({ piece }) => !piece).map(async (goal) => {
        const far = ({ userData }) => Math.hypot(userData.home[0] - goal.at[0], userData.home[1] - goal.at[1]);
        const [free] = [...left].filter(({ userData }) => userData.code === goal.code && userData.size === goal.size).sort((one, other) => far(one) - far(other));
        left.delete(free);
        const piece = free ?? make(goal.code);
        goal.piece = piece;
        Object.assign(piece.userData, { home: goal.at, size: goal.size });
        if (free && time) {
          await stage.hop(piece, goal.at, { duration: time, arc: goal.size === 1 && kindOf(goal.code) === KNIGHT ? 0.8 : 0 });
          return;
        }
        piece.position.set(...goal.at);
        piece.scale.setScalar(time ? 0.01 : goal.size);
        if (time) await grow(piece, goal.size, time * 0.8);
      });
      left.forEach((piece) => {
        all.delete(piece);
        const hide = () => { piece.visible = false; };
        if (time) moving.push(grow(piece, 0.01, time * 0.45).then(hide));
        else hide();
      });
      pieces = board.map((code, square) => (code ? goals.find(({ at, size }) => size === 1 && isSame(at, homeOf(square))).piece : undefined));
      return Promise.all(moving);
    }

    const markOf = (square, name) => ({ x: place(square)[0], y: place(square)[1], map: maps[name] });
    const marksFor = (option, list = [], aimed = undefined) => {
      const lit = new Set([...(lastMove ?? []), ...(option ? [option.id] : [])]);
      const marks = [...lit].map((square) => markOf(square, 'lit'));
      if (option) list.forEach(({ id, isTake }) => marks.push(markOf(id, isTake ? 'hoop' : 'dot')));
      if (option && aimed) marks.push(markOf(aimed.id, 'frame'));
      return marks;
    };
    function warn(state) {
      alarm.visible = Boolean(state) && rules.isCheck(state);
      if (alarm.visible) alarm.position.set(...place(kingOf(state.board, state.side)), 0.01);
      alarm.material.opacity = 1;
      stage.stir();
    }
    function flash() {
      if (!alarm.visible) return;
      sound.play('refuse');
      stage.tween(640, (part) => { alarm.material.opacity = 0.5 + 0.5 * Math.cos(part * Math.PI * 4); }, { ease: (part) => part, isKept: true });
    }
    function shout(text, square) {
      const [x, y] = place(square);
      const across = Math.max(-2.8, Math.min(2.8, x));
      const above = [across, y + 0.5, TALL[KING] + 0.35];
      const tag = stage.tag(text, stage.project(...above).y > 26 ? above : [across, y - 0.8, 0.4], 'is-check');
      stage.wait(1500).then(() => stage.untag(tag));
    }
    function clear() {
      offer?.close();
      offer = undefined;
      badges.forEach(stage.untag);
      badges = [];
    }
    async function choose(from, to) {
      const [x, y] = place(to);
      stage.mark([from, to].map((square) => markOf(square, 'lit')));
      offer = createOffer(stage, {
        modelOf: (kind) => modelOf(stage, kind), coat: coats[sideOf(pieces[from].userData.code)], choices: CHOICES, x, y, under: pieces[to],
      });
      say('Elige en qué se convierte tu peón.');
      const kind = await hands.pick(offer.options, { onHover: offer.light, away: 0 });
      offer.close();
      offer = undefined;
      return kind;
    }

    return {
      way,
      pieceAt: (square) => pieces[square],

      set(state, moves = []) {
        const isFresh = !all.size;
        clear();
        lastMove = moves.length ? [moves.at(-1).from, moves.at(-1).to] : undefined;
        pieces.forEach((piece) => {
          if (piece && !isSame(piece.position.toArray(), piece.userData.home)) stage.hop(piece, piece.userData.home, { duration: 120, arc: 0 });
        });
        arrange(state.board, isFresh ? 0 : 230);
        warn(state);
        stage.mark(marksFor());
      },

      note: (state) => (rules.isCheck(state) ? 'Jaque' : ''),

      async ask(state, moves) {
        const spotOf = (square, label, kind) => {
          const [x, y] = place(square);
          return { id: square, x, y, label, r: 0.46, tall: kind ? TALL[kind] * 0.86 : 0, lean: kind ? TALL[kind] * LEANING : 0 };
        };
        const canMove = new Set(moves.map(({ from }) => from));
        const sources = state.board.flatMap((code, square) => (code && sideOf(code) === state.side
          ? [spotOf(square, `${NAMES[kindOf(code)]} en ${nameOf(square)}${canMove.has(square) ? '' : ', sin jugadas'}`, kindOf(code))] : []));
        const { from, to, isDragged } = await hands.move({
          sources, marksFor, rise: 0.3,
          pieceOf: (square) => pieces[square],
          targetsOf(square) {
            if (!canMove.has(square)) flash();
            return [...new Map(moves.filter((move) => move.from === square).map((move) => [move.to, move])).values()].map((move) => ({
              ...spotOf(move.to, `${nameOf(move.to)}${move.taken >= 0 ? `, captura ${NAMES[kindOf(state.board[move.taken])]}` : ''}`, kindOf(state.board[move.to])), isTake: move.taken >= 0,
            }));
          },
          onMiss: flash,
        });
        const found = moves.filter((move) => move.from === from && move.to === to);
        if (found.length < 2) return { ...found[0], isDragged };
        const turns = await choose(from, to);
        if (turns) return { ...found.find((move) => move.turns === turns), isDragged };
        stage.hop(pieces[from], homeOf(from), { duration: 160, arc: 0 });
        return this.ask(state, moves);
      },

      async show(state, move, next) {
        const piece = pieces[move.from];
        const goal = homeOf(move.to);
        const isTake = move.taken >= 0;
        const far = Math.hypot(piece.position.x - goal[0], piece.position.y - goal[1]);
        const time = move.isDragged ? 90 : 190 + far * 20;
        lastMove = [move.from, move.to];
        warn();
        stage.mark(marksFor());
        piece.userData.home = goal;
        const glides = [stage.hop(piece, goal, { duration: time, arc: !move.isDragged && kindOf(piece.userData.code) === KNIGHT ? 0.85 : 0 })
          .then(() => sound.play('place', isTake ? 1 : 0.75))];
        if (move.isCastle) {
          const [corner, spot] = move.to > move.from ? [move.from + 3, move.from + 1] : [move.from - 4, move.from - 1];
          const rook = pieces[corner];
          rook.userData.home = homeOf(spot);
          glides.push(stage.hop(rook, homeOf(spot), { duration: Math.max(time, 280) + 60, arc: 1.5 }).then(() => sound.play('place', 0.8)));
        }
        if (move.turns) {
          await glides[0];
          sound.play('fit', 1);
        } else if (isTake && !move.isDragged) await stage.wait(stage.isStill ? 0 : time * 0.5);
        if (isTake) sound.play('clack', 0.9);
        await Promise.all([...glides, arrange(next.board, 270)]);
        if (!rules.isCheck(next)) return;
        warn(next);
        sound.play('check');
        if (rules.moves(next).length) shout('¡Jaque!', kingOf(next.board, next.side));
      },

      async end(state, { why, winner }) {
        const [lost, won] = [state.side, 1 - state.side].map((side) => kingOf(state.board, side));
        const pin = (square, kind) => badges.push(addBadge(stage, kind, [place(square)[0] + 0.4, place(square)[1] + 0.42, 0.7]));
        if (why === 'mate') {
          const king = pieces[lost];
          shout('Jaque mate', lost);
          await stage.wait(stage.isStill ? 0 : 420);
          await stage.tween(560, (part) => {
            king.rotation.y = part * part * 1.5;
            king.position.z = Math.sin(part * Math.PI) * 0.12 + part * 0.3;
          });
          sound.play('place', 1);
          pin(lost, 'mate');
          pin(won, 'crown');
        } else {
          pin(lost, 'draw');
          pin(won, 'draw');
        }
        await stage.wait(stage.isStill ? 200 : 700);
        return { at: place(winner === undefined ? lost : won) };
      },
      tell: ({ why }) => ({
        mate: 'Jaque mate.', stuck: 'Rey ahogado: no queda ninguna jugada legal.', calm: 'Cincuenta jugadas sin capturas ni peones.', again: 'La misma posición salió tres veces.', bare: 'No quedan piezas para dar mate.',
      }[why]),
    };
  },
};
