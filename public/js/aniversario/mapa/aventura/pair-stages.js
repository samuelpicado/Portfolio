import { solid } from './room.js';

export const STREET = { step: 1.16, back: 3.05, deep: 0.34, size: 1.02, more: 0.22 };
export const RAINBOW = { back: 4.4, rest: 3.7, thick: 0.112, gap: 0.2, flat: 0.94 };
export const streetOf = (isWide) => (isWide ? 9 : 5);
export const rainbowOf = (isWide) => (isWide ? 3.3 : 2.7);
export const pencilAt = (isWide, k) => (isWide ? rainbowOf(isWide) + 0.45 + k * 0.34 : rainbowOf(isWide) - 1.5 + k * 0.32);

export function reserveShow(zone, { x, z }, y, isWide) {
  if (zone === 0) {
    const half = ((streetOf(isWide) - 1) / 2) * STREET.step + 0.72;
    return [solid(x, z - STREET.back - STREET.deep / 2 + 0.14, { hx: half, hz: 0.78, low: y, high: y + 1.6, what: 'show' })];
  }
  if (zone !== 2) return [];
  const outer = rainbowOf(isWide);
  const inner = outer - RAINBOW.gap * 5;
  const legs = [-1, 1].map((side) => solid(x + (side * (outer + inner)) / 2, z - RAINBOW.back, { hx: (outer - inner) / 2 + 0.16, hz: 0.2, low: y, high: y + 2.2, what: 'show' }));
  const arch = Array.from({ length: 9 }, (_, i) => {
    const turn = Math.PI * (0.14 + (i / 8) * 0.72);
    const reach = (outer + inner) / 2;
    return solid(x + Math.cos(turn) * reach, z - RAINBOW.back, { hx: 0.62, hz: 0.2, low: y + Math.sin(turn) * inner * 0.8, high: y + Math.sin(turn) * outer * RAINBOW.flat + 0.24, what: 'show' });
  });
  const [first, last] = [pencilAt(isWide, 0), pencilAt(isWide, 5)];
  return [...legs, ...arch, solid(x + (first + last) / 2, z - RAINBOW.rest, { hx: (last - first) / 2 + 0.14, hz: 0.16, low: y, high: y + 1.4, what: 'show' })];
}
