import { createPhysics } from '../comun/block-physics.js';

export const NOTE = [1.15, 0.83, 0.235];
export const FLOOR = -4.9;
export const RIM = 4.25;
const CEILING = 3.7;
const NECK = 1;
const DRAG = 0.955;
const GRAVITY = 26;
const SHELL = [
  [-4.98, 2.05], [-4.86, 2.72], [-4.62, 3.2], [-4.3, 3.47], [-3.9, 3.55], [-2, 3.55], [0.1, 3.55], [1.2, 3.47], [2.1, 3.12], [2.75, 2.66], [3.3, 2.47], [3.7, 2.48], [4.3, 2.6],
];
const FINE = 240;

const slopes = SHELL.map(([y, r], i) => {
  const [before, after] = [SHELL[Math.max(0, i - 1)], SHELL[Math.min(SHELL.length - 1, i + 1)]];
  const [into, out] = [[y - before[0], r - before[1]], [after[0] - y, after[1] - r]].map(([run, climb]) => (run ? climb / run : 0));
  return into * out > 0 ? (2 * into * out) / (into + out) : 0;
});
const table = Array.from({ length: FINE + 1 }, (_, k) => {
  const y = SHELL[0][0] + ((SHELL.at(-1)[0] - SHELL[0][0]) * k) / FINE;
  const i = Math.min(SHELL.length - 2, Math.max(0, SHELL.findIndex(([top]) => top > y) - 1));
  const [[y0, r0], [y1, r1]] = [SHELL[i], SHELL[i + 1]];
  const run = y1 - y0;
  const t = Math.min(1, (y - y0) / run);
  const [m0, m1] = [slopes[i] * run, slopes[i + 1] * run];
  const wide = r0 * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + r1 * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
  const slope = (6 * t * (t - 1) * (r0 - r1) + m0 * (1 - 4 * t + 3 * t * t) + m1 * (3 * t * t - 2 * t)) / run;
  return [wide, slope];
});

export function wallAt(height) {
  const place = Math.min(FINE, Math.max(0, ((height - SHELL[0][0]) / (SHELL.at(-1)[0] - SHELL[0][0])) * FINE));
  const i = Math.min(FINE - 1, Math.floor(place));
  const part = place - i;
  return [0, 1].map((k) => table[i][k] + (table[i + 1][k] - table[i][k]) * part);
}

export function createBowl(most) {
  const isFree = new Uint8Array(most);
  const physics = createPhysics(NOTE, {
    most,
    gravity: GRAVITY,
    floor: FLOOR,
    drag: DRAG,
    vessel: {
      isNarrow: (height) => height > NECK,
      meet([x, y, z], body) {
        if (z > RIM) return undefined;
        if (!isFree[body] && z > CEILING - 0.1) return { n: [0, 0, -1], apart: CEILING - z };
        const away = Math.hypot(x, y);
        if (away < 2.3) return undefined;
        const [wide, slope] = wallAt(z);
        const long = Math.hypot(1, slope);
        return { n: [-x / away / long, -y / away / long, slope / long], apart: (wide - away) / long };
      },
    },
  });
  return { ...physics, get isAsleep() { return physics.isAsleep; }, get knocks() { return physics.knocks; }, isFree };
}
