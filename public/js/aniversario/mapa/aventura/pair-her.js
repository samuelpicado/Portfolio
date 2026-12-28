import { cord } from '../../lobby/lobby-kit.js';
import { ball, face, figure, hand, ring, rod, sneaker, THREAD } from './pair-parts.js';
import { crossed, form, gradient, shell, strand } from './pair-tailor.js';
import { placed, seam } from './seams.js';

const TAU = Math.PI * 2;
const SKIN = '#f8d2b6';
const SHIRT = '#fbfcff';
const JEANS = '#a9c4d6';
const TOPSTITCH = '#6d8ba3';
const [skin, stripes, denim, hairy] = [['skin'], ['stripe', 78, 1], ['denim', 50, 44], ['hair', 8, 5]];
const CROWN = { center: [0, 0.17, -0.004], reach: [0.17, 0.182, 0.176] };
const blonde = gradient([[0, '#5f4330'], [0.1, '#80603f'], [0.26, '#b99566'], [0.5, '#dfc190'], [0.8, '#efdab0'], [1, '#f7e8c8']]);
const honey = gradient([[0, '#553b2a'], [0.12, '#745640'], [0.3, '#a68158'], [0.55, '#d0ae7e'], [1, '#ecd3a6']]);

const skull = form([
  [-0.012, 0.014, 0.016, 0, 0.054], [-0.005, 0.05, 0.048, 0, 0.048], [0.015, 0.09, 0.087, 0, 0.035], [0.052, 0.127, 0.126, 0, 0.018], [0.1, 0.149, 0.15, 0, 0.006],
  [0.15, 0.157, 0.16, 0, 0], [0.203, 0.157, 0.16, 0, -0.002], [0.254, 0.143, 0.148, 0, -0.003], [0.302, 0.107, 0.111, 0, -0.004], [0.331, 0.054, 0.056, 0, -0.004], [0.339, 0.012, 0.012, 0, -0.004],
], { sides: 40, steps: 3 });

const blouse = form([
  [0.327, 0.088, 0.074, 0, 0, 2.2], [0.336, 0.098, 0.083, 0, 0, 2.2], [0.352, 0.097, 0.082, 0, 0.001, 2.2], [0.364, 0.107, 0.091, 0, 0.002, 2.2], [0.385, 0.125, 0.107, 0, 0.003, 2.2], [0.42, 0.132, 0.11, 0, 0.004, 2.2],
  [0.462, 0.131, 0.103, 0, 0.004, 2.2], [0.5, 0.133, 0.094, 0, 0.002, 2.2], [0.53, 0.129, 0.083, 0, 0, 2.1], [0.553, 0.104, 0.07], [0.57, 0.074, 0.058, 0, 0.002], [0.58, 0.054, 0.05, 0, 0.003],
], {
  sides: 44, steps: 3,
  dent: (turn, y) => {
    const tied = Math.max(0, 1 - Math.abs(y - 0.372) / 0.055);
    return Math.sin(turn * 11) * 0.0032 * tied + Math.sin(turn * 7 + 1 + y * 20) * 0.0024 * tied + Math.sin(turn * 3 + y * 52) * 0.0026 * Math.max(0, 1 - Math.abs(y - 0.45) / 0.08);
  },
});
const collar = form([[0.53, 0.118, 0.1, 0, 0.004], [0.548, 0.098, 0.084, 0, 0.004], [0.567, 0.074, 0.067, 0, 0.004], [0.584, 0.06, 0.057, 0, 0.004], [0.595, 0.0555, 0.053, 0, 0.004]], { sides: 34, steps: 3 });
const waist = form([[0.288, 0.036, 0.026], [0.293, 0.086, 0.05, 0, 0, 2.3], [0.306, 0.112, 0.074, 0, 0, 2.3], [0.322, 0.106, 0.086, 0, 0, 2.2], [0.342, 0.094, 0.079, 0, 0, 2.2], [0.35, 0.092, 0.077, 0, 0, 2.2], [0.352, 0.04, 0.04]], { sides: 32, steps: 3 });

const flare = form([
  [-0.273, 0.066, 0.078, 0, 0.012], [-0.268, 0.0715, 0.0835, 0, 0.012], [-0.25, 0.069, 0.08, 0, 0.011], [-0.215, 0.0605, 0.069, 0, 0.007], [-0.175, 0.0515, 0.0565, 0, 0.003], [-0.14, 0.049, 0.0525, 0, 0.002],
  [-0.1, 0.0535, 0.058, 0, 0.001], [-0.05, 0.0605, 0.068], [-0.005, 0.063, 0.077, 0, -0.002], [0.022, 0.056, 0.077, 0, -0.002], [0.042, 0.04, 0.06], [0.05, 0.012, 0.016],
], {
  sides: 28, steps: 3,
  dent: (turn, y) => Math.sin(turn * 3 + y * 60) * 0.0017 * Math.max(0, 1 - Math.abs(y + 0.14) / 0.05) + Math.sin(turn * 5) * 0.0028 * Math.max(0, (-0.2 - y) / 0.07),
});
const limb = form([[-0.206, 0.016, 0.018], [-0.197, 0.0208, 0.0228], [-0.175, 0.0222, 0.0238], [-0.14, 0.0258, 0.0265], [-0.1, 0.0275, 0.028], [0, 0.028, 0.028], [0.014, 0.01, 0.01]], { sides: 18, steps: 3 });
const sleeve = form([
  [-0.146, 0.034, 0.036], [-0.14, 0.0415, 0.044], [-0.122, 0.0475, 0.0505], [-0.09, 0.0495, 0.0535], [-0.05, 0.0475, 0.0535], [-0.018, 0.043, 0.0515], [0.004, 0.034, 0.045], [0.018, 0.021, 0.03], [0.024, 0.006, 0.009],
], { sides: 26, steps: 3, dent: (turn, y) => Math.sin(turn * 4 + y * 70) * 0.003 * Math.max(0, 1 - Math.abs(y + 0.105) / 0.05) + Math.sin(turn * 7) * 0.0018 * Math.max(0, (-0.11 - y) / 0.03) });
const cuff = form([[-0.168, 0.0335, 0.0355], [-0.171, 0.0385, 0.0405], [-0.164, 0.0415, 0.0435], [-0.152, 0.0425, 0.0445], [-0.14, 0.041, 0.043], [-0.135, 0.036, 0.038]], { sides: 26, steps: 3 });

const free = (...point) => Object.assign(point, { isFree: true });
const onCrown = (turn, rise, lift = 0) => [Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)].map((value, k) => CROWN.center[k] + value * CROWN.reach[k] * (1 + lift));

function part(path, wide, { tone = blonde, thick = 0.42, ...look } = {}) {
  const points = path.map((point) => (point.isFree ? [...point] : onCrown(...point)));
  return [strand(points, { wide, thick: wide * thick, center: [0, 0.02, -0.02], segments: 24, sides: 8, root: 0.5, tip: 0.14, swell: 0.4, tone, ...look }), '#ffffff', [], [], 1, hairy];
}

const hairline = (turn) => {
  const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
  const side = Math.abs(angle);
  const gap = Math.abs(angle - 0.07);
  if (side < 1.05) return 0.84 - Math.min(1, gap / 0.98) ** 1.5 * 0.72;
  if (side < 1.45) return 0.12 - ((side - 1.05) / 0.4) * 0.42;
  return -0.3 - Math.min(1, (side - 1.45) / 0.5) * 0.35;
};
const scalp = [shell(hairline, { ...CROWN, lift: 0.03, rows: 10, cols: 48, tone: (v) => blonde(0.34 - v * 0.32) }), '#ffffff', [], [], 1, ['hair', 70, 6]];

function curtain() {
  const many = 15;
  return Array.from({ length: many }, (_, i) => {
    const across = i / (many - 1) - 0.5;
    const turn = Math.PI + across * 2.9;
    const layer = i % 2;
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    const low = -0.335 + Math.abs(across) * 0.07 + (i % 3) * 0.012;
    const lift = layer * 0.032;
    return part([
      [0.07 + (turn - Math.PI) * 0.6 + Math.sign(across || 1) * 0.5, 1.47, 0.022 + lift], [turn - across * 0.35, 1.08, 0.075 + lift], [turn, 0.6, 0.085 + lift], [turn, 0.1, 0.09 + lift],
      free(x * (0.184 + layer * 0.007), 0.05, z * (0.188 + layer * 0.007) - 0.004), free(x * 0.172, -0.08, z * 0.172 - 0.012), free(x * 0.15, -0.2, z * 0.15 - 0.018), free(x * 0.13, low, z * 0.132 - 0.016),
    ], 0.034, { tone: layer ? honey : blonde, thick: 0.4 - layer * 0.04, root: 0.42, tip: 0.12, swell: 0.62, segments: 26 });
  });
}

const drapes = (side) => [
  part([[side * 0.26 + 0.05, 1.42, 0.05], [side * 0.62, 0.98, 0.085], [side * 1.02, 0.5, 0.085], [side * 1.2, 0.08, 0.09], free(side * 0.166, 0.05, 0.056), free(side * 0.144, -0.06, 0.082), free(side * 0.12, -0.16, 0.109), free(side * 0.102, -0.252, 0.119)], 0.03, { thick: 0.44, root: 0.4, swell: 0.6, tip: 0.1 }),
  part([[side * 0.5 + 0.03, 1.44, 0.055], [side * 0.98, 1.0, 0.1], [side * 1.26, 0.5, 0.112], [side * 1.4, 0.08, 0.11], free(side * 0.18, 0.04, 0.024), free(side * 0.168, -0.07, 0.046), free(side * 0.146, -0.17, 0.083), free(side * 0.126, -0.274, 0.101)], 0.032, { thick: 0.42, root: 0.4, swell: 0.6, tip: 0.1, tone: honey }),
  part([[side * 0.9, 1.46, 0.05], [side * 1.36, 1.02, 0.085], [side * 1.52, 0.5, 0.092], [side * 1.6, 0.08, 0.094], free(side * 0.184, 0.04, -0.01), free(side * 0.18, -0.07, 0.006), free(side * 0.166, -0.17, 0.042), free(side * 0.15, -0.262, 0.068)], 0.034, { thick: 0.42, root: 0.4, swell: 0.6, tip: 0.1 }),
];

const wisp = (side) => [
  part([[0.08 + side * 0.03, 1.12, 0.075], [side * 0.42 + 0.04, 0.84, 0.115], [side * 0.8, 0.46, 0.115], [side * 1.0, 0.06, 0.1], [side * 1.03, -0.36, 0.095], free(side * 0.13, 0.045, 0.112), free(side * 0.114, -0.02, 0.118)], 0.0165, { thick: 0.55, root: 0.7, swell: 0.45, tip: 0.08, segments: 24, tone: gradient([[0, '#6b4c36'], [0.16, '#9a744b'], [0.4, '#d9b57a'], [1, '#f7e4ba']]) }),
];

function buttons() {
  return [0.532, 0.496, 0.458, 0.42].flatMap((y) => {
    const { at, out } = blouse.at(0.012, y, 0.0075);
    return placed([[rod(0.0056, 0.0032, 14).rotateX(Math.PI / 2), '#f3eee4', [], [], 1, ['shiny']], ...[-1, 1].map((k) => [ball(0.0011, 6, 4), '#a8b4c4', [k * 0.0018, 0, 0.0017]])], at, [-Math.asin(out[1]), 0, 0]);
  });
}

const beads = (side) => [
  ...Array.from({ length: 17 }, (_, i) => {
    const turn = (i / 17) * TAU;
    const big = i % 4 === 0;
    return [ball(big ? 0.0056 : 0.0044, 9, 7), big ? '#e4c27c' : i % 2 ? '#d5d9e0' : '#f6f1ea', [Math.cos(turn) * 0.0275, -0.184 + Math.sin(turn * 2) * 0.0008, Math.sin(turn) * 0.029], [], 1, [i % 2 || big ? 'metal' : 'shiny']];
  }),
  [ring(0.0272, 0.0032, 6, 26), THREAD, [0, -0.194, 0], [Math.PI / 2 - 0.08, 0.04, 0], [1, 1.05, 1]],
  [ball(0.0048, 8, 6), THREAD, [side * 0.0225, -0.1935, 0.0185]],
  ...[-1, 1].map((k) => [cord([[side * 0.023, -0.194, 0.019], [side * 0.0255, -0.2, 0.021 + k * 0.004], [side * 0.0255, -0.208, 0.0215 + k * 0.006]], 0.0017, { segments: 6, sides: 4 }), THREAD]),
];

function knot() {
  const tail = (side) => crossed(strand([[side * 0.006, 0, 0.004], [side * 0.026, -0.014, 0.013], [side * 0.04, -0.042, 0.012], [side * 0.044, -0.075, 0.004]], { wide: 0.0185, thick: 0.0046, segments: 14, sides: 10, root: 0.42, swell: 0.72, tip: 0.05, center: [side * 0.02, -0.03, -1] }));
  return {
    middle: [
      [ball(0.0185, 16, 12), SHIRT, [0, 0.001, 0.005], [0, 0, 0.3], [1.08, 0.86, 0.8], ['stripe', 14, 1]],
      ...[-1, 1].map((k) => [cord([[k * 0.017, 0.012, 0.004], [k * 0.006, 0.002, 0.0205], [-k * 0.014, -0.012, 0.007]], 0.0042, { segments: 10, sides: 6 }), SHIRT, [], [], 1, ['stripe', 2, 1]]),
      ...[-1, 1].map((k) => [cord([[k * 0.012, 0.004, 0.003], [k * 0.038, 0.01, -0.004], [k * 0.068, 0.012, -0.022]], 0.0088, { segments: 10, sides: 8 }), SHIRT, [], [], [1, 1, 0.8], ['stripe', 5, 1]]),
    ],
    tail: (side) => [[tail(side), SHIRT, [], [], 1, ['stripe', 9, 1]]],
  };
}

export function* createHer(material) {
  const look = face(skull, {
    eyes: { at: [0.063, 0.137, 0.031], iris: '#77471f', light: '#c08544', lash: '#2a1711' },
    brows: { x: 0.066, y: 0.194, long: 0.031, thick: 0.0054, arch: 0.0074, tilt: -0.17, color: '#80603f' },
    mouth: { y: 0.049, wide: 0.9, thick: 0.12, line: '#c2525f', lip: '#e98a90' },
    cheeks: { x: 0.1, y: 0.088, size: 0.94, color: '#fbb5a6' }, lashes: true,
  });
  const nose = skull.across(0.0001, 0.1);
  const shoe = { sole: '#fbf6ea', tread: '#d8cdb9', mesh: '#f3efe6', suede: '#fffaf0', accent: '#d9d4cb', lace: '#ffffff', lining: '#efe6d8', wide: 0.92 };
  const tied = knot();
  const own = yield* figure({
    trunk: () => [
      [waist.skin(), JEANS, [], [], 1, denim],
      [waist.loop(0.3275, 0.0014, { lift: 0.0006, many: 30, sides: 4 }), TOPSTITCH],
      ...[-1, 1].flatMap((side) => {
        const pocket = (a, b) => [Math.PI + side * (0.2 + a * 0.62), 0.29 + b * 0.034 + Math.abs(a - 0.5) * 0.008 * (1 - b)];
        return [
          [waist.patch(pocket, { cols: 10, rows: 8, lift: 0.0042, crisp: 9 }), '#a2bed1', [], [], 1, ['denim', 12, 9]],
          ...seam((t) => waist.at(...pocket(0.08 + t * 0.84, 0.9), 0.0046), 8, { thick: 0.0012, color: TOPSTITCH }),
          ...[0.08, 0.92].flatMap((edge) => seam((t) => waist.at(...pocket(edge, 0.1 + t * 0.8), 0.0046), 5, { thick: 0.0012, color: TOPSTITCH })),
        ];
      }),
      ...[0.62, -0.62, 1.5, -1.5, Math.PI].map((turn) => [waist.patch((a, b) => [turn + (a - 0.5) * 0.08, 0.324 + b * 0.025], { cols: 3, rows: 5, lift: 0.0044 }), '#9fbcd0', [], [], 1, ['denim', 2, 6]]),
      [form([[0.545, 0.05, 0.046, 0, 0.004], [0.57, 0.045, 0.043, 0, 0.005], [0.61, 0.043, 0.042, 0, 0.006], [0.625, 0.03, 0.03, 0, 0.006]], { sides: 20, steps: 2 }).skin(), SKIN, [], [], 1, skin],
      [blouse.skin(), SHIRT, [], [], 1, stripes],
      [blouse.patch((a, b) => [0.012 + (a - 0.5) * 0.52 * (0.06 + 0.94 * b), 0.518 + b * 0.056], { cols: 8, rows: 7, lift: 0.0034 }), SKIN, [], [], 1, skin],
      [blouse.patch((a, b) => [0.012 + (a - 0.5) * 0.19, 0.374 + b * 0.17], { cols: 6, rows: 18, lift: 0.0052, crisp: 12, soft: 0 }), SHIRT, [], [], 1, ['stripe', 2.6, 1]],
      ...buttons(),
      [blouse.patch((a, b) => [0.62 + (a - 0.5) * 0.5, 0.452 + b * 0.05 + Math.abs(a - 0.5) * 0.01 * (1 - b)], { cols: 9, rows: 8, lift: 0.0046, crisp: 9 }), SHIRT, [], [], 1, ['stripe', 7, 1]],
      ...seam((t) => blouse.at(0.62 + (t - 0.5) * 0.44, 0.496, 0.005), 9, { thick: 0.0011, color: '#8ea6cc' }),
      [collar.patch((a, b) => {
        const front = Math.abs(a * 2 - 1);
        const low = 0.552 - 0.026 * front ** 7;
        return [0.2 + 0.16 * (1 - b) + a * (TAU - 0.4 - 0.32 * (1 - b)), low + (0.593 - low) * b];
      }, { cols: 40, rows: 8, lift: 0.0062, crisp: 12, soft: 0 }), SHIRT, [], [], 1, ['stripe', 52, 1]],
      ...seam((t) => {
        const front = Math.abs(t * 2 - 1);
        return collar.at(0.37 + t * (TAU - 0.74), 0.557 - 0.026 * front ** 7, 0.0066);
      }, 40, { thick: 0.0011, color: '#8ea6cc' }),
      [collar.loop(0.5925, 0.0032, { lift: 0.0015, many: 24, sides: 5 }), SHIRT],
    ],
    neck: [0, 0.597, 0.002],
    head: () => [
      [skull.skin(), SKIN, [], [], 1, skin],
      [ball(0.0135, 14, 10), '#f6c2a4', [0, nose.at[1], nose.at[2] + 0.0035], [-0.12, 0, 0], [0.96, 0.84, 1.02], skin],
      [ball(0.009, 10, 8), '#f8cfb2', [0, nose.at[1] + 0.013, nose.at[2] - 0.001], [0.2, 0, 0], [0.8, 1.6, 0.8], skin],
      scalp,
    ],
    look,
    shoulder: [0.117, 0.53, 0],
    elbow: [-0.1, -0.072, -0.128],
    wrist: [-0.196, -0.186, -0.206],
    arm: (side) => [
      [limb.skin(), SKIN, [], [], 1, skin],
      [sleeve.skin(), SHIRT, [], [], 1, ['stripe', 34, 1]],
      [crossed(cuff.skin()), SHIRT, [], [], 1, ['stripe', 7, 1]],
      ...seam((t) => sleeve.at(side * 1.4, -0.13 + t * 0.125, 0.0006), 16, { thick: 0.0011, color: '#8ea6cc' }),
      [cuff.loop(-0.141, 0.0016, { lift: 0.0004, many: 22, sides: 4 }), '#c9d6ea'],
      ...(side > 0 ? beads(side) : []),
    ],
    palm: (side) => hand(side, SKIN, { size: 0.92, nail: '#f7a9b4', extra: side > 0 ? [[ring(0.0093, 0.0016, 6, 18), '#e8c67e', [0.001 * side, -0.055, -0.0069], [Math.PI / 2, 0, 0], 1, ['metal']], [ball(0.003, 8, 6), '#ffffff', [0.0105 * side, -0.055, -0.0069], [], 1, ['shiny']]] : [] }),
    hip: [0.059, 0.313, 0],
    knee: [-0.12, -0.092, -0.152],
    ankle: -0.225,
    foot: () => sneaker(shoe).map(([shape, ...rest]) => [shape.scale(0.95, 0.95, 0.92), ...rest]),
    leg: (side) => [
      [flare.skin(), JEANS, [], [], 1, denim],
      [flare.patch((a, b) => [side * (0.42 + a * 0.96 - (1 - b) * 0.12), -0.262 + b * 0.278], { cols: 8, rows: 24, lift: 0.0024, crisp: 16, soft: 0 }), '#b9d2e1', [], [], 1, ['glitter', 13, 60]],
      ...[0.4, 1.4].map((turn) => [flare.path(Array.from({ length: 8 }, (_, i) => [side * (turn - (1 - i / 7) * 0.12), -0.262 + i * 0.0397, 0.0012]), 0.0016, { segments: 34, sides: 4 }), TOPSTITCH]),
      [flare.path(Array.from({ length: 7 }, (_, i) => [side * -1.5, -0.262 + i * 0.042, 0.0006]), 0.0013, { segments: 28, sides: 4 }), '#8fabc0'],
      [flare.path([[side * 0.14, 0.012, 0.001], [side * 0.4, -0.006, 0.0014], [side * 0.86, -0.014, 0.0014], [side * 1.32, -0.004, 0.001]], 0.0015, { segments: 14, sides: 4 }), TOPSTITCH],
      [flare.loop(-0.2705, 0.0022, { lift: 0.0002, many: 26, sides: 5 }), '#8fb0c6'],
      ...seam((t) => flare.at(t * TAU, -0.2575, 0.0008), 30, { thick: 0.0011, color: TOPSTITCH }),
    ],
  }, material);
  const { body, head, joint, dress } = own;
  const mane = [joint(head, [0, 0.06, -0.15])];
  [0, 1].forEach((i) => mane.push(joint(mane[i], [0, -0.13, 0])));
  dress(head, curtain(), [[mane[0], 0.12, 0.0], [mane[1], -0.03, -0.14], [mane[2], -0.16, -0.3]]);
  yield;
  const locks = [-1, 1].map((side) => {
    const top = joint(head, [side * 0.172, 0.1, 0.03]);
    const end = joint(top, [0, -0.15, 0.02]);
    dress(head, drapes(side), [[top, 0.14, 0.03], [end, 0.02, -0.12]]);
    return { side, top, end };
  });
  const lowered = (pieces, [x, y, z]) => placed(pieces, [-x, -y, -z]);
  const wisps = [-1, 1].map((side) => {
    const from = [side * 0.08, 0.28, 0.12];
    return dress(joint(head, from), lowered(wisp(side), from));
  });
  const seat = blouse.at(-0.12, 0.351, 0.006);
  const bow = dress(joint(body, seat.at), tied.middle);
  const tails = [-1, 1].map((side) => dress(joint(bow, [0, -0.002, 0.006]), tied.tail(side)));
  yield;
  return Object.assign(own, { skin: own.sew(), mane, locks, wisps, bow, tails });
}
