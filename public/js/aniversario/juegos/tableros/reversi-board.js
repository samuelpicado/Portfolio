import { FINE } from '../../comun/sharpness.js';
import {
  band, lipOf, paintSeats, paintWood, stadium, trough,
} from '../base/table-carve.js';
import { blank } from '../base/table-stage.js';
import {
  drawHeart, flat, joined, lathe, rounded, slab, TAU, THREE,
} from '../base/table-set.js';

export const WIDE = 10.96;
export const TALL = 8.92;
export const THICK = 0.56;
export const HIGH = 0.17;
export const ROUND = 0.41;
const EDGE = 0.07;
const RACK = { away: 4.72, radius: 0.47, long: 2.84, deep: 0.42 };
const SIDES = [-1, 1];

export const stallOf = (side, i) => [side * RACK.away, -RACK.long - 0.1 + i * 0.196, EDGE + 0.01];
export const tagSpot = (side) => [side * RACK.away, side * 3.9, EDGE + 0.02];

function carved(wide, tall, radius, grow, hasRoom) {
  const shape = rounded(wide, tall, radius);
  SIDES.forEach((side) => shape.holes.push(stadium(side * RACK.away, 0, RACK.radius + grow, RACK.long)));
  if (hasRoom) shape.holes.push(rounded(8.02, 8.02, 0.08, THREE.Path));
  return shape;
}
const GUTTER = Array.from({ length: 21 }, (_, i) => {
  const away = (1 - (1 - i / 20) ** 1.8) * RACK.radius;
  return [away, -RACK.deep * Math.sqrt(1 - (away / RACK.radius) ** 2.6)];
});
const rackOf = (profile, sides, segments) => joined(sides.map((side) => [trough(profile, RACK.long, segments), [side * RACK.away, 0, EDGE]]));

function disc() {
  const half = lathe([[0.3, 0], [0.395, 0], [ROUND, 0.018], [ROUND - 0.004, 0.05], [0.372, HIGH / 2], [0.342, HIGH / 2], [0.322, HIGH / 2 - 0.026], [0.3, HIGH / 2 - 0.026], [0.284, HIGH / 2 - 0.012], [0, HIGH / 2 - 0.018]], { segments: 72, bevel: 0.01 });
  return half;
}
export function faceOf(stage) {
  return stage.model('reversi-face', () => {
    const base = HIGH / 2 - 0.018;
    const geometry = joined([[disc(), undefined], [stage.kit.heartShape(0.35, 0.26).translate(0, 0, base), undefined]]);
    const { position } = geometry.attributes;
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const away = Math.hypot(x, y);
      let tone = 1;
      if (away > 0.283 && away < 0.34 && z < HIGH / 2 - 0.008) tone = 0.52;
      else if (away > 0.372 && z < 0.03) tone = 0.72;
      else if (away < 0.25 && z > base + 0.001) tone = Math.min(1, 0.6 + (z - base) * 26);
      colors.fill(tone, i * 3, i * 3 + 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  });
}

const PARTS = {
  body: () => flat(slab(carved(WIDE, TALL, 0.5, 0), 0.34, 0.05, { segments: 6, curve: 32 })),
  frame: () => flat(slab(carved(WIDE - 0.02, TALL - 0.02, 0.5, 0.01, true), 0.05, 0.03, { segments: 5, curve: 32, size: [WIDE, TALL] })),
  under: () => slab(rounded(WIDE - 0.02, TALL - 0.02, 0.5), 0.1, 0.03, { segments: 3, curve: 32 }),
  gutters: () => rackOf(GUTTER, SIDES, 64),
  lipNear: () => rackOf(lipOf(RACK.radius, 0.06), [-1], 80),
  lipFar: () => rackOf(lipOf(RACK.radius, 0.06), [1], 80),
  belt: () => band(WIDE + 0.03, TALL + 0.03, 0.515, 0.08, 0.045),
  inlay: () => band(WIDE - 0.24, TALL - 0.24, 0.4, 0.04, 0.03),
  border: () => band(8.16, 8.16, 0.12, 0.055, 0.03),
};
const modelOf = (stage, name) => stage.model(`reversi-${name}`, PARTS[name]);
export const pieces = (stage) => [...Object.keys(PARTS).map((name) => () => modelOf(stage, name)), () => faceOf(stage)];

const paintFrame = () => blank(FINE, Math.round((FINE * TALL) / WIDE), (brush) => {
  const board = { wide: WIDE, tall: TALL };
  paintWood(brush, { ...board, seed: 47, knots: [[-2.4, 4.3, 0.4], [3.3, -4.25, 0.36]] });
  paintSeats(brush, board, SIDES.map((side) => [side * RACK.away, 0, RACK.radius + 0.05, RACK.long]));
});

function paintFuzz(side) {
  return blank(side, side, (brush) => {
    for (let i = 0; i < 5200; i += 1) {
      const [x, y, lean, long] = [Math.random() * side, Math.random() * side, Math.random() * 0.9 - 0.45, 2 + Math.random() * 4];
      brush.strokeStyle = i % 2 ? 'rgba(255, 194, 236, .06)' : 'rgba(36, 0, 32, .075)';
      brush.lineWidth = 1.1;
      [0, x + long > side ? -side : 0].forEach((shift) => {
        brush.beginPath();
        brush.moveTo(x + shift, y);
        brush.lineTo(x + shift + long * Math.cos(lean), y + long * Math.sin(lean));
        brush.stroke();
      });
    }
  });
}
function paintWell(cell) {
  return blank(cell, cell, (brush) => {
    const pad = cell * 0.026;
    const room = new Path2D();
    room.roundRect(pad, pad, cell - pad * 2, cell - pad * 2, cell * 0.05);
    const around = new Path2D();
    around.rect(-cell, -cell, cell * 3, cell * 3);
    around.addPath(room);
    brush.save();
    brush.clip(room);
    [['rgba(22, 0, 22, .8)', 0.02, 0.035, 0.1], ['rgba(255, 190, 236, .2)', -0.008, -0.012, 0.03]].forEach(([color, x, y, blur]) => {
      brush.shadowColor = color;
      brush.shadowBlur = cell * blur;
      brush.shadowOffsetX = cell * x;
      brush.shadowOffsetY = cell * y;
      brush.fillStyle = '#300529';
      brush.fill(around, 'evenodd');
    });
    brush.restore();
    brush.fillStyle = '#8f3a80';
    const line = new Path2D();
    line.rect(0, 0, cell, cell);
    line.addPath(room);
    brush.fill(line, 'evenodd');
    brush.strokeStyle = 'rgba(255, 196, 238, .55)';
    brush.lineWidth = cell * 0.006;
    brush.stroke(room);
  });
}
const paintFelt = () => blank(FINE, FINE, (brush, size) => {
  const cell = size / 8;
  const coat = brush.createRadialGradient(size * 0.4, size * 0.3, 0, size / 2, size / 2, size * 0.8);
  coat.addColorStop(0, '#96357f');
  coat.addColorStop(1, '#641c5a');
  brush.fillStyle = coat;
  brush.fillRect(0, 0, size, size);
  for (let square = 0; square < 64; square += 2) {
    const row = Math.floor(square / 8);
    brush.fillStyle = 'rgba(255, 176, 230, .05)';
    brush.fillRect(((square % 8) + (row % 2)) * cell, row * cell, cell, cell);
  }
  brush.fillStyle = brush.createPattern(paintFuzz(Math.round(size / 4)), 'repeat');
  brush.fillRect(0, 0, size, size);
  const well = paintWell(cell);
  for (let square = 0; square < 64; square += 1) brush.drawImage(well, (square % 8) * cell, Math.floor(square / 8) * cell);
  [[2, 2], [6, 2], [2, 6], [6, 6]].forEach(([x, y]) => {
    brush.fillStyle = '#7c2d6f';
    brush.beginPath();
    brush.arc(x * cell, y * cell, cell * 0.115, 0, TAU);
    brush.fill();
    drawHeart(brush, x * cell + cell * 0.008, y * cell + cell * 0.016, cell * 0.165, 'rgba(24, 0, 22, .6)');
    drawHeart(brush, x * cell, y * cell + cell * 0.004, cell * 0.165, '#f6c96f');
  });
});

export function createBoard(stage, { parent, coats, isFlipped }) {
  const all = stage.coats;
  const model = (name) => modelOf(stage, name);
  const wood = stage.keep(stage.kit.shiny({
    map: stage.painting('reversi-frame', paintFrame), color: '#ffffff', roughness: 0.78, envMapIntensity: 0.05, clearcoat: 0, specularIntensity: 0.16,
  }));
  const inside = stage.keep(new THREE.MeshLambertMaterial({ color: '#7d3270' }));
  const still = { parent, casts: false };
  stage.add(model('body'), all.plum, { at: [0, 0, -0.22], parent });
  stage.add(model('frame'), wood, { at: [0, 0, EDGE - 0.055], parent });
  stage.add(model('under'), all.deep, { at: [0, 0, -0.48], parent });
  stage.add(model('gutters'), inside, still);
  ['lipNear', 'lipFar'].forEach((name, i) => stage.add(model(name), all[coats[isFlipped ? 1 - i : i]], still));
  stage.add(model('belt'), all.chrome, { at: [0, 0, -0.38], parent });
  stage.add(model('inlay'), all.gold, { ...still, at: [0, 0, EDGE - 0.014] });
  stage.add(model('border'), all.gold, { ...still, at: [0, 0, EDGE - 0.012] });
  const felt = stage.keep(new THREE.MeshLambertMaterial({ map: stage.painting('reversi-felt', paintFelt) }));
  stage.add(new THREE.PlaneGeometry(8.04, 8.04), felt, { at: [0, 0, 0.003], casts: false });
}

const SOFTER = { chrome: { color: '#d9d1df', roughness: 0.3, envMapIntensity: 0.95 }, gold: { color: '#f4c05e', roughness: 0.28 }, rose: {} };
export function createDiscs(stage, names) {
  const spots = Array.from({ length: 64 }, () => new THREE.Object3D());
  const turned = new THREE.Matrix4().makeRotationX(Math.PI);
  const now = new THREE.Matrix4();
  const many = names.map((name) => {
    const from = stage.coats[name];
    const coat = stage.keep(from.clone());
    Object.assign(coat, { onBeforeCompile: from.onBeforeCompile, customProgramCacheKey: from.customProgramCacheKey, vertexColors: true });
    const { color, ...rest } = SOFTER[name];
    if (color) coat.color.set(color);
    Object.assign(coat, rest);
    const mesh = new THREE.InstancedMesh(faceOf(stage), coat, spots.length);
    Object.assign(mesh, {
      frustumCulled: false, castShadow: true, receiveShadow: true, customDepthMaterial: stage.manyShadowy,
    });
    stage.world.add(mesh);
    return mesh;
  });
  const [first] = many;
  const refresh = first.updateMatrixWorld.bind(first);
  first.updateMatrixWorld = (isForced) => {
    spots.forEach((spot, i) => {
      spot.updateMatrix();
      many[0].setMatrixAt(i, spot.matrix);
      many[1].setMatrixAt(i, now.multiplyMatrices(spot.matrix, turned));
    });
    many.forEach(({ instanceMatrix }) => { instanceMatrix.needsUpdate = true; });
    refresh(isForced);
  };
  return spots;
}
