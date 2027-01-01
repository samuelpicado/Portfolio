import { FINE } from '../../comun/sharpness.js';
import { rackedBoard, toned, tonedCoat } from '../base/table-racks.js';
import {
  drawHeart, joined, lathe, TAU, THREE,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

export const HIGH = 0.17;
const ROUND = 0.41;
const BOARD = rackedBoard('reversi', { long: 2.84 });

function faceOf(stage) {
  return stage.model('reversi-face', () => {
    const base = HIGH / 2 - 0.018;
    const half = lathe([[0.3, 0], [0.395, 0], [ROUND, 0.018], [ROUND - 0.004, 0.05], [0.372, HIGH / 2], [0.342, HIGH / 2], [0.322, HIGH / 2 - 0.026], [0.3, HIGH / 2 - 0.026], [0.284, HIGH / 2 - 0.012], [0, base]], { segments: 72, bevel: 0.01 });
    return toned(joined([[half, undefined], [stage.kit.heartShape(0.35, 0.26).translate(0, 0, base), undefined]]), (away, z) => {
      if (away > 0.283 && away < 0.34 && z < HIGH / 2 - 0.008) return 0.52;
      if (away > 0.372 && z < 0.03) return 0.72;
      return away < 0.25 && z > base + 0.001 ? Math.min(1, 0.6 + (z - base) * 26) : 1;
    });
  });
}
export const pieces = (stage) => [...BOARD.pieces(stage), () => faceOf(stage)];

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

export function createBoard(stage, options) {
  const felt = stage.keep(new THREE.MeshLambertMaterial({ map: stage.painting('reversi-felt', paintFelt) }));
  stage.add(new THREE.PlaneGeometry(8.04, 8.04), felt, { at: [0, 0, 0.003], casts: false });
  return BOARD.create(stage, options);
}

export function createDiscs(stage, names) {
  const spots = Array.from({ length: 64 }, () => new THREE.Object3D());
  const turned = new THREE.Matrix4().makeRotationX(Math.PI);
  const now = new THREE.Matrix4();
  const many = names.map((name) => {
    const mesh = new THREE.InstancedMesh(faceOf(stage), tonedCoat(stage, name), spots.length);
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
