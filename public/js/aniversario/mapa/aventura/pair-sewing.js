import { clamp, mix, smooth, span } from './pair-acts.js';

export const TURN = 3;
export const HOLE = 0.13;
const PUSH = 0.55;
const [START, REACH, NEXT] = [-0.53, 2.83, 0.17];
const wave = (t) => Math.sin(clamp(t) * Math.PI);
const swirl = (spot) => Math.sin(spot * Math.PI * 2);

function dive(spot) {
  const from = spot - Math.round(spot);
  if (Math.abs(from) < HOLE) return -0.08 * Math.cos((from / HOLE) * Math.PI * 0.5);
  return 0.06 * wave(((from < 0 ? from + 1 : from) - HOLE) / (1 - HOLE * 2));
}

export function sewingAt(spot, total) {
  const turn = Math.floor(spot / TURN + 1e-9);
  const u = clamp(spot / TURN - turn);
  const base = turn * TURN;
  const [push, back] = [span(u, 0, PUSH), span(u, PUSH, 1)];
  const isPushing = back <= 0;
  const dig = mix(push, smooth(push), 0.6);
  const rise = isPushing ? 0 : wave(back ** 0.84);
  const tip = base + START + REACH * dig + NEXT * back - 0.4 * rise;
  const rest = Math.max(0, total - spot);
  const drawn = Math.min(total - HOLE, base - 1 + HOLE + TURN * smooth(span(back, 0.05, 0.54)) + (1 - HOLE * 2) * smooth(1 - clamp(rest / 1.3)));
  const calm = smooth(back);
  return {
    spot: base + u * TURN, base, dig, back, rise, tip, drawn, isPushing,
    pierced: isPushing ? tip : base + START + REACH,
    high: isPushing ? dive(tip) : mix(dive(START + REACH), dive(START), back) + 0.37 * rise,
    lean: isPushing ? mix(1.12, 0.44, dig) - 0.12 * swirl(tip) : mix(0.44 - 0.12 * swirl(START + REACH), 1.12 - 0.12 * swirl(START), calm) + 0.4 * rise,
    aside: 0.24 - 0.15 * rise,
    grip: isPushing ? 0.5 + 0.12 * dig : mix(0.62, 0.5, calm) - 0.17 * rise,
    slack: isPushing ? mix(0.34, 0.8, smooth(push)) : mix(0.8, 0.34, smooth(span(back, 0.62, 1))) * (1 - smooth(span(back, 0.02, 0.4)) * (1 - smooth(span(back, 0.62, 0.9)))),
    body: {
      lean: isPushing ? 0.27 * dig : 0.27 * (1 - smooth(span(back, 0, 0.42))) - 0.13 * rise,
      twist: isPushing ? 0.3 * dig : 0.3 * (1 - calm) - 0.34 * rise,
      crouch: isPushing ? 0.6 * dig : 0.6 * (1 - smooth(span(back, 0, 0.36))),
      look: isPushing ? 0.2 + 0.1 * dig : 0.2 + 0.1 * (1 - back) - 0.5 * rise,
    },
  };
}

export function loopOf(own, i) {
  const { back, base } = own;
  const turn = i - base + 1;
  if (turn < 0) return 1;
  const late = clamp(turn, 0, TURN - 1) * 0.1;
  const tight = smooth(span(back, 0.3 + late, 0.56 + late));
  return 1 + 0.95 * (1 - tight) - 0.3 * wave(span(back, 0.5 + late, 0.8 + late));
}
