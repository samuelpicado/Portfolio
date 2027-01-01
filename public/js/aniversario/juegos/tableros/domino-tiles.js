import { band, stadium, trough } from '../base/table-carve.js';
import { joined, THREE } from '../base/table-set.js';

export const HALF = 0.22;
const [LONG, WIDE, ROUND, SOFT] = [0.98, 0.475, 0.11, 0.05];
const QUARTER = Math.PI / 2;
const CURVE = 7;
const SEAM = -0.035;
const [PIP, DEEP, APART] = [0.098, 0.062, 0.232];
const IVORY = '#fff8ee';
const ROSE = '#e0068f';
const PALE = '#ffc9e6';
const INKS = ['', '#e0008f', '#7a35c9', '#078a84', '#d63b2a', '#2560d4', '#4a1443'];
const DOTS = {
  2: [[-1, 1], [1, -1]],
  3: [[-1, 1], [0, 0], [1, -1]],
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  6: [[-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1]],
};
export const SET = Array.from({ length: 7 }, (_, one) => Array.from({ length: 7 - one }, (_ignored, more) => [one, one + more])).flat();

function tinted(parts) {
  const geometry = joined(parts.map(([source, , place]) => [source, place]));
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  let from = 0;
  parts.forEach(([source, color]) => {
    const many = source.index ? source.index.count : source.attributes.position.count;
    const coat = typeof color === 'string' ? new THREE.Color(color) : undefined;
    for (let i = from; i < from + many; i += 1) (coat ?? color(position.getX(i), position.getY(i), position.getZ(i))).toArray(colors, i * 3);
    from += many;
  });
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const outline = (inset) => [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]].flatMap(([x, y, turn]) => Array.from({ length: CURVE + 1 }, (_, i) => {
  const [cos, sin] = [Math.cos((turn + i / CURVE) * QUARTER), Math.sin((turn + i / CURVE) * QUARTER)];
  return [x * (LONG - ROUND) + cos * (ROUND - inset), y * (WIDE - ROUND) + sin * (ROUND - inset), cos, sin];
}));

function shell() {
  const bend = Array.from({ length: 6 }, (_, i) => (i / 5) * QUARTER);
  const rings = [
    ...bend.map((angle) => [SOFT * (1 - Math.sin(angle)), SOFT * (1 - Math.cos(angle)) - HALF, Math.sin(angle), -Math.cos(angle)]),
    [0, SEAM - 0.018, 1, 0], [0.016, SEAM - 0.004, 0.8, 0.6], [0.016, SEAM + 0.004, 0.8, -0.6], [0, SEAM + 0.018, 1, 0],
    ...bend.map((angle) => [SOFT * (1 - Math.cos(angle)), HALF - SOFT * (1 - Math.sin(angle)), Math.cos(angle), Math.sin(angle)]),
  ];
  const [places, normals, faces] = [[], [], []];
  rings.forEach(([inset, z, out, up]) => outline(inset).forEach(([x, y, cos, sin]) => {
    places.push(x, y, z);
    normals.push(cos * out, sin * out, up);
  }));
  const many = (CURVE + 1) * 4;
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let i = 0; i < many; i += 1) {
      const [a, b, c, d] = [ring * many + i, ring * many + ((i + 1) % many), (ring + 1) * many + ((i + 1) % many), (ring + 1) * many + i];
      faces.push(a, b, c, a, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}
const capOf = (holes = []) => {
  const shape = new THREE.Shape(outline(SOFT).map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(...holes);
  return new THREE.ShapeGeometry(shape, 11);
};
const dish = (radius, deep) => Array.from({ length: 6 }, (_, i) => [(i / 5) * radius, deep * ((i / 5) ** 2 - 1)]);

export function buildTile(kit, [one, other]) {
  const coats = Object.fromEntries(Object.entries({
    ivory: IVORY, rose: ROSE, dark: '#7d1457', gap: '#b98a9c',
  }).map(([name, color]) => [name, new THREE.Color(color)]));
  const spots = [one, other].flatMap((value, k) => (DOTS[value] ?? []).map(([across, up]) => [(k ? 0.47 : -0.47) + across * APART, up * APART, INKS[value]]));
  const bowl = trough(dish(PIP, DEEP), 0, 22);
  const heart = kit.heartShape(0.37, 0.3).rotateZ(-QUARTER);
  const petal = kit.heartShape(0.25, 0.24).translate(0, 0.165, 0);
  const small = kit.heartShape(0.13, 0.3);
  const back = new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0, -HALF);
  const behind = (geometry) => geometry.applyMatrix4(back);
  return tinted([
    [shell(), (x, y, z) => (Math.abs(z - SEAM) < 0.01 ? (z < SEAM ? coats.dark : coats.gap) : z < SEAM ? coats.rose : coats.ivory)],
    [capOf([...spots.map(([x, y]) => stadium(x, y, PIP, 0)), stadium(0, 0, 0.02, 0.29)]), IVORY, [0, 0, HALF]],
    [trough(dish(0.02, 0.022), 0.29, 14), '#9c6c86', [0, 0, HALF]],
    ...spots.map(([x, y, ink]) => [bowl, ink, [x, y, HALF]]),
    ...[one, other].flatMap((value, k) => (value === 1 ? [[heart, INKS[1], [k ? 0.47 : -0.47, 0, HALF - 0.008]]] : [])),
    [new THREE.SphereGeometry(0.056, 20, 12).scale(1, 1, 0.55), '#eaa83a', [0, 0, HALF]],
    [behind(capOf()), ROSE],
    [behind(band(1.68, 0.67, 0.1, 0.022, 0.012).translate(0, 0, 0.003)), PALE],
    ...[0, 1, 2, 3].map((turn) => [behind(petal.clone().rotateZ(turn * QUARTER).translate(0, 0, -0.004)), PALE]),
    ...[-1, 1].map((side) => [behind(small.clone().rotateZ(side * QUARTER).translate(side * 0.58, 0, -0.002)), PALE]),
  ]);
}
