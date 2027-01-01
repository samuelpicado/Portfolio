import {
  box, chaos, dome, facingOut, HALF, hoop, mix, orb, pale, tint as shade, tube, tubeOf, web,
} from '../base/model-parts.js';
import { TAU } from '../base/table-set.js';
import {
  BRASS, bow, brass, linen, felt, flower, heartOf, leaf, round, shiny, straw,
} from '../base/model-trinkets.js';

export const SKINS = ['#ffe0cf', '#f7c9a9', '#dda078', '#b57450', '#855334'];
export const TINTS = {
  black: '#33272f', brown: '#6d3f27', auburn: '#8f3a26', ginger: '#d9652b', blond: '#f0c25a', grey: '#a9a3ad', white: '#f3eeec',
};
export const HEAD = 0.61;
const FRONT = -HALF;
const BOW = '#f5bb89';
const HAIR = { grain: 'hair' };
const DARK = '#2a1a26';
const near = (value, middle, wide) => Math.exp(-(((value - middle) / wide) ** 2));

function skull([x, y, z]) {
  const front = Math.max(0, -y);
  const aside = Math.abs(x);
  return 1 / Math.hypot(x / 0.18, y / 0.171, z / 0.184)
    + front * (0.01 * near(aside, 0.58, 0.28) * near(z, -0.38, 0.26) + 0.01 * near(aside, 0, 0.3) * near(z, -0.9, 0.22) - 0.005 * near(aside, 0.36, 0.15) * near(z, 0.1, 0.14) + 0.0035 * near(z, 0.42, 0.13))
    - 0.013 * near(aside, 0.72, 0.2) * near(z, -0.72, 0.2) - Math.max(0, y) * 0.016 * near(z, -0.75, 0.3);
}
const dirOf = (angle, polar) => [Math.cos(angle) * Math.sin(polar), Math.sin(angle) * Math.sin(polar), Math.cos(polar)];
const onSkull = (way, out = 0) => { const reach = skull(way) + out; return way.map((value) => value * reach); };
const bent = (one, two, part) => {
  const wide = Math.acos(Math.max(-1, Math.min(1, one.reduce((sum, value, i) => sum + value * two[i], 0))));
  if (wide < 1e-3) return one;
  return one.map((value, i) => (value * Math.sin((1 - part) * wide) + two[i] * Math.sin(part * wide)) / Math.sin(wide));
};
function solve(x, z) {
  let y = -0.16;
  for (let i = 0; i < 6; i += 1) {
    const length = Math.hypot(x, y, z);
    y = -Math.sqrt(Math.max(1e-6, skull([x / length, y / length, z / length]) ** 2 - x * x - z * z));
  }
  return y;
}
const faces = new Map();
function faceAt(x, z) {
  const name = `${x.toFixed(4)} ${z.toFixed(4)}`;
  if (!faces.has(name)) {
    const step = 0.004;
    const [across, up] = [(solve(x + step, z) - solve(x - step, z)) / (2 * step), (solve(x, z + step) - solve(x, z - step)) / (2 * step)];
    const length = Math.hypot(across, 1, up);
    faces.set(name, { spot: [x, solve(x, z), z], way: [across / length, -1 / length, up / length] });
  }
  return faces.get(name);
}
const onFace = (x, z, lift = 0) => { const { spot, way } = faceAt(x, z); return spot.map((value, i) => value + way[i] * lift); };
const sticker = (put) => (geometry, color, x, z, { lift = 0, spin = 0, ...options } = {}) => put(geometry, color, onFace(x, z, lift), { turn: facingOut(faceAt(x, z).way, spin), ...options });

const dense = (part, by) => part + (by * Math.sin(part * TAU)) / TAU;
const face = () => web('face', [40, 28], (u, v) => onSkull(dirOf(HALF + dense(u, 0.5) * TAU, Math.max(0.001, dense(v, 0.36) * Math.PI))), {
  isRound: true,
  tone(u, v, [x, y, z]) {
    if (y > 0) return [0.97, 0.95, 0.95];
    const cheek = near(Math.abs(x), 0.104, 0.034) * near(z, -0.05, 0.027);
    const nose = near(x, 0, 0.03) * near(z, -0.03, 0.03) * 0.4;
    const hollow = near(Math.abs(x), 0.05, 0.02) * near(z, 0.03, 0.03) * 0.09 + Math.max(0, -z - 0.13) * 1.4;
    const warm = cheek + nose;
    return [1.02 - hollow, 1 - warm * 0.34 - hollow * 1.3, 1 - warm * 0.27 - hollow * 1.2];
  },
});

const [EYE, LEVEL] = [0.066, 0.012];
const [LID, TALL, DEEP] = [0.0292, 0.0335, 0.0108];
const lidEdge = (cut, x) => cut - 0.3 * x * x;
function eye(stick, look, skin, side) {
  const at = [side * EYE, LEVEL];
  const mirror = (size = 1) => [side * size, size, size];
  if (look.isVictim) {
    [-0.785, 0.785].forEach((spin) => stick(tube('shut', [[-0.026, 0, 0.004], [0, 0, 0.007], [0.026, 0, 0.004]], (part) => 0.0052 + 0.0022 * Math.sin(part * Math.PI), { sides: 6, steps: 5 }), '#43322d', at[0], at[1], { spin }));
    return;
  }
  const cut = look.isOld ? 0.34 : look.isShe ? 0.58 : 0.46;
  stick(dome(14), '#fffdfb', ...at, { size: [0.027, 0.0312, 0.008], lift: 0.0005, ...shiny });
  const [ix, iz] = [at[0] - side * 0.0022, at[1] - 0.0012];
  stick(dome(14), shade(look.eyes, 0.55, '#191312'), ix, iz, { size: [0.0212, 0.0252, 0.0062], lift: 0.0037, ...shiny });
  stick(dome(14), look.eyes, ix, iz - 0.0008, { size: [0.0178, 0.0215, 0.006], lift: 0.005, ...shiny });
  stick(dome(9), pale(look.eyes, 0.36), ix, iz - 0.0115, { size: [0.0115, 0.0068, 0.0042], lift: 0.0069, ...shiny });
  stick(dome(10), '#1b0f18', ix, iz + 0.001, { size: [0.0108, 0.0138, 0.0054], lift: 0.0069, ...shiny });
  stick(dome(8), '#ffffff', ix + 0.0068, iz + 0.0112, { size: [0.0064, 0.0074, 0.003], lift: 0.0118, ...shiny });
  stick(dome(6), '#ffffff', ix - 0.0072, iz - 0.0098, { size: [0.0033, 0.0038, 0.002], lift: 0.0112, ...shiny });
  const lidTone = look.isShe ? shade(skin, 0.24, '#c55b64') : shade(skin, 0.1, '#7a3a2a');
  stick(web(`lid ${cut}`, [9, 4], (u, v) => {
    const x = (u * 2 - 1);
    const high = Math.sqrt(Math.max(0, 1 - x * x * 0.98));
    const y = mix(Math.min(high, lidEdge(cut, x)), high, v);
    return [x * LID, y * TALL, Math.sqrt(Math.max(0, 1 - x * x * 0.98 - y * y * 0.98)) * DEEP + 0.0018 * (1 - v)];
  }), lidTone, ...at, { lift: 0.0008, grain: 'skin' });
  const lash = Array.from({ length: 7 }, (_, i) => {
    const x = -0.97 + (i / 6) * (look.isShe ? 2.06 : 1.94);
    const y = Math.min(Math.sqrt(Math.max(0, 1 - Math.min(1, x * x))), lidEdge(cut, x)) + (look.isShe && i === 6 ? 0.2 : 0);
    return [x * LID, y * TALL, Math.sqrt(Math.max(0, 1 - Math.min(1, x * x) * 0.98 - y * y * 0.98)) * DEEP + 0.0016];
  });
  stick(tube(`lash ${cut} ${Boolean(look.isShe)}`, lash, (part) => (look.isShe ? 0.0022 + part * 0.0016 : 0.0019), { sides: 5, steps: 9 }), DARK, ...at, { size: mirror(), lift: 0.0012 });
  if (look.isShe) {
    [[0.016, 0.018, 0.0055, 0.011], [0.0225, 0.0125, 0.0105, 0.0085], [0.0275, 0.006, 0.0125, 0.004]].forEach(([x, y, right, up], i) => stick(tube(`eyelash ${i}`, [[x, y, 0.006], [x + right * 0.6, y + up * 0.5, 0.008], [x + right, y + up, 0.0065]], (part) => 0.0019 * (1.1 - part), { sides: 4, steps: 3, isOpen: true }), DARK, ...at, { size: mirror(), lift: 0.002 }));
  }
  if (look.isOld) [-0.35, 0, 0.35].forEach((lean, i) => stick(tube(`crow ${i}`, [[0, 0, 0], [0.009, lean * 0.02, 0], [0.017, lean * 0.05, 0]], 0.0011, { sides: 4, steps: 3 }), shade(skin, 0.3, '#8a4a3a'), side * 0.107, LEVEL + lean * 0.02, { size: mirror(), lift: 0.0005 }));
}

function mouth(stick, look, skin) {
  const at = [0, -0.079];
  const lip = look.isShe ? shade(skin, 0.6, '#be3b46') : shade(skin, 0.42, '#b8434e');
  if (look.isVictim) {
    stick(orb(1, 10), '#5f282d', 0, -0.082, { size: [0.014, 0.0175, 0.005], ...shiny });
    stick(hoop(0.0155, 0.0034, 12), lip, 0, -0.082, { size: [0.98, 1.2, 1], lift: 0.002 });
    return;
  }
  const kind = look.mouth ?? 'smile';
  if (kind === 'grin') {
    const shape = (u, v, low) => { const x = u * 2 - 1; return [x * 0.034, 0.008 * x * x - v * low * Math.sqrt(Math.max(0, 1 - x * x)), 0]; };
    stick(web('open mouth', [12, 3], (u, v) => shape(u, v, 0.031)), '#6a262c', ...at, { lift: 0.0022 });
    stick(web('tongue', [8, 2], (u, v) => [(u * 2 - 1) * 0.017, -0.017 - v * 0.0115 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) - (1 - v) * -0.004 * Math.cos((u - 0.5) * 3), 0.0008]), '#ea8876', ...at, { lift: 0.0026, ...shiny });
    stick(web('teeth', [12, 2], (u, v) => { const [x, y, z] = shape(u, v, 0.0105); return [x * 0.95, y - 0.0006, z + 0.0012]; }), '#ffffff', ...at, { lift: 0.0027, ...shiny });
    stick(tube('grin top', [[-0.036, 0.0095, 0], [-0.018, 0.003, 0], [0, 0.0005, 0], [0.018, 0.003, 0], [0.036, 0.0095, 0]], 0.0034, { sides: 5, steps: 10 }), lip, ...at, { lift: 0.003 });
    stick(tube('grin low', [[-0.035, 0.008, 0], [-0.026, -0.014, 0], [0, -0.0235, 0], [0.026, -0.014, 0], [0.035, 0.008, 0]], (part) => 0.0024 + 0.0024 * Math.sin(part * Math.PI), { sides: 5, steps: 12 }), lip, ...at, { lift: 0.003 });
    return;
  }
  const lean = kind === 'smirk' ? 0.16 : 0;
  const line = kind === 'smirk' ? [[-0.026, -0.001, 0], [-0.008, -0.0045, 0.001], [0.014, -0.001, 0.001], [0.033, 0.0105, 0]] : [[-0.033, 0.0085, 0], [-0.017, -0.0015, 0.001], [0, -0.0048, 0.001], [0.017, -0.0015, 0.001], [0.033, 0.0085, 0]];
  if (look.isShe) {
    stick(tube('lip top', [[-0.027, 0.0065, 0], [-0.0085, 0.0048, 0.001], [0, 0.0014, 0.001], [0.0085, 0.0048, 0.001], [0.027, 0.0065, 0]], (part) => 0.0024 + 0.0034 * Math.sin(part * Math.PI) ** 0.7, { sides: 6, steps: 12, flat: 0.8 }), shade(lip, 0.08), ...at, { lift: 0.0012 });
    stick(tube('lip low', [[-0.0235, 0.004, 0], [-0.011, -0.0065, 0.001], [0, -0.009, 0.0015], [0.011, -0.0065, 0.001], [0.0235, 0.004, 0]], (part) => 0.0022 + 0.0046 * Math.sin(part * Math.PI), { sides: 6, steps: 10, flat: 0.8 }), lip, ...at, { lift: 0.0012, ...shiny });
  } else stick(tube('chin shade', [[-0.012, -0.0165, 0], [0, -0.019, 0], [0.012, -0.0165, 0]], (part) => 0.0008 + 0.0022 * Math.sin(part * Math.PI), { sides: 5, steps: 5 }), shade(skin, 0.24, '#b8434e'), ...at, { lift: 0.0002 });
  stick(tube(`smile ${kind}`, line, (part) => 0.0014 + 0.0019 * Math.sin(part * Math.PI) ** 0.6, { sides: 5, steps: 10 }), '#6e2f34', ...at, { lift: look.isShe ? 0.0046 : 0.0016, spin: lean });
  [-1, 1].forEach((side) => { if (kind !== 'smirk' || side > 0) stick(orb(0.0042, 6), shade(skin, 0.3, '#a8434a'), side * 0.0355, at[1] + 0.0115, { size: [0.9, 1.1, 0.5] }); });
}

function ears(put, look, skin) {
  [-1, 1].forEach((side) => {
    const at = [side * 0.174, 0.012, -0.008];
    put(orb(1, 12), shade(skin, 0.05, '#c0503a'), at, { size: [0.019, 0.032, 0.043], turn: [0.12, 0, side * -0.34], grain: 'skin' });
    put(tube('helix', [[0, -0.02, -0.022], [0, -0.012, 0.03], [0, 0.012, 0.043], [0, 0.031, 0.022], [0, 0.026, -0.012], [0, 0.006, -0.036]], (part) => 0.0072 - part * 0.002, { sides: 6, steps: 12 }), pale(skin, 0.06), [at[0] + side * 0.012, at[1], at[2]], { turn: [0.12, 0, side * -0.34], grain: 'skin' });
    put(orb(1, 8), shade(skin, 0.36, '#8a3428'), [at[0] + side * 0.0165, at[1] - 0.001, at[2] + 0.005], { size: [0.006, 0.013, 0.02], turn: [0.2, 0, side * -0.34] });
    if (!look.isShe || look.isVictim) return;
    if (look.isOld) put(orb(0.013, 12), '#fff6f0', [side * 0.186, 0.002, -0.058], shiny);
    else {
      put(orb(0.0075, 8), BRASS, [side * 0.187, 0.004, -0.048], brass);
      put(tube('earring', Array.from({ length: 8 }, (_, i) => [0, Math.sin(i * 0.785) * 0.0165, Math.cos(i * 0.785) * 0.0165]), 0.0034, { sides: 5, steps: 14, isLoop: true, up: [1, 0, 0] }), BRASS, [side * 0.189, 0.003, -0.069], brass);
    }
  });
}

function strand(put, color, one, two, {
  out = 0.01, bulge = 0.01, wide = 0.02, flat = 0.5, tail = [], steps = 5, tip = 0.25, sway = 0, thick,
} = {}) {
  const across = [one[1] * two[2] - one[2] * two[1], one[2] * two[0] - one[0] * two[2], one[0] * two[1] - one[1] * two[0]];
  const line = [0, 0.3, 0.62, 1].map((part) => {
    const spot = onSkull(bent(one, two, part), out + bulge * Math.sin(part * (tail.length ? 2.4 : Math.PI)));
    return spot.map((value, i) => value + across[i] * sway * Math.sin(part * Math.PI));
  });
  line.push(...tail);
  put(tubeOf(line, thick ?? ((part) => wide * (part < 0.3 ? mix(0.45, 1, part / 0.3) : part > 0.6 ? mix(1, tip, ((part - 0.6) / 0.4) ** 1.5) : 1)), { sides: 5, steps: steps + tail.length * 2, flat, up: (spot) => spot.toArray() }), color, [0, 0, 0], HAIR);
}
const hairline = (angle, grow = 0) => {
  const front = -Math.sin(angle);
  return grow + (front > 0 ? mix(1.46, 0.79, front ** 0.7) : mix(1.46, 2.2, (-front) ** 0.8));
};
const shades = (tint, some) => { return shade(tint, 0).multiplyScalar(some(0.78, 1.34)); };
function scalp(put, tint, out = 0.009) {
  put(web(`scalp ${out}`, [30, 8], (u, v) => {
    const angle = HALF + u * TAU;
    return onSkull(dirOf(angle, Math.max(0.001, v * hairline(angle))), out * (1 - v ** 6) - 0.004 * v ** 6);
  }, { isRound: true, map: [1.1, 0.3] }), shade(tint, 0.14), [0, 0, 0], HAIR);
}
function mane(put, tint, some, {
  count = 22, crown = [HALF, 0.3], swirl = 0.3, wide = 0.027, out = 0.01, bulge = 0.012, reach = 0, skip, tail, sway = 0, tip, flat, start = 0.1,
} = {}) {
  const top = dirOf(...crown);
  round(count, (angle, i) => {
    if (skip?.(angle)) return;
    const goal = angle + swirl * (1 + some(-0.2, 0.2)) * (Math.sin(angle) < 0.2 ? 1 : 0.4);
    const end = dirOf(goal, hairline(goal) + reach + some(-0.05, 0.05));
    strand(put, shades(tint, some), bent(top, end, start), end, {
      out, bulge: bulge * some(0.7, 1.3), wide: wide * some(0.88, 1.14), sway: sway * some(0.6, 1.4) * (i % 2 ? 1 : 0.7), tail: tail?.(goal, i), tip, flat,
    });
  }, 0.13);
}
const curl = (kind) => tube(`curl ${kind}`, Array.from({ length: 11 }, (_, i) => {
  const angle = i * 0.95 + kind;
  const reach = 0.62 - i * 0.035;
  return [Math.cos(angle) * reach, Math.sin(angle) * reach, -0.42 + i * 0.1];
}), (part) => 0.3 - part * 0.1, { sides: 4, steps: 10 });
function curls(put, tint, some, spots) {
  spots.forEach(([x, y, z, size], i) => {
    const length = Math.hypot(x, y, z) || 1;
    put(curl(i % 4), shades(tint, some), [x, y, z], { size, turn: facingOut([x / length, y / length, z / length], i * 1.7), grain: 'hair' });
  });
}

export const HAIRS = {
  bald(put, tint, some, { tint: name }) {
    if (name !== 'white') return;
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 13; i += 1) {
        const angle = -0.42 + (i / 12) * (Math.PI + 0.84) + (row % 2) * 0.12;
        const start = dirOf(angle, 1.28 + row * 0.24);
        strand(put, shades(tint, some), start, dirOf(angle + 0.1, 1.62 + row * 0.26), { out: 0.004 + row * 0.004, bulge: 0.028, wide: 0.021, steps: 4 });
      }
    }
    [-0.16, 0.02, 0.18].forEach((lean, i) => put(tubeOf([onSkull(dirOf(HALF, 0.3), 0), [lean * 0.2, 0.02 + i * 0.01, 0.206], [lean * 0.5, -0.03, 0.214 - i * 0.006]], (part) => 0.004 * (1.1 - part), { sides: 4, steps: 5 }), tint, [0, 0, 0], HAIR));
  },
  short(put, tint, some, { hat }) {
    scalp(put, tint);
    mane(put, tint, some, { count: 24, swirl: 0.75, wide: 0.026, bulge: hat ? 0.003 : 0.014, out: hat ? 0.004 : 0.01 });
    if (hat) return;
    [-0.75, -0.42, -0.08, 0.26, 0.58].forEach((lean, i) => strand(put, shades(tint, some), dirOf(FRONT + 1.05 - i * 0.05, 0.5), dirOf(FRONT + lean - 0.16, 0.86), { out: 0.016, bulge: 0.03 - i * 0.002, wide: 0.031, tip: 0.35 }));
  },
  bun(put, tint, some) {
    scalp(put, tint);
    const top = dirOf(HALF, 0.42);
    round(24, (angle) => strand(put, shades(tint, some), dirOf(angle, hairline(angle)), bent(top, dirOf(angle, hairline(angle)), 0.14), { out: 0.002, bulge: 0.02, wide: 0.025, tip: 0.6 }), 0.13);
    const base = onSkull(top, 0.045);
    put(orb(0.078, 16), shade(tint, 0.16), base, HAIR);
    for (let i = 0; i < 9; i += 1) {
      const turn = (i / 9) * TAU;
      const [way, up] = [[Math.cos(turn), Math.sin(turn) * 0.93, Math.sin(turn) * -0.36], [0, 0.36, 0.93]];
      put(tubeOf(Array.from({ length: 5 }, (_, k) => {
        const part = (k / 4) * 2.3 - 0.35;
        const twist = part * 0.7;
        const [c, s] = [Math.cos(turn + twist), Math.sin(turn + twist)];
        const side = [c, s * 0.93, s * -0.36];
        return base.map((value, j) => value + side[j] * Math.sin(part + 0.35) * 0.088 + up[j] * (Math.cos(part + 0.35) * 0.082 + 0.006));
      }), (part) => 0.019 * (1.02 - part * 0.35), { sides: 6, steps: 9, flat: 0.7, up: way }), shades(tint, some), [0, 0, 0], HAIR);
    }
    put(tubeOf(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU; return [Math.cos(a) * 0.066, base[1] - 0.03 + Math.sin(a) * 0.062, base[2] - 0.048 - Math.sin(a) * 0.026]; }), 0.0125, { sides: 7, steps: 26, isLoop: true, up: [0, 0, 1] }), BOW, [0, 0, 0], linen);
    [-1, 1].forEach((side) => {
      put(tubeOf([onSkull(dirOf(FRONT + side * 0.98, 1.06), 0.008), [side * 0.186, -0.075, 0.03], [side * 0.182, -0.07, -0.03], [side * 0.194, -0.058, -0.075]], (part) => 0.0088 * (1.1 - part), { sides: 5, steps: 9 }), tint, [0, 0, 0], HAIR);
    });
  },
  curly(put, tint, some, { hat }) {
    scalp(put, tint, 0.022);
    const spots = [];
    for (let i = 0; i < 84; i += 1) {
      const z = 1 - (i / 83) * 1.5;
      const angle = i * 2.39996;
      const polar = Math.acos(z);
      if (polar > hairline(angle, 0.16)) continue;
      const out = 0.026 + (i % 3) * 0.006;
      if (hat && polar < 1) continue;
      spots.push([...onSkull(dirOf(angle, polar), out), some(0.036, 0.044)]);
    }
    curls(put, tint, some, spots);
  },
  puffs(put, tint, some) {
    scalp(put, tint);
    [-1, 1].forEach((side) => {
      const hub = dirOf(side > 0 ? 0.24 : Math.PI - 0.24, 0.74);
      for (let i = 0; i < 13; i += 1) {
        const angle = FRONT + side * (0.06 + (i / 12) * 3);
        const start = i < 7 ? dirOf(angle, hairline(angle)) : dirOf(HALF - side * 0.02, 2.1 - (i - 6) * 0.3);
        strand(put, shades(tint, some), start, bent(hub, start, 0.16), { out: 0.004, bulge: 0.013, wide: 0.022, tip: 0.6 });
      }
      const heart = onSkull(hub, 0.075);
      put(orb(0.074, 14), shade(tint, 0.2), heart, HAIR);
      const spots = [];
      for (let i = 0; i < 34; i += 1) {
        const z = 1 - (i / 33) * 2;
        const flat = Math.sqrt(1 - z * z);
        const way = [Math.cos(i * 2.4) * flat, Math.sin(i * 2.4) * flat, z];
        if (way[0] * hub[0] + way[1] * hub[1] + way[2] * hub[2] < -0.72) continue;
        spots.push({ way, size: some(0.024, 0.031) });
      }
      spots.forEach(({ way, size }, i) => put(curl(i % 4), shades(tint, some), heart.map((value, k) => value + way[k] * 0.08), { size, turn: facingOut(way, i * 1.3), grain: 'hair' }));
      const tie = onSkull(hub, 0.012);
      put(hoop(0.05, 0.012, 20), '#ffd15c', tie, { turn: facingOut(hub), ...linen });
      [0.5, 2.6, 4.7].forEach((angle) => {
        const turn = facingOut(hub);
        const [c, s] = [Math.cos(angle) * 0.055, Math.sin(angle) * 0.055];
        put(orb(0.0155, 10), ['#f47f6a', '#7fd0c8', '#ff8f5a'][Math.floor(angle / 2)], [tie[0] + c * Math.cos(turn[1]), tie[1] + s, tie[2] - c * Math.sin(turn[1]) * 0.8], shiny);
      });
    });
    put(tubeOf(Array.from({ length: 6 }, (_, i) => onSkull(dirOf(i < 2 ? FRONT : HALF, Math.abs(0.86 - i * 0.5)), 0.0135)), 0.0022, { sides: 4, steps: 14, up: (spot) => spot.toArray() }), '#7a4a3a');
  },
  bob(put, tint, some, { hat }) {
    scalp(put, tint);
    const isOpen = (angle) => Math.sin(angle) < -0.64;
    mane(put, tint, some, {
      count: 30, swirl: 0, wide: 0.031, bulge: hat ? 0.004 : 0.016, out: hat ? 0.005 : 0.012, skip: isOpen, tip: 0.5, flat: 0.55,
      tail(angle) {
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const spread = s < 0 ? 0.012 : 0;
        return [[c * (0.203 + spread), s * 0.196, -0.05], [c * (0.207 + spread), s * 0.2, -0.105], [c * 0.183, s * 0.17 - 0.004, -0.158]];
      },
    });
    for (let i = 0; i < 9; i += 1) {
      const lean = (i - 4) * 0.2;
      strand(put, shades(tint, some), dirOf(FRONT + lean * 0.7, 0.36), dirOf(FRONT + lean, 1.13 - Math.abs(lean) * 0.07), { out: hat ? 0.005 : 0.012, bulge: hat ? 0.006 : 0.017, wide: 0.0215, tip: 0.55 });
    }
  },
  long(put, tint, some, { hat }) {
    scalp(put, tint);
    const part = 0.34;
    mane(put, tint, some, {
      count: 30, swirl: 0, wide: 0.031, bulge: hat ? 0.004 : 0.015, out: hat ? 0.005 : 0.012, skip: (angle) => Math.sin(angle) < -0.52, tip: 0.3, sway: 0.006,
      tail(angle, i) {
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const wave = i % 2 ? 0.012 : -0.01;
        const low = -0.3 - 0.05 * Math.max(0, s) - (i % 3) * 0.012;
        return [[c * 0.205, s * 0.2 + 0.004, -0.07], [c * (0.213 + wave), s * 0.215 + 0.02, -0.15], [c * (0.205 - wave), s * 0.225 + 0.04, -0.23], [c * (0.19 + wave), s * 0.225 + 0.058, low]];
      },
    });
    for (let i = 0; i < 10; i += 1) {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      strand(put, shades(tint, some), dirOf(FRONT + part, 0.78 - row * 0.15), dirOf(FRONT + part + side * (side > 0 ? 0.95 : 1.36), 1.17 + row * 0.03), {
        out: hat ? 0.005 : 0.012, bulge: hat ? 0.006 : 0.02, wide: 0.027, tip: 0.4, tail: [[side * 0.196, -0.075 + row * 0.018, -0.03], [side * 0.2, -0.058 + row * 0.018, -0.11 - row * 0.012]],
      });
    }
  },
  braid(put, tint, some, look, bare) {
    scalp(put, tint);
    const hub = dirOf(0.5, 1.9);
    round(24, (angle) => {
      const start = dirOf(angle, hairline(angle));
      if (Math.sin(angle) < 0.2) strand(put, shades(tint, some), dirOf(FRONT + 0.34 * Math.sign(Math.cos(angle) || 1), 0.7 - 0.2 * Math.abs(Math.cos(angle))), dirOf(angle + 0.12 * Math.sign(Math.cos(angle)), hairline(angle) + 0.08), { out: 0.012, bulge: 0.02, wide: 0.029 });
      strand(put, shades(tint, some), dirOf(angle, 0.2), bent(start, hub, 0.2), { out: 0.008, bulge: 0.012, wide: 0.028 });
    }, 0.13);
    const path = [[0.15, 0.12, 0.6], [0.19, 0.06, 0.53], [0.192, -0.03, 0.465], [0.16, -0.105, 0.4], [0.13, -0.135, 0.33], [0.112, -0.142, 0.262]];
    const line = (part) => { const spot = Math.min(4.999, part * 5); const i = Math.floor(spot); return path[i].map((value, k) => mix(value, path[i + 1][k], spot - i)); };
    for (let i = 0; i < 15; i += 1) {
      const part = i / 14;
      const [here, there] = [line(Math.max(0, part - 0.03)), line(Math.min(1, part + 0.03))];
      const side = i % 2 ? 1 : -1;
      const thick = 0.034 - part * 0.009;
      const way = there.map((value, k) => value - here[k]);
      const out = [here[0] * 0.8, here[1] * 1.2, 0.05];
      const length = Math.hypot(...out);
      const across = [way[1] * out[2] - way[2] * out[1], way[2] * out[0] - way[0] * out[2], way[0] * out[1] - way[1] * out[0]];
      const span = Math.hypot(...across) || 1;
      const middle = line(part);
      const spot = (along, wide, lift) => middle.map((value, k) => value + (way[k] / Math.hypot(...way)) * along + (across[k] / span) * side * wide + (out[k] / length) * lift);
      bare(tubeOf([spot(-thick * 0.9, thick * 0.95, -0.004), spot(-thick * 0.1, thick * 0.72, 0.013), spot(thick * 0.85, -thick * 0.25, 0.005)], (at) => thick * (0.42 + 0.34 * Math.sin(at * Math.PI)), { sides: 6, steps: 5, up: out }), shades(tint, some), [0, 0, 0], HAIR);
    }
    bare(orb(0.02, 10), BOW, [0.11, -0.143, 0.25], { size: [1.05, 1, 0.8], ...linen });
    bow(bare, [0.11, -0.166, 0.25], BOW, 0.042, [HALF, 0, 0]);
    for (let i = 0; i < 7; i += 1) bare(tubeOf([[0.11, -0.143, 0.25], [0.11 + (i - 3) * 0.005, -0.146, 0.222], [0.108 + (i - 3) * 0.0075, -0.142, 0.19 + Math.abs(i - 3) * 0.004]], (at) => 0.0085 * (1.15 - at), { sides: 5, steps: 4 }), shades(tint, some), [0, 0, 0], HAIR);
  },
  spiky(put, tint, some) {
    scalp(put, tint);
    mane(put, tint, some, { count: 20, swirl: 0.2, wide: 0.026, bulge: 0.01 });
    const tufts = [[FRONT, 0.86], [FRONT - 0.5, 0.88], [FRONT + 0.5, 0.88], [FRONT - 0.98, 0.92], [FRONT + 0.98, 0.92], [FRONT - 0.3, 0.5], [FRONT + 0.34, 0.5], [0, 0.72], [Math.PI, 0.72], [HALF, 0.1], [0.6, 0.7], [HALF + 0.98, 0.7], [HALF, 0.78], [0.2, 1.08], [Math.PI - 0.2, 1.08], [HALF - 0.6, 1.2], [HALF + 0.6, 1.2]];
    tufts.forEach(([angle, polar], i) => {
      const way = dirOf(angle, polar);
      const [base, top] = [onSkull(way, 0.004), onSkull(way, 0.085 + (i % 3) * 0.014)];
      const lift = 0.026 + (i % 2) * 0.008;
      put(tubeOf([base, base.map((value, k) => mix(value, top[k], 0.5) + (k === 2 ? lift * 0.4 : 0)), [top[0] * 0.98, top[1] - 0.012, top[2] + lift]], (part) => 0.045 * (1 - part) ** 0.8 + 0.002, { sides: 7, steps: 6 }), shades(tint, some), [0, 0, 0], HAIR);
    });
  },
  wavy(put, tint, some) {
    scalp(put, tint);
    mane(put, tint, some, { count: 22, swirl: 0.5, wide: 0.029, bulge: 0.018, sway: 0.02 });
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 8 - row; i += 1) {
        const lean = (i - (7 - row) / 2) * 0.24;
        const start = dirOf(FRONT + lean + 0.14, 0.84 - row * 0.16);
        const from = onSkull(start, 0.004);
        const high = 0.043 - (lean + 0.1) ** 2 * 0.034 - row * 0.004;
        const wave = (i % 2 ? 0.012 : -0.008);
        put(tubeOf([from, [from[0] * 1.06 + 0.006, from[1] - 0.026, from[2] + high * 0.9], [from[0] * 1.04 - 0.02 + wave, from[1] * 0.72, from[2] + high * 1.18 + 0.01], [from[0] * 0.94 - 0.04 - wave, from[1] * 0.2, 0.196 + high * 0.3 - from[0] ** 2 * 1.4], onSkull(dirOf(HALF + lean + 0.5, 0.42), 0.012)], (part) => 0.031 * (part < 0.25 ? 0.62 + part * 1.5 : 1 - ((part - 0.25) / 0.75) ** 2 * 0.6), { sides: 6, steps: 10, flat: 0.62, up: (spot) => spot.toArray() }), shades(tint, some), [0, 0, 0], HAIR);
      }
    }
  },
};

export function beard(put, look, tint, some) {
  if (look.beard === 'full') {
    [[1.72, 7, 0.024], [1.96, 8, 0.036], [2.2, 7, 0.046], [2.44, 5, 0.052]].forEach(([polar, half, out], row) => {
      for (let i = -half; i <= half; i += 1) {
        const lean = (i / half) * (1.5 - row * 0.14);
        const start = onSkull(dirOf(FRONT + lean, polar), 0.001);
        if (Math.abs(start[0]) < 0.052 && start[2] > -0.108) continue;
        const drop = 0.05 + 0.03 * Math.cos(lean);
        const end = [start[0] * 0.94 + some(-0.008, 0.008), start[1] - out * Math.cos(lean) * 0.8, start[2] - drop];
        const middle = [mix(start[0], end[0], 0.5) * 1.05, mix(start[1], end[1], 0.55) - 0.014 * Math.cos(lean), mix(start[2], end[2], 0.45)];
        put(tubeOf([start, middle, end], (part) => 0.0195 * (part < 0.4 ? 0.75 + part * 0.6 : 1 - (part - 0.4) * 1.2), { sides: 5, steps: 4, flat: 0.75 }), shades(tint, some), [0, 0, 0], HAIR);
      }
    });
    [-0.012, 0, 0.012].forEach((x) => put(tubeOf([onFace(x, -0.106, 0.001), onFace(x * 1.3, -0.124, 0.012)], (part) => 0.0075 * (1.1 - part * 0.7), { sides: 5, steps: 3 }), shades(tint, some), [0, 0, 0], HAIR));
  }
  if (!look.beard) return;
  const isCurled = look.beard === 'moustache';
  [-1, 1].forEach((side) => {
    const sweep = isCurled ? [[0.003, -0.053], [0.026, -0.05], [0.052, -0.06], [0.078, -0.057], [0.09, -0.04], [0.082, -0.029]] : [[0.003, -0.052], [0.026, -0.05], [0.05, -0.063], [0.068, -0.084]];
    [[0, 0.0115, 0.006], [-0.006, 0.0085, 0.0095], [0.0055, 0.0075, 0.0085]].forEach(([low, thick, lift], i) => put(tubeOf(sweep.slice(0, i ? 4 : undefined).map(([x, z]) => onFace(side * x, z + low, lift)), (part) => thick * (part < 0.25 ? 0.7 + part * 1.2 : 1 - ((part - 0.25) / 0.75) ** 1.6 * 0.8), { sides: 6, steps: 11, flat: 0.8 }), shades(tint, some), [0, 0, 0], HAIR));
  });
}

export function glasses(put, look) {
  const color = look.isOld ? BRASS : look.tint === 'black' ? '#d98a2b' : look.tint === 'auburn' ? '#42312c' : '#5b2f1e';
  const coat = look.isOld ? brass : shiny;
  const stick = sticker(put);
  const rim = look.isShe && !look.isOld ? tube('cat rim', Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * TAU;
    const flick = Math.max(0, Math.cos(angle - 0.62)) ** 5;
    return [Math.cos(angle) * 0.043 + flick * 0.014, Math.sin(angle) * 0.041 + flick * 0.012, 0];
  }), 0.0052, { sides: 6, steps: 34, isLoop: true, up: [0, 0, 1] }) : tube(`round rim ${Boolean(look.isOld)}`, Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * TAU) * 0.044, Math.sin((i / 12) * TAU) * 0.044, 0]), look.isOld ? 0.0034 : 0.0052, { sides: 6, steps: 34, isLoop: true, up: [0, 0, 1] });
  [-1, 1].forEach((side) => {
    stick(rim, color, side * 0.0655, LEVEL + 0.001, { lift: 0.021, size: [side, 1, 1], ...coat });
    const hinge = onFace(side * 0.113, LEVEL + 0.014, 0.02);
    put(tubeOf([hinge, [side * 0.176, -0.085, LEVEL + 0.018], [side * 0.19, 0.0, LEVEL + 0.02], [side * 0.19, 0.03, LEVEL]], 0.0042, { sides: 5, steps: 9 }), color, [0, 0, 0], coat);
    put(orb(0.0052, 7), BRASS, hinge, brass);
    put(orb(0.0055, 7), '#fff1ea', onFace(side * 0.02, LEVEL - 0.014, 0.012), { size: [0.6, 1, 1.4] });
    stick(tube('glint', [[-0.026, 0.012, 0], [-0.018, 0.024, 0], [-0.007, 0.03, 0]], (part) => 0.0024 * Math.sin((0.1 + part * 0.8) * Math.PI), { sides: 4, steps: 5 }), '#ffffff', side * 0.0655, LEVEL, { lift: 0.022, ...shiny });
  });
  put(tubeOf([onFace(-0.0235, LEVEL + 0.008, 0.021), onFace(0, LEVEL + 0.014, 0.02), onFace(0.0235, LEVEL + 0.008, 0.021)], 0.0046, { sides: 6, steps: 7 }), color, [0, 0, 0], coat);
}

const profiled = (line, part) => {
  const spot = Math.min(line.length - 1.001, part * (line.length - 1));
  const i = Math.floor(spot);
  const own = spot - i;
  const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
  return b.map((value, k) => 0.5 * (2 * value + (c[k] - a[k]) * own + (2 * a[k] - 5 * value + 4 * c[k] - d[k]) * own ** 2 + (3 * value - a[k] - 3 * c[k] + d[k]) * own ** 3));
};
const blocked = (name, line, {
  rings = 16, sides = 44, wave = (angle, r, z) => [r, z], map = [2, 1],
} = {}) => web(`hat ${name}`, [rings, sides], (u, v) => {
  const angle = HALF + v * TAU;
  const [r, z] = wave(angle, ...profiled(line, u));
  return [Math.cos(angle) * r, Math.sin(angle) * r, z];
}, { map: [map[1], map[0]] });
const ringOf = (name, radius, thick, z = () => 0, sides = 40) => tube(`ring ${name}`, Array.from({ length: 16 }, (_, i) => { const angle = HALF + (i / 16) * TAU; const r = typeof radius === 'function' ? radius(angle) : radius; return [Math.cos(angle) * r, Math.sin(angle) * r, z(angle)]; }), thick, { sides: 6, steps: sides, isLoop: true, up: [0, 0, 1] });
const banded = (name, radius, tall, at = () => 0) => web(`hat band ${name}`, [2, 40], (u, v) => {
  const angle = HALF + v * TAU;
  const r = radius + 0.004 * Math.sin(u * Math.PI);
  return [Math.cos(angle) * r, Math.sin(angle) * r, u * tall + at(angle)];
}, { map: [0.1, 1.2] });

export const HATS = {
  straw(put) {
    const rows = 11;
    const wave = (angle, r, z) => {
      const out = Math.max(0, (r - 0.2) / 0.1);
      return [r + 0.0024 * Math.sin((r + z) * rows * 26) * (r > 0.03 ? 1 : 0), z + out * (0.014 * Math.sin(angle * 2 + 0.7) + 0.016 * Math.cos(angle * 3)) + (r < 0.12 ? 0.012 * Math.sin(angle) ** 2 * (r / 0.12) : 0)];
    };
    put(blocked('straw', [[0.001, 0.202], [0.07, 0.206], [0.13, 0.2], [0.17, 0.165], [0.186, 0.11], [0.193, 0.07], [0.212, 0.052], [0.25, 0.048], [0.283, 0.046], [0.306, 0.052]], { rings: 28, sides: 40, wave, map: [1.6, 0.5] }), '#f0cf83', [0, 0, 0], straw);
    put(banded('straw', 0.1935, 0.034), '#c0392f', [0, 0, 0.066], linen);
    put(ringOf('straw rim', 0.306, 0.0058, (angle) => 0.052 + 1.06 * (0.014 * Math.sin(angle * 2 + 0.7) + 0.016 * Math.cos(angle * 3))), '#d9ae58', [0, 0, 0], straw);
    for (let i = 0; i < 16; i += 1) {
      const angle = i * 2.4;
      const base = 0.052 + 1.06 * (0.014 * Math.sin(angle * 2 + 0.7) + 0.016 * Math.cos(angle * 3));
      put(tubeOf([[Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, base], [Math.cos(angle + 0.05) * 0.323, Math.sin(angle + 0.05) * 0.323, base + ((i % 3) - 1) * 0.008]], 0.0018, { sides: 3, steps: 1 }), '#f7dd9c', [0, 0, 0]);
    }
    flower(put, [0.148, -0.135, 0.092], '#ffffff', 0.034, { petals: 9, lean: [HALF - 0.5, 0.5] });
    flower(put, [0.178, -0.094, 0.086], '#ffd15c', 0.024, { petals: 7, lean: [HALF - 0.6, 0.8] });
    leaf(put, [0.12, -0.158, 0.088], [HALF, 0, 2.7], 0.05, '#5a9a4a');
  },
  cloche(put, { trim }) {
    const raise = (angle, r, z) => {
      const front = Math.max(0, -Math.sin(angle)) ** 1.4;
      const low = Math.max(0, Math.min(1, (0.1 - z) / 0.16));
      return [r + front * low * 0.014, z + front * low * 0.128 - (1 - front) * low * 0.012];
    };
    const dye = '#7b2229';
    put(blocked('cloche', [[0.001, 0.214], [0.08, 0.209], [0.145, 0.178], [0.188, 0.112], [0.204, 0.04], [0.208, 0.002], [0.219, -0.03], [0.241, -0.048]], { rings: 18, wave: raise, map: [1.4, 0.6] }), dye, [0, 0, 0], felt);
    const [edge] = [(angle) => raise(angle, 0.241, -0.048)];
    put(ringOf('cloche edge', (angle) => edge(angle)[0], 0.0052, (angle) => edge(angle)[1]), shade(dye, 0.2), [0, 0, 0], linen);
    [0.006, 0.05].forEach((z, i) => put(ringOf(`cloche ribbon ${i}`, (angle) => raise(angle, 0.2065, z)[0] + 0.003, i ? 0.0042 : 0.015, (angle) => raise(angle, 0.2, z + 0.014)[1]), i ? pale(trim, 0.3) : trim, [0, 0, 0], linen));
    const spot = [0.186, -0.118, 0.086];
    [0, 1, 2, 3, 4].forEach((i) => leaf(put, spot, [0, -0.4, i * 1.25 - 1.6], 0.062, '#5f7f4a'));
    flower(put, spot, '#ffe6b0', 0.054, { petals: 9, lean: [HALF - 0.75, 0.85], heart: '#e0407f' });
    flower(put, [0.204, -0.066, 0.112], '#ff9ecb', 0.034, { petals: 7, lean: [0.5, 1.1] });
    [0, 1].forEach((i) => put(tubeOf([[0.19, -0.08, 0.1], [0.2, 0.0, 0.17], [0.17, 0.09, 0.2 + i * 0.02]], (part) => 0.011 * Math.sin((0.08 + part * 0.88) * Math.PI) ** 0.7, { sides: 5, steps: 8, flat: 0.25 }), i ? '#fff3df' : trim, [0, i * 0.02, 0], HAIR));
  },
  wide(put, { trim }) {
    const wave = (angle, r, z) => {
      const out = Math.max(0, (r - 0.2) / 0.13);
      return [r, z + out * (0.026 * Math.sin(angle * 2 + 2.2) + 0.008 * Math.sin(angle * 5) + 0.03 * Math.max(0, -Math.sin(angle)))];
    };
    const dye = '#1c7f82';
    put(blocked('wide', [[0.001, 0.21], [0.07, 0.212], [0.13, 0.2], [0.173, 0.16], [0.19, 0.102], [0.194, 0.076], [0.214, 0.064], [0.26, 0.062], [0.33, 0.052]], { rings: 20, sides: 52, wave, map: [2, 0.7] }), dye, [0, 0, 0], felt);
    const edge = (angle) => wave(angle, 0.33, 0.052)[1];
    put(ringOf('wide edge', 0.33, 0.0055, edge, 56), trim, [0, 0, 0], linen);
    put(banded('wide', 0.1945, 0.04), trim, [0, 0, 0.074], linen);
    bow(put, [0.155, -0.14, 0.1], trim, 0.082, [HALF - 0.45, 0.35, 0.55]);
    put(heartOf(0.034, 0.008), '#ce4853', [0.166, -0.156, 0.104], { turn: [HALF - 0.4, 0.4, 0.4], ...shiny });
  },
  cap(put) {
    const dye = '#e8503a';
    const line = [[0.001, 0.212], [0.08, 0.205], [0.146, 0.172], [0.188, 0.106], [0.2, 0.05], [0.2, 0.034]];
    put(blocked('cap', line, { rings: 12, sides: 36, map: [1.4, 0.6] }), dye, [0, 0, 0], linen);
    round(6, (angle) => {
      const seam = Array.from({ length: 7 }, (_, i) => { const [r, z] = profiled(line, i / 6); return [Math.cos(angle) * (r + 0.0015), Math.sin(angle) * (r + 0.0015), z + 0.0015]; });
      put(tubeOf(seam, 0.0027, { sides: 4, steps: 9, up: (spot) => spot.toArray() }), shade(dye, 0.24));
    }, FRONT + TAU / 12);
    put(orb(0.0155, 10), '#fff3df', [0, 0, 0.216], { size: [1, 1, 0.6], ...linen });
    put(web('visor', [14, 6], (u, v) => {
      const angle = HALF + (u - 0.5) * 2.1;
      const reach = 0.198 + v * 0.115 * Math.cos((u - 0.5) * 2.7) ** 0.6;
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.04 - v * 0.03 + 0.03 * ((u - 0.5) * 2) ** 2 * -v];
    }), '#c63d2b', [0, 0, 0], linen);
    [0.4, 0.7].forEach((part) => put(tube(`visor stitch ${part}`, Array.from({ length: 7 }, (_, i) => {
      const angle = HALF + (i / 6 - 0.5) * 1.9;
      const reach = 0.198 + part * 0.115 * Math.cos((i / 6 - 0.5) * 2.45) ** 0.6;
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.0425 - part * 0.03 - 0.03 * ((i / 6 - 0.5) * 1.8) ** 2 * part];
    }), 0.0018, { sides: 4, steps: 12 }), '#ffd9c0'));
    put(web('cap gap', [10, 3], (u, v) => { const angle = FRONT + (u - 0.5) * 0.92; const high = 0.036 + v * 0.05 * Math.sqrt(Math.max(0, 1 - ((u - 0.5) * 2) ** 2)); return [Math.cos(angle) * 0.2035, Math.sin(angle) * 0.2035, high]; }), '#6d3f27', [0, 0, 0], HAIR);
    put(tube('cap strap', Array.from({ length: 6 }, (_, i) => { const angle = FRONT + (i / 5 - 0.5) * 1; return [Math.cos(angle) * 0.205, Math.sin(angle) * 0.205, 0.038]; }), 0.0065, { sides: 6, steps: 10 }), shade(dye, 0.16), [0, 0, 0], linen);
    [-1, 0, 1].forEach((side) => put(orb(0.0052, 7), BRASS, [side * 0.024, -0.211, 0.038], brass));
    for (let i = 0; i < 4; i += 1) put(tubeOf([[(i - 1.5) * 0.026, -0.198, 0.066], [(i - 1.5) * 0.034 + 0.008, -0.214, 0.062], [(i - 1.5) * 0.044 + 0.016, -0.206, 0.03 - (i % 2) * 0.008]], (part) => 0.0145 * (1.08 - part), { sides: 6, steps: 5, flat: 0.6 }), i % 2 ? '#6d3f27' : '#7d4b30', [0, 0, 0], HAIR);
  },
  top(put, { tie }) {
    const dye = '#3d2747';
    const wave = (angle, r, z) => [r * (1 - 0.0 * angle), z + Math.max(0, (r - 0.185) / 0.07) * 0.02 * Math.cos(angle * 2)];
    put(blocked('top', [[0.001, 0.372], [0.1, 0.374], [0.158, 0.372], [0.169, 0.36], [0.158, 0.27], [0.158, 0.18], [0.172, 0.098], [0.182, 0.088], [0.218, 0.092], [0.246, 0.106], [0.252, 0.12]], { rings: 24, sides: 44, wave, map: [1.4, 0.8] }), dye, [0, 0, 0], { ...shiny, grain: 'felt' });
    put(ringOf('top edge', 0.252, 0.006, (angle) => 0.12 + 0.019 * Math.cos(angle * 2)), shade(dye, 0.25), [0, 0, 0], shiny);
    put(ringOf('top lid', 0.1665, 0.004, () => 0.367), pale(dye, 0.18), [0, 0, 0], shiny);
    put(banded('top', 0.1675, 0.05), tie, [0, 0, 0.104], linen);
    put(box(0.034, 0.012, 0.05, 0.006, 0.004), shade(tie, 0.14), [0.171, 0.006, 0.129], { turn: [0, 0, HALF], ...linen });
    [0, 1].forEach((i) => put(tubeOf([[0.172, -0.01 + i * 0.012, 0.13], [0.196, 0.0 + i * 0.03, 0.21], [0.18, 0.05 + i * 0.03, 0.285 - i * 0.03]], (part) => 0.0165 * Math.sin((0.08 + part * 0.9) * Math.PI) ** 0.7, { sides: 5, steps: 9, flat: 0.22 }), i ? '#ffd27a' : '#f5bb89', [0, 0, 0], HAIR));
  },
};
const HATTED = { straw: [-0.24, 0, 0], cloche: [-0.1, 0, 0], wide: [-0.24, 0.1, 0], cap: [-0.12, 0, 0], top: [-0.24, 0.07, 0] };

export function drawHead(put, look, { bare, tilted }) {
  const skin = SKINS[look.skin];
  const tint = TINTS[look.tint];
  const some = chaos(look.name.length * 7 + look.name.charCodeAt(1));
  const stick = sticker(put);
  put(face(), skin, [0, 0, 0], { grain: 'skin' });
  ears(put, look, skin);
  [-1, 1].forEach((side) => {
    eye(stick, look, skin, side);
    const thick = (look.brow ?? (look.isShe ? 0.72 : 1)) * 0.0072;
    stick(tube(`brow ${thick}`, [[-0.029, -0.004, 0], [-0.012, 0.0045, 0.001], [0.01, 0.0062, 0.001], [0.03, -0.0035, 0]], (part) => thick * (part < 0.2 ? 0.75 + part : 0.95 - ((part - 0.2) / 0.8) ** 1.5 * 0.72), { sides: 6, steps: 9, flat: 0.6 }), shade(tint, look.tint === 'white' ? 0.12 : 0.18), side * 0.0665, LEVEL + (look.isVictim ? 0.052 : 0.054), {
      size: [side, 1, 1], lift: 0.0026, spin: look.isVictim ? side * 0.24 : look.mouth === 'smirk' && side > 0 ? 0.16 : side * -0.03, ...HAIR,
    });
  });
  const blush = shade(skin, 0.13, '#e0563f');
  put(orb(0.0245, 12), blush, onFace(0, -0.03, 0.0085), { size: [1, 0.92, 0.86], grain: 'skin' });
  [-1, 1].forEach((side) => {
    put(orb(0.0125, 8), blush, onFace(side * 0.0185, -0.036, 0.003), { size: [1, 0.9, 0.8], grain: 'skin' });
    if (look.isFreckled) [[0.062, -0.034], [0.074, -0.044], [0.086, -0.034], [0.096, -0.046], [0.068, -0.054], [0.084, -0.056], [0.052, -0.042]].forEach(([x, z], i) => stick(orb(0.0026, 5), shade(skin, 0.42, '#a85a2c'), side * x, z, { size: [1, 1, 0.3], lift: 0.0002 * i }));
    if (look.isOld) stick(tube('fold', [[0, 0.018, 0], [0.007, 0.002, 0], [0.006, -0.018, 0]], (part) => 0.0014 * Math.sin((0.1 + part * 0.8) * Math.PI), { sides: 4, steps: 5 }), shade(skin, 0.3, '#8a4a3a'), side * 0.046, -0.054, { size: [side, 1, 1] });
  });
  if (look.isOld && look.hair === 'bald') [0.098, 0.115].forEach((z) => stick(tube('worry', [[-0.04, 0, 0], [0, 0.004, 0.004], [0.04, 0, 0]], (part) => 0.0015 * Math.sin((0.1 + part * 0.8) * Math.PI), { sides: 4, steps: 7 }), shade(skin, 0.26, '#8a4a3a'), 0, z));
  if (look.hasMole) stick(orb(0.0036, 6), '#4a2620', 0.05, -0.066, { size: [1, 1, 0.5] });
  mouth(stick, look, skin);
  beard(put, look, tint, some);
  HAIRS[look.hair](put, tint, some, look, bare);
  if (look.glasses) glasses(put, look);
  if (look.hat) HATS[look.hat](tilted(put, [0, 0, 0.08], HATTED[look.hat], [0, 0.006, 0.004]), look);
}
