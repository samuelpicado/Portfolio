import { dice } from '../../comun/dice.js';
import * as rules from './rules-mancala.js';
import { createSpray } from '../base/table-spray.js';
import { scatter, settle as rest, THREE } from '../base/table-set.js';
import {
  longOf, paintBowl, paintTop, PARTS, spotOf, TALL, WIDE,
} from './mancala-board.js';
import { entry, settle } from './mancala-heap.js';

const STONES = ['rose', 'chrome', 'gold', 'ivory', 'blush'];
const NOISES = ['stone-bowl', 'stone-clack', 'stone-scoop', 'stone-pour'];
const HIGH = 1.15;
const LEG = 185;
const FALL = 230;
const modelOf = (stage, name) => stage.model(`mancala-${name}`, PARTS[name]);

export default {
  rules,
  tilt: [0.34, 0.56],
  thick: 0.8,
  size: [WIDE, TALL, 0.3],
  isLong: true,

  pieces: (stage) => [
    ...Object.keys(PARTS).map((name) => () => modelOf(stage, name)),
    () => stage.model('mancala-heart', () => stage.kit.heartShape(0.62, 0.5)),
  ],

  create({
    stage, hands, sound, coatsOf, pictures, namesOf, isUpright, link, reducedMotion,
  }) {
    const { coats } = stage;
    const board = new THREE.Group();
    const way = link?.seat === 1 ? -1 : 1;
    board.rotation.z = (isUpright ? Math.PI / 2 : 0) + (way < 0 ? Math.PI : 0);
    stage.world.add(board);
    sound.stock(NOISES);
    const hear = (name, level, rate, late) => sound.foley([[name, { level, rate, late }]]);
    const onTable = (x, y, z = 0) => (isUpright ? [-y * way, x * way, z] : [x * way, y * way, z]);
    const at = (pit, z) => onTable(...spotOf(pit), z);

    const model = (name) => modelOf(stage, name);
    const top = stage.keep(stage.kit.shiny({
      map: stage.painting('mancala-top', paintTop), color: '#ffffff', roughness: 0.78, envMapIntensity: 0.05, clearcoat: 0, specularIntensity: 0.16,
    }));
    const inside = stage.keep(stage.kit.shiny({
      map: stage.painting('mancala-bowl', paintBowl), color: '#ffffff', roughness: 0.46, envMapIntensity: 0.22, clearcoat: 0.25, clearcoatRoughness: 0.3, specularIntensity: 0.5,
    }));
    stage.add(model('body'), coats.plum, { at: [0, 0, -0.31], parent: board });
    stage.add(model('top'), top, { at: [0, 0, 0.003], parent: board, casts: false });
    stage.add(model('under'), coats.deep, { at: [0, 0, -0.69], parent: board });
    stage.add(model('bowls'), inside, { parent: board, casts: false });
    ['lips', 'farLips'].forEach((name, side) => stage.add(model(name), coats[coatsOf[side]], { parent: board, casts: false }));
    stage.add(model('belt'), coats.chrome, { at: [0, 0, -0.57], parent: board });
    stage.add(model('inlay'), coats.gold, { at: [0, 0, 0.004], parent: board, casts: false });
    stage.add(stage.model('mancala-heart', () => stage.kit.heartShape(0.62, 0.5)), coats.gold, { at: [0, 0, 0.02] });
    scatter(stage, pictures, isUpright ? [8.6, WIDE] : [13.6, 11]);
    const spray = createSpray(stage, stage.world);

    const random = dice(41);
    let piles = Array.from({ length: 14 }, () => []);
    let landed = piles.map(() => 0);
    const stones = [];
    const placeOf = (pit, { x, y, z }, lift = 0) => {
      const [left, low] = spotOf(pit);
      return onTable(left + x, low + y, z + lift);
    };
    const arrange = (pit) => settle(piles[pit].map(({ userData }) => userData.rest), longOf(pit));
    const join = (stone, pit) => {
      stone.userData.rest = entry(piles[pit].length, longOf(pit));
      piles[pit].push(stone);
      arrange(pit);
    };
    const halt = (stone) => { stone.userData.hop = undefined; };

    const tags = Array.from({ length: 14 }, (_, pit) => {
      const [x, y] = spotOf(pit);
      const isStore = Boolean(longOf(pit));
      return stage.tag('', isStore ? onTable(x, pit === 6 ? -2.3 : 2.3, 0.05) : onTable(x, y + (pit < 6 ? -1.16 : 1.16), 0.05), isStore ? `is-count is-${coatsOf[Number(pit > 6)]}` : 'is-pit');
    });
    const count = (pit, many, isPopping) => {
      landed[pit] = many;
      tags[pit].set(many);
      if (isPopping && !reducedMotion?.matches) tags[pit].element.animate({ transform: ['scale(1.32)', 'scale(1)'] }, { duration: 260, easing: 'cubic-bezier(.2, 0, 0, 1)', composite: 'add' });
    };

    function drop(stone, pit, { delay = 0, loud = 1 } = {}) {
      halt(stone);
      join(stone, pit);
      const { rest: goal, lean } = stone.userData;
      const from = stone.position.clone();
      const spin = random(-1.1, 1.1);
      let isIn = false;
      const neighbors = piles[pit].filter((some) => some !== stone);
      return stage.tween(FALL + 130, (part) => {
        if (!part) return;
        const time = part * (FALL + 130);
        const fall = Math.min(1, time / FALL);
        const [x, y, z] = placeOf(pit, goal);
        const bounce = time > FALL ? Math.sin(((time - FALL) / 130) * Math.PI) * 0.05 : 0;
        const slide = 1 - (1 - fall) ** 2;
        stone.position.set(from.x + (x - from.x) * slide, from.y + (y - from.y) * slide, from.z + (z - from.z) * fall * fall + bounce);
        stone.rotation.set(lean[0] + spin * (1 - fall), lean[1] - spin * 0.6 * (1 - fall), lean[2] + spin * 1.4 * (1 - fall));
        if (fall < 1 || isIn) return;
        isIn = true;
        const many = landed[pit] + 1;
        count(pit, many, true);
        hear(many > 1 ? 'stone-clack' : 'stone-bowl', (0.34 + Math.random() * 0.16) * loud, (longOf(pit) ? 0.86 : 1) * (0.95 + Math.random() * 0.12));
        neighbors.forEach((some) => {
          if (some.userData.rest && piles[pit].includes(some)) stage.hop(some, placeOf(pit, some.userData.rest), { duration: 150, arc: 0.025 });
        });
      }, { delay, ease: (part) => part });
    }

    async function scoop(pits, level = 0.5) {
      const held = pits.flatMap((pit) => {
        const some = piles[pit].map((stone) => ({ stone, from: pit, rest: stone.userData.rest }));
        piles[pit] = [];
        count(pit, 0);
        return some;
      });
      held.forEach(({ stone }) => halt(stone));
      hear('stone-scoop', level);
      const starts = held.map(({ stone }) => stone.position.clone());
      await stage.tween(260, (part) => held.forEach(({ stone, from, rest: own }, i) => {
        const [x, y, z] = placeOf(from, own, HIGH);
        stone.position.set(starts[i].x + (x - starts[i].x) * part, starts[i].y + (y - starts[i].y) * part, starts[i].z + (z - starts[i].z) * part);
      }));
      return held.sort((one, other) => one.rest.z - other.rest.z);
    }
    const goalOf = (pit, many) => {
      const [x, y] = spotOf(pit);
      const long = longOf(pit);
      return [x, y + (long ? entry(many, long).y * 0.8 : 0)];
    };
    function carry(held, from, to, duration, arc = 0.1) {
      return stage.tween(duration, (part) => {
        const [x, y] = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
        const lift = HIGH + Math.sin(part * Math.PI) * arc;
        held.forEach(({ stone, rest: own }) => stone.position.set(...onTable(x + own.x, y + own.y, own.z + lift)));
      });
    }
    async function bank(pits, store, delay = 0) {
      if (delay) await stage.wait(delay);
      const held = await scoop(pits, 0.6);
      const [x, y] = goalOf(store, piles[store].length);
      const starts = held.map(({ stone }) => stone.position.clone());
      await stage.tween(430, (part) => held.forEach(({ stone, rest: own }, i) => {
        const [a, b, c] = onTable(x + own.x * 0.7, y + own.y + (i % 3 - 1) * 0.3, HIGH + own.z + (i % 4) * 0.12);
        stone.position.set(starts[i].x + (a - starts[i].x) * part, starts[i].y + (b - starts[i].y) * part, starts[i].z + (c - starts[i].z) * part + Math.sin(part * Math.PI) * 0.5);
      }));
      if (held.length > 3) hear('stone-pour', 0.5, 1, 0.16);
      await Promise.all(held.map(({ stone }, i) => drop(stone, store, { delay: i * 46, loud: held.length > 3 ? 0.55 : 0.9 })));
    }

    function endOf(state, pit) {
      const { steps, taken, isAgain } = rules.trace(state, pit);
      const caught = taken.length ? 1 + state.pits[taken[1]] + steps.filter((some) => some === taken[1]).length : 0;
      return { last: steps.at(-1), taken, isAgain, caught };
    }

    return {
      set({ pits }) {
        const isNew = !stones.length;
        if (isNew) {
          for (let i = 0; i < 48; i += 1) {
            const stone = stage.add(model(`stone${(i * 7) % 3}`), coats[STONES[i % STONES.length]]);
            stone.userData.lean = [random(-0.16, 0.16), random(-0.16, 0.16), random(0, 6)];
            stones.push(stone);
          }
        }
        const spare = isNew ? stones.slice() : piles.flatMap((pile, pit) => pile.splice(pits[pit]));
        if (!isNew) stones.forEach((stone) => { if (!spare.includes(stone) && !piles.some((pile) => pile.includes(stone))) spare.push(stone); });
        pits.forEach((many, pit) => {
          while (piles[pit].length < many) join(spare.shift(), pit);
          arrange(pit);
          count(pit, many);
          piles[pit].forEach((stone) => {
            const goal = placeOf(pit, stone.userData.rest);
            halt(stone);
            stone.rotation.set(...stone.userData.lean);
            if (isNew) rest(stone, goal);
            else {
              const far = Math.hypot(stone.position.x - goal[0], stone.position.y - goal[1]);
              stage.hop(stone, goal, { duration: far > 1 ? 420 : 160, arc: far > 1 ? 1.1 : 0 });
            }
          });
        });
        stage.mark([]);
      },
      note(state, before) {
        if (!before) return '';
        const gain = [6, 13].map((store) => state.pits[store] - before.pits[store]);
        if (before.side === state.side) return 'Otra vez: cayó en su casa';
        return gain[before.side] > 2 ? `Captura de ${gain[before.side]} piedras` : '';
      },
      ask(state, moves) {
        let lifted = [];
        const able = moves.map((pit) => ({ x: at(pit)[0], y: at(pit)[1], z: 0.05, kind: 'able', size: 2.06 }));
        const lower = () => {
          lifted.forEach((stone) => stage.hop(stone, placeOf(stone.userData.pit, stone.userData.rest), { duration: 140, arc: 0 }));
          lifted = [];
        };
        return hands.pick(moves.map((pit) => {
          const [x, y] = at(pit);
          const { isAgain, caught } = endOf(state, pit);
          const many = state.pits[pit];
          return {
            id: pit, x, y, r: 0.85, label: `Hoyo ${(pit % 7) + 1}: ${many} ${many === 1 ? 'piedra' : 'piedras'}${isAgain ? '. Termina en tu casa y repites' : caught ? `. Captura ${caught}` : ''}`,
          };
        }), {
          marks: able,
          onHover(option) {
            lower();
            if (!option) {
              stage.mark(able);
              return;
            }
            const { last, taken } = endOf(state, option.id);
            const [x, y] = at(last);
            stage.mark([
              ...able.filter((_, i) => moves[i] === option.id),
              { x, y, z: longOf(last) ? 0.1 : 0.06, kind: 'goal', size: 1.05 },
              ...(taken.length ? [{ x: at(taken[1])[0], y: at(taken[1])[1], z: 0.06, kind: 'take', size: 2.16 }] : []),
            ]);
            lifted = [...piles[option.id]];
            lifted.forEach((stone) => {
              stone.userData.pit = option.id;
              stage.hop(stone, placeOf(option.id, stone.userData.rest, 0.34), { duration: 140, arc: 0 });
            });
          },
        });
      },
      async show(state, pit) {
        const { steps, taken, sweep, isAgain } = rules.trace(state, pit);
        stage.mark([]);
        const held = await scoop([pit]);
        const falls = [];
        let from = spotOf(pit);
        for (const goal of steps) {
          const to = goalOf(goal, piles[goal].length);
          await carry(held, from, to, LEG);
          falls.push(drop(held.shift().stone, goal));
          from = to;
        }
        await Promise.all(falls);
        const store = rules.storeOf(state.side);
        if (isAgain && !sweep.length) {
          spray.ripple(onTable(...goalOf(store, piles[store].length - 1), 0.1), { wide: 0.72, color: '#ffe3a0' });
          sound.play('fit', 0.8);
        }
        if (taken.length) {
          stage.mark(taken.map((some) => ({ x: at(some)[0], y: at(some)[1], z: 0.06, kind: 'take', size: 2.16 })));
          taken.forEach((some) => spray.ripple(at(some, 0.1), { wide: 1.1, color: '#ffe3a0' }));
          sound.play('fit', 1);
          await stage.wait(reducedMotion?.matches ? 60 : 300);
          stage.mark([]);
          await bank(taken, store);
        }
        if (sweep.length) {
          await stage.wait(260);
          await Promise.all(sweep.map(([some, to], i) => bank([some], to, reducedMotion?.matches ? 0 : i * 130)));
        }
      },
      async end(state, { winner }) {
        return { at: at(rules.storeOf(winner ?? 0)) };
      },
      tell(over, { pits }, winner) {
        return winner === undefined ? '24 piedras cada quien.' : `${pits[rules.storeOf(winner)]} piedras contra ${pits[rules.storeOf(1 - winner)]}.`;
      },
      names: namesOf,
    };
  },
};
