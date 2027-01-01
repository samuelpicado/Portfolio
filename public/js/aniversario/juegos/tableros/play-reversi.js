import * as rules from './rules-reversi.js';
import { scatter, settle, THREE } from '../base/table-set.js';
import {
  createBoard, createDiscs, HIGH, pieces, stallOf, TALL, tagSpot, THICK, WIDE,
} from './reversi-board.js';

const NOISES = ['disc-felt', 'disc-flip', 'disc-slide'];
const place = (square) => [(square & 7) - 3.5, (square >> 3) - 3.5];
const nameOf = (square) => `${'abcdefgh'[square & 7]}${(square >> 3) + 1}`;
const UP = new THREE.Vector3(0, 0, 1);
const lying = (side) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), side ? Math.PI : 0);

export default {
  rules,
  tilt: [0.42, 0.62],
  size: [WIDE + 0.24, TALL + 0.5, 0.5],
  thick: THICK,
  isLong: true,

  pieces,

  create({
    stage, hands, sound, coatsOf, pictures, namesOf, isUpright, link, reducedMotion,
  }) {
    sound.stock(NOISES);
    const hear = (name, level, rate, late) => sound.foley([[name, { level, rate, late }]]);
    const near = link?.seat === 1 ? 1 : 0;
    const board = new THREE.Group();
    board.rotation.z = isUpright ? Math.PI / 2 : 0;
    stage.world.add(board);
    createBoard(stage, { parent: board, coats: coatsOf, isFlipped: near === 1 });
    scatter(stage, pictures, isUpright ? [9.2, WIDE] : [WIDE, TALL]);
    const onTable = ([x, y, z]) => (isUpright ? [-y, x, z] : [x, y, z]);
    const wayOf = (side) => (side === near ? -1 : 1);

    const discs = createDiscs(stage, coatsOf);
    const racks = [[], []];
    let laid = Array(64);
    let isSet = false;
    let last = -1;
    const standing = (side) => {
      const along = new THREE.Vector3(...onTable([0, 1, 0]));
      return new THREE.Quaternion().setFromUnitVectors(UP, side ? along : along.negate()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, isUpright ? 0 : Math.PI));
    };
    const stands = [0, 1].map(standing);
    const stall = (side, i) => onTable(stallOf(wayOf(side), i));
    discs.forEach((disc, i) => racks[i % 2].push(disc));

    const tally = [0, 1].map((side) => stage.tag('', onTable(tagSpot(wayOf(side))), `is-count is-${coatsOf[side]}`));
    const gain = stage.tag('', [0, 0, 0], 'is-pit');
    gain.element.hidden = true;
    let shownCount = [0, 0];
    const count = (both, isPopping) => {
      tally.forEach((tag, side) => {
        if (isPopping && both[side] !== shownCount[side] && !reducedMotion?.matches) tag.element.animate({ transform: ['scale(1.22)', 'scale(1)'] }, { duration: 240, easing: 'cubic-bezier(.2, 0, 0, 1)', composite: 'add' });
        tag.set(both[side]);
        tag.element.setAttribute('aria-label', `${namesOf[side]}: ${both[side]}`);
      });
      shownCount = [...both];
    };
    const marksFor = (moves = []) => [
      ...(last >= 0 ? [{ x: place(last)[0], y: place(last)[1], kind: 'last', size: 1.2 }] : []),
      ...moves.map((square) => ({ x: place(square)[0], y: place(square)[1], kind: 'goal', size: 0.8 })),
    ];
    const take = (side) => (racks[side].length ? racks[side] : racks[1 - side]).pop();
    const halt = (disc) => { disc.userData.hop = undefined; };

    function fly(disc, to, turn, { duration = 420, arc = 1, delay = 0 } = {}) {
      halt(disc);
      const [from, goal] = [disc.position.clone(), new THREE.Vector3(...to)];
      const lean = disc.quaternion.clone();
      return stage.tween(duration, (part) => {
        disc.position.lerpVectors(from, goal, part);
        disc.position.z += Math.sin(part * Math.PI) * arc;
        disc.quaternion.slerpQuaternions(lean, turn, Math.min(1, part * 1.25));
      }, { delay });
    }

    function roll(disc, square, from, side, delay) {
      halt(disc);
      const [[x, y], [fromX, fromY]] = [place(square), place(from)];
      const way = new THREE.Vector3(Math.sign(x - fromX), Math.sign(y - fromY), 0).normalize();
      const axis = new THREE.Vector3(-way.y, way.x, 0);
      const start = lying(1 - side);
      const goal = lying(side);
      const end = new THREE.Quaternion().setFromAxisAngle(axis, Math.PI).multiply(start);
      const rest = end.invert().multiply(goal);
      const spin = 2 * Math.atan2(rest.z, rest.w);
      const twist = Math.atan2(Math.sin(spin), Math.cos(spin));
      const [turn, around] = [new THREE.Quaternion(), new THREE.Quaternion()];
      return stage.tween(430, (part) => {
        turn.setFromAxisAngle(axis, Math.PI * part);
        around.setFromAxisAngle(UP, twist * part);
        disc.quaternion.copy(turn).multiply(start).multiply(around);
        disc.position.set(x, y, HIGH / 2 + Math.sin(part * Math.PI) * 0.66);
      }, { delay }).then(() => {
        disc.quaternion.copy(goal);
        settle(disc, [x, y, HIGH / 2]);
      });
    }

    return {
      set(state, moves = []) {
        const quick = !isSet;
        isSet = true;
        gain.element.hidden = true;
        const jobs = [];
        const put = (disc, at, turn, options) => {
          if (!quick) {
            jobs.push(fly(disc, at, turn, options));
            return;
          }
          settle(disc, at);
          disc.quaternion.copy(turn);
        };
        laid.forEach((disc, square) => {
          if (!disc || state.board[square] >= 0) return;
          laid[square] = undefined;
          racks[disc.userData.side ?? 0].push(disc);
        });
        state.board.forEach((side, square) => {
          if (side < 0) return;
          const isNew = !laid[square];
          if (isNew) laid[square] = take(racks[0].length >= racks[1].length ? 0 : 1);
          const disc = laid[square];
          if (isNew || disc.userData.shown !== side) put(disc, [...place(square), HIGH / 2], lying(side), { arc: isNew ? 1 : 0.6 });
          else fly(disc, [...place(square), HIGH / 2], lying(side), { duration: 140, arc: 0 });
          disc.userData.shown = side;
        });
        racks.forEach((rack, side) => rack.forEach((disc, i) => {
          const at = stall(side, i);
          if (quick || disc.position.distanceTo(new THREE.Vector3(...at)) > 0.02) put(disc, at, stands[side]);
          disc.userData.side = side;
          disc.userData.shown = undefined;
        }));
        if (jobs.length) hear('disc-slide', 0.4);
        last = moves.at(-1) ?? -1;
        count(rules.countOf(state));
        stage.mark(marksFor());
      },
      note: (state) => (rules.moves(state)[0] < 0 ? 'No tiene dónde poner: pasa' : ''),
      isForced: (moves) => moves[0] < 0,
      async ask(state, moves) {
        let shown = [];
        const lean = (squares, isOn) => squares.forEach((square) => stage.hop(laid[square], [...place(square), HIGH / 2 + (isOn ? 0.16 : 0)], { duration: 140, arc: 0 }));
        return hands.pick(moves.map((square) => {
          const flipped = rules.flips(state, square).length;
          return { id: square, x: place(square)[0], y: place(square)[1], label: `${nameOf(square)}, voltea ${flipped}`, r: 0.5 };
        }), {
          marks: marksFor(moves),
          onHover(option) {
            lean(shown, false);
            shown = option ? rules.flips(state, option.id) : [];
            lean(shown, true);
            gain.element.hidden = !option;
            if (!option) return;
            gain.at = [option.x, option.y, 0.05];
            gain.set(`+${shown.length + 1}`);
            stage.stir();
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
        const disc = take(side);
        laid[square] = disc;
        disc.userData.shown = side;
        hear('disc-slide', 0.34);
        await fly(disc, [...place(square), HIGH / 2], lying(side), { duration: 430, arc: 1.25 });
        settle(disc, [...place(square), HIGH / 2]);
        hear('disc-felt', 0.6);
        const both = rules.countOf(state);
        both[side] += 1;
        count(both, true);
        const [x, y] = place(square);
        await Promise.all(flipped.map(async (some) => {
          const [goalX, goalY] = place(some);
          const far = Math.max(Math.abs(goalX - x), Math.abs(goalY - y));
          await roll(laid[some], some, square, side, 40 + far * 90);
          laid[some].userData.shown = side;
          hear('disc-flip', 0.4, 0.94 + far * 0.055);
          both[side] += 1;
          both[1 - side] -= 1;
          count(both, true);
        }));
        last = square;
        count(rules.countOf(next));
        stage.mark(marksFor());
      },
      async end(state, { winner }) {
        const middle = (square) => Math.hypot(...place(square));
        const order = state.board.map((side, square) => ({ side, square })).filter(({ side }) => side === winner).sort((one, other) => middle(one.square) - middle(other.square));
        await Promise.all(order.map(({ square }) => stage.hop(laid[square], [...place(square), HIGH / 2], { duration: 420, arc: 0.55, delay: middle(square) * 90 })));
        return { at: [0, 0] };
      },
      tell(over, state, winner) {
        const both = rules.countOf(state);
        return winner === undefined ? `${both[0]} fichas cada quien.` : `${both[winner]} fichas contra ${both[1 - winner]}.`;
      },
    };
  },
};
