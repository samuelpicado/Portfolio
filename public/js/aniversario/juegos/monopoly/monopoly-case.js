import { BIG } from './monopoly-props.js';
import { buildFigure, FIGURES, sizeOf } from './monopoly-tokens.js';
import {
  joined, lathe, rounded, slab, TAU, THREE,
} from '../base/table-set.js';

const NAMES = Object.keys(FIGURES);
const [ACROSS, STEP, DOWN] = [3, 3, 2.92];
const [WIDE, TALL] = [9.3, 9.55];
const [LOW, FLOOR] = [0.78, 0.92];
const SHOWN = 2.2;
const DISC = 0.98;
const FACING = 1.05;
const RISE = 0.34;

export const casePieces = [
  () => slab(rounded(WIDE, TALL, 0.6), 0.2, 0.06, { segments: 5, curve: 20 }),
  () => {
    const edge = rounded(WIDE - 0.34, TALL - 0.34, 0.45);
    edge.holes.push(rounded(WIDE - 0.46, TALL - 0.46, 0.4, THREE.Path));
    return slab(edge, 0.05, 0.014, { segments: 3, curve: 20 });
  },
];

export function openCase(stage, coat) {
  const { coats, world } = stage;
  const lean = FACING - stage.view.tilt;
  const root = new THREE.Group();
  world.add(root);
  const [body, edge] = casePieces.map((make) => make());
  stage.add(body, coats.walnut, { at: [0, 0, LOW], parent: root });
  stage.add(edge, coats.gold, { at: [0, 0, LOW + 0.13], parent: root });

  const spots = NAMES.map((_, i) => [((i % ACROSS) - 1) * STEP, (1 - Math.floor(i / ACROSS)) * DOWN - 0.46]);
  const up = [0, Math.sin(lean), Math.cos(lean)];
  const middle = FLOOR + DISC * Math.sin(lean) + 0.02;
  const places = spots.map(([x, y]) => {
    const place = new THREE.Object3D();
    place.position.set(x, y, middle);
    place.rotation.x = -lean;
    return place;
  });
  const disc = lathe([[0, -0.16], [DISC - 0.05, -0.16], [DISC, 0], [0, 0]], { segments: 56, bevel: 0.035 });
  const hoop = new THREE.TorusGeometry(DISC - 0.09, 0.022, 8, 72);
  stage.add(joined(places.map((place) => [disc, place])), coats.cream, { parent: root });
  stage.add(joined(places.map((place) => [hoop, place])), coats.gold, { parent: root });

  let now = coat;
  const figures = Object.fromEntries(NAMES.map((name, i) => {
    const [x, y] = spots[i];
    const figure = buildFigure(stage, name, now);
    const turn = FIGURES[name].isAhead ? 0.62 : 0;
    const home = [x, y, middle];
    figure.position.set(...home);
    figure.rotation.set(-lean, 0, turn);
    figure.scale.setScalar(0.001);
    const tag = stage.tag(FIGURES[name].name, [x, y - 0.8, FLOOR], 'is-figure');
    return [name, { figure, tag, home, turn, big: SHOWN * sizeOf(name), isFree: true, spun: undefined }];
  }));
  const free = () => NAMES.filter((name) => figures[name].isFree);

  function spin(some, duration, delay = 0) {
    const { figure, turn } = some;
    const mine = {};
    some.spun = mine;
    return stage.tween(duration, (part) => { if (some.spun === mine) figure.rotation.z = turn + part * TAU; }, { delay });
  }
  let raised;
  function rise(name) {
    if (name === raised) return;
    if (raised && figures[raised].isFree) stage.hop(figures[raised].figure, figures[raised].home, { duration: 180, arc: 0 });
    raised = name;
    if (!name) return;
    const some = figures[name];
    stage.hop(some.figure, some.home.map((value, axis) => value + up[axis] * RISE), { duration: 180, arc: 0 });
    spin(some, 900);
  }
  const travel = (some, { at, turn, size, tilt }, duration) => {
    const { figure } = some;
    some.spun = undefined;
    const from = { turn: figure.rotation.z % TAU, size: figure.scale.x, tilt: figure.rotation.x };
    return Promise.all([
      stage.hop(figure, at, { duration, arc: 1.5 }),
      stage.tween(duration, (part) => {
        figure.rotation.set(from.tilt + (tilt - from.tilt) * part, 0, from.turn + (turn - from.turn) * part);
        figure.scale.setScalar(from.size + (size - from.size) * part);
      }),
    ]);
  };

  return {
    free,
    rise,
    show: () => Promise.all(NAMES.map((name, i) => {
      const some = figures[name];
      return stage.tween(320, (part) => { if (some.isFree) some.figure.scale.setScalar(Math.max(0.001, some.big * part)); }, { delay: i * 34, ease: (part) => 1 - (1 - part) ** 3 });
    })),
    options: () => free().map((name) => {
      const [x, y, z] = figures[name].home;
      return {
        id: name, x, y: y + 0.3, z: z + 0.3, r: 1.2, label: FIGURES[name].name,
      };
    }),
    dress(next) {
      if (next === now) return;
      now = next;
      free().forEach((name, i) => {
        const some = figures[name];
        spin(some, 420, i * 26);
        stage.tween(150, () => {}, { delay: i * 26 }).then(() => { if (some.isFree) some.figure.userData.dress(now); });
      });
    },
    async take(name, { at, turn }, owner) {
      const some = figures[name];
      rise();
      some.isFree = false;
      some.figure.userData.dress(now);
      some.tag.set(owner);
      some.tag.element.classList.add('is-purse', `is-${now}`);
      some.coat = now;
      await travel(some, {
        at, turn, size: BIG * sizeOf(name), tilt: 0,
      }, 620);
      return some.figure;
    },
    async back(name) {
      const some = figures[name];
      some.tag.set(FIGURES[name].name);
      some.tag.element.classList.remove('is-purse', `is-${some.coat}`);
      await travel(some, {
        at: some.home, turn: some.turn, size: some.big, tilt: -lean,
      }, 440);
      some.isFree = true;
      some.figure.userData.dress(now);
    },
    async close() {
      Object.values(figures).forEach(({ tag }) => stage.untag(tag));
      free().forEach((name) => root.add(figures[name].figure));
      await stage.tween(460, (part) => { root.position.set(0, -17 * part, 0.6 * part); }, { ease: (part) => part * part });
      stage.release(root);
    },
  };
}
