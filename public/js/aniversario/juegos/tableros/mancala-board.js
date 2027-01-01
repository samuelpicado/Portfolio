import { dice } from '../../comun/dice.js';
import { FINE } from '../../comun/sharpness.js';
import {
  band, lipOf, paintSeats, paintWood, stadium, trough,
} from '../base/table-carve.js';
import { blank } from '../base/table-stage.js';
import {
  drawHeart, flat, joined, rounded, slab, TAU, THREE,
} from '../base/table-set.js';
import { floorAt, LONG, PIT, STONE, FLAT } from './mancala-heap.js';

export const WIDE = 15.9;
export const TALL = 6;
const ROUND = 2.5;
const PITS = Array.from({ length: 14 }, (_, pit) => pit);

export const spotOf = (pit) => {
  if (pit === 6) return [6.35, 0];
  if (pit === 13) return [-6.35, 0];
  return pit < 6 ? [(pit - 2.5) * 1.82, -1.32] : [(9.5 - pit) * 1.82, 1.32];
};
export const longOf = (pit) => (pit % 7 === 6 ? LONG : 0);

const BOWL = Array.from({ length: 29 }, (_, i) => (1 - (1 - i / 28) ** 1.9) * PIT).map((away) => [away, floorAt(away)]);
const lipsOf = (pits) => joined(pits.map((pit) => [trough(lipOf(PIT), longOf(pit), 96), [...spotOf(pit), 0]]));

function pierced(wide, tall, radius, grow) {
  const shape = rounded(wide, tall, radius);
  PITS.forEach((pit) => {
    shape.holes.push(stadium(...spotOf(pit), PIT + grow, longOf(pit)));
  });
  return shape;
}
function pebble([wide, tall, high], dents) {
  const geometry = new THREE.SphereGeometry(1, 34, 24);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const dent = 1 - 0.045 * (1 + Math.sin(x * 2.1 + dents) * Math.cos(y * 1.9 - dents * 1.7) * Math.cos(z + dents));
    position.setXYZ(i, x * wide * dent * STONE, y * tall * dent * STONE, z * high * dent * STONE);
  }
  geometry.computeVertexNormals();
  const { normal } = geometry.attributes;
  for (let row = 0; row <= 24; row += 1) {
    const [first, last] = [row * 35, row * 35 + 34];
    const middle = [0, 1, 2].map((k) => normal.array[first * 3 + k] + normal.array[last * 3 + k]);
    const size = Math.hypot(...middle) || 1;
    [first, last].forEach((spot) => normal.setXYZ(spot, ...middle.map((value) => value / size)));
  }
  return geometry;
}

export const PARTS = {
  body: () => flat(slab(pierced(WIDE, TALL, ROUND, 0), 0.5, 0.06, { segments: 6, curve: 40 })),
  top() {
    const geometry = new THREE.ShapeGeometry(pierced(WIDE - 0.13, TALL - 0.13, ROUND - 0.065, 0.03), 40);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / WIDE + 0.5, position.getY(i) / TALL + 0.5);
    return geometry;
  },
  under: () => slab(rounded(WIDE - 0.02, TALL - 0.02, ROUND), 0.2, 0.03, { segments: 3, curve: 40 }),
  bowls: () => joined(PITS.map((pit) => [trough(BOWL, longOf(pit), 72), [...spotOf(pit), 0]])),
  lips: () => lipsOf(PITS.slice(0, 7)),
  farLips: () => lipsOf(PITS.slice(7)),
  belt: () => band(WIDE + 0.03, TALL + 0.03, ROUND + 0.015, 0.08, 0.05),
  inlay: () => band(WIDE - 0.3, TALL - 0.3, ROUND - 0.15, 0.045, 0.03),
  stone0: () => pebble([1, 0.94, FLAT], 0.4),
  stone1: () => pebble([0.94, 1, FLAT * 0.94], 2.1),
  stone2: () => pebble([1, 0.88, FLAT], 4.3),
};

const LEAF = new Path2D('M0 0C.05-.1.17-.13.34-.03C.2.06.07.07 0 0Z');
function vine(brush, unit) {
  const wave = (x) => Math.sin((x - 0.62) * 2.3) * 0.1;
  const lay = (fill, [dx, dy]) => {
    [1, -1].forEach((side) => {
      brush.save();
      brush.translate((WIDE / 2) * unit + dx * unit, (TALL / 2) * unit + dy * unit);
      brush.scale(side * unit, side * unit);
      brush.fillStyle = fill;
      brush.strokeStyle = fill;
      brush.lineCap = 'round';
      brush.lineWidth = 0.035;
      brush.beginPath();
      for (let x = 0.62; x <= 4.72; x += 0.05) brush.lineTo(x, wave(x));
      brush.stroke();
      for (let i = 0; i < 10; i += 1) {
        const x = 0.86 + i * 0.4;
        [1, -1].forEach((way) => {
          brush.save();
          brush.translate(x + (way < 0 ? 0.2 : 0), wave(x + (way < 0 ? 0.2 : 0)));
          brush.scale(way, way);
          brush.rotate(0.62);
          brush.scale(0.94 - i * 0.022, 0.94 - i * 0.022);
          brush.fill(LEAF);
          brush.restore();
        });
      }
      brush.restore();
    });
  };
  lay('rgba(24, 0, 22, .75)', [0.018, 0.026]);
  lay('#fff0c4', [-0.006, -0.01]);
  const gold = brush.createLinearGradient(-5, -0.3, 5, 0.3);
  ['#f2bd5e', '#ffe3a0', '#e0a040', '#ffdd94', '#eab152'].forEach((color, i) => gold.addColorStop(i / 4, color));
  lay(gold, [0, 0]);
  [1, -1].forEach((side) => {
    const [x, y] = [(WIDE / 2 + side * 4.98) * unit, (TALL / 2 - side * 0.02) * unit];
    drawHeart(brush, x + unit * 0.016, y + unit * 0.024, unit * 0.3, 'rgba(24, 0, 22, .75)', (side * Math.PI) / 2);
    drawHeart(brush, x, y, unit * 0.3, '#f4c468', (side * Math.PI) / 2);
  });
}

export const paintTop = () => blank(FINE, Math.round((FINE * TALL) / WIDE), (brush, width) => {
  const unit = width / WIDE;
  const board = { wide: WIDE, tall: TALL };
  paintWood(brush, { ...board, knots: [[-3.1, 0.35, 0.5], [2.4, -0.2, 0.42], [5.6, 2.3, 0.5], [-5.2, -2.4, 0.45]] });
  paintSeats(brush, board, PITS.map((pit) => [...spotOf(pit), PIT + 0.05, longOf(pit)]));
  vine(brush, unit);
});

export const paintBowl = () => blank(1024, 512, (brush, width, height) => {
  const random = dice(31);
  const coat = brush.createLinearGradient(0, height, 0, 0);
  [[0, '#a24a92'], [0.45, '#8c3a7e'], [0.8, '#68285f'], [1, '#4c1946']].forEach(([at, color]) => coat.addColorStop(at, color));
  brush.fillStyle = coat;
  brush.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i += 1) {
    const y = (1 - random() ** 0.8) * height;
    brush.fillStyle = random() < 0.5 ? `rgba(255, 190, 232, ${random(0.02, 0.07).toFixed(3)})` : `rgba(40, 0, 36, ${random(0.04, 0.13).toFixed(3)})`;
    brush.fillRect(0, y, width, random(1, 4));
  }
});
