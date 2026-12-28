import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { createRig } from './pair-rig.js';
import { facing, form, strand } from './pair-tailor.js';
import { placed } from './seams.js';

export const THREAD = '#d5156c';
const TAU = Math.PI * 2;
const SHINY = ['shiny'];
const SKIN = ['skin'];

export const ball = (radius, wide = 16, tall = 12) => new THREE.SphereGeometry(radius, wide, tall);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
export const ring = (radius, thick, sides = 6, many = 24, arc = TAU) => new THREE.TorusGeometry(radius, thick, sides, many, arc);
const cap = (radius, wide, sides = 22) => new THREE.SphereGeometry(radius, sides, 4, 0, TAU, 0, wide).rotateX(Math.PI / 2);
const pill = (radius, long, caps = 3, sides = 8) => new THREE.CapsuleGeometry(radius, long, caps, sides);

function grin(wide, deep, size) {
  const shape = new THREE.Shape();
  shape.moveTo(-wide, 0);
  shape.quadraticCurveTo(0, -size * 0.12, wide, 0);
  shape.bezierCurveTo(wide * 0.86, -deep * 1.24, -wide * 0.86, -deep * 1.24, -wide, 0);
  return new THREE.ExtrudeGeometry(shape, { depth: size * 0.1, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.05, bevelSegments: 2, curveSegments: 12 });
}

export function face(skull, { eyes, brows, mouth, cheeks, lashes }) {
  const [x, y, size] = eyes.at;
  const lift = (name) => skull.across(...name);
  const seatOf = ({ at, out }) => [at, facing(out)];
  const eye = (side) => {
    const [spot, turn] = seatOf(lift([side * x, y, 0]));
    const lid = [ring(size * 0.98, size * (lashes ? 0.17 : 0.12), 6, 18, Math.PI * 0.9), eyes.lash, [0, 0, size * 0.1], [0, 0, Math.PI * 0.05], [0.86, 1.16, 1]];
    const lash = (from, reach, rise) => [cord([[side * Math.cos(from) * size * 0.84, Math.sin(from) * size * 1.13, size * 0.12], [side * (Math.cos(from) * size * 0.84 + reach * 0.6), Math.sin(from) * size * 1.13 + rise * 0.35, size * 0.2], [side * (Math.cos(from) * size * 0.84 + reach), Math.sin(from) * size * 1.13 + rise, size * 0.16]], size * 0.075, { segments: 6, sides: 5 }), eyes.lash];
    return placed([
      [ball(size, 20, 12), '#1f1118', [], [], [0.86, 1.16, 0.42], SHINY],
      [cap(size * 1.012, 0.98, 26), eyes.iris, [0, -size * 0.03, size * 0.022], [], [0.86, 1.14, 0.42], SHINY],
      [cap(size * 1.022, 0.62), eyes.light, [0, -size * 0.27, size * 0.012], [], [0.95, 0.9, 0.42], SHINY],
      [cap(size * 1.034, 0.52), '#120910', [0, -size * 0.02, size * 0.022], [], [0.86, 1.12, 0.42], SHINY],
      [ball(size * 0.27, 12, 9), '#ffffff', [size * 0.26, size * 0.44, size * 0.37], [], [0.92, 1.08, 0.36]],
      [ball(size * 0.12, 8, 6), '#ffffff', [-size * 0.27, -size * 0.38, size * 0.4], [], [1, 1, 0.36]],
      lid,
      ...(lashes ? [lash(0.2, size * 0.5, size * 0.3), lash(0.52, size * 0.44, size * 0.44), lash(0.86, size * 0.3, size * 0.5)] : []),
    ], [spot[0], spot[1] - y, spot[2]], turn);
  };
  const [lipSpot, lipTurn] = seatOf(lift([0.0001, mouth.y, 0.002]));
  const wide = size * mouth.wide;
  const smile = [
    [ring(wide, size * mouth.thick, 6, 16, Math.PI * 0.62), mouth.line, [0, wide * 0.72, 0], [0, 0, Math.PI * 1.19], [1, 0.8, 1]],
    ...[-1, 1].map((side) => [ball(size * mouth.thick * 1.18, 8, 6), mouth.line, [side * wide * 0.83, wide * 0.27, 0], [], [1, 1, 0.8]]),
  ];
  const under = mouth.lip ? [[ring(wide * 0.62, size * 0.11, 6, 14, Math.PI * 0.5), mouth.lip, [0, wide * 0.375, size * 0.01], [0, 0, Math.PI * 1.25], [1.06, 0.86, 0.8], SHINY]] : [];
  return {
    eyeline: y,
    eyes: [-1, 1].flatMap(eye),
    glad: [-1, 1].flatMap((side) => {
      const [spot, turn] = seatOf(lift([side * x, y, 0.002]));
      return placed([
        [ring(size * 0.86, size * 0.19, 6, 18, Math.PI * 0.84), eyes.lash, [0, -size * 0.4, size * 0.1], [0, 0, Math.PI * 0.08]],
        ...(lashes ? [[cord([[side * size * 0.76, -size * 0.1, size * 0.1], [side * size * 1.08, size * 0.02, size * 0.16], [side * size * 1.28, size * 0.2, size * 0.12]], size * 0.08, { segments: 6, sides: 5 }), eyes.lash]] : []),
      ], [spot[0], spot[1] - y, spot[2]], turn);
    }),
    brows: [-1, 1].map((side) => {
      const [spot, turn] = seatOf(lift([side * brows.x, brows.y, 0.004]));
      const { long, thick, arch, tilt } = brows;
      const line = [[-side * long, -arch * 0.35, -0.002], [-side * long * 0.4, arch * 0.42, 0.001], [side * long * 0.35, arch * 0.86, 0.001], [side * long, -arch * 0.6, -0.004]];
      return { spot, pieces: placed([
        [strand(line, { wide: thick, thick: thick * 0.6, segments: 16, sides: 9, root: 0.66, tip: 0.22, swell: 0.3, center: [0, 0, -1] }), brows.color, [], [], 1, ['hair', 2, 3]],
      ], [0, 0, 0], [turn[0], turn[1], side * tilt]) };
    }),
    lip: lipSpot,
    lean: lipTurn[0],
    mouths: {
      smile: [...smile, ...under],
      flat: [[pill(size * mouth.thick, wide * 0.92), mouth.line, [0, 0, 0], [0, 0, Math.PI / 2]], ...under.map(([shape, color, , ...rest]) => [shape, color, [0, wide * 0.1, size * 0.02], ...rest])],
      laugh: [
        [grin(size * 0.78, size * 0.92, size), '#7c1a35', [0, size * 0.2, -size * 0.05]],
        [grin(size * 0.6, size * 0.2, size), '#ffffff', [0, size * 0.13, size * 0.04]],
        [ball(size * 0.4, 12, 9), '#ff8fa8', [0, -size * 0.38, size * 0.02], [], [1.05, 0.62, 0.34]],
        ...(mouth.lip ? [[ring(size * 0.68, size * 0.09, 6, 18, Math.PI * 0.8), mouth.lip, [0, size * 0.12, size * 0.02], [0, 0, Math.PI * 1.1], [1.06, 0.96, 1], SHINY]] : []),
      ],
      oh: [
        [ball(size * 0.46, 16, 12), mouth.lip ?? mouth.line, [0, -size * 0.14, -size * 0.03], [], [0.98, 1.2, 0.4]],
        [ball(size * 0.38, 16, 12), '#7c1a35', [0, -size * 0.14, size * 0.05], [], [0.92, 1.18, 0.4]],
        [ball(size * 0.24, 10, 8), '#ff8fa8', [0, -size * 0.38, size * 0.12], [], [1.1, 0.7, 0.5]],
      ],
    },
    blush: cheeks.y,
    cheeks: [-1, 1].flatMap((side) => {
      const [spot, turn] = seatOf(lift([side * cheeks.x, cheeks.y, 0]));
      return placed([[ball(size * cheeks.size, 16, 10), cheeks.color, [], [], [1, 0.66, 0.16], SKIN]], [spot[0], spot[1] - cheeks.y, spot[2]], turn);
    }),
  };
}

const palm = form([
  [-0.054, 0.006, 0.012, 0, 0.001], [-0.0505, 0.0135, 0.0265, 0, 0.001], [-0.042, 0.0168, 0.0312, 0, 0.001, 2.2], [-0.03, 0.0182, 0.0312, 0, 0.001, 2.2], [-0.016, 0.0188, 0.0275, 0, 0.0005, 2.1], [-0.004, 0.0195, 0.0228], [0.008, 0.0205, 0.0222], [0.018, 0.014, 0.015],
], { sides: 18, steps: 2 });

export function hand(side, skin, { size = 1, nail, extra = [] } = {}) {
  const grown = (pieces) => pieces.map(([shape, color, at = [0, 0, 0], turn, scale = 1, cloth]) => [shape, color, at.map((value) => value * size), turn, [scale].flat().length > 1 ? scale.map((value) => value * size) : scale * size, cloth]);
  const fingers = [0.0232, 0.0082, -0.0068, -0.021].flatMap((z, i) => {
    const long = [0.0265, 0.031, 0.029, 0.0215][i];
    const thick = i === 3 ? 0.0078 : 0.0087;
    const [root, middle, tip] = [[0.002 * side, -0.04, z * 0.94], [-0.0005 * side, -0.05 - long * 0.52, z * 1.02], [-0.006 * side, -0.05 - long, z]];
    return [
      [cord([root, middle, tip], thick, { segments: 10, sides: 9 }), skin, [], [], 1, SKIN], [ball(thick, 9, 7), skin, tip, [], 1, SKIN],
      ...(nail ? [[ball(thick * 0.66, 9, 6), nail, [tip[0] + side * 0.0052, tip[1] - 0.0024, tip[2]], [0, 0, side * 0.3], [0.46, 1.12, 0.84], SHINY]] : []),
    ];
  });
  const thumb = [[0, -0.008, 0.013], [-0.007 * side, -0.02, 0.0345], [-0.0125 * side, -0.0385, 0.041]];
  return {
    size,
    palm: grown([[palm.skin(), skin, [], [], 1, SKIN]]),
    fingers: grown([...fingers, ...extra]),
    thumb: grown([
      [cord(thumb, 0.0099, { segments: 8, sides: 9 }), skin, [], [], 1, SKIN], [ball(0.0099, 9, 7), skin, thumb[2], [], 1, SKIN],
      ...(nail ? [[ball(0.0068, 9, 6), nail, [thumb[2][0] - side * 0.001, thumb[2][1] - 0.003, thumb[2][2] + 0.0052], [0.3, 0, 0], [0.84, 1.1, 0.46], SHINY]] : []),
    ]),
  };
}

export function sneaker({ sole, tread, mesh, suede, accent, lace, lining, wide = 1 }) {
  const base = form([[0, 0.034, 0.078, 0, 0.027, 2.3], [0.004, 0.0425, 0.0875, 0, 0.027, 2.4], [0.012, 0.0435, 0.0885, 0, 0.027, 2.4], [0.016, 0.0415, 0.0865, 0, 0.027, 2.4]], { sides: 34, steps: 1 });
  const cushion = form([[0.0115, 0.036, 0.081, 0, 0.026, 2.15], [0.014, 0.0445, 0.0893, 0, 0.026, 2.15], [0.02, 0.0468, 0.0912, 0, 0.0255, 2.15], [0.028, 0.0466, 0.0908, 0, 0.0245, 2.15], [0.0345, 0.0435, 0.0878, 0, 0.0232, 2.15], [0.037, 0.038, 0.08, 0, 0.0225, 2.2]], {
    sides: 44, steps: 2, dent: (turn, y) => (1 - Math.cos(turn)) * 0.0016 + Math.sin(turn * 8 + 0.6) ** 3 * 0.0021 * Math.sin(Math.min(1, Math.max(0, (y - 0.012) / 0.022)) * Math.PI),
  });
  const upper = form([[0.032, 0.0415, 0.083, 0, 0.0245, 2.2], [0.044, 0.0415, 0.077, 0, 0.0195, 2.1], [0.056, 0.0392, 0.064, 0, 0.0085], [0.068, 0.0362, 0.0495, 0, -0.005], [0.08, 0.0345, 0.0415, 0, -0.0125], [0.093, 0.0345, 0.0395, 0, -0.0155], [0.099, 0.032, 0.036, 0, -0.0155], [0.1, 0.012, 0.014, 0, -0.0155]], { sides: 28, steps: 2 });
  const patch = (place, color, lift = 0.003, more = {}, cloth = undefined) => [upper.patch(place, { cols: 12, rows: 5, lift, ...more }), color, [], [], 1, cloth];
  const laces = [0.052, 0.0605, 0.069, 0.0775];
  return placed([
    [base.skin(), tread], [cushion.skin(), sole], [cushion.loop((turn) => 0.0245 + Math.sin(turn * 2 + 0.6) * 0.0036, 0.0015, { lift: 0.0006, many: 26, sides: 3 }), accent],
    [upper.skin(), mesh, [], [], 1, ['mesh', 34, 26]],
    patch((a, b) => [(a - 0.5) * 2.3, 0.034 + b * (0.0135 - Math.abs(a - 0.5) * 0.006)], suede, 0.0034, { cols: 18 }),
    patch((a, b) => [Math.PI + (a - 0.5) * 1.9, 0.034 + b * (0.05 - Math.abs(a - 0.5) * 0.036)], suede, 0.0036, { cols: 16, rows: 7 }),
    ...[-1, 1].flatMap((way) => [
      patch((a, b) => [way * (0.92 + a * 0.34 + b * 0.36), 0.036 + b * 0.036], accent, 0.0032, { cols: 5, rows: 6 }),
      patch((a, b) => [way * (1.46 + a * 0.3 + b * 0.2), 0.036 + b * 0.042], suede, 0.0034, { cols: 5, rows: 6 }),
      patch((a, b) => [way * (0.4 + a * 0.2 + (1 - b) * 0.02), 0.047 + b * 0.037], suede, 0.0042, { cols: 5, rows: 7 }),
    ]),
    patch((a, b) => [(a - 0.5) * 0.76, 0.05 + b * 0.046, b * 0.002], lining, 0.0028, { cols: 8, rows: 7 }),
    [upper.loop(0.0955, 0.0052, { lift: 0.0006, many: 20, sides: 6 }), lining],
    ...laces.flatMap((y, i) => [
      [upper.path([[-0.5, y, 0.004], [-0.22, y + 0.0014, 0.0068], [0.22, y + 0.0014, 0.0068], [0.5, y, 0.004]], 0.0027, { segments: 10 }), lace],
      ...(i < 3 ? [-1, 1].map((way) => [upper.path([[way * 0.46, y, 0.005], [0, y + 0.0045, 0.0085], [-way * 0.46, y + 0.0085, 0.005]], 0.0023, { segments: 8 }), lace]) : []),
    ]),
    ...[-1, 1].flatMap((way) => [
      [cord([[0, 0.083, 0.038], [way * 0.012, 0.089, 0.045], [way * 0.021, 0.0835, 0.0485], [way * 0.012, 0.0795, 0.0455], [0, 0.082, 0.041]], 0.0021, { segments: 12, sides: 5 }), lace],
      [cord([[0, 0.082, 0.041], [way * 0.008, 0.073, 0.051], [way * 0.013, 0.062, 0.0595]], 0.002, { segments: 8, sides: 5 }), lace],
    ]),
    [ball(0.006, 8, 6), lace, [0, 0.0825, 0.0425], [], [1, 0.8, 0.7]],
  ], [0, 0, 0]).map(([shape, ...rest]) => [shape.scale(wide, 1, 1), ...rest]);
}

export function* figure(parts, material) {
  const rig = createRig(material);
  const { root, joint, dress } = rig;
  const body = dress(joint(root), parts.trunk());
  yield;
  const head = dress(joint(body, parts.neck), parts.head());
  yield;
  const { look } = parts;
  const eyes = dress(joint(head, [0, look.eyeline, 0]), look.eyes);
  const glad = dress(joint(head, [0, look.eyeline, 0]), look.glad);
  const brows = look.brows.map(({ spot, pieces }) => dress(joint(head, spot), pieces));
  const cheeks = dress(joint(head, [0, look.blush, 0]), look.cheeks);
  const mouths = Object.fromEntries(Object.entries(look.mouths).map(([name, pieces]) => {
    const bone = joint(head, look.lip);
    bone.rotation.x = look.lean;
    return [name, dress(bone, pieces)];
  }));
  const { shoulder, hip, elbow: [bent, from, until], wrist: [low, start, finish], knee, ankle } = parts;
  const arms = [];
  for (const side of [-1, 1]) {
    yield;
    const arm = joint(body, [side * shoulder[0], shoulder[1], shoulder[2]]);
    const elbow = joint(arm, [0, bent, 0]);
    const wrist = joint(elbow, [0, low - bent, 0]);
    dress(arm, parts.arm(side), [[elbow, from, until], [wrist, start, finish]]);
    const { size, palm: base, fingers, thumb } = parts.palm(side);
    const knuckle = joint(wrist, [0, -0.046 * size, 0]);
    const tips = joint(knuckle, [0, -0.0185 * size, 0]);
    const inner = joint(wrist, [0, -0.01 * size, 0.008 * size]);
    dress(wrist, base);
    dress(wrist, fingers, [[knuckle, -0.041 * size, -0.051 * size], [tips, -0.0605 * size, -0.0685 * size]]);
    dress(inner, placed(thumb, [0, 0.01 * size, -0.008 * size]));
    arms.push({ side, arm, elbow, wrist, knuckle, tips, thumb: inner, palm: size });
  }
  const legs = [];
  for (const side of [-1, 1]) {
    yield;
    const thigh = joint(body, [side * hip[0], hip[1], 0]);
    const shin = joint(body, [side * hip[0], hip[1] + knee[0], 0]);
    const foot = joint(body, [side * hip[0], hip[1] + ankle, 0]);
    dress(thigh, parts.leg(side), [[shin, knee[1], knee[2]]]);
    dress(foot, placed(parts.foot(side), [0, -hip[1] - ankle, 0]));
    legs.push({ side, thigh, shin, foot });
  }
  yield;
  return {
    ...rig, body, head, eyes, glad, brows, browline: brows.map((bone) => bone.position.y), cheeks, blush: cheeks.position.y, mouths, arms, legs, ankle: hip[1] + ankle,
    armLong: [-bent, bent - low + 0.034], wristLong: [-bent, bent - low], legLong: [-knee[0], knee[0] - ankle],
  };
}
