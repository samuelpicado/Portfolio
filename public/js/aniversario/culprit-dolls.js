import { PEOPLE } from './culprit-people.js';
import {
  box, createHeap, drum, hoop, orb,
} from './culprit-props.js';
import { lathe, TAU, THREE } from './table-set.js';
import { blank } from './table-stage.js';

const HALF = Math.PI / 2;
const SKINS = ['#ffe0cf', '#f7c9a9', '#e0a37a', '#b9764f', '#83502f'];
const TINTS = {
  black: '#2b2229', brown: '#6d3f27', auburn: '#8f3a26', ginger: '#d9652b', blond: '#f0c25a', grey: '#a9a3ad', white: '#f6f1ee',
};
const BRASS = '#ffd27a';
const HEAD = 0.61;
const LONGEST = 1500;
const SHOT = [288, 336];
const FAR = 500;
const known = new Map();
function once(name, make) {
  if (!known.has(name)) known.set(name, make());
  return known.get(name);
}

const PROFILE = [[0, 0], [0.205, 0], [0.235, 0.03], [0.228, 0.15], [0.19, 0.29], [0.125, 0.39], [0.075, 0.44], [0, 0.44]];
const wideAt = (z) => {
  const i = PROFILE.findIndex(([, height], k) => k > 1 && height >= z);
  const [[from, low], [to, high]] = [PROFILE[i - 1], PROFILE[i]];
  return from + ((to - from) * (z - low)) / (high - low || 1);
};
const band = (low, high, grow = 0.004) => once(`band ${low} ${high} ${grow}`, () => lathe([[0, low], [wideAt(low) + grow, low], [wideAt((low + high) / 2) + grow, (low + high) / 2], [wideAt(high) + grow, high], [0, high]], { segments: 24, bevel: 0 }));
const cap = (radius, reach) => once(`cap ${radius} ${reach}`, () => new THREE.SphereGeometry(radius, 20, 9, 0, TAU, 0, reach).rotateX(HALF));
const arc = (radius, thick, part) => once(`arc ${radius} ${thick} ${part}`, () => new THREE.TorusGeometry(radius, thick, 6, 12, part));
const rod = (radius, length) => once(`rod ${radius} ${length}`, () => new THREE.CapsuleGeometry(radius, length, radius < 0.02 ? 1 : 3, radius < 0.02 ? 5 : 9).rotateX(HALF));
const [up, way, turnTo, asEuler] = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler()];
function strut(put, from, to, radius, color, options) {
  way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const length = Number(way.length().toFixed(3));
  asEuler.setFromQuaternion(turnTo.setFromUnitVectors(up, way.normalize()));
  put(rod(radius, length), color, from.map((value, i) => (value + to[i]) / 2), { turn: [asEuler.x, asEuler.y, asEuler.z], ...options });
}
const front = (x, z, grow = 0) => [x, -Math.sqrt(Math.max(0, (wideAt(z) + grow) ** 2 - x * x)), z];

const HAIRS = {
  bald(put, tint, { tint: name }) {
    if (name !== 'white') return;
    for (let i = 0; i < 9; i += 1) {
      const angle = -0.35 + (i / 8) * (Math.PI + 0.7);
      put(orb(0.055, 10), tint, [Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, HEAD - 0.01]);
    }
  },
  short(put, tint) {
    put(cap(0.2, 1.62), tint, [0, 0.008, HEAD], { turn: [-0.42, 0, 0] });
    [-0.09, 0, 0.09].forEach((x, i) => put(orb(0.07, 12), tint, [x, -0.12, HEAD + 0.125 + (i === 1 ? 0.012 : 0)], { size: [1, 0.75, 0.6] }));
  },
  bun(put, tint) {
    put(cap(0.203, 1.7), tint, [0, 0.008, HEAD], { turn: [-0.5, 0, 0] });
    put(orb(0.095, 16), tint, [0, 0.07, HEAD + 0.235]);
    put(hoop(0.06, 0.016, 20), '#ff7fc0', [0, 0.056, HEAD + 0.175], { turn: [-0.3, 0, 0] });
    [-0.1, 0.1].forEach((x) => put(orb(0.075, 12), tint, [x, -0.1, HEAD + 0.12], { size: [1.1, 0.7, 0.7], turn: [0, x * 4, 0] }));
  },
  curly(put, tint) {
    put(cap(0.198, 1.7), tint, [0, 0.01, HEAD], { turn: [-0.5, 0, 0] });
    for (let i = 0; i < 34; i += 1) {
      const z = 1 - (i / 33) * 1.3;
      const [angle, r] = [i * 2.4, Math.sqrt(Math.max(0, 1 - z * z))];
      const [x, y] = [Math.cos(angle) * r, Math.sin(angle) * r];
      if (y < -0.35 && z < 0.55) continue;
      put(orb(0.062, 9), tint, [x * 0.195, y * 0.19 + 0.015, HEAD + 0.02 + z * 0.195]);
    }
  },
  puffs(put, tint) {
    put(cap(0.2, 1.62), tint, [0, 0.008, HEAD], { turn: [-0.42, 0, 0] });
    [-1, 1].forEach((side) => {
      put(orb(0.105, 16), tint, [side * 0.19, 0.03, HEAD + 0.16]);
      put(hoop(0.055, 0.017, 18), '#ffd15c', [side * 0.135, 0.02, HEAD + 0.125], { turn: [0, side * 0.9, 0] });
    });
  },
  bob(put, tint) {
    put(cap(0.206, 1.66), tint, [0, 0.01, HEAD], { turn: [-0.46, 0, 0] });
    put(orb(1, 18), tint, [0, 0.075, HEAD - 0.045], { size: [0.205, 0.135, 0.18] });
    [-1, 1].forEach((side) => put(orb(1, 14), tint, [side * 0.172, -0.012, HEAD - 0.04], { size: [0.05, 0.11, 0.15] }));
    put(orb(1, 14), tint, [0, -0.13, HEAD + 0.115], { size: [0.15, 0.06, 0.05] });
  },
  long(put, tint) {
    put(cap(0.206, 1.66), tint, [0, 0.01, HEAD], { turn: [-0.46, 0, 0] });
    put(orb(1, 18), tint, [0, 0.1, HEAD - 0.13], { size: [0.2, 0.11, 0.27] });
    [-1, 1].forEach((side) => {
      put(orb(1, 14), tint, [side * 0.168, 0.02, HEAD - 0.09], { size: [0.055, 0.1, 0.2] });
      put(orb(0.08, 12), tint, [side * 0.09, -0.11, HEAD + 0.12], { size: [1.15, 0.7, 0.7], turn: [0, side * 0.5, 0] });
    });
  },
  braid(put, tint) {
    put(cap(0.203, 1.68), tint, [0, 0.008, HEAD], { turn: [-0.48, 0, 0] });
    [-0.08, 0.08].forEach((x) => put(orb(0.085, 12), tint, [x, -0.108, HEAD + 0.118], { size: [1.1, 0.7, 0.65] }));
    [[0.15, 0.09, -0.08], [0.18, 0.05, -0.14], [0.19, -0.01, -0.2], [0.185, -0.07, -0.26], [0.17, -0.115, -0.32]].forEach(([x, y, z], i) => put(orb(0.062 - i * 0.005, 12), tint, [x, y, HEAD + z]));
    put(orb(0.036, 10), '#ff7fc0', [0.16, -0.14, HEAD - 0.37]);
    put(orb(0.034, 10), tint, [0.155, -0.15, HEAD - 0.41]);
  },
  spiky(put, tint) {
    put(cap(0.2, 1.6), tint, [0, 0.008, HEAD], { turn: [-0.42, 0, 0] });
    [[0, -0.11, 0.17, 0.7], [-0.09, -0.08, 0.17, 0.55], [0.09, -0.08, 0.17, 0.55], [0, 0, 0.21, 0.1], [-0.11, 0.03, 0.16, 0.1], [0.11, 0.03, 0.16, 0.1], [0, 0.1, 0.17, -0.5]].forEach(([x, y, z, lean]) => put(once('spike', () => new THREE.ConeGeometry(0.075, 0.15, 10).rotateX(HALF)), tint, [x, y, HEAD + z], { turn: [lean, x * 5, 0] }));
  },
  wavy(put, tint) {
    put(cap(0.202, 1.66), tint, [0, 0.008, HEAD], { turn: [-0.46, 0, 0] });
    [[-0.13, -0.07, 0.11, 0.075], [-0.07, -0.12, 0.145, 0.082], [0.02, -0.13, 0.165, 0.085], [0.1, -0.1, 0.145, 0.075], [0.02, -0.02, 0.2, 0.08], [-0.08, 0.02, 0.18, 0.075], [0.11, 0.02, 0.165, 0.07]].forEach(([x, y, z, r]) => put(orb(r, 12), tint, [x, y, HEAD + z], { size: [1, 1, 0.72] }));
  },
};

const HATS = {
  straw(put) {
    put(drum(0.36, 0.35, 0.02, 34), '#ecc877', [0, 0.01, HEAD + 0.105], { turn: [-0.12, 0, 0] });
    put(once('crown', () => lathe([[0, 0], [0.195, 0], [0.18, 0.11], [0.13, 0.15], [0, 0.155]], { segments: 22 })), '#f3d590', [0, 0.015, HEAD + 0.11], { turn: [-0.12, 0, 0] });
    put(hoop(0.193, 0.017, 32), '#c0392f', [0, 0.013, HEAD + 0.135], { turn: [-0.12, 0, 0] });
  },
  cloche(put, { trim }) {
    put(cap(0.222, 1.5), '#8f1838', [0, 0.012, HEAD + 0.015], { turn: [-0.2, 0, 0] });
    put(hoop(0.222, 0.022, 34), '#8f1838', [0, 0.005, HEAD + 0.035], { turn: [-0.2, 0, 0], size: [1.04, 1.04, 0.8] });
    put(hoop(0.216, 0.02, 34), trim, [0, 0.02, HEAD + 0.075], { turn: [-0.2, 0, 0], size: [1, 1, 1.5] });
    for (let i = 0; i < 5; i += 1) put(orb(0.03, 9), '#ffe6b0', [0.185 + Math.cos(i * 1.257) * 0.036, -0.12 + Math.sin(i * 1.257) * 0.02, HEAD + 0.09 + Math.sin(i * 1.257) * 0.034]);
    put(orb(0.022, 9), '#e0407f', [0.2, -0.14, HEAD + 0.09]);
  },
  wide(put, { trim }) {
    put(drum(0.4, 0.38, 0.018, 38), '#176b70', [0, 0.01, HEAD + 0.12], { turn: [-0.16, 0.08, 0] });
    put(cap(0.18, 1.45), '#1f8a8a', [0, 0.02, HEAD + 0.1], { turn: [-0.16, 0.08, 0] });
    put(hoop(0.182, 0.02, 32), trim, [0, 0.015, HEAD + 0.14], { turn: [-0.16, 0.08, 0], size: [1, 1, 1.4] });
    [[-1, 0.4], [1, -0.4]].forEach(([side, lean]) => put(orb(0.05, 10), trim, [0.14 + side * 0.04, -0.12 + side * 0.018, HEAD + 0.155], { size: [1.1, 0.5, 0.75], turn: [0, 0, lean] }));
  },
  cap(put) {
    put(cap(0.215, 1.5), '#e8503a', [0, 0.012, HEAD + 0.02], { turn: [-0.16, 0, 0] });
    put(once('visor', () => new THREE.SphereGeometry(0.2, 22, 10, 0, TAU, 0, 1.2).rotateX(HALF)), '#c63d2b', [0, -0.13, HEAD + 0.03], { size: [0.98, 0.85, 0.24], turn: [0.1, 0, 0] });
    put(orb(0.024, 9), '#fff3df', [0, 0.045, HEAD + 0.232]);
    put(drum(0.05, 0.05, 0.02, 16), '#fff3df', [0, -0.187, HEAD + 0.12], { turn: [HALF - 0.45, 0, 0] });
  },
  top(put, { tie }) {
    put(drum(0.29, 0.285, 0.02, 34), '#33203a', [0, 0.01, HEAD + 0.13], { turn: [-0.1, 0, 0] });
    put(drum(0.165, 0.185, 0.27, 28), '#3d2747', [0, 0.024, HEAD + 0.265], { turn: [-0.1, 0, 0] });
    put(hoop(0.169, 0.02, 32), tie, [0, 0.014, HEAD + 0.165], { turn: [-0.1, 0, 0], size: [1, 1, 1.7] });
  },
};

const OUTFITS = {
  dress(put, { trim }) {
    put(band(0.02, 0.06, 0.012), trim);
    put(hoop(0.115, 0.02, 26), trim, [0, 0, 0.395]);
    put(band(0.235, 0.265, 0.008), trim);
    [0.31, 0.345].forEach((z) => put(orb(0.014, 8), trim, front(0, z, 0.004)));
    for (let i = 0; i < 11; i += 1) put(orb(0.013, 7), trim, [Math.cos(i * 0.571) * (wideAt(0.14) + 0.002), Math.sin(i * 0.571) * (wideAt(0.14) + 0.002), 0.12 + (i % 2) * 0.05]);
  },
  braces(put, { trim }) {
    put(band(0.001, 0.17, 0.006), trim);
    put(band(0.165, 0.185, 0.01), '#2b2229');
    [-0.075, 0.075].forEach((x) => {
      for (let i = 0; i < 9; i += 1) put(orb(0.017, 7), trim, front(x * (1 - i * 0.035), 0.19 + i * 0.024, 0.006));
      put(orb(0.018, 8), BRASS, front(x, 0.19, 0.012), { bin: 'metal' });
    });
    put(hoop(0.095, 0.017, 22), '#ffffff', [0, 0, 0.41]);
  },
  apron(put, { trim }) {
    for (let row = 0; row < 9; row += 1) {
      const z = 0.03 + row * 0.038;
      const wide = row < 6 ? 0.82 : 0.5;
      for (let i = 0; i < 9; i += 1) {
        const angle = -HALF + (i / 8 - 0.5) * 2 * wide;
        const r = wideAt(z) + 0.004;
        put(orb(1, 7), trim, [Math.cos(angle) * r, Math.sin(angle) * r, z], { size: [0.032, 0.032, 0.03] });
      }
    }
    put(band(0.24, 0.258, 0.012), '#ff9ecb');
    put(hoop(0.1, 0.012, 22), trim, [0, 0, 0.405]);
    put(box(0.1, 0.03, 0.06, 0.015), '#ff9ecb', front(0, 0.13, 0.03));
  },
  suit(put, { trim, tie, cloth }) {
    for (let i = 0; i < 7; i += 1) {
      const z = 0.25 + i * 0.024;
      const half = 0.012 + i * 0.0085;
      [-1, 0, 1].forEach((side) => put(orb(1, 8), trim, front(side * half, z, 0), { size: [half * 0.8 + 0.008, 0.018, 0.02] }));
    }
    for (let i = 0; i < 6; i += 1) put(orb(1, 8), tie, front(0, 0.27 + i * 0.022, 0.014), { size: [0.021 - i * 0.0018, 0.012, 0.018] });
    put(orb(0.019, 9), tie, front(0, 0.392, 0.02));
    [-1, 1].forEach((side) => strut(put, front(side * 0.014, 0.245, 0.008), front(side * 0.082, 0.392, 0.008), 0.016, new THREE.Color(cloth).multiplyScalar(0.72)));
    [0.1, 0.17].forEach((z) => put(orb(0.014, 8), trim, front(0.012, z, 0.004)));
    put(box(0.035, 0.012, 0.022, 0.004, 0.003), tie, front(0.115, 0.3, 0.006), { turn: [0, 0, 0.6] });
  },
  coat(put, { trim, cloth }) {
    put(hoop(0.125, 0.034, 28), trim, [0, 0, 0.392], { size: [1, 1, 0.9] });
    put(band(0.2, 0.232, 0.012), new THREE.Color(cloth).multiplyScalar(0.6));
    put(box(0.05, 0.02, 0.045, 0.008), BRASS, front(0, 0.216, 0.018), { bin: 'metal' });
    [0.09, 0.15, 0.28, 0.33].forEach((z) => put(orb(0.018, 9), trim, front(0.03, z, 0.004)));
    for (let i = 0; i < 9; i += 1) put(orb(0.008, 6), new THREE.Color(cloth).multiplyScalar(0.6), front(-0.004, 0.04 + i * 0.036, 0.001));
  },
  stripes(put, { trim }) {
    [0.05, 0.12, 0.19, 0.26, 0.33].forEach((z) => put(band(z, z + 0.034, 0.005), trim));
    put(hoop(0.098, 0.018, 22), trim, [0, 0, 0.405]);
  },
  scarf(put, { trim }) {
    [[0.11, 0.4], [0.125, 0.375]].forEach(([r, z]) => put(hoop(r, 0.034, 26), trim, [0, 0, z], { size: [1, 1, 0.85], turn: [0.06, 0.04, 0] }));
    for (let i = 0; i < 6; i += 1) put(orb(1, 9), trim, front(0.075 - i * 0.002, 0.35 - i * 0.032, 0.016), { size: [0.036, 0.018, 0.028] });
    [-0.02, 0, 0.02].forEach((x) => put(orb(1, 6), trim, front(0.065 + x, 0.165, 0.016), { size: [0.008, 0.008, 0.022] }));
    [0.08, 0.15].forEach((z) => put(orb(0.015, 8), '#ffffff', front(0, z, 0.004)));
  },
};

export function buildDoll(id) {
  const look = PEOPLE[id];
  const { cloth, isVictim, isShe } = look;
  const skin = SKINS[look.skin];
  const tint = TINTS[look.tint];
  const heap = createHeap();
  const { put } = heap;
  put(once('body', () => lathe(PROFILE, { segments: 24, bevel: 0.012 })), cloth);
  OUTFITS[look.outfit](put, look);
  put(drum(0.062, 0.058, 0.08, 14), skin, [0, 0, 0.445]);
  [-1, 1].forEach((side) => {
    strut(put, [side * 0.148, 0, 0.32], [side * 0.222, -0.075, 0.175], 0.043, look.outfit === 'apron' ? '#fffdfb' : cloth);
    put(orb(0.043, 12), skin, [side * 0.224, -0.1, 0.145]);
    put(orb(0.036, 12), skin, [side * 0.182, 0.005, HEAD - 0.012], { size: [0.6, 0.9, 1.15] });
    put(orb(1, 12), new THREE.Color(skin).lerp(new THREE.Color('#ff5f7f'), 0.42), [side * 0.108, -0.1375, HEAD - 0.045], { size: [0.036, 0.016, 0.025], turn: [0, 0, side * 0.66] });
    if (isVictim) {
      [-0.785, 0.785].forEach((lean) => put(box(0.062, 0.012, 0.014, 0.004, 0.003), '#4a2636', [side * 0.066, -0.176, HEAD + 0.022], { turn: [0, lean, side * 0.36] }));
    } else {
      put(orb(1, 12), '#2a1a26', [side * 0.066, -0.166, HEAD + 0.02], { size: [0.0195, 0.014, 0.0245], bin: 'gloss' });
      put(orb(0.0062, 7), '#ffffff', [side * 0.066 + 0.006, -0.181, HEAD + 0.03]);
      if (isShe) [0.3, 0.8].forEach((lean, i) => put(box(0.022, 0.006, 0.005, 0.002, 0.002), '#2a1a26', [side * (0.086 + i * 0.002), -0.166, HEAD + 0.03 + i * 0.011], { turn: [0, -side * lean, side * 0.45] }));
    }
    put(box(0.058, 0.012, 0.012, 0.005, 0.004), new THREE.Color(tint).multiplyScalar(look.tint === 'white' ? 0.78 : 0.8), [side * 0.068, -0.17, HEAD + 0.068], { turn: [0, side * (isVictim ? 0.3 : 0.12), side * 0.38] });
    if (isShe && !look.hat) put(orb(0.014, 9), BRASS, [side * 0.198, -0.01, HEAD - 0.058], { bin: 'metal' });
  });
  put(orb(0.185, 26), skin, [0, 0, HEAD], { size: [1, 0.97, 1.05] });
  put(orb(0.026, 12), new THREE.Color(skin).lerp(new THREE.Color('#e0563f'), 0.16), [0, -0.186, HEAD - 0.022], { size: [1, 0.9, 0.9] });
  if (isVictim) put(orb(1, 10), '#8d3a4c', [0, -0.168, HEAD - 0.082], { size: [0.02, 0.01, 0.022] });
  else put(arc(0.04, 0.0068, 2), '#9c3448', [0, -0.1705, HEAD - 0.041], { turn: [HALF + 0.3, 0, -HALF - 1] });
  if (look.beard === 'full') {
    for (let i = 0; i < 15; i += 1) {
      const angle = -HALF + (i / 14 - 0.5) * 2.7;
      const drop = Math.cos((i / 14 - 0.5) * 2.7);
      put(orb(0.05, 10), tint, [Math.cos(angle) * 0.152, Math.sin(angle) * 0.146, HEAD - 0.07 - drop * 0.055]);
    }
    for (let i = 0; i < 7; i += 1) put(orb(0.052, 10), tint, [(i - 3) * 0.032, -0.105 - Math.cos((i - 3) * 0.4) * 0.022, HEAD - 0.158 - Math.cos((i - 3) * 0.45) * 0.025]);
  }
  if (look.beard) [-1, 1].forEach((side) => put(orb(1, 12), tint, [side * 0.037, -0.182, HEAD - 0.052], { size: [0.046, 0.02, 0.019], turn: [0, side * 0.32, side * 0.24] }));
  if (look.glasses) {
    [-1, 1].forEach((side) => {
      put(hoop(0.05, 0.0082, 24), look.tint === 'black' ? '#d98a2b' : '#4a2446', [side * 0.066, -0.19, HEAD + 0.02], { turn: [HALF, 0, side * 0.16, 'ZYX'] });
      strut(put, [side * 0.114, -0.18, HEAD + 0.026], [side * 0.186, -0.01, HEAD + 0.03], 0.0062, look.tint === 'black' ? '#d98a2b' : '#4a2446');
    });
    strut(put, [-0.018, -0.196, HEAD + 0.024], [0.018, -0.196, HEAD + 0.024], 0.0072, look.tint === 'black' ? '#d98a2b' : '#4a2446');
  }
  HAIRS[look.hair](put, tint, look);
  if (look.hat) HATS[look.hat](put, look);
  return Object.fromEntries(['matte', 'metal', 'gloss'].map((bin) => [bin, heap.build(bin)]).filter(([, geometry]) => geometry));
}

export function skinsOf(stage) {
  const { envMap } = stage.coats.gold;
  return {
    matte: stage.keep(stage.kit.shiny({ color: '#ffffff', vertexColors: true, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.16, specularIntensity: 0.4 })),
    gloss: stage.keep(stage.kit.shiny({ color: '#ffffff', vertexColors: true, roughness: 0.16, clearcoat: 0.8, envMap, envMapIntensity: 0.5 })),
    metal: stage.keep(stage.kit.metal({ color: '#ffffff', vertexColors: true, envMap, roughness: 0.22, envMapIntensity: 1.1 })),
  };
}
export function dress(stage, parts, skins, parent, options) {
  return Object.entries(parts).filter(([, geometry]) => geometry).map(([bin, geometry]) => stage.add(geometry, skins[bin], { parent, ...options }));
}

const BACKS = ['#ffc4de', '#bfe3ee', '#ffe0a6', '#d8c8f5', '#c9e8c0', '#ffcdb8', '#c4d4f4', '#f6c6ee', '#cfcad8'];
let wall;
export async function portray(stage, dolls) {
  const { renderer, scene, world } = stage;
  const canvas = renderer.domElement;
  const [wide, tall] = SHOT;
  const camera = new THREE.PerspectiveCamera(20, wide / tall, 0.1, 20);
  camera.position.set(FAR, 0.66, 2.32);
  camera.lookAt(FAR, 0.565, 0);
  wall ??= new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial());
  wall.position.set(FAR, 0.6, -1.2);
  const poses = dolls.map(({ parts, skins }, i) => {
    const holder = new THREE.Group();
    holder.position.set(FAR, 0, 0);
    holder.rotation.set(-HALF, 0, 0);
    const doll = new THREE.Group();
    doll.rotation.z = i % 2 ? -0.3 : 0.3;
    holder.add(doll);
    Object.entries(parts).forEach(([bin, geometry]) => doll.add(new THREE.Mesh(geometry, skins[bin])));
    return holder;
  });
  function posing(some, act) {
    scene.add(wall, ...some);
    world.visible = false;
    const result = act();
    scene.remove(wall, ...some);
    world.visible = true;
    return result;
  }
  await stage.bound(Promise.race([posing(poses, () => renderer.compileAsync(scene, camera)), new Promise((resolve) => { setTimeout(resolve, LONGEST); })]));
  const portraits = [];
  for (const [i, pose] of poses.entries()) {
    await stage.wait(0);
    portraits.push(posing([pose], () => {
      if (canvas.width !== wide || canvas.height !== tall) {
        renderer.setPixelRatio(1);
        renderer.setSize(wide, tall, false);
      }
      wall.material.color.set(BACKS[i % BACKS.length]);
      renderer.render(scene, camera);
      return blank(wide, tall, (brush) => brush.drawImage(canvas, 0, 0));
    }));
  }
  stage.resize();
  return portraits;
}
