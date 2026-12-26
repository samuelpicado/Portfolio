import * as THREE from '../../../assets/librerias/three.module.min.js';
import { gather } from '../lobby/lobby-kit.js';
import { paintPrint } from '../lobby/lobby-paint.js';

export const LOOSE = [[0.57, 0.1, 0.286, 0.1], [0.27, 0.094, 0.7, -0.08], [0.42, 0.122, 0.5, 0.02]];
const [wide, tall] = [0.3, 0.225];

export function pickLoose(photos) {
  const lying = photos.filter(({ width, height }) => width > height);
  return LOOSE.map((_, i) => lying[i * 2 + 1] ?? photos[(i + 1) % photos.length]);
}

export function createLoose(kit, picture, [, out, , lean]) {
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  const middle = out - tall / 2;
  const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [
    (x * wide * cos - y * tall * sin) / 2, (x * wide * sin + y * tall * cos) / 2 + middle,
  ]);
  const seen = box.flatMap(([x, y], i) => {
    const [nextX, nextY] = box[(i + 1) % 4];
    const points = y >= 0 ? [[x, y]] : [];
    if (y >= 0 !== nextY >= 0) points.push([x + ((nextX - x) * y) / (y - nextY), 0]);
    return points;
  });
  const shape = new THREE.Shape(seen.map((point) => new THREE.Vector2(...point)));
  const geometry = new THREE.ShapeGeometry(shape);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y] = [position.getX(i), position.getY(i) - middle];
    uv.setXY(i, (x * cos + y * sin) / wide + 0.5, (y * cos - x * sin) / tall + 0.5);
  }
  const { root, add } = gather('foto suelta');
  add(geometry, kit.paper({ map: kit.toTexture(paintPrint(picture)), shadowSide: THREE.DoubleSide }));
  return root;
}
