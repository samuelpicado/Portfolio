import { clamp, smooth, span } from './pair-acts.js';

const TAU = Math.PI * 2;
export const bell = (t) => Math.sin(clamp(t) * Math.PI);
export const hold = (t, rise = 0.2, fall = 0.8) => Math.min(smooth(clamp(t / rise)), 1 - smooth(clamp((t - fall) / (1 - fall))));
const settle = (t, pace = 40, fade = 9) => (t > 0 ? Math.sin(t * pace) * Math.exp(-t * fade) : 0);
const at = (e, x, y, z, out = 0.9) => [x, y, z, out, e];
const mix = (from, to, t) => from + (to - from) * t;

const HIP = [0.182, 0.372, 0.02, 1.35];
const WAIST = [0.158, 0.348, 0.015, 1.3];

export const SOLO = [
  {
    comb: [2.9, (g, t) => {
      const e = hold(t, 0.2, 0.74);
      const back = smooth(span(t, 0.24, 0.42)) * (1 - smooth(span(t, 0.42, 0.5))) + smooth(span(t, 0.5, 0.68));
      g.hold = at(e, 0.1 + back * 0.03, 0.89 + Math.sin(back * Math.PI * 0.7) * 0.07, 0.17 - back * 0.16, 1.2);
      g.hair = [-0.5 * back * e + settle(t - 0.74, 34, 7) * 0.3, Math.sin(t * 40) * 0.05 * e, back * 0.4 * e];
      g.head[0] = 0.12 * hold(t, 0.14, 0.4) - 0.16 * smooth(span(t, 0.5, 0.62)) * (1 - smooth(span(t, 0.84, 1)));
      g.head[2] = -0.14 * e;
      g.eyes[1] = 0.9 * hold(t, 0.1, 0.6);
      g.quirk = t > 0.7 && t < 0.95 ? 2 : 0;
      g.brow = 0.4 * e;
      g.mouth = t < 0.66 ? 'flat' : 'smile';
      g.joy = t > 0.74 && t < 0.92;
    }],
    yawn: [3.2, (g, t) => {
      const e = hold(t, 0.34, 0.68);
      g.hold = at(hold(t, 0.28, 0.76), 0.03, 0.675, 0.215, 0.9);
      g.head[0] = -0.3 * e + 0.12 * bell(span(t, 0.7, 1));
      g.head[2] = 0.1 * e;
      g.body[0] = -0.1 * e;
      g.squash = -0.75 * e + 0.5 * bell(span(t, 0.7, 0.9));
      g.lift = 0.04 * e;
      g.shut = e;
      g.brow = 0.8 * e;
      g.mouth = e > 0.3 ? 'oh' : 'flat';
      g.gape = 1 + e * 0.5;
    }],
    hum: [3.8, (g, t, time) => {
      const e = hold(t, 0.12, 0.9);
      const beat = Math.sin(time * 6.4);
      g.hold = at(hold(t, 0.12, 0.88), ...HIP);
      g.body[2] = beat * 0.07 * e;
      g.head[2] = -beat * 0.12 * e;
      g.head[0] = Math.abs(beat) * 0.09 * e;
      g.feet = [undefined, [0, 0, 0, -0.5 * Math.max(0, Math.sin(time * 12.8)) * e]];
      g.hair = [Math.abs(beat) * 0.1 * e, 0, 0];
      g.joy = e > 0.8;
      g.emote = 'note';
    }],
    lookout: [3, (g, t) => {
      const e = hold(t, 0.16, 0.84);
      const scan = Math.sin(span(t, 0.12, 0.8) * TAU);
      g.hold = at(e, 0.1, 0.845, 0.2, 1.3);
      g.head[1] = scan * 0.7 * e;
      g.body[1] = scan * 0.26 * e;
      g.body[0] = 0.1 * e;
      g.eyes[0] = scan * 0.8 * e;
      g.lift = 0.045 * e;
      g.brow = t > 0.7 ? 0.8 * e : -0.5 * e;
      g.mouth = t > 0.76 ? 'laugh' : 'flat';
      g.emote = t > 0.7 ? 'wow' : undefined;
    }],
    watch: [3.4, (g, t, time) => {
      const e = hold(t, 0.16, 0.8);
      const tap = hold(span(t, 0.34, 0.66), 0.2, 0.8);
      const knock = Math.max(0, Math.sin(time * 13)) * tap;
      const shrug = hold(span(t, 0.68, 1), 0.2, 0.62);
      g.holds = [tap > 0 ? at(tap, -0.055, 0.535 - knock * 0.022, 0.215, 0.7) : undefined, shrug > 0.05 ? at(Math.max(e, shrug), mix(0.045, 0.27, shrug), mix(0.5, 0.47, shrug), mix(0.2, 0.13, shrug), 0.9) : at(e, 0.045, 0.5, 0.2, 1)];
      g.head[0] = 0.34 * e * (1 - shrug);
      g.head[1] = 0.16 * e;
      g.head[2] = -0.1 * e + 0.2 * shrug;
      g.eyes = [0.3 * e, -0.9 * e * (1 - shrug)];
      g.squash = -0.3 * shrug;
      g.brow = t < 0.62 ? -0.35 * e : 0.8 * shrug;
      g.quirk = t < 0.5 && e > 0.5 ? 1 : 0;
      g.mouth = t < 0.62 ? 'flat' : t < 0.76 ? 'oh' : 'smile';
      g.gape = 0.7;
      g.emote = t > 0.4 && t < 0.66 ? 'ask' : undefined;
    }],
    laces: [4, (g, t, time) => {
      const e = hold(t, 0.2, 0.78);
      const tie = hold(span(t, 0.24, 0.7), 0.16, 0.86);
      const pull = Math.sin(time * 11) * tie;
      g.crouch = 1.7 * e;
      g.body[0] = 0.62 * e;
      g.body[1] = 0.16 * e;
      g.head[0] = 0.22 * e;
      g.eyes[1] = -0.8 * e;
      g.feet = [[-0.01 * e, 0, -0.07 * e, 0.3 * e], [0, 0, 0.075 * e, 0]];
      g.holds = [at(e, -0.05 + Math.max(0, pull) * 0.035, 0.19 + Math.max(0, pull) * 0.03, 0.18, 0.5), at(e, 0.1 + Math.max(0, pull) * 0.035, 0.19 + Math.max(0, pull) * 0.03, 0.18, 0.5)];
      g.lift = 0.12 * bell(span(t, 0.84, 0.96));
      g.squash = 0.7 * bell(span(t, 0.78, 0.86));
      g.brow = t < 0.8 ? -0.3 * e : 0.7;
      g.mouth = t < 0.8 ? 'flat' : 'laugh';
      g.hair = [0.24 * e, 0, 0];
    }],
    kick: [2.5, (g, t) => {
      const e = hold(t, 0.14, 0.86);
      const back = smooth(span(t, 0.2, 0.42)) * (1 - smooth(span(t, 0.44, 0.52)));
      const out = smooth(span(t, 0.45, 0.52)) * (1 - smooth(span(t, 0.6, 0.76)));
      g.hold = at(e, ...HIP);
      g.feet = [undefined, [0.02 * out, back * 0.05 + out * 0.085, back * -0.13 + out * 0.18, back * 0.9 - out * 0.7]];
      g.body[0] = back * 0.12 - out * 0.16;
      g.body[2] = 0.06 * (back + out);
      g.head[0] = 0.24 * hold(t, 0.12, 0.46) - 0.14 * smooth(span(t, 0.5, 0.6)) * (1 - smooth(span(t, 0.8, 0.96)));
      g.eyes[1] = -0.8 * hold(t, 0.1, 0.46) + 0.5 * bell(span(t, 0.5, 0.9));
      g.brow = t > 0.5 ? 0.9 * bell(span(t, 0.5, 0.96)) : -0.3 * back;
      g.mouth = t < 0.5 ? 'flat' : t < 0.74 ? 'oh' : 'smile';
      g.gape = 0.8;
      g.puff = t > 0.47 && t < 0.52;
    }],
    stretch: [3.4, (g, t) => {
      const e = hold(t, 0.16, 0.86);
      const side = Math.sin(span(t, 0.14, 0.86) * TAU);
      g.holds = [at(e, 0.15, 0.93, -0.02, 1), at(e, 0.15, 0.93, -0.02, 1)];
      g.body[2] = side * -0.2 * e;
      g.head[2] = side * -0.12 * e;
      g.squash = -0.55 * e;
      g.lift = 0.03 * e;
      g.shut = Math.abs(side) > 0.6 ? e : 0;
      g.mouth = t < 0.84 ? 'flat' : 'smile';
      g.brow = 0.3 * e;
    }],
    muscle: [3.2, (g, t, time) => {
      const e = hold(t, 0.18, 0.8);
      const pump = Math.max(0, Math.sin(time * 7.6)) * hold(span(t, 0.2, 0.78));
      g.fist = 0.95 * e;
      g.holds = [at(e, 0.225 - pump * 0.03, 0.72 + pump * 0.02, 0.03, 1.5), at(e, 0.225 - pump * 0.03, 0.72 + pump * 0.02, 0.03, 1.5)];
      g.squash = -0.3 * e - pump * 0.5;
      g.head[1] = (t < 0.5 ? 0.5 : -0.5) * e;
      g.eyes[0] = (t < 0.5 ? 0.8 : -0.8) * e;
      g.brow = -0.4 * pump + (t > 0.78 ? 0.7 : 0);
      g.quirk = e > 0.5 ? (t < 0.5 ? 2 : 1) : 0;
      g.mouth = t < 0.74 ? 'flat' : 'laugh';
      g.joy = t > 0.8 && t < 0.95;
      g.emote = t > 0.3 && t < 0.8 ? 'star' : undefined;
    }],
    heels: [2.8, (g, t, time) => {
      const e = hold(t, 0.14, 0.84);
      const rock = Math.sin(time * 5.4);
      g.holds = [at(e, 0.14, 0.315, 0.075, 0.9), at(e, 0.14, 0.315, 0.075, 0.9)];
      g.body[0] = rock * 0.09 * e;
      g.head[0] = -rock * 0.06 * e;
      g.lift = Math.max(0, rock) * 0.04 * e;
      g.feet = [0, 1].map(() => [0, 0, 0, Math.min(0, rock) * 0.5 * e]);
      g.eyes = [Math.sin(t * TAU) * 0.8 * e, 0.5 * e];
      g.mouth = t > 0.2 && t < 0.8 ? 'oh' : 'smile';
      g.gape = 0.5;
      g.emote = t > 0.25 ? 'note' : undefined;
    }],
  },
  {
    twirl: [2.4, (g, t) => {
      const e = hold(t, 0.24, 0.78);
      const wind = bell(span(t, 0, 0.2));
      g.turn = smooth(span(t, 0.14, 0.78)) * TAU * 2 - wind * 0.5;
      g.free = [0, 1.05 * e, 0.12 * e];
      g.bend = [0, -0.5 * e];
      g.lift = bell(span(t, 0.14, 0.78)) * 0.15;
      g.squash = 0.9 * wind + 0.7 * bell(span(t, 0.78, 0.94)) - 0.3 * e;
      g.flare = 0.5 * e;
      g.joy = e > 0.4;
      g.mouth = 'laugh';
      g.body[2] = settle(t - 0.8, 34, 8) * 0.14;
    }],
    tuck: [2.7, (g, t) => {
      const e = hold(t, 0.2, 0.78);
      const slide = smooth(span(t, 0.28, 0.6));
      g.isOne = true;
      g.hold = at(e, 0.13 + slide * 0.055, 0.75 - slide * 0.02, 0.18 - slide * 0.15, 1.2);
      g.hair = [0, 0, 0.9 * slide * (1 - smooth(span(t, 0.86, 1)))];
      g.head[2] = 0.2 * e;
      g.head[0] = 0.1 * e;
      g.head[1] = 0.16 * e;
      g.eyes = [0.5 * e, -0.5 * hold(t, 0.1, 0.5) + 0.3 * bell(span(t, 0.6, 1))];
      g.shut = Math.abs(t - 0.58) < 0.06 ? 1 : 0;
      g.brow = 0.35 * e;
      g.mouth = 'smile';
      g.joy = t > 0.68 && t < 0.92;
    }],
    brush: [3.6, (g, t) => {
      const e = hold(t, 0.14, 0.84);
      const stroke = (span(t, 0.14, 0.84) * 3) % 1;
      const down = smooth(clamp(stroke / 0.72)) * (1 - smooth(clamp((stroke - 0.78) / 0.22)));
      g.fist = 0.62 * e;
      g.holds = [at(e, 0.165, 0.66 - down * 0.24, 0.125, 0.9), at(e, -0.1 - down * 0.02, 0.6 - down * 0.22, 0.17, 0.8)];
      g.head[2] = 0.3 * e;
      g.head[1] = -0.16 * e;
      g.body[2] = 0.06 * e;
      g.eyes = [-0.5 * e, -0.7 * e];
      g.hair = [0, -0.24 * e, 0];
      g.shut = t > 0.4 && t < 0.62 ? 0.9 : 0;
      g.brow = 0.2 * e;
      g.mouth = 'smile';
      g.emote = t > 0.3 && t < 0.8 ? 'note' : undefined;
    }],
    flip: [2.5, (g, t) => {
      const down = smooth(span(t, 0.06, 0.32)) * (1 - smooth(span(t, 0.36, 0.5)));
      const up = smooth(span(t, 0.36, 0.52)) * (1 - smooth(span(t, 0.66, 0.92)));
      g.head[0] = 0.5 * down - 0.34 * up;
      g.head[2] = 0.36 * down - 0.2 * up;
      g.head[1] = -0.4 * down + 0.36 * up;
      g.body[0] = 0.3 * down - 0.12 * up;
      g.body[1] = -0.2 * down + 0.2 * up;
      g.hair = [bell(span(t, 0.36, 0.72)) * 1.15, bell(span(t, 0.36, 0.7)) * 0.4, 0];
      g.isOne = true;
      g.hold = at(hold(span(t, 0.34, 1), 0.2, 0.6), 0.21, 0.8, 0.02, 1.3);
      g.squash = 0.8 * down - 0.3 * up;
      g.shut = t < 0.44 && down > 0.4 ? 1 : 0;
      g.brow = 0.5 * up;
      g.quirk = up > 0.4 ? 1 : 0;
      g.mouth = t < 0.4 ? 'flat' : 'smile';
      g.joy = t > 0.6 && t < 0.86;
      g.emote = t > 0.46 ? 'star' : undefined;
    }],
    peek: [2.9, (g, t) => {
      const e = hold(t, 0.2, 0.82);
      const side = Math.cos(clamp(span(t, 0.4, 0.56)) * Math.PI);
      g.head[2] = 0.36 * e * side;
      g.body[2] = -0.16 * e * side;
      g.aside = -0.05 * e * side;
      g.eyes = [-side * 0.7 * e, 0.2 * e];
      g.brow = 0.6 * e;
      g.hold = at(e, 0.035, 0.44, 0.15, 1);
      g.shut = Math.abs(t - 0.48) < 0.05 ? 1 : 0;
      g.feet = side > 0 ? [undefined, [0.03 * e * side, 0.045 * e * side, 0, 0.5 * e * side]] : [[0.03 * e * side, -0.045 * e * side, 0, -0.5 * e * side]];
    }],
    sneeze: [3, (g, t) => {
      const build = Math.max(bell(span(t, 0.08, 0.24)) * 0.5, smooth(span(t, 0.26, 0.5))) * (t < 0.52 ? 1 : 0);
      const burst = t < 0.52 ? 0 : Math.exp(-(t - 0.52) * 14);
      const shy = hold(span(t, 0.66, 1), 0.2, 0.7);
      g.head[0] = -0.34 * build + 0.5 * burst;
      g.body[0] = -0.16 * build + 0.36 * burst;
      g.squash = -0.8 * build + 1.5 * burst - settle(t - 0.56, 36, 8) * 0.6;
      g.lift = t > 0.52 ? bell(span(t, 0.52, 0.62)) * 0.12 : 0;
      g.hair = [0.5 * burst, 0, 0];
      g.flare = 0.5 * burst;
      g.shut = build > 0.5 || burst > 0.25 ? 1 : 0;
      g.brow = 0.9 * build + (t > 0.62 ? 0.8 * shy : 0);
      g.hold = t < 0.6 ? at(Math.max(build * 0.9, burst), 0.045, 0.62, 0.2, 1) : at(shy, 0.03, 0.635, 0.2, 1);
      g.mouth = t < 0.62 ? 'oh' : 'smile';
      g.gape = 0.6 + build * 0.5;
      g.puff = t > 0.52 && t < 0.56;
      g.joy = t > 0.78 && t < 0.94;
    }],
    nails: [3.2, (g, t, time) => {
      const e = hold(t, 0.18, 0.82);
      const far = smooth(span(t, 0.36, 0.52));
      const tilt = Math.sin(time * 5) * 0.012 * far;
      g.holds = [undefined, at(e, 0.04 + far * 0.03 + tilt, 0.5 + far * 0.12, 0.17 + far * 0.14, 0.7)];
      g.head[2] = (-0.12 + far * 0.3) * e;
      g.head[0] = 0.14 * e * (1 - far);
      g.head[1] = 0.14 * e;
      g.eyes = [0.4 * e, -0.5 * e * (1 - far)];
      g.body[0] = -0.1 * far * e;
      g.brow = 0.5 * far * e;
      g.mouth = t < 0.42 ? 'flat' : 'smile';
      g.joy = t > 0.62 && t < 0.86;
      g.emote = t > 0.44 ? 'star' : undefined;
    }],
    bounce: [2.6, (g, t, time) => {
      const e = hold(t, 0.12, 0.84);
      const jump = Math.abs(Math.sin(time * 9.6));
      g.holds = [at(e, 0.05, 0.575 + jump * 0.01, 0.165, 1.2), at(e, 0.05, 0.575 + jump * 0.01, 0.165, 1.2)];
      g.lift = jump * 0.09 * e;
      g.squash = (0.35 - jump) * 0.9 * e;
      g.head[2] = Math.sin(time * 4.8) * 0.12 * e;
      g.shut = 0;
      g.joy = e > 0.5;
      g.mouth = 'laugh';
      g.brow = 0.7 * e;
      g.emote = t > 0.2 ? 'heart' : undefined;
    }],
    balance: [3.4, (g, t, time) => {
      const e = hold(t, 0.16, 0.78);
      const sway = (Math.sin(time * 4.3) + Math.sin(time * 7.1) * 0.5) * (0.5 + t);
      g.feet = [undefined, [-0.02 * e, 0.12 * e, -0.05 * e, 0.6 * e]];
      g.aside = -0.045 * e;
      g.body[2] = sway * 0.07 * e;
      g.head[2] = -sway * 0.06 * e;
      g.free = [0, 1.1 * e - sway * 0.1, 0];
      g.bend = [0, -0.35 * e];
      g.brow = (t > 0.5 ? 0.9 : 0.1) * e;
      g.mouth = t < 0.5 ? 'flat' : t < 0.78 ? 'oh' : 'laugh';
      g.gape = 0.7;
      g.lift = 0.12 * bell(span(t, 0.82, 0.96));
      g.joy = t > 0.84;
    }],
  },
];

const fist = (g, t) => {
  g.fist = hold(t, 0.1, 0.8);
  const [dip, fly] = [bell(span(t, 0, 0.16)), span(t, 0.13, 0.6)];
  g.squash = 1.6 * dip + 1.1 * bell(span(t, 0.58, 0.72));
  g.lift = 4 * fly * (1 - fly) * 0.6;
  g.turn = smooth(span(t, 0.14, 0.56)) * TAU;
  g.isOne = true;
  g.hold = at(hold(span(t, 0.12, 0.86), 0.16, 0.8), 0.15, 0.93, 0.05, 1);
  g.brow = 0.8;
  g.mouth = 'laugh';
  g.joy = t > 0.16 && t < 0.9;
  g.puff = t > 0.59 && t < 0.63;
  g.emote = t > 0.3 ? 'star' : undefined;
};

export const REPLIES = [
  {
    fist: [1.7, fist],
    salute: [1.9, (g, t) => {
      const e = hold(t, 0.16, 0.7);
      const flick = smooth(span(t, 0.56, 0.68)) * (1 - smooth(span(t, 0.78, 0.94)));
      g.hold = at(Math.max(e, flick), 0.115 + flick * 0.12, 0.845 + flick * 0.02, 0.19 + flick * 0.07, 1.2);
      g.squash = -0.6 * e;
      g.head[0] = -0.08 * e;
      g.head[2] = -0.16 * flick;
      g.lift = 0.05 * bell(span(t, 0.5, 0.7));
      g.quirk = flick > 0.3 ? 2 : 0;
      g.brow = 0.5 * e;
      g.mouth = t < 0.5 ? 'flat' : 'laugh';
      g.shut = 0;
      g.joy = t > 0.6 && t < 0.86;
      g.emote = t > 0.3 ? 'heart' : undefined;
    }],
    wave: [2, (g, t, time) => {
      const e = hold(t, 0.16, 0.82);
      const side = Math.sin(time * 13);
      g.hold = at(e, 0.235 + side * 0.055, 0.82 - Math.abs(side) * 0.015, 0.08, 0.5);
      g.body[2] = 0.09 * e;
      g.head[2] = -0.12 * e;
      g.lift = Math.abs(Math.sin(time * 6.5)) * 0.05 * e;
      g.brow = 0.8 * e;
      g.joy = e > 0.6;
      g.mouth = 'laugh';
      g.emote = t > 0.25 ? 'heart' : undefined;
    }],
  },
  {
    kissing: [2.4, (g, t) => {
      const send = smooth(span(t, 0.36, 0.52));
      const e = hold(t, 0.16, 0.78);
      g.isOne = true;
      g.hold = at(e, 0.012 + send * 0.17, 0.635 + send * 0.05, 0.205 + send * 0.12, 0.9);
      g.head[0] = 0.1 * hold(t, 0.12, 0.36) - 0.12 * send * e;
      g.head[2] = 0.18 * send * e;
      g.body[0] = 0.12 * send * e;
      g.squash = 0.5 * bell(span(t, 0.2, 0.38)) - 0.4 * send * e;
      g.lift = 0.045 * send * e;
      g.shut = t > 0.16 && t < 0.42 ? 1 : 0;
      g.quirk = send > 0.5 ? 1 : 0;
      g.mouth = t < 0.5 ? 'oh' : 'laugh';
      g.gape = 0.42;
      g.joy = t > 0.62 && t < 0.9;
      g.emote = t > 0.4 ? 'heart' : undefined;
    }],
    spin: [1.9, (g, t) => {
      SOLO[1].twirl[1](g, t);
      g.emote = t > 0.3 ? 'star' : undefined;
    }],
    greet: [2, (g, t, time) => {
      const e = hold(t, 0.16, 0.82);
      const beat = Math.sin(time * 15);
      g.isOne = true;
      g.hold = at(e, 0.2 + beat * 0.035, 0.76, 0.12, 0.6);
      g.head[2] = 0.18 * e;
      g.lift = Math.abs(Math.sin(time * 9)) * 0.07 * e;
      g.brow = 0.9 * e;
      g.joy = e > 0.6;
      g.mouth = 'laugh';
      g.emote = t > 0.25 ? 'heart' : undefined;
    }],
  },
];

export const PAIRED = {
  laugh: [3, (g, t, time, who) => {
    const e = hold(t, 0.14, 0.84);
    const shake = Math.sin(time * 21);
    g.toward = 0.62 * e;
    g.lift = Math.abs(Math.sin(time * 10.5 + who)) * 0.03 * e;
    g.body[0] = ((who ? 0.2 : -0.12) + shake * 0.02) * e;
    g.head[0] = (who ? 0.1 : -0.24) * e + shake * 0.05 * e;
    g.holds = [at(who ? e : 0, 0.05, 0.4 + shake * 0.008, 0.155, 1), at(e, 0.055, 0.41 + shake * 0.008, 0.155, 1)];
    g.feet = who ? [] : [undefined, [0, Math.max(0, Math.sin(time * 10.5)) * 0.05 * hold(span(t, 0.4, 0.8)), 0, -0.3 * hold(span(t, 0.4, 0.8))]];
    g.hair = [Math.abs(shake) * 0.12 * e, 0, 0];
    g.joy = e > 0.5;
    g.mouth = 'laugh';
    g.emote = who && t > 0.45 ? 'heart' : undefined;
  }],
  dance: [5, (g, t, time, who) => {
    const e = hold(t, 0.1, 0.9);
    const beat = time * 6.2;
    const side = Math.sin(beat);
    g.body[2] = side * 0.13 * e;
    g.head[2] = -side * 0.14 * e;
    g.aside = side * 0.07 * e;
    g.squash = (0.5 - Math.abs(Math.cos(beat))) * 0.7 * e;
    g.feet = [[0, Math.max(0, side) * 0.07 * e, 0, Math.max(0, side) * 0.4 * e], [0, Math.max(0, -side) * 0.07 * e, 0, Math.max(0, -side) * 0.4 * e]];
    g.free = [-0.3 * e, (1.1 + side * (who ? 0.7 : -0.7)) * e, 0.1 * e];
    g.bend = [0.4 * e, (-0.7 - side * 0.3) * e];
    g.turn = smooth(span(t, 0.62, 0.82)) * TAU * (who ? -1 : 1);
    g.lift = 0.1 * bell(span(t, 0.62, 0.82));
    g.flare = Math.abs(side) * 0.06 * e;
    g.joy = e > 0.5 && t > 0.5;
    g.mouth = 'laugh';
    g.emote = who === (t > 0.5 ? 1 : 0) ? 'note' : undefined;
  }],
  sway: [4.6, (g, t, time, who) => {
    const e = hold(t, 0.14, 0.88);
    const side = Math.sin(time * 2.9);
    g.toward = 0.2 * e;
    g.aside = (who ? -0.12 : 0.12) * e + side * 0.03 * e;
    g.body[2] = -side * 0.14 * e;
    g.head[2] = (who ? 0.2 : -0.2) * e - side * 0.05 * e;
    g.hold = who ? at(e, 0.024, 0.34, 0.155, 0.8) : at(e, ...HIP);
    g.shut = e > 0.8 ? 1 : 0;
    g.joy = e > 0.8;
    g.emote = who === Number(Math.sin(time * 1.45) > 0) ? 'note' : undefined;
  }],
  secret: [3.6, (g, t, time, who) => {
    const e = hold(t, 0.16, 0.86);
    g.toward = (who ? 0.8 : 0.36) * e;
    if (who) {
      const talk = t < 0.62;
      g.aside = -0.08 * e;
      g.body[2] = 0.18 * e;
      g.lift = 0.04 * e;
      g.isOne = true;
      g.hold = at(e, 0.1, 0.655, 0.19, 1.1);
      g.eyes = [Math.sin(t * 9) * 0.5 * e, 0];
      g.mouth = talk && Math.sin(time * 15) > 0 ? 'oh' : 'smile';
      g.gape = 0.6;
      g.joy = t > 0.72 && t < 0.9;
    } else {
      g.body[2] = -0.12 * e;
      g.head[2] = -0.2 * e;
      g.head[0] = 0.08 * e;
      g.eyes = [0.9 * hold(t, 0.1, 0.5), 0.3 * e];
      g.brow = t > 0.46 ? e : 0.2;
      g.perk = t > 0.46 ? bell(span(t, 0.46, 0.58)) : 0;
      g.hold = t > 0.68 ? at(hold(span(t, 0.68, 0.96)), 0.05, 0.42, 0.155, 1) : at(e, ...HIP);
      g.mouth = t > 0.7 ? 'laugh' : t > 0.46 ? 'oh' : 'smile';
      g.joy = t > 0.7 && t < 0.92;
      g.emote = t > 0.46 ? 'heart' : undefined;
    }
  }],
  admire: [3.7, (g, t, time, who) => {
    const e = hold(t, 0.24, 0.76);
    g.turn = (who ? -1 : 1) * 2.5 * e;
    g.head[0] = -0.2 * e;
    g.head[2] = (who ? 0.16 : -0.16) * e;
    g.body[2] = Math.sin(time * 2.6) * 0.03 * e;
    g.hold = who ? at(e, 0.026, 0.44, 0.155, 1) : at(e, ...HIP);
    g.emote = t > 0.3 && t < 0.82 ? (who ? 'heart' : 'star') : undefined;
    g.mouth = 'laugh';
    g.brow = 0.6 * e;
    g.lift = bell(span(t, 0.8, 0.96)) * 0.1;
  }],
  point: [3.6, (g, t, time, who) => {
    const e = hold(t, 0.12, 0.82);
    const late = who ? e : hold(span(t, 0.16, 1), 0.16, 0.8);
    g.turn = (who ? 0.5 : 0.86) * late;
    g.head[1] = 0.34 * late;
    g.eyes = [0.8 * late, 0.4 * late];
    g.lift = who ? 0.1 * bell(span(t, 0.04, 0.16)) : 0.045 * late;
    g.brow = 0.9 * late;
    if (who) {
      g.holds = [at(e, 0.04, 0.46, 0.155, 1), at(e, 0.33, 0.6 + Math.sin(time * 9) * 0.01, 0.2, 0.3)];
      g.mouth = t < 0.4 ? 'oh' : 'laugh';
      g.emote = t < 0.42 ? 'wow' : undefined;
    } else {
      g.hold = at(late, 0.1, 0.845, 0.2, 1.3);
      g.mouth = t < 0.5 ? 'flat' : 'oh';
      g.gape = 0.8;
      g.emote = t > 0.5 ? 'star' : undefined;
    }
  }],
  mirror: [5, (g, t, time, who) => {
    const own = clamp(t - (who ? 0.08 : 0));
    const [left, right, jump] = [hold(span(own, 0.06, 0.32), 0.24, 0.76), hold(span(own, 0.32, 0.58), 0.24, 0.76), span(own, 0.6, 0.72)];
    const tilt = left - right;
    g.toward = 0.7 * hold(t, 0.08, 0.92);
    g.head[2] = tilt * 0.34 * (who ? -1 : 1);
    g.body[2] = -tilt * 0.1 * (who ? -1 : 1);
    g.feet = tilt > 0 ? [[0, 0.06 * left, 0, 0.3 * left]] : [undefined, [0, 0.06 * right, 0, 0.3 * right]];
    g.free = [0, 1.5 * Math.max(left, right), 0];
    g.bend = [0, -1 * Math.max(left, right)];
    g.squash = 0.8 * bell(span(own, 0.56, 0.64)) + 0.6 * bell(span(own, 0.72, 0.8));
    g.lift = 0.2 * 4 * jump * (1 - jump);
    g.brow = who ? 0.6 * bell(t) : -0.2 * bell(t);
    g.quirk = who ? 0 : 1;
    g.mouth = t > 0.74 ? 'laugh' : 'flat';
    g.joy = t > 0.76 && t < 0.94;
    g.emote = t > 0.76 && who ? 'heart' : undefined;
  }],
  blow: [3, (g, t, time, who) => {
    const [fill, out] = [smooth(span(t, 0.08, 0.4)) * (1 - smooth(span(t, 0.42, 0.5))), hold(span(t, 0.42, 0.86), 0.1, 0.7)];
    g.body[0] = -0.18 * fill + 0.28 * out;
    g.head[0] = -0.16 * fill + 0.08 * out;
    g.squash = -0.8 * fill + 0.4 * out;
    g.lift = 0.04 * fill;
    g.hold = at(Math.max(fill, out), 0.07, 0.47 + fill * 0.03, 0.15, 1.1);
    g.mouth = 'oh';
    g.gape = 0.6 + fill * 0.7;
    g.shut = out > 0.4 ? 1 : 0;
    g.brow = fill;
    g.hair = [0.24 * out, 0, 0];
    g.emote = t > 0.86 && who ? 'star' : undefined;
  }],
  stargaze: [4, (g, t, time, who) => {
    const e = hold(t, 0.18, 0.84);
    g.head[0] = -0.48 * e;
    g.head[1] = Math.sin(t * 5 + who) * 0.2 * e;
    g.body[0] = -0.08 * e;
    g.eyes[1] = 0.6 * e;
    g.hold = who ? at(e, 0.026, 0.44, 0.155, 1) : at(e, 0.27, 0.84 + Math.sin(time * 3) * 0.01, 0.13, 0.4);
    g.brow = 0.8 * e;
    g.mouth = t < 0.5 ? 'oh' : 'smile';
    g.gape = 0.7;
    g.emote = who ? undefined : 'star';
  }],
  wonder: [3.4, (g, t, time, who) => {
    const e = hold(t, 0.18, 0.8);
    g.head[2] = (who ? 0.24 : -0.24) * e;
    g.isOne = true;
    g.hold = who ? at(e, 0.03, 0.605, 0.18, 1.1) : at(e, 0.035, 0.64, 0.19, 1.1);
    g.eyes = [Math.sin(t * 8 + who) * 0.7 * e, 0.7 * e];
    g.quirk = e > 0.4 ? 1 + who : 0;
    g.brow = (who ? 0.4 : -0.5) * e;
    g.feet = who ? [] : [undefined, [0, 0, 0, -0.45 * Math.max(0, Math.sin(time * 11)) * e]];
    g.mouth = 'flat';
    g.emote = t > 0.2 && t < 0.8 && who === (t > 0.5 ? 1 : 0) ? 'ask' : undefined;
  }],
  clap: [2.8, (g, t, time, who) => {
    const e = hold(t, 0.12, 0.86);
    const beat = Math.sin(time * 18);
    g.lift = Math.abs(Math.sin(time * 9 + who * 0.8)) * 0.13 * e;
    g.hold = who ? at(e, 0.024 + Math.abs(beat) * 0.06, 0.5, 0.19, 0.9) : at(e, 0.24, 0.76 + beat * 0.06, 0.1, 0.6);
    g.hair = [Math.abs(beat) * 0.1 * e, 0, 0];
    g.joy = e > 0.5;
    g.mouth = 'laugh';
    g.emote = who === 0 && t > 0.4 ? 'wow' : undefined;
  }],
  kiss: [3.6, (g, t, time, who) => {
    if (who) {
      REPLIES[1].kissing[1](g, clamp(t * 1.5));
      g.toward = 0.7 * hold(t, 0.12, 0.72);
      if (t > 0.66) {
        g.joy = t < 0.92;
        g.mouth = 'laugh';
        g.emote = undefined;
      }
      return;
    }
    const grab = hold(span(t, 0.42, 0.62), 0.24, 0.8);
    const keep = hold(span(t, 0.56, 1), 0.14, 0.76);
    g.toward = 0.7 * hold(t, 0.12, 0.8);
    g.fist = smooth(span(t, 0.5, 0.58)) * (1 - smooth(span(t, 0.9, 1)));
    g.hold = keep > 0.05 ? at(keep, 0.05, 0.5, 0.155, 1) : at(grab, 0.25, 0.72, 0.18, 0.6);
    g.lift = 0.13 * bell(span(t, 0.42, 0.56));
    g.squash = 0.7 * bell(span(t, 0.34, 0.44)) + 0.5 * bell(span(t, 0.56, 0.66)) + Math.max(0, Math.sin(time * 9)) * 0.35 * keep;
    g.body[2] = -0.12 * keep;
    g.head[2] = -0.2 * keep;
    g.brow = t > 0.3 ? 0.9 : 0.2;
    g.mouth = t < 0.4 ? 'smile' : t < 0.58 ? 'oh' : 'laugh';
    g.gape = 0.8;
    g.joy = t > 0.62 && t < 0.94;
    g.emote = t > 0.56 ? 'heart' : undefined;
  }],
};

const HUG_SWAY = 1.9;
export const HUG = (g, t, time, who) => {
  const e = hold(t, 0.12, 0.88);
  const side = Math.sin(time * HUG_SWAY);
  g.body[2] = (who ? 0.075 : -0.05) * e - side * 0.045 * e;
  g.head[2] = (who ? 0.2 : -0.12) * e - side * 0.02 * e;
  g.head[0] = (who ? 0.03 : 0.06) * e;
  g.head[1] = (who ? 0.3 : -0.2) * e;
  g.lift = who ? 0.02 * e : 0;
  g.squash = Math.sin(time * HUG_SWAY * 2) * 0.12 * e + 0.5 * bell(span(t, 0.08, 0.22));
  g.shut = t > 0.3 && t < 0.86 && who ? 1 : 0;
  g.joy = t > 0.18 && t < 0.9;
  g.mouth = who && t > 0.4 ? 'smile' : t < 0.5 ? 'laugh' : 'smile';
  g.brow = 0.5 * e;
  g.emote = t > 0.24 && t < 0.86 && who === (Math.floor(time / 1.7) % 2) ? 'heart' : undefined;
};

export const STROLL = {
  hands: [6.4, (g, t, time, who) => {
    const e = hold(t, 0.1, 0.9);
    const glance = hold(span(t, who ? 0.3 : 0.36, who ? 0.62 : 0.6), 0.24, 0.76);
    g.link = e;
    g.head[1] = (who ? -0.6 : 0.62) * glance;
    g.eyes[0] = (who ? -0.7 : 0.7) * glance;
    g.head[2] = (who ? 0.12 : -0.1) * e;
    g.brow = 0.4 * e;
    g.joy = glance > 0.6;
    g.mouth = glance > 0.3 ? 'laugh' : 'smile';
    g.emote = glance > 0.4 && who ? 'heart' : undefined;
  }],
  lookback: [2.4, (g, t, time, who) => {
    const e = hold(t, 0.2, 0.78);
    if (who) {
      const late = hold(span(t, 0.22, 1), 0.2, 0.74);
      g.isOne = true;
      g.free = [0, 2.1 * late, 0];
      g.bend = [0, (-0.3 - Math.sin(time * 12) * 0.5) * late];
      g.joy = late > 0.5;
      g.mouth = 'laugh';
      g.lift = 0.05 * late * Math.abs(Math.sin(time * 9));
      g.emote = t > 0.4 && t < 0.8 ? 'heart' : undefined;
      return;
    }
    g.head[1] = 0.95 * e;
    g.body[1] = 0.4 * e;
    g.eyes[0] = 0.9 * e;
    g.free = [0, 1.9 * e, 0];
    g.bend = [0, (-0.3 - Math.sin(time * 12) * 0.5) * e];
    g.brow = 0.6 * e;
    g.mouth = 'laugh';
  }],
  skip: [2.8, (g, t, time, who) => {
    const e = hold(t, 0.14, 0.86);
    const jump = Math.abs(Math.sin(time * 7.2 + who * 0.5));
    g.lift = jump * (who ? 0.17 : 0.1) * e;
    g.squash = (0.3 - jump) * 0.6 * e;
    g.free = [0, (0.5 + jump * 0.6) * e, 0];
    g.bend = [0, -0.4 * e];
    g.head[2] = Math.sin(time * 3.6) * 0.14 * e;
    g.hair = [jump * 0.24 * e, 0, 0];
    g.joy = e > 0.6;
    g.mouth = 'laugh';
    g.emote = who && t > 0.3 ? 'note' : undefined;
  }],
  trip: [2.6, (g, t, time, who) => {
    const fall = bell(span(t, 0.1, 0.42));
    if (who) {
      const late = hold(span(t, 0.16, 1), 0.12, 0.8);
      g.head[1] = -0.4 * late;
      g.brow = t < 0.5 ? late : 0.2;
      g.isOne = true;
      g.hold = at(late * (t < 0.8 ? 1 : 0.6), 0.03, 0.64, 0.2, 1);
      g.mouth = t < 0.5 ? 'oh' : 'laugh';
      g.joy = t > 0.56 && t < 0.92;
      return;
    }
    const wipe = hold(span(t, 0.5, 0.94), 0.3, 0.7);
    g.body[0] = 0.55 * fall - 0.12 * bell(span(t, 0.38, 0.6));
    g.head[0] = -0.4 * fall;
    g.lift = 0.16 * bell(span(t, 0.12, 0.34));
    g.squash = 0.9 * bell(span(t, 0.32, 0.46));
    g.free = [-1.2 * fall + Math.sin(time * 19) * 0.7 * fall, 1 * fall, 0];
    g.hair = [0.5 * fall, 0.2 * Math.sin(t * 30) * fall, 0.6 * fall];
    g.brow = t < 0.5 ? smooth(span(t, 0.1, 0.2)) : 0.3;
    g.hold = at(wipe, 0.09, 0.87, 0.19, 1.2);
    g.shut = wipe > 0.5 ? 1 : 0;
    g.mouth = t < 0.5 ? 'oh' : 'smile';
    g.gape = 1.2;
    g.puff = t > 0.34 && t < 0.38;
    g.emote = t > 0.12 && t < 0.44 ? 'wow' : undefined;
  }],
  gust: [3, (g, t, time, who) => {
    const e = hold(t, 0.14, 0.82);
    const blow = (0.7 + Math.sin(time * 13) * 0.3) * e;
    g.body[0] = 0.24 * e;
    g.head[0] = 0.12 * e;
    g.shut = e > 0.5 ? 0.75 : 0;
    g.brow = -0.7 * e;
    g.mouth = t < 0.82 ? 'flat' : 'laugh';
    if (who) {
      g.hair = [0.9 * blow, 0.2 * blow, 0];
      g.holds = [at(e, 0.16, 0.78, 0.14, 1.1), at(e, 0.16, 0.62, 0.13, 0.9)];
      return;
    }
    g.hold = at(e, 0.1, 0.87, 0.2, 1.2);
    g.hair = [-0.4 * blow, 0.1 * blow, 0.5 * blow];
  }],
  sights: [2.8, (g, t, time, who) => {
    const e = hold(span(t, who ? 0.12 : 0, 1), 0.18, 0.8);
    g.head[1] = -0.75 * e;
    g.head[0] = -0.12 * e;
    g.eyes = [-0.8 * e, 0.3 * e];
    g.brow = 0.8 * e;
    g.isOne = true;
    g.hold = who ? at(e, 0.04, 0.47, 0.155, 1) : at(e, 0.32, 0.62, 0.18, 0.3);
    g.mouth = t < 0.5 ? 'oh' : 'laugh';
    g.gape = 0.8;
    g.emote = !who && t > 0.3 && t < 0.8 ? 'star' : undefined;
  }],
};

export const LIKING = {
  chat: 'secret', velas: 'blow', estrellas: 'stargaze', candado: 'wonder', rasca: 'clap', boleto: 'clap', nota: 'admire', postal: 'point',
};

export const SOUNDS = {
  comb: [[0.26, 0, 'cloth', 0.24], [0.5, 0, 'cloth', 0.2], [0.76, 0, 'ah', 0.6]],
  yawn: [[0.1, 0, 'bostezo']],
  hum: [[0.08, 0, 'canto', 0.8], [0.52, 0, 'canto', 0.7]],
  lookout: [[0.7, 0, 'oh', 0.9]],
  watch: [[0.36, 0, 'button', 0.3], [0.44, 0, 'button', 0.3], [0.52, 0, 'button', 0.3], [0.68, 0, 'duda', 0.8]],
  laces: [[0.2, 0, 'cloth', 0.36], [0.4, 0, 'yarn', 0.26], [0.58, 0, 'yarn', 0.3], [0.84, 0, 'ah', 0.7]],
  kick: [[0.48, 0, 'cloth', 0.36], [0.56, 0, 'oh', 0.7]],
  stretch: [[0.16, 0, 'cloth', 0.3], [0.5, 0, 'cloth', 0.24], [0.86, 0, 'ah', 0.6]],
  muscle: [[0.18, 0, 'cloth', 0.3], [0.5, 0, 'cloth', 0.3], [0.78, 0, 'risa', 0.8]],
  heels: [[0.22, 0, 'canto', 0.7]],
  twirl: [[0.12, 1, 'whoosh', 0.24], [0.3, 1, 'risa', 0.8], [0.8, 1, 'bead', 0.3]],
  tuck: [[0.3, 1, 'cloth', 0.2], [0.34, 1, 'bead', 0.24], [0.68, 1, 'ah', 0.5]],
  brush: [[0.16, 1, 'cloth', 0.24], [0.4, 1, 'cloth', 0.24], [0.44, 1, 'canto', 0.6], [0.63, 1, 'cloth', 0.24]],
  flip: [[0.38, 1, 'whoosh', 0.34], [0.52, 1, 'cloth', 0.3], [0.62, 1, 'ah', 0.6]],
  peek: [[0.18, 1, 'duda', 0.8]],
  sneeze: [[0.12, 1, 'oh', 0.4], [0.32, 1, 'oh', 0.6], [0.525, 1, 'uy', 1], [0.8, 1, 'risa', 0.5]],
  nails: [[0.2, 1, 'bead', 0.34], [0.46, 1, 'bead', 0.3], [0.56, 1, 'ah', 0.6]],
  bounce: [[0.08, 1, 'risa', 0.8], [0.3, 1, 'bead', 0.24], [0.5, 1, 'ah', 0.7]],
  balance: [[0.14, 1, 'cloth', 0.24], [0.56, 1, 'uy', 0.7], [0.86, 1, 'risa', 0.7]],
  fist: [[0.02, 0, 'cloth', 0.4], [0.14, 0, 'ah', 1], [0.2, 0, 'whoosh', 0.3]],
  salute: [[0.06, 0, 'hola', 1], [0.58, 0, 'cloth', 0.3]],
  wave: [[0.06, 0, 'hola', 1.1]],
  kissing: [[0.02, 1, 'hola', 0.7], [0.4, 1, 'mua', 0.9]],
  spin: [[0.02, 1, 'hola', 0.9], [0.16, 1, 'whoosh', 0.24], [0.34, 1, 'risa', 0.8]],
  greet: [[0.06, 1, 'hola', 1.1], [0.2, 1, 'bead', 0.3], [0.5, 1, 'bead', 0.24]],
  hug: [[0.1, 1, 'cloth', 0.44], [0.13, 0, 'cloth', 0.4], [0.2, 1, 'ah', 0.8], [0.42, 0, 'canto', 0.5], [0.7, 1, 'canto', 0.4]],
  kiss: [[0.24, 1, 'mua', 0.9], [0.5, 0, 'ah', 0.8], [0.66, 1, 'risa', 0.7]],
  laugh: [[0.14, 0, 'risa'], [0.3, 1, 'risa'], [0.6, 0, 'risa', 0.7]],
  dance: [[0.06, 0, 'canto', 0.8], [0.4, 1, 'canto', 0.8], [0.72, 0, 'canto', 0.7]],
  sway: [[0.12, 1, 'canto', 0.6], [0.5, 0, 'canto', 0.6]],
  secret: [[0.18, 1, 'susurro'], [0.48, 0, 'oh', 0.8], [0.74, 0, 'risa', 0.9]],
  admire: [[0.26, 1, 'oh', 0.8], [0.44, 0, 'ah', 0.6]],
  point: [[0.08, 1, 'oh', 0.9], [0.52, 0, 'ah', 0.7]],
  mirror: [[0.1, 0, 'duda', 0.6], [0.2, 1, 'duda', 0.6], [0.62, 0, 'cloth', 0.3], [0.7, 1, 'cloth', 0.3], [0.78, 0, 'risa', 0.8], [0.82, 1, 'risa', 0.8]],
  blow: [[0.42, 0, 'blow', 0.4], [0.44, 1, 'blow', 0.26]],
  stargaze: [[0.2, 0, 'oh', 0.9], [0.5, 1, 'oh', 0.7]],
  wonder: [[0.2, 1, 'duda'], [0.54, 0, 'duda']],
  clap: [[0.1, 0, 'risa', 0.8], ...[0.2, 0.33, 0.46, 0.59, 0.72].flatMap((when, i) => [[when, i % 2, 'cloth', 0.4]])],
  hands: [[0.08, 1, 'bead', 0.24], [0.36, 1, 'canto', 0.5], [0.56, 0, 'risa', 0.5]],
  lookback: [[0.22, 0, 'hola', 0.7], [0.46, 1, 'hola', 0.7]],
  skip: [[0.16, 1, 'canto', 0.6], [0.6, 0, 'risa', 0.5]],
  trip: [[0.13, 0, 'uy'], [0.36, 0, 'cloth', 0.5], [0.58, 1, 'risa', 0.7]],
  gust: [[0.06, 1, 'whoosh', 0.3], [0.2, 1, 'cloth', 0.4], [0.36, 0, 'cloth', 0.3], [0.52, 1, 'cloth', 0.3], [0.86, 0, 'ah', 0.5]],
  sights: [[0.12, 0, 'oh', 0.7], [0.5, 1, 'ah', 0.6]],
};
