import { tines } from '../../../corazon/foley/scores.js';

const GROUNDS = ['felt', 'sand', 'paper', 'night'];
const AIRS = [['barrio', 0.11], ['costa', 0.13], ['papel', 0.12], ['noche', 0.12]];
const NAMES = ['el', 'ella'];
const PITCHED = ['tine', 'spark'];
const VOICE = 0.5;
const TINE = 659.25;
const SPARK = 1318.5;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const some = (from, to) => from + (to - from) * Math.random();
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const tine = (step, level, late = 0, pan = 0) => {
  const tone = tines[step % tines.length] / 2;
  const isHigh = tone > 1000;
  return [isHigh ? 'spark' : 'tine', { level, late, pan, rate: tone / (isHigh ? SPARK : TINE), loose: 0.1 }];
};
const yaps = (lates, level, pan) => lates.map((late, i) => ['ladrido', { level: level * (i % 2 ? 0.8 : 1), late, rate: i % 2 ? 1.06 : 1, pan, loose: 0.5, isLoud: true }]);
const rain = () => Array.from({ length: 11 }, (_, i) => ['drop', { level: some(0.2, 0.5), late: 0.08 + i * 0.07 + some(0, 0.05), rate: some(0.7, 1.5), pan: some(-0.3, 0.3) }]);
const peal = (many, level) => Array.from({ length: many }, (_, i) => ['campana', { level: level * (1 - i / many) ** 0.8, late: 0.1 + i * 0.2094, rate: i % 2 ? 1.006 : 1, pan: i % 2 ? 0.18 : 0.08, loose: 0 }]);

const CRITTERS = {
  bug: () => [['button', { level: 0.6 }], ['skitter', { level: 0.6, late: 0.12 }]],
  crab: () => [['claws', { level: 0.8 }], ['claws', { level: 0.4, late: 0.3, rate: 1.2 }]],
  snail: () => [['tape', { level: 0.75 }]],
  hog: () => [['pins', { level: 0.9 }], ['cloth', { level: 0.5 }]],
  moth: () => [['tulle', { level: 1 }]],
};
const THINGS = {
  bush: () => [['leaf', { level: 0.8, rate: 1.12 }]],
  ball: () => [['leaf', { level: 0.9 }], ['wood-knock', { level: 0.16, rate: 0.8 }]],
  pine: () => [['leaf', { level: 0.9, rate: 0.84 }], ['paper-flap', { level: 0.5, late: 0.06 }]],
  palm: () => [['leaf', { level: 0.8, rate: 0.9 }], ['paper-flap', { level: 0.6, late: 0.09 }], ['paper-flap', { level: 0.34, late: 0.22, rate: 1.2 }]],
  lamp: () => [['button', { level: 0.6, rate: 0.72 }], tine(3, 0.4, 0.05)],
  lantern: () => [['paper-tick', { level: 0.7 }], tine(1, 0.42, 0.04), tine(4, 0.2, 0.2)],
  candle: () => [['match', { level: 0.42, rate: 1.15 }], tine(5, 0.2, 0.24)],
  hut: () => [['wood-knock', { level: 0.75, rate: 0.82 }], ['wood-creak', { level: 0.34, late: 0.12 }]],
  parasol: () => [['cloth', { level: 0.8, rate: 1.1 }], ['paper-flap', { level: 0.7, late: 0.05, rate: 0.8 }]],
  shell: () => [['bead', { level: 0.8, rate: 0.72 }], ['blow', { level: 0.2, late: 0.05, rate: 0.7 }]],
  starfish: () => [['step-sand', { level: 0.8, rate: 1.2 }]],
  bucket: () => [['wood-knock', { level: 0.6, rate: 1.24 }], ['step-sand', { level: 0.5, late: 0.06 }]],
  pencil: () => [['wood-clack', { level: 0.75, rate: 0.9 }], ['scratch', { level: 0.34, late: 0.07 }]],
  crayon: () => [['wood-place', { level: 0.6, rate: 1.3 }], ['scratch', { level: 0.4, late: 0.05, rate: 0.7 }]],
  curl: () => [['paper-flap', { level: 0.7 }], ['paper-flap', { level: 0.4, late: 0.09, rate: 1.24 }], ['paper-flap', { level: 0.2, late: 0.17, rate: 1.5 }]],
  books: () => [['paper-turn', { level: 0.7, rate: 1.14 }], ['stamp', { level: 0.3 }]],
  eraser: () => [['stamp', { level: 0.6, rate: 1.4 }], ['stamp', { level: 0.24, late: 0.13, rate: 1.7 }]],
  clip: () => [['needle', { level: 0.8, rate: 1.2 }]],
  pin: () => [['needle', { level: 1 }]],
  mailbox: () => [['thimble', { level: 0.5, rate: 0.72 }], ['paper-flap', { level: 0.6, late: 0.1 }]],
  bench: () => [['wood-knock', { level: 0.7, rate: 1.06 }], ['wood-creak', { level: 0.3, late: 0.08, rate: 1.2 }]],
  castle: () => [['step-sand', { level: 0.9, rate: 0.9 }], ['step-sand', { level: 0.5, late: 0.08, rate: 1.3 }]],
  sharpener: () => [['needle', { level: 0.5, rate: 0.8 }], ['scratch', { level: 0.6, late: 0.05, rate: 0.8 }], ['scratch', { level: 0.5, late: 0.19, rate: 0.9 }]],
  toadstool: () => [['puff', { level: 0.7, rate: 1.2 }], tine(6, 0.24, 0.05)],
  cart: () => [['button', { level: 0.7, rate: 0.9 }], ['button', { level: 0.6, late: 0.13, rate: 1.16 }], ['rattle', { level: 0.3, late: 0.05, rate: 1.4 }]],
  tall: () => [['wood-knock', { level: 0.7, rate: 0.9 }], ['paper-tick', { level: 0.5, late: 0.03 }]],
  wide: () => [['wood-knock', { level: 0.75, rate: 0.72 }], ['puff', { level: 0.5, late: 0.09 }]],
  shop: () => [['wood-knock', { level: 0.6 }], tine(6, 0.36, 0.08), tine(8, 0.24, 0.17)],
  school: () => [...peal(6, 0.5), ['wood-knock', { level: 0.4, rate: 0.7 }]],
  casa: () => [
    ['blow', { level: 0.5, late: 0.06, rate: 1.1 }], ['blow', { level: 0.3, late: 0.3, rate: 1.3 }], tine(2, 0.34, 0.1, -0.2), tine(4, 0.3, 0.24), tine(6, 0.26, 0.38, 0.2),
    ...yaps([0.16, 0.42], 0.5, -0.06), ...[0.02, 0.4, 0.78, 1.16].flatMap((late, i) => [['cascabel', { level: 0.44 - i * 0.07, late: late + 0.03, pan: -0.06 }], ['claws', { level: 0.36 - i * 0.05, late: late + 0.32, rate: 0.82, pan: -0.06 }]]),
    ['jadeo', { level: 0.5, late: 1.7, pan: -0.06 }], ['match', { level: 0.5, late: 2.36, pan: -0.25 }], tine(8, 0.2, 2.7, -0.2),
  ],
  madera: () => [
    ['button', { level: 0.6, rate: 0.66 }], ['button', { level: 0.36, late: 0.17, rate: 0.72 }], ['wood-creak', { level: 0.5, late: 0.12, rate: 0.84 }], ['wood-low', { level: 0.5, late: 0.5, rate: 1.1 }],
    ...[1, 3, 5, 7].map((step, i) => tine(step, 0.3 - i * 0.03, 0.3 + i * 0.13, i * 0.2 - 0.3)), ['claws', { level: 0.34, late: 0.44, rate: 1.3, pan: 0.2 }],
  ],
  picnic: () => [
    ['whoosh', { level: 0.34, late: 0.05, rate: 0.7 }], ...Array.from({ length: 9 }, (_, i) => ['leaf', { level: some(0.3, 0.6), late: 0.1 + i * 0.26 + some(0, 0.1), rate: some(0.9, 1.4), pan: some(-0.6, 0.6) }]),
    ...Array.from({ length: 11 }, (_, i) => ['step-felt', { level: 0.34, late: 0.4 + i * 0.34, rate: 1.5 + (i % 2) * 0.2, pan: Math.sin(i * 1.1) * 0.5 }]), ['drop', { level: 0.4, late: 1.3, rate: 0.8 }], ['drop', { level: 0.3, late: 2.7, rate: 1.1 }],
    ...yaps([0.1, 2.3], 0.42, -0.1), ['jadeo', { level: 0.56, late: 4.5, pan: -0.16 }], ['olfateo', { level: 0.5, late: 6.3, pan: -0.16 }],
  ],
  estadio: () => [
    ['puff', { level: 0.9, late: 0.1, rate: 0.7, pan: -0.4 }], ['puff', { level: 0.9, late: 0.14, rate: 0.74, pan: 0.4 }], ['whoosh', { level: 0.4, late: 0.14, rate: 1.1 }],
    ...Array.from({ length: 10 }, (_, i) => ['stamp', { level: i % 2 ? 0.34 : 0.7, late: 0.3 + i * 0.5, rate: i % 2 ? 1.5 : 0.5, loose: 0.02 }]),
    ...Array.from({ length: 12 }, (_, i) => ['paper-tick', { level: some(0.16, 0.34), late: 1 + i * 0.24 + some(0, 0.12), rate: some(1, 1.7), pan: some(-0.8, 0.8) }]), tine(0, 0.3, 0.3, -0.3), tine(4, 0.28, 1.3, 0.3), tine(2, 0.28, 2.3, -0.2), tine(5, 0.26, 3.3, 0.2),
  ],
  playa: () => [
    ['cloth', { level: 0.5, rate: 0.8, pan: -0.2 }], ['wood-creak', { level: 0.4, late: 0.16, rate: 0.9, pan: -0.3 }], ['wood-creak', { level: 0.3, late: 1.36, rate: 1, pan: 0 }], ['wood-creak', { level: 0.2, late: 2.6, rate: 0.94, pan: -0.3 }],
    ['splash', { level: 0.5, late: 0.5, rate: 0.62, pan: 0.2 }], ['splash', { level: 0.42, late: 2.5, rate: 0.56, pan: -0.2 }], ...[0, 1, 2].map((i) => ['step-sand', { level: 0.5, late: 0.3 + i * 0.35, rate: 1.3, pan: 0.2 }]),
    ...yaps([0.12, 0.36, 1.5], 0.44, -0.08), ['jadeo', { level: 0.52, late: 2.1, pan: -0.08 }],
  ],
  luces: () => [
    ['button', { level: 0.6, rate: 0.6 }], ...[0, 1, 2, 3, 4, 5, 6, 7].map((step) => tine(step, 0.34 - step * 0.02, 0.36 + step * 0.15, step * 0.16 - 0.56)),
    ['whoosh', { level: 0.4, late: 0.7, rate: 1.3, pan: -0.5 }], ['whoosh', { level: 0.3, late: 1.5, rate: 1.5, pan: 0.5 }], tine(9, 0.3, 2.4, 0.5),
  ],
  viaje: () => [
    ['spout', { level: 0.5, rate: 0.7, pan: 0.3 }], ['splash', { level: 0.4, late: 0.3, rate: 0.7, pan: 0.3 }], ['puff', { level: 0.5, late: 0.1, rate: 0.6, pan: -0.5 }],
    ...[0, 0.3, 1.5, 1.8].map((late, i) => ['thimble', { level: 0.42 - i * 0.05, late: 0.34 + late, rate: i % 2 ? 0.52 : 0.47, pan: -0.15 }]), ...[0, 2, 4, 6, 8].map((step, i) => tine(step, 0.26, 0.5 + i * 0.16, 0.1 + i * 0.08)),
  ],
  camino: () => [
    ...Array.from({ length: 8 }, (_, i) => ['step-sand', { level: 0.5 - i * 0.04, late: 0.16 + i * 0.28, rate: 1.4 + (i % 2) * 0.16, pan: -0.2 + i * 0.05 }]), ...Array.from({ length: 8 }, (_, i) => ['step-sand', { level: 0.22 + i * 0.04, late: 3.2 + i * 0.28, rate: 1.4 + (i % 2) * 0.16, pan: 0.2 - i * 0.05 }]),
    ...Array.from({ length: 6 }, (_, i) => ['cascabel', { level: 0.4 - i * 0.04, late: 0.2 + i * 0.4, pan: -0.2 + i * 0.07 }]), ...Array.from({ length: 6 }, (_, i) => ['cascabel', { level: 0.2 + i * 0.04, late: 3.2 + i * 0.4, pan: 0.2 - i * 0.07 }]),
    ...yaps([2.7, 2.94], 0.36, 0.22), ['jadeo', { level: 0.56, late: 5.7, pan: -0.16 }],
    ['bird', { level: 0.5, late: 0.1, pan: 0.3 }], ['bird', { level: 0.34, late: 0.7, rate: 1.2, pan: 0.5 }], ['paper-flap', { level: 0.34, late: 0.14, rate: 1.6, pan: 0.3 }], ['paper-flap', { level: 0.3, late: 0.3, rate: 1.7, pan: 0.4 }], ['leaf', { level: 0.5, late: 0.4 }],
  ],
  jardin: () => [
    ['leaf', { level: 0.8, rate: 0.8 }], ['leaf', { level: 0.5, late: 0.18, rate: 1.1, pan: 0.3 }], ['tulle', { level: 0.7, late: 0.16, pan: -0.3 }], ['tulle', { level: 0.5, late: 0.8, rate: 1.2, pan: 0.2 }],
    ...[5, 8, 6, 9, 7].map((step, i) => tine(step, 0.2, 0.5 + i * 0.3, i % 2 ? 0.4 : -0.4)), ['claws', { level: 0.4, late: 0.3, rate: 0.9, pan: 0.2 }],
    ...yaps([0.14, 0.44], 0.44, 0.2), ['jadeo', { level: 0.5, late: 1.9, pan: 0.2 }],
  ],
  clock: () => [tine(0, 0.6), tine(2, 0.5, 0.34), tine(0, 0.36, 0.68)],
  mill: () => [['wood-creak', { level: 0.6 }], ['paper-flap', { level: 0.6, late: 0.16 }], ['paper-flap', { level: 0.5, late: 0.36 }], ['paper-flap', { level: 0.36, late: 0.6 }]],
  balloon: () => [['cloth', { level: 0.9, rate: 0.8 }], ['blow', { level: 0.36, late: 0.08, rate: 0.8 }]],
  whale: () => [['whale', { level: 0.6, loose: 0.6 }], ['spout', { level: 0.5, late: 0.2 }], ['splash', { level: 0.5, late: 2.04 }]],
  lighthouse: () => [['wood-knock', { level: 0.6, rate: 0.64 }], tine(2, 0.46, 0.05), tine(7, 0.24, 0.3)],
  inkwell: () => [['thimble', { level: 0.6, rate: 0.66 }], ['drop', { level: 0.6, late: 0.14, rate: 0.6 }]],
  library: () => [['paper-turn', { level: 0.8 }], ['paper-turn', { level: 0.4, late: 0.3, rate: 1.2 }]],
  compass: () => [['needle', { level: 0.7, rate: 0.62 }], ['scratch', { level: 0.5, late: 0.14 }]],
  moon: () => [tine(4, 0.5), tine(7, 0.4, 0.13), tine(9, 0.3, 0.28)],
  wheel: () => [['wood-creak', { level: 0.6, rate: 0.9 }], tine(3, 0.32, 0.18), tine(5, 0.28, 0.36), tine(3, 0.2, 0.54)],
  telescope: () => [['latch', { level: 0.32, rate: 1.4 }], ['scrape', { level: 0.6, late: 0.09 }], ['button', { level: 0.6, late: 0.3 }]],
  cloud: () => [['cloth', { level: 0.6, rate: 0.7 }], ...rain()],
  yarn: () => [['yarn', { level: 1.1, rate: 0.7 }], ['yarn', { level: 0.6, late: 0.11, rate: 0.94 }], ['stamp', { level: 0.6, rate: 0.7 }]],
  tape: () => [['tape', { level: 1, rate: 0.72 }], ['stamp', { level: 0.6, rate: 0.7 }]],
  cloth: () => [['cloth', { level: 1.2, rate: 0.66 }], ['stamp', { level: 0.8, rate: 0.66, late: 0.05 }]],
  scissors: () => [['scissors', { level: 1, rate: 0.76 }], ['scissors', { level: 0.6, late: 0.42, rate: 0.84 }]],
  tin: () => [['thimble', { level: 1, rate: 0.34 }], ['rattle', { level: 0.5, late: 0.08, rate: 1.2 }], ['button', { level: 0.6, late: 0.26 }], ['button', { level: 0.4, late: 0.36, rate: 1.2 }]],
  cushion: () => [['puff', { level: 1.1, rate: 0.7 }], ['pins', { level: 0.8, late: 0.06, rate: 0.8 }]],
  spools: () => [['wood-low', { level: 0.8, rate: 1.3 }], ['wood-knock', { level: 0.6, late: 0.18, rate: 0.7 }], ['yarn', { level: 0.5, late: 0.1 }]],
};
const WAKES = [
  () => [
    ...peal(14, 0.62), ...[0, 1, 2].flatMap((i) => [['button', { level: 0.34, late: 0.3 + i * 0.16, rate: 0.8 + i * 0.08, pan: i * 0.2 - 0.5 }], ['wood-creak', { level: 0.4, late: 0.5 + i * 0.16, rate: 1 + i * 0.12, pan: i * 0.2 - 0.5 }], ['wood-knock', { level: 0.34, late: 1.02 + i * 0.17, rate: 0.8 + i * 0.1, pan: i * 0.2 - 0.5 }]]),
    ...Array.from({ length: 12 }, (_, i) => ['paper-flap', { level: some(0.3, 0.6), late: 0.95 + i * 0.17 + some(0, 0.06), rate: 0.9 + i * 0.045, pan: some(-0.6, 0.4) }]),
    ['cloth', { level: 0.5, late: 0.4, rate: 1.1, pan: -0.5 }], ['whoosh', { level: 0.4, late: 1.5, rate: 0.8 }], ['cloth', { level: 0.6, late: 1.9, pan: -0.4 }], ['cloth', { level: 0.5, late: 2.5, pan: 0.5 }],
  ],
  () => [
    ...[0, 1, 2, 3].flatMap((i) => [['stitch', { level: 0.5, late: 0.04 + i * 0.1, rate: 1.1 + i * 0.05, pan: -0.55 }], ['stitch', { level: 0.42, late: 0.56 + i * 0.1, rate: 1.16 + i * 0.05, pan: 0.55 }]]),
    ['rip', { level: 0.85, late: 0.44, pan: -0.55 }], ['splash', { level: 0.7, late: 0.62, pan: -0.5 }], ['whoosh', { level: 0.5, late: 0.72, rate: 0.72, pan: -0.2 }], ['whale', { level: 0.72, late: 0.84, loose: 0.3 }], ['spout', { level: 0.5, late: 1.05 }],
    ['rip', { level: 0.75, late: 0.96, rate: 1.12, pan: 0.55 }], ['splash', { level: 0.5, late: 1.15, rate: 1.24, pan: 0.5 }], ['whoosh', { level: 0.34, late: 1.24, rate: 1.05, pan: 0.2 }], ['calf', { level: 0.44, late: 1.42, pan: 0.1 }], ['spout', { level: 0.32, late: 1.58, rate: 1.3 }],
    ['plunge', { level: 1, late: 1.93, pan: 0.5 }], ['plunge', { level: 0.55, late: 2.28, rate: 1.34, pan: -0.5 }], ...rain().map(([name, own]) => [name, { ...own, late: own.late * 1.3 + 2.4 }]),
    ['splash', { level: 0.44, late: 3.0, rate: 0.86, pan: 0.5 }], ['splash', { level: 0.34, late: 3.24, rate: 1.2, pan: -0.5 }],
    ['spout', { level: 0.6, late: 3.86, pan: 0.45 }], ['spout', { level: 0.42, late: 3.9, rate: 1.26, pan: -0.45 }],
    ['beads', { level: 0.8, late: 4.0, rate: 0.94, pan: 0.25 }], ['beads', { level: 0.7, late: 4.08, rate: 1.12, pan: -0.25 }],
    tine(4, 0.36, 5.28, -0.2), tine(7, 0.34, 5.38), tine(9, 0.3, 5.5, 0.2), ['calf', { level: 0.38, late: 5.5, rate: 1.06, pan: -0.45 }], ['whale', { level: 0.42, late: 5.62, rate: 1.2, pan: 0.4, loose: 0.3 }],
    ...Array.from({ length: 12 }, (_, i) => ['bead', { level: some(0.24, 0.5), late: 6.42 + i * 0.075 + some(0, 0.05), rate: some(0.8, 1.4), pan: some(-0.5, 0.5) }]),
    ['plunge', { level: 0.6, late: 7.44, rate: 1.1, pan: 0.5 }], ['splash', { level: 0.5, late: 7.62, rate: 1.1, pan: -0.5 }],
    ['cloth', { level: 0.8, late: 7.96, rate: 0.8, pan: 0.55 }], ['cloth', { level: 0.7, late: 8.14, rate: 0.9, pan: -0.55 }], ['stamp', { level: 0.34, late: 8.44, pan: 0.5 }], ['stamp', { level: 0.3, late: 8.62, pan: -0.5 }],
    ...Array.from({ length: 12 }, (_, i) => ['stitch', { level: 0.46, late: 8.5 + i * 0.1, rate: 1 + (i % 4) * 0.07, pan: i % 2 ? -0.55 : 0.55 }]),
    ['stamp', { level: 0.7, late: 9.88, rate: 1.1, pan: 0.5 }], tine(5, 0.3, 9.9, 0.4), ['stamp', { level: 0.6, late: 10, rate: 1.24, pan: -0.5 }], tine(8, 0.28, 10.02, -0.4), ['calf', { level: 0.26, late: 10.3, rate: 1.1, pan: -0.3 }],
  ],
  () => [
    ...Array.from({ length: 16 }, (_, i) => ['scratch', { level: some(0.45, 0.8), late: 0.5 + i * 0.13 + some(0, 0.03), rate: 0.7 + (i % 6) * 0.12, pan: (i / 15) * 1.2 - 0.6 }]),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => [['wood-clack', { level: 0.5, late: 3.16 + i * 0.12, rate: 0.8 + i * 0.09, pan: 0.2 + i * 0.1 }], tine([0, 1, 2, 3, 4, 5][i], 0.34, 3.17 + i * 0.12, 0.2 + i * 0.1)]),
  ],
  () => [
    ['match', { level: 0.8, late: 0.1 }], ['blow', { level: 0.5, late: 0.5, rate: 0.8 }], ['cloth', { level: 0.5, late: 0.9, rate: 0.8 }],
    ...Array.from({ length: 10 }, (_, i) => tine([0, 2, 4, 1, 5, 7, 3, 6, 8, 9][i], 0.36 - i * 0.02, 0.9 + i * 0.28, some(-0.7, 0.7))),
  ],
];
const ACCENTS = [
  [4.5, 11, () => [['bird', { level: some(0.2, 0.5), pan: some(-0.8, 0.8) }]]],
  [6, 13, () => [pick([['drop', { level: 0.3, rate: 0.8, pan: some(-0.6, 0.6) }], ['claws', { level: 0.2, pan: some(-0.6, 0.6) }], ['bird', { level: 0.2, rate: 0.52, pan: some(-0.8, 0.8) }]])]],
  [5, 12, () => [pick([['paper-flap', { level: 0.3, pan: some(-0.7, 0.7) }], ['leaf', { level: 0.24, pan: some(-0.7, 0.7) }], tine(Math.floor(some(0, 5)), 0.09, 0, some(-0.6, 0.6))])]],
  [5, 12, () => [tine(Math.floor(some(3, 9)), 0.08, 0, some(-0.8, 0.8))]],
];

const SOLES = GROUNDS.map((ground) => `step-${ground}`);
const FIRST = [...SOLES, 'land-felt', 'paper-flap', 'paper-crumple', 'stitch', 'yarn', 'thimble', 'snap', 'leaf', 'puff', 'wood-clack', 'wood-creak', 'twang', 'line', 'oar', 'needle', 'barrio'];
const VOICES = ['hola', 'risa', 'oh', 'ah', 'uy', 'duda', 'susurro', 'mua', 'canto', 'mareo', 'bostezo', 'ronquido'].flatMap((name) => NAMES.map((who) => `${who}-${name}`));
const REST = ['campana', 'skitter', 'claws', 'tape', 'pins', 'tulle', 'bead', 'scissors', 'latch', 'rattle', 'wood-low', 'scrape', 'bird', 'rodar', 'cordel', 'vuelo', 'arroyo', 'costa', 'papel', 'noche', 'whale', 'calf', 'spout', 'plunge', 'rip', 'beads', 'ladrido', 'jadeo', 'olfateo', 'cascabel'];

export function createWorldSound(sound) {
  const last = new Map();
  let next = 5;
  let isStocked = false;
  const may = (key, gap, time) => {
    if (time - (last.get(key) ?? -9) < gap) return false;
    last.set(key, time);
    return true;
  };

  const HEARD = {
    step({ who, force, zone, isOn }, { near, pan, time, haste }) {
      if (!may(`step${who}`, 0.12, time)) return;
      const level = (who ? 0.4 : 0.5) * near * force * (1 - clamp(haste - 0.5) * 0.35);
      sound.foley(isOn ? [['wood-knock', { level: level * 0.5, rate: who ? 1.16 : 0.92, pan }], ['step-felt', { level: level * 0.7, rate: who ? 1.2 : 1, pan }]] : [[`step-${GROUNDS[zone]}`, { level, rate: who ? 1.2 : 1, pan }]], 0.18);
    },
    land({ who, force, zone }, { near, pan, time }) {
      if (!may(`land${who}`, 0.2, time)) return;
      const level = clamp(force / 4, 0.3, 1) * near;
      sound.foley([['land-felt', { level: level * 0.8, rate: who ? 1.16 : 1, pan }], [`step-${GROUNDS[zone]}`, { level: level * 0.6, rate: who ? 1.2 : 1, pan, late: 0.012 }]]);
    },
    say({ who, name, level = 1 }, { near, pan, time }) {
      if (may(`voz${who}`, 0.5, time)) sound.foley([[`${NAMES[who]}-${name}`, { level: level * VOICE * near, pan, loose: 0.6 }]], 0.2);
    },
    foley({ list }, { near, pan }) {
      sound.foley(list.map(([name, own = {}]) => [name, { pan, ...own, level: (own.level ?? 1) * near }]));
    },
    stitch(own, { near, pan, time }) {
      if (may('stitch', 0.14, time)) sound.foley([['stitch', { level: 0.34 * near, pan }]], 0.12);
    },
    plank({ i }, { near, pan, time }) {
      if (may('plank', 0.05, time)) sound.foley([['wood-clack', { level: 0.5 * near, rate: 0.72 + i * 0.03, pan, loose: 0.4 }]]);
    },
    rise({ name }, { near, pan, time }) {
      if (near < 0.1 || !may('rise', 0.2, time)) return;
      sound.foley([[name === 'bush' || name === 'ball' || name === 'palm' ? 'leaf' : 'paper-flap', { level: 0.16 * near, rate: some(1, 1.4), pan }]], 0.2);
    },
    scare({ name }, { near, pan, time }) {
      if (!may(`susto-${name}`, 1.6, time)) return;
      const list = CRITTERS[name]();
      sound.foley(list.map(([what, own]) => [what, { ...own, level: own.level * 0.4 * near, pan }]));
    },
    jump({ isUp }, { near, pan }) {
      sound.foley(isUp ? [['drop', { level: 0.4 * near, pan }]] : [['splash', { level: 0.2 * near, rate: 1.5, pan }], ['drop', { level: 0.4 * near, late: 0.12, pan }]]);
    },
    touch({ what, name, zone }, { pan }) {
      const list = what === 'critter' ? CRITTERS[name]() : what === 'ground' ? [[`step-${GROUNDS[zone]}`, { level: 0.9 }]] : (THINGS[name] ?? THINGS.bush)();
      sound.foley(list.map(([own, more]) => [own, { ...more, pan: clamp(pan + (more.pan ?? 0), -1, 1) }]), 0.28);
    },
  };

  return {
    stock() {
      if (isStocked) return;
      isStocked = true;
      sound.stock([...FIRST, ...VOICES, ...REST]);
    },

    arrive(id) { sound.foley(THINGS[id]().filter(([, { late = 0, isLoud }]) => late < 1 && !isLoud).map(([name, own]) => [name, { ...own, level: own.level * 0.3 }]), 0.3); },
    wake(zone) { sound.foley(WAKES[zone](), 0.3); },
    press() { sound.foley([['snap', { level: 0.95 }], ['stamp', { level: 0.7 }]]); },
    five() {
      sound.foley([
        ['stamp', { level: 0.9, rate: 1.24 }], ['cloth', { level: 0.6 }], tine(4, 0.4, 0.02), tine(7, 0.36, 0.09), tine(9, 0.26, 0.17),
        ['el-risa', { level: 0.5, late: 0.34, pan: -0.2 }], ['ella-risa', { level: 0.44, late: 0.46, pan: 0.2 }],
      ], 0.3);
    },

    hug() {
      sound.foley([['cloth', { level: 0.5, rate: 0.86 }], tine(0, 0.3, 0.1, -0.2), tine(2, 0.28, 0.3), tine(4, 0.26, 0.5, 0.1), tine(7, 0.24, 0.74, 0.2), tine(9, 0.16, 1.1)], 0.3);
    },

    move({ noises, time, zones, act, p, speed, level, music }) {
      const haste = Math.abs(speed);
      noises.forEach(({ kind, near = 1, pan = 0, ...own }) => { if (level > 0.3 && near > 0.03) HEARD[kind](own, { near, pan, time, haste }); });
      const [one, other, part] = zones;
      AIRS.forEach(([name, loud], i) => {
        const share = (i === one ? 1 - part : 0) + (i === other ? part : 0);
        sound.hold(name, loud * Math.sin(share * Math.PI * 0.5) * level * (1 - music * 0.5));
      });
      const pace = clamp(haste * 2.2);
      const inside = (from, to) => clamp((p - from) / 0.03) * clamp((to - p) / 0.03);
      const run = (name, isHere, loud, rate) => sound.hold(name, isHere ? loud * level : 0, rate);
      run('rodar', act === 'spool' && p > 0.27 && p < 0.75, 0.3 * pace, 0.75 + pace * 0.5);
      run('cordel', act === 'zip', 0.14 * inside(0.24, 0.79) * (0.3 + pace * 0.7), 0.7 + pace * 0.7);
      run('vuelo', act === 'plane', 0.2 * inside(0.27, 0.79) * (0.45 + pace * 0.55), 0.8 + pace * 0.5);
      run('arroyo', act === 'boat', 0.18 * inside(0.22, 0.82), 0.9 + pace * 0.2);
      if (level < 0.5) return;
      if (time > next) {
        const [least, most, make] = ACCENTS[part > 0.5 ? other : one];
        next = time + some(least, most);
        const list = make().filter(([name]) => !music || !PITCHED.includes(name));
        if (list.length) sound.foley(list, 0.5);
      }
    },
  };
}
