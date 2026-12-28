import * as THREE from '../../../../assets/librerias/three.module.min.js';

const TAU = Math.PI * 2;
const [along, across, out] = Array.from({ length: 3 }, () => new THREE.Vector3());
const seat = new THREE.Matrix4();

export function around(points, lift = 0) {
  const radiusAt = (y) => {
    const i = Math.max(1, points.findIndex(([, high]) => high >= y));
    const [[r0, y0], [r1, y1]] = [points[i - 1], points[i]];
    return r0 + ((r1 - r0) * (y - y0)) / Math.max(0.0001, y1 - y0);
  };
  return (turn, y, more = 0) => {
    const slope = (radiusAt(y + 0.012) - radiusAt(y - 0.012)) / 0.024;
    const long = Math.hypot(1, slope);
    const [nx, ny, nz] = [Math.sin(turn) / long, -slope / long, Math.cos(turn) / long];
    const reach = radiusAt(y);
    const high = lift + more;
    return { at: [Math.sin(turn) * reach + nx * high, y + ny * high, Math.cos(turn) * reach + nz * high], out: [nx, ny, nz] };
  };
}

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

export function applique(surface, { turn, y, wide, tall, thick = 0.01, rings = 6, sides = 26, shape = () => 1 }) {
  const spots = [...surface(turn, y, thick).at];
  const order = [];
  for (let ring = 1; ring <= rings; ring += 1) {
    const part = ring / rings;
    const lift = ring === rings ? -0.004 : thick * (1 - part ** 6 * 0.45);
    for (let i = 0; i < sides; i += 1) {
      const angle = (i / sides) * TAU;
      const reach = part * shape(angle);
      spots.push(...surface(turn + Math.cos(angle) * wide * reach, y + Math.sin(angle) * tall * reach, lift).at);
      const [here, next] = [1 + (ring - 1) * sides + i, 1 + (ring - 1) * sides + ((i + 1) % sides)];
      if (ring === 1) order.push(0, here, next);
      else order.push(here - sides, here, next, here - sides, next, next - sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setIndex(order);
  geometry.computeVertexNormals();
  return geometry;
}

export function hem(surface, { turn, y, wide, tall, many, inset = 0.84, lift = 0.007, shape = () => 1, ...look }) {
  return seam((t) => {
    const angle = t * TAU;
    const reach = inset * shape(angle);
    return surface(turn + Math.cos(angle) * wide * reach, y + Math.sin(angle) * tall * reach, lift);
  }, many, look);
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
  return pieces.map(([shape, color, spot = [], turn = [], scale = 1]) => {
    own.position.set(...[0, 1, 2].map((i) => spot[i] ?? 0));
    own.rotation.set(...[0, 1, 2].map((i) => turn[i] ?? 0));
    if (Array.isArray(scale)) own.scale.set(...scale);
    else own.scale.setScalar(scale);
    own.updateMatrix();
    return [shape.clone().applyMatrix4(own.matrix).applyMatrix4(whole), color];
  });
}
