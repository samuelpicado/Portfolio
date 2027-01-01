import {
  ball, joined, lathe, rounded, slab, THREE,
} from '../base/table-set.js';
import { FLEET } from './rules-fleet.js';

const STATIONS = 46;
const LIP = 0.045;
const mix = (from, to, part) => from + (to - from) * part;
const ease = (from, to, value) => {
  const part = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return part * part * (3 - 2 * part);
};
const both = (make) => [-1, 1].flatMap((side) => make(side));
const row = (count, make) => Array.from({ length: count }, (_, i) => make(i)).flat();

const box = (long, wide, tall, [x, y, z], lean = 0) => [new THREE.BoxGeometry(long, wide, tall).rotateZ(lean), [x, y, z + tall / 2]];
const block = (long, wide, tall, [x, y, z], radius = 0.06, bevel = 0.018) => [slab(rounded(long, wide, Math.min(radius, long / 2 - 0.002, wide / 2 - 0.002)), tall - bevel * 2, bevel, { segments: 3, curve: 9 }), [x, y, z + tall / 2]];
const post = (radius, tall, [x, y, z], top = radius, segments = 22) => [lathe([[0, 0], [radius, 0], [top, tall], [0, tall]], { segments, bevel: 0.006 }), [x, y, z]];
const rod = (from, to, radius, sides = 7) => {
  const [start, end] = [from, to].map((point) => new THREE.Vector3(...point));
  const way = end.clone().sub(start);
  const geometry = new THREE.CylinderGeometry(radius, radius, way.length(), sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return [geometry, start.add(end).multiplyScalar(0.5).toArray()];
};
const line = (points, radius, segments = 30) => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), segments, radius, 6), [0, 0, 0]];
const loop = (radius, thick, at, lean = 0) => [new THREE.TorusGeometry(radius, thick, 9, 40).rotateY(lean), at];
const heart = (kit, size, flat, at, turn = -Math.PI / 2) => [kit.heartShape(size, flat).rotateZ(turn), at];

function outline(long, wide, nose = wide * 0.95) {
  const [a, b] = [long / 2, wide / 2];
  const round = Math.min(0.15, wide * 0.3);
  const shape = new THREE.Shape();
  shape.moveTo(-a + round, -b);
  shape.lineTo(a - nose, -b);
  shape.quadraticCurveTo(a - nose * 0.32, -b * 0.92, a, 0);
  shape.quadraticCurveTo(a - nose * 0.32, b * 0.92, a - nose, b);
  shape.lineTo(-a + round, b);
  shape.quadraticCurveTo(-a, b, -a, b - round);
  shape.lineTo(-a, -b + round);
  shape.quadraticCurveTo(-a, -b, -a + round, -b);
  return shape;
}

function trimmed(points, radius) {
  const shape = new THREE.Shape();
  points.forEach((point, i) => {
    const [before, after] = [points.at(i - 1), points[(i + 1) % points.length]];
    const cut = (other) => {
      const length = Math.hypot(other[0] - point[0], other[1] - point[1]);
      const part = Math.min(0.5, radius / length);
      return [mix(point[0], other[0], part), mix(point[1], other[1], part)];
    };
    shape[i ? 'lineTo' : 'moveTo'](...cut(before));
    shape.quadraticCurveTo(...point, ...cut(after));
  });
  shape.closePath();
  return shape;
}

function sheetOf(rows) {
  const wide = rows[0].length;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(rows.length * wide * 2), 2));
  const faces = [];
  for (let i = 0; i < rows.length - 1; i += 1) {
    for (let k = 0; k < wide - 1; k += 1) {
      const at = i * wide + k;
      faces.push(at, at + wide, at + 1, at + 1, at + wide, at + wide + 1);
    }
  }
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function lace(points) {
  const many = points.length;
  let along = 0;
  const [spots, uvs, faces] = [[], [], []];
  for (let i = 0; i <= many; i += 1) {
    const [before, now, after] = [-1, 0, 1].map((step) => points[(i + step + many) % many]);
    const [x, y] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(x, y) || 1;
    if (i) along += Math.hypot(now[0] - points[i - 1][0], now[1] - points[i - 1][1]);
    [[-0.07, 0], [0.17, 1]].forEach(([out, part]) => {
      spots.push(now[0] + (y / length) * out, now[1] - (x / length) * out, 0);
      uvs.push(along, part);
    });
    if (i) faces.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return [[geometry, [0, 0, 0]]];
}

function shell({
  long, wide, tall, sheer = 0.16, flare = 0.78, nose = 0.34, tail = 0.045, blunt = 0.86, rake = 0.16,
}) {
  const beam = (u) => {
    const back = u < tail ? blunt * Math.sqrt(1 - (1 - u / tail) ** 2) : mix(blunt, 1, ease(tail, 0.36, u));
    return back * (u > 1 - nose ? 1 - ((u - 1 + nose) / nose) ** 2.15 : 1);
  };
  const high = (u) => tall * (1 + sheer * ease(0.45, 1, u) ** 1.4 + sheer * 0.22 * ease(0.24, 0, u));
  const spot = (u, t, side, out = 0) => {
    const lean = mix(flare * (1 - 0.34 * ease(0.55, 1, u)), 1, t ** 0.85);
    return [
      (u - 0.5) * long - rake * (1 - t) * ease(0.62, 1, u) + 0.05 * (1 - t) * ease(0.2, 0, u),
      side * Math.max(0, beam(u) * (wide / 2) * lean + out),
      mix(-0.1, high(u), t),
    ];
  };
  const steps = (from = 0, to = 1, count = STATIONS) => Array.from({ length: count + 1 }, (_, i) => mix(from, to, 0.5 - 0.5 * Math.cos((Math.PI * i) / count)));
  const inner = (u, side, inset, drop) => {
    const [x, y, z] = spot(u, 1, side, -inset);
    return [x - ease(0.9, 1, u) * inset * 1.6 + ease(0.05, 0, u) * inset, y, z - drop];
  };
  const half = (u, side) => [
    [spot(u, 0, side)[0], 0, -0.16], spot(u, 0, side), spot(u, 0.22, side), spot(u, 0.48, side), spot(u, 0.74, side), spot(u, 0.93, side), spot(u, 0.985, side, 0.004), inner(u, side, 0.004, -0.006), inner(u, side, 0.024, -0.006), inner(u, side, 0.03, 0.002), inner(u, side, 0.032, LIP + 0.01),
  ];
  return {
    body: [sheetOf(steps().map((u) => [...half(u, 1).reverse(), ...half(u, -1).slice(1)])), [0, 0, 0]],
    deck: (from = 0, to = 1, drop = LIP) => [sheetOf(steps(from, to).map((u) => {
      const [x, y, z] = inner(u, 1, 0.028, drop);
      return [[x, -y, z], [x, 0, z + 0.006], [x, y, z]];
    })), [0, 0, 0]],
    band: (from, to, out = 0.007, start = 0, end = 1) => both((side) => [[sheetOf(steps(start, end).map((u) => {
      const edge = [spot(u, from, side, 0), spot(u, from, side, out), spot(u, to, side, out), spot(u, to, side, 0)];
      return side > 0 ? edge.reverse() : edge;
    })), [0, 0, 0]]]),
    rail: (from, to, tall_, many, radius = 0.0085) => both((side) => {
      const at = (u, up) => {
        const [x, y, z] = inner(u, side, 0.014, 0);
        return [x, y, z + up];
      };
      const us = Array.from({ length: many + 1 }, (_, i) => mix(from, to, i / many));
      return [line(us.map((u) => at(u, tall_)), radius), ...us.map((u) => rod(at(u, -0.01), at(u, tall_), radius * 0.9, 5))];
    }),
    foam() {
      const us = steps(0, 1, 40);
      const edge = (u, side) => spot(u, 0.1 / (high(u) + 0.1), side).slice(0, 2);
      return lace([...us.map((u) => edge(u, -1)), ...us.slice(1, -1).reverse().map((u) => edge(u, 1))]);
    },
    onDeck: (u) => high(u) - LIP,
    side: (u, t, side, out = 0) => spot(u, t, side, out),
    xOf: (u) => (u - 0.5) * long,
  };
}

const lens = (hull, u, t, side, size, out = 0.004) => {
  const [x, y, z] = hull.side(u, t, side, out);
  return [new THREE.CylinderGeometry(size, size, 0.014, 16), [x, y, z]];
};

function plane(kit, x, y, z, turn) {
  const place = (geometry, at = [0, 0, 0]) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return [geometry.rotateZ(turn), [x + at[0] * c - at[1] * s, y + at[0] * s + at[1] * c, z + at[2]]];
  };
  return {
    trim: [
      place(kit.heartShape(0.25, 0.3).rotateZ(-Math.PI / 2), [-0.02, 0, 0.035]), place(new THREE.CapsuleGeometry(0.021, 0.2, 6, 12).rotateZ(-Math.PI / 2), [0.035, 0, 0.055]),
      ...[-1, 1].map((side) => place(new THREE.BoxGeometry(0.05, 0.007, 0.05), [-0.1, side * 0.03, 0.08])),
    ],
    glow: [place(new THREE.SphereGeometry(0.019, 12, 8).scale(1.7, 0.9, 0.8), [0.085, 0, 0.074])],
  };
}

function turret(x, z, way, { size = 1, guns = 3 } = {}) {
  const house = trimmed([[-0.17, -0.11], [-0.13, -0.15], [0.07, -0.15], [0.17, -0.08], [0.17, 0.08], [0.07, 0.15], [-0.13, 0.15], [-0.17, 0.11]].map(([a, b]) => [a * way * size, b * size]), 0.03);
  const barrels = row(guns, (i) => {
    const y = (i - (guns - 1) / 2) * 0.068 * size;
    const [from, to] = [[x + way * 0.13 * size, y, z + 0.1 * size], [x + way * 0.46 * size, y, z + 0.135 * size]];
    const tip = [mix(from[0], to[0], 0.9), y, mix(from[2], to[2], 0.9)];
    return [rod(from, to, 0.0155 * size, 12), rod(tip, to, 0.021 * size, 12), rod(from, [mix(from[0], to[0], 0.28), y, mix(from[2], to[2], 0.28)], 0.0225 * size, 12)];
  });
  return {
    light: [post(0.155 * size, 0.04, [x, 0, z - 0.012])],
    main: [[slab(house, 0.1 * size, 0.022 * size, { segments: 4, curve: 6 }), [x, 0, z + 0.102 * size]]],
    trim: [...barrels, box(0.03 * size, 0.34 * size, 0.026 * size, [x - way * 0.09 * size, 0, z + 0.155 * size])],
    dark: [post(0.03 * size, 0.018, [x - way * 0.02, 0.06 * size, z + 0.172 * size])],
  };
}

const boat = (x, y, z, size = 1) => [new THREE.CapsuleGeometry(0.034 * size, 0.13 * size, 6, 14).rotateZ(Math.PI / 2).scale(1, 1, 0.8), [x, y, z]];
const funnel = (x, z, { wide = 0.1, tall = 0.26, lean = 0.12 } = {}) => {
  const place = (geometry, up) => [geometry.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -lean, 0)).scale(1.24, 1, 1), [x, 0, z + up]];
  return {
    stack: [place(lathe([[0, 0], [wide, 0], [wide * 0.92, tall], [wide * 0.72, tall], [wide * 0.7, tall - 0.05], [0, tall - 0.05]], { segments: 34, bevel: 0.01 }), 0)],
    cap: [place(lathe([[wide * 0.9, tall - 0.075], [wide * 1.02, tall - 0.07], [wide * 1.0, tall - 0.025], [wide * 0.88, tall - 0.02]], { segments: 34, bevel: 0.006 }), 0)],
    mouth: [place(lathe([[0, tall - 0.046], [wide * 0.7, tall - 0.046], [wide * 0.7, tall - 0.04], [0, tall - 0.04]], { segments: 26, bevel: 0 }), 0)],
  };
};
const gather = (...some) => {
  const all = {};
  some.forEach((parts) => Object.entries(parts).forEach(([name, pieces]) => { all[name] = [...(all[name] ?? []), ...pieces]; }));
  return all;
};

const MODELS = [
  (kit) => {
    const hull = shell({
      long: 4.62, wide: 0.72, tall: 0.31, sheer: 0.06, nose: 0.2, blunt: 0.92, rake: 0.3, flare: 0.84,
    });
    const top = 0.385;
    const ink = top + 0.001;
    const field = trimmed([[-2.34, -0.34], [-2.02, -0.45], [0.34, -0.45], [1.02, -0.34], [2.02, -0.32], [2.35, -0.22], [2.35, 0.24], [2.0, 0.36], [1.62, 0.38], [1.5, 0.45], [0.18, 0.45], [0.02, 0.38], [-2.34, 0.36]], 0.09);
    const lean = 0.055;
    const along = (x, y) => [x, y + (x + 0.9) * -lean, ink];
    const fliers = [[1.36, 0.26, -0.5], [0.0, 0.25, -0.62], [-0.3, 0.24, -0.62], [-0.6, 0.23, -0.62], [1.62, -0.12, 0.02], [-1.3, -0.07, -lean]].map(([x, y, turn]) => plane(kit, x, y, top, turn));
    const lift = (x, y, long, wide) => {
      const edge = rounded(long, wide, 0.03);
      edge.holes.push(rounded(long - 0.045, wide - 0.045, 0.015, THREE.Path));
      return [new THREE.ExtrudeGeometry(edge, { depth: 0.004, bevelEnabled: false, curveSegments: 4 }), [x, y, top - 0.001]];
    };
    return gather(...fliers, {
      foam: hull.foam(),
      main: [hull.body, block(0.5, 0.15, 0.13, [0.78, 0.335, top + 0.2], 0.04), heart(kit, 0.27, 0.05, [2.07, 0.01, top + 0.003]), ...both((side) => row(3, (i) => [block(0.34, 0.08, 0.05, [-1.5 + i * 1.3, side * 0.37, 0.24], 0.03)]))],
      deck: [[slab(field, 0.035, 0.012, { segments: 2, curve: 7 }), [0, 0, top - 0.0295]]],
      light: [
        block(0.78, 0.17, 0.2, [0.76, 0.335, top], 0.045), block(0.3, 0.13, 0.08, [0.84, 0.335, top + 0.33], 0.035),
        ...row(9, (i) => [box(0.17, 0.02, 0.004, along(-2.02 + i * 0.33, -0.07), -lean)]), ...[-0.3, 0.15].map((y) => box(2.94, 0.014, 0.004, along(-0.84, y), -lean)),
        ...[-0.2, 0.03].map((y) => box(0.96, 0.012, 0.004, [1.5, y, ink])), lift(-1.25, 0.25, 0.3, 0.18), lift(1.72, 0.25, 0.26, 0.16),
      ],
      trim: [
        ...hull.band(0.3, 0.4), ...row(3, (i) => [box(0.012, 0.4, 0.01, along(-1.9 + i * 0.16, -0.07), -lean)]), rod([0.68, 0.335, top + 0.33], [0.66, 0.335, top + 0.64], 0.013), rod([0.67, 0.25, top + 0.52], [0.67, 0.42, top + 0.52], 0.009),
        [new THREE.BoxGeometry(0.03, 0.17, 0.05).rotateZ(0.5), [0.66, 0.335, top + 0.62]], loop(0.05, 0.012, [0.95, 0.335, top + 0.47], Math.PI / 2 - 0.5), post(0.02, 0.05, [0.95, 0.335, top + 0.4]),
        ...both((side) => row(3, (i) => [rod([-1.5 + i * 1.3, side * 0.37, 0.3], [-1.38 + i * 1.3, side * 0.41, 0.35], 0.01)])),
      ],
      dark: [post(0.045, 0.1, [0.5, 0.335, top + 0.19], 0.038), ...both((side) => row(6, (i) => [box(0.3, 0.02, 0.07, [-1.85 + i * 0.66, side * 0.336, 0.13])]))],
      glow: [box(0.43, 0.01, 0.032, [0.8, 0.256, top + 0.245]), box(0.01, 0.12, 0.034, [1.033, 0.335, top + 0.245]), box(0.25, 0.01, 0.026, [0.84, 0.267, top + 0.358]), ...row(5, (i) => [box(0.07, 0.008, 0.026, [0.5 + i * 0.13, 0.247, top + 0.1])]), ...both((side) => row(6, (i) => [box(0.24, 0.022, 0.018, [-1.85 + i * 0.66, side * 0.337, 0.165])]))],
    });
  },

  (kit) => {
    const hull = shell({
      long: 3.72, wide: 0.8, tall: 0.27, sheer: 0.34, nose: 0.44, blunt: 0.7, rake: 0.2,
    });
    const floor = hull.onDeck(0.5);
    const guns = [turret(1.13, hull.onDeck(0.8) + 0.008, 1), turret(0.72, floor + 0.13, 1), turret(-1.26, floor + 0.008, -1)];
    const stacks = [funnel(-0.2, floor + 0.24, { tall: 0.25 }), funnel(-0.52, floor + 0.2, { wide: 0.09, tall: 0.22 })];
    return gather(...guns, ...stacks.map(({ stack, cap, mouth }) => ({ main: stack, trim: cap, dark: mouth })), {
      foam: hull.foam(),
      main: [hull.body, block(0.27, 0.27, 0.07, [0.22, 0, floor + 0.38], 0.05), heart(kit, 0.17, 0.5, [-1.72, 0, floor + 0.28], 0)],
      deck: [hull.deck()],
      light: [
        block(1.52, 0.46, 0.12, [-0.12, 0, floor - 0.01], 0.09), block(0.34, 0.33, 0.13, [0.7, 0, floor - 0.01], 0.1), block(0.9, 0.34, 0.11, [-0.16, 0, floor + 0.1], 0.06), block(0.3, 0.3, 0.2, [0.2, 0, floor + 0.19], 0.06), block(0.16, 0.46, 0.035, [0.24, 0, floor + 0.28], 0.03),
        ...both((side) => row(2, (i) => [boat(-0.66 + i * 0.3, side * 0.2, floor + 0.15, 0.9)])),
      ],
      trim: [
        ...hull.band(0.34, 0.44), ...hull.rail(0.03, 0.965, 0.065, 17), rod([0.13, 0, floor + 0.42], [0.1, 0, floor + 0.82], 0.014), rod([0.0, 0.07, floor + 0.3], [0.11, 0, floor + 0.66], 0.01), rod([0.0, -0.07, floor + 0.3], [0.11, 0, floor + 0.66], 0.01), rod([0.105, -0.14, floor + 0.68], [0.105, 0.14, floor + 0.68], 0.009),
        [new THREE.BoxGeometry(0.02, 0.2, 0.06).rotateZ(0.35), [0.1, 0, floor + 0.79]], loop(0.05, 0.012, [0.3, 0, floor + 0.5], Math.PI / 2 - 0.6), rod([0.3, 0, floor + 0.43], [0.3, 0, floor + 0.5], 0.012),
        rod([-1.78, 0, floor - 0.02], [-1.78, 0, floor + 0.34], 0.009), ...both((side) => [rod([1.36, side * 0.04, hull.onDeck(0.87) + 0.01], [1.6, side * 0.045, hull.onDeck(0.94) + 0.012], 0.009), post(0.03, 0.04, [1.34, side * 0.045, hull.onDeck(0.865)])]),
        ...both((side) => row(2, (i) => [rod([-0.06 + i * 0.38, side * 0.25, floor + 0.15], [0.07 + i * 0.38, side * 0.31, floor + 0.17], 0.011)])),
      ],
      dark: [...both((side) => [lens(hull, 0.9, 0.62, side, 0.026)]), post(0.035, 0.05, [-0.85, 0, floor], 0.03), ...both((side) => [box(0.1, 0.06, 0.05, [-0.9, side * 0.16, floor])])],
      glow: [box(0.012, 0.22, 0.034, [0.352, 0, floor + 0.325]), ...both((side) => [box(0.22, 0.012, 0.034, [0.2, side * 0.151, floor + 0.325])]), ...both((side) => row(6, (i) => [lens(hull, 0.2 + i * 0.1, 0.72, side, 0.017)])), ...both((side) => row(5, (i) => [box(0.055, 0.01, 0.028, [-0.5 + i * 0.13, side * 0.171, floor + 0.14])]))],
    }, { light: both((side) => row(2, (i) => [[new THREE.SphereGeometry(0.055, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), [-0.1 + i * 0.38, side * 0.235, floor + 0.11]]])) });
  },

  (kit) => {
    const hull = shell({
      long: 2.76, wide: 0.82, tall: 0.25, sheer: 0.34, nose: 0.46, blunt: 0.82, rake: 0.2, flare: 0.84,
    });
    const floor = hull.onDeck(0.45);
    const tier = (long, wide, tall, x, z) => [slab(outline(long, wide, wide * 0.72), tall - 0.024, 0.012, { segments: 3, curve: 14 }), [x, 0, z + tall / 2]];
    const { stack, cap, mouth } = funnel(-0.36, floor + 0.35, { wide: 0.105, tall: 0.24, lean: 0.3 });
    const pane = (many, from, step, y, z, size) => both((side) => row(many, (i) => [box(size, 0.01, 0.044, [from + i * step, side * y, z])]));
    return gather({ main: stack, trim: cap, dark: mouth }, {
      foam: hull.foam(),
      main: [hull.body, ...both((side) => row(5, (i) => [boat(-0.78 + i * 0.27, side * 0.318, floor + 0.155)])), heart(kit, 0.2, 0.06, [1.02, 0, hull.onDeck(0.87) + 0.004]), ...both((side) => row(3, (i) => [box(0.1, 0.035, 0.014, [0.02 + i * 0.15, side * 0.13, floor + 0.352])]))],
      deck: [hull.deck(), tier(1.5, 0.45, 0.012, -0.2, floor + 0.342), tier(1.98, 0.63, 0.012, -0.14, floor + 0.118)],
      light: [
        tier(2.04, 0.68, 0.12, -0.14, floor), tier(1.8, 0.56, 0.115, -0.17, floor + 0.12), tier(1.56, 0.5, 0.11, -0.2, floor + 0.235), block(0.24, 0.28, 0.06, [0.33, 0, floor + 0.345], 0.05),
        ...row(4, (i) => [box(0.1, 0.035, 0.014, [-0.84 + Math.floor(i / 2) * 0.3, (i % 2 ? 1 : -1) * 0.17, floor + 0.352])]),
      ],
      trim: [
        ...hull.band(0.3, 0.42), ...hull.rail(0.72, 0.965, 0.06, 7), loop(0.11, 0.014, [-0.69, 0, floor + 0.356]), rod([0.36, 0, floor + 0.4], [0.34, 0, floor + 0.6], 0.011), rod([0.345, -0.08, floor + 0.53], [0.345, 0.08, floor + 0.53], 0.008), [new THREE.SphereGeometry(0.03, 16, 12), [0.27, 0.07, floor + 0.425]], [new THREE.SphereGeometry(0.03, 16, 12), [0.27, -0.07, floor + 0.425]],
        ...both((side) => row(5, (i) => [rod([-0.78 + i * 0.27, side * 0.27, floor + 0.2], [-0.78 + i * 0.27, side * 0.325, floor + 0.195], 0.007)])),
      ],
      dark: both((side) => [lens(hull, 0.9, 0.62, side, 0.024)]),
      glow: [...pane(13, -0.98, 0.123, 0.338, floor + 0.035, 0.078), ...pane(11, -0.9, 0.125, 0.278, floor + 0.155, 0.08), ...pane(9, -0.8, 0.13, 0.248, floor + 0.265, 0.085), ...both((side) => row(12, (i) => [lens(hull, 0.13 + i * 0.058, 0.72, side, 0.016)])), post(0.104, 0.012, [-0.69, 0, floor + 0.345]), box(0.01, 0.2, 0.026, [0.452, 0, floor + 0.362])],
    });
  },

  (kit) => {
    const level = 0.1;
    const profile = [[0, -1.34], [0.03, -1.3], [0.075, -1.18], [0.15, -0.94], [0.21, -0.7], [0.25, -0.4], [0.262, 0], [0.262, 0.62], [0.255, 0.86], [0.225, 1.08], [0.17, 1.22], [0.09, 1.31], [0, 1.335]];
    const curve = new THREE.SplineCurve(profile.map(([radius, x]) => new THREE.Vector2(radius, x)));
    const wideAt = (x) => profile.reduce((found, [radius, at], i) => (i && profile[i - 1][1] <= x && at >= x ? mix(profile[i - 1][0], radius, (x - profile[i - 1][1]) / (at - profile[i - 1][1])) : found), 0);
    const turn = (geometry) => geometry.rotateZ(-Math.PI / 2);
    const body = turn(new THREE.LatheGeometry(curve.getPoints(60).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y)), 48));
    const belt = (x, thick = 0.011) => [new THREE.TorusGeometry(wideAt(x) + 0.001, thick, 8, 52).rotateY(Math.PI / 2), [x, 0, level]];
    const fin = (root, tip, tall) => slab(trimmed([[-root, 0], [root * 0.7, 0], [tip * 0.1, tall], [-root * 0.9, tall]], 0.03), 0.018, 0.008, { segments: 2, curve: 5 });
    const sail = new THREE.Shape();
    sail.moveTo(-0.3, 0);
    sail.quadraticCurveTo(-0.1, -0.13, 0.14, -0.115);
    sail.quadraticCurveTo(0.3, -0.1, 0.3, 0);
    sail.quadraticCurveTo(0.3, 0.1, 0.14, 0.115);
    sail.quadraticCurveTo(-0.1, 0.13, -0.3, 0);
    const roof = level + 0.55;
    const float = Array.from({ length: 41 }, (_, i) => -1.3 + 2.62 * (0.5 - 0.5 * Math.cos((Math.PI * i) / 40)));
    const edge = (x, side) => [x, side * Math.sqrt(Math.max(0, wideAt(x) ** 2 - level ** 2))];
    return {
      foam: lace([...float.map((x) => edge(x, -1)), ...float.slice(1, -1).reverse().map((x) => edge(x, 1))]),
      main: [
        [body, [0, 0, level]], [slab(sail, 0.24, 0.03, { segments: 4, curve: 14 }), [0.3, 0, level + 0.4]],
        ...both((side) => [[fin(0.1, 0.1, 0.3).rotateX(side > 0 ? 0 : Math.PI), [-1.14, side * 0.06, level]], [fin(0.07, 0.07, 0.17).rotateX(side > 0 ? 0 : Math.PI), [0.36, side * 0.08, level + 0.41]]]),
        [fin(0.1, 0.1, 0.26).rotateX(Math.PI / 2), [-1.16, 0, level + 0.06]],
      ],
      deck: [[slab(rounded(1.72, 0.17, 0.08), 0.02, 0.012, { segments: 3, curve: 10 }), [0.06, 0, level + 0.262]]],
      light: [heart(kit, 0.15, 0.4, [0.36, 0, roof + 0.005]), ...both((side) => [[slab(rounded(0.5, 0.035, 0.017), 0.006, 0.004, { segments: 1, curve: 6 }).rotateX(Math.PI / 2), [0.28, side * 0.139, level + 0.36]]])],
      trim: [
        ...[-0.72, 0.66, 0.98].map((x) => belt(x)), post(0.017, 0.27, [0.2, 0, roof - 0.01]), rod([0.19, 0, roof + 0.245], [0.27, 0, roof + 0.245], 0.019, 12), post(0.011, 0.19, [0.12, 0.03, roof - 0.01]), post(0.05, 0.022, [-0.52, 0, level + 0.27]), post(0.05, 0.022, [0.78, 0, level + 0.272]), ...both((side) => row(5, (i) => {
          const x = -0.36 + i * 0.24;
          const lift = 0.5;
          return [[new THREE.TorusGeometry(0.037, 0.01, 7, 22).rotateX(-side * (Math.PI / 2 - lift)), [x, side * Math.cos(lift) * wideAt(x), level + Math.sin(lift) * wideAt(x)]]];
        })),
        ...row(5, (i) => {
          const blade = new THREE.SphereGeometry(0.075, 12, 8).scale(0.16, 0.52, 1).rotateZ(0.6).translate(0, 0, 0.085).rotateX((i * Math.PI * 2) / 5);
          return [[blade, [-1.35, 0, level]]];
        }),
        rod([0.72, 0, level + 0.28], [0.56, 0, level + 0.45], 0.006, 5), rod([-1.02, 0, level + 0.26], [0.02, 0, level + 0.47], 0.006, 5),
      ],
      dark: [[ball(0.04, [0, 0, 0], 16), [-1.35, 0, level]], ...both((side) => [[new THREE.SphereGeometry(0.03, 14, 10).scale(0.5, 1, 1), [1.235, side * 0.1, level + 0.07]]])],
      glow: [...both((side) => row(5, (i) => {
        const x = -0.36 + i * 0.24;
        return [[ball(0.029, [0, 0, 0], 14), [x, side * Math.cos(0.5) * (wideAt(x) - 0.006), level + Math.sin(0.5) * (wideAt(x) - 0.006)]]];
      })), [new THREE.SphereGeometry(0.03, 14, 10).scale(0.5, 1.5, 0.7), [0.612, 0, level + 0.47]]],
    };
  },

  (kit) => {
    const hull = shell({
      long: 1.72, wide: 0.7, tall: 0.24, sheer: 0.36, nose: 0.66, blunt: 0.86, rake: 0.22, tail: 0.06, flare: 0.74,
    });
    const floor = hull.onDeck(0.3);
    const glass = new THREE.CylinderGeometry(0.235, 0.29, 0.17, 30, 1, true, -1.2, 2.4).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(0.72, 1, 1);
    const seat = (x, y, wide) => [block(0.15, wide, 0.08, [x, y, floor - 0.04], 0.035), block(0.05, wide, 0.17, [x - 0.085, y, floor - 0.03], 0.022)];
    const motor = (y) => ({
      main: [block(0.15, 0.13, 0.15, [-0.89, y, floor + 0.02], 0.05, 0.026)], dark: [block(0.07, 0.07, 0.2, [-0.88, y, floor - 0.15], 0.03)], trim: [box(0.12, 0.134, 0.012, [-0.89, y, floor + 0.07])],
    });
    return gather(motor(-0.11), motor(0.11), {
      foam: hull.foam(),
      main: [hull.body, heart(kit, 0.25, 0.28, [-0.69, 0.22, floor + 0.44], 0), ...seat(0.08, -0.13, 0.17), ...seat(0.08, 0.13, 0.17)],
      deck: [hull.deck(0.5, 1, 0.012), [slab(outline(0.9, 0.5, 0.42), 0.026, 0.012, { segments: 2, curve: 12 }), [0.35, 0, hull.onDeck(0.6) + 0.03]]],
      light: [hull.deck(0.01, 0.52, 0.075), ...seat(-0.36, 0, 0.46), block(0.1, 0.44, 0.1, [0.26, 0, floor - 0.02], 0.03)],
      trim: [
        ...hull.band(0.42, 0.54), ...hull.rail(0.66, 0.965, 0.07, 5), rod([-0.69, 0.22, floor - 0.06], [-0.69, 0.22, floor + 0.56], 0.01), loop(0.05, 0.011, [0.17, 0.13, floor + 0.1], Math.PI / 2 - 0.5),
        line([-1.2, -0.6, 0, 0.6, 1.2].map((angle) => [0.27 + Math.cos(angle) * 0.17, Math.sin(angle) * 0.236, floor + 0.2]), 0.01), ...both((side) => [post(0.02, 0.03, [-0.66, side * 0.29, floor + 0.03]), post(0.018, 0.03, [0.66, side * 0.07, hull.onDeck(0.88) + 0.03])]),
      ],
      dark: [box(0.02, 0.3, 0.04, [0.215, 0, floor + 0.05]), ...both((side) => [lens(hull, 0.75, 0.74, side, 0.02)])],
      glow: [[glass, [0.27, 0, floor + 0.115]]],
    });
  },
];

export const PERCHES = [
  [-2, -1, 0, 1, 2].map((x) => [x, 0.4]),
  [[-1.5, 0.4], [-0.52, 0.67], [0.56, 0.56], [1.5, 0.42]],
  [[-0.94, 0.58], [0.06, 0.58], [1, 0.3]],
  [[-0.8, 0.33], [-0.24, 0.39], [1.02, 0.36]],
  [[-0.5, 0.36], [0.6, 0.34]],
];

export function badge(own) {
  const long = FLEET[own] * 0.24;
  const shape = outline(long, 0.24);
  const ring = outline(long, 0.24);
  ring.holes.push(new THREE.Path(outline(long - 0.1, 0.15).getPoints(12)));
  return { long, whole: new THREE.ShapeGeometry(shape, 12), hollow: new THREE.ShapeGeometry(ring, 12) };
}

const shipOf = (stage, own) => stage.model(`ship-${own}`, () => Object.entries(MODELS[own](stage.kit)).map(([name, pieces]) => [name, joined(pieces)]));
export const shipPieces = (stage) => MODELS.map((_, own) => () => shipOf(stage, own));

export function createYard(stage, foam) {
  const { coats, kit } = stage;
  const paint = (color, options) => stage.keep(kit.shiny({ color, roughness: 0.5, clearcoat: 0.35, envMapIntensity: 0.3, ...options }));
  const coal = paint('#2a343e');
  const glow = stage.keep(new THREE.MeshLambertMaterial({ color: '#bfe6ff', emissive: '#4a7fc0', emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  const skinsOf = {
    rose: () => ({ light: coats.ivory, deck: paint('#d3a06a'), dark: coal, trim: coats.gold }),
    chrome: () => ({ light: coats.ivory, deck: paint('#7f99ba'), dark: coal, trim: paint('#2f5f9a') }),
    gold: () => ({ light: coats.ivory, deck: paint('#7d5433', { roughness: 0.72, clearcoat: 0 }), dark: coal, trim: coats.chrome }),
  };
  const ruinOf = { rose: ['#6f3439', '#a79f98', '#8a6f52'], chrome: ['#8b8399', '#a9a0b4', '#62748a'], gold: ['#9a7440', '#b3a196', '#4a3a2c'] };
  const made = {};
  return function build(own, coat) {
    const parts = shipOf(stage, own);
    const [root, lean, body] = [0, 0, 0].map(() => new THREE.Group());
    root.add(lean);
    lean.add(body);
    if (!made[coat]) {
      const [main, light, deck] = ruinOf[coat].map((color) => paint(color, { roughness: 0.8, clearcoat: 0 }));
      made[coat] = { main: coats[coat], glow, ...skinsOf[coat](), ruin: { main, light, deck, trim: light, glow: coats.deep } };
      stage.add(new THREE.PlaneGeometry(1, 1), main).visible = false;
    }
    const skins = made[coat];
    const hulls = parts.filter(([name]) => name !== 'foam').map(([name, geometry]) => [name, stage.add(geometry, skins[name], { parent: body })]);
    const wash = stage.add(parts.find(([name]) => name === 'foam')[1], foam, { parent: root, at: [0, 0, 0.012], casts: false, gets: false, order: 1 });
    Object.assign(root.userData, {
      lean, body, wash, kick: 0, isRuined: false,
      ruin() {
        root.userData.isRuined = true;
        hulls.forEach(([name, mesh]) => { mesh.material = skins.ruin[name] ?? mesh.material; });
      },
    });
    return root;
  };
}
