import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { seated } from './pair-tailor.js';

const TAU = Math.PI * 2;
const [along, across, out] = Array.from({ length: 3 }, () => new THREE.Vector3());
const seat = new THREE.Matrix4();

export function stitch(from, to, normal, { thick = 0.006, color = '#ffffff', lean = 0, sides = 4 } = {}) {
  along.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const long = along.length();
  out.set(...normal).normalize();
  along.normalize().applyAxisAngle(out, lean);
  across.crossVectors(along, out).normalize();
  out.crossVectors(across, along);
  seat.makeBasis(across, along, out).setPosition((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  return [new THREE.CapsuleGeometry(thick, Math.max(0.001, long - thick), 1, sides).scale(1, 1, 0.75).applyMatrix4(seat), color];
}

export function seam(path, many, { fill = 0.58, from = 0, to = 1, ...look } = {}) {
  return Array.from({ length: many }, (_, i) => {
    const [a, b] = [(i + 0.5 - fill / 2) / many, (i + 0.5 + fill / 2) / many].map((t) => path(from + (to - from) * t));
    return stitch(a.at, b.at, a.out, look);
  });
}

export function knit(radius, thick, ribs, { sides = 8, dent = 0.09 } = {}) {
  const geometry = new THREE.TorusGeometry(radius, thick, sides, ribs * 3);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const turn = Math.atan2(y, x);
    const [cx, cy] = [Math.cos(turn) * radius, Math.sin(turn) * radius];
    const swell = 1 + Math.cos(turn * ribs) * dent;
    position.setXYZ(i, cx + (x - cx) * swell, cy + (y - cy) * swell, z * swell);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function placed(pieces, [x, y, z], [a = 0, b = 0, c = 0] = []) {
  const whole = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a, b, c)).setPosition(x, y, z);
  const own = new THREE.Object3D();
  return pieces.map(([shape, color, spot = [], turn = [], scale = 1, cloth]) => {
    own.position.set(...[0, 1, 2].map((i) => spot[i] ?? 0));
    own.rotation.set(...[0, 1, 2].map((i) => turn[i] ?? 0));
    if (Array.isArray(scale)) own.scale.set(...scale);
    else own.scale.setScalar(scale);
    own.updateMatrix();
    return [seated(shape, own.matrix).applyMatrix4(whole), color, [], [], 1, cloth];
  });
}
