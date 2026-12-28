import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { board } from '../../lobby/lobby-paint.js';
import { clamp, mix, smooth, span } from './pair-acts.js';

const [WIDE, LONG] = [0.64, 0.95];
const KEEL = 0.13;
const FIN = WIDE - 0.1;
const FLAT = Math.PI * 0.985;
const TURN = Math.PI * 2;

function paintSheet() {
  const [canvas, context] = board(512, 760, '#fffaf2');
  context.fillStyle = '#bcd6f2';
  for (let y = 92; y < 760; y += 34) context.fillRect(0, y, 512, 3);
  context.fillStyle = '#ff9dbd';
  context.fillRect(70, 0, 3, 760);
  context.fillRect(78, 0, 3, 760);
  context.fillStyle = '#ffffff';
  [150, 380, 610].forEach((y) => {
    context.beginPath();
    context.arc(34, y, 13, 0, Math.PI * 2);
    context.fill();
  });
  context.strokeStyle = 'rgba(126, 76, 110, .3)';
  context.lineWidth = 2;
  [150, 380, 610].forEach((y) => {
    context.beginPath();
    context.arc(34, y, 13, 0, Math.PI * 2);
    context.stroke();
  });
  const heart = (x, y, size, color) => {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y + size);
    context.bezierCurveTo(x - size * 1.7, y - size * 0.2, x - size * 0.8, y - size * 1.3, x, y - size * 0.35);
    context.bezierCurveTo(x + size * 0.8, y - size * 1.3, x + size * 1.7, y - size * 0.2, x, y + size);
    context.fill();
  };
  [[430, 60, 22], [160, 236, 13], [396, 330, 17], [214, 470, 12], [440, 560, 14], [150, 664, 18], [330, 690, 11]].forEach(([x, y, size], i) => heart(x, y, size, ['#ff5a97', '#ffb0c8', '#d5156c'][i % 3]));
  context.strokeStyle = '#8a78ea';
  context.lineCap = 'round';
  context.lineWidth = 4;
  [[110, 118, 5], [110, 186, 7], [110, 288, 4], [110, 390, 7], [110, 526, 6], [110, 594, 3]].forEach(([x, y, many]) => {
    context.beginPath();
    for (let i = 0; i <= many * 12; i += 1) context.lineTo(x + i * 4.2, y + Math.sin(i * 0.9 + many) * 7 * (0.6 + 0.4 * Math.sin(i * 0.31)));
    context.stroke();
  });
  return canvas;
}

const over = ([x, z], [ax, az], [dx, dz]) => (z - az) * dx - (x - ax) * dz;
const mirrored = ([x, z], [ax, az], [dx, dz]) => {
  const along = (x - ax) * dx + (z - az) * dz;
  return [2 * (ax + dx * along) - x, 2 * (az + dz * along) - z];
};

function halve(spots, sideOf) {
  const [low, high] = [[], []];
  spots.forEach((spot, i) => {
    const next = (i + 1) % spots.length;
    const [a, b] = [sideOf(spot, i), sideOf(spots[next], next)];
    if (a <= 1e-6) low.push(spot);
    if (a >= -1e-6) high.push(spot);
    if (a * b >= -1e-9) return;
    const cut = spot.map((value, axis) => mix(value, spots[next][axis], a / (a - b)));
    low.push(cut);
    high.push(cut);
  });
  return [low, high];
}

function facetsOf(outline, folds) {
  let facets = [{ flat: outline, turned: [] }];
  folds.forEach((fold, k) => {
    facets = facets.flatMap((facet) => {
      const now = facet.flat.map((spot) => facet.turned.reduce((own, i) => mirrored(own, folds[i].from, folds[i].way), spot));
      const [kept, moved] = halve(facet.flat, (_, i) => over(now[i], fold.from, fold.way));
      return [[kept, facet.turned], [moved, [...facet.turned, k]]].filter(([list]) => list.length > 2).map(([flat, turned]) => ({ flat, turned }));
    });
  });
  return facets;
}

const fan = (list) => list.slice(2).flatMap((spot, i) => [list[0], list[i + 1], spot]);

function createPlane() {
  const slant = (degrees) => [Math.sin((degrees * Math.PI) / 180), -Math.cos((degrees * Math.PI) / 180)];
  const folds = [{ from: [0, LONG], way: slant(45) }, { from: [0, LONG], way: slant(22.5) }];
  const outline = [[0, LONG], [WIDE, LONG], [WIDE, -LONG], [KEEL, -LONG], [0, -LONG]];
  const halves = facetsOf(outline, folds).flatMap(({ flat, turned }) => {
    const settled = (spot) => turned.reduce((own, i) => mirrored(own, folds[i].from, folds[i].way), spot)[0];
    const [inner, rest] = halve(flat, (spot) => settled(spot) - KEEL);
    return [inner, ...halve(rest, (spot) => settled(spot) - FIN)].filter((list) => list.length > 2).map((list) => ({ list, turned }));
  });
  const corners = [1, -1].flatMap((side) => halves.flatMap(({ list, turned }) => fan(list).map((flat) => ({ flat, turned, side }))));
  const [spot, foot, axis] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const place = ({ flat, turned, side }, t, out, at) => {
    spot.set(flat[0], 0, flat[1]);
    folds.forEach((fold, i) => {
      if (!turned.includes(i)) return;
      const angle = FLAT * smooth(span(t, i * 0.27, 0.3 + i * 0.27));
      foot.set(fold.from[0], 0, fold.from[1]);
      axis.set(fold.way[0], 0, fold.way[1]);
      spot.sub(foot).applyAxisAngle(axis, -angle).add(foot);
    });
    const [dip, wing] = [smooth(span(t, 0.56, 0.8)), smooth(span(t, 0.66, 1))];
    const [steep, dihedral, fin] = [dip * 1.4, wing * 0.16 + Math.sin(wing * Math.PI) * 0.34, wing * 1.25];
    const x = Math.max(0, spot.x);
    let [aside, high] = [Math.min(x, KEEL) * Math.cos(steep), -(KEEL - Math.min(x, KEEL)) * Math.sin(steep)];
    const level = clamp(x - KEEL, 0, FIN - KEEL);
    aside += level * Math.cos(dihedral);
    high += level * Math.sin(dihedral);
    const last = Math.max(0, x - FIN);
    aside += last * Math.cos(fin);
    high += last * Math.sin(fin);
    out[at] = side * aside;
    out[at + 1] = high + spot.y * (1 - dip * 0.4);
    out[at + 2] = spot.z;
  };
  return { corners, place };
}

function createBoat() {
  const points = {
    prow: [[0, LONG], [0, 0.5, 1.16]], stern: [[0, -LONG], [0, 0.5, -1.16]],
    front: [[WIDE, 0.42], [0.5, 0.31, 0.4]], back: [[WIDE, -0.42], [0.5, 0.31, -0.4]],
    bow: [[0, 0.62], [0, 0, 0.74]], rear: [[0, -0.62], [0, 0, -0.74]],
    chine: [[0.3, 0.42], [0.25, 0, 0.42]], heel: [[0.3, -0.42], [0.25, 0, -0.42]],
    seam: [[0.46, 0], [0.4, 0.13, 0]], tuck: [[WIDE, LONG], [0.38, 0.12, 0.06]], tail: [[WIDE, -LONG], [0.38, 0.12, -0.06]],
    top: [[0.02, 0], [0, 0.94, 0]], fore: [[0.05, 0.3], [0.05, 0.03, 0.32]], aft: [[0.05, -0.3], [0.05, 0.03, -0.32]], foot: [[0.14, 0], [0.11, 0.03, 0]],
  };
  const faces = [
    ['prow', 'front', 'chine', 0], ['prow', 'chine', 'bow', 0], ['stern', 'heel', 'back', 0], ['stern', 'rear', 'heel', 0],
    ['front', 'back', 'heel', 0], ['front', 'heel', 'chine', 0], ['bow', 'chine', 'heel', 0], ['bow', 'heel', 'rear', 0],
    ['prow', 'front', 'tuck', 1.5], ['front', 'back', 'seam', 1], ['back', 'stern', 'tail', 1.5],
    ['top', 'fore', 'foot', 0], ['top', 'foot', 'aft', 0],
  ];
  const corners = [1, -1].flatMap((side) => faces.flatMap(([a, b, c, out]) => [a, b, c].map((name) => ({ flat: points[name][0], goal: points[name][1], side, out, isSail: ['top', 'fore', 'aft', 'foot'].includes(name) }))));
  const place = ({ flat, goal, side, out, isSail }, t, list, at) => {
    const [curl, pinch, rise] = [smooth(span(t, 0, 0.42)), smooth(span(t, 0.3, 0.78)), smooth(span(t, 0.66, 1))];
    const part = isSail ? rise : pinch;
    const roll = isSail ? 0 : Math.sin(curl * Math.PI) * 0.12 + curl * (1 - pinch) * flat[0] * 0.5;
    const spring = isSail ? 1 + Math.sin(rise * Math.PI) * 0.18 : 1;
    list[at] = side * (mix(flat[0] * (1 - curl * 0.12), goal[0], part) + out * 0.016 * pinch);
    list[at + 1] = mix(roll + (isSail ? 0.03 * curl : 0), goal[1] * spring, part) - out * 0.006 * pinch;
    list[at + 2] = mix(flat[1], goal[2], part);
  };
  return { corners, place };
}

export function createPaper(kit) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const map = kit.toTexture(paintSheet());
  const material = crafted(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.05 }), { size: 0.9, depth: 0.24, rim: 0.2, isPaper: true });
  const shapes = Object.fromEntries(Object.entries({ plane: createPlane(), boat: createBoat() }).map(([name, { corners, place }]) => {
    const geometry = new THREE.BufferGeometry();
    const spots = new Float32Array(corners.length * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(corners.length * 3), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(({ flat: [x, z], side }) => [0.5 + (side * x) / WIDE / 2, 0.5 + z / LONG / 2]), 2));
    const mesh = new THREE.Mesh(geometry, material);
    Object.assign(mesh, { castShadow: true, receiveShadow: true, frustumCulled: false, visible: false });
    root.add(mesh);
    let shown = -1;
    const fold = (t) => {
      if (t === shown) return;
      shown = t;
      corners.forEach((corner, i) => place(corner, t, spots, i * 3));
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
    };
    return [name, { mesh, fold }];
  }));
  root.visible = false;
  return {
    root,
    move({ kind, grown = 0, folded = 0, toss = 1, x, y, z, turn, pitch, roll }) {
      root.visible = Boolean(kind) && grown > 0.001;
      if (!root.visible) return;
      Object.entries(shapes).forEach(([name, { mesh, fold }]) => {
        mesh.visible = name === kind;
        if (mesh.visible) fold(folded);
      });
      const drift = (1 - grown) * (1 - folded);
      root.position.set(x + Math.cos(turn) * drift * 0.5, y + Math.sin(grown * Math.PI) * 0.34 * toss + drift * 0.3 * toss, z - Math.sin(turn) * drift * 0.5);
      root.rotation.set(pitch - Math.sin(grown * Math.PI) * 0.5 * toss, turn + drift * 2.4, roll + Math.sin(grown * TURN) * 0.3 * (1 - grown) * toss);
      root.scale.setScalar(Math.max(0.001, grown));
    },
  };
}
