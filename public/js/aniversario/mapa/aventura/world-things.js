import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { cord } from '../../lobby/lobby-kit.js';
import { assemble } from '../map-land.js';
import { pencil } from './pair-props.js';
import { ball, blade, block, box, lathe, ring, rod, star, surface, TAU } from './shapes.js';

export const DYE = null;
const tint = (color) => new THREE.Color(color);

export function dressed(pieces) {
  const geometry = assemble(pieces.map(([shape, color, ...rest]) => [shape, color ?? '#ffffff', ...rest]));
  const traits = new Float32Array(geometry.attributes.position.count * 3);
  let at = 0;
  pieces.forEach(([shape, color, , , , { glow = 0, sway = 0, isDyed = color === DYE } = {}]) => {
    const many = shape.index ? shape.index.count : shape.attributes.position.count;
    for (let i = 0; i < many; i += 1) {
      traits[at] = isDyed ? 1 : 0;
      traits[at + 1] = glow;
      traits[at + 2] = sway;
      at += 3;
    }
  });
  geometry.setAttribute('trait', new THREE.BufferAttribute(traits, 3));
  return geometry;
}

const ROOTED = `
        vec3 rooted = instanceMatrix[3].xyz;
        float farOff = distance(rooted.xz, focus.xy) + fract(rooted.x * 7.31 + rooted.z * 3.17) * 1.8;
        transformed *= 1.0 - smoothstep(focus.z - 2.6, focus.z, farOff);
        float bobbing = max(0.0, -trait.z);
        transformed.y += sin(clock * 1.3 + phase * 3.0) * 0.012 * bobbing;
        for (int i = 0; i < 2; i += 1) {
          vec2 away = rooted.xz - folk[i].xy;
          float close = max(0.0, 1.0 - length(away) / 0.72) * folk[i].z * max(0.0, trait.z);
          vec3 push = vec3(away.x, -0.22, away.y) * close * 3.4;
          transformed += (push * mat3(instanceMatrix)) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz) * position.y;
        }`;

export const createWeather = () => ({
  glow: { value: 0 }, clock: { value: 0 }, focus: { value: new THREE.Vector3(0, 0, 0) }, folk: { value: [new THREE.Vector3(), new THREE.Vector3()] },
});

export function createWorldInk(uniforms = createWeather(), { isRooted = false } = {}) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 trait;\nvarying float vGlow;\nuniform float clock;${isRooted ? '\nuniform vec3 focus;\nuniform vec3 folk[2];' : ''}`)
      .replace('#include <color_vertex>', `
        vColor = vec3(color);
        #ifdef USE_INSTANCING_COLOR
          vColor *= mix(vec3(1.0), instanceColor.xyz, trait.x);
        #endif
        vGlow = trait.y;`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        float phase = 0.0;
        #ifdef USE_INSTANCING
          phase = instanceMatrix[3][0] * 0.9 + instanceMatrix[3][2] * 0.6;
        #endif
        float swaying = max(0.0, trait.z) * position.y * position.y;
        transformed.x += sin(clock * 1.4 + phase) * swaying * 0.06;
        transformed.z += cos(clock * 1.1 + phase) * swaying * 0.035;${isRooted ? ROOTED : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform float glow;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vGlow * glow;');
  };
  material.customProgramCacheKey = () => (isRooted ? 'mapa-pradera' : 'mapa-mundo');
  return { material: crafted(material), uniforms };
}

function slats(wide, tall, many, place) {
  const size = wide / many;
  return Array.from({ length: many }, (_, i) => [box(size, tall, 0.03), i % 2 ? '#fffaf5' : DYE, ...place((i + 0.5) * size - wide / 2)]);
}

function leaf(turn, { long, wide, drop, high }) {
  const rows = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    const half = wide * Math.sin(Math.min(1, t * 1.05 + 0.12) * Math.PI) ** 0.8;
    const y = high + Math.sin(t * Math.PI * 0.6) * 0.12 - drop * t * t;
    return [[long * t, y - half * 0.35, -half], [long * t, y, 0], [long * t, y - half * 0.35, half]];
  });
  return surface(rows).rotateY(turn);
}

function gable(points, depth) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

const THINGS = {
  lamp: () => [
    [rod(0.09, 0.06, 12, 0.065), '#7c4a78', [0, 0.03, 0]],
    [rod(0.026, 1.02, 8), '#7c4a78', [0, 0.55, 0]],
    [ring(0.04, 0.014, 5, 14), '#e8b75d', [0, 0.92, 0], [Math.PI / 2, 0, 0]],
    [rod(0.07, 0.03, 12, 0.09), '#e8b75d', [0, 1.05, 0]],
    [ball(0.125, 14, 10), '#fff0c4', [0, 1.17, 0], [], 1, { glow: 1.3 }],
    [rod(0.11, 0.06, 14, 0.03), DYE, [0, 1.3, 0]],
    [ball(0.022, 7, 5), '#e8b75d', [0, 1.345, 0]],
  ],
  hut: () => [
    ...slats(0.6, 0.62, 6, (x) => [[x, 0.33, 0.25]]),
    ...slats(0.6, 0.62, 6, (x) => [[x, 0.33, -0.25]]),
    ...[-1, 1].flatMap((side) => slats(0.5, 0.62, 5, (z) => [[side * 0.278, 0.33, z], [0, Math.PI / 2, 0]])),
    [gable([[-0.297, 0.62], [0.297, 0.62], [0.297, 0.69], [0, 0.974], [-0.297, 0.69]], 0.516), '#fffaf5'],
    ...[-1, 1].map((side) => [box(0.47, 0.035, 0.64), DYE, [side * 0.175, 0.83, 0], [0, 0, -side * 0.76]]),
    [rod(0.021, 0.66, 8).rotateX(Math.PI / 2), '#fffaf5', [0, 1.006, 0]],
    [box(0.2, 0.38, 0.03), '#6f4aa0', [0, 0.21, 0.262]],
    [rod(0.1, 0.03, 16).rotateX(Math.PI / 2), '#6f4aa0', [0, 0.4, 0.262]],
    [ball(0.018, 6, 5), '#ffd07c', [0.06, 0.22, 0.285]],
    [rod(0.055, 0.03, 14).rotateX(Math.PI / 2), '#ffe9b8', [0, 0.765, 0.266], [], 1, { glow: 1 }],
    [box(0.72, 0.03, 0.66), '#d9a673', [0, 0.012, 0.02]],
    [box(0.24, 0.02, 0.1), '#c98b5f', [0, 0.034, 0.33]],
    ...[-1, 1].flatMap((side) => [[box(0.016, 0.4, 0.034), '#fffaf5', [side * 0.108, 0.21, 0.266]], [rod(0.012, 0.13, 6), '#fffaf5', [side * 0.3, 0.09, 0.32]]]),
    [ring(0.055, 0.02, 6, 16), '#ff7d5c', [0.215, 0.36, 0.28]],
    ...[0, 1, 2, 3].map((i) => [box(0.02, 0.045, 0.045), '#fffaf5', [0.215 + Math.cos((i * TAU) / 4 + 0.78) * 0.055, 0.36 + Math.sin((i * TAU) / 4 + 0.78) * 0.055, 0.281], [0, 0, (i * TAU) / 4 + 0.78 + Math.PI / 2]]),
    [rod(0.008, 0.26, 5), '#fffaf5', [0, 1.1, 0.27]],
    [box(0.13, 0.075, 0.008), '#ffd36b', [0.064, 1.18, 0.262], [0, 0.2, 0.06], 1, { sway: 0.5 }],
  ],
  parasol: () => [
    [rod(0.02, 1.02, 7), '#fffaf5', [0, 0.5, 0], [0, 0, 0.12]],
    ...Array.from({ length: 10 }, (_, i) => [lathe([[0.52, -0.09], [0.4, 0.06], [0.22, 0.15], [0.02, 0.19]], 2, (i / 10) * TAU, TAU / 10), i % 2 ? '#fffaf5' : DYE, [-0.12, 0.96, 0], [0, 0, 0.12]]),
    ...Array.from({ length: 10 }, (_, i) => [lathe([[0.02, 0.17], [0.22, 0.13], [0.4, 0.04], [0.52, -0.09]], 2, (i / 10) * TAU, TAU / 10), '#ffd9e4', [-0.12, 0.955, 0], [0, 0, 0.12]]),
    [ball(0.035, 8, 6), '#ffd07c', [-0.145, 1.17, 0]],
    [box(0.34, 0.018, 0.68), DYE, [0.34, 0.02, 0.12], [0, 0.24, 0]],
    ...[-0.2, 0, 0.2].map((z) => [box(0.345, 0.02, 0.05), '#fffaf5', [0.34 + z * 0.24, 0.021, 0.12 + z], [0, 0.24, 0]]),
    ...Array.from({ length: 6 }, (_, i) => [lathe([[0.004, -0.1], [0.05, -0.086], [0.087, -0.05], [0.1, 0], [0.087, 0.05], [0.05, 0.086], [0.004, 0.1]], 3, (i / 6) * TAU, TAU / 6), i % 2 ? '#fffaf5' : '#ff7fa8', [0.1, 0.1, 0.38], [0.5, 0, 0.4]]),
    [ball(0.13, 12, 6), '#f4d59a', [0.05, 0, 0], [], [1, 0.42, 1]],
    [box(0.13, 0.03, 0.09), '#fffaf5', [0.3, 0.036, -0.13], [0, 0.24, 0]],
  ],
  palm: () => [
    ...Array.from({ length: 6 }, (_, i) => [rod(0.062 - i * 0.005, 0.2, 8, 0.07 - i * 0.005), i % 2 ? '#c98b5f' : '#b9784d', [Math.sin(i * 0.22) * 0.14, 0.09 + i * 0.17, 0], [0, 0, -0.12 - i * 0.03], 1, { sway: 1 }]),
    ...Array.from({ length: 8 }, (_, i) => [leaf((i / 8) * TAU + 0.2, { long: 0.62 + (i % 2) * 0.09, wide: 0.1, drop: 0.34 + (i % 3) * 0.08, high: 1.07 }), i % 2 ? DYE : '#8fd0a4', [0.13, 0, 0], [], 1, { sway: 1 }]),
    ...[0, 1, 2].map((i) => [ball(0.055, 9, 7), '#8d5a3c', [0.13 + Math.cos(i * 2.1) * 0.08, 1.02, Math.sin(i * 2.1) * 0.08], [], 1, { sway: 1 }]),
  ],
  shell: () => [
    ...Array.from({ length: 7 }, (_, i) => {
      const turn = (i / 6 - 0.5) * 2.1;
      return [ball(0.5, 7, 7), i % 2 ? '#fff3ee' : DYE, [Math.sin(turn) * 0.26, 0.1 + Math.cos(turn) * 0.27, 0], [0, 0, -turn], [0.2, 0.56, 0.24]];
    }),
    [box(0.34, 0.14, 0.17), DYE, [0, 0.06, 0]],
  ],
  starfish: () => [
    [star(5, 0.62, 0.27, 0.13), DYE, [0, 0.02, 0], [-Math.PI / 2, 0, 0]],
    [star(5, 0.46, 0.2, 0.06), DYE, [0, 0.13, 0], [-Math.PI / 2, 0, 0]],
    ...Array.from({ length: 5 }, (_, i) => [0.2, 0.42].map((reach) => [ball(0.026, 6, 4), '#ffe0d0', [Math.sin((i / 5) * TAU) * reach, reach > 0.3 ? 0.18 : 0.205, -Math.cos((i / 5) * TAU) * reach]])).flat(),
    ...Array.from({ length: 5 }, (_, i) => [ball(0.05, 6, 5), '#fff3ee', [Math.sin((i / 5) * TAU) * 0.3, 0.2, -Math.cos((i / 5) * TAU) * 0.3]]),
    [ball(0.06, 6, 5), '#fff3ee', [0, 0.2, 0]],
  ],
  bucket: () => [
    [rod(0.27, 0.5, 16, 0.38), DYE, [0, 0.26, 0]],
    [ring(0.38, 0.03, 6, 20), '#fff3ee', [0, 0.51, 0], [Math.PI / 2, 0, 0]],
    [ball(0.35, 14, 8), '#f4d59a', [0, 0.46, 0], [], [1, 0.62, 1]],
    [ring(0.37, 0.022, 5, 18, Math.PI), '#fff3ee', [0, 0.5, 0], [0.62, 0, 0]],
    [rod(0.03, 0.62, 6), '#ffb84d', [0.12, 0.86, 0], [0, 0, -0.34]],
    [box(0.2, 0.06, 0.06), '#ffb84d', [0.22, 1.15, 0], [0, 0, -0.34]],
    [star(5, 0.13, 0.06, 0.02), '#fff3ee', [0, 0.27, 0.325], [-0.2, 0, 0]],
  ],
  pencil: () => pencil(1.72, DYE, 0.145),
  crayon: () => [
    [rod(0.17, 0.86, 16), DYE, [0, 0.43, 0]],
    ...[0.12, 0.72].map((y) => [rod(0.174, 0.07, 16), '#3f2350', [0, y, 0]]),
    ...[0.19, 0.65].map((y) => [ring(0.171, 0.006, 4, 20), '#3f2350', [0, y, 0], [Math.PI / 2, 0, 0]]),
    [rod(0.176, 0.32, 16), '#fff3ee', [0, 0.42, 0]],
    ...[0.31, 0.53].map((y) => [ring(0.176, 0.006, 4, 20), DYE, [0, y, 0], [Math.PI / 2, 0, 0]]),
    [star(5, 0.075, 0.034, 0.012), DYE, [0, 0.42, 0.17]],
    [rod(0.15, 0.1, 16, 0.12), DYE, [0, 0.9, 0]],
    [rod(0.11, 0.2, 16, 0.035), DYE, [0, 1.04, 0]],
  ],
  curl: () => {
    const rows = Array.from({ length: 47 }, (_, i) => {
      const t = i / 46;
      const turn = t * TAU * 2.35;
      const reach = 0.09 + t * 0.36 + (i % 2) * 0.018;
      const high = 1.02 - t * 0.78;
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      return [[cos * reach * 0.52, high + 0.2, sin * reach * 0.52], [cos * reach * 0.94, high + 0.03, sin * reach * 0.94], [cos * reach, high, sin * reach]];
    });
    return [
      [surface(rows.map(([a, b]) => [a, b])), '#f8d9ae', [], [], 1, { sway: 0.8 }],
      [surface(rows.map(([, b, c]) => [b, c])), DYE, [], [], 1, { sway: 0.8 }],
      [rod(0.03, 0.72, 6), '#e2b27c', [0, 0.36, 0]],
      [rod(0.16, 0.03, 12), '#f8d9ae', [0, 0.014, 0]],
    ];
  },
  books: () => [[0.62, 0.15, 0.46, 0, DYE], [0.54, 0.13, 0.42, 0.22, '#8a78ea'], [0.56, 0.12, 0.4, -0.16, DYE], [0.42, 0.11, 0.34, 0.36, '#ffb84d']].flatMap(([x, y, z, turn, color], i, all) => {
    const base = all.slice(0, i).reduce((sum, [, tall]) => sum + tall, 0);
    const at = (a, b, c) => [Math.cos(turn) * a + Math.sin(turn) * c, base + b, -Math.sin(turn) * a + Math.cos(turn) * c];
    return [
      [box(x, 0.022, z), color, at(0, 0.011, 0), [0, turn, 0]],
      [box(x, 0.022, z), color, at(0, y - 0.011, 0), [0, turn, 0]],
      [box(0.026, y, z), color, at(-x / 2 + 0.013, y / 2, 0), [0, turn, 0]],
      [box(x - 0.05, y - 0.044, z - 0.05), '#fffaf0', at(0.004, y / 2, 0), [0, turn, 0]],
      ...[-1, 1].map((k) => [box(x - 0.048, 0.004, z - 0.046), '#eadfd2', at(0.004, y / 2 + k * (y - 0.044) * 0.22, 0), [0, turn, 0]]),
      ...[-1, 1].map((k) => [box(0.005, y * 0.94, 0.02), '#ffe9b8', at(-x / 2 - 0.001, y / 2, k * z * 0.3), [0, turn, 0]]),
      ...(i === 1 ? [[box(0.05, 0.004, 0.16), '#ffd36b', at(x * 0.2, y * 0.5, z / 2 + 0.05), [0.5, turn, 0]]] : []),
    ];
  }),
  eraser: () => [
    [block(0.86, 0.36, 0.44, 0.07), '#fff3ee', [0, 0.2, 0], [0, 0, 0.05]],
    [block(0.52, 0.385, 0.465, 0.04), DYE, [-0.15, 0.193, 0], [0, 0, 0.05]],
    ...[0.3, 0.09].map((y) => [box(0.522, 0.03, 0.47), '#fffaf5', [-0.15, y, 0], [0, 0, 0.05]]),
    [star(5, 0.06, 0.027, 0.01), '#fffaf5', [-0.15, 0.195, 0.232], [0, 0, 0.05]],
    ...[0, 1, 2, 3, 4].map((i) => [new THREE.CapsuleGeometry(0.018, 0.05, 2, 5), i % 2 ? '#e8c9d2' : '#f7dfe6', [0.5 + (i % 3) * 0.08, 0.02, 0.16 - i * 0.09], [Math.PI / 2, 0, i * 1.3]]),
  ],
  clip: () => [[cord([[0.12, 0.28, 0], [0.12, 0.76, 0], [0, 0.9, 0], [-0.13, 0.76, 0], [-0.13, 0.18, 0], [0.03, 0.02, 0], [0.2, 0.18, 0], [0.2, 0.86, 0], [0.02, 1.06, 0], [-0.22, 0.86, 0], [-0.22, 0.34, 0]], 0.036, { segments: 60, sides: 6 }), DYE, [0, 0.02, 0], [-0.24, 0, 0.06]]],
  pin: () => [
    [lathe([[0.02, 0.36], [0.2, 0.37], [0.21, 0.42], [0.12, 0.47], [0.1, 0.68], [0.17, 0.75], [0.24, 0.78], [0.23, 0.84], [0, 0.86]], 18), DYE, [0.05, -0.04, 0], [0, 0, 0.2]],
    [rod(0.012, 0.4, 6, 0.02), '#cdd3e0', [0.01, 0.18, 0], [0, 0, 0.2]],
  ],
  lantern: () => [
    [cord([[0, 0, 0], [0, 0.7, 0], [0.02, 1.18, 0], [0.14, 1.38, 0], [0.3, 1.36, 0], [0.34, 1.24, 0]], 0.024, { segments: 26, sides: 6 }), '#4a2f63', []],
    [rod(0.11, 0.05, 12, 0.07), '#4a2f63', [0, 0.02, 0]],
    [lathe([[0.07, 0], [0.16, 0.035], [0.205, 0.12], [0.215, 0.2], [0.205, 0.28], [0.16, 0.365], [0.07, 0.4]], 18), DYE, [0.34, 0.76, 0], [], 1, { glow: 1.15 }],
    ...[0.06, 0.13, 0.2, 0.27, 0.34].map((y) => [ring(0.2 - Math.abs(y - 0.2) * 0.36, 0.006, 4, 18), '#fff3dc', [0.34, 0.76 + y, 0], [Math.PI / 2, 0, 0], 1, { glow: 0.7 }]),
    ...[-0.012, 0.412].map((y) => [rod(0.082, 0.034, 14), '#e8b75d', [0.34, 0.76 + y, 0]]),
    [rod(0.012, 0.16, 5, 0.03), '#e8b75d', [0.34, 0.66, 0]],
    [ball(0.024, 7, 5), '#d5156c', [0.34, 0.725, 0]],
  ],
  candle: () => [
    [rod(0.3, 0.44, 18), DYE, [0, 0.22, 0]],
    [rod(0.25, 0.02, 18), '#fff0c9', [0, 0.445, 0], [], 1, { glow: 1 }],
    [rod(0.02, 0.1, 5), '#4a2f63', [0, 0.5, 0]],
    ...[[0.4, 0.16], [1.5, 0.1], [2.5, 0.2], [3.9, 0.13], [5.2, 0.17]].flatMap(([turn, long]) => [
      [new THREE.CapsuleGeometry(0.034, long, 1, 5), '#fff0c9', [Math.sin(turn) * 0.292, 0.44 - long / 2, Math.cos(turn) * 0.292], [], [1, 1, 1], { glow: 0.35 }],
    ]),
    [ring(0.285, 0.022, 4, 18), '#fff0c9', [0, 0.44, 0], [Math.PI / 2, 0, 0], 1, { glow: 0.5 }],
    [ring(0.4, 0.022, 4, 18), '#f3cd7c', [0, 0.05, 0], [Math.PI / 2, 0, 0]],
    [ring(0.075, 0.02, 4, 10), '#e8b75d', [0.48, 0.06, 0]],
    [lathe([[0.01, 0], [0.085, 0.08], [0.06, 0.2], [0.004, 0.34]], 10), '#ffd36b', [0, 0.52, 0], [], 1, { glow: 1.8 }],
    [rod(0.42, 0.05, 20), '#e8b75d', [0, 0.02, 0]],
  ],
  mailbox: () => [
    [rod(0.022, 0.5, 7), '#c98b5f', [0, 0.25, 0]],
    [box(0.2, 0.13, 0.26), DYE, [0, 0.55, 0]],
    [rod(0.1, 0.26, 16).rotateX(Math.PI / 2), DYE, [0, 0.615, 0]],
    [rod(0.084, 0.012, 16).rotateX(Math.PI / 2), '#fffaf5', [0, 0.61, 0.13]],
    [box(0.168, 0.12, 0.012), '#fffaf5', [0, 0.555, 0.13]],
    [box(0.11, 0.014, 0.016), '#7c4a78', [0, 0.6, 0.134]],
    [box(0.012, 0.13, 0.02), '#ffd07c', [0.108, 0.68, -0.03]],
    [box(0.012, 0.045, 0.07), '#ffd07c', [0.108, 0.73, 0]],
    [box(0.14, 0.09, 0.008), '#fffdf8', [0.01, 0.63, 0.16], [0.5, 0, 0.12]],
    [star(5, 0.018, 0.009, 0.004), '#e8357f', [0.01, 0.645, 0.172], [0.5, 0, 0.12]],
    ...[0, 1.7, 3.2, 4.6].map((turn, i) => [blade(turn, { high: 0.13 + (i % 2) * 0.04, wide: 0.014, lean: 0.05, from: [Math.sin(turn) * 0.04, Math.cos(turn) * 0.04] }), '#8cc48c', [], [], 1, { sway: 2 }]),
  ],
  bench: () => [
    ...[0, 1, 2].map((i) => [box(0.74, 0.024, 0.07), DYE, [0, 0.235, -0.085 + i * 0.085]]),
    ...[0, 1].map((i) => [box(0.74, 0.066, 0.022), DYE, [0, 0.36 + i * 0.1, -0.16 - i * 0.026], [-0.25, 0, 0]]),
    ...[-1, 1].flatMap((side) => [
      [rod(0.075, 0.03, 16).rotateZ(Math.PI / 2), '#e8b75d', [side * 0.3, 0.075, 0.08]], [rod(0.075, 0.03, 16).rotateZ(Math.PI / 2), '#e8b75d', [side * 0.3, 0.075, -0.13]],
      [box(0.026, 0.15, 0.26), '#7c4a78', [side * 0.3, 0.155, -0.02]], [box(0.026, 0.28, 0.026), '#7c4a78', [side * 0.3, 0.36, -0.185], [-0.25, 0, 0]], [box(0.034, 0.024, 0.24), '#7c4a78', [side * 0.35, 0.34, -0.03]],
    ]),
    [ball(0.075, 12, 8), '#ff9cc0', [0.23, 0.3, -0.05], [0.4, 0, 0.3], [1, 0.92, 0.6]],
    [cord([[0.23, 0.36, -0.03], [0.3, 0.27, 0.05], [0.26, 0.255, 0.1], [0.34, 0.2, 0.15], [0.38, 0.02, 0.17], [0.5, 0.012, 0.2]], 0.007, { segments: 18, sides: 4 }), '#ff9cc0'],
  ],
  castle: () => [
    [rod(0.36, 0.16, 20, 0.31), '#f1cd8c', [0, 0.08, 0]],
    [rod(0.17, 0.34, 16, 0.14), '#f6d79b', [0, 0.32, 0]],
    ...Array.from({ length: 6 }, (_, i) => [box(0.05, 0.05, 0.05), '#f6d79b', [Math.sin((i / 6) * TAU) * 0.12, 0.51, Math.cos((i / 6) * TAU) * 0.12], [0, (i / 6) * TAU, 0]]),
    ...[[-0.25, 0.1], [0.25, 0.06], [0.02, -0.25]].flatMap(([x, z]) => [[rod(0.09, 0.2, 12, 0.075), '#f6d79b', [x, 0.24, z]], [rod(0.095, 0.13, 12, 0.006), '#e9bd78', [x, 0.4, z]]]),
    [rod(0.06, 0.02, 14).rotateX(Math.PI / 2), '#a8733f', [0, 0.25, 0.17]],
    [box(0.12, 0.09, 0.02), '#a8733f', [0, 0.2, 0.17]],
    [rod(0.006, 0.26, 5), '#fffaf5', [0, 0.62, 0]],
    [box(0.12, 0.07, 0.006), DYE, [0.064, 0.7, 0], [], 1, { sway: 2 }],
    ...[0.5, 1.4, 2.6, 3.7, 5.3].map((turn, i) => [ball(0.028, 7, 5), i % 2 ? '#ffb0c4' : '#fff3ee', [Math.sin(turn) * 0.34, 0.14, Math.cos(turn) * 0.34], [], [1, 0.8, 1]]),
  ],
  sharpener: () => [
    [block(0.52, 0.34, 0.36, 0.05), DYE, [0, 0.18, 0]],
    [box(0.3, 0.026, 0.25), '#c9ced9', [0.03, 0.355, 0.01], [0, 0.32, 0.05]],
    [rod(0.032, 0.02, 14), '#e8b75d', [0.03, 0.376, 0.01]],
    [box(0.044, 0.008, 0.009), '#a86c38', [0.03, 0.389, 0.01], [0, 0.7, 0]],
    [rod(0.085, 0.02, 18).rotateZ(Math.PI / 2), '#43204a', [-0.262, 0.19, 0]],
    [ring(0.09, 0.012, 5, 20).rotateY(Math.PI / 2), '#fffaf5', [-0.266, 0.19, 0]],
    ...[-1, 1].flatMap((side) => [-0.1, 0, 0.1].map((x) => [box(0.02, 0.2, 0.012), '#fffaf5', [x, 0.18, side * 0.182]])),
    [cord([[0.2, 0.4, 0.06], [0.32, 0.46, 0.12], [0.42, 0.34, 0.2], [0.34, 0.2, 0.28], [0.44, 0.08, 0.32], [0.58, 0.04, 0.26]], 0.03, { segments: 22, sides: 4 }).scale(1, 1, 1), '#f8d9ae'],
  ],
  toadstool: () => [[0, 0, 1, 0], [0.24, 0.12, 0.6, 1.4], [-0.2, 0.16, 0.44, 3.1]].flatMap(([x, z, size, turn]) => [
    [lathe([[0.09, 0], [0.07, 0.16], [0.062, 0.4], [0.1, 0.52]].map(([a, b]) => [a * size, b * size]), 12), '#fff0e2', [x, 0, z]],
    [lathe([[0.02, 0.44], [0.24, 0.42], [0.3, 0.45], [0.27, 0.58], [0.16, 0.7], [0.002, 0.75]].map(([a, b]) => [a * size, b * size]), 18), DYE, [x, 0, z], [0, turn, 0], 1, { glow: 0.55 }],
    [ring(0.295 * size, 0.014 * size, 4, 20), '#fff0e2', [x, 0.45 * size, z], [Math.PI / 2, 0, 0], 1, { glow: 0.4 }],
    ...[[0.4, 0.2], [1.7, 0.16], [2.9, 0.21], [4.1, 0.15], [5.3, 0.2]].map(([way, reach]) => [ball(0.036 * size, 7, 5), '#fff3ee', [x + Math.sin(way + turn) * reach * size, (0.64 - (reach - 0.15) * 1.2) * size, z + Math.cos(way + turn) * reach * size], [], 1, { glow: 0.9 }]),
  ]),
};
const TINTS = {
  mailbox: ['#e8357f', '#4d9fd8', '#9b6fd0', '#ff7d5c'],
  bench: ['#c98b5f', '#6fc7b2', '#f7a24f'],
  castle: ['#e8357f', '#4d9fd8', '#9b6fd0'],
  sharpener: ['#4d9fd8', '#ff7d5c', '#6fc7b2', '#ffb84d'],
  toadstool: ['#ff7fa8', '#b48cff', '#ff9f5c', '#7fd6d0'],
  lamp: ['#e8357f', '#9b6fd0', '#6fc7b2'],
  hut: ['#e8357f', '#4d9fd8', '#ffb84d', '#6fc7b2', '#9b6fd0'],
  parasol: ['#ff6f9f', '#4d9fd8', '#ffb84d', '#6fc7b2'],
  palm: ['#5fb58a', '#7cc793', '#48a58b'],
  shell: ['#ffb0c4', '#ffd0a8', '#d9c2ff', '#a9dcea'],
  starfish: ['#ff9d6b', '#ff7f9c', '#ffc35c'],
  bucket: ['#e8357f', '#4d9fd8', '#ffc35c'],
  pencil: ['#e8357f', '#ffb84d', '#4d9fd8', '#6fc7b2', '#9b6fd0', '#ff7d5c'],
  crayon: ['#ff7d5c', '#ffc35c', '#6fc7b2', '#e8357f', '#4d9fd8'],
  curl: ['#e8357f', '#ffb84d', '#4d9fd8', '#9b6fd0'],
  books: ['#e8357f', '#4d9fd8', '#6fc7b2', '#ff7d5c'],
  eraser: ['#ff8fb4', '#7fb6ea', '#a6d98f'],
  clip: ['#e8357f', '#4d9fd8', '#c9ced9', '#ffb84d'],
  pin: ['#e8357f', '#4d9fd8', '#ffb84d', '#6fc7b2'],
  lantern: ['#ff9f5c', '#ff7fa8', '#ffc861', '#c79bff'],
  candle: ['#e59bd0', '#a78be6', '#ff9f9f'],
};
export const isWorldThing = (kind) => kind in THINGS;
export const buildThing = (kind) => dressed(THINGS[kind]());
export const tintsOf = (kind) => TINTS[kind].map(tint);

const flat = (radius, y, wobble = 0, many = 44) => {
  const spots = [];
  const at = (i) => {
    const turn = (i / many) * TAU;
    const reach = radius * (1 + wobble * Math.sin(turn * 5 + 1) + wobble * 0.7 * Math.sin(turn * 8));
    return [Math.cos(turn) * reach, y, Math.sin(turn) * reach];
  };
  for (let i = 0; i < many; i += 1) spots.push(0, y, 0, ...at(i + 1), ...at(i));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.computeVertexNormals();
  return geometry;
};

export const SIGHTS = {
  whale(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(dressed([[flat(1.42, 0.012, 0.03), '#fff3df'], [flat(1.3, 0.016, 0.03), '#a9dcea'], [flat(0.86, 0.02, 0.05), '#c5ebf3']]), ink));
    const body = new THREE.Group();
    const hull = new THREE.SphereGeometry(0.62, 26, 18);
    const { position } = hull.attributes;
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const back = Math.max(0, -x / 0.62);
      const thin = 1 - back ** 1.5 * 0.72;
      position.setXYZ(i, x * (x < 0 ? 1.5 : 1.12), position.getY(i) * thin * 0.86 + back ** 2 * 0.2, position.getZ(i) * thin * 0.96);
    }
    hull.computeVertexNormals();
    const fluke = (side) => surface([[[0, 0, 0], [0, 0.05, 0]], [[-0.16, 0.05, side * 0.2], [-0.02, 0.06, side * 0.2]], [[-0.36, 0.12, side * 0.42], [-0.3, 0.12, side * 0.44]]]);
    body.add(new THREE.Mesh(dressed([
      [hull, '#7fa8e6'],
      [ball(0.56, 22, 14), '#fff3ee', [0.1, -0.1, 0], [], [1.18, 0.78, 0.99]],
      ...Array.from({ length: 9 }, (_, i) => [box(0.075, 0.014, 0.014), '#fff3ee', [0.52 - i * 0.13, 0.505 - Math.abs(i - 2.4) ** 2 * 0.0105, 0], [0, i % 2 ? 0.5 : -0.5, 0.08 * (i - 2)]]),
      ...[-1, 1].flatMap((side) => [
        [ball(0.052, 12, 9), '#2b1230', [0.52, 0.04, side * 0.41], [], [0.8, 1.1, 0.7]],
        [ball(0.017, 6, 5), '#ffffff', [0.545, 0.065, side * 0.445]],
        [ball(0.055, 9, 7), '#ff9db4', [0.42, -0.07, side * 0.475], [], [1, 0.6, 0.3]],
        [surface([[[0.12, -0.1, side * 0.5], [-0.14, -0.12, side * 0.46]], [[-0.02, -0.16, side * 0.76], [-0.24, -0.16, side * 0.66]], [[-0.24, -0.13, side * 0.88], [-0.27, -0.13, side * 0.86]]]), '#6b94d6'],
      ]),
    ]), ink));
    const tail = new THREE.Group();
    tail.position.set(-0.9, 0.2, 0);
    tail.add(new THREE.Mesh(dressed([[fluke(1), '#6b94d6'], [fluke(-1), '#6b94d6'], [ball(0.12, 10, 8), '#7fa8e6', [0.03, 0.01, 0], [], [1.3, 0.8, 0.8]]]), ink));
    body.add(tail);
    const spout = new THREE.Mesh(dressed([0, 1, 2, 3, 4].map((i) => {
      const turn = (i / 5) * TAU;
      const out = (t) => [Math.cos(turn) * t, Math.sin(turn) * t];
      return [cord([[0, 0, 0], [out(0.05)[0], 0.3, out(0.05)[1]], [out(0.2)[0], 0.52, out(0.2)[1]], [out(0.36)[0], 0.42, out(0.36)[1]], [out(0.36)[0], 0.3, out(0.36)[1]], [out(0.28)[0], 0.32, out(0.28)[1]]], 0.022, { segments: 26, sides: 5 }), i % 2 ? '#ffffff' : '#7cc6e6'];
    })), ink);
    spout.position.set(0.12, 0.5, 0);
    body.add(spout);
    root.add(body);
    return { root, live(time) {
      const dive = Math.sin(time * 0.55);
      body.position.y = 0.2 + dive * 0.13;
      body.rotation.set(Math.sin(time * 0.8) * 0.04, 0.5 + Math.sin(time * 0.17) * 0.25, Math.cos(time * 0.55) * 0.07);
      tail.rotation.z = Math.sin(time * 1.3) * 0.28;
      const puff = Math.max(0.001, Math.max(0, Math.sin(time * 0.55 - 0.3)) ** 0.6);
      spout.scale.set(0.5 + puff * 0.6, puff * (1 + Math.sin(time * 7) * 0.04), 0.5 + puff * 0.6);
    } };
  },
  inkwell(ink) {
    const root = new THREE.Group();
    const feather = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const wide = 0.24 * Math.sin(Math.min(1, t * 0.94 + 0.05) * Math.PI) ** 0.7;
      const [x, y] = [0.1 + t * t * 0.62, 0.95 + t * 1.55];
      return [[x - wide, y + wide * 0.7, 0.05 * wide], [x, y, 0.02], [x + wide * 0.8, y + wide * 0.16, 0.06 * wide]];
    });
    root.add(new THREE.Mesh(dressed([
      [flat(0.98, 0.012, 0.1), '#5a43a8'], [flat(0.2, 0.012, 0.14), '#5a43a8', [1.2, 0, 0.3]], [flat(0.1, 0.012, 0.1), '#5a43a8', [1.05, 0, 0.72]],
      [lathe([[0.02, 0], [0.56, 0.02], [0.64, 0.14], [0.6, 0.46], [0.44, 0.64], [0.29, 0.7], [0.28, 0.8]], 8), '#7f6be0'],
      [lathe([[0.36, 0.78], [0.37, 0.88], [0.3, 0.9], [0.02, 0.84]], 24), '#e8b75d'],
      [rod(0.27, 0.02, 20), '#3d2b80', [0, 0.86, 0]],
      [box(0.46, 0.3, 0.02), '#fff3ee', [0, 0.32, 0.585], [-0.09, 0, 0]],
      [box(0.4, 0.24, 0.022), '#ffd9e9', [0, 0.32, 0.588], [-0.09, 0, 0]],
      ...[0.37, 0.31, 0.25].map((y, i) => [box(0.28 - i * 0.05, 0.018, 0.024), '#7c4a78', [0, y, 0.592], [-0.09, 0, 0]]),
      [surface(feather.map(([a, b]) => [a, b])), '#ffb0cd', [], [], 1, { sway: 0.5 }],
      [surface(feather.map(([, b, c]) => [b, c])), '#ff7fae', [], [], 1, { sway: 0.5 }],
      [cord([[-0.02, 0.8, 0.02], [0.1, 0.95, 0.02], [0.28, 1.75, 0.02], [0.72, 2.5, 0.02]], 0.016, { segments: 20, sides: 5 }), '#fff3ee', [], [], 1, { sway: 0.5 }],
    ]), ink));
    return { root };
  },
  compass(ink) {
    const root = new THREE.Group();
    const reach = 0.72;
    root.add(new THREE.Mesh(dressed([
      ...Array.from({ length: 30 }, (_, i) => [box(0.1, 0.008, 0.024), '#c4306c', [Math.sin((i / 30) * TAU) * reach * 1.36, 0.012, Math.cos((i / 30) * TAU) * reach * 1.36], [0, (i / 30) * TAU, 0]]),
      [star(4, 0.16, 0.05, 0.006), '#c4306c', [0, 0.012, 0], [-Math.PI / 2, 0, 0]],
    ]), ink));
    const arm = new THREE.Group();
    const lean = 0.3;
    arm.add(new THREE.Mesh(dressed([
      [box(0.09, 1.5, 0.06), '#c9ced9', [reach * 0.36, 0.86, 0], [0, 0, lean]],
      [rod(0.02, 0.22, 6, 0.045), '#7a8195', [reach * 0.02, 0.1, 0], [Math.PI, 0, lean]],
      [box(0.09, 1.34, 0.06), '#c9ced9', [reach * 0.99, 0.92, 0], [0, 0, -lean]],
      [rod(0.085, 0.42, 6), '#ffb84d', [reach * 1.27, 0.34, 0], [0, 0, -lean]],
      [rod(0.085, 0.16, 6, 0.012).rotateX(Math.PI), '#f8d9ae', [reach * 1.36, 0.07, 0], [0, 0, -lean]],
      [rod(0.13, 0.1, 18).rotateX(Math.PI / 2), '#e8b75d', [reach * 0.68, 1.6, 0]],
      [rod(0.05, 0.3, 12), '#e8b75d', [reach * 0.68, 1.8, 0]],
      ...[0, 1, 2, 3].map((i) => [ring(0.052, 0.008, 4, 14), '#a86c38', [reach * 0.68, 1.72 + i * 0.05, 0], [Math.PI / 2, 0, 0]]),
      [cord([[reach * 0.36, 0.95, 0], [reach * 0.68, 1.02, 0.1], [reach * 0.98, 0.95, 0]], 0.014, { segments: 12, sides: 5 }), '#e8b75d'],
    ]), ink));
    root.add(arm);
    return { root, live(time) { arm.rotation.y = -time * 0.36; } };
  },
  library(ink) {
    const root = new THREE.Group();
    const stack = [[1.5, 0.42, 1.12, 0.05, '#e8357f'], [1.36, 0.36, 1.04, -0.12, '#4d9fd8'], [1.24, 0.4, 0.98, 0.1, '#ffb84d'], [1.02, 0.3, 0.84, -0.06, '#6fc7b2']];
    let base = 0;
    const pieces = stack.flatMap(([x, y, z, turn, color], i) => {
      const from = base;
      base += y;
      const at = (a, b, c) => [Math.cos(turn) * a + Math.sin(turn) * c, from + b, -Math.sin(turn) * a + Math.cos(turn) * c];
      return [
        ...[0.028, y - 0.028].map((b) => [box(x, 0.056, z), color, at(0, b, 0), [0, turn, 0]]),
        [box(0.07, y, z), color, at(-x / 2 + 0.035, y / 2, 0), [0, turn, 0]],
        [box(x - 0.13, y - 0.11, z - 0.11), '#fffaf0', at(0.01, y / 2, 0), [0, turn, 0]],
        ...[0.3, 0.5, 0.7].map((part) => [box(x - 0.126, 0.008, z - 0.106), '#ecd9cf', at(0.01, y * part, 0), [0, turn, 0]]),
        ...(i ? [-0.26, 0.24].flatMap((a) => [[box(0.2, y * 0.56, 0.03), '#ffd98a', at(a, y / 2, z / 2 - 0.045), [0, turn, 0], 1, { glow: 1 }], [box(0.21, 0.02, 0.04), '#7c4a78', at(a, y / 2, z / 2 - 0.045), [0, turn, 0]], [box(0.02, y * 0.56, 0.04), '#7c4a78', at(a, y / 2, z / 2 - 0.045), [0, turn, 0]]]) : [
          [box(0.24, 0.3, 0.03), '#6f4aa0', at(0, 0.2, z / 2 - 0.045), [0, turn, 0]], [ball(0.018, 6, 5), '#ffd07c', at(0.07, 0.2, z / 2 - 0.02)],
          [box(0.34, 0.05, 0.2), '#d9a673', at(0, 0.025, z / 2 + 0.05), [0, turn, 0]],
        ]),
      ];
    });
    root.add(new THREE.Mesh(dressed([
      ...pieces,
      [surface([[[-0.66, base - 0.03, 0.5], [0, base + 0.5, 0.5], [0.66, base - 0.03, 0.5]], [[-0.66, base - 0.03, -0.5], [0, base + 0.5, -0.5], [0.66, base - 0.03, -0.5]]]), '#8a78ea'],
      [surface([[[-0.6, base + 0.02, 0.44], [0, base + 0.45, 0.44], [0.6, base + 0.02, 0.44]], [[-0.6, base - 0.02, 0.44], [0, base - 0.02, 0.44], [0.6, base - 0.02, 0.44]]]), '#fffaf0'],
      [rod(0.1, 0.02, 18).rotateX(Math.PI / 2), '#ffd98a', [0, base + 0.2, 0.45], [], 1, { glow: 1 }],
      ...pencil(0.62, '#ff7d5c', 0.075).map(([shape, color, [x, y, z], ...rest]) => [shape, color, [x + 0.34, y + base + 0.05, z - 0.2], ...rest]),
    ]), ink));
    return { root };
  },
  moon(ink) {
    const root = new THREE.Group();
    const hung = new THREE.Group();
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.78, Math.PI * 0.32, Math.PI * 1.68, false);
    shape.absarc(0.42, 0, 0.72, Math.PI * 1.44, Math.PI * 0.56, true);
    const moon = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 26 });
    hung.add(new THREE.Mesh(dressed([
      [moon, '#ffe7a6', [0, 0, -0.06], [], 1, { glow: 0.8 }],
      ...[[-0.48, 0.24, 0.07], [-0.56, -0.14, 0.05], [-0.3, -0.5, 0.06]].map(([x, y, size]) => [rod(size, 0.02, 14).rotateX(Math.PI / 2), '#f6cf7a', [x, y, 0.115], [], 1, { glow: 0.6 }]),
      ...[-0.2, 0.2].map((x) => [rod(0.008, 6, 4), '#fff3ee', [x, 3.62, 0]]),
      ...[-0.16, 0.16].map((x) => [rod(0.009, 0.74, 4), '#fff3ee', [x + 0.06, -0.98, 0]]),
      [box(0.46, 0.045, 0.2), '#c98b4f', [0.06, -1.36, 0]],
      ...[[0.62, 0.42, 0.15], [0.86, -0.1, 0.1], [0.5, -0.56, 0.12]].flatMap(([x, y, size]) => [[star(5, size, size * 0.46, 0.03), '#fff0c2', [x, y, 0], [], 1, { glow: 1.1 }], [rod(0.005, 4, 4), '#fff3ee', [x, y + 2 + size, 0]]]),
    ]), ink));
    root.add(hung);
    return { root, live(time) {
      hung.position.y = 2.6;
      hung.rotation.set(Math.sin(time * 0.6) * 0.05, Math.sin(time * 0.31) * 0.34, Math.sin(time * 0.5) * 0.045);
    } };
  },
  telescope(ink) {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(dressed([
      ...[0, 1, 2].map((i) => [rod(0.028, 1.24, 7, 0.036), '#c98b4f', [Math.sin((i / 3) * TAU) * 0.25, 0.58, Math.cos((i / 3) * TAU) * 0.25], [-Math.cos((i / 3) * TAU) * 0.4, 0, Math.sin((i / 3) * TAU) * 0.4]]),
      [rod(0.12, 0.09, 16), '#e8b75d', [0, 1.14, 0]], [flat(0.6, 0.012, 0.02), '#8f7ad8'], [flat(0.52, 0.016, 0.02), '#a792ec'],
    ]), ink));
    const tube = new THREE.Group();
    tube.position.y = 1.26;
    tube.rotation.order = 'YXZ';
    tube.add(new THREE.Mesh(dressed([
      [rod(0.17, 0.6, 20).rotateX(Math.PI / 2), '#e8357f', [0, 0, 0.36]], [rod(0.13, 0.5, 20).rotateX(Math.PI / 2), '#fff3ee', [0, 0, -0.16]], [rod(0.09, 0.36, 18).rotateX(Math.PI / 2), '#8a78ea', [0, 0, -0.52]],
      ...[[0.18, 0.65], [0.18, 0.08], [0.14, -0.39], [0.1, -0.7]].map(([size, z]) => [ring(size, 0.024, 7, 24), '#e8b75d', [0, 0, z]]),
      [rod(0.15, 0.02, 20).rotateX(Math.PI / 2), '#cfeaff', [0, 0, 0.665], [], 1, { glow: 0.9 }],
    ]), ink));
    root.add(tube);
    return { root, live(time) { tube.rotation.set(-0.62 + Math.sin(time * 0.23) * 0.16, 0.5 + Math.sin(time * 0.17) * 0.7, 0); } };
  },
};

export const hangingStar = () => dressed([
  [star(5, 0.42, 0.19, 0.06), DYE, [0, 0, -0.03], [], 1, { glow: 1.2 }],
  [rod(0.006, 7, 4), '#ffffff', [0, 3.9, 0]],
]);
export const gull = () => dressed([
  [surface([[[0, 0, 0.12], [0, 0.02, -0.16]], [[0.24, 0.12, 0.06], [0.24, 0.12, -0.1]], [[0.56, 0.05, -0.06], [0.54, 0.05, -0.1]]]), '#ffffff'],
  [surface([[[0, 0, 0.12], [0, 0.02, -0.16]], [[-0.24, 0.12, 0.06], [-0.24, 0.12, -0.1]], [[-0.56, 0.05, -0.06], [-0.54, 0.05, -0.1]]]), '#eef4ff'],
  [ball(0.07, 8, 6), '#ffffff', [0, 0, 0], [], [0.8, 0.8, 2.2]], [rod(0.03, 0.09, 5, 0.003).rotateX(Math.PI / 2), '#ffb84d', [0, 0, 0.18]],
]);
export const dart = () => dressed([
  [surface([[[0, 0.02, 0.5], [0, 0.02, 0.5]], [[0.34, 0.08, -0.3], [0.03, 0.02, -0.3]]]), DYE], [surface([[[0, 0.02, 0.5], [0, 0.02, 0.5]], [[-0.34, 0.08, -0.3], [-0.03, 0.02, -0.3]]]), DYE],
  [surface([[[0, 0.02, 0.5], [0, 0.02, 0.5]], [[0, 0.02, -0.3], [0, -0.12, -0.3]]]), '#fff3ee'],
]);
export const kite = () => {
  const [x, y] = [0.62, 2.55];
  const [top, side, foot] = [[x, y + 0.34], [0.26, y + 0.06], [x - 0.06, y - 0.42]];
  const face = (a, b, c) => surface([[[...a, 0], [...a, 0]], [[...b, 0.02], [...c, 0.02]]]);
  const middle = [x, y + 0.06];
  return dressed([
    [face(top, [x - side[0], side[1]], middle), DYE], [face(top, middle, [x + side[0], side[1]]), '#fffaf5'],
    [face(foot, [x - side[0], side[1]], middle), '#fffaf5'], [face(foot, middle, [x + side[0], side[1]]), DYE],
    [box(0.52, 0.014, 0.014), '#c98b5f', [x, side[1], 0.02]], [box(0.014, 0.76, 0.014), '#c98b5f', [x - 0.03, y - 0.04, 0.02], [0, 0, -0.08]],
    [cord([[0, 0.06, 0], [0.3, 1.1, 0], [x - 0.02, y - 0.02, 0.03]], 0.006, { segments: 14, sides: 3 }), '#fffaf5'],
    [cord([[...foot, 0], [x - 0.2, y - 0.62, 0.04], [x - 0.12, y - 0.86, 0], [x - 0.34, y - 1.08, 0.05]], 0.008, { segments: 16, sides: 3 }), '#ffd07c'],
    ...[[x - 0.17, y - 0.58], [x - 0.13, y - 0.82], [x - 0.33, y - 1.06]].flatMap(([a, b], i) => [-1, 1].map((k) => [box(0.09, 0.06, 0.01), ['#ff7fae', '#8fdccb', '#ffd36b'][i], [a + k * 0.05, b, 0.03], [0, 0, k * 0.5 + 0.3]])),
    [rod(0.05, 0.02, 12), '#c98b4f', [0, 0.012, 0]], [rod(0.034, 0.07, 12), DYE, [0, 0.05, 0]], [rod(0.05, 0.02, 12), '#c98b4f', [0, 0.092, 0]],
  ]);
};
