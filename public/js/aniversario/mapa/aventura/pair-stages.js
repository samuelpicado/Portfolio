import { solid } from './room.js';

export const SCHOOL = { half: 2.5, front: 1.2, rear: 1.26, steps: 0.27, rise: 0.06, away: 2.66, room: 2.65 };
export const RAINBOW = { back: 4.4, rest: 3.7, thick: 0.112, gap: 0.2, flat: 0.94 };
export const rainbowOf = (isWide, isSnug) => (isWide ? (isSnug ? 3 : 3.3) : 2.7);
export const pencilAt = (isWide, k, isSnug) => {
  if (isWide && !isSnug) return rainbowOf(isWide) + 0.45 + k * 0.34;
  return isWide ? 1.35 + k * 0.3 : rainbowOf(isWide) - 1.5 + k * 0.32;
};

export function settleOn({ half, front, rise, away }, { x, z }, landAt, isWide) {
  const size = isWide ? 1 : 0.86;
  const lands = Array.from({ length: 21 }, (_, i) => landAt(x + (i / 10 - 1) * half * size));
  return { x, z: z - away - front * size, y: Math.max(...lands) + rise, size };
}

export const settleSchool = (spot, landAt, isWide) => settleOn(SCHOOL, spot, landAt, isWide);

export function reserveSchool({ x, y, z, size }) {
  const { half, front, rear, steps } = SCHOOL;
  const part = (dx, dz, { hx = 0, hz = 0, r = 0, low = -2, high }) => solid(x + dx * size, z + dz * size, { hx: hx * size, hz: hz * size, r: r * size, low: y + low * size, high: y + high * size, what: 'mark' });
  return [
    part(0, (front - rear) / 2, { hx: half + 0.03, hz: (front + rear) / 2 + 0.03, high: 1.56 }), part(1.41, front + steps / 2, { hx: 0.88, hz: steps / 2, high: 0.1 }),
    part(-2.42, -0.86, { r: 0.6, low: 1.1, high: 2.05 }), part(2.45, -0.9, { r: 0.6, low: 1.3, high: 2.3 }), part(-1.64, 0.96, { hx: 0.56, hz: 0.12, low: 1.3, high: 1.8 }),
  ];
}

export function reserveShow(zone, { x, z }, y, isWide, isSnug) {
  if (zone !== 2) return [];
  const outer = rainbowOf(isWide, isSnug);
  const inner = outer - RAINBOW.gap * 5;
  const legs = [-1, 1].map((side) => solid(x + (side * (outer + inner)) / 2, z - RAINBOW.back, { hx: (outer - inner) / 2 + 0.16, hz: 0.2, low: y, high: y + 2.2, what: 'show' }));
  const arch = Array.from({ length: 9 }, (_, i) => {
    const turn = Math.PI * (0.14 + (i / 8) * 0.72);
    const reach = (outer + inner) / 2;
    return solid(x + Math.cos(turn) * reach, z - RAINBOW.back, { hx: 0.62, hz: 0.2, low: y + Math.sin(turn) * inner * 0.8, high: y + Math.sin(turn) * outer * RAINBOW.flat + 0.24, what: 'show' });
  });
  const [first, last] = [pencilAt(isWide, 0, isSnug), pencilAt(isWide, 5, isSnug)];
  return [...legs, ...arch, solid(x + (first + last) / 2, z - RAINBOW.rest, { hx: (last - first) / 2 + 0.14, hz: 0.16, low: y, high: y + 1.4, what: 'show' })];
}
