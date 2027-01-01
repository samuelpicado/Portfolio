import {
  ball, joined, lathe, rounded, slab, THREE,
} from '../base/table-set.js';
import { FLEET } from './rules-fleet.js';

const box = (long, wide, tall, [x, y, z]) => [new THREE.BoxGeometry(long, wide, tall), [x, y, z + tall / 2]];
const block = (long, wide, tall, [x, y, z], radius = 0.06) => [slab(rounded(long, wide, radius), tall - 0.04, 0.02, { segments: 3, curve: 9 }), [x, y, z + tall / 2]];
const post = (radius, tall, [x, y, z], top = radius) => [lathe([[0, 0], [radius, 0], [top, tall], [0, tall]], { segments: 26, bevel: 0.008 }), [x, y, z]];

function outline(long, wide) {
  const [a, b] = [long / 2, wide / 2];
  const nose = wide * 0.95;
  const round = Math.min(0.15, wide * 0.3);
  const shape = new THREE.Shape();
  shape.moveTo(-a + round, -b);
  shape.lineTo(a - nose, -b);
  shape.quadraticCurveTo(a - nose * 0.32, -b * 0.92, a, 0);
  shape.quadraticCurveTo(a - nose * 0.32, b * 0.92, a - nose, b);
  shape.lineTo(-a + round, b);
  shape.quadraticCurveTo(-a, b, -a, b - round);
  shape.lineTo(-a, -b + round);
  shape.quadraticCurveTo(-a, -b, -a + round, -b);
  return shape;
}

function hull(long, wide, tall) {
  const geometry = slab(outline(long, wide), tall - 0.05, 0.025, { segments: 3, curve: 24 });
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    if (position.getZ(i) > 0) continue;
    position.setX(i, position.getX(i) * 0.95 - 0.03);
    position.setY(i, position.getY(i) * 0.78);
  }
  geometry.computeVertexNormals();
  return [geometry, [0, 0, tall / 2 - 0.04]];
}
const belt = (long, wide, at) => [slab(outline(long, wide), 0.018, 0.008, { segments: 1, curve: 24 }), [0, 0, at]];

function turret(x, z, way = 1) {
  const barrels = [-0.055, 0.055].map((y) => [new THREE.CylinderGeometry(0.02, 0.024, 0.34, 18).rotateZ(Math.PI / 2), [x + way * 0.26, y, z + 0.09]]);
  return { base: [block(0.27, 0.27, 0.15, [x, 0, z], 0.09)], barrels };
}

const MODELS = [
  (kit) => {
    const tower = [1.02, 0.3];
    const planes = [[-1.7, -0.2], [-1.18, 0.2], [-0.66, -0.2], [1.74, -0.12]].map(([x, y]) => [kit.heartShape(0.3, 0.42).rotateZ(-Math.PI / 2), [x, y, 0.45]]);
    return {
      main: [hull(4.66, 0.74, 0.34), block(0.62, 0.2, 0.26, [...tower, 0.38], 0.05), block(0.36, 0.16, 0.16, [tower[0] - 0.04, tower[1], 0.62], 0.04)],
      dark: [[slab(rounded(4.72, 0.92, 0.2), 0.05, 0.015, { segments: 3, curve: 14 }), [0, 0, 0.35]]],
      light: [...Array.from({ length: 9 }, (_, i) => box(0.26, 0.026, 0.006, [-1.98 + i * 0.46, 0, 0.392])), box(4.2, 0.016, 0.006, [0, -0.38, 0.392]), box(0.024, 0.6, 0.006, [2.06, 0, 0.392]), box(0.024, 0.6, 0.006, [-2.16, 0, 0.392])],
      trim: [...planes, post(0.016, 0.34, [tower[0] - 0.1, tower[1], 0.76]), post(0.07, 0.03, [tower[0] - 0.1, tower[1], 1.0]), belt(4.7, 0.78, 0.05)],
      glow: [box(0.5, 0.012, 0.05, [tower[0], tower[1] - 0.104, 0.52]), box(0.28, 0.012, 0.045, [tower[0] - 0.04, tower[1] - 0.084, 0.68])],
    };
  },
  () => {
    const guns = [turret(1.02, 0.31), turret(0.62, 0.42), turret(-1.28, 0.31, -1)];
    return {
      main: [hull(3.72, 0.76, 0.32), ...guns.flatMap(({ base }) => base), block(0.42, 0.3, 0.17, [0.12, 0, 0.66])],
      light: [[slab(outline(3.56, 0.62), 0.02, 0.008, { segments: 1, curve: 24 }), [0, 0, 0.3]], block(1.34, 0.46, 0.2, [-0.12, 0, 0.3]), block(0.72, 0.36, 0.18, [0.06, 0, 0.49])],
      trim: [...guns.flatMap(({ barrels }) => barrels), post(0.09, 0.32, [-0.34, 0, 0.5], 0.08), post(0.085, 0.27, [-0.6, 0, 0.5], 0.075), post(0.014, 0.4, [0.1, 0, 0.82]), box(0.02, 0.26, 0.018, [0.1, 0, 1.06]), belt(3.77, 0.81, 0.05)],
      dark: [post(0.066, 0.02, [-0.34, 0, 0.815]), post(0.06, 0.02, [-0.6, 0, 0.765]), block(0.3, 0.3, 0.12, [0.62, 0, 0.31], 0.1)],
      glow: [box(0.02, 0.24, 0.045, [0.34, 0, 0.73]), ...[-1, 1].map((side) => box(0.52, 0.012, 0.04, [0.06, side * 0.183, 0.57]))],
    };
  },
  (kit) => ({
    main: [hull(2.76, 0.78, 0.3), post(0.13, 0.3, [-0.5, 0, 0.75], 0.11), post(0.13, 0.3, [-0.16, 0, 0.75], 0.11), [kit.heartShape(0.3, 0.5), [0.42, 0, 0.8]]],
    light: [[slab(outline(2.64, 0.66), 0.02, 0.008, { segments: 1, curve: 24 }), [0, 0, 0.285]], block(1.96, 0.6, 0.19, [-0.2, 0, 0.28], 0.14), block(1.66, 0.5, 0.17, [-0.22, 0, 0.46], 0.13), block(1.3, 0.4, 0.14, [-0.24, 0, 0.62], 0.12)],
    trim: [post(0.136, 0.045, [-0.5, 0, 0.93], 0.134), post(0.136, 0.045, [-0.16, 0, 0.93], 0.134), belt(2.81, 0.83, 0.05), post(0.012, 0.24, [1.04, 0, 0.3])],
    dark: [post(0.095, 0.02, [-0.5, 0, 1.04]), post(0.095, 0.02, [-0.16, 0, 1.04])],
    glow: [-1, 1].flatMap((side) => [...Array.from({ length: 8 }, (_, i) => box(0.11, 0.012, 0.055, [-0.98 + i * 0.21, side * 0.303, 0.35])), ...Array.from({ length: 6 }, (_, i) => box(0.1, 0.012, 0.05, [-0.82 + i * 0.22, side * 0.253, 0.52]))]),
  }),
  (kit) => ({
    main: [[new THREE.CapsuleGeometry(0.27, 2.02, 18, 44).rotateZ(Math.PI / 2), [0, 0, 0.13]], block(0.62, 0.22, 0.3, [0.22, 0, 0.32], 0.1), block(0.14, 0.72, 0.05, [-0.98, 0, 0.13], 0.02), block(0.16, 0.56, 0.05, [0.2, 0, 0.46], 0.02)],
    light: [[slab(rounded(1.9, 0.16, 0.07), 0.03, 0.01, { segments: 2, curve: 10 }), [-0.02, 0, 0.395]], [kit.heartShape(0.2, 0.4), [0.22, 0, 0.64]]],
    trim: [post(0.018, 0.34, [0.36, 0, 0.6]), [new THREE.CylinderGeometry(0.022, 0.022, 0.1, 16).rotateZ(Math.PI / 2), [0.395, 0, 0.94]], post(0.012, 0.22, [0.06, 0, 0.6]), [new THREE.TorusGeometry(0.275, 0.014, 10, 56).rotateY(Math.PI / 2), [0.86, 0, 0.13]], [new THREE.TorusGeometry(0.275, 0.014, 10, 56).rotateY(Math.PI / 2), [-0.76, 0, 0.13]], ...[0, 1, 2].map((i) => [new THREE.BoxGeometry(0.03, 0.09, 0.34).rotateX((i * Math.PI) / 3), [-1.31, 0, 0.15]])],
    dark: [ball(0.075, [-1.31, 0, 0.15], 20)].map((geometry) => [geometry, undefined]),
    glow: [-1, 1].flatMap((side) => Array.from({ length: 5 }, (_, i) => [ball(0.036, [0, 0, 0], 14), [-0.5 + i * 0.27, side * 0.245, 0.24]])),
  }),
  (kit) => ({
    main: [hull(1.78, 0.68, 0.3), [kit.heartShape(0.28, 0.3).rotateX(Math.PI / 2), [-0.6, 0, 0.82]]],
    light: [[slab(outline(1.66, 0.56), 0.02, 0.008, { segments: 1, curve: 24 }), [0, 0, 0.285]], block(0.5, 0.42, 0.13, [0.12, 0, 0.28], 0.08), box(0.3, 0.05, 0.012, [0.52, 0, 0.3])],
    trim: [post(0.013, 0.46, [-0.6, 0.02, 0.3]), belt(1.83, 0.73, 0.05), [new THREE.TorusGeometry(0.065, 0.013, 10, 32).rotateY(Math.PI / 2 - 0.5), [0.0, 0.1, 0.48]]],
    dark: [block(0.14, 0.4, 0.12, [-0.22, 0, 0.29], 0.04), block(0.06, 0.4, 0.2, [-0.3, 0, 0.3], 0.025), block(0.2, 0.26, 0.14, [-0.72, 0, 0.28], 0.05)],
    glow: [[new THREE.BoxGeometry(0.03, 0.4, 0.2).rotateY(-0.55), [0.25, 0, 0.47]]],
  }),
];

export function badge(own) {
  const long = FLEET[own] * 0.24;
  const shape = outline(long, 0.24);
  const ring = outline(long, 0.24);
  ring.holes.push(new THREE.Path(outline(long - 0.1, 0.15).getPoints(12)));
  return { long, whole: new THREE.ShapeGeometry(shape, 12), hollow: new THREE.ShapeGeometry(ring, 12) };
}

const shipOf = (stage, own) => stage.model(`ship-${own}`, () => Object.entries(MODELS[own](stage.kit)).map(([name, pieces]) => [name, joined(pieces)]));
export const shipPieces = (stage) => MODELS.map((_, own) => () => shipOf(stage, own));

export function createYard(stage) {
  const { coats } = stage;
  const glow = stage.keep(new THREE.MeshLambertMaterial({ color: '#bfe6ff', emissive: '#4a7fc0', emissiveIntensity: 0.35 }));
  const foam = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, depthWrite: false }));
  return function build(own, coat) {
    const parts = shipOf(stage, own);
    const root = new THREE.Group();
    const skins = {
      main: coats[coat], light: coats.ivory, dark: coat === 'gold' ? coats.plum : coats.deep, trim: coat === 'gold' ? coats.chrome : coats.gold, glow,
    };
    parts.forEach(([name, geometry]) => stage.add(geometry, skins[name], { parent: root }));
    const isSub = own === 3;
    const long = FLEET[own] - (isSub ? 0.36 : 0.2);
    const wash = stage.add(new THREE.ShapeGeometry(isSub ? rounded(long, 0.68, 0.33) : outline(long + 0.06, own ? 0.92 : 0.96), 24), foam, { parent: root, at: [0, 0, 0.012], casts: false, gets: false, order: 1 });
    root.userData.wash = wash;
    return root;
  };
}
