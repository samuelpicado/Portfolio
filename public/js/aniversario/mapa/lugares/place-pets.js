import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { ball, box, ring, rod } from '../aventura/shapes.js';
import { dressed } from '../aventura/world-things.js';
import { flat, tube } from './place-kit.js';

const [COAT, TAN, NOSE] = ['#2c2730', '#c07a43', '#17131a'];
export function createHound(ink, { collar = '#ff5f9e', size = 1 } = {}) {
  const [root, body, head, tail, jaw] = Array.from({ length: 5 }, () => new THREE.Group());
  const add = (holder, pieces) => holder.add(new THREE.Mesh(dressed(pieces), ink));
  add(body, [
    [ball(0.07, 14, 10), COAT, [0, 0.2, 0.052], [0.1, 0, 0], [0.86, 1.02, 1.05]], [ball(0.058, 14, 10), COAT, [0, 0.206, -0.03], [], [0.82, 0.86, 1.2]], [ball(0.062, 14, 10), COAT, [0, 0.206, -0.095], [], [0.88, 0.98, 0.98]],
    [ball(0.045, 10, 8), TAN, [0, 0.183, 0.098], [], [0.84, 0.92, 0.72]], [tube([[0, 0.235, 0.085], [0, 0.285, 0.125], [0, 0.325, 0.142]], 0.034, { sides: 9, segments: 8, thin: 0.86 }), COAT],
    [ring(0.036, 0.0105, 6, 18), collar, [0, 0.286, 0.126], [Math.PI / 2 - 0.58, 0, 0]], [ball(0.012, 7, 5), '#ffd97a', [0, 0.262, 0.155]],
  ]);
  head.position.set(0, 0.335, 0.146);
  add(head, [
    [ball(0.05, 14, 11), COAT, [0, 0.012, 0.004], [], [0.92, 0.92, 1.02]], [tube([[0, 0.004, 0.03], [0, -0.006, 0.072], [0, -0.013, 0.108]], 0.027, { sides: 9, segments: 8, thin: 0.62 }), COAT],
    [ball(0.0245, 9, 7), TAN, [0, -0.0155, 0.07], [], [0.92, 0.7, 1.5]], [ball(0.0115, 8, 6), NOSE, [0, -0.007, 0.116]],
    ...[-1, 1].flatMap((side) => [
      [ball(0.0088, 8, 6), TAN, [side * 0.02, 0.033, 0.045]], [ball(0.0125, 9, 7), NOSE, [side * 0.026, 0.013, 0.043]], [ball(0.004, 6, 4), '#ffffff', [side * 0.029, 0.018, 0.0545]], [ball(0.017, 8, 6), TAN, [side * 0.03, -0.012, 0.03], [], [0.7, 0.8, 1]],
      [flat([[-0.021, 0], [0.021, 0], [0.012, 0.044], [0, 0.07], [-0.012, 0.044]], 0.008, 0.003), COAT, [side * 0.031, 0.042, -0.006], [-0.12, side * 0.42, side * -0.24]], [flat([[-0.012, 0], [0.012, 0], [0, 0.044]], 0.004), '#e2a08a', [side * 0.033, 0.05, 0.0005], [-0.12, side * 0.42, side * -0.24]],
    ]),
  ]);
  jaw.position.set(0, -0.022, 0.045);
  add(jaw, [[tube([[0, 0, 0], [0, -0.004, 0.03], [0, -0.003, 0.052]], 0.013, { sides: 7, segments: 5, thin: 0.7 }), TAN], [ball(0.01, 8, 6), '#ff8fa8', [0, 0.005, 0.044], [], [1, 0.4, 1.7]]]);
  head.add(jaw);
  tail.position.set(0, 0.235, -0.145);
  add(tail, [[tube([[0, 0, 0], [0, 0.05, -0.028], [0, 0.105, -0.03], [0, 0.15, -0.012]], 0.0135, { sides: 7, segments: 12, thin: 0.42 }), COAT]]);
  const legOf = (isFront) => new THREE.Mesh(dressed(isFront ? [
    [tube([[0, 0.02, 0], [0, -0.06, 0.004], [0, -0.13, 0.002]], 0.022, { sides: 8, segments: 7, thin: 0.56 }), COAT], [tube([[0, -0.1, 0.002], [0, -0.165, 0.002]], 0.0125, { sides: 7, segments: 3 }), TAN], [ball(0.0185, 9, 6), TAN, [0, -0.172, 0.009], [], [0.92, 0.66, 1.3]],
  ] : [
    [tube([[0, 0.02, 0.006], [0, -0.05, 0.016], [0, -0.1, -0.018]], 0.034, { sides: 8, segments: 8, thin: 0.42 }), COAT], [tube([[0, -0.095, -0.017], [0, -0.135, -0.012], [0, -0.17, 0.002]], 0.013, { sides: 7, segments: 5 }), TAN], [ball(0.0185, 9, 6), TAN, [0, -0.177, 0.011], [], [0.92, 0.66, 1.3]],
  ]), ink);
  const legs = [[0.034, 0.19, 0.075, true], [-0.034, 0.19, 0.075, true], [0.034, 0.195, -0.1, false], [-0.034, 0.195, -0.1, false]].map(([x, y, z, isFront]) => {
    const leg = legOf(isFront);
    leg.position.set(x, y, z);
    body.add(leg);
    return leg;
  });
  body.add(head, tail);
  root.add(body);
  root.scale.setScalar(size);
  const trot = [0, Math.PI, Math.PI * 0.86, -0.14 * Math.PI];
  return { root, pose({ beat = 0, run = 0, wag = 0.5, look = 0, nod = 0, sit = 0, pant = 0, time = 0 }) {
    legs.forEach((leg, i) => {
      const swing = Math.sin(beat + trot[i]) * run;
      leg.rotation.x = swing * 0.78 + (i > 1 ? -sit * 1.25 : sit * 0.62);
      leg.position.y = [0.19, 0.195][i > 1 ? 1 : 0] + Math.max(0, -swing) * 0.012;
      leg.scale.y = i > 1 ? 1 - sit * 0.36 : 1;
    });
    body.position.y = Math.abs(Math.sin(beat)) * 0.022 * run - sit * 0.012;
    body.rotation.x = Math.sin(beat * 2) * 0.03 * run - sit * 0.6;
    tail.rotation.set(-0.35 - run * 0.4 + sit * 0.7, 0, Math.sin(time * 15) * 0.62 * wag);
    head.rotation.set(nod + sit * 0.6 - Math.sin(beat * 2) * 0.05 * run, look, Math.sin(time * 0.7) * 0.05);
    jaw.rotation.x = 0.1 + pant * (0.22 + Math.sin(time * 13) * 0.08);
  } };
}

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
