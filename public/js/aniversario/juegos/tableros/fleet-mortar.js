import {
  ball, joined, lathe, ringPart, slab, TAU, THREE,
} from '../base/table-set.js';
import { FULL, RIM } from './fleet-sea.js';
import { SIDE } from './rules-fleet.js';

const REACH = 0.8;
const FLOOR = 0.2;
const PIVOT = 0.4;
const MUZZLE = 0.66;
const LEAST = 0.76;
const MOST = 1.2;
const STONES = 11;
const LARGE = 1.22;
const HEAVY = 1.5;

export const CORNER = SIDE / 2 + (REACH * LARGE) / Math.SQRT2 - 0.01;
export const SPAN = CORNER + REACH * LARGE;

const around = (count, make) => Array.from({ length: count }, (_, i) => make((i / count) * TAU, i)).flat();
const box = (long, wide, tall, at, turn = 0) => [new THREE.BoxGeometry(long, wide, tall).rotateZ(turn), at];

function stones(inner, outer, count, shift, depth, at, skip = 1) {
  const step = TAU / count;
  return Array.from({ length: Math.ceil(count / skip) }, (_, i) => [ringPart(inner, outer, (i * skip + shift) * step + 0.022, (i * skip + shift + 1) * step - 0.022, depth, at), undefined]);
}

function cheek() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.4, 0);
  shape.lineTo(0.36, 0);
  shape.quadraticCurveTo(0.41, 0.02, 0.39, 0.1);
  shape.quadraticCurveTo(0.24, 0.14, 0.16, 0.3);
  shape.absarc(0, 0.33, 0.145, 0, Math.PI, false);
  shape.quadraticCurveTo(-0.17, 0.18, -0.28, 0.16);
  shape.quadraticCurveTo(-0.42, 0.14, -0.43, 0.06);
  shape.quadraticCurveTo(-0.43, 0, -0.4, 0);
  return slab(shape, 0.07, 0.016, { segments: 3, curve: 8 }).rotateX(Math.PI / 2);
}

const MODEL = {
  stone: () => joined([
    [lathe([[0, -0.7], [0.72, -0.7], [0.72, FLOOR - 0.03], [0, FLOOR - 0.03]], { segments: 56, bevel: 0 }), undefined],
    ...stones(0.5, REACH, STONES, 0, 0.3, -0.35),
    ...stones(0.5, REACH, STONES, 0.5, 0.3, 0.0),
    ...stones(0.585, REACH - 0.02, STONES * 2, 0.2, 0.17, 0.25, 2),
  ]),
  wood: () => joined([
    [lathe([[0, 0], [0.585, 0], [0.585, 0.02], [0, 0.02]], { segments: 48, bevel: 0.006 }), [0, 0, FLOOR - 0.02]],
  ]),
  track: () => joined([
    [lathe([[0.445, 0], [0.5, 0], [0.5, 0.022], [0.445, 0.022]], { segments: 56, bevel: 0.006 }), [0, 0, FLOOR]],
    ...[0, 1, 2].map((i) => [ball(0.07, [0, 0, 0], 20), [Math.cos(2.5 + i * 0.28) * 0.512, Math.sin(2.5 + i * 0.28) * 0.512, FLOOR + 0.088]]),
  ]),
  cradle: () => joined([
    [lathe([[0, 0], [0.43, 0], [0.43, 0.06], [0.4, 0.075], [0, 0.075]], { segments: 48, bevel: 0.01 }), undefined],
    ...[-1, 1].map((side) => [cheek(), [0, side * 0.325, 0.07]]),
    box(0.09, 0.58, 0.08, [-0.31, 0, 0.115]),
    box(0.09, 0.58, 0.07, [0.3, 0, 0.11]),
  ]),
  straps: () => joined([
    ...[-1, 1].flatMap((side) => [
      [new THREE.TorusGeometry(0.15, 0.02, 10, 32, Math.PI).rotateX(Math.PI / 2), [0, side * 0.325, PIVOT]],
      [new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24), [0, side * 0.385, PIVOT]],
      ...[-0.33, -0.2, 0.2, 0.32].map((x) => [ball(0.02, [0, 0, 0], 10), [x, side * 0.368, 0.1]]),
    ]),
    ...around(10, (angle) => [[ball(0.014, [0, 0, 0], 8), [Math.cos(angle) * 0.37, Math.sin(angle) * 0.37, 0.078]]]),
  ]),
  iron: () => joined([
    [lathe([
      [0, -0.36], [0.05, -0.35], [0.065, -0.31], [0.04, -0.275], [0.14, -0.25], [0.222, -0.18], [0.262, -0.07], [0.27, 0.06], [0.262, 0.2], [0.24, 0.38], [0.238, 0.48], [0.265, 0.55], [0.3, 0.59], [0.3, MUZZLE], [0.205, MUZZLE], [0.19, MUZZLE - 0.03], [0.186, 0.24],
    ], { segments: 56, bevel: 0.02 }), undefined],
    [new THREE.CylinderGeometry(0.062, 0.062, 0.72, 22), undefined],
  ]),
  brass: () => joined([
    [lathe([[0.26, -0.1], [0.288, -0.09], [0.288, -0.045], [0.26, -0.035]], { segments: 48, bevel: 0.008 }), undefined],
    [lathe([[0.238, 0.4], [0.27, 0.41], [0.27, 0.45], [0.238, 0.46]], { segments: 48, bevel: 0.008 }), undefined],
    [lathe([[0.29, 0.605], [0.314, 0.612], [0.314, 0.64], [0.29, 0.647]], { segments: 48, bevel: 0.006 }), undefined],
    [new THREE.CylinderGeometry(0.018, 0.024, 0.05, 14).rotateZ(Math.PI / 2), [-0.272, 0, 0.0]],
  ]),
  band: () => joined([[lathe([[0.25, 0.1], [0.277, 0.105], [0.27, 0.265], [0.245, 0.27]], { segments: 48, bevel: 0.008 }), undefined]]),
  bore: () => lathe([[0.188, MUZZLE - 0.1], [0.186, 0.24], [0, 0.24]], { segments: 40, bevel: 0 }),
};

export const mortarPieces = (stage) => Object.entries(MODEL).map(([name, make]) => () => stage.model(`mortar-${name}`, make));

export function createMortar(stage, parent, coat) {
  const { kit, coats } = stage;
  const geometryOf = (name) => stage.model(`mortar-${name}`, MODEL[name]);
  const paint = (color, options) => stage.keep(kit.shiny({
    color, roughness: 0.8, clearcoat: 0, envMapIntensity: 0.12, specularIntensity: 0.2, ...options,
  }));
  const [stone, wood, oak] = [paint('#cfc5b4', { roughness: 0.94 }), paint('#a9774a'), paint('#8a5631', { roughness: 0.66 })];
  const iron = paint('#3d4657', { roughness: 0.42, envMapIntensity: 0.5, clearcoat: 0.25, specularIntensity: 0.6 });
  const [root, turn, sled, barrel] = [0, 0, 0, 0].map(() => new THREE.Group());
  root.add(turn);
  turn.position.z = FLOOR + 0.022;
  turn.add(sled);
  sled.add(barrel);
  barrel.position.z = PIVOT;
  const put = (name, material, place) => stage.add(geometryOf(name), material, { parent: place });
  put('stone', stone, root);
  put('wood', wood, root);
  put('track', iron, root);
  put('cradle', oak, sled);
  put('straps', iron, sled);
  put('iron', iron, barrel);
  put('brass', coats.gold, barrel);
  put('band', coats[coat], barrel);
  put('bore', coats.deep, barrel);
  const badge = stage.add(kit.heartShape(0.17, 0.3), coats[coat], { parent: barrel });
  badge.position.set(-0.232, 0, 0.5);
  badge.rotation.set(0, -Math.PI / 2, 0);
  badge.rotateZ(-Math.PI / 2);
  parent.add(root);

  const pose = { yaw: 0, lift: 1, kick: 0 };
  let token;
  function show() {
    turn.rotation.z = pose.yaw;
    barrel.rotation.y = Math.PI / 2 - pose.lift;
    const back = pose.kick * 0.17;
    barrel.position.set(-Math.cos(pose.lift) * back, 0, PIVOT - Math.sin(pose.lift) * back * 0.55);
    sled.position.x = -pose.kick * 0.045;
  }
  const spot = new THREE.Vector3();
  const reading = new THREE.Matrix4();
  function aimOf({ x, y }) {
    const { position, scale } = parent;
    const [left, up] = [x - position.x - root.position.x * scale.x, y - position.y - root.position.y * scale.x];
    const way = Math.hypot(left, up);
    const part = Math.min(1, Math.max(0, (way - 5) / 15));
    return { yaw: Math.atan2(up, left), lift: MOST + (LEAST - MOST) * part, way };
  }
  return {
    root,
    liftOf: (goal) => aimOf(goal).lift,
    stand(at, scale) {
      root.position.set(...at, 0);
      root.scale.setScalar(scale);
    },
    aim(goal, duration = 220) {
      const { yaw, lift } = aimOf(goal);
      const from = { ...pose };
      const round = Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
      const own = token = {};
      if (!duration || stage.isStill || Math.abs(round) + Math.abs(lift - from.lift) < 0.004) {
        Object.assign(pose, { yaw, lift });
        show();
        stage.stir();
        return Promise.resolve();
      }
      return stage.tween(duration, (part) => {
        if (token !== own) return;
        pose.yaw = from.yaw + round * part;
        pose.lift = from.lift + (lift - from.lift) * part;
        show();
      });
    },
    recoil() {
      if (stage.isStill) return undefined;
      return stage.tween(560, (_, time) => {
        pose.kick = time < 0.1 ? time / 0.1 : Math.exp(-(time - 0.1) * 5.4) * Math.cos((time - 0.1) * 9) * (1 - time);
        show();
      }, { ease: (part) => part });
    },
    muzzle() {
      reading.identity();
      [parent, root, turn, sled, barrel].forEach((some) => {
        some.updateMatrix();
        reading.multiply(some.matrix);
      });
      spot.set(0, 0, MUZZLE).applyMatrix4(reading);
      return { x: spot.x, y: spot.y, z: spot.z, scale: parent.scale.x * root.scale.x };
    },
  };
}

export const mortarPlace = (sea, { isUpright, isTarget }) => {
  if (!isUpright) return { at: [(sea ? 1 : -1) * CORNER, CORNER], scale: LARGE };
  return isTarget ? { at: [CORNER, CORNER], scale: LARGE } : { at: [-(FULL / 2 + REACH * HEAVY - 0.1), FULL / 2 - RIM - 1.6], scale: HEAVY };
};
