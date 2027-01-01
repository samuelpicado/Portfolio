import { FINE } from '../../comun/sharpness.js';
import { TAU, THREE } from './table-set.js';

export const HALF = Math.PI / 2;
const isSmall = FINE <= 2048;
const fewer = (count, least = 4, part = 0.72) => (isSmall ? Math.min(count, Math.max(least, Math.round(count * part))) : count);
export const GRAINS = {
  plain: 0, wood: 1, cloth: 2, knit: 3, stone: 4, marble: 5, bark: 6, hide: 7, hair: 8, leaf: 9, straw: 10, crumb: 11, felt: 12, brushed: 13, skin: 14, brick: 15, linen: 16,
};
const MAPPED = new Set(['knit', 'hair', 'leaf', 'straw']);
const REACH = 8192;
const SHADES = 64;
const SHORT = 7;

const shapes = new Map();
export function once(name, make) {
  if (!shapes.has(name)) shapes.set(name, Object.assign(make(), { name }));
  return shapes.get(name);
}
export const chaos = (seed) => {
  let state = (seed * 9301 + 49297) % 233280;
  return (low = 0, high = 1) => {
    state = (state * 9301 + 49297) % 233280;
    return low + (state / 233280) * (high - low);
  };
};
export const mix = (from, to, part) => from + (to - from) * part;
export const tint = (color, by, other = '#000000') => new THREE.Color(color).lerp(new THREE.Color(other), by);
export const pale = (color, by) => tint(color, by, '#ffffff');

function shaped(spots, index, { ways, map, tones } = {}) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setIndex(index);
  if (ways) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(ways, 3));
  else geometry.computeVertexNormals();
  if (map) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2));
  if (tones) geometry.setAttribute('tone', new THREE.Float32BufferAttribute(tones, 3));
  return geometry;
}

function blockOf(wide, deep, tall, radius, bevel, curve, steps) {
  const [spots, ways, index] = [[], [], []];
  const around = (curve + 1) * 4;
  const ring = (inset, z, flat) => {
    const start = spots.length / 3;
    const round = Math.max(0.0006, radius - inset);
    const [x, y] = [wide / 2 - inset - round, deep / 2 - inset - round];
    for (let side = 0; side < 4; side += 1) {
      const [right, high] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][side];
      for (let i = 0; i <= curve; i += 1) {
        const angle = (side + i / curve) * HALF;
        spots.push(right * x + Math.cos(angle) * round, high * y + Math.sin(angle) * round, z);
        ways.push(...(typeof flat === 'number' ? [Math.cos(angle) * Math.cos(flat), Math.sin(angle) * Math.cos(flat), Math.sin(flat)] : [0, 0, flat[0]]));
      }
    }
    return start;
  };
  const lid = (start, isTop) => {
    for (let i = 1; i < around - 1; i += 1) index.push(...(isTop ? [start, start + i, start + i + 1] : [start, start + i + 1, start + i]));
  };
  const rings = [];
  for (let half = 0; half < 2; half += 1) {
    for (let i = 0; i <= steps; i += 1) {
      const angle = half ? (i / steps) * HALF : (i / steps - 1) * HALF;
      rings.push(ring(bevel * (1 - Math.cos(angle)), (half ? 1 : -1) * (tall / 2 - bevel) + Math.sin(angle) * bevel, angle));
    }
  }
  for (let k = 0; k < rings.length - 1; k += 1) {
    for (let i = 0; i < around; i += 1) {
      const next = (i + 1) % around;
      const [a, b, c, d] = [rings[k] + i, rings[k] + next, rings[k + 1] + i, rings[k + 1] + next];
      index.push(a, b, d, a, d, c);
    }
  }
  lid(ring(bevel, -tall / 2, [-1]), false);
  lid(ring(bevel, tall / 2, [1]), true);
  return shaped(spots, index, { ways });
}
export const box = (wide, deep, tall, radius = 0.03, bevel = 0.012) => once(`box ${wide} ${deep} ${tall} ${radius} ${bevel}`, () => {
  if (bevel <= 0.004 && radius <= 0.008 && Math.min(wide, deep, tall) < 0.0161) return new THREE.BoxGeometry(wide, deep, tall);
  const least = Math.min(wide, deep) / 2 - 0.0004;
  const [round, edge] = [Math.min(radius, least), Math.min(bevel, tall / 2 - 0.0002, least)];
  const big = Math.max(wide, deep, tall);
  return blockOf(wide, deep, tall, round, edge, round > 0.05 ? 5 : round > 0.02 ? 3 : big < 0.09 ? 1 : 2, edge > 0.03 ? 4 : edge > 0.014 ? 2 : 1);
});

function turned(points, segments, bevel) {
  const profile = [];
  points.forEach(([radius, height], i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    const lean = before && after ? Math.abs(Math.atan2(after[1] - height, after[0] - radius) - Math.atan2(height - before[1], radius - before[0])) : 0;
    if (!bevel || Math.min(lean, TAU - lean) < 0.7) {
      profile.push([radius, height]);
      return;
    }
    [before, after].forEach(([x, y]) => {
      const part = Math.min(0.42, bevel / (Math.hypot(x - radius, y - height) || 1));
      profile.push([radius + (x - radius) * part, height + (y - height) * part]);
    });
  });
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(1e-4, x), y)), fewer(segments, 10)).rotateX(HALF);
}
export const drum = (low, high, tall, sides = 18, bevel = 0.012) => once(`drum ${low} ${high} ${tall} ${sides} ${bevel}`, () => {
  const wide = Math.max(low, high);
  const edge = Math.min(bevel, tall / 3, wide / 3);
  return turned([[0, -tall / 2], [low, -tall / 2], [high, tall / 2], [0, tall / 2]], wide < 0.022 ? 6 : wide < 0.045 ? 9 : wide < 0.1 ? Math.min(sides, 14) : Math.max(sides, 26), wide < 0.012 ? 0 : edge);
});
export const orb = (radius, sides = 12) => once(`orb ${radius} ${sides}`, () => {
  const around = radius < 0.012 ? 6 : radius < 0.03 ? 8 : Math.min(sides, radius < 0.06 ? 10 : 28);
  return new THREE.SphereGeometry(radius, fewer(around, 6), fewer(Math.max(4, Math.round(around * 0.62))));
});
export const hoop = (radius, thick, sides = 24) => once(`hoop ${radius} ${thick} ${sides}`, () => new THREE.TorusGeometry(radius, thick, fewer(thick < 0.008 ? 4 : thick < 0.02 ? 6 : 8), fewer(radius < 0.06 ? 12 : Math.min(sides, 40), 10)));
export const dome = (sides) => once(`dome ${sides}`, () => new THREE.SphereGeometry(1, fewer(sides, 6), Math.max(3, Math.round(sides / 3.4)), 0, TAU, 0, HALF).rotateX(HALF));
export const spun = (name, points, sides = 24, bevel = 0.008) => once(`spun ${name}`, () => turned(points, sides, bevel));
export const cone = (radius, tall, sides = 12) => once(`cone ${radius} ${tall} ${sides}`, () => new THREE.ConeGeometry(radius, tall, sides).rotateX(HALF));
export const cap = (radius, reach, sides = 26) => once(`cap ${radius} ${reach} ${sides}`, () => new THREE.SphereGeometry(radius, sides, 10, 0, TAU, 0, reach).rotateX(HALF));

function looksOut(spots, index, isRound) {
  let sum = 0;
  let [low, wide] = [Infinity, 0];
  for (let i = 0; i < spots.length; i += 3) [low, wide] = [Math.min(low, spots[i + 2]), Math.max(wide, Math.abs(spots[i]))];
  const under = low - wide * 0.3;
  for (let i = 0; i < index.length; i += 3) {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [0, 1, 2].map((k) => [spots[index[i + k] * 3], spots[index[i + k] * 3 + 1], spots[index[i + k] * 3 + 2] - under]);
    if (isRound) sum += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    else {
      const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
      sum += ux * vy - uy * vx - (uz * vx - ux * vz) * 0.4;
    }
  }
  return sum >= 0;
}
export function web(name, [across, along], at, { isRound = false, map = [1, 1], tone } = {}) {
  return once(`web ${name}`, () => {
    if (!tone && across >= 24) [across, along] = [fewer(across, 20, 0.76), fewer(along, 6, 0.76)];
    const [spots, index, uv, tones] = [[], [], [], tone && []];
    for (let j = 0; j <= along; j += 1) {
      for (let i = 0; i <= across; i += 1) {
        const [u, v] = [i / across, j / along];
        const spot = at(u, v);
        spots.push(spot[0], spot[1], spot[2]);
        uv.push(v * map[1], (u - 0.5) * map[0]);
        if (tone) tones.push(...tone(u, v, spot));
      }
    }
    const row = across + 1;
    for (let j = 0; j < along; j += 1) {
      for (let i = 0; i < across; i += 1) {
        const a = j * row + i;
        index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
      }
    }
    if (!looksOut(spots, index, isRound)) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    const geometry = shaped(spots, index, { map: uv, tones });
    if (isRound) {
      const { normal } = geometry.attributes;
      for (let j = 0; j <= along; j += 1) {
        const [one, other] = [j * row, j * row + across];
        const way = ['getX', 'getY', 'getZ'].map((read) => normal[read](one) + normal[read](other));
        const length = Math.hypot(...way) || 1;
        [one, other].forEach((k) => normal.setXYZ(k, ...way.map((value) => value / length)));
      }
    }
    return geometry;
  });
}

const [along, side, high, spin] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function sampled(points, steps, isLoop) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), isLoop, 'centripetal');
  return Array.from({ length: steps + 1 }, (_, i) => curve.getPoint(i / steps));
}
export function tubeOf(points, radius, {
  sides = 7, steps, flat = 1, isLoop = false, up, isOpen = false,
} = {}) {
  sides = fewer(sides);
  const line = sampled(points, fewer(steps ?? Math.max(4, (points.length - 1) * 4), Math.max(2, Math.ceil((points.length - 1) * 1.5))), isLoop);
  const wideAt = typeof radius === 'function' ? radius : () => radius;
  const [spots, uv, index] = [[], [], []];
  let length = 0;
  const rows = [];
  line.forEach((spot, i) => {
    const [before, after] = isLoop ? [line[(i - 1 + line.length - 1) % (line.length - 1)], line[(i + 1) % (line.length - 1)]] : [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    along.subVectors(after, before).normalize();
    if (up) high.set(...(typeof up === 'function' ? up(spot) : up));
    else if (!i) high.set(...(Math.abs(along.z) < 0.9 ? [0, 0, 1] : [0, 1, 0]));
    side.crossVectors(along, high).normalize();
    high.crossVectors(side, along).normalize();
    if (i) length += spot.distanceTo(line[i - 1]);
    const part = i / (line.length - 1);
    rows.push({ spot, wide: wideAt(part), side: side.clone(), high: high.clone(), along: along.clone(), length });
  });
  if (!isLoop && !isOpen) {
    const [first, last] = [rows[0], rows.at(-1)];
    const end = (row, way) => [[0.62, 0.72], [0.95, 0.04]].map(([out, wide]) => ({ ...row, spot: row.spot.clone().addScaledVector(row.along, way * row.wide * out * Math.min(1, flat * 1.6)), wide: row.wide * wide }));
    rows.unshift(...end(first, -1).reverse());
    rows.push(...end(last, 1));
  }
  rows.forEach((row) => {
    for (let k = 0; k <= sides; k += 1) {
      const angle = (k / sides) * TAU;
      spin.copy(row.spot).addScaledVector(row.side, Math.cos(angle) * row.wide).addScaledVector(row.high, Math.sin(angle) * row.wide * flat);
      spots.push(spin.x, spin.y, spin.z);
      uv.push(row.length, (k / sides) * TAU * row.wide);
    }
  });
  const wide = sides + 1;
  for (let j = 0; j < rows.length - 1; j += 1) {
    for (let k = 0; k < sides; k += 1) {
      const a = j * wide + k;
      index.push(a, a + wide + 1, a + 1, a, a + wide, a + wide + 1);
    }
  }
  const geometry = shaped(spots, index, { map: uv });
  const { normal } = geometry.attributes;
  const join = (one, other) => {
    const way = ['getX', 'getY', 'getZ'].map((read) => normal[read](one) + normal[read](other));
    const size = Math.hypot(...way) || 1;
    [one, other].forEach((k) => normal.setXYZ(k, ...way.map((value) => value / size)));
  };
  for (let j = 0; j < rows.length; j += 1) join(j * wide, j * wide + sides);
  if (isLoop) for (let k = 0; k <= sides; k += 1) join(k, (rows.length - 1) * wide + k);
  return geometry;
}
export const tube = (name, ...rest) => once(`tube ${name}`, () => tubeOf(...rest));
export const piping = (wide, deep, radius, thick) => once(`piping ${wide} ${deep} ${radius} ${thick}`, () => {
  const line = [];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([right, up], i) => [0, 0.5, 1].map((part) => {
    const angle = (i + part) * HALF;
    return [right * (wide / 2 - radius) + Math.cos(angle) * radius, up * (deep / 2 - radius) + Math.sin(angle) * radius, 0];
  }));
  corners.forEach((corner, i) => {
    const [from, to] = [corner[2], corners[(i + 1) % 4][0]];
    line.push(...corner, ...[0.12, 0.88].map((part) => from.map((value, k) => mix(value, to[k], part))));
  });
  return tubeOf(line, thick, { sides: 5, steps: 40, isLoop: true, up: [0, 0, 1] });
});
export const pillow = (wide, deep, tall, seed = 0, plump = 2.6) => web(`pillow ${wide} ${deep} ${tall} ${seed} ${plump}`, [20, 16], (u, v) => {
  const isTop = v < 0.5;
  const reach = isTop ? v * 2 : 2 - v * 2;
  const angle = u * TAU;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const square = 1 / Math.max(Math.abs(c), Math.abs(s));
  const corner = Math.min(square, 1.3) * (1 - 0.05 * Math.cos(angle * 4 + Math.PI));
  const [x, y] = [c * corner * reach, s * corner * reach];
  const [ax, ay] = [Math.min(1, Math.abs(x)), Math.min(1, Math.abs(y))];
  const swell = ((1 - ax ** plump) * (1 - ay ** plump)) ** 0.42;
  const crease = 0.05 * Math.sin(angle * 9 + seed) * reach ** 3 * (1 - reach) * 4;
  return [(x * wide) / 2, (y * deep) / 2, (isTop ? 1 : -1) * (tall / 2) * Math.max(0, swell + crease * swell)];
}, { isRound: true, map: [wide * 3, deep * 2] });

const [hung, own, spot, asTurn] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Euler()];
export const tilted = (put, [x, y, z], lean, shift = [0, 0, 0]) => {
  const base = new THREE.Quaternion().setFromEuler(new THREE.Euler(...lean));
  return (geometry, color, at = [0, 0, 0], options = {}) => {
    hung.copy(base).multiply(own.setFromEuler(asTurn.set(...(options.turn ?? [0, 0, 0]), options.turn?.[3] ?? 'XYZ')));
    spot.set(at[0] - x, at[1] - y, at[2] - z).applyQuaternion(base);
    asTurn.setFromQuaternion(hung, 'XYZ');
    put(geometry, color, [spot.x + x + shift[0], spot.y + y + shift[1], spot.z + z + shift[2]], { ...options, turn: [asTurn.x, asTurn.y, asTurn.z] });
  };
};
const [frame, spun3, right3, high3, out3] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
export function facingOut([x, y, z], lean = 0) {
  out3.set(x, y, z).normalize();
  right3.set(0, 0, 1).cross(out3);
  if (right3.lengthSq() < 1e-6) right3.set(1, 0, 0);
  right3.normalize();
  high3.crossVectors(out3, right3);
  asTurn.setFromRotationMatrix(frame.makeBasis(right3, high3, out3).multiply(spun3.makeRotationZ(lean)), 'XYZ');
  return [asTurn.x, asTurn.y, asTurn.z];
}
export function aimed(put, at, way, roll = 0) {
  const base = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...way).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  const { x, y, z } = new THREE.Euler().setFromQuaternion(base);
  return tilted(put, [0, 0, 0], [x, y, z], at);
}
const [place, holder] = [new THREE.Matrix4(), new THREE.Object3D()];
const AXES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
function orderOf(geometry, size) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const sides = ['x', 'y', 'z'].map((axis, i) => (max[axis] - min[axis]) * Math.abs(size[i]));
  return AXES.find(([one, other, last]) => sides[one] >= sides[other] - 1e-6 && sides[other] >= sides[last] - 1e-6);
}
const CHUNK = isSmall ? 4000 : 14000;
export function createHeap() {
  const bins = { matte: [], metal: [], gloss: [], glow: [] };
  const cuts = [];
  let base = new THREE.Matrix4();
  let count = 0;
  const put = (geometry, color, at = [0, 0, 0], {
    turn = [0, 0, 0], size = 1, bin = 'matte', grain = 'plain',
  } = {}) => {
    holder.position.set(...at);
    holder.rotation.set(turn[0], turn[1], turn[2], turn[3] ?? 'XYZ');
    const scale = Array.isArray(size) ? size : [size, size, size];
    holder.scale.set(...scale);
    holder.updateMatrix();
    count += 1;
    bins[bin].push({
      geometry, matrix: new THREE.Matrix4().multiplyMatrices(base, holder.matrix), color: new THREE.Color(color), grain, scale, shade: (count * 29) % SHADES,
    });
  };
  return {
    put,
    at([x, y, z = 0], lean, draw, size = 1) {
      base = place.clone().makeRotationZ(lean).setPosition(x, y, z).scale(new THREE.Vector3(size, size, size));
      draw(put);
      base = new THREE.Matrix4();
    },
    cut() { cuts.push(Object.fromEntries(Object.entries(bins).map(([name, list]) => [name, list.length]))); },
    work(name, done) {
      const list = bins[name];
      if (!list.length) return [];
      let [points, corners] = [0, 0];
      list.forEach(({ geometry: { index, attributes } }) => {
        points += attributes.position.count;
        corners += (index ?? attributes.position).count;
      });
      const [spots, tones] = [new Float32Array(points * 3), new Float32Array(points * 3)];
      const [ways, grains] = [new Int16Array(points * 4), new Int16Array(points * 4)];
      const joints = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
      const straight = new THREE.Matrix3();
      let [first, next] = [0, 0];
      const marks = [];
      const join = ({
        geometry, matrix, color, grain, scale, shade,
      }, at) => {
        cuts.forEach((cut, i) => { if (cut[name] === at) marks[i] = next; });
        const { index, attributes: { position, normal, uv, tone } } = geometry;
        const [m, n] = [matrix.elements, straight.getNormalMatrix(matrix).elements];
        const isMapped = Boolean(uv) && MAPPED.has(grain);
        const order = orderOf(geometry, scale);
        const code = GRAINS[grain] * SHADES + shade;
        const isFlipped = matrix.determinant() < 0;
        for (let i = 0; i < position.count; i += 1) {
          const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
          const to = first + i;
          spots[to * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
          spots[to * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          spots[to * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
          const [wx, wy, wz] = [n[0] * nx + n[3] * ny + n[6] * nz, n[1] * nx + n[4] * ny + n[7] * nz, n[2] * nx + n[5] * ny + n[8] * nz];
          const length = 32767 / (Math.hypot(wx, wy, wz) || 1);
          ways[to * 4] = wx * length;
          ways[to * 4 + 1] = wy * length;
          ways[to * 4 + 2] = wz * length;
          if (tone) {
            tones[to * 3] = color.r * tone.getX(i);
            tones[to * 3 + 1] = color.g * tone.getY(i);
            tones[to * 3 + 2] = color.b * tone.getZ(i);
          } else {
            tones[to * 3] = color.r;
            tones[to * 3 + 1] = color.g;
            tones[to * 3 + 2] = color.b;
          }
          if (isMapped) {
            grains[to * 4] = uv.getX(i) * REACH;
            grains[to * 4 + 1] = uv.getY(i) * REACH;
          } else {
            const own = [x * scale[0], y * scale[1], z * scale[2]];
            grains[to * 4] = own[order[0]] * REACH;
            grains[to * 4 + 1] = own[order[1]] * REACH;
            grains[to * 4 + 2] = own[order[2]] * REACH;
          }
          grains[to * 4 + 3] = code;
        }
        const total = (index ?? position).count;
        for (let i = 0; i < total; i += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => first + (index ? index.getX(i + k) : i + k));
          joints[next + i] = a;
          joints[next + i + 1] = isFlipped ? c : b;
          joints[next + i + 2] = isFlipped ? b : c;
        }
        first += position.count;
        next += total;
      };
      const wrap = () => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(ways, 4, true));
        geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
        geometry.setAttribute('grain', new THREE.BufferAttribute(grains, 4));
        geometry.setIndex(new THREE.BufferAttribute(joints, 1));
        geometry.userData.marks = cuts.map((_, i) => marks[i] ?? next);
        done(geometry);
      };
      const jobs = [];
      let [from, load] = [0, 0];
      list.forEach(({ geometry }, i) => {
        load += geometry.attributes.position.count;
        if (load < CHUNK && i < list.length - 1) return;
        const [start, end] = [from, i + 1];
        jobs.push(() => { for (let at = start; at < end; at += 1) join(list[at], at); });
        [from, load] = [end, 0];
      });
      return [...jobs, wrap];
    },
    build(name) {
      let made;
      this.work(name, (geometry) => { made = geometry; }).forEach((job) => job());
      return made;
    },
  };
}

const NOISE = `
varying vec4 vGrain;
varying vec3 vRise;
float grainHeight = 0.0;
float grainRim = 0.0;
float grainLit = 0.0;
vec3 grainGlow = vec3(1.0);
float speck(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float seen(float size, float wide) { return 1.0 - smoothstep(0.22, 0.6, wide / size); }
vec3 grained(vec3 color) {
  float code = floor(vGrain.w + 0.5);
  float kind = floor(code / ${SHADES}.0);
  float own = (code - kind * ${SHADES}.0) / ${SHADES}.0;
  vec3 p = vGrain.xyz / ${REACH}.0;
  vec3 span = fwidth(p);
  float wide = max(span.x, max(span.y, span.z));
  if (kind < 0.5) return color;
  vec3 q = p + vec3(own * 7.0, own * 3.0, own * 5.0);
  if (kind < 1.5) {
    float bend = cloud(vec3(q.x * 2.4, q.y * 7.0, q.z * 7.0));
    float line = cloud(vec3(q.x * 2.0, (q.y + bend * 0.03) * 44.0, q.z * 44.0));
    float ring = 0.5 + 0.5 * sin((q.y + q.z * 0.6 + bend * 0.09) * 96.0);
    float fine = mix(0.5, cloud(vec3(q.x * 11.0, q.y * 170.0, q.z * 170.0)), seen(0.008, wide));
    float tone = line * 0.5 + ring * 0.22 * seen(0.05, wide) + fine * 0.28;
    grainHeight = tone * 0.0022;
    return color * mix(vec3(0.7, 0.61, 0.55), vec3(1.16, 1.13, 1.08), tone) * (0.94 + own * 0.12);
  }
  if (kind < 2.5 || kind > 15.5 || (kind > 11.5 && kind < 12.5)) {
    vec3 way = abs(normalize(cross(dFdx(p), dFdy(p)) + 1e-9));
    vec2 on = way.z > way.x && way.z > way.y ? p.xy : way.y > way.x ? p.xz : p.yz;
    float soft = cloud(q * 13.0);
    grainRim = 0.34;
    if (kind > 11.5) {
      float fuzz = mix(0.5, cloud(q * 150.0), seen(0.012, wide));
      grainHeight = fuzz * 0.0012;
      return color * (0.88 + soft * 0.1 + fuzz * 0.14);
    }
    float fine = kind > 15.5 ? 760.0 : 314.0;
    float near = seen(6.28 / fine, wide);
    float thread = sin(on.x * fine) * sin(on.y * fine) * near * (kind > 15.5 ? 0.55 : 1.0);
    grainHeight = thread * 0.0009 + soft * 0.003;
    return color * (0.93 + soft * 0.1 + thread * 0.075);
  }
  if (kind < 3.5) {
    float near = seen(0.03, wide);
    float col = fract(p.y / 0.03);
    float bow = abs(col - 0.5);
    float loop = 0.5 + 0.5 * sin((p.x + bow * 0.022) * 262.0);
    float edge = smoothstep(0.0, 0.2, bow) * (1.0 - smoothstep(0.36, 0.5, bow));
    float yarn = mix(0.5, loop * (0.35 + edge * 0.65), near);
    grainRim = 0.3;
    grainHeight = yarn * 0.004;
    return color * (0.74 + yarn * 0.46);
  }
  if (kind < 4.5 || kind > 14.5) {
    float patchy = cloud(q * 9.0);
    float grit = mix(0.5, cloud(q * 72.0), seen(0.02, wide));
    float crack = 1.0 - abs(cloud(q * 7.0 + 4.0) * 2.0 - 1.0);
    crack = smoothstep(0.972, 1.0, crack);
    grainHeight = grit * 0.0014 + patchy * 0.007 - crack * 0.004;
    return color * (0.78 + patchy * 0.24 + grit * 0.18) * (1.0 - crack * 0.26);
  }
  if (kind < 5.5) {
    float turn = cloud(q * 3.4) + cloud(q * 8.0) * 0.45;
    float vein = 1.0 - abs(sin((q.x * 0.8 + q.y + q.z * 0.6 + turn * 0.42) * 10.0));
    float thin = smoothstep(0.8, 1.0, vein);
    float haze = cloud(q * 5.0 + 9.0);
    return mix(color * (0.95 + haze * 0.09), color * vec3(0.66, 0.58, 0.68), thin * 0.62 * haze);
  }
  if (kind < 6.5) {
    float ridge = cloud(vec3(q.x * 9.0, q.y * 34.0, q.z * 34.0));
    float fine = mix(0.5, cloud(vec3(q.x * 30.0, q.y * 120.0, q.z * 120.0)), seen(0.012, wide));
    grainHeight = ridge * 0.016 + fine * 0.003;
    return color * (0.58 + ridge * 0.6 + fine * 0.2);
  }
  if (kind < 7.5) {
    float pore = mix(0.5, cloud(q * 64.0), seen(0.022, wide));
    float worn = cloud(q * 6.0);
    grainHeight = pore * 0.0026 + worn * 0.004;
    return color * (0.84 + worn * 0.2 + pore * 0.1);
  }
  if (kind < 8.5) {
    float strand = cloud(vec3(q.x * 5.0, q.y * 150.0, own * 9.0));
    float lock = cloud(vec3(q.x * 3.0, q.y * 46.0, own * 5.0));
    float tone = mix(0.5, strand, seen(0.011, wide)) * 0.5 + lock * 0.5;
    grainHeight = tone * 0.0034;
    grainRim = 0.16;
    return color * (0.66 + tone * 0.66);
  }
  if (kind < 9.5) {
    float rib = 1.0 - smoothstep(0.0, 0.03 + wide, abs(p.y));
    float vein = 0.5 + 0.5 * sin((p.x - abs(p.y) * 0.9) * 46.0);
    float tone = pow(vein, 6.0) * seen(0.13, wide);
    float patchy = cloud(q * 5.0);
    return mix(color * (0.86 + patchy * 0.24), color * 1.32 + 0.03, max(rib * 0.75, tone * 0.34));
  }
  if (kind < 10.5) {
    float reed = cloud(vec3(q.x * 4.0, q.y * 130.0, q.z * 130.0));
    float tone = mix(0.5, reed, seen(0.013, wide));
    grainHeight = tone * 0.005;
    return color * (0.68 + tone * 0.6);
  }
  if (kind < 11.5) {
    float pit = cloud(q * 58.0) * 0.6 + mix(0.5, cloud(q * 130.0), seen(0.012, wide)) * 0.4;
    grainHeight = pit * 0.006;
    return color * (0.76 + pit * 0.42);
  }
  if (kind < 13.5) {
    float brush = mix(0.5, cloud(vec3(q.x * 6.0, q.y * 190.0, q.z * 190.0)), seen(0.009, wide));
    float smudge = cloud(q * 7.0);
    grainHeight = smudge * 0.0016;
    return color * (0.84 + brush * 0.14 + smudge * 0.14);
  }
  grainRim = 0.12;
  grainLit = 1.0;
  grainGlow = vec3(1.08, 0.9, 0.86);
  return color * (1.1 + cloud(q * 11.0) * 0.03);
}
vec3 dented(vec3 spot, vec3 way, float height, float facing) {
  vec3 right = normalize(dFdx(spot));
  vec3 high = normalize(dFdy(spot));
  float scale = max(length(dFdx(spot)), 1e-6);
  vec2 slope = vec2(dFdx(height), dFdy(height)) / scale;
  vec3 one = cross(high, way);
  vec3 other = cross(way, right);
  float size = dot(right, one) * facing;
  vec3 lean = sign(size) * (slope.x * one + slope.y * other);
  return normalize(max(abs(size), 0.08) * way - clamp(lean, -0.75, 0.75));
}`;
export function weather(material, { floor = 0.74 } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 grain;\nvarying vec4 vGrain;\nvarying vec3 vRise;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;\nvRise = vec3(position.z, normal.z, 0.0);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = grained(diffuseColor.rgb);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float grainFace = gl_FrontFacing ? 1.0 : -1.0;
        if (grainHeight != 0.0) normal = dented(-vViewPosition, normal, grainHeight * 1.6, grainFace);
        float grainSide = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        diffuseColor.rgb *= mix(vec3(1.0), grainGlow, grainSide) * (1.0 + grainRim * grainSide);
        diffuseColor.rgb *= mix(${floor.toFixed(2)}, 1.0, max(smoothstep(0.0, 0.2, vRise.x), 0.8 * saturate(vRise.y * grainFace))) * mix(mix(0.8, 1.0, grainLit), 1.04, saturate(vRise.y * grainFace * 0.5 + 0.5));`);
  };
  material.customProgramCacheKey = () => `weather ${floor}`;
  return material;
}
export async function inTurns(stage, jobs, breath = 0) {
  const waiting = [...jobs];
  let since = 0;
  while (waiting.length) {
    if (performance.now() - since > SHORT) {
      await stage.wait(breath);
      since = performance.now();
    }
    const more = waiting.shift()();
    if (Array.isArray(more)) waiting.unshift(...more);
  }
}
export const skinsOf = (stage, gleam = 1) => {
  const { envMap } = stage.coats.gold;
  const skin = (name, options) => stage.keep(weather(stage.kit[name]({ color: '#ffffff', vertexColors: true, ...options })));
  return {
    matte: skin('shiny', {
      side: THREE.DoubleSide, roughness: 0.66, clearcoat: 0.08, clearcoatRoughness: 0.45, envMapIntensity: 0.16 * gleam, specularIntensity: 0.4,
    }),
    gloss: skin('shiny', {
      side: THREE.DoubleSide, roughness: 0.14, clearcoat: 0.9, envMap, envMapIntensity: 0.52 * gleam,
    }),
    metal: skin('metal', { side: THREE.DoubleSide, envMap, roughness: 0.22, envMapIntensity: 1.1 * gleam }),
    glow: stage.keep(new THREE.MeshBasicMaterial({ vertexColors: true })),
  };
};
