import * as rules from './rules-reversi.js';
import { FINE } from '../../comun/sharpness.js';
import {
  heartPieces, joined, lathe, scatter, settle, sheet, THREE, tray, trayPieces,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

const place = (square) => [(square & 7) - 3.5, (square >> 3) - 3.5];
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;
const HIGH = 0.17;

const TRAY = { wide: 8, tall: 8, thick: 0.5, rim: 0.42 };

function paintFuzz(side) {
  return blank(side, side, (brush) => {
    for (let i = 0; i < 2900; i += 1) {
      const [x, y, wide] = [Math.random() * side, Math.random() * side, 2 + Math.random() * 5];
      brush.fillStyle = i % 2 ? 'rgba(255, 200, 238, .045)' : 'rgba(40, 0, 36, .055)';
      brush.fillRect(x, y, wide, 1.4);
      if (x + wide > side) brush.fillRect(x - side, y, wide, 1.4);
    }
  });
}

function paintFelt() {
  return blank(FINE, FINE, (brush, full) => {
    const size = 1536;
    const cell = size / 8;
    brush.scale(full / size, full / size);
    const coat = brush.createRadialGradient(size * 0.4, size * 0.3, 0, size / 2, size / 2, size * 0.8);
    coat.addColorStop(0, '#a13d8c');
    coat.addColorStop(1, '#6d2063');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, size, size);
    brush.fillStyle = brush.createPattern(paintFuzz(size / 3), 'repeat');
    brush.fillRect(0, 0, size, size);
    for (let i = 0; i <= 8; i += 1) {
      [['rgba(34, 0, 30, .6)', 0], ['rgba(255, 196, 238, .3)', 5]].forEach(([color, off]) => {
        brush.fillStyle = color;
        brush.fillRect(i * cell - 3 + off, 0, 5, size);
        brush.fillRect(0, i * cell - 3 + off, size, 5);
      });
    }
    [[2, 2], [6, 2], [2, 6], [6, 6]].forEach(([x, y]) => {
      brush.fillStyle = '#ffd3ec';
      brush.beginPath();
      brush.arc(x * cell, y * cell, cell * 0.07, 0, Math.PI * 2);
      brush.fill();
    });
  });
}

const faceOf = (stage) => stage.model('reversi', () => {
  const half = lathe([[0.3, 0], [0.385, 0], [0.41, 0.02], [0.4, 0.06], [0.355, HIGH / 2], [0.31, HIGH / 2], [0.29, HIGH / 2 - 0.02], [0, HIGH / 2 - 0.02]], { segments: 72, bevel: 0.012 });
  const heart = stage.kit.heartShape(0.3, 0.3).translate(0, 0, HIGH / 2 - 0.02);
  return joined([[half, undefined], [heart, undefined]]);
});

export default {
  rules,
  tilt: [0.42, 0.62],
  size: [9.2, 9.2, 0.3],
  thick: 0.5,

  pieces: (stage) => [...trayPieces(TRAY), ...heartPieces, () => faceOf(stage)],

  create({ stage, hands, sound, coatsOf, pictures, namesOf }) {
    const { coats } = stage;
    tray(stage, TRAY);
    sheet(stage, stage.painting('felt', paintFelt), 8, 8, { gloss: false });
    scatter(stage, pictures, [9]);
    const face = faceOf(stage);
    let discs = Array(64);
    let tally = [];
    let last = -1;

    function make(square, side) {
      const disc = new THREE.Group();
      stage.add(face, coats[coatsOf[0]], { parent: disc });
      stage.add(face, coats[coatsOf[1]], { parent: disc, turn: [Math.PI, 0, 0] });
      disc.rotation.x = side ? Math.PI : 0;
      disc.userData.isPiece = true;
      stage.world.add(disc);
      settle(disc, [...place(square), HIGH / 2]);
      return disc;
    }
    const count = (state) => {
      const both = rules.countOf(state);
      if (!tally.length) tally = [0, 1].map((side) => stage.tag('', [side ? 4.02 : -4.02, side ? 4.02 : -4.02, 0.02], `is-count is-${coatsOf[side]}`));
      tally.forEach((tag, side) => {
        tag.set(both[side]);
        tag.element.setAttribute('aria-label', `${namesOf[side]}: ${both[side]}`);
      });
    };
    const marksFor = (moves = []) => [
      ...(last >= 0 ? [{ x: place(last)[0], y: place(last)[1], kind: 'last', size: 1.15 }] : []),
      ...moves.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'goal', size: 0.8 })),
    ];

    return {
      set(state, moves = []) {
        discs.forEach((disc) => { if (disc) stage.release(disc); });
        discs = state.board.map((side, square) => (side < 0 ? undefined : make(square, side)));
        last = moves.at(-1) ?? -1;
        count(state);
        stage.mark(marksFor());
      },
      note: (state) => (rules.moves(state)[0] < 0 ? 'No tiene dónde poner: pasa' : ''),
      isForced: (moves) => moves[0] < 0,
      async ask(state, moves) {
        let shown = [];
        const lean = (squares, isOn) => squares.forEach((square) => {
          const disc = discs[square];
          stage.hop(disc, [...place(square), HIGH / 2 + (isOn ? 0.16 : 0)], { duration: 140, arc: 0 });
        });
        return hands.pick(moves.map((square) => {
          const flipped = rules.flips(state, square).length;
          return { id: square, x: place(square)[0], y: place(square)[1], label: `${nameOf(square)}, voltea ${flipped}`, r: 0.5 };
        }), {
          marks: marksFor(moves),
          onHover(option) {
            lean(shown, false);
            shown = option ? rules.flips(state, option.id) : [];
            lean(shown, true);
          },
        });
      },
      async show(state, square, next) {
        if (square < 0) {
          sound.play('clack', 0.4);
          await stage.wait(700);
          return;
        }
        stage.mark([]);
        const { side } = state;
        const flipped = rules.flips(state, square);
        const disc = make(square, side);
        disc.position.z = 2.2;
        discs[square] = disc;
        await stage.hop(disc, [...place(square), HIGH / 2], { duration: 260, arc: 0, ease: (part) => part * part });
        sound.play('place', 1);
        const [x, y] = place(square);
        await Promise.all(flipped.map(async (some) => {
          const other = discs[some];
          const [goalX, goalY] = place(some);
          const far = Math.max(Math.abs(goalX - x), Math.abs(goalY - y));
          const from = other.rotation.x;
          const isRow = goalY === y;
          await stage.tween(400, (part) => {
            other.rotation.x = from + (side ? 1 : -1) * Math.PI * part;
            other.rotation.z = isRow ? Math.sin(part * Math.PI) * 0.12 : 0;
            other.position.z = HIGH / 2 + Math.sin(part * Math.PI) * 0.62;
          }, { delay: 70 + far * 80 });
          other.rotation.x = side ? Math.PI : 0;
          settle(other, [goalX, goalY, HIGH / 2]);
          sound.play('clack', 0.4);
        }));
        last = square;
        count(next);
        stage.mark(marksFor());
      },
      async end(state, { winner }) {
        const order = state.board.map((side, square) => ({ side, square })).filter(({ side }) => side === winner);
        await Promise.all(order.map(({ square }, i) => stage.hop(discs[square], [...place(square), HIGH / 2], { duration: 420, arc: 0.6, delay: i * 14 })));
        return { at: [0, 0] };
      },
      tell(over, state, winner) {
        const both = rules.countOf(state);
        return winner === undefined ? `${both[0]} fichas cada quien.` : `${both[winner]} fichas contra ${both[1 - winner]}.`;
      },
    };
  },
};
