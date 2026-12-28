import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { cord } from '../../lobby/lobby-kit.js';
import { createRig } from './pair-rig.js';
import { form } from './pair-tailor.js';
import { placed, seam as sewing } from './seams.js';
import { ball, box, lathe, ring, rod, TAU } from './shapes.js';

const PI = Math.PI;
const seam = (path, many, look) => sewing(path, many, { isLight: true, ...look });
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;
const chance = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const EDGE = [[-0.98, 0.16], [-0.8, 0.62], [-0.5, 1.02], [-0.1, 1.24], [0.4, 1.36], [0.72, 1.42], [1.03, PI / 2]];
const NECK = 0.22;
const CHAIN = [[0.12, -0.42], [-0.44, -0.78], [-0.9, -1.12]].map((ends) => ends.map((y) => y - NECK));

const edgeAt = (y) => {
  const next = EDGE.findIndex(([at]) => at >= y);
  if (next <= 0) return next ? EDGE.at(-1)[1] : EDGE[0][1];
  const [[a, one], [b, other]] = [EDGE[next - 1], EDGE[next]];
  return mix(one, other, smooth((y - a) / (b - a)));
};
const heart = (turn, size) => [16 * Math.sin(turn) ** 3 * size, (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) * size];
const curve = (points, closed = true) => new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed, 'centripetal');
const basis = new THREE.Matrix4();
const [ax, ay, az] = Array.from({ length: 3 }, () => new THREE.Vector3());

function meshOf(spots, uvs, order, normals) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(order);
  if (normals) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  else geometry.computeVertexNormals();
  return geometry;
}

function rounds(rings, sides, isTurned) {
  const order = [];
  for (let row = 1; row <= rings; row += 1) {
    for (let i = 0; i < sides; i += 1) {
      const [here, next] = [1 + (row - 1) * sides + i, 1 + (row - 1) * sides + ((i + 1) % sides)];
      const add = (a, b, c) => order.push(...(isTurned ? [a, c, b] : [a, b, c]));
      if (row === 1) add(0, here, next);
      else {
        add(here - sides, here, next);
        add(here - sides, next, next - sides);
      }
    }
  }
  return order;
}

function pillow(points, { thick = 0.04, rings = 5, sides = 40, bow = 0 } = {}) {
  const line = curve(points).getSpacedPoints(sides).slice(0, sides);
  const area = line.reduce((sum, a, i) => sum + a.x * line[(i + 1) % sides].y - line[(i + 1) % sides].x * a.y, 0);
  if (area < 0) line.reverse();
  const middle = line.reduce((sum, { x, y }) => [sum[0] + x / sides, sum[1] + y / sides], [0, 0]);
  const face = (way) => {
    const [spots, uvs, normals] = [[], [], []];
    const add = (x, y, part, out) => {
      spots.push(x, y, way * thick * Math.sqrt(Math.max(0, 1 - part ** 2.4)) + bow * x * x);
      uvs.push(x, y);
      const lean = part ** 4;
      const long = Math.hypot(out[0] * lean, out[1] * lean, 1 - lean * 0.9);
      normals.push((out[0] * lean) / long, (out[1] * lean) / long, (way * (1 - lean * 0.9)) / long);
    };
    add(...middle, 0, [0, 0]);
    for (let row = 1; row <= rings; row += 1) {
      const part = Math.sin((row / rings) * PI * 0.5);
      line.forEach(({ x, y }, i) => {
        const [before, after] = [line[(i + sides - 1) % sides], line[(i + 1) % sides]];
        const [dx, dy] = [after.x - before.x, after.y - before.y];
        const long = Math.hypot(dx, dy) || 1;
        add(mix(middle[0], x, part), mix(middle[1], y, part), part, [dy / long, -dx / long]);
      });
    }
    return meshOf(spots, uvs, rounds(rings, sides, way < 0), normals);
  };
  const at = (t, part, way) => {
    const spot = line[Math.floor((((t % 1) + 1) % 1) * sides) % sides];
    const next = line[(Math.floor((((t % 1) + 1) % 1) * sides) + 1) % sides];
    const rest = ((((t % 1) + 1) % 1) * sides) % 1;
    const [x, y] = [mix(middle[0], mix(spot.x, next.x, rest), part), mix(middle[1], mix(spot.y, next.y, rest), part)];
    return { at: [x, y, way * (thick * Math.sqrt(Math.max(0, 1 - part ** 2.4)) + 0.002) + bow * x * x], out: [0, 0, way] };
  };
  return { top: face(1), under: face(-1), at };
}

function sewn(body, { turn, y, side = 1, radius = 0.42 }) {
  const at = (across, up, lift = 0) => body.at(side * (turn + up / radius), y + across, lift);
  const seat = (across = 0, up = 0, lift = 0) => {
    const [here, one, other] = [at(across, up, lift), at(across + 0.02, up, lift), at(across, up + 0.02, lift)];
    ax.set(...one.at).sub(ay.set(...here.at)).normalize().multiplyScalar(-side);
    az.set(...here.out).normalize();
    ay.set(...other.at).sub(new THREE.Vector3(...here.at)).normalize();
    ax.crossVectors(ay, az).normalize();
    ay.crossVectors(az, ax);
    basis.makeBasis(ax, ay, az);
    const { x, y: b, z } = new THREE.Euler().setFromRotationMatrix(basis);
    return [here.at, [x, b, z]];
  };
  const patch = (outline, { lift = 0.012, rings = 5, sides = 34 } = {}) => {
    const line = curve(outline).getSpacedPoints(sides).slice(0, sides);
    const area = line.reduce((sum, a, i) => sum + a.x * line[(i + 1) % sides].y - line[(i + 1) % sides].x * a.y, 0);
    const middle = line.reduce((sum, own) => [sum[0] + own.x / sides, sum[1] + own.y / sides], [0, 0]);
    const spots = [...at(...middle, lift).at];
    const uvs = [...middle];
    for (let row = 1; row <= rings; row += 1) {
      const part = row / rings;
      line.forEach((own) => {
        const [a, b] = [mix(middle[0], own.x, part), mix(middle[1], own.y, part)];
        spots.push(...at(a, b, row === rings ? -0.004 : lift * (1 - part ** 7 * 0.35)).at);
        uvs.push(a, b);
      });
    }
    return meshOf(spots, uvs, rounds(rings, sides, area * side > 0));
  };
  const edge = (outline, many, { inset = 0.87, lift = 0.012, ...look } = {}) => {
    const line = curve(outline);
    const all = line.getSpacedPoints(60);
    const middle = all.reduce((sum, own) => [sum[0] + own.x / all.length, sum[1] + own.y / all.length], [0, 0]);
    return seam((t) => {
      const own = line.getPointAt(((t % 1) + 1) % 1);
      return at(mix(middle[0], own.x, inset), mix(middle[1], own.y, inset), lift);
    }, many, { thick: 0.0052, ...look });
  };
  return { at, seat, patch, edge };
}

const square = (wide, tall, round = 0.2) => {
  const [a, b] = [wide / 2, tall / 2];
  const k = 1 - round;
  return [[-a, -b * k], [-a * k, -b], [0, -b], [a * k, -b], [a, -b * k], [a, 0], [a, b * k], [a * k, b], [0, b], [-a * k, b], [-a, b * k], [-a, 0]];
};
const loved = (size) => Array.from({ length: 28 }, (_, i) => heart((i / 28) * TAU, size));

const KINDS = {
  big: {
    size: 1,
    rings: [[-1.2, 0.034, 0.045, 0, -0.2], [-1.03, 0.062, 0.082, 0, -0.152], [-0.78, 0.134, 0.16, 0, -0.08], [-0.44, 0.275, 0.285, 0, -0.018], [-0.06, 0.402, 0.385, 0, 0], [0.32, 0.468, 0.432, 0, 0.004], [0.64, 0.438, 0.41, 0, 0], [0.86, 0.336, 0.318, 0, -0.012], [0.985, 0.188, 0.178, 0, -0.022], [1.03, 0.002, 0.002, 0, -0.024]],
    skin: ['#5b85cf', ['denim', 130, 96]], dark: ['#4a70b6', ['denim', 34, 34]], light: ['#a9c6ee', ['denim', 34, 34]], deep: ['#41619f', ['denim', 34, 34]],
    belly: ['#fff1e2', ['jersey', 1, 1]], thread: '#ffc35c', cream: '#fff6ea', lash: false,
  },
  small: {
    size: 0.6,
    rings: [[-1.2, 0.05, 0.062, 0, -0.2], [-1.03, 0.092, 0.108, 0, -0.152], [-0.78, 0.182, 0.196, 0, -0.08], [-0.44, 0.33, 0.33, 0, -0.018], [-0.06, 0.462, 0.438, 0, 0], [0.32, 0.54, 0.5, 0, 0.004], [0.64, 0.52, 0.486, 0, 0], [0.86, 0.41, 0.388, 0, -0.012], [0.99, 0.232, 0.222, 0, -0.022], [1.04, 0.002, 0.002, 0, -0.024]],
    skin: ['#ff94b8', ['jersey', 74, 1]], dark: ['#f0729f', ['jersey', 26, 26]], light: ['#ffc4d8', ['felt']], deep: ['#e8588d', ['felt']],
    belly: ['#fff4ef', ['stripe', 22, 1]], thread: '#ffffff', cream: '#fff6ea', lash: true,
  },
};

const FLUKE = [[0.13, -0.03], [0.1, 0.13], [0.02, 0.3], [-0.12, 0.46], [-0.29, 0.58], [-0.27, 0.46], [-0.21, 0.33], [-0.2, 0.2], [-0.21, 0.09], [-0.13, -0.03]];
const FIN = [[-0.06, 0.03], [0.08, 0.02], [0.115, -0.12], [0.095, -0.28], [0.03, -0.43], [-0.05, -0.49], [-0.085, -0.4], [-0.1, -0.24], [-0.095, -0.1]];

function daisy(size) {
  return [
    ...Array.from({ length: 8 }, (_, i) => [ball(size * 0.5, 8, 6), '#ffffff', [Math.sin((i / 8) * TAU) * size * 0.78, Math.cos((i / 8) * TAU) * size * 0.78, 0], [0, 0, -(i / 8) * TAU], [0.62, 1, 0.34]]),
    [ball(size * 0.42, 10, 8), '#ffb930', [0, 0, size * 0.1], [], [1, 1, 0.6]],
  ];
}

function bow(size, color) {
  const loop = (side) => cord([[0, 0, 0], [side * 0.5, 0.3, 0.1], [side * 0.95, 0.16, 0], [side * 0.62, -0.12, -0.06], [0, 0, 0.02]].map((spot) => spot.map((value) => value * size)), size * 0.1, { segments: 18, sides: 6 });
  const end = (side) => cord([[0, 0, 0], [side * 0.24, -0.4, 0.12], [side * 0.5, -0.86, 0.02]].map((spot) => spot.map((value) => value * size)), size * 0.085, { segments: 10, sides: 6 });
  return [[loop(-1), color], [loop(1), color], [end(-1), color], [end(1), color], [ball(size * 0.19, 10, 8), color]];
}

export function tailOf(kind) {
  const own = KINDS[kind];
  const isBig = kind === 'big';
  const look = ([color, [name, wide = 1, long = 1]], more) => [color, [], [], 1, [name, wide * more, long * more]];
  const root = 0.44;
  const stem = [[0.19, -0.06], [0.172, 0.04], [0.142, 0.14], [0.11, 0.24], [0.084, 0.34], [0.066, 0.43], [0.05, 0.5], [0.001, 0.52]];
  const wide = isBig ? 1 : 1.16;
  const stemAt = (turn, t) => {
    const at = t * 4.4;
    const [[a, low], [b, high]] = [stem[Math.floor(at) + 1], stem[Math.floor(at) + 2]];
    const far = mix(a, b, at % 1) * wide + 0.003;
    return { at: [Math.sin(turn) * far * 0.86, mix(low, high, at % 1), Math.cos(turn) * far], out: [Math.sin(turn), 0.28, Math.cos(turn)] };
  };
  const lobes = [-1, 1].flatMap((side) => {
    const shape = pillow(FLUKE.map(([front, across]) => [side * across * wide, root + 0.05 - front]), { thick: isBig ? 0.038 : 0.05, rings: 5, sides: 44 });
    return [
      [shape.top, ...look(own.light, 1)], [shape.under, ...look(own.dark, 1)],
      ...[1, -1].flatMap((way) => seam((t) => shape.at(t, 0.84, way), 26, { thick: 0.0062, color: own.thread })),
      ...[0.12, 0.23, 0.34].map((across, i) => [cord([[side * (across - 0.02) * wide, root - 0.01 + i * 0.05, 0.04], [side * (across + 0.02) * wide, root + 0.1 + i * 0.03, 0.04], [side * (across + 0.05) * wide, root + 0.18 + i * 0.012, 0.028]], 0.0058, { segments: 8, sides: 4 }), own.cream]),
    ];
  });
  return [
    [lathe(stem.map(([far, y]) => [far * wide, y]), 26).scale(0.86, 1, 1), ...look(own.skin, isBig ? 0.5 : 0.6)],
    ...[-0.5, 0.5].flatMap((turn) => [0, PI].flatMap((way) => seam((t) => stemAt(turn + way, t), 9, { thick: 0.0062, color: own.thread }))),
    ...lobes,
    [new THREE.TorusGeometry(0.081 * wide, 0.019, 6, 24).rotateX(PI / 2).scale(0.9, 1.4, 1), '#e0245e', [0, 0.375, 0]],
    ...placed(bow(isBig ? 0.13 : 0.15, '#e0245e'), [0, 0.38, 0.1 * wide], [0.1, 0, 0]),
  ];
}

export function* createWhale(ink, kind) {
  const own = KINDS[kind];
  const isBig = kind === 'big';
  const body = form(own.rings, { sides: 44, steps: 4 });
  const cloth = ([color, weave], shape) => [shape, color, [], [], 1, weave];
  const rig = createRig(ink);
  const { joint, dress } = rig;

  const middle = joint(rig.root, [0, 0.08, 0]);
  const head = joint(middle, [0, NECK - 0.08, 0]);
  const waist = joint(middle, [0, -0.3, -0.01]);
  const tail = joint(waist, [0, -0.32, -0.05]);
  const fluke = joint(tail, [0, -0.44, -0.12]);
  const spine = [[waist, ...CHAIN[0]], [tail, ...CHAIN[1]], [fluke, ...CHAIN[2]]];
  const wear = (pieces) => dress(head, placed(pieces, [0, -NECK, 0]), spine);

  const pleats = isBig ? 11 : 0;
  const tip = own.rings.at(-1)[0] - 0.0025;
  const under = (from, to, lift, isPlain) => body.patch((a, b) => {
    const y = mix(from, to, b);
    const fade = Math.sin(clamp(a) * PI) ** 0.4 * smooth(clamp((y + 0.9) / 0.3));
    return [(a * 2 - 1) * (edgeAt(y) + (isPlain ? 0.02 : 0)), y, isPlain ? 0 : Math.abs(Math.sin(a * PI * pleats)) ** 0.7 * 0.014 * fade];
  }, { cols: isPlain ? 24 : pleats ? pleats * 5 : 26, rows: 18, lift, crisp: 14, soft: 0.02 });
  const border = (side, more, lift) => (t) => {
    const y = mix(-0.86, 0.94, t);
    return body.at(side * (edgeAt(y) + more), y, lift);
  };
  wear([
    cloth(own.skin, body.skin()),
    cloth(own.belly, under(-0.95, 0.42, 0.011)),
    ...[-1, 1].flatMap((side) => seam(border(side, 0.085, 0.004), 30, { thick: 0.0055, color: own.thread })),
    ...(isBig ? [-1, 1].flatMap((side) => seam(border(side, 0.15, 0.004), 30, { thick: 0.0055, color: own.thread })) : []),
  ]);
  yield;

  const flank = (side, turn, y) => sewn(body, { side, turn, y });
  const trims = [];
  const spinal = (more, lift) => (t) => body.at(PI + more, mix(-1.0, 0.34, t), lift);
  if (isBig) {
    trims.push(cloth(own.dark, body.patch((a, b) => [PI + (a - 0.5) * 0.24, mix(-1.05, 0.38, b)], { cols: 6, rows: 26, lift: 0.011, crisp: 8 })));
    [-0.085, 0.085].forEach((more) => trims.push(...seam(spinal(more, 0.013), 28, { thick: 0.0052, color: own.thread })));
  } else {
    trims.push(...seam(spinal(0, 0.003), 24, { thick: 0.007, color: own.cream }));
  }

  const nest = (side, turn, y, outline, look, many, edge = {}) => {
    const seat = flank(side, turn, y);
    trims.push(cloth(look, seat.patch(outline, edge)));
    trims.push(...seat.edge(outline, many, { color: own.cream, ...edge }));
    return seat;
  };
  if (isBig) {
    nest(1, 2.3, -0.22, square(0.44, 0.34), own.light, 22, { color: '#ff5b93' });
    nest(1, 2.02, -0.56, square(0.2, 0.2), ['#ff94b8', ['jersey', 22, 1]], 14);
    nest(-1, 2.42, 0.22, square(0.36, 0.26), own.light, 20);
    nest(-1, 2.2, -0.6, square(0.24, 0.24), own.deep, 14);
    const love = flank(1, 1.94, 0.08);
    const shape = loved(0.0085);
    trims.push([love.patch(shape, { lift: 0.017, sides: 40 }), '#ff4f8f', [], [], 1, ['felt']], ...love.edge(shape, 20, { inset: 0.8, lift: 0.0165, color: own.cream }));
    const pouch = flank(-1, 1.86, -0.12);
    const outline = [[-0.15, 0.13], [-0.147, 0.142], [0, 0.144], [0.147, 0.142], [0.15, 0.13], [0.148, -0.04], [0.138, -0.066], [0.02, -0.136], [0, -0.142], [-0.02, -0.136], [-0.138, -0.066], [-0.148, -0.04]];
    const [spot, turn] = pouch.seat(0.05, 0.12, 0.012);
    trims.push(...placed([
      [box(0.125, 0.15, 0.006), '#fff8ec', [0, 0.02, 0], [0, 0, 0.16]],
      ...[0.06, 0.035].map((y, i) => [box(0.08 - i * 0.02, 0.006, 0.0075), i ? '#7fa3d8' : '#ff7fae', [0.004 - y * 0.16, y, 0], [0, 0, 0.16]]),
    ], spot, turn));
    const [stem, way] = pouch.seat(-0.062, 0.1, 0.014);
    trims.push(...placed([[cord([[0, -0.03, 0], [0.006, 0.05, 0.012], [-0.012, 0.115, 0.02]], 0.0055, { segments: 8, sides: 5 }), '#57b48e'], ...placed(daisy(0.036), [-0.012, 0.122, 0.026])], stem, way));
    trims.push(cloth(own.dark, pouch.patch(outline, { lift: 0.022, rings: 6, sides: 44 })));
    trims.push(...pouch.edge(outline, 24, { inset: 0.88, lift: 0.0225, color: own.thread }));
    trims.push(...pouch.edge(outline, 18, { inset: 0.72, lift: 0.0235, color: own.thread }));
    [[-0.128, 0.122], [0.128, 0.122]].forEach(([a, b]) => trims.push([ball(0.011, 8, 6), '#e79a5b', pouch.at(a, b, 0.02).at, [], 1, ['metal']]));
    for (let i = 0; i < 15; i += 1) {
      const [turnAt, y] = [PI + (chance(i * 3.1) - 0.5) * 2.1, 0.52 + chance(i * 5.7 + 2) * 0.4];
      trims.push([ball(0.008 + chance(i * 9.1) * 0.0075, 7, 5), own.cream, body.at(turnAt, y, 0.002).at]);
    }
  } else {
    for (let i = 0; i < 26; i += 1) {
      const y = -0.72 + ((i * 0.7549) % 1) * 1.5;
      const turnAt = PI + (((i * 0.5698) % 1) - 0.5) * 2 * (PI - edgeAt(y) - 0.5);
      if (Math.abs(y - 0.53) < 0.28 && Math.abs(turnAt - PI) > 0.85) continue;
      if (y > -0.4 && y < 0.3 && Math.abs(turnAt - PI) > 0.8) continue;
      const { at, out } = body.at(turnAt, y, 0.001);
      trims.push([ball(1, 10, 7), '#fff0f4', at, [-Math.asin(clamp(out[1], -1, 1)), Math.atan2(out[0], out[2]), 0], [0.034 + chance(i) * 0.012, 0.034 + chance(i) * 0.012, 0.007]]);
    }
    nest(-1, 1.98, -0.16, square(0.3, 0.26), ['#6d95d8', ['denim', 34, 34]], 16, { lift: 0.015, color: '#ffc35c' });
    nest(1, 2.04, 0.06, square(0.27, 0.27), ['#6d95d8', ['denim', 34, 34]], 16, { lift: 0.015, color: '#ffc35c' });
    const love = flank(1, 2.04, 0.06);
    trims.push([love.patch(loved(0.0052), { lift: 0.024 }), '#fff0f4']);
  }
  const [hole, up] = (() => {
    const { at, out } = body.at(PI, 0.5, 0.004);
    return [at, [-Math.asin(clamp(out[1], -1, 1)), Math.atan2(out[0], out[2]), 0]];
  })();
  trims.push(...placed([
    [ring(0.047, 0.0135, 8, 26), '#e8b25c', [0, 0, 0.004], [], 1, ['metal']],
    [rod(0.044, 0.006, 20).rotateX(PI / 2), '#2a2450', [0, 0, 0.002]],
  ], hole, up));
  const knot = own.rings[1];
  trims.push(
    [new THREE.TorusGeometry(1, 0.13, 6, 30).rotateX(PI / 2), '#e0245e', [0, -0.955, -0.135], [-0.2, 0, 0], [knot[1] * 1.36, 0.075, knot[2] * 1.32]],
    ...placed(bow(isBig ? 0.13 : 0.2, '#e0245e'), [0, -0.945, -0.15 - knot[2] * 1.42], [PI * 0.5 + 0.3, PI, 0]),
  );
  const [label, lean] = sewn(body, { side: isBig ? -1 : 1, turn: 1.35, y: -0.62 }).seat(0, 0, 0.002);
  trims.push(...placed([[box(0.062, 0.07, 0.007), '#ffffff', [0, -0.026, 0.012], [0.28, 0, 0]], [new THREE.ShapeGeometry(new THREE.Shape(loved(0.0011).map(([x, y]) => new THREE.Vector2(x, y)))), '#ff4f8f', [0, -0.03, 0.017], [0.28, 0, 0]]], label, lean));
  wear(trims);
  yield;

  const back = pillow(isBig ? [[-0.02, 0.17], [0.02, 0.02], [0.05, -0.12], [0.14, -0.21], [0.17, -0.16], [0.13, -0.02], [0.1, 0.1], [0.05, 0.2]] : [[-0.02, 0.15], [0.02, 0.0], [0.05, -0.12], [0.13, -0.18], [0.16, -0.1], [0.13, 0.03], [0.08, 0.14]], { thick: 0.034, rings: 4, sides: 30 });
  const ridge = body.at(PI, -0.42, -0.03).at;
  const upright = [0, PI / 2, 0];
  wear(placed([cloth(own.dark, back.top), cloth(own.dark, back.under), ...[1, -1].flatMap((way) => seam((t) => back.at(t, 0.74, way), 15, { thick: 0.0048, color: own.thread }))], ridge, upright));

  const lay = (bone, toward, rise) => {
    ay.set(...toward).normalize().negate();
    az.set(...rise);
    ax.crossVectors(ay, az).normalize();
    az.crossVectors(ax, ay);
    basis.makeBasis(ax, ay, az);
    bone.quaternion.setFromRotationMatrix(basis);
  };
  const limb = (bone, shape, [from, until], tones, many, ribs) => {
    const tip = joint(bone, [0, from, 0]);
    dress(bone, [
      cloth(tones[0], shape.top), cloth(tones[1], shape.under),
      ...[1, -1].flatMap((way) => seam((t) => shape.at(t, 0.84, way), many, { thick: 0.005, color: own.thread })),
      ...ribs,
    ], [[tip, from, until]]);
    return tip;
  };
  const flukes = [-1, 1].map((side) => {
    const bone = joint(fluke, [side * 0.01, -0.08, -0.03]);
    lay(bone, [side, 0, 0], [0, 0, -1]);
    const shape = pillow(FLUKE.map(([front, wide]) => [-side * front, -wide]), { thick: isBig ? 0.036 : 0.05, rings: 5, sides: 44, bow: -0.35 });
    const ribs = [0.12, 0.23, 0.34].map((wide, i) => [cord([[-side * (0.06 - i * 0.05), -wide + 0.02, 0.038], [-side * (-0.05 - i * 0.03), -wide - 0.02, 0.036], [-side * (-0.13 - i * 0.012), -wide - 0.05, 0.026]], 0.0045, { segments: 8, sides: 4 }), own.cream]);
    const tip = limb(bone, shape, [-0.16, -0.44], [own.dark, own.light], 26, ribs);
    return { side, root: bone, tip, rest: bone.quaternion.clone() };
  });
  yield;

  const fins = [-1, 1].map((side) => {
    const { at } = body.at(side * 1.42, 0.16, -0.03);
    const bone = joint(head, [at[0], at[1] - NECK, at[2]]);
    lay(bone, [side * 0.78, -0.62, 0.3], [side * 0.3, 0.1, -1]);
    const shape = pillow(FIN.map(([x, y]) => [-side * x, y * (isBig ? 1 : 0.86)]), { thick: isBig ? 0.036 : 0.05, rings: 5, sides: 40 });
    const tip = limb(bone, shape, [-0.12, -0.38], [own.dark, own.belly[1][0] === 'stripe' ? own.light : ['#fff1e2', ['felt']]], 22, [
      ...(isBig ? [[ball(0.016, 10, 8), '#e79a5b', [0, -0.045, 0.034], [], [1, 1, 0.5], ['metal']]] : []),
    ]);
    return { side, root: bone, tip, rest: bone.quaternion.clone() };
  });

  const lips = [-1, 1].map((side) => cord([tip, 1.0, 0.9, 0.76, 0.6, 0.48, 0.42, 0.385].map((y, i) => body.at(side * (edgeAt(y) + (i > 5 ? (i - 5) * 0.075 : i ? 0.012 : 0)), y, 0.007).at), 0.0085, { segments: 34, sides: 6 }));
  const eyeAt = body.at(1.86, 0.53, 0).at;
  const eyeline = [0, eyeAt[1] - NECK, eyeAt[2]];
  const look = (side, pieces) => {
    const seat = sewn(body, { side, turn: 1.86, y: 0.53 }).seat(0, 0, 0.002);
    return placed(placed(pieces, ...seat), [0, -eyeAt[1], -eyeAt[2]]);
  };
  const big = isBig ? 1 : 1.42;
  dress(head, placed([
    ...lips.map((shape) => [shape, '#3a2a5c']),
    [under(0.38, tip, 0.007, true), '#c93f70'],
  ], [0, -NECK, 0]));
  const eyes = dress(joint(head, eyeline), [-1, 1].flatMap((side) => look(side, [
    [ball(0.066 * big, 20, 14), own.cream, [0, 0, 0], [], [1, 1.08, 0.26]],
    [ball(0.056 * big, 20, 14), '#231a3d', [side * 0.004, -0.002, 0.01], [], [0.98, 1.1, 0.34], ['shiny']],
    [ball(0.019 * big, 10, 8), '#ffffff', [-0.016 * big, 0.024 * big, 0.029 * big], [], [1, 1, 0.4]],
    [ball(0.009 * big, 8, 6), '#ffffff', [0.018 * big, -0.02 * big, 0.029 * big], [], [1, 1, 0.4]],
    ...(own.lash ? [-0.5, 0, 0.5].map((lean) => [cord([[lean * 0.05, 0.062, 0.012], [lean * 0.1, 0.094, 0.028], [lean * 0.17, 0.116, 0.036]].map((spot) => spot.map((value) => value * big)), 0.0055 * big, { segments: 5, sides: 5 }), '#4a2a4e']) : [
      [cord([[-0.074, 0.03, 0.012], [-0.04, 0.071, 0.024], [0.012, 0.08, 0.026], [0.066, 0.05, 0.016]], 0.0105, { segments: 14, sides: 6 }), own.dark[0]],
    ]),
  ])));
  const glad = dress(joint(head, eyeline), [-1, 1].flatMap((side) => look(side, [
    [cord([[-0.056, -0.018, 0.012], [-0.032, 0.026, 0.018], [0, 0.04, 0.02], [0.032, 0.026, 0.018], [0.056, -0.018, 0.012]].map((spot) => spot.map((value) => value * big)), 0.0105 * big, { segments: 16, sides: 6 }), '#2b1f49'],
  ])));
  const cheeks = [-1, 1].flatMap((side) => {
    const [at, turn] = sewn(body, { side, turn: 1.63, y: 0.33 }).seat(0, 0, 0.002);
    return placed([[ball(0.056 * big, 14, 8), isBig ? '#ff9fc0' : '#ff6f9f', [0, 0, 0], [], [1.12, 0.74, 0.16]]], at, turn);
  });
  dress(head, placed(cheeks, [0, -NECK, 0]));

  const hinge = body.at(edgeAt(0.4), 0.4, 0).at;
  const jaw = joint(head, [0, hinge[1] - NECK, hinge[2]]);
  const lowered = (pieces) => placed(pieces, [0, -hinge[1], -hinge[2]]);
  const lining = under(0.4, tip, 0.008, true);
  const { array } = lining.index;
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]];
  lining.computeVertexNormals();
  dress(jaw, lowered([
    cloth(own.belly, under(0.36, tip, 0.016)),
    [lining, '#e8628f'],
    [ball(0.16, 16, 10), '#ff8fae', [0, 0.66, 0.24], [0.12, 0, 0], [0.9, 1.4, 0.3]],
  ]));
  yield;

  const skin = rig.sew();
  const lie = new THREE.Group();
  lie.quaternion.setFromRotationMatrix(basis.makeBasis(ax.set(0, 0, -1), ay.set(1, 0, 0), az.set(0, -1, 0)));
  lie.scale.setScalar(own.size);
  lie.add(rig.root);
  const root = new THREE.Group();
  root.rotation.order = 'YZX';
  root.add(lie);
  const vent = new THREE.Object3D();
  vent.position.set(hole[0], hole[1] - NECK, hole[2] - 0.02);
  head.add(vent);
  return { root, skin, middle, head, waist, tail, fluke, flukes, fins, jaw, eyes, glad, vent, size: own.size };
}

const roll = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 0, 1);
const OUT = new THREE.Vector3(1, 0, 0);
const WAY = new THREE.Vector3(0, 1, 0);

export function poseWhale(own, { arch = 0, sway = 0, beat = 0, turn = 0, nod = 0, open = 0, joy = 0, blink = 0, fold = [0, 0], lift = [0, 0], flap = 0 } = {}) {
  own.head.rotation.set(arch * 0.5 + nod, 0, turn - sway * 0.4);
  own.middle.rotation.set(0, 0, sway * 0.2);
  own.waist.rotation.set(-arch * 0.45 + beat * 0.35, 0, -sway * 0.5);
  own.tail.rotation.set(-arch * 0.6 + beat * 0.7, 0, -sway * 0.7);
  own.fluke.rotation.set(-arch * 0.5 + beat, 0, -sway * 0.5);
  own.flukes.forEach(({ root, tip, rest }) => {
    root.quaternion.copy(rest).multiply(roll.setFromAxisAngle(OUT, flap * 0.5 - beat * 0.35));
    tip.rotation.x = flap * 0.7 - beat * 0.8;
  });
  own.fins.forEach(({ side, root, tip, rest }, i) => {
    root.quaternion.copy(rest).multiply(roll.setFromAxisAngle(OUT, lift[i])).multiply(roll.setFromAxisAngle(UP, side * fold[i]));
    if (fold[i]) root.quaternion.multiply(roll.setFromAxisAngle(WAY, side * fold[i] * 0.3));
    tip.rotation.x = lift[i] * 0.4;
  });
  own.jaw.rotation.x = open;
  const shut = Math.max(0.001, 1 - blink);
  const isGlad = joy > 0.5;
  own.eyes.scale.set(1, 1, isGlad ? 0.001 : shut);
  if (isGlad) own.eyes.scale.setScalar(0.001);
  own.glad.scale.setScalar(isGlad ? 1 : 0.001);
}
