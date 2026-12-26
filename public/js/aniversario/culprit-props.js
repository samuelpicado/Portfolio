import { KINDS } from './culprit-scenes.js';
import {
  lathe, rounded, slab, TAU, THREE,
} from './table-set.js';

const HALF = Math.PI / 2;
const WOODS = { light: '#d8a06a', warm: '#b9774a', dark: '#7d4a30', red: '#94412f' };
const GREENS = ['#4f9a4a', '#6fb556', '#2f7a4c', '#8cc563'];
const BRASS = '#ffd27a';
const STEEL = '#e6e3ec';
const WALL = 0.42;
const THIN = 0.12;
const SKIRT = 0.08;
export const RISE = {
  chair: 0.33, bed: 0.35, sofa: 0.36, bench: 0.33, tub: 0.2, hay: 0.27, puddle: 0.03, rug: 0.012, towel: 0.012,
};
export const riseOf = (kind) => RISE[kind] ?? 0;

const shapes = new Map();
function once(name, make) {
  if (!shapes.has(name)) shapes.set(name, make());
  return shapes.get(name);
}
const box = (wide, deep, tall, radius = 0.03, bevel = 0.012) => once(`box ${wide} ${deep} ${tall} ${radius} ${bevel}`, () => {
  if (Math.min(wide, deep, tall) < 0.036 || Math.max(wide, deep, tall) < 0.1) return new THREE.BoxGeometry(wide, deep, tall);
  return slab(rounded(wide, deep, Math.min(radius, wide / 2 - 0.001, deep / 2 - 0.001)), Math.max(0.002, tall - bevel * 2), bevel, { segments: bevel > 0.03 ? 3 : 1, curve: radius > 0.05 ? 4 : 1 });
});
const drum = (low, high, tall, sides = 18) => once(`drum ${low} ${high} ${tall} ${sides}`, () => {
  const wide = Math.max(low, high);
  return lathe([[0, -tall / 2], [low, -tall / 2], [high, tall / 2], [0, tall / 2]], { segments: wide < 0.04 ? 7 : Math.min(sides, wide < 0.09 ? 12 : 28), bevel: wide < 0.1 ? 0 : Math.min(0.012, tall / 4) });
});
const orb = (radius, sides = 12) => once(`orb ${radius} ${sides}`, () => {
  const around = radius < 0.03 ? 6 : Math.min(sides, radius < 0.06 ? 8 : 26);
  return new THREE.SphereGeometry(radius, around, Math.max(4, Math.round(around * 0.62)));
});
const hoop = (radius, thick, sides = 24) => once(`hoop ${radius} ${thick} ${sides}`, () => new THREE.TorusGeometry(radius, thick, thick < 0.02 ? 5 : 7, Math.min(sides, radius < 0.12 ? 16 : 26)));
const spun = (name, points, sides = 24, bevel = 0.012) => once(`spun ${name}`, () => lathe(points, { segments: Math.min(sides, 24), bevel }));
const cone = (radius, tall, sides = 12) => once(`cone ${radius} ${tall} ${sides}`, () => new THREE.ConeGeometry(radius, tall, sides).rotateX(HALF));

const [place, holder] = [new THREE.Matrix4(), new THREE.Object3D()];
export function createHeap() {
  const bins = { matte: [], metal: [], gloss: [] };
  let base = new THREE.Matrix4();
  const put = (geometry, color, at = [0, 0, 0], { turn = [0, 0, 0], size = 1, bin = 'matte' } = {}) => {
    holder.position.set(...at);
    holder.rotation.set(...turn);
    if (Array.isArray(size)) holder.scale.set(...size);
    else holder.scale.setScalar(size);
    holder.updateMatrix();
    bins[bin].push([geometry, new THREE.Matrix4().multiplyMatrices(base, holder.matrix), new THREE.Color(color)]);
  };
  return {
    put,
    at([x, y, z = 0], lean, draw, size = 1) {
      base = place.clone().makeRotationZ(lean).setPosition(x, y, z).scale(new THREE.Vector3(size, size, size));
      draw(put);
      base = new THREE.Matrix4();
    },
    build(name) {
      const list = bins[name];
      if (!list.length) return undefined;
      const counts = list.map(([{ index, attributes }]) => (index ?? attributes.position).count);
      const total = counts.reduce((all, count) => all + count, 0);
      const [positions, normals, colors] = [new Float32Array(total * 3), new Float32Array(total * 3), new Float32Array(total * 3)];
      const [spot, way, straight] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix3()];
      let to = 0;
      list.forEach(([{ index, attributes: { position, normal } }, matrix, color], i) => {
        straight.getNormalMatrix(matrix);
        for (let k = 0; k < counts[i]; k += 1) {
          const from = index ? index.getX(k) : k;
          spot.fromBufferAttribute(position, from).applyMatrix4(matrix).toArray(positions, to);
          way.fromBufferAttribute(normal, from).applyMatrix3(straight).normalize().toArray(normals, to);
          color.toArray(colors, to);
          to += 3;
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geometry;
    },
  };
}

const chaos = (seed) => {
  let state = seed * 9301 + 49297;
  return (low = 0, high = 1) => {
    state = (state * 9301 + 49297) % 233280;
    return low + (state / 233280) * (high - low);
  };
};

function legs(put, [across, deep], tall, color, radius = 0.032) {
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => put(drum(radius * 0.8, radius, tall, 10), color, [x * across, y * deep, tall / 2]));
}
function book(put, [x, y, z], color, lean = 0, tall = 0.16) {
  put(box(0.05, 0.14, tall, 0.008, 0.004), color, [x, y, z + tall / 2], { turn: [0, lean, 0] });
}
function leaf(put, at, turn, size, color) {
  put(orb(1, 10), color, at, { turn, size });
}

const MAKERS = {
  chair(put, { tint }) {
    legs(put, [0.2, 0.19], 0.29, WOODS.dark);
    put(box(0.54, 0.52, 0.055, 0.07), WOODS.warm, [0, 0, 0.29]);
    put(box(0.46, 0.43, 0.05, 0.1, 0.02), tint, [0, -0.01, 0.325]);
    [-0.21, 0.21].forEach((x) => put(drum(0.03, 0.026, 0.46, 10), WOODS.dark, [x, 0.25, 0.5], { turn: [-0.12, 0, 0] }));
    put(box(0.5, 0.045, 0.1, 0.02), WOODS.warm, [0, 0.285, 0.68], { turn: [-0.12, 0, 0] });
    put(box(0.42, 0.035, 0.05, 0.015), WOODS.warm, [0, 0.262, 0.52], { turn: [-0.12, 0, 0] });
  },
  bed(put, { deep, tint }) {
    const wide = deep - 0.14;
    put(box(1.86, wide, 0.16, 0.06), WOODS.warm, [0, 0, 0.13]);
    put(box(1.76, wide - 0.08, 0.17, 0.1, 0.05), '#fffaf6', [0.03, 0, 0.26]);
    put(box(1.14, wide - 0.03, 0.18, 0.09, 0.05), tint, [0.35, 0, 0.267]);
    put(box(0.2, wide - 0.015, 0.19, 0.07, 0.05), '#fff0f6', [-0.2, 0, 0.268]);
    const heads = deep > 1.5 ? [-0.46, 0.46] : [0];
    heads.forEach((y) => put(box(0.36, 0.62, 0.13, 0.12, 0.06), '#ffffff', [-0.62, y, 0.37], { turn: [0, -0.16, 0] }));
    put(box(0.08, wide + 0.06, 0.62, 0.03, 0.02), WOODS.dark, [-0.93, 0, 0.31]);
    put(box(0.06, wide + 0.02, 0.3, 0.03, 0.02), WOODS.dark, [0.93, 0, 0.17]);
    [-1, 1].forEach((side) => put(orb(0.055, 12), BRASS, [-0.93, side * (wide / 2 - 0.02), 0.66], { bin: 'metal' }));
  },
  sofa(put, { tint }) {
    put(box(1.84, 0.76, 0.2, 0.08, 0.04), tint, [0, 0.02, 0.16]);
    [-0.41, 0.41].forEach((x) => put(box(0.79, 0.6, 0.15, 0.08, 0.05), tint, [x, -0.06, 0.31]));
    put(box(1.84, 0.2, 0.48, 0.08, 0.06), tint, [0, 0.33, 0.42], { turn: [-0.1, 0, 0] });
    [-0.87, 0.87].forEach((x) => put(box(0.17, 0.78, 0.4, 0.07, 0.05), tint, [x, 0, 0.28]));
    put(box(0.3, 0.12, 0.28, 0.06, 0.05), '#fff3e2', [-0.62, 0.17, 0.5], { turn: [-0.34, 0, 0.2] });
    legs(put, [0.82, 0.3], 0.08, WOODS.dark, 0.04);
  },
  bench(put) {
    [-0.17, 0, 0.17].forEach((y) => put(box(1.78, 0.14, 0.045, 0.02), WOODS.light, [0, y - 0.02, 0.3]));
    [0.47, 0.62].forEach((z) => put(box(1.78, 0.035, 0.1, 0.015), WOODS.light, [0, 0.27 + (z - 0.47) * 0.2, z], { turn: [-0.2, 0, 0] }));
    [-0.72, 0.72].forEach((x) => {
      put(box(0.06, 0.5, 0.05, 0.015), '#4a4456', [x, 0, 0.255]);
      put(box(0.06, 0.05, 0.27, 0.015), '#4a4456', [x, -0.2, 0.13]);
      put(box(0.06, 0.05, 0.7, 0.015), '#4a4456', [x, 0.24, 0.35], { turn: [-0.1, 0, 0] });
    });
  },
  tub(put) {
    const shell = once('tub', () => {
      const rim = rounded(1.76, 0.8, 0.36);
      rim.holes.push(rounded(1.58, 0.62, 0.29, THREE.Path));
      return slab(rim, 0.36, 0.035, { segments: 4, curve: 14 });
    });
    put(shell, '#ffffff', [0, 0, 0.27]);
    put(box(1.68, 0.72, 0.1, 0.32, 0.04), '#ffffff', [0, 0, 0.1]);
    put(box(1.6, 0.64, 0.04, 0.29), '#8ed4ee', [0, 0, 0.17], { bin: 'gloss' });
    [[-0.6, 0.12, 0.09], [-0.5, -0.08, 0.075], [-0.67, -0.1, 0.07], [-0.44, 0.13, 0.06], [-0.34, 0, 0.05], [0.62, 0.16, 0.06], [0.68, 0.04, 0.05]].forEach(([x, y, r]) => put(orb(r, 10), '#ffffff', [x, y, 0.2]));
    legs(put, [0.62, 0.26], 0.1, BRASS, 0.05);
    put(drum(0.03, 0.03, 0.3, 10), BRASS, [0.86, 0, 0.5], { bin: 'metal' });
    put(drum(0.026, 0.026, 0.2, 10), BRASS, [0.78, 0, 0.64], { turn: [0, HALF, 0], bin: 'metal' });
    [-0.09, 0.09].forEach((y) => put(orb(0.045, 10), BRASS, [0.86, y, 0.52], { bin: 'metal' }));
  },
  puddle(put, { seed }) {
    const some = chaos(seed);
    const pool = once(`puddle ${seed % 3}`, () => {
      const shape = new THREE.Shape();
      const reach = Array.from({ length: 9 }, () => some(0.26, 0.42));
      const spot = (i) => [Math.cos((i / 9) * TAU) * reach[i % 9], Math.sin((i / 9) * TAU) * reach[i % 9] * 0.86];
      const middle = (one, other) => [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2];
      shape.moveTo(...middle(spot(8), spot(0)));
      for (let i = 0; i < 9; i += 1) shape.quadraticCurveTo(...spot(i), ...middle(spot(i), spot(i + 1)));
      return slab(shape, 0.004, 0.012, { segments: 3, curve: 6 });
    });
    put(pool, '#7fb9de', [0, 0, 0.012], { bin: 'gloss' });
    put(orb(0.04, 10), '#7fb9de', [0.38, 0.32, 0.01], { size: [1.3, 1, 0.3], bin: 'gloss' });
    put(orb(0.03, 10), '#7fb9de', [-0.4, -0.3, 0.01], { size: [1, 1.2, 0.3], bin: 'gloss' });
  },
  hay(put, { seed }) {
    const some = chaos(seed);
    put(box(0.86, 0.74, 0.26, 0.1, 0.05), '#e3b74f', [0, 0, 0.13]);
    [-0.2, 0.2].forEach((x) => put(box(0.03, 0.77, 0.275, 0.01), '#a8653a', [x, 0, 0.135]));
    for (let i = 0; i < 34; i += 1) put(box(0.2, 0.014, 0.014, 0.004, 0.003), i % 3 ? '#f2d077' : '#c99a35', [some(-0.42, 0.42), some(-0.38, 0.38), some(0.24, 0.285)], { turn: [0, some(-0.2, 0.2), some(0, 3.1)] });
  },
  table(put, { length, seed, tint }) {
    const long = length - 0.14;
    legs(put, [long / 2 - 0.09, 0.3], 0.45, WOODS.dark, 0.042);
    put(box(long, 0.84, 0.065, 0.09), WOODS.warm, [0, 0, 0.48]);
    put(box(long - 0.24, 0.86, 0.02, 0.02, 0.006), tint, [0, 0, 0.514]);
    for (let i = 0; i < length; i += 1) {
      const x = i - (length - 1) / 2;
      put(drum(0.13, 0.16, 0.025), '#ffffff', [x - 0.14, -0.13, 0.535]);
      put(drum(0.1, 0.11, 0.012), '#ffe3ee', [x - 0.14, -0.13, 0.55]);
      if ((seed + i) % 2) {
        put(drum(0.055, 0.07, 0.11, 14), '#fff7ee', [x + 0.18, -0.14, 0.58]);
        put(drum(0.058, 0.058, 0.01, 14), '#7a4326', [x + 0.18, -0.14, 0.628]);
      } else {
        put(spun('glass', [[0.05, 0], [0.05, 0.01], [0.012, 0.02], [0.012, 0.09], [0.06, 0.14], [0.055, 0.2], [0.045, 0.2]], 14, 0.003), '#ffd9e6', [x + 0.18, -0.12, 0.525], { bin: 'gloss' });
      }
      put(spun('vase', [[0, 0], [0.05, 0], [0.075, 0.06], [0.04, 0.14], [0.055, 0.17], [0, 0.17]], 14, 0.006), '#c9e4ea', [x + 0.05, 0.18, 0.525]);
      ['#ff6fb1', '#ffd15c', '#ff8f7a'].forEach((color, k) => put(orb(0.045, 8), color, [x + 0.05 + Math.cos(k * 2.1) * 0.05, 0.18 + Math.sin(k * 2.1) * 0.05, 0.75]));
    }
  },
  plant(put, { seed }) {
    const some = chaos(seed);
    put(spun('pot', [[0, 0], [0.18, 0], [0.24, 0.26], [0.27, 0.26], [0.27, 0.33], [0.22, 0.33], [0.2, 0.28], [0, 0.28]]), ['#e2745c', '#f1b9cf', '#6f9bb8'][seed % 3], [0, 0, 0]);
    put(drum(0.2, 0.2, 0.02), '#5a3726', [0, 0, 0.285]);
    for (let i = 0; i < 15; i += 1) {
      const [angle, lean] = [i * 2.4 + some(0, 0.5), 0.35 + (i / 15) * 0.85];
      const reach = 0.12 + lean * 0.16;
      leaf(put, [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.62 - lean * 0.16], [0, HALF - lean, angle, 'ZYX'], [0.2, 0.072, 0.02], GREENS[i % 4]);
    }
  },
  tv(put) {
    put(box(0.88, 0.46, 0.24, 0.04), WOODS.dark, [0, 0.12, 0.13]);
    [-0.2, 0.2].forEach((x) => put(box(0.34, 0.02, 0.14, 0.01), WOODS.warm, [x, -0.115, 0.13]));
    put(box(0.16, 0.12, 0.12, 0.02), '#2a2436', [0, 0.16, 0.3]);
    put(box(0.9, 0.56, 0.06, 0.04), '#2a2436', [0, 0.1, 0.57], { turn: [0.82, 0, 0] });
    put(box(0.8, 0.46, 0.02, 0.02, 0.006), '#4bb8ea', [0, 0.074, 0.598], { turn: [0.82, 0, 0], bin: 'gloss' });
    put(box(0.8, 0.15, 0.02, 0.02, 0.006), '#ff7fc0', [0, -0.026, 0.494], { turn: [0.82, 0, 0], bin: 'gloss' });
    put(drum(0.075, 0.075, 0.02), '#fff2a8', [0.2, 0.13, 0.66], { turn: [0.82, 0, 0], bin: 'gloss' });
  },
  shelf(put, { seed }) {
    const some = chaos(seed);
    put(box(0.94, 0.05, 0.62, 0.01), WOODS.dark, [0, 0.36, 0.31]);
    [-0.455, 0.455].forEach((x) => put(box(0.05, 0.44, 0.62, 0.01), WOODS.warm, [x, 0.16, 0.31]));
    [0.03, 0.31, 0.6].forEach((z) => put(box(0.94, 0.44, 0.04, 0.01), WOODS.warm, [0, 0.16, z]));
    const colors = ['#d9437f', '#4a7fb5', '#f0b23c', '#5b9b63', '#8a55c2', '#e97a4d', '#f4e6d6'];
    [0.05, 0.33].forEach((z) => {
      for (let i = 0; i < 13; i += 1) book(put, [-0.39 + i * 0.065, 0.06, z], colors[Math.floor(some(0, 7))], 0, some(0.16, 0.22));
    });
    for (let i = 0; i < 4; i += 1) put(box(0.3, 0.22, 0.05, 0.01), colors[(seed + i * 2) % 7], [-0.24, 0.17, 0.645 + i * 0.05], { turn: [0, 0, some(-0.3, 0.3)] });
    for (let i = 0; i < 5; i += 1) book(put, [0.08 + i * 0.062, 0.17, 0.62], colors[(seed + i * 3) % 7], 0, some(0.15, 0.21));
  },
  lamp(put) {
    put(drum(0.2, 0.17, 0.04), BRASS, [0, 0, 0.02], { bin: 'metal' });
    put(drum(0.024, 0.024, 0.5, 10), BRASS, [0, 0, 0.28], { bin: 'metal' });
    put(spun('shade', [[0.33, 0], [0.2, 0.28], [0.18, 0.28], [0.3, 0]], 26, 0.004), '#ffe9b0', [0, 0, 0.5]);
    put(drum(0.19, 0.19, 0.01), '#fffbe6', [0, 0, 0.75]);
    put(orb(0.035, 10), BRASS, [0, 0, 0.79], { bin: 'metal' });
    put(hoop(0.325, 0.014), '#e8679f', [0, 0, 0.505]);
    put(hoop(0.195, 0.012), '#e8679f', [0, 0, 0.775]);
  },
  stove(put) {
    put(box(0.86, 0.76, 0.5, 0.05, 0.02), '#fbf6f3', [0, 0.04, 0.26]);
    put(box(0.8, 0.62, 0.03, 0.04), '#352c40', [0, 0.08, 0.515]);
    put(box(0.56, 0.03, 0.24, 0.02), '#4a3d57', [0, -0.345, 0.21]);
    put(drum(0.018, 0.018, 0.5, 8), STEEL, [0, -0.375, 0.37], { turn: [0, HALF, 0], bin: 'metal' });
    [-0.27, -0.09, 0.09, 0.27].forEach((x) => put(drum(0.035, 0.03, 0.04, 12), '#e0407f', [x, -0.36, 0.45], { turn: [HALF, 0, 0] }));
    [[-0.2, -0.07], [0.2, -0.07], [-0.2, 0.24], [0.2, 0.24]].forEach(([x, y]) => {
      put(hoop(0.11, 0.014, 20), '#8d8498', [x, y, 0.54]);
      put(hoop(0.055, 0.012, 16), '#ff7a4a', [x, y, 0.538]);
    });
    put(drum(0.13, 0.14, 0.15), '#4f9fc4', [-0.2, 0.24, 0.62]);
    put(drum(0.145, 0.12, 0.03), '#6cb9da', [-0.2, 0.24, 0.71]);
    put(orb(0.03, 10), '#fff', [-0.2, 0.24, 0.745]);
    put(drum(0.12, 0.14, 0.05), '#2c2536', [0.2, -0.07, 0.57]);
    put(drum(0.018, 0.018, 0.22, 8), WOODS.warm, [0.36, -0.17, 0.58], { turn: [0, HALF, -0.6, 'ZYX'] });
    put(drum(0.05, 0.05, 0.01, 14), '#ffcf3f', [0.2, -0.07, 0.6]);
    put(drum(0.1, 0.11, 0.008, 14), '#ffffff', [0.2, -0.07, 0.594]);
  },
  fridge(put) {
    const coat = '#a6dcd6';
    put(box(0.8, 0.05, 0.76, 0.02), coat, [0, 0.4, 0.38]);
    [-0.38, 0.38].forEach((x) => put(box(0.05, 0.52, 0.76, 0.02), coat, [x, 0.16, 0.38]));
    [0.03, 0.74].forEach((z) => put(box(0.8, 0.52, 0.05, 0.04), coat, [0, 0.16, z]));
    put(box(0.7, 0.02, 0.68, 0.01), '#f2fbff', [0, 0.36, 0.38]);
    [0.26, 0.5].forEach((z) => put(box(0.7, 0.42, 0.02, 0.01, 0.005), '#dff2fa', [0, 0.14, z]));
    put(box(0.06, 0.52, 0.72, 0.03), coat, [-0.44, -0.3, 0.38], { turn: [0, 0, -0.42] });
    put(drum(0.016, 0.016, 0.26, 8), STEEL, [-0.6, -0.46, 0.42], { bin: 'metal' });
    put(drum(0.05, 0.04, 0.17, 12), '#fff', [-0.2, 0.05, 0.36]);
    put(drum(0.05, 0.05, 0.13, 12), '#ff9d3f', [0.02, 0.05, 0.34]);
    put(box(0.18, 0.16, 0.09, 0.02), '#ffd84f', [0.22, 0.05, 0.32]);
    put(orb(0.06, 10), '#e8434f', [-0.2, 0.02, 0.11]);
    put(orb(0.06, 10), '#6fb556', [-0.04, 0.02, 0.11]);
    put(orb(0.06, 10), '#ff8f2f', [0.13, 0.02, 0.11]);
    put(box(0.2, 0.18, 0.14, 0.02), '#e0407f', [0.14, 0.18, 0.83]);
    put(box(0.26, 0.2, 0.1, 0.03), WOODS.light, [-0.18, 0.18, 0.81]);
  },
  fire(put, { seed }) {
    const some = chaos(seed);
    const brick = () => ['#c65d4a', '#b34d40', '#d9725a'][Math.floor(some(0, 3))];
    put(box(0.96, 0.34, 0.6, 0.02), '#8d3a33', [0, 0.27, 0.3]);
    for (let row = 0; row < 5; row += 1) {
      [-0.38, 0.38].forEach((x) => put(box(0.18, 0.16, 0.1, 0.012), brick(), [x, 0.06, 0.06 + row * 0.115]));
    }
    for (let i = 0; i < 6; i += 1) put(box(0.145, 0.16, 0.1, 0.012), brick(), [-0.375 + i * 0.15, 0.06, 0.61]);
    put(box(1, 0.5, 0.07, 0.03), '#fff1e4', [0, 0.18, 0.7]);
    put(box(0.94, 0.36, 0.05, 0.03), '#a59aac', [0, -0.24, 0.025]);
    [[-0.09, -0.1, 0.5], [0.09, -0.13, -0.4], [0, -0.05, 0.05]].forEach(([x, y, lean], i) => put(drum(0.045, 0.045, 0.42, 10), i % 2 ? WOODS.warm : WOODS.dark, [x, y, 0.1 + i * 0.05], { turn: [0, HALF, lean, 'ZYX'] }));
    [[0, -0.09, 0.13, 0.4, '#ff8b2a'], [-0.12, -0.08, 0.09, 0.28, '#ff5f2e'], [0.13, -0.1, 0.09, 0.3, '#ff5f2e'], [0.02, -0.16, 0.075, 0.24, '#ffd447'], [-0.06, -0.17, 0.05, 0.16, '#fff0a0']].forEach(([x, y, r, tall, color]) => {
      put(cone(r, tall, 12), color, [x, y, 0.16 + tall / 2], { bin: 'gloss' });
      put(orb(r, 12), color, [x, y, 0.165], { bin: 'gloss' });
    });
    put(drum(0.05, 0.05, 0.18, 12), '#fff', [-0.34, 0.17, 0.82]);
    put(cone(0.02, 0.07, 8), '#ffc63f', [-0.34, 0.17, 0.945], { bin: 'gloss' });
    put(box(0.2, 0.05, 0.22, 0.02), BRASS, [0.1, 0.24, 0.84], { turn: [-0.2, 0, 0], bin: 'metal' });
    put(drum(0.045, 0.05, 0.12, 12), '#7fb0d4', [0.36, 0.17, 0.79]);
  },
  crate(put, { seed }) {
    const lean = (seed % 5) * 0.05 - 0.1;
    const turn = [0, 0, lean];
    const spin = ([x, y, z]) => [x * Math.cos(lean) - y * Math.sin(lean), x * Math.sin(lean) + y * Math.cos(lean), z];
    put(box(0.72, 0.72, 0.56, 0.02), '#b87f4b', [0, 0, 0.29], { turn });
    [-0.24, 0, 0.24].forEach((y) => put(box(0.74, 0.2, 0.03, 0.01), '#d8a56c', spin([0, y, 0.585]), { turn }));
    [-0.31, 0.31].forEach((x) => put(box(0.1, 0.78, 0.035, 0.01), '#a56c3c', spin([x, 0, 0.61]), { turn }));
    put(box(0.72, 0.1, 0.03, 0.01), '#a56c3c', spin([0, 0, 0.608]), { turn: [0, 0, lean + 0.72] });
    [-0.31, 0.31].forEach((x) => put(box(0.1, 0.03, 0.56, 0.01), '#d8a56c', spin([x, -0.37, 0.29]), { turn }));
    [0.07, 0.51].forEach((z) => put(box(0.76, 0.035, 0.09, 0.01), '#d8a56c', spin([0, -0.375, z]), { turn }));
    [[-0.31, -0.33], [0.31, -0.33], [-0.31, 0.33], [0.31, 0.33]].forEach(([x, y]) => put(orb(0.02, 8), STEEL, spin([x, y, 0.63]), { bin: 'metal' }));
  },
  barrel(put) {
    put(spun('barrel', [[0, 0], [0.28, 0], [0.34, 0.16], [0.36, 0.32], [0.34, 0.48], [0.28, 0.64], [0.25, 0.64], [0.25, 0.6], [0, 0.6]], 28), '#a7643a', [0, 0, 0]);
    [-0.16, -0.055, 0.055, 0.16].forEach((x) => put(box(0.1, Math.sqrt(0.0625 - x * x) * 2 - 0.02, 0.014, 0.005, 0.004), '#c9854f', [x, 0, 0.608]));
    [[0.31, 0.09], [0.35, 0.22], [0.35, 0.42], [0.31, 0.55]].forEach(([r, z]) => put(hoop(r, 0.018, 32), '#8f8a9a', [0, 0, z], { size: [1, 1, 1.5], bin: 'metal' }));
    put(drum(0.035, 0.035, 0.03, 10), WOODS.dark, [0.1, -0.07, 0.625]);
  },
  statue(put) {
    const marble = '#f1ebee';
    put(box(0.68, 0.68, 0.09, 0.03), '#c9bfc9', [0, 0, 0.045]);
    put(box(0.5, 0.5, 0.26, 0.03), '#ddd3dc', [0, 0, 0.2]);
    put(box(0.6, 0.6, 0.06, 0.03), '#c9bfc9', [0, 0, 0.35]);
    put(spun('bust', [[0, 0], [0.13, 0], [0.15, 0.03], [0.2, 0.09], [0.2, 0.15], [0.08, 0.2], [0.065, 0.26], [0, 0.26]], 22), marble, [0, 0, 0.38], { size: [1.15, 0.85, 1] });
    put(orb(0.125, 18), marble, [0, 0, 0.72], { size: [0.92, 1, 1.12] });
    put(orb(0.03, 8), marble, [0, -0.125, 0.71]);
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * TAU;
      put(orb(0.05, 8), marble, [Math.cos(angle) * 0.105, Math.sin(angle) * 0.105 + 0.03, 0.79], { size: [1, 1, 0.8] });
    }
    for (let i = 0; i < 9; i += 1) {
      const angle = -0.3 + (i / 8) * (Math.PI + 0.6);
      leaf(put, [Math.cos(angle) * 0.145, Math.sin(angle) * 0.14, 0.77], [0, 0.4, angle + HALF, 'ZYX'], [0.05, 0.022, 0.012], BRASS);
    }
  },
  tree(put, { seed, isPalm }) {
    const some = chaos(seed);
    if (isPalm) {
      for (let i = 0; i < 7; i += 1) put(drum(0.075 - i * 0.004, 0.09 - i * 0.004, 0.12, 12), i % 2 ? '#a9713f' : '#c08a54', [Math.sin(i * 0.2) * 0.1 - 0.05, 0.02 * i - 0.06, 0.06 + i * 0.105]);
      for (let i = 0; i < 9; i += 1) {
        const angle = (i / 9) * TAU + some(0, 0.3);
        [0.16, 0.31, 0.43].forEach((reach, k) => leaf(put, [0.05 + Math.cos(angle) * reach, 0.07 + Math.sin(angle) * reach, 0.8 - k * k * 0.05], [0, 0.1 + k * 0.42, angle, 'ZYX'], [0.12, 0.062 - k * 0.012, 0.016], GREENS[(i + k) % 4]));
      }
      [[0, 0], [0.1, 0.03], [0.06, 0.12]].forEach(([x, y]) => put(orb(0.055, 10), '#7a4a2c', [x, y, 0.75]));
      return;
    }
    put(drum(0.1, 0.07, 0.4, 12), '#7d4f33', [0, 0, 0.2]);
    [[0, 0, 0.62, 0.3], [-0.2, -0.08, 0.5, 0.21], [0.2, -0.06, 0.52, 0.22], [0.04, 0.2, 0.54, 0.22], [-0.1, -0.16, 0.7, 0.18], [0.13, 0.05, 0.8, 0.19]].forEach(([x, y, z, r], i) => put(once(`crown ${r}`, () => lumpy(r, i + 2)), GREENS[(i + seed) % 3], [x, y, z]));
    for (let i = 0; i < 8; i += 1) {
      const [angle, up] = [some(0, TAU), some(0.55, 0.85)];
      put(orb(0.035, 8), seed % 2 ? '#ff5f6d' : '#ffd15c', [Math.cos(angle) * 0.33, Math.sin(angle) * 0.3, up]);
    }
  },
  bush(put, { seed }) {
    const some = chaos(seed);
    [[0, 0.02, 0.2, 0.27], [-0.22, -0.05, 0.15, 0.2], [0.22, -0.02, 0.16, 0.21], [0.02, -0.2, 0.13, 0.18], [0.05, 0.22, 0.16, 0.19]].forEach(([x, y, z, r], i) => put(once(`crown ${r}`, () => lumpy(r, i + 9)), GREENS[(i + seed) % 4], [x, y, z]));
    for (let i = 0; i < 12; i += 1) {
      const angle = i * 2.4;
      const reach = some(0.08, 0.3);
      put(orb(0.038, 8), ['#ff7fbe', '#fff', '#ffc2dd'][i % 3], [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.42 - reach * 0.55]);
    }
  },
  well(put) {
    put(spun('basin', [[0, 0], [0.4, 0], [0.42, 0.06], [0.4, 0.22], [0.45, 0.24], [0.45, 0.3], [0.37, 0.3], [0.35, 0.16], [0, 0.16]], 34), '#e4dbe4', [0, 0, 0]);
    put(drum(0.36, 0.36, 0.02, 34), '#74c8ec', [0, 0, 0.23], { bin: 'gloss' });
    put(drum(0.075, 0.06, 0.4, 14), '#d2c7d2', [0, 0, 0.36]);
    put(spun('bowl', [[0, 0], [0.08, 0], [0.22, 0.08], [0.22, 0.11], [0.19, 0.11], [0, 0.08]], 26), '#e4dbe4', [0, 0, 0.54]);
    put(drum(0.19, 0.19, 0.015, 24), '#9adcf6', [0, 0, 0.635], { bin: 'gloss' });
    put(orb(0.065, 14), '#fff', [0, 0, 0.7]);
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU;
      [[0.23, 0.58], [0.26, 0.48], [0.275, 0.37]].forEach(([r, z]) => put(orb(0.022, 8), '#c4ecfb', [Math.cos(angle) * r, Math.sin(angle) * r, z], { size: [1, 1, 1.9], bin: 'gloss' }));
    }
  },
  piano(put) {
    const lid = once('lid', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.9, -0.2);
      shape.lineTo(0.9, -0.2);
      shape.bezierCurveTo(0.92, 0.16, 0.4, 0.14, 0.24, 0.32);
      shape.bezierCurveTo(0.02, 0.5, -0.86, 0.5, -0.9, 0.24);
      shape.closePath();
      return slab(shape, 0.02, 0.012, { segments: 2, curve: 12 });
    });
    const body = once('piano', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.9, -0.2);
      shape.lineTo(0.9, -0.2);
      shape.bezierCurveTo(0.92, 0.16, 0.4, 0.14, 0.24, 0.32);
      shape.bezierCurveTo(0.02, 0.5, -0.86, 0.5, -0.9, 0.24);
      shape.closePath();
      return slab(shape, 0.13, 0.015, { segments: 2, curve: 12 });
    });
    [[-0.76, 0.2], [-0.76, -0.24], [0.76, -0.24]].forEach(([x, y]) => put(drum(0.03, 0.05, 0.36, 12), '#2b2030', [x, y, 0.18]));
    put(body, '#2f2233', [0, 0, 0.43], { bin: 'gloss' });
    put(box(1.6, 0.36, 0.02, 0.02), '#c98a3e', [-0.06, 0, 0.515]);
    for (let i = 0; i < 12; i += 1) put(box(0.01, 0.42, 0.01, 0.003, 0.003), BRASS, [-0.72 + i * 0.1, 0.05, 0.53], { turn: [0, 0, -0.05], bin: 'metal' });
    put(lid, '#3a2a40', [0, 0.3, 0.72], { turn: [0.95, 0, 0], bin: 'gloss' });
    put(drum(0.012, 0.012, 0.36, 8), '#2b2030', [0.62, 0.02, 0.66], { turn: [-0.3, 0, 0] });
    put(box(1.78, 0.22, 0.1, 0.02), '#2f2233', [0, -0.3, 0.4], { bin: 'gloss' });
    put(box(1.62, 0.17, 0.02, 0.005, 0.004), '#fffdf8', [0, -0.31, 0.46]);
    for (let i = 0; i < 27; i += 1) {
      put(box(0.006, 0.17, 0.022, 0.001, 0.001), '#b8aebb', [-0.78 + i * 0.06, -0.31, 0.4605]);
      if (![2, 6].includes(i % 7)) put(box(0.032, 0.1, 0.03, 0.004, 0.003), '#1d1522', [-0.75 + i * 0.06, -0.275, 0.48]);
    }
  },
  clock(put) {
    put(box(0.56, 0.42, 0.12, 0.03), WOODS.dark, [0, 0.08, 0.06]);
    put(box(0.42, 0.3, 0.56, 0.02), WOODS.red, [0, 0.12, 0.38]);
    put(box(0.26, 0.02, 0.36, 0.01), '#3a2030', [0, -0.035, 0.34]);
    put(drum(0.055, 0.055, 0.02, 16), BRASS, [0.03, -0.055, 0.25], { turn: [HALF, 0, 0], bin: 'metal' });
    put(box(0.012, 0.012, 0.2, 0.003, 0.003), BRASS, [0.015, -0.05, 0.37], { turn: [0, 0.12, 0], bin: 'metal' });
    put(box(0.56, 0.56, 0.12, 0.08), WOODS.dark, [0, 0.06, 0.72], { turn: [0.62, 0, 0] });
    const face = { turn: [0.62, 0, 0] };
    const on = (x, y, up) => [x, 0.06 + y * Math.cos(0.62) - up * Math.sin(0.62), 0.72 + y * Math.sin(0.62) + up * Math.cos(0.62)];
    put(drum(0.23, 0.23, 0.03, 30), '#fffaf2', on(0, 0, 0.07), face);
    put(hoop(0.235, 0.022, 32), BRASS, on(0, 0, 0.085), { ...face, bin: 'metal' });
    for (let i = 0; i < 12; i += 1) put(orb(i % 3 ? 0.011 : 0.019, 8), '#4a2636', on(Math.cos((i / 12) * TAU) * 0.18, Math.sin((i / 12) * TAU) * 0.18, 0.088));
    put(box(0.022, 0.12, 0.012, 0.005, 0.003), '#4a2636', on(-0.03, 0.045, 0.095), { turn: [0.62, 0, 0.6] });
    put(box(0.016, 0.17, 0.012, 0.005, 0.003), '#b4234a', on(0, 0.08, 0.1), face);
    put(orb(0.02, 8), BRASS, on(0, 0, 0.105), { bin: 'metal' });
  },
  easel(put, { seed }) {
    const lean = 0.72;
    [[-0.26, 0.16], [0.26, -0.16]].forEach(([x, tilt]) => put(box(0.04, 0.04, 0.78, 0.01), WOODS.light, [x * 0.8, -0.02, 0.37], { turn: [-0.36, tilt, 0] }));
    put(box(0.04, 0.04, 0.74, 0.01), WOODS.warm, [0, 0.27, 0.34], { turn: [0.3, 0, 0] });
    const on = (x, y, up) => [x, 0.04 + y * Math.cos(lean) - up * Math.sin(lean), 0.52 + y * Math.sin(lean) + up * Math.cos(lean)];
    const flat = { turn: [lean, 0, 0] };
    put(box(0.84, 0.66, 0.05, 0.02), BRASS, on(0, 0, 0), { ...flat, bin: 'metal' });
    put(box(0.74, 0.56, 0.05, 0.01), ['#bfe6f5', '#ffd9a8', '#cdbdf0'][seed % 3], on(0, 0, 0.012), flat);
    put(box(0.74, 0.2, 0.052, 0.01), ['#6fb556', '#e0709a', '#5a7fc0'][seed % 3], on(0, -0.18, 0.014), flat);
    put(drum(0.085, 0.085, 0.012, 20), ['#ffd447', '#ff7a4a', '#fff4c4'][seed % 3], on(0.17, 0.1, 0.045), flat);
    [[-0.2, 0.02, 0.15], [-0.05, -0.02, 0.11]].forEach(([x, y, r]) => put(cone(r, 0.02, 3), ['#4f8a58', '#a83f6c', '#3f5fa0'][seed % 3], on(x, y, 0.05), { turn: [lean, 0, HALF, 'XYZ'] }));
  },
  rock(put, { seed }) {
    [[0, 0.03, 0.18, 0.34, '#9f97a8'], [-0.26, -0.18, 0.1, 0.2, '#b8b0bf'], [0.27, -0.14, 0.09, 0.18, '#8d8597']].forEach(([x, y, z, r, color], i) => put(once(`rock ${r}`, () => craggy(r, i + 3)), color, [x, y, z], { turn: [0, 0, seed + i] }));
    [[-0.08, 0.1, 0.42], [0.12, -0.02, 0.41], [0.02, 0.18, 0.38]].forEach(([x, y, z]) => put(orb(0.09, 10), '#7fae5a', [x, y, z], { size: [1, 0.8, 0.35] }));
  },
  armor(put) {
    const steel = { bin: 'metal' };
    put(box(0.6, 0.56, 0.08, 0.04), WOODS.dark, [0, 0, 0.04]);
    [-0.09, 0.09].forEach((x) => {
      put(drum(0.07, 0.085, 0.26, 14), STEEL, [x, 0, 0.21], steel);
      put(orb(0.075, 12), STEEL, [x, -0.05, 0.1], { size: [1, 1.5, 0.7], ...steel });
    });
    put(spun('cuirass', [[0, 0], [0.17, 0], [0.13, 0.08], [0.2, 0.22], [0.17, 0.3], [0.07, 0.34], [0, 0.34]], 22), STEEL, [0, 0, 0.32], { size: [1, 0.8, 1], ...steel });
    put(hoop(0.14, 0.02), BRASS, [0, 0, 0.4], { size: [1, 0.85, 1], ...steel });
    [-0.22, 0.22].forEach((x) => {
      put(orb(0.09, 14), STEEL, [x, 0, 0.58], steel);
      put(drum(0.05, 0.055, 0.22, 12), STEEL, [x * 1.12, -0.03, 0.45], steel);
    });
    put(orb(0.12, 18), STEEL, [0, 0, 0.74], { size: [0.95, 1, 1.12], ...steel });
    put(box(0.19, 0.05, 0.03, 0.01), '#2c2536', [0, -0.105, 0.745]);
    put(box(0.02, 0.05, 0.13, 0.008), BRASS, [0, -0.115, 0.71], steel);
    [[0, 0.02, 0.9], [0, 0.09, 0.93], [0, 0.17, 0.9], [0, 0.23, 0.82]].forEach((at, i) => put(orb(0.065 - i * 0.006, 10), '#e0205f', at));
    put(box(0.26, 0.05, 0.32, 0.08), '#c3265c', [0.24, -0.17, 0.36], { turn: [-0.24, 0, 0.1] });
    put(orb(0.05, 10), BRASS, [0.24, -0.21, 0.37], steel);
    put(drum(0.014, 0.014, 0.8, 8), WOODS.warm, [-0.3, -0.06, 0.44]);
    put(cone(0.045, 0.15, 4), STEEL, [-0.3, -0.06, 0.91], steel);
  },
  cake(put) {
    put(drum(0.24, 0.2, 0.05), '#fff', [0, 0, 0.025]);
    put(drum(0.05, 0.05, 0.14, 12), '#fff', [0, 0, 0.11]);
    put(drum(0.42, 0.44, 0.035, 36), '#fff', [0, 0, 0.195]);
    [[0.36, 0.22, 0.17, '#ff9ecb', '#fff7fa'], [0.255, 0.4, 0.16, '#fff2da', '#ff7ab8'], [0.155, 0.56, 0.14, '#ff9ecb', '#fff7fa']].forEach(([r, z, tall, dough, cream], tier) => {
      put(drum(r, r, tall, 32), dough, [0, 0, z + tall / 2 - 0.005]);
      put(drum(r + 0.012, r + 0.006, 0.05, 32), cream, [0, 0, z + tall - 0.015]);
      const drops = 12 - tier * 3;
      for (let i = 0; i < drops; i += 1) {
        const angle = (i / drops) * TAU;
        put(orb(0.036, 8), cream, [Math.cos(angle) * r, Math.sin(angle) * r, z + tall - 0.05 - (i % 2) * 0.025], { size: [1, 1, 1.5] });
        if (tier < 2) put(orb(0.03, 8), i % 2 ? '#e0205f' : '#ffffff', [Math.cos(angle + 0.2) * (r - 0.045), Math.sin(angle + 0.2) * (r - 0.045), z + tall + 0.02]);
      }
    });
    put(orb(0.055, 12), '#e0123f', [0, 0, 0.735]);
    put(drum(0.006, 0.006, 0.09, 6), '#5b8a3a', [0.02, 0, 0.8], { turn: [0, 0.3, 0] });
  },
  mirror(put) {
    const lean = 0.7;
    const on = (up) => [0, 0.1 - up * Math.sin(lean), 0.46 + up * Math.cos(lean)];
    put(box(0.62, 0.42, 0.06, 0.12), BRASS, [0, 0.06, 0.03], { bin: 'metal' });
    [-0.36, 0.36].forEach((x) => put(drum(0.025, 0.022, 0.56, 10), BRASS, [x, 0.1, 0.32], { bin: 'metal' }));
    put(drum(0.33, 0.33, 0.04, 36), WOODS.dark, on(0), { turn: [lean, 0, 0], size: [1, 1.32, 1] });
    put(drum(0.3, 0.3, 0.02, 36), '#eef4fb', on(0.03), { turn: [lean, 0, 0], size: [1, 1.32, 1], bin: 'metal' });
    put(hoop(0.32, 0.034, 40), BRASS, on(0.026), { turn: [lean, 0, 0], size: [1, 1.32, 1], bin: 'metal' });
    [-0.36, 0.36].forEach((x) => put(orb(0.04, 10), BRASS, [x, 0.1, 0.62], { bin: 'metal' }));
  },
  helm(put) {
    const lean = 0.75;
    put(box(0.5, 0.46, 0.07, 0.05), WOODS.dark, [0, 0.12, 0.035]);
    put(drum(0.13, 0.1, 0.4, 18), WOODS.red, [0, 0.14, 0.25]);
    const on = (x, y, up = 0) => [x, 0.02 + y * Math.cos(lean) - up * Math.sin(lean), 0.5 + y * Math.sin(lean) + up * Math.cos(lean)];
    const flat = { turn: [lean, 0, 0] };
    put(hoop(0.27, 0.036, 36), WOODS.warm, on(0, 0), flat);
    put(hoop(0.27, 0.012, 36), BRASS, on(0, 0, 0.034), { ...flat, bin: 'metal' });
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * TAU;
      put(box(0.4, 0.035, 0.035, 0.012), WOODS.light, on(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2), { turn: [lean, 0, angle] });
      put(orb(0.034, 10), WOODS.light, on(Math.cos(angle) * 0.41, Math.sin(angle) * 0.41), flat);
    }
    put(drum(0.075, 0.075, 0.07, 18), BRASS, on(0, 0, 0.01), { ...flat, bin: 'metal' });
  },
  coffin(put) {
    const outline = once('coffin', () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.86, -0.13);
      shape.bezierCurveTo(-0.8, -0.24, -0.62, -0.24, -0.54, -0.2);
      shape.bezierCurveTo(-0.48, -0.36, -0.3, -0.36, -0.18, -0.33);
      shape.lineTo(0.72, -0.19);
      shape.quadraticCurveTo(0.86, -0.18, 0.86, 0);
      shape.quadraticCurveTo(0.86, 0.18, 0.72, 0.19);
      shape.lineTo(-0.18, 0.33);
      shape.bezierCurveTo(-0.3, 0.36, -0.48, 0.36, -0.54, 0.2);
      shape.bezierCurveTo(-0.62, 0.24, -0.8, 0.24, -0.86, 0.13);
      shape.closePath();
      return slab(shape, 0.12, 0.05, { segments: 5, curve: 12 });
    });
    put(box(1.88, 0.84, 0.24, 0.04), '#c9a877', [0, 0, 0.12]);
    put(box(1.92, 0.88, 0.05, 0.05), '#dcc093', [0, 0, 0.25]);
    put(outline, '#f0b93a', [0, 0, 0.36], { bin: 'gloss' });
    put(orb(0.16, 18), '#f7cf6a', [-0.66, 0, 0.44], { size: [1, 0.9, 0.62] });
    [-0.055, 0.055].forEach((y) => put(orb(0.02, 8), '#2c2536', [-0.68, y, 0.535]));
    for (let i = 0; i < 5; i += 1) put(box(0.07, 0.62 - i * 0.055, 0.03, 0.02), i % 2 ? '#e0475f' : '#2f7fb0', [-0.24 + i * 0.2, 0, 0.475]);
    [-1, 1].forEach((side) => put(box(0.42, 0.06, 0.04, 0.02), '#f7cf6a', [-0.3, side * 0.09, 0.495], { turn: [0, 0, side * 0.5] }));
    [-1, 1].forEach((side) => put(box(0.22, 0.09, 0.07, 0.03), '#2f7fb0', [-0.6, side * 0.17, 0.43]));
  },
};

function lumpy(radius, seed) {
  const geometry = new THREE.IcosahedronGeometry(radius, 3);
  const { position } = geometry.attributes;
  const spot = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    spot.fromBufferAttribute(position, i);
    const { x, y, z } = spot.clone().multiplyScalar(1 / radius);
    spot.multiplyScalar(1 + 0.09 * Math.sin(x * 7 + seed) * Math.sin(y * 7 + seed * 2) + 0.07 * Math.sin(z * 9 + seed));
    position.setXYZ(i, spot.x, spot.y, spot.z);
  }
  geometry.setAttribute('normal', geometry.attributes.position.clone());
  return geometry;
}
function craggy(radius, seed) {
  const geometry = new THREE.IcosahedronGeometry(radius, 1);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const swell = 1 + 0.16 * Math.sin((x / radius) * 3 + seed) * Math.cos((y / radius) * 4 + seed);
    position.setXYZ(i, x * swell, y * swell, z * swell * 0.78);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export const centerOf = (size, at) => [(at % size) - (size - 1) / 2, (size - 1) / 2 - Math.floor(at / size)];

export function piecesOf(plan) {
  const groups = new Map();
  plan.cells.forEach((cell) => { if (cell.kind) groups.set(cell.group, [...(groups.get(cell.group) ?? []), cell]); });
  return [...groups.values()].map((cells) => {
    const [rows, cols] = ['row', 'col'].map((axis) => cells.map((cell) => cell[axis]));
    const [top, left] = [Math.min(...rows), Math.min(...cols)];
    const [tall, wide] = [Math.max(...rows) - top + 1, Math.max(...cols) - left + 1];
    const [x, y] = [left + (wide - 1) / 2 - (plan.size - 1) / 2, (plan.size - 1) / 2 - top - (tall - 1) / 2];
    return { kind: cells[0].kind, cells, top, left, wide, tall, at: [x, y] };
  });
}

const TINTS = {
  carpet: '#e9669f', velvet: '#d9a441', wood: '#5aa7a3', planks: '#ff8a5c', marble: '#a23c7d', checks: '#f0568f', tiles: '#5aa7d6', grass: '#ffd15c', stone: '#8a5fc4', sand: '#ff7f6a', dirt: '#5f8fc4',
};

function leanOf(piece, plan) {
  const { kind, cells, wide, tall } = piece;
  const [cell] = cells;
  if (kind === 'bed') {
    if (wide === 2 && tall === 2) return cell.sides.n ? HALF : -HALF;
    if (tall === 2) return -HALF;
    return cell.sides.w && !cells[1].sides.e ? Math.PI : 0;
  }
  if (KINDS[kind].isLong) return tall > wide ? (kind === 'bench' || kind === 'sofa' ? (cell.sides.e ? HALF : -HALF) : HALF) : 0;
  if (kind !== 'chair') return 0;
  const beside = (way) => ['table', 'piano'].includes(cell.sides[way]?.kind);
  if (beside('s')) return 0;
  if (beside('e')) return HALF;
  if (beside('w')) return -HALF;
  return 0;
}

export function furnish(heap, plan) {
  const { scene } = plan;
  return piecesOf(plan).map((piece, i) => () => {
    const make = MAKERS[piece.kind];
    if (!make) return;
    const [first] = piece.cells;
    heap.at(piece.at, leanOf(piece, plan), (put) => make(put, {
      length: Math.max(piece.wide, piece.tall), deep: Math.min(piece.wide, piece.tall), seed: i + scene.id.length * 3, tint: TINTS[scene.rooms[first.room][1]], isPalm: scene.id === 'beach',
    }));
  });
}

function wallsOf({ size, cells }) {
  const roomAt = (row, col) => (row < 0 || col < 0 || row >= size || col >= size ? undefined : cells[row * size + col].room);
  const runs = [];
  [true, false].forEach((isFlat) => {
    for (let line = 0; line <= size; line += 1) {
      let run;
      for (let i = 0; i <= size; i += 1) {
        const [one, other] = isFlat ? [roomAt(line - 1, i), roomAt(line, i)] : [roomAt(i, line - 1), roomAt(i, line)];
        if (i < size && one !== other) {
          run ??= { isFlat, line, from: i, rooms: [] };
          run.to = i + 1;
          run.rooms.push([one, other]);
        } else if (run) {
          runs.push(run);
          run = undefined;
        }
      }
    }
  });
  return runs;
}

export function raiseWalls(heap, plan) {
  const half = plan.size / 2;
  wallsOf(plan).forEach(({ isFlat, line, from, to }) => {
    const [length, middle] = [to - from + THIN, (from + to) / 2 - half];
    const at = isFlat ? [middle, half - line] : [line - half, -middle];
    const size = isFlat ? [length, THIN] : [THIN, length];
    heap.put(once(`wall ${size}`, () => new THREE.BoxGeometry(...size, WALL - SKIRT)), '#fff3ec', [...at, (WALL + SKIRT) / 2]);
    heap.put(once(`skirt ${size}`, () => new THREE.BoxGeometry(...size, SKIRT)), '#f0b3cf', [...at, SKIRT / 2]);
    heap.put(box(size[0] + 0.03, size[1] + 0.03, 0.05, 0.03, 0.012), '#5b1d50', [...at, WALL + 0.012]);
  });
}

export function signsOf(plan, tall, rim) {
  const { size, cells, scene } = plan;
  const half = size / 2;
  const roomAt = (row, col) => cells[row * size + col]?.room;
  const pole = half + rim - 0.21;
  const aside = (size % 2) / 2;
  const taken = [[aside, pole, 'N'], [aside, -pole, 'S'], [pole, aside, 'E'], [-pole, aside, 'O']].map(([x, y, title]) => ({ x, y, title, wide: 0.36, isPole: true }));
  const rooms = Object.entries(scene.rooms).map(([room, [name]]) => {
    const text = name.replace(/^(el|la|los|las) /, '');
    const title = text[0].toUpperCase() + text.slice(1);
    const wide = tall * (0.62 + title.length * 0.49);
    const choices = [];
    for (let row = 0; row < size; row += 1) {
      for (let from = 0; from < size; from += 1) {
        for (const isLow of [true, false]) {
          let to = from;
          const isEdge = (col) => col < size && roomAt(row, col) === room && roomAt(isLow ? row + 1 : row - 1, col) !== room;
          while (isEdge(to)) to += 1;
          if (to === from || (from && isEdge(from - 1))) continue;
          const line = isLow ? row + 1 : row;
          const isOuter = !(isLow ? row + 1 < size && cells.slice((row + 1) * size + from, (row + 1) * size + to).some((cell) => cell.room) : row > 0 && cells.slice((row - 1) * size + from, (row - 1) * size + to).some((cell) => cell.room));
          const limit = half - wide / 2 + 0.3;
          const x = Math.max(-limit, Math.min(limit, (from + to) / 2 - half));
          const y = half - line - 0.17;
          const clash = taken.some((some) => Math.abs(some.x - x) < (some.wide + wide) / 2 + 0.05 && Math.abs(some.y - y) < tall + 0.05);
          choices.push({ x, y, wide, title, score: Math.min(0, to - from - wide) * 3 + (isOuter ? 1.6 : 0) + (isLow ? 0.5 : 0) - (clash ? 50 : 0) });
        }
      }
    }
    const best = choices.sort((one, other) => other.score - one.score)[0];
    taken.push(best);
    return best;
  });
  const [north, ...poles] = taken.slice(0, 4);
  const above = rooms.filter(({ y }) => y > half - 0.5);
  const room = (x) => Math.min(0.04, ...above.map((some) => Math.abs(some.x - x) - (some.wide + north.wide) / 2));
  const steps = Array.from({ length: size }, (_, i) => aside + (i % 2 ? 1 : -1) * Math.ceil(i / 2)).filter((x) => Math.abs(x) < half);
  north.x = steps.reduce((best, x) => (room(x) > room(best) + 0.01 ? x : best));
  return [...rooms, north, ...poles];
}
export { box, drum, hoop, orb, WALL };
