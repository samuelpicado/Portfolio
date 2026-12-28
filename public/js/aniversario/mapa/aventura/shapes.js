import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { rounded, slab } from '../../lobby/lobby-kit.js';

export const TAU = Math.PI * 2;
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const rod = (radius, height, sides = 10, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);
export const block = (x, y, z, soft) => slab(rounded(x, y, soft), z - 0.05, 0.025, { segments: 2, curve: 4 });
export const ball = (radius, wide = 12, tall = 9) => new THREE.SphereGeometry(radius, wide, tall);
export const ring = (radius, thick, sides = 6, many = 22, arc = TAU) => new THREE.TorusGeometry(radius, thick, sides, many, arc);
export const lathe = (points, sides = 18, from = 0, long = TAU) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(0.0005, x), y)), sides, from, long);

export function surface(rows) {
  const spots = [];
  rows.slice(1).forEach((row, i) => row.slice(1).forEach((_, k) => {
    const [a, b, c, d] = [rows[i][k], rows[i][k + 1], row[k], row[k + 1]];
    spots.push(...a, ...b, ...d, ...a, ...d, ...c, ...a, ...d, ...b, ...a, ...c, ...d);
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function star(points, outer, inner, depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i += 1) {
    const reach = i % 2 ? inner : outer;
    const turn = (i / (points * 2)) * TAU;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(turn) * reach, Math.cos(turn) * reach);
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: outer * 0.07, bevelSegments: 2 });
}

export function blade(turn, { high, wide, lean, from = [0, 0] }) {
  const rows = [0, 0.55, 1].map((t) => {
    const [reach, half] = [lean * t * t, wide * (1 - t * 0.94)];
    const at = (side) => [from[0] + Math.sin(turn) * reach + Math.cos(turn) * half * side, high * t, from[1] + Math.cos(turn) * reach - Math.sin(turn) * half * side];
    return [at(-1), at(1)];
  });
  return surface(rows);
}
