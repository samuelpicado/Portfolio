import { dice } from '../../comun/dice.js';
import * as rules from './rules-mancala.js';
import {
  flat, joined, lathe, rounded, scatter, slab, THREE,
} from '../base/table-set.js';

const PIT = 0.74;
const DEEP = 0.46;
const WIDE = 15.2;
const TALL = 5.6;
const ALONG = [3, 4, 2, 5, 1, 6, 0, 7];
const STONES = ['rose', 'chrome', 'gold', 'ivory', 'blush'];

const PITS = Array.from({ length: 14 }, (_, pit) => pit);
const spot = (pit) => {
  if (pit === 6) return [6.35, 0];
  if (pit === 13) return [-6.35, 0];
  return pit < 6 ? [(pit - 2.5) * 1.82, -1.32] : [(9.5 - pit) * 1.82, 1.32];
};
const longOf = (pit) => (pit % 7 === 6 ? 1.62 : 0);

function stretched(geometry, pit) {
  if (!longOf(pit)) return geometry;
  const { position } = geometry.attributes;
  const far = longOf(pit) - PIT * 0.2;
  for (let i = 0; i < position.count; i += 1) position.setY(i, position.getY(i) + Math.sign(Math.round(position.getY(i) * 1e4)) * far);
  geometry.computeVertexNormals();
  return geometry;
}
const lipsOf = (pits) => joined(pits.map((pit) => [
  stretched(lathe([[PIT + 0.095, 0], [PIT + 0.06, 0.035], [PIT + 0.015, 0.035], [PIT - 0.02, 0]], { segments: 96, bevel: 0 }), pit), [...spot(pit), 0],
]));

const PARTS = {
  body() {
    const shape = rounded(WIDE, TALL, 2.5);
    PITS.forEach((pit) => {
      const [[x, y], tall] = [spot(pit), longOf(pit)];
      const hole = new THREE.Path();
      if (tall) {
        hole.absarc(x, y + tall - PIT * 0.2, PIT, 0, Math.PI, false);
        hole.absarc(x, y - tall + PIT * 0.2, PIT, Math.PI, Math.PI * 2, false);
      } else hole.absarc(x, y, PIT, 0, Math.PI * 2, false);
      shape.holes.push(hole);
    });
    return flat(slab(shape, 0.5, 0.06, { segments: 5, curve: 36 }));
  },
  under: () => slab(rounded(WIDE - 0.02, TALL - 0.02, 2.5), 0.2, 0.03, { segments: 3, curve: 36 }),
  bowls: () => joined(PITS.map((pit) => [
    stretched(lathe([[0, -DEEP], [PIT * 0.42, -DEEP + 0.035], [PIT * 0.76, -DEEP * 0.66], [PIT * 0.95, -DEEP * 0.26], [PIT + 0.02, 0.02]], { segments: 72, bevel: 0 }), pit), [...spot(pit), 0],
  ])),
  lips: () => lipsOf(PITS.slice(0, 7)),
  farLips: () => lipsOf(PITS.slice(7)),
  belt() {
    const belt = rounded(WIDE + 0.03, TALL + 0.03, 2.51);
    belt.holes.push(rounded(WIDE - 0.12, TALL - 0.12, 2.44, THREE.Path));
    return slab(belt, 0.05, 0.012, { segments: 3, curve: 36 });
  },
};
const modelOf = (stage, name) => stage.model(`mancala-${name}`, PARTS[name]);

export default {
  rules,
  tilt: [0.34, 0.56],
  thick: 0.8,
  size: [WIDE, TALL, 0.3],
  isLong: true,

  pieces: (stage) => Object.keys(PARTS).map((name) => () => modelOf(stage, name)),

  create({
    stage, hands, sound, coatsOf, pictures, namesOf, isUpright, link,
  }) {
    const { coats } = stage;
    const board = new THREE.Group();
    const way = link?.seat === 1 ? -1 : 1;
    board.rotation.z = (isUpright ? Math.PI / 2 : 0) + (way < 0 ? Math.PI : 0);
    stage.world.add(board);
    const onTable = (x, y, z = 0) => (isUpright ? [-y * way, x * way, z] : [x * way, y * way, z]);
    const at = (pit, z) => onTable(...spot(pit), z);

    const model = (name) => modelOf(stage, name);
    stage.add(model('body'), coats.plum, { at: [0, 0, -0.31], parent: board });
    stage.add(model('under'), coats.deep, { at: [0, 0, -0.69], parent: board });
    const inside = stage.keep(stage.kit.shiny({ color: '#8f3a80', envMapIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide }));
    stage.add(model('bowls'), inside, { parent: board, casts: false });
    ['lips', 'farLips'].forEach((name, side) => stage.add(model(name), coats[coatsOf[side]], { parent: board, casts: false }));
    stage.add(model('belt'), coats.chrome, { at: [0, 0, -0.57], parent: board });
    scatter(stage, pictures, isUpright ? [8.4, WIDE] : [13.4, 11]);

    const stoneShape = new THREE.SphereGeometry(0.215, 32, 22).scale(1, 0.9, 0.74);
    const random = dice(41);
    let piles = Array.from({ length: 14 }, () => []);
    const stones = [];
    function rest(pit, i) {
      const [x, y] = spot(pit);
      const long = longOf(pit) ? 1.5 : 0;
      const layer = long ? Math.floor(i / 16) : i < 5 ? 0 : i < 9 ? 1 : 2;
      const slot = long ? i % 16 : [i, i - 5, i - 9][layer];
      if (long) return onTable(x + (slot % 2 ? 0.3 : -0.3) + (layer % 2) * 0.06, y - long + 0.12 + ALONG[Math.floor(slot / 2)] * 0.38 + (layer % 2) * 0.17, -DEEP + 0.24 + layer * 0.27);
      const around = [5, 4, 5][layer];
      const radius = [i === 0 && piles[pit].length < 2 ? 0 : 0.33, 0.25, 0.36][layer];
      const angle = (slot / around) * Math.PI * 2 + pit * 0.9 + layer * 0.7;
      return onTable(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, -DEEP + 0.23 + layer * 0.27 + (radius > 0.3 && !layer ? 0.05 : 0));
    }
    const tags = Array.from({ length: 14 }, (_, pit) => {
      const [x, y] = spot(pit);
      const away = longOf(pit) ? [x, 0] : [x, y + (pit < 6 ? -1.12 : 1.12)];
      return stage.tag('', longOf(pit) ? onTable(x, pit === 6 ? -2.16 : 2.16, 0.05) : onTable(...away, 0.05), longOf(pit) ? `is-count is-${coatsOf[Number(pit > 6)]}` : 'is-pit');
    });
    const count = () => tags.forEach((tag, pit) => tag.set(piles[pit].length));

    const send = (stone, pit, { delay = 0, duration = 300, arc = 1.1, hasSound = true } = {}) => {
      piles[pit].push(stone);
      const goal = rest(pit, piles[pit].length - 1);
      return stage.hop(stone, goal, { duration, arc, delay }).then(() => {
        if (hasSound) sound.play('pebble', 0.5 + Math.random() * 0.4);
        count();
      });
    };

    return {
      set({ pits }) {
        if (!stones.length) {
          for (let i = 0; i < 48; i += 1) {
            const stone = stage.add(stoneShape, coats[STONES[i % STONES.length]]);
            stone.rotation.set(random(-0.3, 0.3), random(-0.3, 0.3), random(0, 6));
            stones.push(stone);
          }
        }
        piles = Array.from({ length: 14 }, () => []);
        let next = 0;
        pits.forEach((many, pit) => {
          for (let i = 0; i < many; i += 1) {
            const stone = stones[next];
            next += 1;
            piles[pit].push(stone);
          }
          piles[pit].forEach((stone, i) => stone.position.set(...rest(pit, i)));
        });
        count();
        stage.mark([]);
      },
      note: (state, before) => (before && before.side === state.side ? 'Otra vez: cayó en su casa' : ''),
      ask(state, moves) {
        let lifted = [];
        const lower = () => {
          lifted.forEach(({ stone, home }) => stage.hop(stone, home, { duration: 140, arc: 0 }));
          lifted = [];
        };
        return hands.pick(moves.map((pit) => {
          const [x, y] = at(pit);
          return { id: pit, x, y, r: 0.85, label: `Hoyo ${(pit % 7) + 1}: ${state.pits[pit]} piedras` };
        }), {
          marks: moves.map((pit) => ({ x: at(pit)[0], y: at(pit)[1], z: 0.03, kind: 'able', size: 1.86 })),
          onHover(option) {
            lower();
            if (!option) return;
            lifted = piles[option.id].map((stone, i) => ({ stone, home: rest(option.id, i) }));
            lifted.forEach(({ stone, home }) => stage.hop(stone, [home[0], home[1], home[2] + 0.34], { duration: 140, arc: 0 }));
          },
        });
      },
      async show(state, pit) {
        const { steps, taken, sweep } = rules.trace(state, pit);
        stage.mark([]);
        const pile = piles[pit];
        piles[pit] = [];
        count();
        sound.play('pick');
        const [x, y] = at(pit);
        await Promise.all(pile.map((stone, i) => stage.hop(stone, [x + Math.cos(i * 2.4) * 0.22, y + Math.sin(i * 2.4) * 0.22, 1.1 + i * 0.04], { duration: 230, arc: 0 })));
        await Promise.all(steps.map((goal, i) => send(pile[pile.length - 1 - i], goal, { delay: i * 165, duration: 320, arc: 0.7 })));
        const { side } = state;
        if (taken.length) {
          await stage.wait(160);
          sound.play('fit', 1);
          const moved = taken.flatMap((some) => piles[some]);
          taken.forEach((some) => { piles[some] = []; });
          await Promise.all(moved.map((stone, i) => send(stone, rules.storeOf(side), { delay: i * 60, duration: 480, arc: 1.7 })));
        }
        if (sweep.length) {
          await stage.wait(260);
          const moved = sweep.flatMap(([from, to]) => piles[from].map((stone) => [stone, to]));
          sweep.forEach(([from]) => { piles[from] = []; });
          await Promise.all(moved.map(([stone, to], i) => send(stone, to, { delay: i * 55, duration: 460, arc: 1.4 })));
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
