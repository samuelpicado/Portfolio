import { raiseOf, RISEN } from '../map-prints.js';
import { smooth } from './pair-acts.js';
import { solid } from './room.js';

const THICK = 0.05;

export function createCards(plan) {
  const list = plan.fans.flatMap((fan, stop) => (fan ?? []).map(({ x, z, turn, size: [wide, tall] }, k) => ({
    stop, k, turn, wide, tall, x: plan.places[stop].x + x, z: plan.places[stop].z + z,
  })));
  const lying = list.map(({ stop, x, z, turn, wide, tall }) => {
    const lean = turn * 0.4;
    return { stop, lean, x: x - Math.sin(lean) * tall * 0.5, z: z - Math.cos(lean) * tall * 0.5, half: [wide / 2, tall / 2] };
  });
  return {
    flat: (progress) => lying.filter(({ stop }) => Math.abs(progress - stop) > 0.5 && Math.abs(progress - stop) < 2),
    tall: (progress) => list.filter(({ stop }) => Math.abs(progress - stop) < 0.5).flatMap(({ stop, k, x, z, turn, wide, tall }) => {
      const up = raiseOf(progress, stop, k);
      if (up < 0.5) return [];
      const [lean, deep] = [turn * (0.4 + 0.6 * up), tall * Math.cos(up * RISEN) + THICK];
      return [{ ...solid(x - Math.sin(lean) * deep * 0.5, z - Math.cos(lean) * deep * 0.5, { hx: wide / 2, hz: deep / 2, turn: lean, low: -1, high: 9 }), firm: smooth(Math.min(1, (up - 0.5) / 0.3)) }];
    }),
  };
}
