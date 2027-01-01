import {
  cast, chain, egg, limb, loft,
} from '../base/table-cast.js';
import {
  ball, joined, lathe, rounded, slab, TAU, THREE,
} from '../base/table-set.js';

const SPARE = { rose: 'violet', gold: 'rose' };

const tube = (points, radius, { segments = 36, sides = 12, taper = 0 } = {}) => {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(curve, segments, radius, sides);
  if (!taper) return geometry;
  const { position } = geometry.attributes;
  const [middle, spot] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let ring = 0; ring <= segments; ring += 1) {
    curve.getPointAt(ring / segments, middle);
    const size = 1 - taper * (ring / segments) ** 1.3;
    for (let i = 0; i <= sides; i += 1) {
      const k = ring * (sides + 1) + i;
      spot.fromBufferAttribute(position, k).sub(middle).multiplyScalar(size).add(middle);
      position.setXYZ(k, spot.x, spot.y, spot.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
};
export const upright = (geometry) => geometry.rotateX(Math.PI / 2);

const eyes = (places, [white, black], out = 0.55) => [
  [places.map(([at]) => [ball(white, at, 20)]), 'ivory'],
  [places.map(([at, way]) => [ball(black, at.map((value, i) => value + way[i] * (white - black * out)), 16)]), 'deep'],
];

const TOKENS = {
  octopus() {
    const head = lathe([[0, 0.12], [0.13, 0.13], [0.165, 0.19], [0.17, 0.26], [0.21, 0.36], [0.215, 0.45], [0.19, 0.55], [0.13, 0.625], [0.06, 0.655], [0, 0.66]], { segments: 48, bevel: 0.03 });
    const arms = Array.from({ length: 8 }, (_, i) => {
      const angle = ((i + 0.5) / 8) * TAU;
      const out = (radius, high, lean = 0) => [Math.cos(angle + lean) * radius, Math.sin(angle + lean) * radius, high];
      const way = i % 2 ? 1 : -1;
      return [tube([out(0.07, 0.2), out(0.17, 0.13), out(0.27, 0.052, way * 0.12), out(0.35, 0.05, way * 0.3), out(0.385, 0.1, way * 0.46), out(0.35, 0.145, way * 0.5), out(0.32, 0.12, way * 0.42)], 0.052, { taper: 0.62 })];
    });
    const tips = arms.map((_, i) => {
      const angle = ((i + 0.5) / 8) * TAU + (i % 2 ? 1 : -1) * 0.42;
      return [ball(0.02, [Math.cos(angle) * 0.32, Math.sin(angle) * 0.32, 0.12], 10)];
    });
    const face = (x, y, z, out) => {
      const size = out / Math.hypot(x, y, z);
      return [x * size, y * size, 0.44 + z * size];
    };
    const eyes = [-1, 1];
    return [
      [[[head], ...arms, ...tips], 'body'],
      [eyes.map((way) => [ball(0.064, face(way * 0.42, -0.72, 0.42, 0.185), 20)]), 'ivory'],
      [eyes.map((way) => [ball(0.038, face(way * 0.4, -0.76, 0.46, 0.224), 16)]), 'deep'],
      [[[tube([face(-0.24, -0.98, 0.02, 0.216), face(0, -1, -0.12, 0.222), face(0.24, -0.98, 0.02, 0.216)], 0.013, { segments: 14, sides: 8 })]], 'deep'],
    ];
  },
  car() {
    const side = new THREE.Shape();
    side.moveTo(-0.4, 0.1);
    side.bezierCurveTo(-0.43, 0.2, -0.4, 0.25, -0.31, 0.262);
    side.bezierCurveTo(-0.24, 0.272, -0.21, 0.28, -0.18, 0.32);
    side.bezierCurveTo(-0.13, 0.4, -0.07, 0.43, 0.03, 0.43);
    side.bezierCurveTo(0.15, 0.43, 0.2, 0.36, 0.24, 0.29);
    side.bezierCurveTo(0.33, 0.28, 0.42, 0.25, 0.41, 0.1);
    side.closePath();
    const glass = new THREE.Shape();
    glass.moveTo(-0.15, 0.29);
    glass.bezierCurveTo(-0.11, 0.37, -0.06, 0.395, 0.03, 0.395);
    glass.bezierCurveTo(0.12, 0.395, 0.16, 0.35, 0.19, 0.29);
    glass.closePath();
    const pane = slab(rounded(0.15, 0.25, 0.03), 0.02, 0.005, { segments: 2 });
    const wheels = [-0.24, 0.25].flatMap((x) => [-1, 1].map((way) => [x, way * 0.165, 0.09]));
    const wheel = lathe([[0, 0], [0.095, 0], [0.095, 0.075], [0, 0.075]], { segments: 32, bevel: 0.014 }).translate(0, 0, -0.0375).rotateX(Math.PI / 2);
    const hub = lathe([[0, 0], [0.05, 0], [0.045, 0.085], [0, 0.085]], { segments: 24, bevel: 0.006 }).translate(0, 0, -0.0425).rotateX(Math.PI / 2);
    return [
      [[[upright(slab(side, 0.3, 0.035, { segments: 5, curve: 18 }))]], 'body'],
      [[[upright(slab(glass, 0.352, 0.008, { segments: 2, curve: 16 }))], [pane.clone().rotateY(-0.86), [-0.128, 0, 0.373]], [pane.clone().rotateY(0.92), [0.183, 0, 0.363]]], 'deep'],
      [wheels.map((at) => [wheel, at]), 'deep'],
      [[...wheels.map((at) => [hub, at]), ...[-0.1, 0.1].map((y) => [ball(0.034, [-0.405, y, 0.19], 14)])], 'gold'],
      [[-0.1, 0.1].map((y) => [ball(0.024, [0.408, y, 0.19], 12)]), 'rose'],
    ];
  },
  hat() {
    const crown = lathe([[0, 0.035], [0.215, 0.035], [0.205, 0.2], [0.235, 0.42], [0.21, 0.445], [0, 0.43]], { segments: 56, bevel: 0.02 });
    const brim = lathe([[0, 0], [0.36, 0.028], [0.385, 0.062], [0.36, 0.062], [0.2, 0.05]], { segments: 64, bevel: 0.01 });
    const band = lathe([[0.214, 0.055], [0.224, 0.06], [0.216, 0.14], [0.206, 0.145]], { segments: 56, bevel: 0.004 });
    return [[[[crown], [brim]], 'body'], [[[band]], 'rose']];
  },
  cat() {
    const both = [-1, 1];
    const body = cast([
      limb([0, 0.05, 0.16], [0, -0.01, 0.35], 0.165, 0.1),
      ...both.map((way) => egg([way * 0.115, -0.01, 0.1], [0.085, 0.14, 0.105], { turn: [0, 0, way * 0.2], soft: 0.055 })),
      ...both.map((way) => limb([way * 0.052, -0.09, 0.27], [way * 0.062, -0.145, 0.045], 0.046, 0.04, { soft: 0.03 })),
      ...both.map((way) => egg([way * 0.064, -0.178, 0.034], [0.046, 0.062, 0.036], { soft: 0.02 })),
      ...both.map((way) => egg([way * 0.13, -0.135, 0.03], [0.048, 0.07, 0.034], { soft: 0.02 })),
      egg([0, -0.045, 0.485], [0.165, 0.138, 0.132], { soft: 0.04 }),
      ...both.map((way) => egg([way * 0.032, -0.166, 0.449], [0.046, 0.038, 0.034], { soft: 0.045 })),
      ...both.map((way) => limb([way * 0.092, -0.03, 0.572], [way * 0.122, -0.03, 0.682], 0.056, 0.012, { soft: 0.025 })),
      ...chain([[0.04, 0.17, 0.07], [0.19, 0.17, 0.05], [0.285, 0.05, 0.045], [0.27, -0.1, 0.045], [0.19, -0.2, 0.045]], [0.046, 0.036], { count: 12, soft: 0.03 }),
    ]);
    const collar = new THREE.TorusGeometry(0.104, 0.021, 14, 40).rotateX(0.12).translate(0, -0.018, 0.372);
    return [
      [[[body]], 'body'],
      ...eyes(both.map((way) => [[way * 0.066, -0.146, 0.51], [way * 0.12, -0.95, 0.12]]), [0.034, 0.024]),
      [[[ball(0.018, [0, -0.203, 0.47], 14)], [collar]], 'rose'],
      [[[ball(0.031, [0, -0.135, 0.338], 18)]], 'gold'],
    ];
  },
  duck() {
    const both = [-1, 1];
    const body = cast([
      egg([0.03, 0, 0.18], [0.29, 0.215, 0.175]),
      egg([-0.1, 0, 0.21], [0.18, 0.18, 0.17], { soft: 0.08 }),
      limb([0.2, 0, 0.24], [0.355, 0, 0.385], 0.1, 0.018, { soft: 0.09 }),
      limb([-0.1, 0, 0.3], [-0.13, 0, 0.42], 0.11, 0.115, { soft: 0.07 }),
      egg([-0.14, 0, 0.485], [0.158, 0.15, 0.15], { soft: 0.05 }),
      ...chain([[-0.12, 0, 0.62], [-0.09, 0, 0.665], [-0.045, 0, 0.672]], [0.03, 0.012], { count: 4, soft: 0.03 }),
      ...both.map((way) => egg([0.06, way * 0.196, 0.23], [0.165, 0.042, 0.095], { turn: [way * -0.18, -0.26, way * 0.06], soft: 0.018 })),
    ]);
    const beak = cast([
      egg([-0.305, 0, 0.468], [0.09, 0.078, 0.024], { turn: [0, 0.16, 0] }),
      egg([-0.285, 0, 0.438], [0.068, 0.06, 0.018], { turn: [0, -0.12, 0], soft: 0.008 }),
    ], { step: 0.012, floor: -1 });
    return [
      [[[body]], 'body'],
      [[[beak]], 'gold'],
      ...eyes(both.map((way) => [[-0.225, way * 0.084, 0.527], [-0.72, way * 0.66, 0.16]]), [0.035, 0.026]),
    ];
  },
  penguin() {
    const both = [-1, 1];
    const body = cast([
      egg([0, 0.01, 0.27], [0.205, 0.18, 0.262]),
      egg([0, -0.005, 0.525], [0.148, 0.138, 0.13], { soft: 0.09 }),
      limb([0, 0.14, 0.09], [0, 0.235, 0.035], 0.055, 0.02, { soft: 0.05 }),
      ...both.map((way) => egg([way * 0.225, -0.02, 0.29], [0.04, 0.08, 0.17], { turn: [0.16, way * -0.42, 0], soft: 0.06 })),
    ]);
    const front = cast([
      egg([0, -0.036, 0.245], [0.158, 0.16, 0.212]),
      ...both.map((way) => egg([way * 0.05, -0.058, 0.535], [0.068, 0.093, 0.075], { soft: 0.03 })),
    ], { soft: 0.02 });
    const beak = cast([egg([0, -0.165, 0.492], [0.04, 0.062, 0.026], { turn: [0.16, 0, 0] })], { step: 0.01, floor: -1 });
    const feet = cast(both.flatMap((way) => [-0.42, 0, 0.42].map((lean) => limb([way * 0.082, -0.1, 0.03], [way * 0.082 + Math.sin(lean + way * 0.16) * 0.115, -0.1 - Math.cos(lean + way * 0.16) * 0.115, 0.018], 0.036, 0.02, { soft: 0.02 }))), { step: 0.013 });
    const bow = cast([
      ...both.map((way) => limb([way * 0.018, -0.186, 0.4], [way * 0.078, -0.172, 0.4], 0.014, 0.036, { soft: 0.012 })),
      egg([0, -0.194, 0.4], [0.021, 0.02, 0.021], { soft: 0.004 }),
    ], { step: 0.009, floor: -1 });
    return [
      [[[body]], 'body'],
      [[[front]], 'ivory'],
      [both.map((way) => [ball(0.022, [way * 0.05, -0.147, 0.548], 16)]), 'deep'],
      [[[beak], [feet]], 'gold'],
      [[[bow]], 'rose'],
    ];
  },
  ship() {
    const count = 72;
    const line = Array.from({ length: count }, (_, i) => {
      const turn = (i / count) * TAU;
      const along = (1 - Math.cos(turn)) / 2;
      const half = 0.185 * (1 - (1 - along) ** 2.1) * Math.sqrt(Math.max(0, 1 - along ** 9));
      return [-0.42 + along * 0.84, -Math.sign(Math.sin(turn)) * half, along];
    });
    const loop = (long, wide, low, sheer = 0) => line.map(([x, y, along]) => [x * long + 0.02 * (1 - long), y * wide, low + sheer * (0.1 * (1 - along) ** 2.2 + 0.025 * along ** 4)]);
    const point = (low) => line.map(() => [0.02, 0, low]);
    const hull = loft([
      [point(0), loop(0.78, 0.5, 0)],
      [loop(0.78, 0.5, 0), loop(0.86, 0.72, 0.045, 0.2), loop(0.94, 0.92, 0.12, 0.6), loop(0.985, 0.99, 0.19, 0.95), loop(1, 1.02, 0.225, 1), loop(0.998, 1, 0.238, 1), loop(0.982, 0.96, 0.24, 1), loop(0.965, 0.92, 0.232, 1), loop(0.95, 0.89, 0.2, 0.9)],
    ]);
    const deck = loft([[loop(0.955, 0.9, 0.205, 0.9), line.map(([x, , along]) => [x * 0.955, 0, 0.21 + 0.9 * (0.1 * (1 - along) ** 2.2 + 0.025 * along ** 4)])]]);
    const stripe = loft([[loop(0.972, 0.985, 0.158, 0.85), loop(0.99, 1.02, 0.163, 0.87), loop(0.996, 1.03, 0.176, 0.9), loop(0.99, 1.02, 0.19, 0.93), loop(0.98, 0.98, 0.196, 0.95)]]);
    const funnels = [[-0.005, 0.47], [0.14, 0.45]];
    const funnel = lathe([[0, 0], [0.05, 0], [0.045, 0.17], [0, 0.17]], { segments: 32, bevel: 0.01 }).rotateY(0.12);
    const cap = lathe([[0, 0], [0.052, 0], [0.051, 0.04], [0, 0.04]], { segments: 32, bevel: 0.008 }).rotateY(0.12);
    const panes = [-1, 1].flatMap((way) => [-0.1, -0.02, 0.06, 0.14, 0.22].map((x) => [ball(0.017, [x, way * 0.116, 0.285], 12)]));
    return [
      [[[hull]], 'body'],
      [[[deck], [slab(rounded(0.44, 0.23, 0.07), 0.12, 0.014, { segments: 3, curve: 8 }), [0.06, 0, 0.275]], [slab(rounded(0.3, 0.18, 0.06), 0.1, 0.014, { segments: 3, curve: 8 }), [0.05, 0, 0.38]]], 'ivory'],
      [[[stripe], ...funnels.map(([x, z]) => [funnel, [x, 0, z - 0.06]])], 'rose'],
      [[...panes, [slab(rounded(0.03, 0.13, 0.012), 0.045, 0.004, { segments: 2 }), [-0.1, 0, 0.392]], ...funnels.map(([x, z]) => [cap, [x + 0.013, 0, z + 0.075]])], 'deep'],
      [[-1, 1].map((way) => [ball(0.022, [-0.3, way * 0.098, 0.2], 14)]), 'gold'],
    ];
  },
  rocket() {
    const body = lathe([[0, 0.12], [0.1, 0.12], [0.158, 0.2], [0.182, 0.32], [0.172, 0.46], [0.135, 0.585], [0, 0.585]], { segments: 56, bevel: 0.04 });
    const nose = lathe([[0, 0.575], [0.142, 0.575], [0.118, 0.64], [0.075, 0.715], [0.03, 0.765], [0, 0.785]], { segments: 48, bevel: 0.022 });
    const nozzle = lathe([[0, 0.05], [0.115, 0.05], [0.085, 0.13], [0, 0.13]], { segments: 40, bevel: 0.012 });
    const fin = new THREE.Shape();
    fin.moveTo(0.12, 0.36);
    fin.bezierCurveTo(0.24, 0.33, 0.325, 0.24, 0.33, 0.015);
    fin.bezierCurveTo(0.27, 0.09, 0.2, 0.13, 0.1, 0.14);
    fin.closePath();
    const wing = upright(slab(fin, 0.032, 0.014, { segments: 4, curve: 14 }));
    const ring = (y, z, big) => new THREE.TorusGeometry(0.062 * big, 0.017 * big, 14, 36).rotateX(Math.PI / 2 - 0.08).translate(0, y, z);
    return [
      [[[body]], 'body'],
      [[[nose], ...[0.25, 0.75, 1.25, 1.75].map((part) => [wing.clone().rotateZ(part * Math.PI)])], 'rose'],
      [[[ring(-0.172, 0.43, 1)], [ring(-0.181, 0.29, 0.62)], [nozzle]], 'gold'],
      [[[new THREE.SphereGeometry(0.056, 24, 16).scale(1, 0.34, 1).translate(0, -0.172, 0.43)], [new THREE.SphereGeometry(0.035, 20, 14).scale(1, 0.34, 1).translate(0, -0.181, 0.29)]], 'deep'],
    ];
  },
  crown() {
    const [points, each] = [6, 22];
    const count = points * each;
    const loop = (radius, high) => Array.from({ length: count }, (_, i) => {
      const turn = ((i + each / 2) / count) * TAU + Math.PI / 2 - TAU / points / 2;
      const peak = Math.abs(((i % each) / each) * 2 - 1) ** 1.5;
      const [away, level] = [radius(peak), high(peak)];
      return [Math.cos(turn) * away, Math.sin(turn) * away, level];
    });
    const lines = Array.from({ length: 9 }, (_, i) => i / 8);
    const tall = (peak) => 0.075 + peak * 0.235;
    const wall = (shift, part, more = 0) => loop((peak) => 0.29 + shift + part * tall(peak) * 0.24, (peak) => 0.14 + part * tall(peak) + more);
    const shell = loft([[
      loop(() => 0.262, () => 0), loop(() => 0.282, () => 0), loop(() => 0.29, () => 0.012), ...lines.map((part) => wall(0, part)),
      wall(-0.004, 1, 0.01), wall(-0.018, 1, 0.012), wall(-0.026, 1, 0.004), ...lines.slice().reverse().map((part) => wall(-0.028, part)), loop(() => 0.262, () => 0.02),
    ]]);
    const belt = (level, radius) => new THREE.TorusGeometry(radius, 0.017, 10, 60).translate(0, 0, level);
    const around = (many, radius, level, start = 0) => Array.from({ length: many }, (_, i) => {
      const turn = ((i + start) / many) * TAU - Math.PI / 2;
      return [Math.cos(turn) * radius, Math.sin(turn) * radius, level];
    });
    return [
      [[[shell], [belt(0.022, 0.29)], [belt(0.14, 0.294)]], 'body'],
      [around(points, 0.294, 0.081).map((at, i) => [new THREE.SphereGeometry(0.036, 20, 14).scale(1.15, 0.6, 1).rotateZ((i / points) * TAU).translate(...at)]), 'rose'],
      [[...around(points, 0.29, 0.081, 0.5).map((at) => [ball(0.021, at, 14)]), ...around(points, 0.36, 0.478).map((at) => [ball(0.038, at, 20)])], 'ivory'],
      [[[new THREE.SphereGeometry(0.262, 40, 24).scale(1, 1, 0.5).translate(0, 0, 0.09)]], 'velvet'],
    ];
  },
};

export const FIGURES = {
  octopus: { name: 'Pulpo', called: 'el pulpo' },
  cat: { name: 'Gato', called: 'el gato', size: 1.14 },
  duck: { name: 'Pato', called: 'el pato', isAhead: true },
  penguin: { name: 'Pingüino', called: 'el pingüino', size: 1.08 },
  car: { name: 'Coche', called: 'el coche', isAhead: true },
  ship: { name: 'Barco', called: 'el barco', isAhead: true },
  rocket: { name: 'Cohete', called: 'el cohete', size: 0.96 },
  hat: { name: 'Sombrero', called: 'el sombrero' },
  crown: { name: 'Corona', called: 'la corona', size: 0.96 },
};
export const sizeOf = (name) => FIGURES[name].size ?? 1;
export const USUAL = { rose: 'octopus', chrome: 'car', gold: 'hat' };

const whole = (pieces) => (pieces.length === 1 && !pieces[0][1] ? pieces[0][0] : joined(pieces));
export const figureOf = (stage, name) => stage.model(`monopoly-${name}`, () => TOKENS[name]().map(([pieces, coat]) => [whole(pieces), coat]));

export function buildFigure(stage, name, coat) {
  const root = new THREE.Group();
  const parts = figureOf(stage, name).map(([geometry, part]) => [stage.add(geometry.clone(), stage.coats.walnut, { parent: root }), part]);
  const coatOf = (part, body) => {
    if (part === 'velvet') return body === 'rose' ? 'deep' : 'walnut';
    return part === 'body' ? body : part === body ? SPARE[part] ?? part : part;
  };
  root.userData = { name, dress: (body) => parts.forEach(([mesh, part]) => { mesh.material = stage.coats[coatOf(part, body)]; }) };
  root.userData.dress(coat);
  stage.world.add(root);
  return root;
}
