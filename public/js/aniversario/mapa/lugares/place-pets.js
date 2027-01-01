import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, ring, rod } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { flat, tube } from './place-kit.js';

const NOSE = '#17131a';
const [GINGER, STRIPE, MILK] = ['#ec9a4a', '#c96f2a', '#fff6ea'];
export function createCat(ink, { size = 1 } = {}) {
  const [root, head, tail] = Array.from({ length: 3 }, () => new THREE.Group());
  const add = (holder, pieces) => holder.add(new THREE.Mesh(dressed(pieces), ink));
  add(root, [
    [ball(0.075, 15, 11), GINGER, [0, 0.07, -0.02], [], [0.92, 0.96, 1.02]], [ball(0.058, 14, 10), GINGER, [0, 0.128, 0.018], [0.2, 0, 0], [0.9, 1.16, 0.9]], [ball(0.043, 12, 9), MILK, [0, 0.128, 0.044], [0.2, 0, 0], [0.82, 1.2, 0.7]],
    ...[-1, 1].flatMap((side) => [
      [tube([[side * 0.028, 0.105, 0.055], [side * 0.03, 0.05, 0.068], [side * 0.03, 0.012, 0.07]], 0.0175, { sides: 8, segments: 7, thin: 0.86 }), GINGER], [ball(0.019, 9, 6), MILK, [side * 0.03, 0.012, 0.08], [], [1, 0.7, 1.35]],
      [ball(0.043, 11, 8), GINGER, [side * 0.05, 0.045, -0.005], [], [0.7, 0.96, 1.2]], [ball(0.019, 9, 6), MILK, [side * 0.056, 0.012, 0.045], [], [0.9, 0.62, 1.5]],
      ...[0, 1, 2].map((i) => [ring(0.056, 0.0055, 4, 12, 1.1), STRIPE, [side * 0.004, 0.074 + i * 0.012, -0.024 - i * 0.017], [0, side * 1.4, side > 0 ? 0.7 : 1.3], [1, 1, 1]]),
    ]),
    [ring(0.036, 0.0085, 6, 18), '#3f9d6b', [0, 0.182, 0.028], [Math.PI / 2 - 0.2, 0, 0]], [ball(0.0095, 7, 5), '#ffd97a', [0, 0.168, 0.066]],
  ]);
  head.position.set(0, 0.226, 0.034);
  add(head, [
    [ball(0.055, 15, 11), GINGER, [0, 0, 0], [], [1.06, 0.9, 0.94]], [ball(0.026, 10, 8), MILK, [0, -0.016, 0.043], [], [1.12, 0.8, 0.7]], [ball(0.007, 7, 5), '#ef8f94', [0, -0.006, 0.0635], [], [1.25, 0.8, 0.8]],
    ...[-1, 1].flatMap((side) => [
      [flat([[-0.021, 0], [0.021, 0], [0.004, 0.05], [-0.004, 0.05]], 0.012, 0.004), GINGER, [side * 0.034, 0.03, -0.002], [-0.1, side * 0.3, side * -0.28]], [flat([[-0.012, 0], [0.012, 0], [0, 0.03]], 0.006), '#f3b7a4', [side * 0.034, 0.037, 0.006], [-0.1, side * 0.3, side * -0.28]],
      [ball(0.0125, 9, 7), '#e9c64a', [side * 0.024, 0.008, 0.0435], [], [1, 1, 0.6]], [ball(0.0085, 7, 6), NOSE, [side * 0.0245, 0.008, 0.0485], [], [0.62, 1.05, 0.5]],
      ...[-0.18, 0.06].map((tilt) => [rod(0.0012, 0.05, 3), '#ffffff', [side * 0.045, -0.014, 0.045], [0, side * -0.5, Math.PI / 2 + tilt * side]]),
    ]),
    ...[-0.016, 0, 0.016].map((x) => [box(0.006, 0.024, 0.006), STRIPE, [x, 0.041, 0.031], [-0.7, 0, 0]]),
  ]);
  tail.position.set(0.03, 0.03, -0.085);
  add(tail, [[tube([[0, 0, 0], [0.05, -0.008, -0.03], [0.1, 0, -0.01], [0.13, 0.014, 0.035]], 0.0165, { sides: 8, segments: 14, thin: 0.72 }), GINGER], [ball(0.0125, 8, 6), MILK, [0.131, 0.015, 0.038]], ...[[0.05, -0.008, -0.03], [0.095, 0, -0.013]].map((at, i) => [ring(0.0155, 0.0045, 4, 10), STRIPE, at, [0, i ? 0.2 : 1.1, 0]])]);
  root.add(head, tail);
  root.scale.setScalar(size);
  return { root, pose({ time = 0, look = 0, nod = 0, swish = 1 }) {
    head.rotation.set(nod, look, Math.sin(time * 0.6) * 0.06);
    tail.rotation.y = Math.sin(time * 1.7) * 0.26 * swish;
    root.scale.y = size * (1 + Math.sin(time * 2.2) * 0.012);
  } };
}
