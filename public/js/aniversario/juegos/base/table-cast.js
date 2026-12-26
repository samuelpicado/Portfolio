import * as THREE from '../../../../assets/librerias/three.module.min.js';

const BLOCK = 4;
const LOOSE = 1.25;

export function egg(at, size, { turn = [0, 0, 0], soft } = {}) {
  const back = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)).invert().elements;
  const [ax, ay, az, , bx, by, bz, , cx, cy, cz, , dx, dy, dz] = back;
  const [wide, deep, high] = size.map((value) => 1 / value);
  const reach = Math.max(...size);
  return {
    soft,
    middle: at,
    reach,
    box: [at.map((value) => value - reach), at.map((value) => value + reach)],
    far(x, y, z) {
      const a = (ax * x + bx * y + cx * z + dx) * wide;
      const b = (ay * x + by * y + cy * z + dy) * deep;
      const c = (az * x + bz * y + cz * z + dz) * high;
      const near = Math.sqrt(a * a + b * b + c * c);
      return near < 1e-4 ? -reach : (near * (near - 1)) / Math.sqrt(a * a * wide * wide + b * b * deep * deep + c * c * high * high);
    },
  };
}

export function limb(from, to, start, end = start, { soft } = {}) {
  const [fx, fy, fz] = from;
  const [bx, by, bz] = to.map((value, i) => value - from[i]);
  const long = bx * bx + by * by + bz * bz;
  const drop = start - end;
  const rest = long - drop * drop;
  const inverse = 1 / long;
  const slope = Math.sign(drop) * drop * drop;
  return {
    soft,
    middle: from.map((value, i) => (value + to[i]) / 2),
    reach: Math.sqrt(long) / 2 + Math.max(start, end),
    box: [from.map((value, i) => Math.min(value - start, to[i] - end)), from.map((value, i) => Math.max(value + start, to[i] + end))],
    far(x, y, z) {
      const px = x - fx;
      const py = y - fy;
      const pz = z - fz;
      const along = px * bx + py * by + pz * bz;
      const past = along - long;
      const sx = px * long - bx * along;
      const sy = py * long - by * along;
      const sz = pz * long - bz * along;
      const aside = sx * sx + sy * sy + sz * sz;
      const here = along * along * long;
      const there = past * past * long;
      const lean = slope * aside;
      if (Math.sign(past) * rest * there > lean) return Math.sqrt(aside + there) * inverse - end;
      if (Math.sign(along) * rest * here < lean) return Math.sqrt(aside + here) * inverse - start;
      return (Math.sqrt(aside * rest * inverse) + along * drop) * inverse - start;
    },
  };
}
export function chain(points, [thick, thin], { count = points.length * 2, ...options } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const spots = curve.getSpacedPoints(count).map((spot) => spot.toArray());
  const size = (i) => thick + (thin - thick) * (i / count);
  return spots.slice(1).map((spot, i) => limb(spots[i], spot, size(i), size(i + 1), options));
}

export function cast(shapes, { step = 0.024, soft = 0.05, floor = 0 } = {}) {
  const parts = shapes.map(({ middle, soft: own = soft, ...some }) => ({ ...some, x: middle[0], y: middle[1], z: middle[2], wide: own }));
  const field = (x, y, z) => {
    let all = Infinity;
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      const { wide } = part;
      const limit = all + wide + part.reach;
      const ax = x - part.x;
      const ay = y - part.y;
      const az = z - part.z;
      if (limit > 0 && ax * ax + ay * ay + az * az > limit * limit) continue;
      const near = part.far(x, y, z);
      const mix = Math.max(wide - Math.abs(all - near), 0) / wide;
      all = Math.min(all, near) - mix * mix * wide * 0.25;
    }
    const low = floor - z;
    const edge = Math.max(0.024 - Math.abs(all - low), 0) / 0.024;
    return Math.max(all, low) + edge * edge * 0.006;
  };
  const low = [0, 1, 2].map((axis) => Math.min(...parts.map(({ box }) => box[0][axis])) - step * 2);
  const high = [0, 1, 2].map((axis) => Math.max(...parts.map(({ box }) => box[1][axis])) + step * 2);
  low[2] = Math.max(low[2], floor - step * 2);
  const [wide, deep, tall] = low.map((value, axis) => Math.ceil((high[axis] - value) / step) + 1);
  const [row, floorSize] = [wide, wide * deep];
  const levels = new Float32Array(floorSize * tall);
  const far = step * (BLOCK / 2) * Math.sqrt(3) * LOOSE;
  for (let k = 0; k < tall; k += BLOCK) {
    for (let j = 0; j < deep; j += BLOCK) {
      for (let i = 0; i < wide; i += BLOCK) {
        const middle = field(low[0] + (i + BLOCK / 2) * step, low[1] + (j + BLOCK / 2) * step, low[2] + (k + BLOCK / 2) * step);
        const isFar = Math.abs(middle) > far;
        for (let c = k; c < Math.min(tall, k + BLOCK); c += 1) {
          for (let b = j; b < Math.min(deep, j + BLOCK); b += 1) {
            for (let a = i; a < Math.min(wide, i + BLOCK); a += 1) {
              levels[c * floorSize + b * row + a] = isFar ? middle : field(low[0] + a * step, low[1] + b * step, low[2] + c * step);
            }
          }
        }
      }
    }
  }

  const steps = Array.from({ length: 8 }, (_, n) => (n & 1) + ((n >> 1) & 1) * row + (n >> 2) * floorSize);
  const edges = steps.flatMap((_, n) => [1, 2, 4].filter((bit) => !(n & bit)).flatMap((bit) => [n, n | bit]));
  const spots = new Int32Array(levels.length).fill(-1);
  const [places, normals, faces] = [[], [], []];
  const tiny = step * 0.3;
  for (let k = 0; k < tall - 1; k += 1) {
    for (let j = 0; j < deep - 1; j += 1) {
      for (let i = 0; i < wide - 1; i += 1) {
        const at = k * floorSize + j * row + i;
        let signs = 0;
        for (let n = 0; n < 8; n += 1) if (levels[at + steps[n]] < 0) signs |= 1 << n;
        if (!signs || signs === 255) continue;
        let [sumX, sumY, sumZ, count] = [0, 0, 0, 0];
        for (let n = 0; n < 12; n += 1) {
          const one = edges[n * 2];
          const other = edges[n * 2 + 1];
          if (((signs >> one) & 1) === ((signs >> other) & 1)) continue;
          const first = levels[at + steps[one]];
          const part = first / (first - levels[at + steps[other]]);
          const way = other - one;
          sumX += (one & 1) + (way === 1 ? part : 0);
          sumY += ((one >> 1) & 1) + (way === 2 ? part : 0);
          sumZ += (one >> 2) + (way === 4 ? part : 0);
          count += 1;
        }
        const x = low[0] + (i + sumX / count) * step;
        const y = low[1] + (j + sumY / count) * step;
        const z = low[2] + (k + sumZ / count) * step;
        const a = field(x + tiny, y - tiny, z - tiny);
        const b = field(x - tiny, y - tiny, z + tiny);
        const c = field(x - tiny, y + tiny, z - tiny);
        const d = field(x + tiny, y + tiny, z + tiny);
        const wayX = a - b - c + d;
        const wayY = c - a - b + d;
        const wayZ = b - a - c + d;
        const size = Math.sqrt(wayX * wayX + wayY * wayY + wayZ * wayZ) || 1;
        const off = Math.max(-step, Math.min(step, (a + b + c + d) / 4)) / size;
        spots[at] = places.length / 3;
        places.push(x - wayX * off, y - wayY * off, z - wayZ * off);
        normals.push(wayX / size, wayY / size, wayZ / size);
      }
    }
  }
  const shifts = [1, row, floorSize];
  for (let k = 1; k < tall - 1; k += 1) {
    for (let j = 1; j < deep - 1; j += 1) {
      for (let i = 1; i < wide - 1; i += 1) {
        const at = k * floorSize + j * row + i;
        const isIn = levels[at] < 0;
        for (let axis = 0; axis < 3; axis += 1) {
          if (levels[at + shifts[axis]] < 0 === isIn) continue;
          const [one, other] = [shifts[(axis + 1) % 3], shifts[(axis + 2) % 3]];
          const [a, b, c, d] = [spots[at - one - other], spots[at - other], spots[at], spots[at - one]];
          faces.push(...(isIn ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}

export function loft(strips) {
  const [places, normals, faces] = [[], [], []];
  strips.forEach((loops) => {
    const count = loops[0].length;
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position', new THREE.Float32BufferAttribute(loops.flat(2), 3));
    const list = [];
    for (let k = 0; k < loops.length - 1; k += 1) {
      for (let i = 0; i < count; i += 1) {
        const [a, b] = [k * count + i, k * count + ((i + 1) % count)];
        list.push(a, b, b + count, a, b + count, a + count);
      }
    }
    strip.setIndex(list);
    strip.computeVertexNormals();
    const from = places.length / 3;
    faces.push(...list.map((value) => value + from));
    places.push(...strip.attributes.position.array);
    normals.push(...strip.attributes.normal.array);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  return geometry;
}
