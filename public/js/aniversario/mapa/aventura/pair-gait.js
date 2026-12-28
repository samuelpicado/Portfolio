import { clamp, mix, smooth } from './pair-acts.js';

const TAU = Math.PI * 2;
const GAITS = [
  { cadence: [5, 4.1], most: 20, reach: [0.112, 0.16], lift: [0.045, 0.095], bob: [0.02, 0.045], drop: [0.012, 0.03], sway: 0.022, roll: 0.062, splay: 0.17, wide: 0.088, stance: [0.6, 0.42], strike: 0.5, push: 0.95, toe: 0.095, heel: 0.045, pause: 0.2, raise: 0.05 },
  { cadence: [6.9, 5.4], most: 26, reach: [0.082, 0.145], lift: [0.05, 0.1], bob: [0.013, 0.05], drop: [0.004, 0.014], sway: 0.008, roll: 0.024, splay: -0.1, wide: 0.066, stance: [0.54, 0.34], strike: -0.16, push: 0.85, toe: 0.085, heel: 0.04, pause: 0.15, raise: 0.036 },
];
const STANCES = [
  [
    { feet: [[-0.096, 0, -0.3, 0], [0.104, 0.03, 0.34, 0]], hip: -0.012 },
    { feet: [[-0.094, 0.012, -0.24, 0], [0.142, 0.052, 0.62, 0]], hip: -0.03 },
    { feet: [[-0.128, 0.034, -0.5, 0], [0.09, -0.004, 0.2, 0]], hip: 0.028 },
  ],
  [
    { feet: [[-0.066, 0.008, 0.16, 0], [0.066, -0.006, -0.16, 0]], hip: 0 },
    { feet: [[-0.06, 0.012, 0.05, 0], [0.012, -0.07, -0.3, 0.85]], hip: -0.016 },
    { feet: [[-0.078, -0.004, -0.34, 0], [0.078, 0.004, 0.34, 0]], hip: 0.01 },
  ],
];

export const stanceOf = (who, i) => STANCES[who][i % STANCES[who].length];
export const ruleOf = (who) => GAITS[who];
export const cadenceOf = (who, pace, run) => {
  const { cadence, most } = GAITS[who];
  const asked = pace * mix(...cadence, run);
  return most * (1 - Math.exp(-asked / most)) * 1.12;
};
const pivot = ({ toe, heel }, pitch) => (pitch > 0 ? Math.sin(Math.min(1.4, pitch)) * toe : Math.sin(Math.min(1.4, -pitch)) * heel);

function cycle(rule, turn, run, side, out) {
  const { reach, stance, lift, strike, push, wide, splay } = rule;
  const [long, ground] = [mix(...reach, run), mix(...stance, run)];
  const at = turn - Math.floor(turn);
  const kick = push * (1 + run * 0.3);
  if (at < ground) {
    const t = at / ground;
    out.z = mix(long, -long, t);
    out.y = 0;
    out.pitch = t < 0.2 ? -strike * (1 - smooth(t / 0.2)) : kick * smooth(clamp((t - 0.55) / 0.45));
  } else {
    const t = (at - ground) / (1 - ground);
    out.z = mix(-long, long, smooth(t));
    out.y = mix(...lift, run) * Math.sin(Math.PI * t ** 0.82);
    out.pitch = mix(kick, -strike, smooth(t));
  }
  out.x = side * wide * (1 - run * 0.3);
  out.turn = side * splay * (1 - run * 0.5);
}

export function createFooting(who) {
  const rule = GAITS[who];
  const feet = [-1, 1].map((side) => ({ side, x: 0, z: 0, turn: 0, pitch: 0, t: 1, from: { x: 0, z: 0, turn: 0, pitch: 0 }, isSet: false, isDown: false }));
  const [step, goal] = [{}, {}];
  const spots = feet.map(() => ({ x: 0, y: 0, z: 0, turn: 0, pitch: 0 }));
  const taps = [];

  return {
    spots,
    move({ seconds, still, base, size, phase, walk, run, air, airy, stance, tip }) {
      taps.length = 0;
      const [sin, cos] = [Math.sin(base.turn), Math.cos(base.turn)];
      const going = smooth(clamp((walk - 0.08) / 0.4));
      const isStepping = feet.some(({ t }) => t < 1);
      const errors = feet.map((foot, k) => {
        const [x, z, turn, pitch] = stance.feet[k];
        foot.goal = { x: base.x + (cos * x + sin * z) * size, z: base.z + (-sin * x + cos * z) * size, turn: base.turn + turn, pitch };
        const [dx, dz] = [foot.goal.x - foot.x, foot.goal.z - foot.z];
        const twist = Math.atan2(Math.sin(foot.goal.turn - foot.turn), Math.cos(foot.goal.turn - foot.turn));
        return Math.hypot(dx, dz) / size + Math.abs(twist) * 0.1 + Math.abs(pitch - foot.pitch) * 0.05;
      });
      feet.forEach((foot, k) => {
        const spot = spots[k];
        const [far, other] = [errors[k], errors[1 - k]];
        if (!foot.isSet || still || air > 0.5 || far > 0.6) {
          Object.assign(foot, foot.goal, { t: 1, isSet: true });
        } else if (going < 0.5 && foot.t >= 1 && !isStepping && far > 0.032 && (far > other || (far === other && !k))) {
          Object.assign(foot.from, { x: foot.x, z: foot.z, turn: foot.turn, pitch: foot.pitch });
          foot.t = 0;
        }
        let up = 0;
        if (foot.t < 1) {
          foot.t = Math.min(1, foot.t + seconds / Math.max(0.09, rule.pause - far * 0.2));
          const t = smooth(foot.t);
          const twist = Math.atan2(Math.sin(foot.goal.turn - foot.from.turn), Math.cos(foot.goal.turn - foot.from.turn));
          foot.x = mix(foot.from.x, foot.goal.x, t);
          foot.z = mix(foot.from.z, foot.goal.z, t);
          foot.turn = foot.from.turn + twist * t;
          foot.pitch = mix(foot.from.pitch, foot.goal.pitch, t);
          up = Math.sin(foot.t * Math.PI);
          if (foot.t >= 1) taps.push({ foot: k, isSoft: true });
        }
        const [dx, dz] = [foot.x - base.x, foot.z - base.z];
        Object.assign(goal, { x: (dx * cos - dz * sin) / size, z: (dx * sin + dz * cos) / size, y: up * rule.raise, turn: foot.turn - base.turn, pitch: foot.pitch + up * 0.4 });
        const far2 = Math.hypot(goal.x, goal.z);
        if (far2 > 0.26) {
          goal.x *= 0.26 / far2;
          goal.z *= 0.26 / far2;
        }
        cycle(rule, phase / TAU + k * 0.5, run, foot.side, step);
        const twist = Math.atan2(Math.sin(goal.turn), Math.cos(goal.turn));
        spot.x = mix(goal.x, step.x, going);
        spot.y = mix(goal.y, step.y, going);
        spot.z = mix(goal.z, step.z, going);
        spot.turn = mix(twist, step.turn, going);
        spot.pitch = mix(goal.pitch, step.pitch, going) + tip * (1 - going);
        spot.y += pivot(rule, spot.pitch);
        if (going > 0.5) {
          const [x, z] = [spot.x * size, spot.z * size];
          Object.assign(foot, { x: base.x + cos * x + sin * z, z: base.z - sin * x + cos * z, turn: base.turn + spot.turn, pitch: 0, t: 1 });
        }
        if (air > 0) {
          const loose = airy(foot.side, k);
          ['x', 'y', 'z', 'turn', 'pitch'].forEach((name) => { spot[name] = mix(spot[name], loose[name], air); });
        }
        const isDown = step.y < 0.002;
        if (going > 0.3 && air < 0.4 && isDown && !foot.isDown) taps.push({ foot: k, isSoft: false });
        foot.isDown = isDown;
      });
      return taps;
    },
    leaning: () => (spots[0].x + spots[1].x) / 2,
  };
}
