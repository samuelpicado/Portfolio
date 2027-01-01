import {
  chaos, drum, orb, tint, tubeOf, web,
} from '../../base/model-parts.js';
import { pick, shiny } from '../../base/model-trinkets.js';
import { slab, TAU, THREE } from '../../base/table-set.js';
import { bulb } from './bits.js';

const skirt = web('golf fir skirt', [44, 7], (u, v) => {
  const angle = u * TAU;
  const comb = 0.5 + 0.5 * Math.cos(angle * 11);
  const reach = v * (1 - 0.15 * comb * v * v) * (1 + 0.03 * Math.cos(angle * 3));
  return [Math.cos(angle) * reach, Math.sin(angle) * reach, (1 - v) ** 0.82 - 0.1 * v * v * (1 - comb)];
}, { isRound: true, map: [3, 1], tone: (u, v) => { const shade = 0.72 + 0.34 * v; return [shade, shade, shade]; } });
const snowy = web('golf fir snow', [44, 6], (u, v) => {
  const angle = u * TAU;
  const edge = 0.79 + 0.11 * Math.sin(angle * 5 + 1) + 0.07 * Math.sin(angle * 9);
  const part = v * edge;
  const comb = 0.5 + 0.5 * Math.cos(angle * 11);
  const reach = part * (1 - 0.15 * comb * part * part) * (1 + 0.03 * Math.cos(angle * 3));
  return [Math.cos(angle) * reach, Math.sin(angle) * reach, (1 - part) ** 0.82 + 0.05 * (1 - v ** 4) + 0.004];
}, { isRound: true });

export function starOf(size, thick = 0.03) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const [turn, reach] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? size * 0.46 : size];
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(turn) * reach, Math.sin(turn) * reach);
  }
  shape.closePath();
  return slab(shape, thick, thick * 0.3, { segments: 2, curve: 1 });
}
export function fir(put, [x, y], tall, seed, {
  glow, colors, snow = 1, greens = ['#2f7f4f', '#286f45', '#358a58'], wide = tall * 0.36, star, bulbs = 26, turn = 0, z = 0,
} = {}) {
  const some = chaos(seed * 7 + 2);
  put(drum(wide * 0.16, wide * 0.14, tall * 0.22, 11, 0.01), '#6e4c33', [x, y, z + tall * 0.09], { grain: 'bark' });
  const tiers = 5;
  const spin = some(0, TAU);
  const at = (i) => {
    const part = i / (tiers - 1);
    return { low: tall * (0.15 + part * 0.6), high: tall * (0.34 - part * 0.09), reach: wide * (1 - part * 0.66) };
  };
  for (let i = 0; i < tiers; i += 1) {
    const { low, high, reach } = at(i);
    put(skirt, pick(greens, i + seed), [x, y, z + low], { size: [reach, reach, high], turn: [0, 0, spin + i * 1.1], grain: 'leaf' });
    if (snow) put(snowy, tint('#ffffff', 0.04, '#9fc0ea'), [x, y, z + low], { size: [reach * 1.015, reach * 1.015, high * 1.01], turn: [0, 0, spin + i * 1.1] });
  }
  if (glow) {
    for (let i = 0; i < bulbs; i += 1) {
      const part = (i + 0.5) / bulbs;
      const tier = Math.min(tiers - 1, Math.floor(part * tiers));
      const { low, high, reach } = at(tier);
      const angle = i * 2.39996 + spin;
      const own = 0.94;
      bulb(put, glow, [x + Math.cos(angle) * reach * own, y + Math.sin(angle) * reach * own, z + low + high * 0.07], pick(colors, i), { size: 0.018 + tall * 0.004, halo: 0.12, force: 0.36 });
    }
  }
  if (star) {
    const height = z + tall * 1.06;
    put(starOf(tall * 0.085, 0.03), star, [x, y, height], { turn: [Math.PI / 2, 0, turn, 'ZYX'], bin: 'glow' });
    glow?.(x, y, height - 0.02, tall * 0.26, star, 0.3);
  }
}
export function gift(put, [x, y, z], size, lean, color, ribbon) {
  const at = (dx, dy, dz) => [x + dx * Math.cos(lean) - dy * Math.sin(lean), y + dx * Math.sin(lean) + dy * Math.cos(lean), z + dz];
  const square = (wide, deep, high) => slab(new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector2((a * wide) / 2, (b * deep) / 2))), high, 0.006, { segments: 1, curve: 1 });
  const turn = [0, 0, lean];
  const high = size * 0.72;
  put(square(size, size, high), color, at(0, 0, high / 2), { turn, ...shiny });
  put(square(size * 1.07, size * 1.07, size * 0.2), color, at(0, 0, high + size * 0.04), { turn, ...shiny });
  put(square(size * 0.17, size * 1.09, high + size * 0.16), ribbon, at(0, 0, (high + size * 0.16) / 2), { turn });
  put(square(size * 1.09, size * 0.17, high + size * 0.16), ribbon, at(0, 0, (high + size * 0.16) / 2), { turn });
  [-1, 1].forEach((side) => put(tubeOf([[0, 0, 0], [side * 0.2, 0.04, 0.2], [side * 0.34, 0, 0.1], [side * 0.2, -0.05, 0.02], [0, 0, 0]].map(([a, b, c]) => at(a * size, b * size, high + size * (0.14 + c))), size * 0.045, { sides: 6, steps: 12 }), ribbon, [0, 0, 0]));
  put(orb(0.5, 10), ribbon, at(0, 0, high + size * 0.17), { size: size * 0.16 });
}
