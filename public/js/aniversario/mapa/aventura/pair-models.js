import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord, rounded, slab } from '../../lobby/lobby-kit.js';
import { assemble, pleated } from '../map-land.js';
import { createRig } from './pair-rig.js';
import { applique, around, hem, knit, placed, seam, stitch } from './seams.js';

const EYE = '#2b1230';
const RED = '#d5156c';
const GOLD = '#ffcf6b';
const HAIR = '#7b3f78';
const TAU = Math.PI * 2;
const FELT = { body: '#3fb0a4', belly: '#8fdccb', skin: '#ffe0c4', boot: '#6b3a63', cheek: '#ff9db4' };
const PAPER = { body: '#8a78ea', light: '#efeaff', pale: '#cfc4ff', deep: '#6a57cf', line: '#a9c8f5', foot: '#5b47bd', cheek: '#ff9fc9' };

const ball = (radius, wide = 18, tall = 14) => new THREE.SphereGeometry(radius, wide, tall);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
const mix = (from, to, part) => from + (to - from) * part;
const rounded3 = (wide, tall) => slab(rounded(wide, tall, 0.008), 0.004, 0.003, { segments: 1, curve: 3 });
const lathe = (points, sides = 26) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(0.0005, x), y)), sides);

function halfHeart(side, size, deep = 0.16) {
  const shape = new THREE.Shape();
  const many = 22;
  for (let i = 0; i <= many; i += 1) {
    const turn = (i / many) * Math.PI;
    const x = 16 * Math.sin(turn) ** 3;
    const y = 13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn);
    shape[i ? 'lineTo' : 'moveTo']((x * side * size) / 32, (y * size) / 32);
  }
  [-0.3, -0.12, 0.04].forEach((y, i) => shape.lineTo((i % 2 ? -0.07 : 0.07) * size, y * size));
  return new THREE.ExtrudeGeometry(shape, { depth: size * deep, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.035, bevelSegments: 2 });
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
      [ball(size * 0.3, 10, 8), '#ffffff', [side * x + size * 0.26, size * 0.42, z + size * 0.4], [], [1, 1, 0.36]],
      [ball(size * 0.15, 8, 6), '#ffffff', [side * x - size * 0.24, -size * 0.34, z + size * 0.43], [], [1, 1, 0.36]],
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
    blush: [0, y - size * 1.5, z - out],
    cheeks: [-1, 1].map((side) => [ball(size * 0.92, 12, 8), cheek, [side * (x + size * 1.5), 0, 0], [0, side * 0.42, 0], [1, 0.62, 0.3]]),
  };
}

function figure(parts, ink) {
  const rig = createRig(ink);
  const { root, joint, dress } = rig;
  const body = dress(joint(root), parts.trunk);
  const head = dress(joint(body, parts.neck), parts.head);
  const { look, seat: [dx, dy, dz] } = parts;
  const trait = (pieces, [x, y, z]) => dress(joint(head, [x + dx, y + dy, z + dz]), pieces);
  const eyes = dress(joint(head, [0, parts.eyeline, 0]), look.eyes);
  const glad = dress(joint(head, [0, parts.eyeline, 0]), look.glad);
  const brows = look.brows.map(([geometry, spot]) => trait(geometry, spot));
  const cheeks = trait(look.cheeks, look.blush);
  const mouths = Object.fromEntries(Object.entries(look.mouths).map(([name, geometry]) => [name, trait(geometry, look.lip)]));
  const { shoulder, hip, elbow: [bent, from, until], wrist: [low, start, finish], knee, ankle } = parts;
  const arms = [-1, 1].map((side) => {
    const arm = joint(body, [side * shoulder[0], shoulder[1], shoulder[2]]);
    const elbow = joint(arm, [0, bent, 0]);
    const wrist = joint(elbow, [0, low - bent, 0]);
    dress(arm, parts.arm(side), [[elbow, from, until], [wrist, start, finish]]);
    return { side, arm, elbow, wrist };
  });
  const legs = [-1, 1].map((side) => {
    const thigh = joint(body, [side * hip[0], hip[1], 0]);
    const shin = knee && joint(body, [side * hip[0], hip[1] + knee[0], 0]);
    const foot = joint(body, [side * hip[0], hip[1] + ankle, 0]);
    dress(thigh, parts.leg(side), knee ? [[shin, knee[1], knee[2]]] : []);
    dress(foot, placed(parts.foot(side), [0, -ankle, 0]));
    return { side, thigh, shin, foot };
  });
  return { ...rig, body, head, eyes, glad, brows, browline: brows[0].position.y, cheeks, blush: cheeks.position.y, mouths, arms, legs, ankle: hip[1] + ankle };
}

function lacquered(body, shape, lacquer, [x, y, z], [a, b, c]) {
  const pin = new THREE.Mesh(shape, lacquer);
  pin.castShadow = true;
  pin.receiveShadow = true;
  pin.position.set(x, y, z);
  pin.rotation.set(a, b, c);
  body.add(pin);
  return pin;
}

function dimples(kit) {
  const [wide, tall, many] = [1024, 256, 15];
  return [false, true].map((isColor) => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [wide, tall];
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, wide, tall);
    for (let row = 0; row < 4; row += 1) {
      for (let i = 0; i <= many; i += 1) {
        const [x, y] = [((i + (row % 2) / 2) * wide) / many, 40 + row * 34];
        const [rx, ry] = [19, 12.5];
        const shade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
        if (isColor) [[0, '#c98b4a'], [0.62, '#dda662'], [1, 'rgba(255, 255, 255, 0)']].forEach((stop) => shade.addColorStop(...stop));
        else [[0, '#000'], [0.55, '#2a2a2a'], [0.86, '#c4c4c4'], [1, 'rgba(255, 255, 255, 0)']].forEach((stop) => shade.addColorStop(...stop));
        context.save();
        context.translate(x, y);
        context.scale(rx, ry);
        context.fillStyle = shade;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
      }
    }
    const map = kit.toTexture(canvas, isColor);
    map.wrapS = THREE.RepeatWrapping;
    return map;
  });
}

function thimble() {
  const geometry = lathe([[0.2, 0], [0.208, 0.01], [0.205, 0.024], [0.193, 0.03], [0.186, 0.044], [0.166, 0.18], [0.155, 0.222], [0.124, 0.246], [0, 0.254]], 40);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, position.getY(i) / 0.254);
  return geometry;
}

const WAIST = [[0, 0.2], [0.12, 0.205], [0.172, 0.265], [0.186, 0.34], [0.172, 0.43], [0.135, 0.53], [0.1, 0.59], [0, 0.6]];

function lock(turn, from, to, { reach = 0.2, bend = 0.02, thick = 0.0165, sweep = 0 } = {}) {
  const at = (y, more, part) => [Math.sin(turn + sweep * part) * (reach + more), y, Math.cos(turn + sweep * part) * (reach + more) * 0.94];
  const tip = at(to, bend, 1);
  return [
    [cord([at(from, -0.012, 0), at(mix(from, to, 0.5), 0.005, 0.4), tip], thick, { segments: 6, sides: 6 }), HAIR],
    [ball(thick, 6, 5), HAIR, tip],
  ];
}

function boot() {
  return [
    [ball(0.075, 18, 12), FELT.boot, [0, -0.19, 0.028], [], [0.92, 0.72, 1.3]],
    [ball(0.05, 14, 10), '#7d4674', [0, -0.194, 0.083], [], [1.06, 0.62, 0.92]],
    [rod(0.074, 0.026, 24), '#43204a', [0, -0.231, 0.03], [], [1, 1, 1.4]],
    [rod(0.077, 0.01, 24), '#8d5488', [0, -0.216, 0.03], [], [1, 1, 1.39]],
    [new THREE.TorusGeometry(0.0745, 0.0035, 4, 24), '#ffe3ee', [0, -0.2115, 0.03], [Math.PI / 2, 0, 0], [1, 1.39, 1]],
    [knit(0.053, 0.017, 10, { sides: 5, dent: 0.12 }), '#8d5488', [0, -0.135, 0.002], [Math.PI / 2, 0, 0]],
    ...[0, 1].flatMap((i) => [-1, 1].map((side) => stitch([-side * 0.022, -0.157 - i * 0.017, 0.074 + i * 0.016], [side * 0.022, -0.148 - i * 0.017, 0.07 + i * 0.016], [0, 0.6, 1], { thick: 0.0048, color: '#ffd36b' }))),
  ];
}

export function createDedal(kit, ink, lacquer) {
  const look = face([0.078, 0, 0.176], { size: 0.036, cheek: FELT.cheek, out: 0.034, brow: '#8a4a34', bend: 0.26 });
  const waist = around(WAIST);
  const patch = { turn: 0.06, y: 0.366, wide: 0.5, tall: 0.068 };
  const own = figure({
    trunk: [
      [lathe(WAIST, 32), FELT.body],
      [applique(waist, { ...patch, thick: 0.009 }), FELT.belly],
      ...hem(waist, { ...patch, many: 16, thick: 0.0046 }),
      ...seam((t) => waist(Math.PI, 0.335 + t * 0.2, 0.003), 7, { thick: 0.0055, lean: 0.62 }),
      [knit(0.13, 0.036, 26, { sides: 7 }), RED, [0, 0.587, 0.002], [Math.PI / 2, 0, 0], [1, 1, 0.92]],
      [knit(0.146, 0.031, 28, { sides: 7 }), '#e02a7d', [0, 0.552, 0.008], [Math.PI / 2 + 0.13, 0.05, 0], [1, 1, 0.9]],
      [knit(0.03, 0.026, 9, { sides: 7 }), '#b30f59', [0.11, 0.548, 0.103], [0.3, 0.85, 0.4], [1, 1, 0.9]],
      [new THREE.TorusGeometry(0.181, 0.018, 8, 36), '#6b3a63', [0, 0.292, 0], [Math.PI / 2, 0, 0], [1, 1, 1.5]],
      ...[-0.42, 0.72, 2.5, -2.5].map((turn) => [box(0.02, 0.066, 0.012), '#55294f', [Math.sin(turn) * 0.199, 0.292, Math.cos(turn) * 0.199], [0, turn, 0]]),
      [slab(rounded(0.078, 0.06, 0.013), 0.012, 0.004, { segments: 1, curve: 3 }), GOLD, [0.03, 0.292, 0.194]],
      [slab(rounded(0.048, 0.032, 0.007), 0.014, 0.003, { segments: 1, curve: 3 }), '#6b3a63', [0.03, 0.292, 0.196]],
      [new THREE.CapsuleGeometry(0.0045, 0.03, 3, 6), '#fff0c4', [0.037, 0.292, 0.207], [0, 0, Math.PI / 2]],
      ...placed([
        ...[-0.036, 0.036].map((up) => [rod(0.045, 0.014, 20), '#d9a673', [0, up, 0]]),
        ...[-0.036, 0.036].map((up) => [rod(0.012, 0.018, 10), '#8a5a36', [0, up, 0]]),
        ...Array.from({ length: 6 }, (_, i) => [new THREE.TorusGeometry(0.03, 0.0068, 5, 14), i % 2 ? '#e02a7d' : RED, [0, -0.025 + i * 0.01, 0], [Math.PI / 2 + (i % 2 ? 0.07 : -0.07), 0, 0]]),
      ], [0.05, 0.292, -0.216]),
    ],
    neck: [0, 0.6, 0],
    head: [
      [ball(0.2, 26, 18), FELT.skin, [0, 0.13, 0], [], [1.04, 0.94, 0.96]],
      [ball(0.0165, 12, 9), '#f6b795', [0, 0.108, 0.193], [], [1.15, 0.9, 0.8]],
      ...[-1, 1].flatMap((side) => [
        [ball(0.045, 14, 10), FELT.skin, [side * 0.2, 0.11, 0], [], [0.6, 1, 1]],
        [ball(0.028, 10, 8), '#f3b294', [side * 0.213, 0.108, 0.012], [], [0.6, 1, 0.9]],
        ...lock(side * 0.94, 0.225, 0.172, { bend: 0.012, sweep: side * 0.08 }),
        ...lock(side * 1.14, 0.225, 0.146, { bend: 0.017, sweep: side * 0.06 }),
      ]),
      ...Array.from({ length: 13 }, (_, i) => lock(1.8 + (i / 12) * (TAU - 3.6), 0.225, 0.112 - (i % 2) * 0.024 + Math.abs(i - 6) * 0.003, { bend: 0.02 + (i % 3) * 0.006, sweep: (i % 2 ? 0.07 : -0.05) })).flat(),
    ],
    look,
    seat: [0, 0.12, 0],
    eyes: look.eyes,
    eyeline: 0.13,
    shoulder: [0.162, 0.502, 0.014],
    elbow: [-0.1, -0.08, -0.12],
    wrist: [-0.168, -0.16, -0.176],
    arm: (side) => [
      [lathe([[0, -0.176], [0.036, -0.172], [0.0445, -0.152], [0.0425, -0.134], [0.0405, -0.122], [0.0405, -0.112], [0.041, -0.102], [0.042, -0.092], [0.0435, -0.08], [0.0455, -0.058], [0.0455, -0.026], [0.04, 0.002], [0.025, 0.021], [0, 0.028]], 16), FELT.body],
      [knit(0.042, 0.0145, 9, { sides: 5, dent: 0.12 }), FELT.belly, [0, -0.155, 0], [Math.PI / 2, 0, 0]],
      [ball(0.055, 16, 12), FELT.skin, [0, -0.202, 0.004], [], [0.86, 1.08, 1]],
      [ball(0.024, 10, 8), FELT.skin, [-side * 0.026, -0.19, 0.044], [0.5, 0, 0], [0.8, 1.25, 0.9]],
      ...(side > 0 ? [[rounded3(0.042, 0.042), '#ffb84d', [side * 0.041, -0.092, -0.01], [0, side * Math.PI / 2, 0.2]], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => stitch([side * 0.0475, -0.092 + a * 0.011, -0.01 + b * 0.014], [side * 0.0475, -0.092 + a * 0.02, -0.01 + b * 0.021], [side, 0, 0], { thick: 0.0032 })))] : []),
    ],
    hip: [0.095, 0.24, 0],
    knee: [-0.085, -0.065, -0.105],
    ankle: -0.155,
    foot: boot,
    leg: (side) => [
      [lathe([[0, -0.168], [0.04, -0.163], [0.0465, -0.146], [0.0465, -0.128], [0.0475, -0.112], [0.0485, -0.1], [0.0495, -0.088], [0.0505, -0.076], [0.052, -0.06], [0.053, -0.03], [0.047, 0.002], [0.028, 0.022], [0, 0.028]], 16), '#2f8f86'],
      ...(side < 0 ? placed([
        [rounded3(0.054, 0.052), '#ffb84d'],
        ...[-1, 1].flatMap((a) => [stitch([a * 0.021, -0.006, 0.006], [a * 0.034, -0.002, 0.004], [0, 0, 1], { thick: 0.0036 }), stitch([a * 0.012, a * 0.02, 0.006], [a * 0.009, a * 0.033, 0.004], [0, 0, 1], { thick: 0.0036 })]),
      ], [0, -0.078, 0.047], [0, 0, 0.14]) : []),
    ],
  }, ink);
  const { body, head, joint, dress } = own;
  const fringe = dress(joint(head, [0, 0.23, 0.16]), placed([-0.34, -0.12, 0.1].flatMap((turn, i) => lock(turn, 0.23, 0.2 + i * 0.003, { reach: 0.196, bend: 0.01, thick: 0.0145, sweep: 0.26 })), [0, -0.23, -0.16]));
  const tassel = dress(joint(body, [0.118, 0.535, 0.112]), placed(Array.from({ length: 5 }, (_, i) => [cord([[0, 0, 0], [(i - 2) * 0.004, -0.04, 0.006], [(i - 2) * 0.009, -0.082, 0.004]], 0.0075, { segments: 5, sides: 5 }), i % 2 ? '#ffe3ee' : RED, [(i - 2) * 0.012, 0, 0]]), [0, 0, 0], [-0.26, 0.7, 0.1]));
  const bag = dress(joint(body, [0.196, 0.315, 0.05]), placed([
    [slab(rounded(0.11, 0.1, 0.03), 0.05, 0.014, { segments: 1, curve: 4 }), '#c98b4f'],
    [slab(rounded(0.118, 0.05, 0.022), 0.056, 0.012, { segments: 1, curve: 4 }), '#a86c38', [0, 0.031, 0.003]],
    [ball(0.0125, 10, 8), GOLD, [0, 0.013, 0.043]],
    ...[-2, -1, 0, 1, 2].map((i) => stitch([i * 0.019 - 0.006, -0.036, 0.04], [i * 0.019 + 0.006, -0.036, 0.04], [0, 0, 1], { thick: 0.0036, color: '#ffe3c4' })),
  ], [-0.01, -0.045, 0], [0, 1.25, 0]));
  const strand = dress(joint(body, [0.084, 0.304, -0.228]), [[cord([[0, 0, 0], [0.013, -0.042, -0.01], [-0.002, -0.087, 0], [0.016, -0.12, -0.008]], 0.0055, { segments: 14, sides: 5 }), RED]]);
  const gold = kit.gold.clone();
  [gold.bumpMap, gold.map] = dimples(kit);
  gold.bumpScale = 1.1;
  const hat = joint(head, [0, 0.215, -0.012]);
  const metal = new THREE.Mesh(thimble(), gold);
  metal.castShadow = true;
  metal.receiveShadow = true;
  hat.add(metal);
  dress(hat, [
    ...[0, 1, 2, 3].map((i) => [new THREE.TorusGeometry(0.1865 - i * 0.0014, 0.0068, 4, 32), i % 2 ? '#e02a7d' : RED, [0, 0.053 + i * 0.0105, 0], [Math.PI / 2 + (i % 2 ? 0.012 : -0.012), 0, 0]]),
    [cord([[0.183, 0.07, -0.03], [0.2, 0.045, -0.06], [0.198, 0.0, -0.075], [0.213, -0.03, -0.09]], 0.0058, { segments: 12, sides: 5 }), RED],
    [rod(0.0042, 0.17, 6), '#d3d9e6', [-0.137, 0.105, 0.112], [-0.2, 0, -0.32]],
    [ball(0.0185, 14, 10), '#fff6f0', [-0.112, 0.189, 0.095]],
    ...placed([
      [rod(0.03, 0.01, 18).rotateX(Math.PI / 2), '#8a78ea'],
      [new THREE.TorusGeometry(0.0275, 0.0045, 6, 20), '#a99af2', [0, 0, 0.005]],
      ...[-1, 1].flatMap((x) => [-1, 1].map((y) => [ball(0.0042, 6, 5), '#3f2a6b', [x * 0.0085, y * 0.0085, 0.0055]])),
      stitch([-0.0085, -0.0085, 0.008], [0.0085, 0.0085, 0.008], [0, 0, 1], { thick: 0.0028 }),
      stitch([-0.0085, 0.0085, 0.008], [0.0085, -0.0085, 0.008], [0, 0, 1], { thick: 0.0028 }),
    ], [0.112, 0.07, 0.149], [-0.09, 0.645, 0]),
  ]);
  dress(body, [[halfHeart(-1, 0.186, 0.05), GOLD, [-0.028, 0.472, 0.14], [-0.36, -0.2, 0]]]);
  lacquered(body, halfHeart(-1, 0.17), lacquer, [-0.03, 0.474, 0.146], [-0.36, -0.2, 0]);
  return Object.assign(own, { skin: own.sew(), hat, fringe, tassel, bag, strand, armLong: [0.1, 0.104], legLong: [0.085, 0.072] });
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
  const page = (color, z, { deep = 0.02, grow = 0 } = {}) => [slab(sheet, deep, 0.007, { segments: 1, curve: 4, grow }), color, [0, 0.21, z]];
  const front = 0.108;
  const flap = new THREE.Shape();
  [[-0.08, 0.056], [0.08, 0.056], [0, -0.022]].forEach(([x, y], i) => flap[i ? 'lineTo' : 'moveTo'](x, y));
  const own = figure({
    trunk: [
      ...[-1, 1].map((side) => [kite(0.1), PAPER.light, [side * 0.062, 0.51, 0.082], [-0.42, side * 0.3, side * 0.95]]),
      ...[-1, 1].map((side) => [kite(0.066), '#ffffff', [side * 0.064, 0.516, 0.091], [-0.42, side * 0.3, side * 0.95], [1, 1, 0.5]]),
      [rod(0.07, 0.05, 6), PAPER.pale, [0, 0.555, 0]],
      [cord([[-0.225, 0.35, 0.11], [-0.12, 0.44, 0.13], [0.03, 0.53, 0.1], [0.09, 0.56, 0.02], [0.03, 0.53, -0.1], [-0.12, 0.44, -0.13], [-0.225, 0.35, 0.0]], 0.0105, { segments: 32, sides: 6 }), '#5b47bd'],
      ...[[-0.225, 0.35, 0.11], [-0.225, 0.35, 0]].map((at) => [new THREE.TorusGeometry(0.013, 0.004, 5, 12), GOLD, at, [0, 1.2, 0]]),
    ],
    neck: [0, 0.57, 0],
    head: [
      page(PAPER.light, 0.087),
      ...['#ddd3fb', '#ffffff', '#d3c8f7'].map((color, i) => page(color, 0.053 - i * 0.034, { grow: -0.005 - (i % 2) * 0.004 })),
      ...[0, 1, 2, 3, 4, 5].map((i) => [box(i > 4 ? 0.24 : wide * 0.86, 0.0035, 0.002), '#ddd8fa', [i > 4 ? -0.05 : 0.012, 0.05 + i * 0.056, front]]),
      [box(0.0045, tall * 0.92, 0.002), '#ffcadd', [-0.168, 0.21, front]],
      ...Array.from({ length: 6 }, (_, i) => [new THREE.TorusGeometry(0.112, 0.0062, 5, 20), i % 2 ? '#c3cad8' : '#d6dbe7', [-0.222, 0.062 + i * 0.058, -0.002], [Math.PI / 2, 0, 0], [0.3, 1, 1]]),
      ...Array.from({ length: 6 }, (_, i) => [rod(0.0095, 0.003, 10).rotateX(Math.PI / 2), '#b9a9ea', [-0.194, 0.062 + i * 0.058, front]]),
      [cord([[-0.115, 0.34, 0.112], [-0.115, 0.45, 0.114], [-0.09, 0.475, 0.114], [-0.065, 0.45, 0.114], [-0.065, 0.31, 0.114], [-0.083, 0.29, 0.114], [-0.101, 0.31, 0.114], [-0.101, 0.42, 0.114]], 0.0085, { segments: 48, sides: 6 }), '#ff6f9f'],
      ...[-1, 1].flatMap((side) => [-1, 0, 1].map((i) => stitch([side * 0.14 + i * 0.013 - 0.005, 0.117, front + 0.007], [side * 0.14 + i * 0.013 + 0.005, 0.135, front + 0.007], [0, 0, 1], { thick: 0.0026, color: '#f0669f' }))),
    ],
    look,
    seat: [0, 0.18, -0.012],
    eyes: look.eyes,
    eyeline: 0.19,
    shoulder: [0.15, 0.49, 0.012],
    elbow: [-0.09, -0.07, -0.11],
    wrist: [-0.166, -0.158, -0.176],
    arm: (side) => [
      ...accordion(PAPER.body, PAPER.pale, { wide: 0.058, long: 0.17, folds: 6, deep: 0.02 }),
      [box(0.066, 0.018, 0.034), PAPER.light, [0, -0.166, -0.002]],
      [kite(0.06), PAPER.light, [0, -0.212, -0.006]],
      [kite(0.03), '#ffffff', [-side * 0.03, -0.196, 0.004], [0, 0, -side * 0.6]],
    ],
    hip: [0.082, 0.235, 0],
    ankle: -0.185,
    leg: () => accordion(PAPER.deep, PAPER.pale, { wide: 0.066, long: 0.19, folds: 6, deep: 0.026 }),
    foot: () => [
      [rod(0.088, 0.055, 3, 0.05), PAPER.foot, [0, -0.207, 0.03], [0, 0, 0], [0.86, 1, 1.25]],
      [rod(0.0915, 0.012, 3, 0.09), PAPER.light, [0, -0.229, 0.03], [0, 0, 0], [0.86, 1, 1.25]],
    ],
  }, ink);
  const { body, head, joint, dress } = own;
  dress(body, [[halfHeart(1, 0.186, 0.05), GOLD, [0.029, 0.336, 0.194], [-0.46, 0.16, 0]]]);
  lacquered(body, halfHeart(1, 0.17), lacquer, [0.03, 0.338, 0.2], [-0.46, 0.16, 0]);
  const skirt = joint(body, [0, 0.5, 0]);
  dress(body, [
    [pleated([[0.27, 0.17], [0.225, 0.265], [0.178, 0.365], [0.09, 0.55]], 7, 0.76), PAPER.body],
    [pleated([[0.283, 0.163], [0.264, 0.2]], 7, 0.76), PAPER.light],
    [pleated([[0.262, 0.209], [0.2585, 0.217]], 7, 0.76), '#ff9fc9'],
  ], [[skirt, 0.46, 0.18]]);
  const bow = dress(joint(body, [0, 0.442, -0.142]), placed([
    ...[-1, 1].flatMap((side) => [
      [kite(0.088), '#ff9fc9', [side * 0.066, 0.004, 0.004], [0, side * 0.36, side * (Math.PI / 2 + 0.08)], [1.18, 1, 1]],
      [kite(0.056), '#ff7fb4', [side * 0.058, 0.002, 0.017], [0, side * 0.36, side * (Math.PI / 2 + 0.08)], [1.1, 1, 1]],
      [kite(0.07), '#ff86ba', [side * 0.034, -0.074, 0], [0.12, 0, side * 0.36], [0.5, 1, 1]],
    ]),
    [slab(rounded(0.036, 0.042, 0.01), 0.02, 0.006, { segments: 1, curve: 3 }), '#ffd3e6', [0, 0, 0.018]],
  ], [0, 0, 0], [-0.42, Math.PI, 0]));
  const bag = dress(joint(body, [-0.236, 0.362, 0.055]), placed([
    [slab(rounded(0.17, 0.12, 0.012), 0.03, 0.005, { segments: 1, curve: 4 }), '#fff3dc'],
    [new THREE.ExtrudeGeometry(flap, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }), '#ffdcae', [0, 0, 0.019]],
    ...[-1, 1].map((side) => [box(0.086, 0.003, 0.002), '#e9c79a', [side * 0.041, -0.026, 0.0205], [0, 0, side * 0.72]]),
    [rod(0.02, 0.009, 18).rotateX(Math.PI / 2), RED, [0, -0.008, 0.028]],
    [new THREE.TorusGeometry(0.013, 0.0026, 5, 16), '#ff6fae', [0, -0.008, 0.033]],
    [box(0.034, 0.04, 0.003), '#ffffff', [0.052, 0.022, -0.021]],
    [box(0.026, 0.032, 0.004), '#6fc7b2', [0.052, 0.022, -0.0215]],
    ...[0, 1, 2].map((i) => [box(0.06 - i * 0.012, 0.004, 0.003), '#c9a9d8', [-0.03, -0.012 - i * 0.014, -0.021]]),
  ], [-0.006, -0.062, 0.007], [0.1, -1.05, 0.06]));
  const spine = [-0.222, 0.21, -0.056];
  const bound = (pieces) => placed(pieces, spine.map((value) => -value));
  const leaf = dress(joint(head, spine), bound([page('#f6f2ff', -0.049, { grow: -0.009 })]));
  const cover = dress(joint(head, spine), bound([
    page('#a797f2', -0.09, { deep: 0.024, grow: 0.004 }),
    ...placed([
      [slab(rounded(0.2, 0.12, 0.018), 0.004, 0.003, { segments: 1, curve: 4 }), '#fffaf2'],
      ...[0, 1].map((i) => [box(0.12 - i * 0.03, 0.005, 0.003), '#c9b9f0', [-0.012 - i * 0.015, 0.012 - i * 0.026, 0.0045]]),
      [ball(0.013, 9, 7), RED, [0.066, 0.004, 0.004], [], [1, 1, 0.4]],
    ], [0.012, 0.25, -0.114], [0, Math.PI, -0.05]),
    [box(wide + 0.01, 0.02, 0.005), '#ff86ba', [0, 0.092, -0.1125]],
  ]));
  const dogEar = dress(joint(head, [0.1625, 0.3425, 0.104]), [[new THREE.ExtrudeGeometry(ear, flat), PAPER.body, [-0.1625, -0.1325, 0]]]);
  const mark = joint(cover, [0.297, -0.19, -0.048]);
  const ribbon = new THREE.Shape();
  [[-0.021, 0.02], [0.021, 0.02], [0.021, -0.15], [0, -0.125], [-0.021, -0.15]].forEach(([x, y], i) => ribbon[i ? 'lineTo' : 'moveTo'](x, y));
  dress(mark, [
    [new THREE.ExtrudeGeometry(ribbon, { depth: 0.004, bevelEnabled: false }), RED, [0, 0, -0.004]],
    [box(0.043, 0.007, 0.007), '#ff8fc0', [0, -0.098, -0.002]],
  ]);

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
  const [prow, stern, brim, keel] = [[0, 0.34, 0.74], [0, 0.34, -0.74], 0.34, 0];
  const boat = new THREE.Mesh(folded([
    ...both([
      [[0.05, keel, 0.4], [0.05, keel, -0.4], [brim, 0.3, -0.3]], [[0.05, keel, 0.4], [brim, 0.3, -0.3], [brim, 0.3, 0.3]],
      [[0.05, keel, 0.4], [brim, 0.3, 0.3], prow], [[0.05, keel, -0.4], stern, [brim, 0.3, -0.3]],
      [[0.05, keel, 0.4], prow, [0, keel, 0.4]], [[0.05, keel, -0.4], [0, keel, -0.4], stern],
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
  return Object.assign(own, { skin: own.sew(), mark, skirt, bow, bag, leaf, cover, dogEar, shapes, wings, armLong: [0.09, 0.112], legLong: [0.185, 0] });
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
