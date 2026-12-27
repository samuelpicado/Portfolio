import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord, rounded, slab } from '../../lobby/lobby-kit.js';
import { assemble, pleated } from '../map-land.js';

const EYE = '#2b1230';
const RED = '#d5156c';
const FELT = { body: '#3fb0a4', belly: '#8fdccb', skin: '#ffe0c4', boot: '#6b3a63', cheek: '#ff9db4' };
const PAPER = { body: '#8a78ea', light: '#efeaff', pale: '#cfc4ff', deep: '#6a57cf', line: '#a9c8f5', foot: '#5b47bd', cheek: '#ff9fc9' };

const ball = (radius, wide = 18, tall = 14) => new THREE.SphereGeometry(radius, wide, tall);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const lathe = (points, sides = 26) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(0.0005, x), y)), sides);

function halfHeart(side, size) {
  const shape = new THREE.Shape();
  const many = 22;
  for (let i = 0; i <= many; i += 1) {
    const turn = (i / many) * Math.PI;
    const x = 16 * Math.sin(turn) ** 3;
    const y = 13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn);
    shape[i ? 'lineTo' : 'moveTo']((x * side * size) / 32, (y * size) / 32);
  }
  [-0.3, -0.12, 0.04].forEach((y, i) => shape.lineTo((i % 2 ? -0.07 : 0.07) * size, y * size));
  return new THREE.ExtrudeGeometry(shape, { depth: size * 0.16, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.035, bevelSegments: 2 });
}

function face([x, y, z], { size, cheek, out, brow, bend }) {
  const half = (wide) => {
    const shape = new THREE.Shape();
    shape.moveTo(-wide, 0);
    shape.lineTo(wide, 0);
    shape.absarc(0, 0, wide, 0, -Math.PI, true);
    return new THREE.ExtrudeGeometry(shape, { depth: size * 0.12, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.05, bevelSegments: 1, curveSegments: 10 });
  };
  const tilt = [bend, 0, 0];
  return {
    eyes: assemble([-1, 1].flatMap((side) => [
      [ball(size, 14, 12), EYE, [side * x, 0, z], [], [0.82, 1.12, 0.5]],
      [ball(size * 0.3, 8, 6), '#ffffff', [side * x + size * 0.26, size * 0.42, z + size * 0.42]],
      [ball(size * 0.15, 6, 5), '#ffffff', [side * x - size * 0.24, -size * 0.34, z + size * 0.44]],
    ])),
    glad: assemble([-1, 1].map((side) => [new THREE.TorusGeometry(size * 0.82, size * 0.24, 6, 16, Math.PI * 0.84), EYE, [side * x, -size * 0.36, z + size * 0.2], [0, 0, Math.PI * 0.08]])),
    brows: [-1, 1].map((side) => [assemble([[new THREE.CapsuleGeometry(size * 0.16, size * 0.78, 3, 7), brow, [], [0, side * 0.3, Math.PI / 2 - side * 0.16]]]), [side * x * 1.06, y + size * 1.86, z - out * 0.3]]),
    lip: [0, y - size * 1.15, z + size * 0.12],
    mouths: {
      smile: assemble([[new THREE.TorusGeometry(size * 0.62, size * 0.13, 6, 12, Math.PI * 0.86), '#a8324f', [], [0, 0, Math.PI * 1.07]]]),
      flat: assemble([[new THREE.CapsuleGeometry(size * 0.12, size * 0.62, 3, 7), '#a8324f', [0, -size * 0.2, size * 0.04], [0, 0, Math.PI / 2]]]),
      laugh: assemble([
        [half(size * 0.74), '#8e1f3f', [0, size * 0.12, 0], tilt], [half(size * 0.42), '#ff8fa8', [0, -size * 0.2, size * 0.1], tilt], [box(size * 1.14, size * 0.18, size * 0.1), '#ffffff', [0, size * 0.03, size * 0.16], tilt],
      ]),
      oh: assemble([[ball(size * 0.5, 14, 10), '#8e1f3f', [0, -size * 0.2, 0], [], [0.86, 1.12, 0.4]], [ball(size * 0.26, 10, 8), '#ff8fa8', [0, -size * 0.46, size * 0.12], [], [1.1, 0.7, 0.5]]]),
    },
    skin: [      ...[-1, 1].map((side) => [ball(size * 0.92, 12, 8), cheek, [side * (x + size * 1.5), y - size * 1.5, z - out], [0, side * 0.42, 0], [1, 0.62, 0.3]]),
    ],
  };
}

function figure(parts, ink) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const body = new THREE.Group();
  body.rotation.order = 'YXZ';
  root.add(body);
  const add = (parent, geometry, material = ink) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const joint = (parent, [x, y, z], pieces) => {
    const own = new THREE.Group();
    own.rotation.order = 'YXZ';
    own.position.set(x, y, z);
    parent.add(own);
    if (pieces) add(own, assemble(pieces));
    return own;
  };
  add(body, assemble(parts.trunk));
  const head = joint(body, parts.neck, parts.head);
  const eyes = add(head, parts.eyes);
  eyes.position.y = parts.eyeline;
  const { look, seat: [dx, dy, dz] } = parts;
  const trait = (geometry, [x, y, z]) => {
    const mesh = add(head, geometry);
    mesh.castShadow = false;
    mesh.position.set(x + dx, y + dy, z + dz);
    return mesh;
  };
  const glad = add(head, look.glad);
  glad.position.y = parts.eyeline;
  glad.visible = false;
  const brows = look.brows.map(([geometry, spot]) => trait(geometry, spot));
  const mouths = Object.fromEntries(Object.entries(look.mouths).map(([name, geometry]) => [name, trait(geometry, look.lip)]));
  const arms = [-1, 1].map((side) => joint(body, [side * parts.shoulder[0], parts.shoulder[1], parts.shoulder[2]], parts.arm(side)));
  const legs = [-1, 1].map((side) => joint(body, [side * parts.hip[0], parts.hip[1], 0], parts.leg(side)));
  return { root, body, head, eyes, glad, brows, browline: brows[0].position.y, mouths, arms, legs, add, joint };
}

function dimples(kit) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [512, 160];
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 512, 160);
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 17; i += 1) {
      const [x, y] = [((i + (row % 2) / 2) * 512) / 16, 34 + row * 25];
      const shade = context.createRadialGradient(x, y, 0, x, y, 11);
      shade.addColorStop(0, '#000');
      shade.addColorStop(0.7, '#555');
      shade.addColorStop(1, 'rgba(255, 255, 255, 0)');
      context.fillStyle = shade;
      context.fillRect(x - 13, y - 13, 26, 26);
    }
  }
  const map = kit.toTexture(canvas, false);
  map.wrapS = THREE.RepeatWrapping;
  return map;
}

function thimble() {
  const geometry = lathe([[0.2, 0], [0.208, 0.01], [0.205, 0.024], [0.193, 0.03], [0.186, 0.044], [0.166, 0.18], [0.155, 0.222], [0.124, 0.246], [0, 0.254]], 40);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, position.getY(i) / 0.254);
  return geometry;
}

export function createDedal(kit, ink, lacquer) {
  const look = face([0.078, 0, 0.176], { size: 0.036, cheek: FELT.cheek, out: 0.034, brow: '#8a4a34', bend: 0.26 });
  const own = figure({
    trunk: [
      [lathe([[0, 0.2], [0.12, 0.205], [0.172, 0.265], [0.186, 0.34], [0.172, 0.43], [0.135, 0.53], [0.1, 0.59], [0, 0.6]]), FELT.body],
      [ball(0.15, 24, 18), FELT.belly, [0, 0.345, 0.071], [], [0.78, 0.86, 0.84]],
      ...Array.from({ length: 5 }, (_, i) => [box(0.034, 0.008, 0.012), '#ffffff', [0, 0.262 + i * 0.042, 0.197 - Math.abs(i - 2) ** 2 * 0.0055], [0, 0, i % 2 ? 0.34 : -0.34]]),
      [new THREE.TorusGeometry(0.128, 0.042, 9, 26), RED, [0, 0.575, 0.004], [Math.PI / 2, 0, 0], [1, 1, 0.92]],
      [ball(0.05, 12, 10), '#a60c50', [0.105, 0.555, 0.085], [], [1, 0.9, 0.8]],
      [new THREE.TorusGeometry(0.181, 0.019, 7, 32), '#6b3a63', [0, 0.292, 0], [Math.PI / 2, 0, 0], [1, 1, 1.5]],
      [box(0.07, 0.056, 0.02), '#ffd36b', [0.03, 0.292, 0.193]],
      [box(0.04, 0.028, 0.024), '#6b3a63', [0.03, 0.292, 0.195]],
      [slab(rounded(0.11, 0.1, 0.03), 0.05, 0.014, { segments: 2, curve: 4 }), '#c98b4f', [0.186, 0.27, 0.05], [0, 1.25, 0]],
      [slab(rounded(0.115, 0.045, 0.02), 0.055, 0.012, { segments: 2, curve: 4 }), '#a86c38', [0.19, 0.302, 0.051], [0, 1.25, 0]],
      [ball(0.011, 8, 6), '#ffd36b', [0.227, 0.287, 0.064]],
      ...[-0.036, 0.036].map((up) => [rod(0.044, 0.014, 16), '#d9a673', [0.05, 0.29 + up, -0.212]]),
      [rod(0.034, 0.06, 14), RED, [0.05, 0.29, -0.212]],
      ...Array.from({ length: 7 }, (_, i) => [box(0.026, 0.007, 0.01), '#ffffff', [0, 0.3 + i * 0.034, -0.19 + Math.max(0, i - 2) ** 1.5 * 0.0075], [0, 0, i % 2 ? 0.3 : -0.3]]),
    ],
    neck: [0, 0.6, 0],
    head: [
      [ball(0.2, 24, 18), FELT.skin, [0, 0.13, 0], [], [1.04, 0.94, 0.96]],
      ...look.skin.map(([shape, color, [x, y, z], ...rest]) => [shape, color, [x, y + 0.12, z], ...rest]),
      ...[-1, 1].map((side) => [ball(0.045, 10, 8), FELT.skin, [side * 0.2, 0.11, 0], [], [0.6, 1, 1]]),
    ],
    look,
    seat: [0, 0.12, 0],
    eyes: look.eyes,
    eyeline: 0.13,
    shoulder: [0.158, 0.5, 0.012],
    arm: () => [
      [new THREE.CapsuleGeometry(0.043, 0.13, 4, 10), FELT.body, [0, -0.085, 0]],
      [new THREE.TorusGeometry(0.043, 0.014, 6, 14), FELT.belly, [0, -0.155, 0], [Math.PI / 2, 0, 0]],
      [ball(0.056, 14, 10), FELT.skin, [0, -0.2, 0.006], [], [0.95, 1.05, 1]],
    ],
    hip: [0.095, 0.24, 0],
    leg: (side) => [
      [new THREE.CapsuleGeometry(0.05, 0.07, 4, 10), '#2f8f86', [0, -0.075, 0]],
      ...(side < 0 ? [[box(0.05, 0.05, 0.012), '#ffb84d', [0, -0.08, 0.05], [0, 0, 0.14]], ...[-1, 1].flatMap((a) => [[box(0.012, 0.004, 0.016), '#ffffff', [a * 0.024, -0.07, 0.052]], [box(0.004, 0.012, 0.016), '#ffffff', [a * 0.01, -0.08 + a * 0.024, 0.052]]])] : []),
      [ball(0.075, 16, 12), FELT.boot, [0, -0.19, 0.028], [], [0.92, 0.72, 1.3]],
      [box(0.13, 0.028, 0.19), '#43204a', [0, -0.232, 0.03]],
      [new THREE.TorusGeometry(0.054, 0.016, 6, 16), '#8d5488', [0, -0.135, 0.002], [Math.PI / 2, 0, 0]],
    ],
  }, ink);
  const gold = kit.gold.clone();
  gold.bumpMap = dimples(kit);
  gold.bumpScale = 1.6;
  const hat = own.add(own.head, thimble(), gold);
  hat.position.set(0, 0.215, -0.012);
  hat.rotation.set(-0.12, 0, 0.09);
  const pin = own.add(own.body, halfHeart(-1, 0.19), lacquer);
  pin.position.set(-0.012, 0.475, 0.142);
  pin.rotation.set(-0.34, -0.3, 0);
  return Object.assign(own, { hat, pin, reach: 0.2 });
}

function accordion(color, other, { wide, long, folds, deep }) {
  const tall = long / folds;
  const lean = Math.atan2(deep, tall);
  return Array.from({ length: folds }, (_, i) => [box(wide, Math.hypot(tall, deep) * 1.02, 0.012), i % 2 ? color : other, [0, -tall * (i + 0.5), 0], [i % 2 ? -lean : lean, 0, 0]]);
}

export function createPliego(kit, ink, lacquer) {
  const look = face([0.086, 0, 0.128], { size: 0.036, cheek: PAPER.cheek, out: 0.006, brow: '#5b47bd', bend: 0 });
  const [wide, tall, cut] = [0.46, 0.4, 0.135];
  const sheet = new THREE.Shape();
  const soft = 0.05;
  sheet.moveTo(-wide / 2 + soft, -tall / 2);
  sheet.lineTo(wide / 2 - soft, -tall / 2);
  sheet.quadraticCurveTo(wide / 2, -tall / 2, wide / 2, -tall / 2 + soft);
  sheet.lineTo(wide / 2, tall / 2 - cut);
  sheet.lineTo(wide / 2 - cut, tall / 2);
  sheet.lineTo(-wide / 2 + soft, tall / 2);
  sheet.quadraticCurveTo(-wide / 2, tall / 2, -wide / 2, tall / 2 - soft);
  sheet.lineTo(-wide / 2, -tall / 2 + soft);
  sheet.quadraticCurveTo(-wide / 2, -tall / 2, -wide / 2 + soft, -tall / 2);
  const ear = new THREE.Shape();
  ear.moveTo(wide / 2 - cut, tall / 2);
  ear.lineTo(wide / 2 - cut * 0.94, tall / 2 - cut * 0.94);
  ear.lineTo(wide / 2, tall / 2 - cut);
  const flat = { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 };
  const kite = (size) => {
    const shape = new THREE.Shape();
    [[0, 0.9], [0.62, 0], [0, -1], [-0.62, 0]].forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x * size, y * size));
    return new THREE.ExtrudeGeometry(shape, flat);
  };
  const own = figure({
    trunk: [
      [pleated([[0.27, 0.17], [0.09, 0.55]], 7, 0.76), PAPER.body],
      [pleated([[0.28, 0.165], [0.262, 0.2]], 7, 0.76), PAPER.light],
      ...[-1, 1].map((side) => [kite(0.1), PAPER.light, [side * 0.062, 0.51, 0.082], [-0.42, side * 0.3, side * 0.95]]),
      [rod(0.07, 0.05, 6), PAPER.pale, [0, 0.555, 0]],
      [slab(rounded(0.17, 0.12, 0.016), 0.03, 0.006, { segments: 2, curve: 4 }), '#fff3dc', [-0.236, 0.3, 0.06], [0.1, -1.05, 0.06]],
      [kite(0.066), '#ffd9b0', [-0.252, 0.334, 0.066], [0.1, -1.05, 0.06], [1.2, 0.55, 1]],
      [ball(0.02, 10, 8), RED, [-0.268, 0.302, 0.072]],
      [cord([[-0.225, 0.35, 0.11], [-0.12, 0.44, 0.13], [0.03, 0.53, 0.1], [0.09, 0.56, 0.02], [0.03, 0.53, -0.1], [-0.12, 0.44, -0.13], [-0.225, 0.35, 0.0]], 0.011, { segments: 40, sides: 6 }), '#5b47bd'],
    ],
    neck: [0, 0.57, 0],
    head: [
      [slab(sheet, 0.17, 0.022, { segments: 2, curve: 5 }), PAPER.light, [0, 0.21, 0]],
      [new THREE.ExtrudeGeometry(ear, flat), PAPER.body, [0, 0.21, 0.104]],
      ...[0, 1, 2].map((i) => [box(wide * 0.8, 0.008, 0.006), PAPER.line, [0, 0.12 + i * 0.09, -0.109]]),
      [box(0.007, tall * 0.86, 0.006), '#ff9fc0', [wide * 0.3, 0.21, -0.109]],
      [cord([[-0.19, 0.34, 0.1], [-0.19, 0.45, 0.106], [-0.165, 0.475, 0.106], [-0.14, 0.45, 0.106], [-0.14, 0.31, 0.106], [-0.158, 0.29, 0.106], [-0.176, 0.31, 0.106], [-0.176, 0.42, 0.106]], 0.0085, { segments: 60, sides: 6 }), '#ff6f9f'],
      ...look.skin.map(([shape, color, [x, y, z], ...rest]) => [shape, color, [x, y + 0.18, z - 0.018], ...rest]),
    ],
    look,
    seat: [0, 0.18, -0.018],
    eyes: look.eyes,
    eyeline: 0.19,
    shoulder: [0.15, 0.49, 0.012],
    arm: () => [...accordion(PAPER.body, PAPER.pale, { wide: 0.058, long: 0.17, folds: 5, deep: 0.02 }), [kite(0.062), PAPER.light, [0, -0.205, -0.006]]],
    hip: [0.082, 0.235, 0],
    leg: () => [
      ...accordion(PAPER.deep, PAPER.pale, { wide: 0.066, long: 0.19, folds: 5, deep: 0.026 }),
      [rod(0.088, 0.055, 3, 0.05), PAPER.foot, [0, -0.207, 0.03], [0, 0, 0], [0.86, 1, 1.25]],
    ],
  }, ink);
  const pin = own.add(own.body, halfHeart(1, 0.19), lacquer);
  pin.position.set(0.02, 0.335, 0.2);
  pin.rotation.set(-0.46, 0.16, 0);

  const folded = (corners, tones) => {
    const pieces = corners.map((corner, i) => {
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(corner.flat(), 3));
      shape.computeVertexNormals();
      return [shape, tones[i % tones.length]];
    });
    return assemble(pieces);
  };
  const thin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.05 });
  const both = (list) => list.flatMap((corner) => [corner, corner.map(([x, y, z]) => [-x, y, z])]);
  const [nose, tail] = [[0, 0.1, 0.92], -0.62];
  const plane = new THREE.Mesh(folded(both([
    [nose, [0.62, 0.2, tail], [0.06, 0.1, tail]],
    [nose, [0.36, 0.165, tail], [0.05, 0.112, tail]],
    [nose, [0.06, 0.1, tail], [0, -0.14, tail]],
  ]), [PAPER.light, PAPER.light, PAPER.pale, PAPER.pale, PAPER.body, PAPER.deep]), thin);
  const [bow, stern, brim, keel] = [[0, 0.34, 0.74], [0, 0.34, -0.74], 0.34, 0];
  const boat = new THREE.Mesh(folded([
    ...both([
      [[0.05, keel, 0.4], [0.05, keel, -0.4], [brim, 0.3, -0.3]], [[0.05, keel, 0.4], [brim, 0.3, -0.3], [brim, 0.3, 0.3]],
      [[0.05, keel, 0.4], [brim, 0.3, 0.3], bow], [[0.05, keel, -0.4], stern, [brim, 0.3, -0.3]],
      [[0.05, keel, 0.4], bow, [0, keel, 0.4]], [[0.05, keel, -0.4], [0, keel, -0.4], stern],
    ]),
    [[0, 0.08, 0.02], [0, 0.08, -0.4], [0, 0.98, -0.18]], [[0, 0.08, 0.02], [0, 0.98, -0.18], [0.02, 0.5, 0.1]],
  ], [PAPER.body, PAPER.body, PAPER.pale, PAPER.pale, PAPER.light, PAPER.light, PAPER.deep, PAPER.deep]), thin);
  const crane = new THREE.Group();
  const heart = folded(both([
    [[0, 0.04, 0.12], [0.11, 0.2, 0], [0, 0.4, 0]], [[0, 0.04, -0.12], [0, 0.4, 0], [0.11, 0.2, 0]], [[0, 0.04, 0.12], [0, 0.04, -0.12], [0.11, 0.2, 0]],
    [[0, 0.04, 0.12], [0.055, 0.2, 0.09], [0, 0.6, 0.44]], [[0.055, 0.2, 0.09], [0, 0.27, 0.06], [0, 0.6, 0.44]],
    [[0, 0.6, 0.44], [0.03, 0.52, 0.45], [0, 0.45, 0.64]], [[0, 0.6, 0.44], [0, 0.49, 0.4], [0.03, 0.52, 0.45]],
    [[0, 0.04, -0.12], [0, 0.55, -0.54], [0.05, 0.2, -0.09]], [[0.05, 0.2, -0.09], [0, 0.55, -0.54], [0, 0.27, -0.06]],
  ]), [PAPER.body, PAPER.body, PAPER.deep, PAPER.deep, PAPER.pale, PAPER.pale, PAPER.light, PAPER.light]);
  crane.add(new THREE.Mesh(heart, thin));
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Mesh(folded([
      [[0, 0, 0.14], [side * 0.62, 0.02, -0.06], [0, 0, -0.14]], [[0, 0, 0.14], [side * 0.3, 0.035, 0.09], [side * 0.62, 0.02, -0.06]],
    ], [PAPER.light, PAPER.pale]), thin);
    wing.position.set(side * 0.03, 0.27, 0);
    crane.add(wing);
    return wing;
  });
  const shapes = { plane, boat, crane };
  Object.values(shapes).forEach((shape) => {
    shape.visible = false;
    shape.traverse((child) => { child.castShadow = true; });
    own.root.add(shape);
  });
  return Object.assign(own, { pin, shapes, wings, reach: 0.21 });
}

const LINKS = 7;
export function createScarf(ink) {
  const geometry = new THREE.BufferGeometry();
  const spots = new Float32Array((LINKS + 1) * 6);
  const tones = [];
  const order = [];
  const [one, other] = [new THREE.Color(RED), new THREE.Color('#ffe3ee')];
  for (let i = 0; i <= LINKS; i += 1) {
    const { r, g, b } = i >= LINKS - 2 && i % 2 ? other : one;
    tones.push(r, g, b, r, g, b);
    if (i) order.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setIndex(order);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const links = Array.from({ length: LINKS + 1 }, () => ({ now: new THREE.Vector3(), was: new THREE.Vector3() }));
  const [way, side, next] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let isFirst = true;
  return {
    mesh,
    move({ from, turn, seconds, time, floor, size }) {
      const long = 0.072 * size;
      if (isFirst || links[0].now.distanceTo(from) > 1.2) {
        links.forEach(({ now, was }, i) => {
          now.copy(from).add(next.set(-Math.sin(turn) * long * i, -long * i * 0.4, -Math.cos(turn) * long * i));
          was.copy(now);
        });
        isFirst = false;
      }
      links[0].now.copy(from);
      const drag = 0.9 ** (seconds * 60);
      links.slice(1).forEach(({ now, was }, i) => {
        next.copy(now).sub(was).multiplyScalar(drag);
        was.copy(now);
        now.add(next);
        now.y -= 3.4 * seconds * seconds;
        now.x += Math.sin(time * 5 + i * 0.9) * 0.0009;
        now.z += Math.cos(time * 4.2 + i * 0.7) * 0.0009;
      });
      for (let turnOf = 0; turnOf < 3; turnOf += 1) {
        for (let i = 1; i <= LINKS; i += 1) {
          const [before, own] = [links[i - 1].now, links[i].now];
          way.copy(own).sub(before);
          own.copy(before).addScaledVector(way.normalize(), long);
          own.y = Math.max(own.y, floor + 0.03);
        }
      }
      links.forEach(({ now }, i) => {
        way.copy(links[Math.min(LINKS, i + 1)].now).sub(links[Math.max(0, i - 1)].now).normalize();
        side.set(way.z, 0, -way.x);
        if (side.lengthSq() < 1e-4) side.set(Math.cos(turn), 0, -Math.sin(turn));
        side.normalize().multiplyScalar(0.046 * size);
        [1, -1].forEach((sign, k) => {
          spots[i * 6 + k * 3] = now.x + side.x * sign;
          spots[i * 6 + k * 3 + 1] = now.y + 0.02 * sign * size;
          spots[i * 6 + k * 3 + 2] = now.z + side.z * sign;
        });
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}
