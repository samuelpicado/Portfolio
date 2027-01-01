import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, rod, surface, TAU } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { along, clamp, createWaker, flat, luck, many, mix, pad, placed, smooth, span, terrain, tinted, tube } from './place-kit.js';
import { bamboo, boulder, broadleaf, dryLeaf, foliage, tree, tuft } from './place-nature.js';
import { createHound } from './place-hound.js';
import { sculptHound } from './place-hound-sculpt.js';

const STRAW = ['#dcd29c', '#d1c78f', '#e5dcae', '#c6c78a'];
const VERGE = ['#a9c866', '#9bbf5e', '#bcd275'];
const SHADE = ['#7fae56', '#8cb95f', '#73a24f'];
const GRAVEL = ['#d3cdc6', '#c6c0ba', '#ded9d2'];
const HEDGE = ['#7fb352', '#95c463', '#6ba048', '#b3cf6c'];
const TIMBER = ['#e6dccb', '#d6c9b4', '#efe7d8'];
const RUST = ['#9c6a58', '#87594d', '#ad7a62', '#7a5a55', '#a3867a'];
const CORAL = ['#ff9f78', '#ff8a68', '#ffb891'];
const HAY = ['#d9c873', '#c9bd66', '#e3d488'];

const WAY = new THREE.CatmullRomCurve3([[0.16, 1.5], [0.3, 1.06], [0.68, 0.62], [0.86, 0.2], [0.62, -0.22], [0.2, -0.56], [-0.02, -0.92], [0.02, -1.4]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(70).map(({ x, z }) => [x, z]);
function roadAt(x, z) {
  let [far, at] = [9, 0];
  WAY.forEach(([a, b], i) => {
    const own = Math.hypot(x - a, z - b);
    if (own < far) [far, at] = [own, i];
  });
  const [a, b] = WAY[Math.max(0, at - 1)];
  const [c, d] = WAY[Math.min(WAY.length - 1, at + 1)];
  return { far, t: at / (WAY.length - 1), side: (c - a) * (z - b) - (d - b) * (x - a) > 0 ? 1 : -1 };
}
const wideAt = (t) => mix(0.34, 0.19, smooth(clamp(t * 1.15)));
const roadHigh = (t) => 0.02 + smooth(clamp((t - 0.3) / 0.7)) * 0.3;
const TRACK = 0.11;
const HUT = { x: -1.3, z: -0.62 };
function slopeAt(x, z) {
  const back = clamp((0.72 - z) / 1.9);
  const field = smooth(back) * 0.72 * span(-x, -0.5, 1.1) + back * 0.16;
  const rise = span(x, 0.95, 1.9) * 0.16 + back * 0.2 * span(x, 0.3, 1.3);
  const level = 1 - span(Math.hypot((x - HUT.x) / 0.5, (z - HUT.z) / 0.3), 0.8, 1.5);
  return mix(field + rise + Math.sin(x * 4.2 + z * 3) * 0.013 + Math.sin(x * 9 - z * 6) * 0.006, 0.53, level);
}
function groundAt(x, z) {
  const { far, t } = roadAt(x, z);
  const wide = wideAt(t);
  const rut = Math.cos(clamp(far / wide) * Math.PI * 2.2) * 0.0055;
  return mix(roadHigh(t) + rut, slopeAt(x, z) + 0.014, span(far, wide * 0.94, wide * 1.55));
}
const on = (x, z, lift = 0) => [x, groundAt(x, z) + lift, z];
function toneAt(x, z) {
  const seed = Math.round(x * 20) + Math.round(z * 20) * 43;
  const pick = (list) => list[Math.floor(luck(seed) * list.length)];
  const { far, t, side } = roadAt(x, z);
  if (far < wideAt(t) * (1.0 + (luck(seed + 2) - 0.5) * 0.16)) return pick(GRAVEL);
  if (far < wideAt(t) * 1.25) return pick(VERGE);
  return side > 0 || z > 0.62 ? pick(SHADE) : Math.sin(x * 5 + z * 3) + Math.sin(z * 8 - x * 2) > 0.7 ? pick(VERGE) : pick(STRAW);
}

function hut() {
  const [wide, deep, post] = [0.34, 0.19, 0.44];
  const pole = (x, z, high, seed) => [box(0.036, high, 0.036), TIMBER[seed % 3], [x, high / 2, z], [0, (seed % 3 - 1) * 0.05, (seed % 2 ? 1 : -1) * 0.012]];
  const ridge = post + 0.17;
  const sheet = (side) => many(5, (i) => {
    const [from, to] = [-wide - 0.14 + i * ((wide * 2 + 0.34) / 5), -wide - 0.14 + (i + 1) * ((wide * 2 + 0.34) / 5) + 0.012];
    const steps = 14;
    const edge = luck(i * 3 + side) * 0.03;
    const line = (t, lift) => Array.from({ length: steps + 1 }, (_, k) => [mix(from, to, k / steps), mix(ridge + 0.012, post - 0.05 - edge * 0.3, t) + Math.cos((k / steps) * TAU * 3.5) * 0.0058 + lift + i * 0.0012, side * mix(0, deep + 0.13 + edge, t)]);
    const rows = side > 0 ? [line(1, 0), line(0.5, 0.003), line(0, 0)] : [line(0, 0), line(0.5, 0.003), line(1, 0)];
    const under = rows.map((row) => row.map(([x, y, z]) => [x, y - 0.005, z]).reverse());
    return [[surface(rows), RUST[(i * 2 + (side > 0 ? 0 : 1)) % 5]], [surface(under), '#6d5350']];
  });
  return [
    ...[[-wide, deep], [wide, deep], [-wide, -deep], [wide, -deep]].map(([x, z], i) => pole(x, z, post, i)), ...[deep, -deep].map((z) => [box(wide * 2 + 0.3, 0.03, 0.03), TIMBER[1], [0.02, post, z]]), ...[-wide, wide].flatMap((x) => [[box(0.028, 0.028, deep * 2 - 0.02), TIMBER[0], [x, post + 0.008, 0]], [box(0.026, 0.15, 0.026), TIMBER[1], [x, post + 0.09, 0]]]),
    ...[-wide - 0.1, -wide * 0.34, wide * 0.34, wide + 0.14].flatMap((x) => [-1, 1].map((side) => along([x, ridge - 0.012, 0], [x, post - 0.058, side * (deep + 0.11)], 0.0105, TIMBER[0], { sides: 5 }))), [box(wide * 2 + 0.32, 0.024, 0.024), TIMBER[1], [0.02, ridge - 0.014, 0]], ...sheet(1), ...sheet(-1),
    ...Array.from({ length: 2 }, (_, i) => [box(wide * 2 + 0.05, 0.03, 0.022), TIMBER[i], [0, 0.09 + i * 0.0, i ? -deep : deep]]), [pad(0.52, 0.016, 0.16, 0.006), TIMBER[2], [0, 0.1, 0]], ...[-1, 1].map((side) => [pad(0.52, 0.075, 0.016, 0.006), TIMBER[side > 0 ? 2 : 0], [0, 0.135, side * 0.076]]), ...[-1, 1].map((side) => [pad(0.016, 0.075, 0.15, 0.006), TIMBER[1], [side * 0.255, 0.135, 0]]), ...[-0.2, 0.2].map((x) => [box(0.028, 0.1, 0.12), TIMBER[1], [x, 0.05, 0]]),
    ...many(16, (i) => [[broadleaf(i * 1.7, { long: 0.08, wide: 0.0055, rise: 0.6, drop: 0.7, steps: 3 }), ['#d9b95f', '#c9a74f', '#e8cd7c'][i % 3], [mix(-0.2, 0.2, luck(i)), 0.145, (luck(i * 3) - 0.5) * 0.1]]]), [pad(0.09, 0.05, 0.08, 0.01), '#f4efe6', [wide - 0.03, 0.14, 0.06]], [pad(0.07, 0.045, 0.07, 0.01), '#efe7d8', [-wide + 0.04, 0.14, 0.06]],
  ];
}

function fence() {
  const posts = [5, 13, 21, 30, 39, 48, 57, 65].map((i) => {
    const [a, b] = [WAY[i - 1], WAY[i + 1]];
    const turn = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const far = wideAt(i / 70) * 1.46 + 0.03;
    return [WAY[i][0] + Math.cos(turn) * far, WAY[i][1] - Math.sin(turn) * far];
  }).filter(([x, z]) => z > -1.16 && z < 1.14);
  return [
    ...posts.map(([x, z], i) => [rod(0.0165, 0.3, 7, 0.0135), ['#9a8d82', '#8a7e75'][i % 2], on(x, z, 0.12), [(i % 3 - 1) * 0.05, 0, (i % 2 ? 1 : -1) * 0.05]]),
    ...posts.slice(1).flatMap(([x, z], i) => [0.1, 0.17, 0.24].flatMap((y) => {
      const [from, to] = [on(posts[i][0], posts[i][1], y), on(x, z, y)];
      return [along(from, to, 0.0028, '#8c8790', { sides: 4 }), ...[0.25, 0.5, 0.75].map((t) => [ball(0.0058, 5, 3), '#7c7782', from.map((value, k) => mix(value, to[k], t))])];
    })),
  ];
}

function horizon() {
  const ridge = (points, z, color, thick = 0.05) => [flat([...points, [points.at(-1)[0], 0], [points[0][0], 0]], thick, 0.012), color, [0, 0.1, z]];
  const bumpy = (from, to, high, seed) => Array.from({ length: 23 }, (_, i) => {
    const t = i / 22;
    return [mix(from, to, t), high * Math.sin(Math.min(1, 0.08 + t * 0.9) * Math.PI) ** 0.8 + Math.sin(t * 9 + seed) * 0.04 + Math.sin(t * 21 + seed * 2) * 0.018 + 0.14];
  });
  return [
    ridge(bumpy(-1.02, 0.92, 1.1, 1), -1.17, '#8fa9e0'), ridge(bumpy(-0.66, 1.34, 0.78, 4), -1.11, '#7b97cf'), ridge(bumpy(-0.94, 0.6, 0.5, 7), -1.05, '#7fae86'),
    ...many(7, (i) => [[boulder(i, 11, 8, 0.07), ['#ffffff', '#fdeee0', '#f6f1fb'][i % 3], [-0.42 + i * 0.085, 1.12 + Math.sin(i * 1.9) * 0.02, -1.06], [], [0.085, 0.05 + luck(i) * 0.02, 0.045]]]), ...many(5, (i) => [[boulder(i + 9, 11, 8, 0.07), ['#ffffff', '#fdeee0'][i % 2], [0.56 + i * 0.075, 0.92 + Math.sin(i * 2.3) * 0.015, -1.02], [], [0.066, 0.04, 0.04]]]),
  ];
}

function growth() {
  const free = (x, z, room = 1.5) => roadAt(x, z).far > wideAt(roadAt(x, z).t) * room;
  const hedge = [[1.42, 0.34, 0.2], [1.46, 0.02, 0.24], [1.3, -0.3, 0.24], [1.04, -0.56, 0.24], [0.72, -0.78, 0.22], [0.5, -1.0, 0.18], [1.72, -0.16, 0.26], [1.5, -0.66, 0.28], [1.1, -0.92, 0.26], [1.9, -0.62, 0.26]];
  return [
    ...hedge.flatMap(([x, z, size], i) => {
      const tall = 1.1 + luck(i) * 0.5;
      const [a, b, c] = on(x, z, size * tall * 0.52);
      return [[boulder(i * 2 + 1, 10, 8, 0.16), HEDGE[2], [a, b, c], [0, i, 0], [size * 1.02, size * tall * 0.8, size * 0.9], { sway: 0.2 }], ...foliage([a, b, c], [size * 1.02, size * tall * 0.8, size * 0.9], 96, size * 0.46, i * 3 + 1, HEDGE, { sway: 0.2 }, { lump: i * 2 + 1, rough: 0.16, turn: i })];
    }), ...bamboo(on(1.62, -0.28, -0.03), { count: 11, spread: 0.24, tall: 1.5, seed: 4, greens: ['#a9b85a', '#8fa94f', '#bcc76a'], leaves: ['#b9cf62', '#a3c256', '#cfdc7c'] }), ...bamboo(on(1.16, -0.74, -0.03), { count: 9, spread: 0.2, tall: 1.3, seed: 9, greens: ['#a9b85a', '#8fa94f'], leaves: ['#b9cf62', '#a3c256', '#cfdc7c'] }),
    ...tree(on(1.94, -0.94, -0.04), { tall: 1.62, leanX: -0.1, crown: 0.42, squat: 0.66, seed: 3, greens: CORAL, bark: '#9d8c82', moss: '#7f7068', lumps: 9 }), ...tree(on(-1.98, -1.0, -0.04), { tall: 1.24, leanX: 0.05, crown: 0.4, seed: 8, greens: ['#5f8f52', '#6fa05c', '#527f49'], bark: '#857a70' }), ...tree(on(-0.62, -1.02, -0.04), { tall: 0.9, crown: 0.26, seed: 5, greens: ['#6f9f58', '#80b064', '#5f8c4c'], bark: '#857a70', wide: 0.034, lumps: 7 }),
    ...many(120, (i) => {
      const [x, z] = [mix(-2.14, 0.5, luck(i * 2.3)), mix(-1.1, 0.72, luck(i * 3.7 + 2))];
      const { side } = roadAt(x, z);
      return side < 0 && free(x, z, 1.62) && Math.hypot((x - HUT.x) / 0.44, (z - HUT.z) / 0.28) > 1 ? tuft(on(x, z, -0.008), 0.07 + luck(i) * 0.045, i, i % 4 ? HAY : VERGE, 5, { steps: 3, sway: 2 }) : [];
    }),
    ...many(34, (i) => {
      const [x, z] = [mix(-2.1, 2.1, luck(i * 4.1)), mix(0.6, 1.14, luck(i * 2.9 + 1))];
      return free(x, z, 1.3) ? tuft(on(x, z, -0.008), 0.06 + luck(i) * 0.04, i, SHADE, 5, { steps: 3 }) : [];
    }),
    ...[[-1.02, 0.44, 0.34], [-0.62, 0.3, 0.26], [-1.58, 0.24, 0.24], [-0.34, 0.56, 0.22]].flatMap(([x, z, tall], i) => [
      ...many(3, (k) => [along(on(x, z, -0.01), [x + (k - 1) * tall * 0.32, groundAt(x, z) + tall * (0.8 + k * 0.1), z + (k % 2 ? 0.04 : -0.03)], 0.007, '#7d6a52', { sides: 5, thin: 0.004 })]),
      ...many(13, (k) => {
        const t = 0.3 + (k / 13) * 0.72;
        const arm = k % 3;
        return [[broadleaf(k * 2.1 + i, { long: 0.095, wide: 0.032, rise: 0.25, drop: 0.5, steps: 5 }), ['#5f9a4c', '#74ad58', '#4f8942'][k % 3], [x + (arm - 1) * tall * 0.32 * t, groundAt(x, z) + tall * (0.8 + arm * 0.1) * t, z + (arm % 2 ? 0.04 : -0.03) * t], [], 1, { sway: 0.4 }]];
      }),
    ]),
    ...many(70, (i) => {
      const at = WAY[Math.floor(luck(i * 1.9) * 66)];
      const [x, z] = [at[0] + (luck(i * 3.3) - 0.5) * 0.66, at[1] + (luck(i * 5.1) - 0.5) * 0.2];
      return Math.abs(z) < 1.14 && roadAt(x, z).far > TRACK ? [[boulder(i, 7, 5, 0.2), ['#b9b2ab', '#e8e4de', '#a39d98'][i % 3], on(x, z, 0.001), [i, i * 2, 0], 0.007 + luck(i * 7) * 0.012]] : [];
    }),
    ...many(20, (i) => {
      const [x, z] = [mix(-2.0, 1.9, luck(i * 6.1)), mix(0.4, 1.1, luck(i * 2.7))];
      return roadAt(x, z).far > TRACK ? [dryLeaf(on(x, z, 0.01), 0.026 + luck(i) * 0.014, i, ['#c9974f', '#b57f45', ...CORAL])] : [];
    }),
    ...[[1.86, 0.5, 0.11], [1.66, 0.62, 0.07], [-1.94, 0.5, 0.09]].map(([x, z, size], i) => [boulder(i + 4, 11, 8, 0.18), '#a7a3a0', on(x, z, size * 0.3), [0, i, 0], [size * 1.2, size * 0.8, size]]),
  ];
}

export const shapes = {
  body: () => [
    [terrain(groundAt, toneAt, { wide: 104, deep: 60, lip: (x, z) => (z > 1 && roadAt(x, z).far < 0.36 ? '#cfc8c0' : '#9fb95f'), side: '#a9907a' }), '#ffffff'], ...horizon(), ...placed(hut(), [HUT.x, 0.535, HUT.z], 0.3, 1.16), ...fence(), ...growth(),
  ],
  bird: () => [
    [ball(0.02, 9, 7), '#5b6a8f', [0, 0, 0], [], [0.8, 0.8, 1.9]], [ball(0.0145, 8, 6), '#4b5a80', [0, 0.008, 0.038]], [rod(0.0045, 0.018, 5, 0.001).rotateX(Math.PI / 2), '#ffb347', [0, 0.006, 0.058]], [flat([[-0.011, 0], [0.011, 0], [0.02, 0.045], [0, 0.034], [-0.02, 0.045]], 0.003).rotateX(-Math.PI / 2), '#4b5a80', [0, 0, -0.03]], [ball(0.0138, 7, 5), '#f4d9c4', [0, -0.005, 0.01], [], [0.8, 0.7, 1.7]],
  ],
  wing: () => [[surface([[[0, 0, 0.022], [0.05, 0.008, 0.02], [0.1, 0, -0.012]], [[0, 0, -0.02], [0.05, 0.006, -0.022], [0.1, 0, -0.022]]]), '#6b7ba3']],
  hound: () => sculptHound({ collar: 'satin' }),
};

export function createRoad(kit, ink, crowded, made) {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(made.body, ink));
  const seat = new THREE.Object3D();
  const crowdOf = (shape, count) => {
    const mesh = new THREE.InstancedMesh(shape, crowded, count);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const petals = crowdOf(dressed([[dryLeaf([0, 0, 0], 1, 1)[0], '#ffffff', [0, 0, 0], [], 1, { isDyed: true }]]), 20);
  Array.from({ length: 20 }, (_, i) => petals.setColorAt(i, new THREE.Color(CORAL[i % 3])));
  const dust = crowdOf(dressed([[boulder(3, 9, 7, 0.1), '#efe8de']]), 10);

  const hound = createHound(made.hound, { size: 0.9 });
  root.add(hound.root);
  const birds = Array.from({ length: 3 }, (_, i) => {
    const own = new THREE.Group();
    own.add(new THREE.Mesh(made.bird, ink));
    const wings = [-1, 1].map((side) => {
      const wing = new THREE.Mesh(made.wing, ink);
      wing.scale.x = side;
      own.add(wing);
      return { wing, side };
    });
    root.add(own);
    return { own, wings, home: [HUT.x + [-0.2, 0.06, 0.3][i], 1.262 - [0.0, 0.0, 0.0][i], HUT.z - [-0.058, 0.02, 0.09][i]], turn: [0.5, -0.4, 0.9][i] };
  });
  const spotAt = (t) => {
    const at = clamp(t) * (WAY.length - 1);
    const i = Math.min(WAY.length - 2, Math.floor(at));
    return [mix(WAY[i][0], WAY[i + 1][0], at - i), mix(WAY[i][1], WAY[i + 1][1], at - i)];
  };

  const wake = createWaker(1.3);
  return { root, live(time, news) {
    const level = wake(news);
    const { since, still } = news;
    const clock = still ? 1 : time;
    const shown = since > 0 && since < 6.2 && !still;
    const trip = shown ? smooth(clamp((since - 0.1) / 2.5)) - smooth(clamp((since - 3.1) / 2.5)) : 0;
    const speed = shown ? Math.max(clamp(since * 3) * clamp((2.6 - since) * 2.4), clamp((since - 3.1) * 3) * clamp((5.6 - since) * 2.4)) : 0;
    const t = 0.2 + trip * 0.56;
    const [x, z] = spotAt(t);
    const [ax, az] = spotAt(t + 0.02);
    const ahead = Math.atan2(ax - x, az - z);
    const back = ahead + Math.PI;
    const turned = shown ? smooth(clamp((since - 2.5) / 0.6)) : 1;
    const start = shown ? smooth(clamp(since / 0.35)) : 0;
    const rest = -0.5;
    const spin = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
    hound.perch(groundAt, x, z, shown ? spin(spin(spin(rest, ahead, start), back, turned), rest, smooth(clamp((since - 5.5) / 0.5))) : rest);
    hound.pose({ time: clock, run: speed, wag: still ? 0 : 0.5 + speed * 0.3, look: still ? 0.2 : Math.sin(clock * 0.45) * 0.55 * (1 - speed), sniff: still ? 0 : smooth(clamp(Math.sin(clock * 0.6) * 2.4 - 0.9)) * (1 - speed), pant: 0.35 + speed });
    for (let i = 0; i < 10; i += 1) {
      const age = (clock * 1.7 + i / 10) % 1;
      const size = speed * Math.sin(age * Math.PI) * (0.02 + luck(i) * 0.016);
      seat.position.set(x + (luck(i * 3) - 0.5) * 0.1 - Math.sin(hound.root.rotation.y) * (0.14 + age * 0.14), groundAt(x, z) + 0.015 + age * 0.05, z + (luck(i * 5) - 0.5) * 0.08 - Math.cos(hound.root.rotation.y) * (0.14 + age * 0.14));
      seat.rotation.set(0, i, 0);
      seat.scale.setScalar(Math.max(0.0001, size));
      seat.updateMatrix();
      dust.setMatrixAt(i, seat.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 20; i += 1) {
      const fall = (clock * (0.07 + luck(i) * 0.035) + luck(i + 11)) % 1;
      const px = clamp(1.78 + (luck(i + 5) - 0.5) * 0.7 - fall * 0.5 + Math.sin(clock * 0.9 + i) * 0.1 * (1 - fall), -2, 2.12);
      const pz = -0.86 + fall * (0.5 + luck(i + 8) * 1.1) + Math.cos(clock * 0.8 + i) * 0.05;
      seat.position.set(px, mix(1.5, groundAt(px, clamp(pz, -1.1, 1.1)) + 0.012, clamp(fall * 1.1)), pz);
      seat.rotation.set(Math.sin(clock * 2 + i) * (fall > 0.9 ? 0.1 : 1), i + clock * 0.9, Math.cos(clock * 1.6 + i) * (fall > 0.9 ? 0.1 : 0.9));
      seat.scale.setScalar(0.032 * Math.max(0.001, clamp(fall * 9) * clamp((1 - fall) * 12)) * level);
      seat.updateMatrix();
      petals.setMatrixAt(i, seat.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    birds.forEach(({ own, wings, home, turn }, i) => {
      const fly = shown ? clamp((since - i * 0.16) / 5.2) : 0;
      const air = fly > 0 && fly < 1 ? Math.min(1, Math.sin(fly * Math.PI) * 2.2) : 0;
      const way = turn + smooth(fly) * TAU;
      own.position.set(home[0] + Math.sin(way) * 0.75 * air - Math.sin(turn) * 0.0, home[1] + air * (0.3 + i * 0.07) + (air || still ? 0 : Math.max(0, Math.sin(clock * 2.1 + i * 2) - 0.86) * 0.06), home[2] + 0.1 * air + Math.cos(way) * 0.34 * air);
      own.rotation.set(air ? -0.1 : -0.12, air ? way + Math.PI / 2 : turn + (still ? 0 : Math.sin(clock * 0.8 + i * 2) * 0.5), air * -0.25);
      wings.forEach(({ wing, side }) => {
        wing.rotation.set(0, side * mix(1.15, 0, air), side * mix(-0.35, Math.sin(clock * 17 + i) * 0.75, air));
        wing.scale.set(side * mix(0.55, 1, air), 1, 1);
      });
    });
  } };
}
