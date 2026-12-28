import * as THREE from '../../../../assets/librerias/three.module.min.js';

const TAU = Math.PI * 2;
const CLOTHS = ['felt', 'stripe', 'denim', 'jersey', 'hair', 'skin', 'glitter', 'mesh', 'shiny', 'metal'];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;
const [along, across, out, spot] = Array.from({ length: 4 }, () => new THREE.Vector3());
const seat = new THREE.Object3D();
const upright = new THREE.Matrix3();
const ink = new THREE.Color();

export function moveSpots(list, { elements: e }, from = 0, to = list.length) {
  for (let i = from; i < to; i += 3) {
    const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
    const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
    list[i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
    list[i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
    list[i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
  }
}

export function turnSides(list, matrix, from = 0, to = list.length) {
  const { elements: e } = upright.getNormalMatrix(matrix);
  for (let i = from; i < to; i += 3) {
    const [a, b, c] = [list[i], list[i + 1], list[i + 2]];
    const [x, y, z] = [e[0] * a + e[3] * b + e[6] * c, e[1] * a + e[4] * b + e[7] * c, e[2] * a + e[5] * b + e[8] * c];
    const share = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    list[i] = x * share;
    list[i + 1] = y * share;
    list[i + 2] = z * share;
  }
}

export function moved(shape, matrix) {
  moveSpots(shape.attributes.position.array, matrix);
  turnSides(shape.attributes.normal.array, matrix);
  return shape;
}

export function seated(source, matrix) {
  const shape = new THREE.BufferGeometry();
  Object.entries(source.attributes).forEach(([name, { array, itemSize }]) => shape.setAttribute(name, new THREE.BufferAttribute(array.slice(), itemSize)));
  const { index, attributes: { position } } = source;
  if (index) shape.setIndex(new THREE.BufferAttribute(index.array.slice(), 1));
  moved(shape, matrix);
  if (matrix.determinant() >= 0) return shape;
  if (!index) shape.setIndex([...Array(position.count).keys()]);
  const { array } = shape.index;
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]];
  return shape;
}

export function tailored(pieces) {
  const many = pieces.reduce((sum, [source]) => sum + source.attributes.position.count, 0);
  const all = Object.fromEntries(['position', 'normal', 'color', 'weave'].map((name) => [name, new Float32Array(many * 3)]));
  const order = [];
  let from = 0;
  pieces.forEach(([source, dye, [x = 0, y = 0, z = 0] = [], [a = 0, b = 0, c = 0] = [], scale = 1, [kind, wide = 1, long = 1] = ['felt']]) => {
    seat.position.set(x, y, z);
    seat.rotation.set(a, b, c);
    if (Array.isArray(scale)) seat.scale.set(...scale);
    else seat.scale.setScalar(scale);
    seat.updateMatrix();
    const { position, normal, color, uv } = source.attributes;
    const until = from + position.count;
    all.position.set(position.array, from * 3);
    all.normal.set(normal.array, from * 3);
    moveSpots(all.position, seat.matrix, from * 3, until * 3);
    turnSides(all.normal, seat.matrix, from * 3, until * 3);
    const { r: red, g: green, b: blue } = ink.set(dye);
    const own = CLOTHS.indexOf(kind);
    const [tones, threads] = [color?.array, uv?.array];
    for (let i = 0; i < position.count; i += 1) {
      const at = (from + i) * 3;
      all.color[at] = red * (tones ? tones[i * 3] : 1);
      all.color[at + 1] = green * (tones ? tones[i * 3 + 1] : 1);
      all.color[at + 2] = blue * (tones ? tones[i * 3 + 2] : 1);
      all.weave[at] = threads ? threads[i * 2] * wide : 0;
      all.weave[at + 1] = threads ? threads[i * 2 + 1] * long : 0;
      all.weave[at + 2] = own;
    }
    const list = source.index?.array;
    const [first, second] = seat.matrix.determinant() < 0 ? [1, 0] : [0, 1];
    for (let i = 0; i < (list?.length ?? position.count); i += 3) order.push(from + (list ? list[i + first] : i + first), from + (list ? list[i + second] : i + second), from + (list ? list[i + 2] : i + 2));
    from = until;
  });
  const geometry = new THREE.BufferGeometry();
  Object.entries(all).forEach(([name, list]) => geometry.setAttribute(name, new THREE.BufferAttribute(list, 3)));
  geometry.setIndex(order);
  return geometry;
}

function grid(rows, cols, place) {
  const many = (rows + 1) * (cols + 1);
  const [spots, sides, uvs, order] = [new Float32Array(many * 3), new Float32Array(many * 3), new Float32Array(many * 2), []];
  let hasSides = false;
  for (let row = 0; row <= rows; row += 1) {
    for (let col = 0; col <= cols; col += 1) {
      const { at, out: normal } = place(col / cols, row / rows);
      const d = row * (cols + 1) + col;
      spots.set(at, d * 3);
      if (normal) {
        sides.set(normal, d * 3);
        hasSides = true;
      }
      uvs[d * 2] = col / cols;
      uvs[d * 2 + 1] = row / rows;
      if (!row || !col) continue;
      const b = d - cols - 1;
      order.push(b - 1, b, d, b - 1, d, d - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(order);
  if (hasSides) geometry.setAttribute('normal', new THREE.BufferAttribute(sides, 3));
  else geometry.computeVertexNormals();
  return geometry;
}

const flipped = (geometry) => {
  const { array } = geometry.index;
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]];
  return geometry;
};

function tinted(geometry, toneAt) {
  const { position, uv } = geometry.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) ink.set(toneAt(position.getX(i), position.getY(i), position.getZ(i), uv?.getX(i), uv?.getY(i))).toArray(tones, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  return geometry;
}

const blended = new THREE.Color();
export function gradient(stops) {
  const list = stops.map(([at, color]) => [at, new THREE.Color(color)]);
  return (t) => {
    const next = list.findIndex(([at]) => at >= t);
    if (next < 0) return list.at(-1)[1];
    if (!next) return list[0][1];
    const [[from, one], [to, other]] = [list[next - 1], list[next]];
    return blended.copy(one).lerp(other, (t - from) / (to - from));
  };
}

export function form(rings, { sides = 28, steps = 4, dent } = {}) {
  const lines = rings.map(([y, x, z = x, cx = 0, cz = 0, square = 2]) => [y, x, z, cx, cz, square]);
  const last = lines.length - 1;
  const slopes = lines.slice(0, -1).map((p, i) => {
    const q = lines[i + 1];
    const [before, after] = [lines[i - 1] ?? p, lines[i + 2] ?? q];
    return p.map((value, k) => [(q[k] - before[k]) / (i ? 2 : 1), (after[k] - value) / (i < last - 1 ? 2 : 1)]);
  });
  const blend = (i, u, k) => {
    const u2 = u * u;
    const u3 = u * u * u;
    const [m0, m1] = slopes[i][k];
    return (2 * u3 - 3 * u2 + 1) * lines[i][k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * lines[i + 1][k] + (u3 - u2) * m1;
  };
  const stepOf = (t) => Math.min(last - 1, Math.max(0, Math.floor(t)));
  const rowAt = (t) => {
    const i = stepOf(t);
    const u = clamp(t - i);
    return [blend(i, u, 0), blend(i, u, 1), blend(i, u, 2), blend(i, u, 3), blend(i, u, 4), blend(i, u, 5)];
  };
  const partOf = (y) => {
    let low = 0;
    let high = last;
    for (let i = 0; i < 18; i += 1) {
      const middle = (low + high) / 2;
      const step = stepOf(middle);
      if (blend(step, clamp(middle - step), 0) < y) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  };
  const bare = (turn, [y, x, z, cx, cz, square]) => {
    const sin = Math.sin(turn);
    const cos = Math.cos(turn);
    const power = 2 / square;
    const grow = dent ? dent(turn, y) : 0;
    return [cx + Math.sign(sin) * Math.abs(sin) ** power * Math.max(0.0004, x + grow), y, cz + Math.sign(cos) * Math.abs(cos) ** power * Math.max(0.0004, z + grow)];
  };
  const spotAt = (turn, t, lift = 0) => {
    const row = rowAt(t);
    const here = bare(turn, row);
    const [a, b] = [bare(turn + 0.02, row), bare(turn - 0.02, row)];
    const [c, d] = [bare(turn, rowAt(Math.min(last, t + 0.03))), bare(turn, rowAt(Math.max(0, t - 0.03)))];
    across.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    along.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
    out.crossVectors(across, along);
    if (out.lengthSq() < 1e-14) out.set(0, t > last / 2 ? 1 : -1, 0);
    out.normalize();
    return { at: [here[0] + out.x * lift, here[1] + out.y * lift, here[2] + out.z * lift], out: out.toArray() };
  };
  const at = (turn, y, lift = 0) => spotAt(turn, partOf(y), lift);

  return {
    at,
    skin: () => grid(last * steps, sides, (a, b) => spotAt(a * TAU, b * last)),
    patch(place, { cols = 10, rows = 8, lift = 0.006, crisp = 10, soft = 0.03 } = {}) {
      const packed = (t) => Math.sin((t - 0.5) * Math.PI) * 0.82 + (t - 0.5) * 0.36;
      const geometry = grid(rows, cols, (a, b) => {
        const [u, v] = [packed(a), packed(b)];
        const [turn, y, more = 0] = place(0.5 + (u * (1 - soft * v ** 8)) / 2, 0.5 + (v * (1 - soft * u ** 8)) / 2);
        const rim = Math.max(Math.abs(u), Math.abs(v)) ** crisp;
        return { at: at(turn, y, more + lift * (1 - rim) - 0.0015 * rim).at };
      });
      const middle = Math.floor(rows / 2) * (cols + 1) + Math.floor(cols / 2);
      const { position, normal } = geometry.attributes;
      const [turn, y] = place(0.5, 0.5);
      const faces = at(turn, y).out;
      if (normal.getX(middle) * faces[0] + normal.getY(middle) * faces[1] + normal.getZ(middle) * faces[2] < 0) {
        flipped(geometry).computeVertexNormals();
      }
      position.needsUpdate = true;
      return geometry;
    },
    path(points, thick, { segments = points.length * 5, sides: round = 5, closed = false } = {}) {
      const flat = new THREE.CatmullRomCurve3(points.map(([turn, y, lift = 0]) => new THREE.Vector3(turn, y, lift)), closed, 'centripetal');
      const line = new THREE.CatmullRomCurve3(flat.getPoints(Math.max(4, Math.round(segments * 0.75))).map(({ x, y, z }) => new THREE.Vector3(...at(x, y, z).at)), closed);
      return new THREE.TubeGeometry(line, segments, thick, round, closed);
    },
    loop(y, thick, { lift = 0, many = 28, sides: round = 5 } = {}) {
      const line = new THREE.CatmullRomCurve3(Array.from({ length: many }, (_, i) => {
        const turn = (i / many) * TAU;
        return new THREE.Vector3(...at(turn, typeof y === 'function' ? y(turn) : y, lift).at);
      }), true);
      return new THREE.TubeGeometry(line, many * 2, thick, round, true);
    },
    across(x, y, lift = 0) {
      let [low, high] = [0, Math.PI / 2];
      for (let i = 0; i < 16; i += 1) {
        const middle = (low + high) / 2;
        if (at(middle, y).at[0] < Math.abs(x)) low = middle;
        else high = middle;
      }
      return at(Math.sign(x) * (low + high) / 2, y, lift);
    },
  };
}

export const crossed = (geometry) => {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getY(i), uv.getX(i));
  return geometry;
};

export const facing = ([x, y, z]) => [-Math.asin(clamp(y, -1, 1)), Math.atan2(x, z), 0];

export function strand(points, { wide, thick = wide * 0.5, segments = 9, sides = 7, root = 0.7, tip = 0.08, swell = 0.36, center = [0, 0, 0], tone } = {}) {
  const line = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, 'centripetal');
  const middle = new THREE.Vector3(...center);
  const rows = Array.from({ length: segments + 1 }, (_, i) => {
    const t = 1 - (1 - i / segments) ** 1.18;
    line.getPoint(t, spot);
    line.getTangent(t, along);
    out.copy(spot).sub(middle);
    out.addScaledVector(along, -out.dot(along)).normalize();
    across.crossVectors(along, out).normalize();
    const size = t < swell ? mix(root, 1, smooth(t / swell)) : mix(1, tip, smooth((t - swell) / (1 - swell)) ** 1.5);
    return { t, size, at: spot.toArray(), side: across.toArray(), rise: out.toArray() };
  });
  const geometry = grid(segments, sides, (a, b) => {
    const { at, side, rise, size } = rows[Math.round(b * segments)];
    const [cos, sin] = [Math.cos(-a * TAU), Math.sin(-a * TAU)];
    const [w, h] = [wide * size, thick * size];
    const normal = [0, 1, 2].map((k) => (side[k] * cos) / wide + (rise[k] * sin) / thick);
    const long = Math.hypot(...normal);
    return { at: at.map((value, k) => value + side[k] * cos * w + rise[k] * sin * h), out: normal.map((value) => value / long) };
  });
  return tone ? tinted(geometry, (x, y, z, u, v) => tone(v, y)) : geometry;
}

export function shell(edge, { center, reach, lift = 0.02, cols = 34, rows = 9, tone }) {
  const geometry = grid(rows, cols, (a, b) => {
    const turn = a * TAU;
    const low = edge(turn);
    const rise = mix(low, Math.PI / 2, b ** 0.9);
    const high = 1 + lift * smooth(clamp(b * 4)) - 0.012 * (1 - smooth(clamp(b * 4)));
    const way = [Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)];
    const normal = way.map((value, k) => value / reach[k]);
    const long = Math.hypot(...normal);
    return { at: way.map((value, k) => center[k] + value * reach[k] * high), out: normal.map((value) => value / long) };
  });
  return tone ? tinted(geometry, (x, y, z, u, v) => tone(v, y, x)) : geometry;
}
