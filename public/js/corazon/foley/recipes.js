import { createNoise, createTake, halve, RATE, weave } from './synth.js';

const TAU = Math.PI * 2;
const mix = (from, to, t) => from + (to - from) * t;
const glide = (points) => (t) => {
  const at = Math.min(points.length - 1.0001, Math.max(0, t) * (points.length - 1));
  const i = Math.floor(at);
  const part = at - i;
  return mix(points[i], points[i + 1], part * part * (3 - 2 * part));
};

const wood = (tone, { long = 1, dull = 0.6 } = {}) => [[1, 1], [2.57, dull], [4.12, dull * 0.6], [6.4, dull * 0.32]].map(([ratio, gain]) => [tone * ratio, gain, (long * 24) / (tone * ratio) + 0.006]);
const cup = (tone, long, dull = 0.7) => [[1, 1, 1], [1.006, 0.7, 0.92], [2.32, dull, 0.55], [2.34, dull * 0.6, 0.5], [4.25, dull * 0.5, 0.3], [6.63, dull * 0.24, 0.16]].map(([ratio, gain, share]) => [tone * ratio, gain, long * share]);
const bar = (tone, long, dull = 0.5) => [[1, 1, 1], [2.756, dull, 0.55], [5.404, dull * 0.5, 0.3], [8.933, dull * 0.2, 0.16]].map(([ratio, gain, share]) => [tone * ratio, gain, long * share]);
const tine = (tone, long) => [[1, 1, 1], [1.003, 0.35, 1.1], [2.01, 0.1, 0.5], [6.27, 0.16, 0.13], [17.55, 0.04, 0.03]].map(([ratio, gain, share]) => [tone * ratio, gain, long * share]);
const bell = (tone, long) => [[0.5, 0.34, 1.25], [1, 0.8, 1], [1.004, 0.5, 0.94], [1.19, 0.5, 0.78], [1.51, 0.2, 0.5], [2, 1, 0.62], [2.009, 0.55, 0.56], [2.67, 0.3, 0.3], [3.02, 0.34, 0.24], [4.18, 0.22, 0.13], [5.43, 0.12, 0.08]].map(([ratio, gain, share]) => [tone * ratio, gain, long * share]);
const sheet = (tone, long = 0.03) => [[1, 1], [1.59, 0.8], [2.14, 0.6], [2.65, 0.44], [3.5, 0.26]].map(([ratio, gain], i) => [tone * ratio, gain, long / (1 + i * 0.35)]);

const VOWELS = {
  a: [[880, 7], [1380, 9], [2900, 9]], o: [[540, 6], [980, 8], [2600, 9]], u: [[420, 5], [860, 6], [2400, 9]], e: [[560, 7], [1950, 10], [2850, 9]], i: [[380, 5], [2350, 9], [3200, 9]], m: [[430, 3], [1150, 4], [2200, 6]],
};
const WHO = {
  el: { tone: 158, size: 1.08, breath: 0.07, buzz: 0, wobble: 0.011 },
  ella: { tone: 292, size: 1.24, breath: 0.1, buzz: 0, wobble: 0.016 },
};
function say(s, who, at, length, notes, vowels, { level = 1, shape, breath } = {}) {
  const own = WHO[who];
  const lift = 2 ** (s.some(-0.7, 0.7) / 12);
  const steps = glide(notes);
  s.voice(at, {
    length,
    level,
    shape,
    breath: breath ?? own.breath,
    buzz: own.buzz,
    wobble: own.wobble,
    pitch: (t) => own.tone * lift * 2 ** (steps(t) / 12),
    mouth(t) {
      const spot = Math.min(vowels.length - 1.0001, t * (vowels.length - 1));
      const i = Math.max(0, Math.floor(spot));
      const [one, two] = [VOWELS[vowels[i]], VOWELS[vowels[Math.min(vowels.length - 1, i + 1)]]];
      return one.map(([tone, q], k) => [mix(tone, two[k][0], spot - i) * own.size, q]);
    },
  });
}
const talk = (takes, seconds, play) => [takes, seconds, (s, k) => { play(s, k); return s.finish({ loud: 0.16, peak: 0.8, floor: 110 }); }];
const pair = (name, takes, seconds, play) => Object.fromEntries(Object.keys(WHO).map((who) => [`${who}-${name}`, talk(takes, seconds, (s, k) => play(s, who, k))]));

const RECIPES = {
  'step-felt': [6, 0.17, (s) => {
    s.thump(0, { from: s.some(118, 142), to: 70, length: 0.07, level: 0.42 });
    s.hiss(0, { length: 0.06, low: 240, high: s.some(1100, 1500), level: 0.8 });
    s.ring(0.001, sheet(s.some(395, 470), 0.02), { level: 0.26, hard: 0.2 });
    s.hiss(0.026, { length: 0.045, low: 1300, high: 3400, level: 0.09, rise: 0.3 });
    return s.finish({ loud: 0.17 });
  }],
  'step-sand': [6, 0.21, (s) => {
    s.thump(0, { from: 125, to: 74, length: 0.06, level: 0.5 });
    s.crackle(0, { length: 0.13, rate: 1500, level: 0.6, low: 1700, high: 7200, short: 0.0011, spread: (t) => (1 - t) ** 1.4 });
    s.hiss(0, { length: 0.12, low: 700, high: 4300, level: 0.13, rise: 0.2 });
    return s.finish({ loud: 0.15 });
  }],
  'step-paper': [6, 0.19, (s) => {
    const tone = s.some(225, 270);
    s.thump(0, { from: 160, to: 92, length: 0.045, level: 0.3 });
    s.ring(0, sheet(tone * 1.5, 0.05), { level: 0.42, hard: 0.45 });
    s.hiss(0, { length: 0.05, low: 500, high: 2900, level: 0.24 });
    s.crackle(0.004, { length: 0.09, rate: 190, level: 0.3, low: 1700, high: 6000 });
    return s.finish({ loud: 0.16 });
  }],
  'step-night': [6, 0.2, (s) => {
    s.thump(0, { from: 128, to: 76, length: 0.06, level: 0.34 });
    s.ring(0.001, wood(s.some(330, 390), { long: 1.4, dull: 0.42 }), { level: 0.5, hard: 0.35 });
    s.hiss(0, { length: 0.05, low: 260, high: 1500, level: 0.5 });
    s.hiss(0.02, { length: 0.05, low: 1400, high: 3600, level: 0.06, rise: 0.4 });
    return s.finish({ loud: 0.16 });
  }],
  'tip-felt': [6, 0.1, (s) => {
    s.ring(0, sheet(s.some(520, 640), 0.022), { level: 0.5, hard: 0.45 });
    s.hiss(0, { length: 0.028, low: 700, high: 3000, level: 0.24 });
    s.crackle(0.002, { length: 0.05, rate: 110, level: 0.16, low: 2600, high: 7000 });
    return s.finish({ loud: 0.12 });
  }],
  'tip-sand': [6, 0.13, (s) => {
    s.ring(0, sheet(s.some(560, 680), 0.018), { level: 0.3, hard: 0.4 });
    s.crackle(0, { length: 0.09, rate: 900, level: 0.4, low: 2400, high: 8200, short: 0.0009, spread: (t) => (1 - t) ** 1.6 });
    return s.finish({ loud: 0.11 });
  }],
  'tip-paper': [6, 0.12, (s) => {
    s.ring(0, sheet(s.some(430, 520), 0.034), { level: 0.55, hard: 0.6 });
    s.crackle(0.002, { length: 0.06, rate: 170, level: 0.24, low: 2400, high: 7600 });
    return s.finish({ loud: 0.12 });
  }],
  'tip-night': [6, 0.11, (s) => {
    s.ring(0, sheet(s.some(470, 560), 0.026), { level: 0.5, hard: 0.35 });
    s.crackle(0.002, { length: 0.04, rate: 90, level: 0.14, low: 2200, high: 6000 });
    return s.finish({ loud: 0.11 });
  }],
  'land-felt': [4, 0.55, (s) => {
    s.thump(0, { from: 138, to: 52, length: 0.17, level: 0.66 });
    s.hiss(0, { length: 0.13, low: 180, high: 1250, level: 0.95, bend: 3 });
    s.ring(0.001, sheet(s.some(330, 390), 0.03), { level: 0.3, hard: 0.2 });
    s.hiss(0.02, { length: 0.18, low: 900, high: 3000, level: 0.1, rise: 0.3 });
    [[0.035, 0.09], [0.098, 0.05], [0.14, 0.025]].forEach(([at, level]) => s.ring(at + s.some(0, 0.01), cup(s.some(1650, 1760), 0.24), { level, hard: 0.7 }));
    return s.finish({ loud: 0.24, drive: 0.3 });
  }],
  'paper-tick': [6, 0.13, (s) => {
    s.ring(0, sheet(s.some(640, 820), 0.02), { level: 0.4, hard: 0.8 });
    s.crackle(0, { length: 0.07, rate: 240, level: 0.5, low: 2200, high: 7600, spread: (t) => (1 - t) ** 1.2 });
    return s.finish({ loud: 0.13 });
  }],
  'paper-slide': [6, 0.4, (s) => {
    const [low, high] = [s.some(900, 1300), s.some(3800, 5200)];
    s.hiss(0, { length: 0.32, low: (t) => mix(low, low * 1.7, t), high: (t) => mix(high * 0.7, high, Math.sin(t * Math.PI)), level: 0.3, shape: (t) => Math.sin(Math.PI * t) ** 1.3 * (0.75 + 0.25 * Math.sin(t * 90)) });
    s.crackle(0.02, { length: 0.28, rate: 90, level: 0.34, low: 1800, high: 6800 });
    s.ring(0.3, sheet(s.some(420, 560), 0.03), { level: 0.12, hard: 0.5 });
    return s.finish({ loud: 0.13 });
  }],
  'paper-turn': [4, 0.74, (s) => {
    s.hiss(0, { length: 0.5, low: (t) => mix(260, 900, t), high: (t) => mix(1500, 4600, Math.sin(t * Math.PI * 0.8)), level: 0.36, shape: (t) => Math.sin(Math.PI * t ** 0.8) ** 1.6 });
    s.crackle(0.03, { length: 0.46, rate: 120, level: 0.42, low: 1400, high: 6400 });
    s.ring(0.47, sheet(s.some(230, 300), 0.08), { level: 0.42, hard: 0.35 });
    s.hiss(0.465, { length: 0.09, low: 500, high: 3800, level: 0.26, bend: 3 });
    return s.finish({ loud: 0.15 });
  }],
  'paper-fold': [6, 0.4, (s) => {
    s.crackle(0, { length: 0.13, rate: 260, level: 0.55, low: 1300, high: 6200, spread: (t) => t ** 0.7 });
    s.hiss(0.1, { length: 0.2, low: (t) => mix(2100, 3600, t), high: 8600, level: 0.26, shape: (t) => Math.sin(Math.PI * t) ** 0.7 });
    s.crackle(0.1, { length: 0.19, rate: 420, level: 0.24, low: 3200, high: 8800, short: 0.0012 });
    s.ring(0.3, sheet(s.some(360, 470), 0.045), { level: 0.34, hard: 0.7 });
    return s.finish({ loud: 0.16 });
  }],
  'paper-crumple': [3, 0.95, (s) => {
    s.crackle(0, { length: 0.8, rate: 420, level: 0.8, low: 900, high: 6800, heavy: 0.85, spread: (t) => (0.35 + 0.65 * Math.abs(Math.sin(t * 8.4))) * (1 - t) ** 0.5 });
    s.hiss(0, { length: 0.7, low: 700, high: 3600, level: 0.07, shape: (t) => Math.abs(Math.sin(t * 8.4)) * (1 - t) });
    return s.finish({ loud: 0.16 });
  }],
  'paper-rip': [5, 0.4, (s) => {
    const pace = s.some(85, 120);
    s.drag(0, { length: 0.32, pace: (t) => mix(pace, pace * 2.1, t), grit: 0.55, level: 0.5, modes: [[1250, 0.5, 0.004], [2350, 0.8, 0.003], [3900, 0.9, 0.002], [6100, 0.7, 0.0015]], shape: (t) => Math.min(1, t * 9) * (1 - t * 0.35) });
    s.hiss(0, { length: 0.33, low: 1700, high: 7800, level: 0.16, shape: (t) => Math.min(1, t * 8, (1 - t) * 7) * (0.6 + 0.4 * Math.sin(t * 160)) });
    return s.finish({ loud: 0.18 });
  }],
  'note-drop': [6, 0.16, (s) => {
    s.ring(0, sheet(s.some(300, 420), 0.03), { level: 0.42, hard: 0.35 });
    s.hiss(0, { length: 0.05, low: 420, high: s.some(2200, 3000), level: 0.34, bend: 2.6 });
    s.crackle(0.004, { length: 0.07, rate: 130, level: 0.22, low: 2000, high: 6400 });
    return s.finish({ loud: 0.12 });
  }],
  'note-glass': [6, 0.34, (s) => {
    s.ring(0, sheet(s.some(560, 720), 0.016), { level: 0.4, hard: 0.6 });
    s.ring(0.0008, cup(s.some(1840, 2060), 0.16, 0.5), { level: 0.13, hard: 0.42 });
    s.hiss(0, { length: 0.018, low: 1200, high: 5200, level: 0.2 });
    return s.finish({ loud: 0.1 });
  }],
  'cork-squeak': [4, 0.44, (s) => {
    const pace = s.some(150, 190);
    s.drag(0, { length: 0.36, pace: (t) => mix(pace, pace * 1.9, t * t), grit: 0.12, level: 0.42, modes: [[410, 0.7, 0.012], [980, 1, 0.009], [1720, 0.6, 0.006], [2900, 0.25, 0.003]], shape: (t) => Math.min(1, t * 6) * (0.55 + 0.45 * Math.sin(t * 19)) });
    s.hiss(0, { length: 0.36, low: 900, high: 3400, level: 0.07, shape: (t) => t });
    return s.finish({ loud: 0.12 });
  }],
  splat: [5, 0.62, (s) => {
    s.hiss(0, { length: 0.3, low: 420, high: (t) => mix(3600, 1500, t), level: 0.42, shape: (t) => Math.sin(Math.PI * t ** 0.55) * (0.7 + 0.3 * Math.sin(t * 17)) });
    s.thump(0.01, { from: s.some(168, 196), to: 92, length: 0.07, level: 0.3 });
    for (let i = 0; i < 7; i += 1) s.bubble(0.05 + i * s.some(0.032, 0.062), { wide: s.some(1.6, 4.4), level: 0.34 * (1 - i * 0.1), rise: s.some(0.08, 0.3) });
    return s.finish({ loud: 0.13 });
  }],
  cue: [5, 0.24, (s) => {
    const tone = s.some(880, 980);
    s.thump(0, { from: 240, to: 120, length: 0.04, level: 0.5 });
    s.ring(0, wood(tone, { long: 1.3, dull: 0.42 }), { level: 0.55, hard: 0.5 });
    s.ring(0.0012, [[tone * 2.6, 0.5, 0.014], [tone * 4.3, 0.24, 0.008]], { level: 0.4, hard: 0.66 });
    s.hiss(0, { length: 0.012, low: 1100, high: 5200, level: 0.2, bend: 3 });
    return s.finish({ loud: 0.18 });
  }],
  clack: [8, 0.16, (s) => {
    const tone = s.some(2380, 2660);
    s.ring(0, [[tone, 1, 0.017], [tone * 1.48, 0.74, 0.012], [tone * 2.12, 0.5, 0.008], [tone * 3.05, 0.26, 0.005]], { level: 0.72, hard: 0.86 });
    s.ring(0.0004, [[s.some(960, 1080), 0.8, 0.014]], { level: 0.34, hard: 0.5 });
    s.thump(0, { from: 420, to: 220, length: 0.018, level: 0.24 });
    s.hiss(0, { length: 0.004, low: 3200, high: 11000, level: 0.24 });
    return s.finish({ loud: 0.15 });
  }],
  cushion: [6, 0.3, (s) => {
    s.thump(0, { from: 176, to: 84, length: 0.1, level: 0.72 });
    s.ring(0.001, wood(s.some(236, 280), { long: 1.1, dull: 0.16 }), { level: 0.32, hard: 0.2 });
    s.hiss(0, { length: 0.05, low: 260, high: 1700, level: 0.26, bend: 3 });
    return s.finish({ loud: 0.17 });
  }],
  pocket: [5, 0.8, (s) => {
    const tone = s.some(168, 196);
    s.thump(0, { from: 190, to: 82, length: 0.09, level: 0.66 });
    s.ring(0, wood(s.some(520, 600), { long: 1, dull: 0.3 }), { level: 0.34, hard: 0.4 });
    s.ring(0.085, [...wood(tone, { long: 1.5, dull: 0.4 }), [tone * 2.7, 0.4, 0.05]], { level: 0.5, hard: 0.34 });
    s.hiss(0.09, { length: 0.34, low: 240, high: 1500, level: 0.13, shape: (t) => (1 - t) * (0.6 + 0.4 * Math.sin(t * 60)) });
    s.ring(0.4 + s.some(0, 0.05), [[s.some(1900, 2200), 0.7, 0.012], [s.some(3000, 3400), 0.4, 0.008]], { level: 0.13, hard: 0.6 });
    return s.finish({ loud: 0.18 });
  }],
  putt: [6, 0.22, (s) => {
    const tone = s.some(1720, 1900);
    s.thump(0, { from: 260, to: 150, length: 0.03, level: 0.4 });
    s.ring(0, [[tone, 1, 0.032], [tone * 1.52, 0.5, 0.02], [tone * 2.7, 0.3, 0.012]], { level: 0.55, hard: 0.7 });
    s.ring(0.0006, wood(s.some(610, 700), { long: 1, dull: 0.3 }), { level: 0.42, hard: 0.4 });
    s.hiss(0, { length: 0.006, low: 2200, high: 8000, level: 0.2 });
    return s.finish({ loud: 0.18 });
  }],
  brick: [6, 0.2, (s) => {
    const tone = s.some(420, 500);
    s.thump(0, { from: 210, to: 110, length: 0.035, level: 0.5 });
    s.ring(0, [[tone, 1, 0.03], [tone * 1.83, 0.6, 0.018], [tone * 3.4, 0.34, 0.01]], { level: 0.6, hard: 0.55 });
    s.hiss(0, { length: 0.014, low: 900, high: 5200, level: 0.24, bend: 3 });
    return s.finish({ loud: 0.16 });
  }],
  hole: [5, 0.95, (s) => {
    let [at, level, tone] = [0, 1, s.some(300, 330)];
    for (let i = 0; i < 6; i += 1) {
      s.thump(at, { from: 190, to: 96, length: 0.04, level: 0.36 * level });
      s.ring(at, [[tone, 1, 0.09], [tone * 1.94, 0.55, 0.05], [tone * 3.1, 0.3, 0.026], [tone * 5.2, 0.16, 0.012]], { level: 0.62 * level, hard: 0.5 });
      s.hiss(at, { length: 0.012, low: 900, high: 5000, level: 0.14 * level });
      at += (0.17 - i * 0.026) * s.some(0.9, 1.1);
      level *= 0.6;
      tone *= s.some(1.01, 1.05);
    }
    return s.finish({ loud: 0.2 });
  }],
  boing: [5, 0.62, (s) => {
    const tone = s.some(262, 296);
    s.thump(0, { from: 230, to: 120, length: 0.05, level: 0.5 });
    for (let i = 0; i < 7; i += 1) s.ring(i * 0.042, [[tone * (1.5 - i * 0.05), 1, 0.055], [tone * (3.02 - i * 0.1), 0.3, 0.03]], { level: 0.5 * 0.74 ** i, hard: 0.35 });
    s.ring(0, bell(s.some(1180, 1260), 0.3), { level: 0.2, hard: 0.5 });
    return s.finish({ loud: 0.18 });
  }],
  pipe: [4, 0.9, (s) => {
    const tone = s.some(176, 204);
    s.ring(0, [[tone, 1, 0.2], [tone * 2.02, 0.6, 0.13], [tone * 3.05, 0.42, 0.09], [tone * 4.1, 0.24, 0.06]], { level: 0.6, hard: 0.4 });
    s.through(0.01, 0.78, (push) => { for (let i = 0; i < push.length; i += 1) push[i] = (s.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i * 0.0052)) * Math.sin(Math.PI * (i / push.length) ** 0.6); }, [[tone * 2.2, 0.8, 0.05], [tone * 3.9, 0.5, 0.03], [tone * 6.4, 0.3, 0.02]], 0.5);
    return s.finish({ loud: 0.13 });
  }],
  girder: [5, 0.62, (s) => {
    const tone = s.some(500, 590);
    s.thump(0, { from: 240, to: 128, length: 0.045, level: 0.42 });
    s.ring(0, bar(tone, 0.17, 0.8), { level: 0.52, hard: 0.6 });
    s.ring(0.002, sheet(tone * 1.46, 0.055), { level: 0.3, hard: 0.72 });
    s.hiss(0, { length: 0.012, low: 1300, high: 7000, level: 0.18, bend: 3 });
    s.ring(0.05 + s.some(0, 0.02), bar(tone * 1.02, 0.1, 0.5), { level: 0.12, hard: 0.5 });
    return s.finish({ loud: 0.15 });
  }],
  hull: [4, 1, (s) => {
    const tone = s.some(138, 158);
    s.thump(0, { from: 180, to: 74, length: 0.09, level: 0.6 });
    s.ring(0, [[tone, 1, 0.34], [tone * 1.47, 0.7, 0.26], [tone * 2.09, 0.46, 0.2], [tone * 2.94, 0.3, 0.14], [tone * 4.4, 0.16, 0.08]], { level: 0.5, hard: 0.26 });
    s.hiss(0, { length: 0.5, low: 90, high: (t) => mix(900, 200, t), level: 0.16, rise: 0.02, bend: 2.2 });
    return s.finish({ loud: 0.15 });
  }],
  candy: [6, 0.24, (s) => {
    const tone = s.some(1240, 1460);
    s.thump(0, { from: 320, to: 190, length: 0.025, level: 0.34 });
    s.ring(0, cup(tone, 0.06, 0.6), { level: 0.5, hard: 0.72 });
    s.ring(0.001, [[tone * 0.47, 1, 0.03], [tone * 3.3, 0.3, 0.012]], { level: 0.34, hard: 0.7 });
    s.hiss(0, { length: 0.01, low: 2400, high: 9000, level: 0.2, bend: 3 });
    return s.finish({ loud: 0.14 });
  }],
  crunch: [6, 0.3, (s) => {
    s.thump(0, { from: 156, to: 82, length: 0.07, level: 0.42 });
    s.hiss(0, { length: 0.16, low: 500, high: (t) => mix(4200, 1800, t), level: 0.34, rise: 0.06, bend: 2.4 });
    s.crackle(0, { length: 0.22, rate: 210, level: 0.5, low: 1100, high: 5200, short: 0.004, spread: (t) => (1 - t) ** 1.4 });
    return s.finish({ loud: 0.14 });
  }],
  jelly: [5, 0.56, (s) => {
    const tone = s.some(206, 236);
    s.thump(0, { from: tone * 1.6, to: tone * 0.7, length: 0.07, level: 0.7 });
    for (let i = 0; i < 6; i += 1) s.thump(0.05 + i * 0.062, { from: tone * (i % 2 ? 0.92 : 1.5), to: tone * (i % 2 ? 1.4 : 0.86), length: 0.06, level: 0.46 * 0.66 ** i, rise: 0.01 });
    for (let i = 0; i < 5; i += 1) s.bubble(0.01 + i * 0.05, { wide: s.some(8, 15), level: 0.2 * 0.7 ** i, rise: s.some(0.1, 0.2) });
    return s.finish({ loud: 0.18 });
  }],
  laser: [4, 0.44, (s) => {
    const top = s.some(1480, 1720);
    s.voice(0, {
      length: 0.32, level: 0.7, breath: 0, wobble: 0.002,
      pitch: (t) => mix(top, 210, t ** 0.4),
      mouth: (t) => [[mix(2500, 560, t), 2], [mix(3700, 1200, t), 3], [5400, 4]],
      shape: (t) => Math.min(1, t * 32) * (1 - t) ** 1.5,
    });
    s.crackle(0.01, { length: 0.3, rate: 120, level: 0.26, low: 2200, high: 7800, short: 0.003, spread: (t) => (1 - t) ** 1.6 });
    s.thump(0, { from: 260, to: 120, length: 0.05, level: 0.3 });
    return s.finish({ loud: 0.13, floor: 120 });
  }],
  moo: [4, 1.5, (s) => {
    const tone = s.some(118, 138);
    const open = (t) => Math.sin(Math.PI * Math.min(1, t * 1.08) ** 0.6);
    s.voice(0, {
      length: s.some(1.15, 1.34), level: 1, breath: 0.1, buzz: 0.12, wobble: 0.01,
      pitch: (t) => tone * (1 + 0.36 * Math.sin(Math.PI * Math.min(1, t * 1.2) ** 0.7) - 0.16 * t),
      mouth: (t) => [[mix(230, 520, open(t)), 5], [mix(680, 1040, open(t)), 7], [2300, 9]],
      shape: (t) => Math.min(1, t * 8) * Math.min(1, (1 - t) * 3.4) ** 1.2,
    });
    return s.finish({ loud: 0.15, peak: 0.8, floor: 80 });
  }],
  horn: [3, 0.5, (s) => {
    [0, 0.18].forEach((at) => [[392, 0.8], [494, 0.66]].forEach(([tone, level]) => s.voice(at, {
      length: 0.13, level, breath: 0.03, buzz: 0.1, wobble: 0.001,
      pitch: () => tone, mouth: () => [[940, 3], [1900, 4], [3200, 5]], shape: (t) => Math.min(1, t * 16) * Math.min(1, (1 - t) * 11),
    })));
    return s.finish({ loud: 0.1, peak: 0.7, floor: 200 });
  }],
  toot: [3, 0.72, (s) => {
    [0, 0.26].forEach((at, i) => {
      const long = i ? 0.36 : 0.16;
      [[466, 1], [587, 0.8], [698, 0.6]].forEach(([tone, level]) => s.ring(at, [[tone, level, long * 0.8], [tone * 2, level * 0.3, long * 0.5], [tone * 3, level * 0.12, long * 0.3]], { level: 0.3, hard: 0.08 }));
      s.hiss(at, { length: long, low: 900, high: 3600, level: 0.16, rise: 0.12, shape: (t) => Math.sin(Math.PI * t ** 0.5) ** 0.7 });
    });
    return s.finish({ loud: 0.1 });
  }],
  'cork-pop': [4, 0.6, (s) => {
    const tone = s.some(330, 370);
    s.thump(0, { from: tone * 1.5, to: tone * 0.86, length: 0.06, level: 0.85 });
    s.ring(0, [[tone, 1, 0.075], [tone * 2.08, 0.34, 0.04], [tone * 3.3, 0.16, 0.02]], { level: 0.8, hard: 0.5 });
    s.hiss(0, { length: 0.05, low: 500, high: 4200, level: 0.34, bend: 3 });
    s.ring(0.004, cup(s.some(1500, 1600), 0.42, 0.44), { level: 0.13, hard: 0.5 });
    return s.finish({ loud: 0.24, drive: 0.2 });
  }],
  'cork-set': [5, 0.24, (s) => {
    const tone = s.some(236, 280);
    s.thump(0, { from: 190, to: 104, length: 0.05, level: 0.5 });
    s.ring(0, wood(tone, { long: 0.8, dull: 0.3 }), { level: 0.6, hard: 0.24 });
    s.hiss(0, { length: 0.03, low: 260, high: 1500, level: 0.4 });
    s.ring(0.048 + s.some(0, 0.014), wood(tone * 1.1, { long: 0.6, dull: 0.2 }), { level: 0.16, hard: 0.24 });
    return s.finish({ loud: 0.18 });
  }],
  'glass-tap': [5, 0.9, (s) => {
    const tone = s.some(1480, 1560);
    s.ring(0, cup(tone, 0.6, 0.6), { level: 0.55, hard: 0.6 });
    s.hiss(0, { length: 0.006, low: 2400, high: 9000, level: 0.16 });
    return s.finish({ loud: 0.12 });
  }],
  'glass-set': [5, 0.8, (s) => {
    s.thump(0, { from: 150, to: 74, length: 0.09, level: 0.62 });
    s.ring(0, wood(s.some(190, 220), { long: 1.1, dull: 0.3 }), { level: 0.42, hard: 0.24 });
    s.ring(0.002, cup(s.some(1240, 1320), 0.46, 0.5), { level: 0.2, hard: 0.4 });
    s.ring(0.05 + s.some(0, 0.012), cup(s.some(1300, 1380), 0.3, 0.4), { level: 0.07, hard: 0.4 });
    return s.finish({ loud: 0.19 });
  }],
  perforation: [5, 0.5, (s) => {
    const many = 17;
    for (let i = 0; i < many; i += 1) {
      const at = 0.01 + (i / many) ** 0.86 * 0.4 + s.some(0, 0.006);
      s.ring(at, sheet(s.some(760, 1180), 0.008), { level: 0.24 + 0.2 * (i / many), hard: 0.9 });
      s.hiss(at, { length: 0.011, low: 1900, high: 8200, level: 0.24 });
    }
    s.crackle(0, { length: 0.42, rate: 260, level: 0.26, low: 2400, high: 8000 });
    return s.finish({ loud: 0.15 });
  }],
  'paper-flap': [5, 0.17, (s) => {
    s.hiss(0, { length: 0.1, low: 240, high: (t) => mix(1100, 2900, t), level: 0.6, shape: (t) => Math.sin(Math.PI * t) ** 1.5 });
    s.ring(0.066, sheet(s.some(380, 500), 0.028), { level: 0.26, hard: 0.5 });
    s.crackle(0.05, { length: 0.05, rate: 160, level: 0.2 });
    return s.finish({ loud: 0.13 });
  }],
  leaf: [5, 0.5, (s) => {
    s.crackle(0, { length: 0.42, rate: 520, level: 0.5, low: 2100, high: 8200, short: 0.0014, spread: (t) => Math.abs(Math.sin(t * 9.5)) * (1 - t) ** 1.2 });
    s.hiss(0, { length: 0.4, low: 1300, high: 5600, level: 0.13, shape: (t) => Math.abs(Math.sin(t * 9.5)) * (1 - t) });
    s.thump(0, { from: 210, to: 130, length: 0.05, level: 0.14 });
    return s.finish({ loud: 0.13 });
  }],
  rip: [4, 0.95, (s) => {
    s.thump(0, { from: 130, to: 74, length: 0.12, level: 0.45 });
    s.drag(0, { length: 0.34, pace: (t) => mix(120, 460, t ** 1.4), grit: 0.5, level: 0.4, modes: [[760, 0.6, 0.012], [1500, 0.9, 0.008], [2900, 0.7, 0.005], [5200, 0.4, 0.003]], shape: (t) => 0.3 + 0.7 * Math.sin(Math.PI * t ** 1.3) });
    s.hiss(0, { length: 0.36, low: (t) => mix(700, 2100, t), high: (t) => mix(3800, 8200, t), level: 0.24, shape: (t) => Math.sin(Math.PI * t) });
    for (let i = 0; i < 7; i += 1) {
      const at = 0.3 + i * 0.055 + s.some(0, 0.03);
      s.hiss(at, { length: 0.08, low: 230, high: s.some(1300, 2300), level: 0.36 * (1 - i * 0.08), bend: 2.4 });
      s.thump(at, { from: s.some(150, 200), to: 90, length: 0.05, level: 0.2 });
    }
    return s.finish({ loud: 0.16 });
  }],
  cloth: [5, 0.36, (s) => {
    s.hiss(0, { length: 0.32, low: 260, high: (t) => mix(1500, 2700, Math.sin(t * Math.PI)), level: 0.6, shape: (t) => Math.sin(Math.PI * t) * (0.6 + 0.4 * Math.sin(t * 26 + 1)) });
    s.thump(0.05, { from: 130, to: 80, length: 0.09, level: 0.2 });
    return s.finish({ loud: 0.12 });
  }],
  puff: [5, 0.34, (s) => {
    s.thump(0, { from: 112, to: 58, length: 0.13, level: 0.55, rise: 0.012 });
    s.hiss(0, { length: 0.28, low: 110, high: (t) => mix(1300, 380, t), level: 0.7, rise: 0.14, bend: 2.4 });
    return s.finish({ loud: 0.16 });
  }],

  'wood-place': [6, 0.34, (s) => {
    const tone = s.some(430, 490);
    s.ring(0, wood(tone, { long: 1.5, dull: 0.4 }), { level: 0.8, hard: 0.42 });
    s.ring(0.0005, wood(172, { long: 1.2, dull: 0.2 }), { level: 0.34, hard: 0.2 });
    s.hiss(0, { length: 0.03, low: 320, high: 2100, level: 0.42 });
    s.ring(0.026 + s.some(0, 0.012), wood(tone * 1.08, { dull: 0.3 }), { level: 0.09, hard: 0.4 });
    return s.finish({ loud: 0.21 });
  }],
  'wood-knock': [6, 0.3, (s) => {
    const tone = s.some(590, 760);
    s.ring(0, wood(tone, { long: 1.5, dull: 0.55 }), { level: 0.8, hard: 0.66 });
    s.ring(0.0004, wood(tone * 0.44, { long: 1, dull: 0.2 }), { level: 0.34, hard: 0.3 });
    s.hiss(0, { length: 0.008, low: 1800, high: 7000, level: 0.24 });
    s.ring(0.034 + s.some(0, 0.02), wood(tone * 1.13, { dull: 0.5 }), { level: 0.14, hard: 0.6 });
    return s.finish({ loud: 0.19 });
  }],
  'wood-clack': [6, 0.2, (s) => {
    const tone = s.some(1240, 1460);
    s.ring(0, wood(tone, { long: 1.7, dull: 0.7 }), { level: 0.75, hard: 0.82 });
    s.ring(0.0006, wood(tone * 0.63, { long: 1.2, dull: 0.4 }), { level: 0.4, hard: 0.6 });
    s.ring(0.001, wood(255, { dull: 0.2 }), { level: 0.4, hard: 0.25 });
    s.hiss(0, { length: 0.005, low: 2600, high: 9000, level: 0.3 });
    return s.finish({ loud: 0.18 });
  }],
  'wood-low': [4, 0.8, (s) => {
    const tone = s.some(118, 142);
    s.ring(0, [...wood(tone, { long: 1.6, dull: 0.5 }), [tone * 1.62, 0.6, 0.18], [tone * 3.3, 0.55, 0.12], [tone * 4.9, 0.5, 0.08], [tone * 7.4, 0.4, 0.05]], { level: 0.7, hard: 0.52 });
    s.thump(0, { from: 96, to: 58, length: 0.18, level: 0.36 });
    s.hiss(0, { length: 0.05, low: 300, high: 1900, level: 0.4 });
    [0.16, 0.27, 0.35, 0.41].forEach((at, i) => s.ring(at + s.some(0, 0.015), wood(tone * 1.05, { dull: 0.5 }), { level: 0.3 / (1 + i), hard: 0.35 }));
    return s.finish({ loud: 0.24, drive: 0.4 });
  }],
  'wood-creak': [4, 0.62, (s) => {
    const pace = s.some(26, 36);
    s.drag(0, { length: 0.52, pace: (t) => pace * (1 + Math.sin(t * 3.6) * 0.7), grit: 0.34, level: 0.8, modes: [[410, 0.7, 0.03], [760, 1, 0.024], [1340, 0.7, 0.014], [2300, 0.34, 0.008]], shape: (t) => Math.sin(Math.PI * t) ** 0.6 });
    return s.finish({ loud: 0.12 });
  }],
  scrape: [5, 0.26, (s) => {
    const pace = s.some(170, 230);
    s.drag(0, { length: 0.2, pace: (t) => mix(pace, pace * 1.35, t), grit: 0.6, level: 0.5, modes: [[620, 0.8, 0.014], [1150, 0.9, 0.01], [2200, 0.5, 0.006]] });
    s.hiss(0, { length: 0.21, low: 700, high: 3200, level: 0.2, shape: (t) => Math.sin(Math.PI * t) });
    return s.finish({ loud: 0.12 });
  }],
  piece: [8, 0.09, (s) => {
    s.ring(0, sheet(s.some(400, 640), 0.018), { level: 0.7, hard: 0.6 });
    s.ring(0, wood(s.some(190, 250), { dull: 0.2 }), { level: 0.3, hard: 0.3 });
    s.hiss(0, { length: 0.012, low: 1300, high: 5200, level: 0.2 });
    return s.finish({ loud: 0.13 });
  }],
  fit: [5, 0.24, (s) => {
    [[0, 0.6, 560], [s.some(0.028, 0.04), 1, 430]].forEach(([at, level, tone]) => {
      s.ring(at, sheet(tone * s.some(0.94, 1.06), 0.026), { level: level * 0.8, hard: 0.7 });
      s.hiss(at, { length: 0.01, low: 1500, high: 6500, level: 0.24 * level });
      s.thump(at, { from: 190, to: 110, length: 0.045, level: 0.5 * level });
    });
    return s.finish({ loud: 0.18 });
  }],

  button: [8, 0.14, (s) => {
    const tone = s.some(1780, 2240);
    s.ring(0, [[tone, 0.9, 0.028], [tone * 1.52, 0.7, 0.02], [tone * 2.46, 0.36, 0.012]], { level: 0.5, hard: 0.72 });
    s.thump(0, { from: 260, to: 165, length: 0.035, level: 0.36 });
    s.ring(0.022 + s.some(0, 0.01), [[tone * 1.06, 0.8, 0.02], [tone * 1.6, 0.5, 0.014]], { level: 0.12, hard: 0.7 });
    return s.finish({ loud: 0.12 });
  }],
  snap: [5, 0.2, (s) => {
    const gap = s.some(0.016, 0.022);
    s.thump(0, { from: 205, to: 118, length: 0.06, level: 0.6 });
    s.ring(0, [[1480, 0.6, 0.012], [2650, 0.5, 0.01]], { level: 0.4, hard: 0.6 });
    s.ring(gap, [[2280, 1, 0.034], [3420, 0.8, 0.026], [5480, 0.5, 0.014]], { level: 0.62, hard: 0.86 });
    s.hiss(gap, { length: 0.006, low: 3000, high: 10000, level: 0.3 });
    s.hiss(0, { length: 0.05, low: 200, high: 1300, level: 0.24 });
    return s.finish({ loud: 0.15 });
  }],
  beads: [3, 1.9, (s) => {
    let at = 0.01;
    for (let i = 0; i < 40 && at < 1.7; i += 1) {
      const lift = 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5) / 8);
      const tone = 1180 * lift * s.some(0.985, 1.015);
      s.ring(at, [[tone, 1, 0.07], [tone * 2.31, 0.5, 0.036], [tone * 4.02, 0.22, 0.016]], { level: 0.16 + 0.24 * Math.sin((i / 40) * Math.PI), hard: s.some(0.6, 0.85) });
      at += s.some(0.026, 0.052);
    }
    return s.finish({ loud: 0.09, peak: 0.6 });
  }],
  bead: [8, 0.24, (s) => {
    const tone = s.some(2050, 2850);
    s.ring(0, cup(tone, 0.075, 0.5), { level: 0.7, hard: 0.85 });
    s.ring(0, wood(s.some(330, 420), { dull: 0.2 }), { level: 0.3, hard: 0.3 });
    [0.05, 0.083, 0.104].forEach((at, i) => s.ring(at + s.some(0, 0.008), cup(tone * 1.01, 0.05, 0.4), { level: 0.2 / (1 + i), hard: 0.8 }));
    return s.finish({ loud: 0.12 });
  }],
  die: [6, 0.3, (s) => {
    let at = 0;
    [1, 0.5, 0.26].forEach((level) => {
      const tone = s.some(1050, 1500);
      s.ring(at, [[tone, 1, 0.02], [tone * 1.71, 0.7, 0.014], [tone * 2.9, 0.4, 0.008]], { level: level * 0.7, hard: 0.76 });
      s.ring(at, wood(s.some(260, 330), { dull: 0.25 }), { level: level * 0.55, hard: 0.35 });
      at += s.some(0.05, 0.085) * (0.6 + level * 0.4);
    });
    return s.finish({ loud: 0.17 });
  }],
  shake: [4, 0.56, (s) => {
    let at = 0;
    while (at < 0.44) {
      const [tone, level] = [s.some(900, 1700), s.some(0.25, 0.8)];
      s.ring(at, [[tone, 1, 0.014], [tone * 1.8, 0.6, 0.009]], { level: level * 0.5, hard: 0.6 });
      s.thump(at, { from: 230, to: 150, length: 0.03, level: level * 0.3 });
      at += s.some(0.022, 0.062);
    }
    s.hiss(0, { length: 0.46, low: 300, high: 1300, level: 0.1, shape: (t) => Math.abs(Math.sin(t * 13)) });
    return s.finish({ loud: 0.14 });
  }],
  chip: [6, 0.26, (s) => {
    const tone = s.some(2300, 2800);
    [[0, 1], [s.some(0.03, 0.05), 0.55], [s.some(0.08, 0.11), 0.28]].forEach(([at, level]) => {
      const own = tone * s.some(0.96, 1.05);
      s.ring(at, [[own, 1, 0.036], [own * 1.63, 0.7, 0.024], [own * 2.41, 0.4, 0.014]], { level: level * 0.5, hard: 0.82 });
      s.thump(at, { from: 250, to: 170, length: 0.03, level: level * 0.2 });
    });
    return s.finish({ loud: 0.11 });
  }],
  card: [8, 0.2, (s) => {
    s.hiss(0, { length: 0.1, low: (t) => mix(1500, 2900, t), high: 7600, level: 0.3, shape: (t) => Math.sin(Math.PI * t) ** 1.2 });
    s.ring(0.1, sheet(s.some(520, 680), 0.02), { level: 0.42, hard: 0.72 });
    s.hiss(0.1, { length: 0.014, low: 1800, high: 7800, level: 0.24 });
    s.thump(0.1, { from: 190, to: 120, length: 0.03, level: 0.24 });
    return s.finish({ loud: 0.13 });
  }],
  riffle: [2, 1.7, (s) => {
    [0, 0.74].forEach((from) => {
      for (let i = 0; i < 34; i += 1) {
        const part = i / 33;
        s.ring(from + part ** 0.82 * 0.48 + s.some(0, 0.005), sheet(s.some(640, 900) * (1 + part * 0.3), 0.012), { level: 0.13 + 0.2 * Math.sin(part * Math.PI), hard: 0.86 });
      }
      s.hiss(from + 0.49, { length: 0.16, low: 1400, high: 6200, level: 0.2, shape: (t) => Math.sin(Math.PI * t) });
    });
    s.ring(1.48, sheet(430, 0.03), { level: 0.6, hard: 0.6 });
    s.thump(1.48, { from: 170, to: 100, length: 0.05, level: 0.4 });
    return s.finish({ loud: 0.12 });
  }],

  needle: [5, 1, (s) => {
    const tone = s.some(2280, 2520);
    s.ring(0, bar(tone, 0.8, 0.42), { level: 0.4, hard: 0.9 });
    s.ring(0, bar(tone * 1.007, 0.6, 0.2), { level: 0.18, hard: 0.9 });
    return s.finish({ loud: 0.08, peak: 0.5 });
  }],
  thimble: [6, 0.7, (s) => {
    const tone = s.some(1640, 1780);
    s.ring(0, cup(tone, 0.42), { level: 0.6, hard: 0.78 });
    s.thump(0, { from: 240, to: 160, length: 0.03, level: 0.2 });
    s.ring(0.064 + s.some(0, 0.02), cup(tone * 1.004, 0.26), { level: 0.13, hard: 0.7 });
    return s.finish({ loud: 0.12 });
  }],
  campana: [4, 2.4, (s) => {
    s.ring(0, bell(865, 1.1), { level: 0.62, hard: 0.86 });
    s.hiss(0, { length: 0.012, low: 2600, high: 9000, level: 0.16 });
    s.thump(0, { from: 420, to: 260, length: 0.026, level: 0.22 });
    return s.finish({ loud: 0.12, peak: 0.7 });
  }],
  scissors: [3, 0.5, (s) => {
    s.hiss(0, { length: 0.16, low: (t) => mix(2600, 5200, t), high: 11000, level: 0.24, shape: (t) => t ** 1.4 });
    s.drag(0, { length: 0.15, pace: (t) => mix(240, 520, t), grit: 0.2, level: 0.2, modes: [[3100, 0.8, 0.03], [4700, 0.6, 0.02], [7300, 0.4, 0.012]], shape: (t) => t });
    s.ring(0.155, [[2740, 0.8, 0.1], [4120, 0.7, 0.07], [6630, 0.4, 0.04]], { level: 0.5, hard: 0.95 });
    s.thump(0.155, { from: 230, to: 140, length: 0.04, level: 0.3 });
    return s.finish({ loud: 0.12 });
  }],
  tape: [4, 0.62, (s) => {
    s.drag(0, { length: 0.4, pace: (t) => mix(70, 310, t ** 1.5), grit: 0.12, level: 0.44, modes: [[1650, 0.8, 0.012], [2900, 0.8, 0.01], [4800, 0.5, 0.006]], shape: (t) => 0.35 + t * 0.65 });
    s.hiss(0, { length: 0.4, low: 2100, high: 7000, level: 0.09, shape: (t) => t });
    s.ring(0.405, [[1180, 0.8, 0.03], [2050, 0.7, 0.022], [3700, 0.4, 0.012]], { level: 0.6, hard: 0.75 });
    s.thump(0.405, { from: 210, to: 120, length: 0.05, level: 0.4 });
    return s.finish({ loud: 0.13 });
  }],
  pins: [4, 0.7, (s) => {
    for (let i = 0; i < 9; i += 1) s.ring(i * 0.022 + s.some(0, 0.03), bar(s.some(2900, 5200), s.some(0.12, 0.4), 0.3), { level: s.some(0.08, 0.26), hard: 0.92 });
    s.hiss(0, { length: 0.08, low: 200, high: 1100, level: 0.2 });
    return s.finish({ loud: 0.08 });
  }],
  skitter: [5, 0.34, (s) => {
    let at = 0;
    for (let i = 0; i < 9; i += 1) {
      const tone = s.some(1500, 2300);
      s.ring(at, [[tone, 1, 0.014], [tone * 1.6, 0.6, 0.009]], { level: s.some(0.2, 0.5), hard: 0.7 });
      at += s.some(0.022, 0.04);
    }
    return s.finish({ loud: 0.09 });
  }],
  claws: [5, 0.3, (s) => {
    [0, 0.07, 0.17, 0.225].forEach((at, i) => {
      s.ring(at + s.some(0, 0.008), sheet(s.some(760, 980) * (i % 2 ? 1.16 : 1), 0.024), { level: i % 2 ? 0.5 : 0.7, hard: 0.86 });
      s.hiss(at, { length: 0.008, low: 2400, high: 8000, level: 0.14 });
    });
    return s.finish({ loud: 0.12 });
  }],
  ladrido: [6, 0.36, (s, k) => {
    const [tone, long, late] = [s.some(560, 660), s.some(0.105, 0.14), s.some(0.006, 0.014)];
    const yap = (at, level, lean, breath) => s.voice(at, {
      length: long, level, breath, buzz: 0.5, wobble: 0.03,
      pitch: (t) => tone * lean * (t < 0.3 ? mix(0.86, 1.62, t / 0.3) : mix(1.62, 0.72, ((t - 0.3) / 0.7) ** 0.8)),
      mouth: (t) => [[mix(760, 1380, Math.sin(Math.PI * Math.min(1, t * 1.25))), 3.2], [mix(1900, 2650, Math.sin(Math.PI * t)), 5], [4100, 6]],
      shape: (t) => Math.min(1, t * 16) * (1 - t) ** 1.1,
    });
    s.hiss(0, { length: 0.02, low: 900, high: 5200, level: 0.16 });
    yap(late, 1, 1, 0.55);
    yap(late + 0.002, 0.34, 0.502, 0.1);
    s.hiss(late, { length: long * 0.9, low: 1500, high: 6400, level: 0.2, shape: (t) => Math.sin(Math.PI * t ** 0.5) ** 1.6 });
    s.thump(late, { from: 300, to: 170, length: 0.06, level: 0.3 });
    s.hiss(late + long * 0.9, { length: 0.05 + k * 0.004, low: 700, high: 3000, level: 0.05 });
    return s.finish({ loud: 0.15, peak: 0.7, floor: 140, drive: 0.5 });
  }],
  jadeo: [4, 1.5, (s) => {
    let at = 0.01;
    for (let i = 0; i < 10; i += 1) {
      const isOut = i % 2 === 0;
      const long = s.some(0.088, 0.112);
      s.hiss(at, { length: long, low: isOut ? 620 : 1250, high: isOut ? s.some(2300, 2900) : s.some(4200, 5200), q: 1.3, level: (isOut ? 0.5 : 0.28) * Math.sin(Math.PI * (i + 1) / 11.5) ** 0.5, shape: (t) => Math.sin(Math.PI * t ** 0.7) ** 1.3 });
      at += long + s.some(0.022, 0.04);
    }
    return s.finish({ loud: 0.07 });
  }],
  olfateo: [5, 0.85, (s) => {
    let at = 0.01;
    for (let i = 0; i < 4 + Math.floor(s.random() * 2); i += 1) {
      const long = s.some(0.055, 0.085);
      s.hiss(at, { length: long, low: (t) => mix(900, 2100, t), high: (t) => mix(3600, 6800, t), q: 1.5, level: s.some(0.3, 0.5), shape: (t) => t ** 0.5 * (1 - t) ** 0.7 * 1.6 });
      at += long + s.some(0.045, 0.085);
    }
    s.hiss(at, { length: 0.11, low: 420, high: 1900, level: 0.24, shape: (t) => Math.sin(Math.PI * t ** 0.5) });
    return s.finish({ loud: 0.06 });
  }],
  cascabel: [6, 0.5, (s) => {
    const shell = s.some(3050, 3500);
    let at = 0;
    for (let i = 0; i < 6; i += 1) {
      const level = s.some(0.3, 0.6) * (1 - i * 0.12);
      s.ring(at, [[shell, 1, 0.17], [shell * 1.473, 0.72, 0.13], [shell * 2.091, 0.5, 0.09], [shell * 2.566, 0.34, 0.06], [shell * 3.39, 0.2, 0.04]], { level, hard: 0.9 });
      s.hiss(at, { length: 0.004, low: 4000, high: 12000, level: level * 0.14 });
      at += s.some(0.026, 0.062);
    }
    return s.finish({ loud: 0.07, peak: 0.45, floor: 900 });
  }],
  tulle: [5, 0.5, (s) => {
    for (let i = 0; i < 8; i += 1) s.hiss(i * 0.052 + s.some(0, 0.008), { length: 0.045, low: 1100, high: 4800, level: 0.3 * (1 - i / 9), shape: (t) => Math.sin(Math.PI * t) });
    [0.02, 0.15, 0.29].forEach((at, i) => s.ring(at, tine([2637, 3136, 3520][i], 0.36), { level: 0.045, hard: 0.7 }));
    return s.finish({ loud: 0.07 });
  }],

  yarn: [6, 0.8, (s) => {
    const tone = s.some(150, 196);
    s.pluck(0, { tone, length: 0.62, soft: 0.68, dull: 0.42, level: 0.8 });
    s.pluck(0.004, { tone: tone * 2.01, length: 0.3, soft: 0.6, dull: 0.36, level: 0.24 });
    s.hiss(0, { length: 0.03, low: 500, high: 2400, level: 0.16 });
    s.ring(0, wood(300, { dull: 0.2 }), { level: 0.12, hard: 0.2 });
    return s.finish({ loud: 0.14 });
  }],
  stitch: [8, 0.17, (s) => {
    s.thump(0, { from: s.some(270, 320), to: 170, length: 0.028, level: 0.4 });
    s.hiss(0, { length: 0.012, low: 900, high: 4200, level: 0.24 });
    s.hiss(0.02, { length: 0.12, low: (t) => mix(1000, 1900, t), high: (t) => mix(2600, 4600, t), level: 0.17, shape: (t) => Math.sin(Math.PI * t) });
    return s.finish({ loud: 0.09 });
  }],
  twang: [4, 1.1, (s) => {
    const pace = s.some(66, 78);
    s.ring(0, wood(410, { long: 1.4, dull: 0.6 }), { level: 0.7, hard: 0.6 });
    s.thump(0, { from: 150, to: 70, length: 0.14, level: 0.6 });
    s.drag(0.012, { length: 0.95, pace: (t) => pace * (1 + t * 1.9), grit: 0.025, level: 0.9, modes: [[215, 0.7, 0.03], [470, 0.9, 0.022], [980, 0.6, 0.012], [2150, 0.34, 0.006]], shape: (t) => (1 - t) ** 1.7 });
    return s.finish({ loud: 0.2, drive: 0.3 });
  }],
  whoosh: [4, 0.8, (s) => {
    const top = s.some(1500, 2100);
    s.hiss(0, { length: 0.74, low: (t) => mix(190, 620, Math.sin(t * Math.PI)), high: (t) => mix(520, top, Math.sin(t * Math.PI) ** 1.4), q: 1, level: 0.8, shape: (t) => Math.sin(Math.PI * t ** 0.66) ** 1.7 });
    return s.finish({ loud: 0.15 });
  }],
  line: [3, 0.5, (s) => {
    s.drag(0, { length: 0.4, pace: (t) => mix(130, 520, t), grit: 0.25, level: 0.5, modes: [[880, 0.7, 0.02], [1750, 0.8, 0.014], [3300, 0.5, 0.008]], shape: (t) => Math.min(1, t * 6) * (1 - t) ** 0.6 });
    s.ring(0, bar(1900, 0.3, 0.4), { level: 0.24, hard: 0.85 });
    return s.finish({ loud: 0.14 });
  }],

  drop: [9, 0.2, (s, k) => {
    s.bubble(0.004, { wide: s.some(3.4, 7), level: 0.8, rise: s.some(0.08, 0.2) });
    s.hiss(0, { length: 0.006, low: 2500, high: 9000, level: 0.12 });
    if (k % 2) s.bubble(0.05 + s.some(0, 0.03), { wide: s.some(2.4, 4), level: 0.3, rise: 0.14 });
    return s.finish({ loud: 0.12 });
  }],
  splash: [5, 1.1, (s) => {
    s.thump(0, { from: 140, to: 58, length: 0.16, level: 0.5 });
    s.hiss(0, { length: 0.7, low: (t) => mix(420, 1500, t), high: (t) => mix(7200, 2800, t), level: 0.55, rise: 0.035, bend: 3.4 });
    for (let i = 0; i < 34; i += 1) s.bubble(0.03 + s.random() ** 1.7 * 0.8, { wide: s.some(1.8, 9), level: s.some(0.06, 0.3), rise: s.some(0.05, 0.24) });
    return s.finish({ loud: 0.18 });
  }],
  oar: [4, 0.95, (s) => {
    s.hiss(0, { length: 0.8, low: 260, high: (t) => mix(800, 1900, Math.sin(t * Math.PI)), level: 0.4, shape: (t) => Math.sin(Math.PI * t ** 0.7) ** 1.4 });
    for (let i = 0; i < 26; i += 1) s.bubble(0.08 + s.random() * 0.72, { wide: s.some(3, 12), level: s.some(0.05, 0.22), rise: s.some(0.04, 0.16) });
    return s.finish({ loud: 0.13 });
  }],
  whale: [3, 3, (s, k) => {
    const song = glide([[0, 5, 9, 12, 10, 5, 2], [7, 12, 14, 9, 5, 7, 3], [0, 3, 10, 12, 7, 9, 4]][k]);
    const tone = s.some(126, 138);
    const sing = (at, level, lean, breath) => s.voice(at, {
      length: 1.9, level, breath, wobble: 0.017,
      pitch: (t) => tone * lean * 2 ** (song(t) / 12),
      mouth: (t) => [[mix(330, 520, Math.sin(t * Math.PI)), 4], [mix(720, 1080, Math.sin(t * Math.PI)), 6], [2100, 9]],
      shape: (t) => Math.sin(Math.PI * t ** 0.72) ** 0.8 * (0.82 + 0.18 * Math.sin(t * 34)),
    });
    [[0, 1, 1, 0.05], [0.012, 0.5, 2.004, 0.02], [0.23, 0.34, 0.998, 0], [0.47, 0.2, 1.003, 0], [0.74, 0.1, 0.997, 0]].forEach((own) => sing(...own));
    for (let i = 0; i < 9; i += 1) s.bubble(0.1 + s.random() * 1.9, { wide: s.some(6, 15), level: s.some(0.03, 0.1), rise: s.some(0.05, 0.14) });
    return s.finish({ loud: 0.17, peak: 0.8, floor: 90 });
  }],
  calf: [4, 1.5, (s, k) => {
    const song = glide([[0, 7, 12, 9], [3, 0, 8, 14], [0, 9, 5, 12], [5, 12, 9, 2]][k]);
    const tone = s.some(318, 350);
    const sing = (at, level, lean) => s.voice(at, {
      length: 0.74, level, breath: 0.05, wobble: 0.02,
      pitch: (t) => tone * lean * 2 ** (song(t) / 12),
      mouth: (t) => [[mix(520, 880, t), 5], [mix(1300, 1900, t), 8], [3100, 9]],
      shape: (t) => Math.min(1, t * 7) * Math.sin(Math.PI * t ** 0.8) ** 0.6 * (t > 0.4 && t < 0.47 ? 0.45 : 1),
    });
    [[0, 1, 1], [0.008, 0.26, 2.006], [0.19, 0.26, 1.002], [0.39, 0.13, 0.998]].forEach((own) => sing(...own));
    return s.finish({ loud: 0.14, peak: 0.75, floor: 150 });
  }],
  spout: [4, 1.5, (s) => {
    s.thump(0, { from: 210, to: 92, length: 0.09, level: 0.4 });
    s.hiss(0, { length: 0.95, low: (t) => mix(520, 1500, t), high: (t) => mix(7600, 3400, t), q: 0.9, level: 0.6, shape: (t) => Math.min(1, t * 22) * (1 - t) ** 1.5 * (0.86 + 0.14 * Math.sin(t * 61)) });
    s.hiss(0.02, { length: 0.5, low: 190, high: 700, q: 1.6, level: 0.34, shape: (t) => Math.sin(Math.PI * t ** 0.5) });
    for (let i = 0; i < 30; i += 1) s.bubble(0.42 + s.random() ** 0.8 * 0.95, { wide: s.some(1.8, 5), level: s.some(0.05, 0.2), rise: s.some(0.08, 0.24) });
    return s.finish({ loud: 0.16 });
  }],
  plunge: [4, 2, (s) => {
    s.thump(0, { from: 152, to: 40, length: 0.34, level: 0.95 });
    s.thump(0.05, { from: 250, to: 110, length: 0.12, level: 0.3 });
    s.hiss(0, { length: 1.25, low: (t) => mix(210, 1500, t), high: (t) => mix(8200, 2300, t), level: 0.72, rise: 0.05, bend: 2.8 });
    s.hiss(0.16, { length: 0.8, low: 120, high: 520, level: 0.5, shape: (t) => Math.sin(Math.PI * t ** 0.6) });
    for (let i = 0; i < 24; i += 1) s.bubble(0.12 + s.random() * 0.7, { wide: s.some(8, 22), level: s.some(0.08, 0.3), rise: s.some(0.04, 0.12) });
    for (let i = 0; i < 46; i += 1) s.bubble(0.38 + s.random() ** 1.3 * 1.5, { wide: s.some(1.6, 5.5), level: s.some(0.04, 0.2), rise: s.some(0.06, 0.24) });
    return s.finish({ loud: 0.24, drive: 0.4 });
  }],
  sink: [2, 3.2, (s) => {
    [[0.1, 1.1, 46, 21, 1], [0.95, 1.2, 33, 15, 0.8]].forEach(([at, length, from, to, level]) => s.drag(at, {
      length, pace: (t) => mix(from, to, t), grit: 0.34, level: level * 74, modes: [[s.some(132, 146), 1, 0.16], [s.some(318, 340), 0.8, 0.1], [s.some(566, 600), 0.42, 0.06], [1180, 0.16, 0.03]], shape: (t) => Math.sin(Math.PI * t ** 0.7) ** 0.8,
    }));
    s.hiss(0, { length: 2.4, low: 70, high: (t) => mix(1500, 260, Math.sqrt(t)), level: 0.5, shape: (t) => Math.sin(Math.PI * t ** 0.55) ** 1.3 });
    for (let i = 0; i < 16; i += 1) s.bubble(0.5 + (i / 16) * 1.5 + s.some(-0.05, 0.05), { wide: s.some(18, 38), level: s.some(0.1, 0.3), rise: s.some(0.02, 0.06) });
    for (let i = 0; i < 90; i += 1) s.bubble(0.35 + s.random() ** 0.9 * 2.5, { wide: s.some(3, 15), level: s.some(0.05, 0.26) * (1 - i / 180), rise: s.some(0.04, 0.16) });
    return s.finish({ loud: 0.19, drive: 0.3 });
  }],
  blast: [4, 1.9, (s) => {
    s.hiss(0, { length: 0.035, low: 900, high: 9500, level: 1.1, rise: 0.02, bend: 2.4 });
    s.thump(0, { from: 196, to: 33, length: 0.62, level: 1.15 });
    s.thump(0.07, { from: 92, to: 41, length: 0.5, level: 0.5 });
    s.hiss(0.004, { length: 1.15, low: 38, high: (t) => mix(4600, 190, t ** 0.42), level: 1, rise: 0.008, bend: 3 });
    s.ring(0.012, [[214, 1, 0.5], [391, 0.8, 0.36], [623, 0.6, 0.24], [1015, 0.4, 0.15], [1740, 0.24, 0.08]], { level: 0.24, hard: 0.5 });
    for (let i = 0; i < 9; i += 1) s.ring(0.05 + s.random() ** 1.4 * 0.5, wood(s.some(260, 720), { long: 1.3, dull: 0.8 }), { level: s.some(0.1, 0.34), hard: 0.8 });
    s.crackle(0.12, { length: 1.5, rate: 75, level: 0.46, low: 500, high: 3600, short: 0.008, spread: (t) => (1 - t) ** 1.5 });
    return s.finish({ loud: 0.3, drive: 1.3 });
  }],
  mortar: [5, 1.35, (s) => {
    const tube = s.some(104, 118);
    s.hiss(0, { length: 0.03, low: 900, high: 5200, level: 0.6, rise: 0.04, bend: 2 });
    s.thump(0, { from: s.some(176, 196), to: 43, length: 0.36, level: 1.2 });
    s.ring(0.004, [[tube, 1, 0.24], [tube * 2.02, 0.62, 0.16], [tube * 3.05, 0.34, 0.1], [tube * 5.1, 0.16, 0.05]], { level: 0.5, hard: 0.3 });
    s.hiss(0.008, { length: 0.34, low: (t) => mix(240, 90, t), high: (t) => mix(1900, 260, t ** 0.5), q: 1.6, level: 0.62, rise: 0.05, bend: 2.6 });
    s.ring(0.012, [[742, 1, 0.07], [1310, 0.5, 0.04], [2260, 0.26, 0.022]], { level: 0.12, hard: 0.6 });
    s.ring(0.13, wood(s.some(150, 172), { long: 1.5, dull: 0.5 }), { level: 0.34, hard: 0.35 });
    s.ring(0.24, wood(s.some(196, 224), { long: 1.1, dull: 0.4 }), { level: 0.15, hard: 0.35 });
    s.hiss(0.12, { length: 1.05, low: 50, high: 420, level: 0.26, rise: 0.12, bend: 2.6 });
    return s.finish({ loud: 0.25, drive: 0.8 });
  }],
  'mortar-turn': [3, 0.62, (s) => {
    s.hiss(0, { length: 0.44, low: 130, high: (t) => mix(520, 900, Math.sin(t * Math.PI)), level: 0.3, rise: 0.3, bend: 1.4 });
    for (let i = 0; i < 6; i += 1) s.ring(0.03 + i * 0.072 + s.some(0, 0.012), wood(s.some(270, 340), { dull: 0.5 }), { level: s.some(0.1, 0.2), hard: 0.45 });
    s.ring(0.5, [[s.some(610, 680), 1, 0.06], [1420, 0.4, 0.03]], { level: 0.24, hard: 0.6 });
    s.ring(0.502, wood(s.some(170, 196), { long: 1.2, dull: 0.4 }), { level: 0.4, hard: 0.35 });
    return s.finish({ loud: 0.13, peak: 0.6 });
  }],
  shell: [4, 0.72, (s) => {
    const fall = s.some(0.94, 1.06);
    const path = (t) => mix(2150, 880, t ** 1.5) * fall * (1 + 0.012 * Math.sin(t * 74));
    const swell = (t) => Math.min(1, t * 5) * (0.35 + 0.65 * t) * Math.min(1, (1 - t) * 22);
    s.hiss(0, { length: 0.68, low: (t) => path(t) * 0.94, high: (t) => path(t) * 1.06, q: 7, level: 0.07, shape: swell });
    s.hiss(0, { length: 0.68, low: (t) => path(t) * 0.5, high: (t) => path(t) * 2.2, level: 0.16, shape: (t) => swell(t) * (0.8 + 0.2 * Math.sin(t * 118)) });
    return s.finish({ loud: 0.12, floor: 180 });
  }],
  plume: [5, 2.2, (s) => {
    s.hiss(0, { length: 0.03, low: 700, high: 5200, level: 0.5, rise: 0.03 });
    s.thump(0, { from: 168, to: 44, length: 0.26, level: 0.9 });
    s.hiss(0.01, { length: 0.85, low: (t) => mix(180, 1300, t ** 0.6), high: (t) => mix(4200, 7200, Math.sin(t * Math.PI)), level: 0.62, shape: (t) => Math.min(1, t * 12) * (1 - t) ** 1.7 });
    for (let i = 0; i < 14; i += 1) s.bubble(0.05 + s.random() * 0.5, { wide: s.some(10, 26), level: s.some(0.1, 0.34), rise: s.some(0.03, 0.1) });
    s.hiss(0.5, { length: 1.25, low: 1500, high: (t) => mix(7800, 4200, t), level: 0.17, shape: (t) => Math.sin(Math.PI * t ** 0.5) ** 1.5 });
    for (let i = 0; i < 74; i += 1) {
      const t = s.random() ** 0.8;
      s.bubble(0.5 + t * 1.5, { wide: s.some(1.5, 5.6), level: s.some(0.05, 0.22) * (1 - t * 0.7), rise: s.some(0.06, 0.24) });
    }
    return s.finish({ loud: 0.2, drive: 0.3 });
  }],
  moor: [5, 0.7, (s) => {
    s.ring(0, wood(s.some(205, 246), { long: 1.1, dull: 0.4 }), { level: 0.42, hard: 0.3 });
    s.thump(0, { from: 150, to: 76, length: 0.09, level: 0.34 });
    s.hiss(0.012, { length: 0.42, low: 300, high: (t) => mix(2600, 1100, t), level: 0.26, rise: 0.1, bend: 2.4 });
    for (let i = 0; i < 13; i += 1) s.bubble(0.03 + s.random() * 0.46, { wide: s.some(3, 12), level: s.some(0.08, 0.24), rise: s.some(0.05, 0.18) });
    return s.finish({ loud: 0.14 });
  }],

  match: [3, 0.8, (s) => {
    s.drag(0, { length: 0.13, pace: 460, grit: 0.7, level: 0.4, modes: [[2300, 0.7, 0.004], [4100, 0.8, 0.003], [6500, 0.5, 0.002]] });
    s.hiss(0.09, { length: 0.6, low: (t) => mix(900, 240, t), high: (t) => mix(8600, 1200, t), level: 0.5, rise: 0.07, bend: 2.6 });
    s.crackle(0.12, { length: 0.55, rate: 60, level: 0.3, low: 1800, high: 7000, spread: (t) => (1 - t) ** 1.2 });
    return s.finish({ loud: 0.15 });
  }],
  blow: [4, 0.8, (s) => {
    s.hiss(0, { length: 0.7, low: 330, high: (t) => mix(1100, 2300, Math.sin(t * Math.PI)), q: 1.3, level: 0.6, shape: (t) => Math.sin(Math.PI * t ** 0.5) ** 1.2 });
    s.hiss(0, { length: 0.5, low: 3200, high: 7600, level: 0.07, shape: (t) => Math.sin(Math.PI * t) });
    return s.finish({ loud: 0.15 });
  }],
  scratch: [7, 0.15, (s) => {
    s.drag(0, { length: 0.12, pace: s.some(420, 640), grit: 0.75, level: 0.4, modes: [[1900, 0.6, 0.004], [3600, 0.9, 0.003], [5900, 0.7, 0.002]] });
    s.hiss(0, { length: 0.12, low: 2300, high: 8800, level: 0.2, shape: (t) => Math.sin(Math.PI * t) });
    return s.finish({ loud: 0.11 });
  }],
  shutter: [3, 0.5, (s) => {
    [[0, 1, 1750], [0.013, 0.6, 2900], [0.086, 0.8, 1450], [0.1, 0.4, 2350]].forEach(([at, level, tone]) => {
      s.ring(at, [[tone, 1, 0.014], [tone * 1.66, 0.7, 0.01], [tone * 2.7, 0.4, 0.007]], { level: level * 0.6, hard: 0.86 });
      s.thump(at, { from: 210, to: 130, length: 0.03, level: level * 0.34 });
    });
    s.drag(0.13, { length: 0.3, pace: 190, grit: 0.08, level: 0.16, modes: [[1250, 0.8, 0.01], [2600, 0.6, 0.006]] });
    return s.finish({ loud: 0.16 });
  }],

  heart: [3, 0.36, (s) => {
    s.thump(0, { from: s.some(92, 100), to: 46, length: 0.24, level: 1, rise: 0.006 });
    s.thump(0.004, { from: 214, to: 112, length: 0.13, level: 0.42, rise: 0.005 });
    s.hiss(0, { length: 0.11, low: 70, high: 520, level: 0.3, rise: 0.1 });
    return s.finish({ loud: 0.26, drive: 0.9 });
  }],
  stamp: [5, 0.32, (s) => {
    s.thump(0, { from: s.some(122, 140), to: 64, length: 0.12, level: 0.62, rise: 0.004 });
    s.hiss(0, { length: 0.09, low: 190, high: s.some(1100, 1500), level: 0.7, bend: 2.6 });
    s.ring(0.001, sheet(s.some(300, 360), 0.03), { level: 0.22, hard: 0.2 });
    s.hiss(0.05, { length: 0.16, low: 1100, high: 3800, level: 0.06, rise: 0.3 });
    return s.finish({ loud: 0.2 });
  }],
  latch: [4, 0.42, (s) => {
    const body = [[612, 0.8, 0.13], [1480, 0.8, 0.17], [2230, 0.6, 0.12], [3310, 0.45, 0.085], [4870, 0.3, 0.06], [6420, 0.2, 0.04]];
    const lean = s.some(0.97, 1.04);
    [[0, 1], [s.some(0.015, 0.024), 0.42]].forEach(([at, level], i) => {
      s.ring(at, body.map(([tone, gain, long]) => [tone * lean * (1 + i * 0.06), gain, long]), { level: level * 0.42, hard: 0.86 });
      s.hiss(at, { length: 0.005, low: 2600, high: 9500, level: 0.24 * level });
    });
    s.thump(0, { from: 220, to: 118, length: 0.06, level: 0.5 });
    return s.finish({ loud: 0.19 });
  }],
  rattle: [4, 0.46, (s) => {
    let at = 0;
    for (let i = 0; i < 6; i += 1) {
      const [lean, level] = [s.some(0.92, 1.12), s.some(0.3, 0.75) * (1 - i * 0.1)];
      s.ring(at, [[930, 0.7, 0.06], [1480, 0.8, 0.09], [2510, 0.6, 0.06], [3990, 0.4, 0.04]].map(([tone, gain, long]) => [tone * lean, gain, long]), { level: level * 0.4, hard: 0.8 });
      at += s.some(0.035, 0.08);
    }
    return s.finish({ loud: 0.1 });
  }],
  wax: [4, 0.6, (s) => {
    s.thump(0, { from: 270, to: 120, length: 0.05, level: 0.6 });
    s.ring(0, sheet(s.some(820, 980), 0.02), { level: 0.6, hard: 0.86 });
    s.crackle(0, { length: 0.1, rate: 460, level: 0.7, low: 700, high: 4600, short: 0.003, spread: (t) => (1 - t) ** 0.7 });
    s.crackle(0.1, { length: 0.42, rate: 70, level: 0.26, low: 1600, high: 6400, spread: (t) => (1 - t) ** 1.4 });
    return s.finish({ loud: 0.18 });
  }],

  tine: [4, 1.5, (s) => {
    const tone = 659.25;
    s.ring(0, tine(tone, 1.25), { level: 0.6, hard: 0.6 });
    s.ring(0, wood(410, { dull: 0.3 }), { level: 0.09, hard: 0.4 });
    s.hiss(0, { length: 0.007, low: 1800, high: 7000, level: 0.05 });
    return s.finish({ loud: 0.13, peak: 0.6 });
  }],
  spark: [4, 1.1, (s) => {
    s.ring(0, [[1318.5, 1, 0.95], [1322.6, 0.4, 0.8], [2650, 0.09, 0.34], [8267, 0.1, 0.05]], { level: 0.5, hard: 0.6 });
    s.ring(0, wood(620, { dull: 0.3 }), { level: 0.06, hard: 0.4 });
    return s.finish({ loud: 0.11, peak: 0.5 });
  }],
  bird: [8, 0.6, (s, k) => {
    const notes = 2 + (k % 4);
    let at = 0;
    for (let i = 0; i < notes; i += 1) {
      const [from, to, long] = [s.some(2500, 3500), s.some(2700, 4300), s.some(0.045, 0.1)];
      const start = Math.round(at * RATE);
      let turn = 0;
      for (let n = 0; n < long * RATE; n += 1) {
        const t = n / (long * RATE);
        turn += (TAU * (mix(from, to, t) + Math.sin(t * 40) * 90)) / RATE;
        s.tape[start + n] += Math.sin(turn) * Math.sin(Math.PI * t) ** 1.4 * 0.5;
      }
      at += long + s.some(0.02, 0.07);
    }
    return s.finish({ loud: 0.09, peak: 0.4 });
  }],

  'disc-felt': [6, 0.2, (s) => {
    s.thump(0, { from: s.some(190, 220), to: 104, length: 0.07, level: 0.6 });
    s.ring(0, wood(s.some(600, 720), { dull: 0.34 }), { level: 0.3, hard: 0.35 });
    s.hiss(0, { length: 0.03, low: 400, high: 2200, level: 0.2 });
    return s.finish({ loud: 0.16, peak: 0.72 });
  }],
  'disc-flip': [8, 0.16, (s) => {
    const tone = s.some(900, 1060);
    s.ring(0, wood(tone, { long: 0.9, dull: 0.5 }), { level: 0.44, hard: 0.55 });
    s.ring(0, [[tone * 3.3, 1, 0.009], [tone * 5.1, 0.5, 0.005]], { level: 0.14, hard: 0.8 });
    s.thump(0, { from: 240, to: 150, length: 0.035, level: 0.26 });
    return s.finish({ loud: 0.13, peak: 0.6 });
  }],
  'disc-slide': [4, 0.3, (s) => {
    s.hiss(0, { length: 0.12, low: 900, high: 3600, level: 0.16, rise: 0.5 });
    [0.02, 0.07, 0.1].forEach((at, i) => s.ring(at + s.some(0, 0.01), wood(s.some(880, 1180), { long: 0.8, dull: 0.5 }), { level: 0.3 - i * 0.07, hard: 0.6 }));
    return s.finish({ loud: 0.1, peak: 0.5 });
  }],
  'disc-wood': [7, 0.2, (s) => {
    const tone = s.some(560, 680);
    s.ring(0, wood(tone, { long: 1.1, dull: 0.52 }), { level: 0.5, hard: 0.5 });
    s.thump(0, { from: 200, to: 116, length: 0.055, level: 0.4 });
    s.ring(s.some(0.018, 0.03), wood(tone * 1.12, { dull: 0.4 }), { level: 0.1, hard: 0.5 });
    return s.finish({ loud: 0.16, peak: 0.72 });
  }],
  'disc-take': [6, 0.24, (s) => {
    const tone = s.some(760, 900);
    [0, s.some(0.05, 0.07), s.some(0.09, 0.12)].forEach((at, i) => s.ring(at, wood(tone * (1 + i * 0.05), { dull: 0.5 }), { level: 0.44 * 0.42 ** i, hard: 0.6 }));
    s.hiss(0, { length: 0.05, low: 700, high: 2800, level: 0.08 });
    return s.finish({ loud: 0.13, peak: 0.6 });
  }],
  crown: [3, 1.3, (s) => {
    [[0, 1174.7], [0.09, 1480], [0.18, 1760], [0.3, 2349.3]].forEach(([at, tone], i) => s.ring(at, bar(tone, 0.8 + i * 0.1, 0.34), { level: 0.24 + i * 0.05, hard: 0.5 }));
    s.ring(0.5, wood(640, { dull: 0.4 }), { level: 0.3, hard: 0.5 });
    return s.finish({ loud: 0.12, peak: 0.55 });
  }],
  'tile-set': [8, 0.24, (s) => {
    const tone = s.some(1750, 2100);
    s.ring(0, [[tone, 1, 0.016], [tone * 1.83, 0.7, 0.011], [tone * 2.94, 0.42, 0.007], [tone * 4.2, 0.2, 0.004]], { level: 0.42, hard: 0.85 });
    s.ring(0.001, wood(s.some(300, 360), { long: 1.3, dull: 0.4 }), { level: 0.42, hard: 0.4 });
    s.thump(0, { from: 190, to: 96, length: 0.06, level: 0.46 });
    s.ring(s.some(0.022, 0.034), [[tone * 1.06, 1, 0.01], [tone * 1.9, 0.5, 0.006]], { level: 0.12, hard: 0.7 });
    return s.finish({ loud: 0.16, peak: 0.74 });
  }],
  'tile-rack': [8, 0.16, (s) => {
    const tone = s.some(2000, 2500);
    s.ring(0, [[tone, 1, 0.012], [tone * 1.8, 0.6, 0.008], [tone * 2.9, 0.3, 0.005]], { level: 0.34, hard: 0.7 });
    s.ring(0.001, wood(s.some(560, 700), { long: 1.1, dull: 0.5 }), { level: 0.34, hard: 0.5 });
    s.ring(s.some(0.016, 0.026), wood(s.some(640, 760), { dull: 0.4 }), { level: 0.13, hard: 0.5 });
    return s.finish({ loud: 0.13, peak: 0.62 });
  }],
  'tile-slide': [5, 0.3, (s) => {
    s.hiss(0, { length: 0.22, low: 620, high: 2500, level: 0.26, rise: 0.35 });
    s.ring(0.01, [[s.some(1900, 2300), 1, 0.01], [s.some(3600, 4100), 0.5, 0.006]], { level: 0.14, hard: 0.6 });
    return s.finish({ loud: 0.08, peak: 0.4 });
  }],
  'tile-turn': [4, 0.46, (s) => {
    s.hiss(0, { length: 0.12, low: 500, high: 2400, level: 0.1, rise: 0.4 });
    for (let i = 0; i < 7; i += 1) {
      const [at, tone] = [0.06 + i * 0.042 + s.some(0, 0.016), s.some(1700, 2500)];
      s.ring(at, [[tone, 1, 0.013], [tone * 1.82, 0.6, 0.008], [tone * 2.9, 0.3, 0.005]], { level: s.some(0.16, 0.34), hard: 0.75 });
      s.ring(at, wood(s.some(480, 640), { dull: 0.44 }), { level: 0.2, hard: 0.45 });
    }
    return s.finish({ loud: 0.12, peak: 0.6 });
  }],
  'tile-wash': [3, 1.25, (s) => {
    [0, 0.34, 0.68].forEach((at) => s.hiss(at, { length: 0.42, low: 480, high: 2200, level: 0.13, rise: 0.5 }));
    for (let i = 0; i < 44; i += 1) {
      const part = i / 44;
      const [at, tone] = [0.03 + part * 1.06 + s.some(0, 0.022), s.some(1500, 2800)];
      const level = s.some(0.07, 0.3) * (0.55 + 0.45 * Math.sin(part * Math.PI * 3) ** 2) * (1 - part ** 4);
      s.ring(at, [[tone, 1, 0.014], [tone * 1.83, 0.6, 0.009], [tone * 2.94, 0.3, 0.005]], { level, hard: s.some(0.5, 0.85) });
      if (i % 3 === 0) s.ring(at, wood(s.some(360, 560), { long: 1.2, dull: 0.4 }), { level: level * 0.8, hard: 0.4 });
    }
    return s.finish({ loud: 0.13, peak: 0.66 });
  }],
  'stone-bowl': [6, 0.26, (s) => {
    const tone = s.some(430, 540);
    s.ring(0, wood(tone, { long: 1.25, dull: 0.5 }), { level: 0.5, hard: 0.5 });
    s.thump(0, { from: 210, to: 128, length: 0.05, level: 0.3 });
    s.ring(0, [[s.some(3300, 3900), 1, 0.011], [s.some(5200, 6100), 0.6, 0.007]], { level: 0.2, hard: 0.9 });
    const late = s.some(0.055, 0.075);
    s.ring(late, wood(tone * 1.03, { dull: 0.4 }), { level: 0.15, hard: 0.5 });
    s.ring(late, [[s.some(3300, 4000), 1, 0.008]], { level: 0.06, hard: 0.9 });
    return s.finish({ loud: 0.15, peak: 0.7 });
  }],
  'stone-clack': [8, 0.18, (s) => {
    const tone = s.some(2500, 3200);
    s.ring(0, [[tone, 1, 0.019], [tone * 1.52, 0.7, 0.013], [tone * 2.31, 0.4, 0.008], [tone * 3.1, 0.2, 0.005]], { level: 0.4, hard: 0.85 });
    s.ring(0.001, wood(s.some(520, 660), { dull: 0.42 }), { level: 0.24, hard: 0.4 });
    const late = s.some(0.026, 0.05);
    s.ring(late, [[tone * s.some(1.05, 1.18), 1, 0.012], [tone * 1.8, 0.5, 0.007]], { level: s.some(0.1, 0.2), hard: 0.8 });
    return s.finish({ loud: 0.13, peak: 0.62 });
  }],
  'stone-scoop': [4, 0.42, (s) => {
    s.hiss(0, { length: 0.26, low: 500, high: 2600, level: 0.07, rise: 0.4 });
    for (let i = 0; i < 8; i += 1) {
      const at = 0.01 + 0.26 * (i / 8) ** 0.8 + s.some(0, 0.02);
      const tone = s.some(2200, 3700);
      s.ring(at, [[tone, 1, 0.015], [tone * 1.57, 0.5, 0.009], [tone * 2.4, 0.25, 0.005]], { level: s.some(0.12, 0.34) * (1 - i * 0.05), hard: 0.75 });
      if (i < 3) s.ring(at, wood(s.some(400, 560), { dull: 0.4 }), { level: 0.16, hard: 0.35 });
    }
    return s.finish({ loud: 0.12, peak: 0.6 });
  }],
  'stone-pour': [4, 0.95, (s) => {
    for (let i = 0; i < 17; i += 1) {
      const at = 0.02 + 0.62 * (i / 17) ** 0.92 + s.some(0, 0.03);
      const tone = s.some(2100, 3600);
      const level = s.some(0.16, 0.42) * (1 - (i / 17) * 0.45);
      s.ring(at, [[tone, 1, 0.017], [tone * 1.53, 0.55, 0.01], [tone * 2.37, 0.3, 0.006]], { level, hard: 0.8 });
      if (i % 2 === 0) s.ring(at, wood(s.some(330, 470), { long: 1.2, dull: 0.44 }), { level: level * 0.7, hard: 0.4 });
    }
    return s.finish({ loud: 0.13, peak: 0.66 });
  }],

  ...pair('hola', 4, 0.42, (s, who) => say(s, who, 0, 0.36, [0, 5, 3, 7], ['o', 'a', 'a'])),
  ...pair('ah', 4, 0.42, (s, who) => say(s, who, 0, 0.34, [2, 9, 8], ['m', 'a', 'o'])),
  ...pair('oh', 4, 0.6, (s, who) => say(s, who, 0, 0.5, [7, 9, 1], ['u', 'o', 'u'])),
  ...pair('duda', 4, 0.5, (s, who) => say(s, who, 0, 0.42, [0, -1, 6], ['m', 'm', 'u'])),
  ...pair('uy', 4, 0.4, (s, who) => say(s, who, 0, 0.3, [10, 7, 3], ['u', 'i'])),
  ...pair('risa', 4, 0.86, (s, who, k) => {
    const many = 4 + (k % 2);
    for (let i = 0; i < many; i += 1) say(s, who, i * 0.135 + s.some(0, 0.012), 0.115, [9 - i * 1.2, 5 - i * 1.2], [who === 'el' ? 'a' : 'i', who === 'el' ? 'o' : 'e'], { level: 1 - i * 0.13, shape: (t) => Math.min(1, t / 0.1) * (1 - t) ** 0.8, breath: 0.18 });
  }),
  ...pair('mua', 3, 0.42, (s, who) => {
    say(s, who, 0, 0.13, [3, 6], ['m', 'u'], { level: 0.7, breath: 0.12 });
    s.hiss(0.13, { length: 0.05, low: 1700, high: 4600, q: 3, level: 0.5, rise: 0.1 });
    s.thump(0.135, { from: 520, to: 1100, length: 0.03, level: 0.3 });
    say(s, who, 0.19, 0.16, [8, 5], ['a', 'a'], { level: 0.55, breath: 0.3 });
  }),
  ...pair('susurro', 4, 0.9, (s, who) => {
    for (let i = 0; i < 5; i += 1) say(s, who, i * 0.15 + s.some(0, 0.03), 0.12, [2, 1], [['e', 'i', 'a', 'o', 'u'][i], 'e'], { level: 0.5, breath: 0.9 });
  }),
  ...pair('canto', 4, 1.5, (s, who, k) => {
    [[0, 4, 7, 4], [7, 4, 2, 0], [0, 2, 4, 7], [4, 7, 9, 7]][k].forEach((step, i) => say(s, who, i * 0.32, 0.29, [step, step], ['m', 'u'], { level: 0.8 }));
  }),
  ...pair('bostezo', 2, 1.5, (s, who) => say(s, who, 0, 1.35, [0, 7, 8, 2, -5], ['u', 'a', 'a', 'o', 'm'], { breath: 0.3, shape: (t) => Math.sin(Math.PI * t ** 0.8) ** 1.2 })),
  ...pair('ronquido', 3, 1.5, (s, who) => {
    if (who === 'el') s.drag(0, { length: 0.8, pace: (t) => 34 + t * 10, grit: 0.2, level: 0.5, modes: [[210, 1, 0.024], [480, 0.7, 0.016], [1250, 0.24, 0.008]], shape: (t) => Math.sin(Math.PI * t) ** 1.3 });
    s.hiss(who === 'el' ? 0.86 : 0.1, { length: 0.55, low: who === 'el' ? 500 : 1500, high: who === 'el' ? 1700 : 3600, q: 2, level: 0.26, shape: (t) => Math.sin(Math.PI * t) ** 1.4 });
  }),
  ...pair('mareo', 3, 0.95, (s, who) => say(s, who, 0, 0.85, [4, -1, 4, -3, 1, -6], ['u', 'o', 'u', 'o', 'u'])),
};

const LOOPS = {
  'roll-felt': [4, 0.5, (tape, random) => {
    const [low, nap] = [createNoise(random), createNoise(random)];
    low.tune(90, 420, 0.7);
    nap.tune(900, 2600);
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      const turn = 0.5 + 0.5 * Math.sin(TAU * 13 * time + 0.8 * Math.sin(TAU * 1.5 * time));
      tape[i] = low.next() * (0.62 + 0.38 * turn) + nap.next() * (0.07 + 0.05 * turn);
    }
  }],
  'roll-rail': [4, 0.5, (tape, random, seconds) => {
    const s = createTake(seconds, 41);
    s.drag(0, { length: seconds, pace: 34, level: 0.7, grit: 0.22, shape: () => 1, modes: [[610, 1, 0.05], [1490, 0.5, 0.03], [2720, 0.26, 0.016]] });
    s.hiss(0, { length: seconds, low: 300, high: 1900, level: 0.08, shape: () => 1 });
    tape.set(s.tape);
  }],
  barrio: [13, 1.5, (tape, random) => {
    const noise = createNoise(random);
    const late = random() * 6;
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      if (i % 64 === 0) noise.tune(130, 480 + 260 * Math.sin(time * 0.61 + late) + 120 * Math.sin(time * 1.7));
      tape[i] = noise.next() * (0.34 + 0.16 * Math.sin(time * 0.48 + late) + 0.08 * Math.sin(time * 1.31));
    }
  }],
  costa: [17, 2, (tape, random) => {
    const [deep, foam] = [createNoise(random), createNoise(random)];
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      const [one, two] = [(time / 8.5) % 1, (time / 8.5 + 0.47) % 1];
      const wave = (t) => (t < 0.34 ? (t / 0.34) ** 2 : (1 - (t - 0.34) / 0.66) ** 2.2);
      const swell = wave(one) + wave(two) * 0.6;
      if (i % 64 === 0) {
        deep.tune(80, 260 + swell * 420);
        foam.tune(900 + swell * 500, 2600 + swell * 3000);
      }
      const hiss = (one > 0.3 ? (1 - (one - 0.3) / 0.7) ** 1.6 : (one / 0.3) ** 4) * 0.16;
      tape[i] = deep.next() * (0.16 + swell * 0.5) + foam.next() * hiss;
    }
  }],
  papel: [13, 1.5, (tape, random) => {
    const [air, leaves] = [createNoise(random), createNoise(random)];
    let shiver = 0;
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      const gust = Math.max(0, Math.sin(time * 0.96) + Math.sin(time * 0.37 + 1)) ** 1.6;
      if (i % 64 === 0) {
        air.tune(150, 420 + gust * 260);
        leaves.tune(2100, 5200);
        shiver += (random() - shiver) * 0.4;
      }
      tape[i] = air.next() * (0.24 + gust * 0.16) + leaves.next() * gust * 0.05 * shiver;
    }
  }],
  noche: [12, 1, (tape, random) => {
    const air = createNoise(random);
    const singers = [[4150, 2.1, 0.02, 0], [4620, 1.7, 0.013, 0.7], [3880, 2.6, 0.009, 1.2]];
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      if (i % 64 === 0) air.tune(110, 330 + 90 * Math.sin(time * 0.5));
      let song = 0;
      singers.forEach(([tone, every, level, late]) => {
        const t = ((time + late) % every) / every;
        if (t < 0.42) song += Math.sin(TAU * tone * time) * level * Math.max(0, Math.sin(TAU * 29 * time)) ** 1.5 * Math.sin((t / 0.42) * Math.PI);
      });
      tape[i] = air.next() * 0.26 + song;
    }
  }],
  rodar: [2.6, 0.3, (tape, random, seconds) => {
    const s = createTake(seconds, 81);
    s.hiss(0, { length: seconds, low: 70, high: 330, level: 0.5, shape: () => 1 });
    for (let at = 0; at < seconds - 0.1; at += s.some(0.05, 0.13)) s.ring(at, wood(s.some(170, 420), { dull: 0.5 }), { level: s.some(0.06, 0.26), hard: s.some(0.2, 0.55) });
    tape.set(s.tape);
  }],
  lapiz: [2.3, 0.3, (tape, random, seconds) => {
    const s = createTake(seconds, 57);
    s.drag(0, { length: seconds, pace: 390, grit: 0.82, level: 0.3, modes: [[1550, 0.5, 0.004], [2900, 0.9, 0.003], [4700, 0.7, 0.002], [7100, 0.3, 0.0015]], shape: () => 1 });
    s.hiss(0, { length: seconds, low: 1700, high: 7800, level: 0.15, shape: () => 1 });
    s.hiss(0, { length: seconds, low: 160, high: 520, level: 0.1, shape: () => 1 });
    tape.set(s.tape);
  }],
  plumon: [2.1, 0.3, (tape, random, seconds) => {
    const s = createTake(seconds, 58);
    s.hiss(0, { length: seconds, low: 620, high: 3100, level: 0.3, shape: () => 1 });
    s.drag(0, { length: seconds, pace: 860, grit: 0.3, level: 0.13, modes: [[1240, 0.9, 0.012], [2480, 0.6, 0.007], [3720, 0.3, 0.004]], shape: () => 1 });
    tape.set(s.tape);
  }],
  crayon: [2.5, 0.3, (tape, random, seconds) => {
    const s = createTake(seconds, 59);
    s.drag(0, { length: seconds, pace: 230, grit: 0.7, level: 0.42, modes: [[620, 0.9, 0.007], [1380, 0.8, 0.005], [2600, 0.5, 0.003]], shape: () => 1 });
    s.hiss(0, { length: seconds, low: 420, high: 2600, level: 0.2, shape: () => 1 });
    tape.set(s.tape);
  }],
  goma: [2, 0.3, (tape, random, seconds) => {
    const s = createTake(seconds, 60);
    s.hiss(0, { length: seconds, low: 170, high: 1250, level: 0.44, shape: () => 1 });
    s.drag(0, { length: seconds, pace: 118, grit: 0.4, level: 0.2, modes: [[310, 0.9, 0.012], [740, 0.6, 0.008]], shape: () => 1 });
    tape.set(s.tape);
  }],
  cordel: [1.8, 0.25, (tape, random, seconds) => {
    const s = createTake(seconds, 44);
    s.drag(0, { length: seconds, pace: 210, grit: 0.3, level: 0.4, modes: [[760, 0.7, 0.02], [1680, 0.8, 0.012], [3100, 0.5, 0.007]], shape: () => 1 });
    s.hiss(0, { length: seconds, low: 900, high: 4200, level: 0.1, shape: () => 1 });
    tape.set(s.tape);
  }],
  vuelo: [4, 0.6, (tape, random) => {
    const noise = createNoise(random);
    for (let i = 0; i < tape.length; i += 1) {
      const time = i / RATE;
      if (i % 64 === 0) noise.tune(230, 900 + 420 * Math.sin(time * 2.1) + 200 * Math.sin(time * 5.3), 0.9);
      tape[i] = noise.next() * (0.7 + 0.18 * Math.sin(TAU * 11 * time) * Math.max(0, Math.sin(time * 1.6)));
    }
  }],
  arroyo: [5, 0.6, (tape, random, seconds) => {
    const s = createTake(seconds, 23);
    for (let i = 0; i < seconds * 34; i += 1) s.bubble(s.random() * (seconds - 0.05), { wide: s.some(2.4, 10), level: s.random() ** 2 * 0.4, rise: s.some(0.03, 0.2) });
    s.hiss(0, { length: seconds, low: 300, high: 1500, level: 0.09, shape: () => 1 });
    tape.set(s.tape);
  }],
};

const seedOf = (name, k) => [...name].reduce((sum, letter) => Math.imul(sum, 31) + letter.charCodeAt(0), 7) + k * 7919;

export const takesOf = (name) => (LOOPS[name] ? 1 : RECIPES[name][0]);
export const isLoop = (name) => Boolean(LOOPS[name]);
export const names = { sounds: Object.keys(RECIPES), loops: Object.keys(LOOPS) };

function paint(name, k) {
  const seed = seedOf(name, k);
  if (!LOOPS[name]) {
    const [, seconds, play] = RECIPES[name];
    return play(createTake(seconds, seed), k);
  }
  const [seconds, fold, draw] = LOOPS[name];
  const loop = weave(seconds, fold, seed, draw);
  let [sum, most] = [0, 0];
  loop.forEach((value) => {
    sum += value * value;
    most = Math.max(most, Math.abs(value));
  });
  const gain = Math.min(0.12 / Math.sqrt(sum / loop.length), 0.85 / most);
  for (let i = 0; i < loop.length; i += 1) loop[i] *= gain;
  return loop;
}

const isDark = (name) => LOOPS[name] || /^(el|ella)-|^whale$/.test(name);
export function render(name, k = 0) {
  const tape = paint(name, k);
  return isDark(name) ? { tape: halve(tape), rate: RATE / 2 } : { tape, rate: RATE };
}
