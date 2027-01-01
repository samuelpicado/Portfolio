import { FINE } from '../../comun/sharpness.js';
import {
  band, lipOf, paintSeats, paintWood, stadium, trough,
} from './table-carve.js';
import {
  flat, joined, rounded, slab, THREE,
} from './table-set.js';
import { blank } from './table-stage.js';

const [WIDE, TALL] = [10.96, 8.92];
const [AWAY, RADIUS, DEEP, EDGE] = [4.72, 0.47, 0.42, 0.07];
const SIDES = [-1, 1];
export const RACKED = { size: [WIDE + 0.24, TALL + 0.5, 0.5], thick: 0.56, span: [WIDE, TALL] };

const GUTTER = Array.from({ length: 21 }, (_, i) => {
  const away = (1 - (1 - i / 20) ** 1.8) * RADIUS;
  return [away, -DEEP * Math.sqrt(1 - (away / RADIUS) ** 2.6)];
});

export function rackedBoard(name, { long, seed = 47 }) {
  function carved(wide, tall, grow, hasRoom) {
    const shape = rounded(wide, tall, 0.5);
    SIDES.forEach((side) => shape.holes.push(stadium(side * AWAY, 0, RADIUS + grow, long)));
    if (hasRoom) shape.holes.push(rounded(8.02, 8.02, 0.08, THREE.Path));
    return shape;
  }
  const rackOf = (profile, sides, segments) => joined(sides.map((side) => [trough(profile, long, segments), [side * AWAY, 0, EDGE]]));
  const parts = {
    body: () => flat(slab(carved(WIDE, TALL, 0), 0.34, 0.05, { segments: 6, curve: 32 })),
    frame: () => flat(slab(carved(WIDE - 0.02, TALL - 0.02, 0.01, true), 0.05, 0.03, { segments: 5, curve: 32, size: [WIDE, TALL] })),
    under: () => slab(rounded(WIDE - 0.02, TALL - 0.02, 0.5), 0.1, 0.03, { segments: 3, curve: 32 }),
    gutters: () => rackOf(GUTTER, SIDES, 64),
    lipNear: () => rackOf(lipOf(RADIUS, 0.06), [-1], 80),
    lipFar: () => rackOf(lipOf(RADIUS, 0.06), [1], 80),
    belt: () => band(WIDE + 0.03, TALL + 0.03, 0.515, 0.08, 0.045),
    inlay: () => band(WIDE - 0.24, TALL - 0.24, 0.4, 0.04, 0.03),
    border: () => band(8.16, 8.16, 0.12, 0.055, 0.03),
  };
  const modelOf = (stage, part) => stage.model(`${name}-${part}`, parts[part]);
  const paintFrame = () => blank(FINE, Math.round((FINE * TALL) / WIDE), (brush) => {
    const board = { wide: WIDE, tall: TALL };
    paintWood(brush, { ...board, seed, knots: [[-2.4, 4.3, 0.4], [3.3, -4.25, 0.36]] });
    paintSeats(brush, board, SIDES.map((side) => [side * AWAY, 0, RADIUS + 0.05, long]));
  });

  return {
    pieces: (stage) => Object.keys(parts).map((part) => () => modelOf(stage, part)),

    create(stage, { coats, near = 0, isUpright }) {
      const all = stage.coats;
      const parent = new THREE.Group();
      parent.rotation.z = isUpright ? Math.PI / 2 : 0;
      stage.world.add(parent);
      const wood = stage.keep(stage.kit.shiny({
        map: stage.painting(`${name}-frame`, paintFrame), color: '#ffffff', roughness: 0.78, envMapIntensity: 0.05, clearcoat: 0, specularIntensity: 0.16,
      }));
      const inside = stage.keep(new THREE.MeshLambertMaterial({ color: '#7d3270' }));
      const still = { parent, casts: false };
      const model = (part) => modelOf(stage, part);
      stage.add(model('body'), all.plum, { at: [0, 0, -0.24], parent });
      stage.add(model('frame'), wood, { at: [0, 0, EDGE - 0.055], parent });
      stage.add(model('under'), all.deep, { at: [0, 0, -0.48], parent });
      stage.add(model('gutters'), inside, still);
      ['lipNear', 'lipFar'].forEach((part, i) => stage.add(model(part), all[coats[near ? 1 - i : i]], still));
      stage.add(model('belt'), all.chrome, { at: [0, 0, -0.38], parent });
      stage.add(model('inlay'), all.gold, { ...still, at: [0, 0, EDGE - 0.014] });
      stage.add(model('border'), all.gold, { ...still, at: [0, 0, EDGE - 0.012] });

      const onTable = ([x, y, z]) => (isUpright ? [-y, x, z] : [x, y, z]);
      const wayOf = (side) => (side === near ? -1 : 1);
      const up = new THREE.Vector3(0, 0, 1);
      return {
        stall: (side, i, step) => onTable([wayOf(side) * AWAY, -long - 0.1 + i * step, EDGE + 0.01]),
        tagAt: (side, away = 3.9) => onTable([wayOf(side) * AWAY, wayOf(side) * away, EDGE + 0.02]),
        stand(isBack) {
          const along = new THREE.Vector3(...onTable([0, 1, 0]));
          return new THREE.Quaternion().setFromUnitVectors(up, isBack ? along : along.negate()).multiply(new THREE.Quaternion().setFromAxisAngle(up, isUpright ? 0 : Math.PI));
        },
      };
    },
  };
}

export function fly(stage, piece, to, turn, { duration = 420, arc = 1, delay = 0, hurry = 1 } = {}) {
  const [now, goal] = [{}, new THREE.Vector3(...to)];
  const [from, lean] = [piece.position.clone(), piece.quaternion.clone()];
  Object.assign(piece.userData, { hop: now, turn: now, home: [...to] });
  return stage.tween(duration, (part) => {
    if (piece.userData.turn === now) piece.quaternion.slerpQuaternions(lean, turn, Math.min(1, part * hurry));
    if (piece.userData.hop !== now) return;
    piece.position.lerpVectors(from, goal, part);
    piece.position.z += Math.sin(part * Math.PI) * arc;
  }, { delay });
}

const SOFTER = { chrome: { color: '#d9d1df', roughness: 0.3, envMapIntensity: 0.95 }, gold: { color: '#f4c05e', roughness: 0.28 }, rose: {} };
export function tonedCoat(stage, name) {
  const from = stage.coats[name];
  const coat = stage.keep(from.clone());
  const { color, ...rest } = SOFTER[name];
  Object.assign(coat, { onBeforeCompile: from.onBeforeCompile, customProgramCacheKey: from.customProgramCacheKey, vertexColors: true, ...rest });
  if (color) coat.color.set(color);
  return coat;
}
export function toned(geometry, toneOf) {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    colors.fill(toneOf(Math.hypot(x, y), z), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}
