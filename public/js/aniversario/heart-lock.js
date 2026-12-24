import * as THREE from '../../assets/librerias/three.module.min.js';
import {
  HEART_MAP, KEYHOLE, KEY_MAP, STAR_WAIST, heartOutline, paintCollar, paintGlow, paintHeart,
  paintKeyhole, paintShackle, paintShadow, paintSparkle, starUv,
} from './heart-paint.js';
import { createTilt } from './heart-tilt.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// 1. Board: the composition is measured on a 576 x 497 pixel board. The canvas
//    overflows it by 12% on every side so tilts and spins never get cropped.
// ---------------------------------------------------------------------------
const BOARD = { width: 576, height: 497, overflow: 1.24 };
const CAMERA = { fov: 29, z: 15.5 };
const UNIT = (BOARD.height * BOARD.overflow)
  / (2 * Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2)) * CAMERA.z);
const PIVOT = [265, 262];

const toUnits = (pixels) => pixels / UNIT;
const onBoard = (x, y, z = 0) => new THREE.Vector3(
  toUnits(x - BOARD.width / 2), toUnits(BOARD.height / 2 - y), toUnits(z),
);
const onLock = (x, y, z = 0) => new THREE.Vector3(
  toUnits(x - PIVOT[0]), toUnits(PIVOT[1] - y), toUnits(z),
);

// ---------------------------------------------------------------------------
// 2. Heart: the traced silhouette inflated like a balloon. Solving a Poisson
//    equation inside it gives one smooth dome, with no crease along the middle.
// ---------------------------------------------------------------------------
function inflate(outline, depth) {
  const cell = 2.5;
  const minX = 110;
  const minY = 132;
  const cols = 124;
  const rows = 114;
  const inside = new Uint8Array(cols * rows);
  const field = new Float32Array(cols * rows);

  for (let row = 0; row < rows; row += 1) {
    const y = minY + row * cell;
    const crossings = [];
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
      const [xi, yi] = outline[i];
      const [xj, yj] = outline[j];
      if ((yi > y) !== (yj > y)) crossings.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    if (!crossings.length) continue;
    for (let col = 0; col < cols; col += 1) {
      const x = minX + col * cell;
      let hit = 0;
      for (const crossing of crossings) if (x < crossing) hit ^= 1;
      inside[row * cols + col] = hit;
    }
  }

  // Successive over-relaxation
  let peak = 0;
  const cells = [];
  for (let row = 1; row < rows - 1; row += 1) {
    for (let col = 1; col < cols - 1; col += 1) {
      if (inside[row * cols + col]) cells.push(row * cols + col);
    }
  }
  for (let pass = 0; pass < 260; pass += 1) {
    for (const k of cells) {
      const target = (field[k - 1] + field[k + 1] + field[k - cols] + field[k + cols] + 1) / 4;
      field[k] += 1.93 * (target - field[k]);
    }
  }
  for (const value of field) peak = Math.max(peak, value);

  const gain = (depth * depth) / peak;
  const sample = (x, y) => {
    const u = Math.min(cols - 2.001, Math.max(0, (x - minX) / cell));
    const v = Math.min(rows - 2.001, Math.max(0, (y - minY) / cell));
    const col = Math.floor(u);
    const row = Math.floor(v);
    const fx = u - col;
    const fy = v - row;
    const k = row * cols + col;
    return gain * ((field[k] * (1 - fx) + field[k + 1] * fx) * (1 - fy)
      + (field[k + cols] * (1 - fx) + field[k + cols + 1] * fx) * fy);
  };

  // The grid is too coarse for the last few pixels: there the height follows
  // the real distance to the outline, which keeps the silhouette clean. Only
  // the stretch around `index` can be the nearest one.
  const band = 9;
  const reachable = 18;
  const count = outline.length;
  return (x, y, index) => {
    const deep = sample(x, y);
    if (deep > depth * depth * 0.45) return deep;
    let nearest = Infinity;
    let nearX = 0;
    let nearY = 0;
    for (let step = -reachable; step < reachable; step += 1) {
      const i = (index + step + count) % count;
      const a = outline[i];
      const b = outline[i + 1 < count ? i + 1 : 0];
      const ax = a[0];
      const ay = a[1];
      const bx = b[0];
      const by = b[1];
      const ex = bx - ax;
      const ey = by - ay;
      const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      const dx = x - ax - ex * t;
      const dy = y - ay - ey * t;
      const squared = dx * dx + dy * dy;
      if (squared < nearest) {
        nearest = squared;
        nearX = dx;
        nearY = dy;
      }
    }
    const distance = Math.sqrt(nearest);
    if (distance >= band) return deep;
    if (distance < 0.01) return 0;
    const reach = band / distance - 1;
    return sample(x + nearX * reach, y + nearY * reach) * (distance / band);
  };
}

// The heart is a locket: two halves that share the outline. `insides` is what
// each one shows once open, an inner wall and the rim that closes against the
// other half.
const SHELL = 0.955;

function createHeartGeometry(outline, heightSquared) {
  const segments = outline.length;
  const rings = 40;
  const center = [265, 268];
  const positions = [];
  const normals = [];
  const halves = [[], []];

  const front = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    const r = Math.sin((ring / rings) * Math.PI * 0.5);
    const edge = ring === rings;
    // Slopes are read just inside the outline, where the height is defined.
    const inner = edge ? 0.985 : 1;
    const step = Math.max(0.4, 3 * Math.min(1, (1 - r) * 40 + 0.02));
    for (let i = 0; i < segments; i += 1) {
      const dx = (outline[i][0] - center[0]) * r;
      const dy = (outline[i][1] - center[1]) * r;
      const x = center[0] + dx;
      const y = center[1] + dy;
      const sx = center[0] + dx * inner;
      const sy = center[1] + dy * inner;
      const z = edge ? 0 : Math.sqrt(Math.max(0, heightSquared(x, y, i)));
      const gx = (heightSquared(sx + step, sy, i) - heightSquared(sx - step, sy, i)) / (2 * step);
      const gy = (heightSquared(sx, sy + step, i) - heightSquared(sx, sy - step, i)) / (2 * step);
      front.push([x, y, z, gx, gy, Math.hypot(gx, gy, 2 * z) || 1]);
    }
  }

  [1, -1].forEach((side, half) => {
    const start = positions.length / 3;
    const indices = halves[half];
    for (const [x, y, z, gx, gy, length] of front) {
      const point = onLock(x, y, z * side);
      positions.push(point.x, point.y, point.z);
      normals.push(-gx / length, gy / length, (2 * z * side) / length);
    }
    for (let ring = 0; ring < rings; ring += 1) {
      for (let i = 0; i < segments; i += 1) {
        const next = (i + 1) % segments;
        const a = start + ring * segments + i;
        const b = start + ring * segments + next;
        const c = a + segments;
        const d = b + segments;
        if (side > 0) indices.push(a, c, d, a, d, b);
        else indices.push(a, d, c, a, b, d);
      }
    }
  });

  const position = new THREE.Float32BufferAttribute(positions, 3);
  const normal = new THREE.Float32BufferAttribute(normals, 3);
  const [whole, door, back] = [halves[0].concat(halves[1]), ...halves].map((index) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', position);
    geometry.setAttribute('normal', normal);
    geometry.setIndex(index);
    return geometry;
  });

  const middle = onLock(...center).toArray();
  const insides = [1, -1].map((side, half) => {
    const start = half * front.length;
    const points = [];
    const directions = [];
    const rim = [];
    const index = halves[half].map((vertex) => vertex - start);
    const add = (vertex, shrink, direction, onRim) => {
      for (let k = 0; k < 3; k += 1) {
        const value = positions[(start + vertex) * 3 + k];
        points.push(middle[k] + (value - middle[k]) * shrink);
      }
      directions.push(...direction);
      rim.push(onRim);
    };
    front.forEach((_, i) => add(i, SHELL, [0, 1, 2].map((k) => -normals[(start + i) * 3 + k]), 0));
    const edge = front.length - segments;
    for (let i = 0; i < segments; i += 1) {
      add(edge + i, 1, [0, 0, -side], 1);
      add(edge + i, SHELL, [0, 0, -side], 1);
      const a = front.length + i * 2;
      const b = front.length + ((i + 1) % segments) * 2;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
    geometry.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
    geometry.setIndex(index);
    return geometry;
  });

  return { whole, door, back, insides };
}

// The same heart with one of every forty triangles, for the tiny ones
function thinOut({ attributes }, segments) {
  const rings = 40;
  const indices = [];
  for (const side of [0, 1]) {
    const start = side * (rings + 1) * segments;
    for (let ring = 0; ring < rings; ring += 5) {
      for (let i = 0; i < segments; i += 8) {
        const a = start + ring * segments + i;
        const b = start + ring * segments + ((i + 8) % segments);
        const c = a + segments * 5;
        const d = b + segments * 5;
        indices.push(...(side ? [a, d, c, a, b, d] : [a, c, d, a, d, b]));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', attributes.position);
  geometry.setAttribute('normal', attributes.normal);
  geometry.setIndex(indices);
  return geometry;
}

// Its shape takes a while to compute, so every heart shares it.
let model;
export function heartModel() {
  if (!model) {
    const outline = heartOutline.map(([x, y]) => [x + 0.5, y + 0.5]);
    const heightSquared = inflate(outline, 78);
    const geometry = createHeartGeometry(outline, heightSquared);
    model = {
      heightSquared, geometry, small: thinOut(geometry.whole, outline.length), picture: paintHeart(),
    };
  }
  return model;
}

// ---------------------------------------------------------------------------
// 3. Keyhole: a real cavity in the lacquer. A raised bevel, the walls going in
//    and the floor, all lit by the same painting the flat version used.
// ---------------------------------------------------------------------------
const KEY_BEVEL = 1.75;
const KEY_DEPTH = 34;
const KEY_TAPER = 2.4;

function createKeyholeGeometry(heightAt) {
  const { origin, scale, center, radius, from, to, corners } = KEYHOLE;
  const path = [];
  const line = (end, steps) => {
    const start = path[path.length - 1];
    for (let i = 1; i <= steps; i += 1) {
      path.push([0, 1].map((k) => start[k] + (end[k] - start[k]) * (i / steps)));
    }
  };
  for (let i = 0; i <= 72; i += 1) {
    const angle = from + (to - from) * (i / 72);
    path.push([center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius]);
  }
  corners.forEach(([start, control, end]) => {
    line(start, 18);
    for (let i = 1; i <= 6; i += 1) {
      const t = i / 6;
      path.push([0, 1].map((k) => (1 - t) ** 2 * start[k] + 2 * t * (1 - t) * control[k] + t * t * end[k]));
    }
  });
  line(path[0], 18);
  path.pop();

  const outline = path.map((point) => point.map((value, k) => origin[k] + value / scale));
  const count = outline.length;
  // Outward direction on the board, where y points down
  const outward = outline.map((_, i) => {
    const a = outline[(i - 1 + count) % count];
    const b = outline[(i + 1) % count];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
  });
  const lip = outline.map(([x, y]) => heightAt(x, y));

  const positions = [];
  const normals = [];
  const paint = [];
  const parts = [];
  const indices = [];
  // `part` is how far a wall point is into the hole, 0 to 1. The bevel uses
  // -1 and the floor 2.
  const add = ([x, y], z, normal, [px, py], part) => {
    const point = onLock(x, y, z);
    positions.push(point.x, point.y, point.z);
    normals.push(...normal);
    paint.push(
      ((px - HEART_MAP.x) * HEART_MAP.scale - KEY_MAP.x) / KEY_MAP.width,
      1 - ((py - HEART_MAP.y) * HEART_MAP.scale - KEY_MAP.y) / KEY_MAP.height,
    );
    parts.push(part);
    return positions.length / 3 - 1;
  };
  const along = ([x, y], [nx, ny], distance) => [x + nx * distance, y + ny * distance];
  const stitch = (start, sides) => {
    for (let i = 0; i < count; i += 1) {
      for (let side = 0; side < sides; side += 1) {
        const a = start + i * (sides + 1) + side;
        const b = start + ((i + 1) % count) * (sides + 1) + side;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  };

  const bevelSides = 16;
  outline.forEach((point, i) => {
    for (let side = 0; side <= bevelSides; side += 1) {
      const angle = (side / bevelSides) * TAU;
      const [nx, ny] = outward[i].map((value) => value * Math.cos(angle));
      const spot = along(point, outward[i], Math.cos(angle) * KEY_BEVEL);
      add(spot, lip[i] - 0.3 + Math.sin(angle) * KEY_BEVEL, [nx, -ny, Math.sin(angle)], spot, -1);
    }
  });
  stitch(0, bevelSides);

  const wallStart = positions.length / 3;
  const wallSides = 10;
  outline.forEach((point, i) => {
    const [nx, ny] = outward[i];
    for (let side = 0; side <= wallSides; side += 1) {
      const part = side / wallSides;
      add(along(point, outward[i], -KEY_TAPER * part), lip[i] - KEY_DEPTH * part, [-nx, ny, 0.07], point, part);
    }
  });
  stitch(wallStart, wallSides);

  const floor = outline.map((point, i) => (
    add(along(point, outward[i], -KEY_TAPER), lip[i] - KEY_DEPTH, [0, 0, 1], along(point, outward[i], -1.7), 2)
  ));
  THREE.ShapeUtils.triangulateShape(outline.map(([x, y]) => new THREE.Vector2(x, y)), [])
    .forEach((face) => indices.push(...face.map((i) => floor[i])));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('paint', new THREE.Float32BufferAttribute(paint, 2));
  geometry.setAttribute('part', new THREE.Float32BufferAttribute(parts, 1));
  geometry.setIndex(indices);
  return geometry;
}

// ---------------------------------------------------------------------------
// 4. Shackle and collars
// ---------------------------------------------------------------------------
const SHACKLE_RADIUS = 19.6;
const COLLAR_RADIUS = 26.5;
const LEFT_LEG = 54;
// Board position and tilt. They sit on the crest of each lobe (z = 0), so the
// metal sinks into the lacquer all the way around, whatever the angle.
const collars = [
  { x: 205.5, y: 148.5, tilt: -0.12 },
  { x: 355.5, y: 186.5, tilt: -0.25 },
];
const shacklePath = [
  [202, 162], [204, 140], [209, 124], [220, 106], [238, 88], [261, 76], [286, 73],
  [311, 78], [333, 91], [350, 113], [358, 140], [357, 176], [350, 196],
];

function createShackleGeometry() {
  const curve = new THREE.CatmullRomCurve3(
    shacklePath.map(([x, y]) => onLock(x + 0.5, y + 0.5)), false, 'centripetal',
  );
  const steps = 160;
  const sides = 48;
  // Both legs go on inside the heart, out of sight until the arch jumps up.
  const rows = [];
  for (let step = 0; step <= steps; step += 1) {
    const u = step / steps;
    rows.push({ u, point: curve.getPointAt(u), tangent: curve.getTangentAt(u), radius: SHACKLE_RADIUS });
  }
  const beyond = (row, pixels, radius) => ({
    ...row, radius, point: row.point.clone().addScaledVector(row.tangent, toUnits(pixels)),
  });
  rows.unshift(beyond(rows[0], -LEFT_LEG, SHACKLE_RADIUS));
  const end = rows[rows.length - 1];
  rows.push(beyond(end, 8, SHACKLE_RADIUS), beyond(end, 12, SHACKLE_RADIUS - 4), beyond(end, 12, 0));
  const positions = [];
  const normals = [];
  const guides = [];
  const along = [];
  const indices = [];

  rows.forEach(({ u, point, tangent, radius: thickness }) => {
    const radius = toUnits(thickness);
    const outX = -tangent.y;
    const outY = tangent.x;
    for (let side = 0; side <= sides; side += 1) {
      const angle = (side / sides) * TAU;
      const nx = outX * Math.cos(angle);
      const ny = outY * Math.cos(angle);
      const nz = Math.sin(angle);
      positions.push(point.x + nx * radius, point.y + ny * radius, point.z + nz * radius);
      normals.push(nx, ny, nz);
      guides.push(outX, outY, 0);
      along.push(u);
    }
  });
  for (let step = 0; step < rows.length - 1; step += 1) {
    for (let side = 0; side < sides; side += 1) {
      const a = step * (sides + 1) + side;
      const b = a + sides + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('guide', new THREE.Float32BufferAttribute(guides, 3));
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  geometry.setIndex(indices);
  return geometry;
}

function createCollarGeometry() {
  const half = 6.4;
  const bevel = 2.6;
  const radius = COLLAR_RADIUS;
  const skirt = 18;
  // The skirt is the hidden part that goes into the heart.
  const profile = [new THREE.Vector2(toUnits(radius - bevel), toUnits(-half - skirt))];
  for (let i = 0; i <= 6; i += 1) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    profile.push(new THREE.Vector2(
      toUnits(radius - bevel + Math.cos(a) * bevel), toUnits(-half + bevel + Math.sin(a) * bevel),
    ));
  }
  for (let i = 0; i <= 6; i += 1) {
    const a = (i / 6) * (Math.PI / 2);
    profile.push(new THREE.Vector2(
      toUnits(radius - bevel + Math.cos(a) * bevel), toUnits(half - bevel + Math.sin(a) * bevel),
    ));
  }
  profile.push(new THREE.Vector2(toUnits(12), toUnits(half)));
  const geometry = new THREE.LatheGeometry(profile, 72);
  const position = geometry.attributes.position;
  const along = [];
  for (let i = 0; i < position.count; i += 1) {
    along.push(0.5 + position.getY(i) / toUnits(half * 2));
  }
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  return geometry;
}

// ---------------------------------------------------------------------------
// 5. Four-point chrome star, stretched to the tips measured on the board
// ---------------------------------------------------------------------------
export function createSparkleGeometry(center, tips) {
  const [top, right, bottom, left] = tips.map(([x, y]) => [
    toUnits(x - center[0]), toUnits(center[1] - y),
  ]);
  const place = (x, y) => {
    const horizontal = x >= 0 ? right : left;
    const vertical = y >= 0 ? top : bottom;
    return [
      Math.abs(x) * horizontal[0] + Math.abs(y) * vertical[0],
      Math.abs(x) * horizontal[1] + Math.abs(y) * vertical[1],
    ];
  };
  const axis = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const steps = 20;
  const rim = [];
  axis.forEach((from, q) => {
    const to = axis[(q + 1) % 4];
    const mid = [(from[0] + to[0]) * STAR_WAIST, (from[1] + to[1]) * STAR_WAIST];
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      rim.push([0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * mid[k] + t * t * to[k]));
    }
  });

  const positions = [];
  const uvs = [];
  const indices = [];
  const depth = toUnits(9);
  for (const side of [1, -1]) {
    const start = positions.length / 3;
    positions.push(0, 0, depth * side);
    uvs.push(...starUv(0, 0));
    rim.forEach(([x, y]) => {
      positions.push(...place(x, y), 0);
      uvs.push(...starUv(x, y));
    });
    rim.forEach((_, i) => {
      const a = start + 1 + i;
      const b = start + 1 + ((i + 1) % rim.length);
      if (side > 0) indices.push(start, b, a);
      else indices.push(start, a, b);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

// ---------------------------------------------------------------------------
// 6. Materials. Reflections belong to the studio, not to the object: at rest
//    they land where they were painted and they glide as the surface turns.
// ---------------------------------------------------------------------------
// The same opening as the geometry, for the lacquer to leave it empty
const keyholeTest = (() => {
  const { center, radius, from, to, corners } = KEYHOLE;
  const onArc = (angle) => [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius];
  const slot = [onArc(from), onArc(to), corners[0][1], corners[1][1]];
  const point = (values) => `vec2(${values.map((value) => value.toFixed(2)).join(', ')})`;
  return `
      float side(vec2 a, vec2 b, vec2 p) {
        return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
      }
      bool inKeyhole(vec2 p) {
        if (distance(p, ${point(center)}) < ${radius.toFixed(1)}) return true;
        return ${slot.map((start, i) => `side(${point(start)}, ${point(slot[(i + 1) % 4])}, p) > 0.0`).join(' && ')};
      }`;
})();

const collarUniforms = {
  collarSeat: { value: collars.map(({ x, y }) => onLock(x, y)) },
  collarAxis: { value: collars.map(({ tilt }) => new THREE.Vector3(-Math.sin(tilt), Math.cos(tilt), 0)) },
  collarRadius: { value: toUnits(COLLAR_RADIUS) },
};

// `ajar` is only for the door: how far it is from closed, 0 to 1. The collars
// stay on the other half, so the door leaves a notch around each one.
const collarTest = `
      uniform vec3 collarSeat[2];
      uniform vec3 collarAxis[2];
      uniform float collarRadius;
      uniform float ajar;
      float collarGap(vec3 arm, vec3 axis) {
        return length(cross(arm, axis)) / collarRadius - 1.0;
      }
      bool inNotch(vec3 point) {
        if (ajar <= 0.0) return false;
        for (int i = 0; i < 2; i += 1) {
          vec3 arm = point - collarSeat[i];
          if (length(arm) < collarRadius * 1.5 && collarGap(arm, collarAxis[i]) < 0.05) return true;
        }
        return false;
      }`;

// `print` goes on the front half, in the place `rect` of the painted heart.
// With `lock`, that is the keyhole and the heart has its hardware.
export function createLacquer(heartMap, {
  print = null, rect = KEY_MAP, lock = false, ajar = { value: 0 },
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...collarUniforms,
      ajar,
      opacity: { value: 1 },
      heartMap: { value: heartMap },
      keyMap: { value: print },
      printed: { value: print ? 1 : 0 },
      showKey: { value: lock ? 1 : 0 },
      unit: { value: UNIT },
      offset: { value: new THREE.Vector2(PIVOT[0] - HEART_MAP.x, PIVOT[1] - HEART_MAP.y) },
      mapSize: { value: new THREE.Vector2(HEART_MAP.width, HEART_MAP.height) },
      keyRect: { value: new THREE.Vector4(rect.x, rect.y, rect.width, rect.height) },
    },
    vertexShader: `
      varying vec3 vPoint;
      varying vec3 vRest;
      varying vec3 vNow;
      void main() {
        vPoint = position;
        vRest = normal;
        vNow = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D heartMap;
      uniform sampler2D keyMap;
      uniform float printed;
      uniform float showKey;
      uniform float opacity;
      uniform float unit;
      uniform vec2 offset;
      uniform vec2 mapSize;
      uniform vec4 keyRect;
      varying vec3 vPoint;
      varying vec3 vRest;
      varying vec3 vNow;

      vec2 toMap(vec2 point) {
        return (vec2(point.x, -point.y) * unit + offset) * ${HEART_MAP.scale.toFixed(1)};
      }
${keyholeTest}
${collarTest}

      void main() {
        if (inNotch(vPoint)) discard;
        if (showKey > 0.5 && vPoint.z > 0.0) {
          vec2 spot = toMap(vPoint.xy) / ${HEART_MAP.scale.toFixed(1)}
            + vec2(${(HEART_MAP.x - KEYHOLE.origin[0]).toFixed(1)}, ${(HEART_MAP.y - KEYHOLE.origin[1]).toFixed(1)});
          if (inKeyhole(spot * ${KEYHOLE.scale.toFixed(1)})) discard;
        }
        vec3 rest = normalize(vRest);
        vec3 now = normalize(vNow);
        vec2 turn = now.xy - rest.xy;
        turn *= min(1.0, 0.7 / max(length(turn), 0.001));
        float grip = smoothstep(0.05, 0.6, abs(rest.z));
        vec2 uv = toMap(vPoint.xy + turn * 0.62 * grip) / mapSize;
        vec3 color = texture2D(heartMap, vec2(uv.x, 1.0 - uv.y)).rgb;

        float rim = pow(1.0 - clamp(now.z, 0.0, 1.0), 3.0) - pow(1.0 - abs(rest.z), 3.0);
        color = mix(color, vec3(1.0, 0.36, 0.76), clamp(rim, 0.0, 1.0) * 0.7);

        vec2 key = (toMap(vPoint.xy) - keyRect.xy) / keyRect.zw;
        if (printed > 0.5 && vPoint.z > 0.0
          && all(greaterThan(key, vec2(0.0))) && all(lessThan(key, vec2(1.0)))) {
          vec4 hole = texture2D(keyMap, vec2(key.x, 1.0 - key.y));
          color = mix(color, hole.rgb, hole.a);
        }
        // Contact shade where each collar presses into the lacquer
        if (showKey > 0.5) {
          for (int i = 0; i < 2; i += 1) {
            vec3 arm = vPoint - collarSeat[i];
            float gap = collarGap(arm, collarAxis[i]);
            float near = 1.0 - smoothstep(0.55, 0.9, length(arm) / collarRadius - 0.6);
            near *= 1.0 - ajar;
            float wide = exp(-max(gap, 0.0) * 7.0) * 0.5;
            float tight = exp(-max(gap, 0.0) * 32.0) * 0.45;
            float lip = exp(-pow((gap - 0.2) * 16.0, 2.0)) * 0.4;
            color = mix(color, vec3(0.42, 0.0, 0.17), (wide + tight) * near);
            color = mix(color, vec3(1.0, 0.62, 0.93), lip * near);
          }
        }
        gl_FragColor = vec4(color, opacity);
        #include <colorspace_fragment>
      }`,
  });
}

// Inside of the heart: garnet in the shade and lit from its own middle
function createInsideMaterial(glow, ajar) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...collarUniforms,
      glow,
      ajar,
      unit: { value: UNIT },
      pivot: { value: new THREE.Vector2(PIVOT[0] - KEYHOLE.origin[0], PIVOT[1] - KEYHOLE.origin[1]) },
    },
    vertexShader: `
      attribute float rim;
      varying vec3 vPoint;
      varying vec3 vNow;
      varying float vRim;
      void main() {
        vPoint = position;
        vNow = normalMatrix * normal;
        vRim = rim;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float glow;
      uniform float unit;
      uniform vec2 pivot;
      varying vec3 vPoint;
      varying vec3 vNow;
      varying float vRim;
${keyholeTest}
${collarTest}
      void main() {
        if (inNotch(vPoint)) discard;
        // The lock goes through the wall of the door.
        if (vPoint.z > 0.0 && inKeyhole((vec2(vPoint.x, -vPoint.y) * unit + pivot) * ${KEYHOLE.scale.toFixed(1)})) discard;
        float light = dot(normalize(vNow), normalize(vec3(-0.5, 0.62, 0.6)));
        vec3 color = mix(vec3(0.2, 0.0, 0.05), vec3(0.86, 0.004, 0.3), smoothstep(-0.7, 0.95, light));
        // The light rests on the back half; the door only catches some of it.
        float shine = glow * (vPoint.z > 0.0 ? 0.4 : 1.0);
        float reach = length((vPoint.xy - vec2(0.0, -0.08)) / vec2(1.7, 1.6));
        color = mix(color, vec3(1.0, 0.1, 0.52), shine * exp(-reach * reach * 1.7));
        color = mix(color, vec3(1.0, 0.78, 0.93), shine * exp(-reach * reach * 6.5));
        vec3 polished = mix(vec3(0.72, 0.03, 0.3), vec3(1.0, 0.62, 0.88), smoothstep(-0.2, 0.75, light));
        color = mix(color, polished, vRim);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function createKeyholeMaterial(heartMap, keyMap) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      heartMap: { value: heartMap },
      keyMap: { value: keyMap },
      unit: { value: UNIT },
      offset: { value: new THREE.Vector2(PIVOT[0] - HEART_MAP.x, PIVOT[1] - HEART_MAP.y) },
      mapSize: { value: new THREE.Vector2(HEART_MAP.width, HEART_MAP.height) },
    },
    vertexShader: `
      attribute vec2 paint;
      attribute float part;
      varying vec3 vPoint;
      varying vec3 vNow;
      varying vec2 vPaint;
      varying float vPart;
      void main() {
        vPoint = position;
        vNow = normalMatrix * normal;
        vPaint = paint;
        vPart = part;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D heartMap;
      uniform sampler2D keyMap;
      uniform float unit;
      uniform vec2 offset;
      uniform vec2 mapSize;
      varying vec3 vPoint;
      varying vec3 vNow;
      varying vec2 vPaint;
      varying float vPart;
      void main() {
        vec3 now = normalize(vNow);
        float light = dot(now, normalize(vec3(-0.5, 0.62, 0.6)));
        vec4 key = texture2D(keyMap, vPaint);
        vec3 color = key.rgb;
        if (vPart < 0.0) {
          // Bevel: the painted highlight over a rounded, polished edge
          vec2 uv = (vec2(vPoint.x, -vPoint.y) * unit + offset) * ${HEART_MAP.scale.toFixed(1)} / mapSize;
          color = mix(texture2D(heartMap, vec2(uv.x, 1.0 - uv.y)).rgb, key.rgb, key.a);
          color = mix(color, vec3(1.0, 0.86, 1.0), smoothstep(0.72, 0.98, light) * 0.75);
          color = mix(color, vec3(0.5, 0.0, 0.26), smoothstep(0.3, -0.5, light) * 0.6);
        } else if (vPart < 1.5) {
          // Walls: garnet in the shade, hot pink in the light, and the glow of
          // the lock where the slot begins
          float lit = smoothstep(-0.75, 0.95, light);
          color = mix(vec3(0.13, 0.002, 0.026), vec3(0.95, 0.012, 0.17), lit);
          color *= mix(1.0, 0.62, smoothstep(0.0, 0.5, vPart));
          float spill = distance(vPoint.xy, vec2(0.023, -0.176)) / 0.2;
          color += vec3(0.95, 0.2, 0.75) * exp(-spill * spill) * mix(0.12, 0.75, vPart);
        }
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function createChrome(map, kind, ajar = { value: 0 }) {
  const tube = kind === 'tube';
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, ajar },
    vertexShader: `
      attribute float along;
      ${tube ? 'attribute vec3 guide;' : ''}
      varying vec3 vNow;
      varying vec3 vGuide;
      varying float vAlong;
      varying float vRing;
      void main() {
        vAlong = along;
        vRing = length(position.xz) / ${toUnits(COLLAR_RADIUS).toFixed(5)};
        vNow = normalMatrix * normal;
        vGuide = ${tube ? 'normalMatrix * guide' : 'cross(normalMatrix * vec3(0.0, 1.0, 0.0), vec3(0.0, 0.0, 1.0))'};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform float ajar;
      varying vec3 vNow;
      varying vec3 vGuide;
      varying float vAlong;
      varying float vRing;
      void main() {
        vec3 now = normalize(vNow);
        float across = clamp(dot(now.xy, vGuide.xy) / max(length(vGuide.xy), 0.3), -1.0, 1.0);
        vec2 uv = ${tube
    ? 'vec2(vAlong, 0.5 + across * 0.445)'
    : 'vec2(0.5 + across * 0.5, vAlong)'};
        vec3 color = texture2D(map, uv).rgb;
        ${tube ? '' : `
        // Skirt going into the heart, and the shade of the arch on the top face
        vec3 skirt = mix(vec3(0.3, 0.0, 0.12), vec3(0.62, 0.02, 0.25) * (1.15 - across * across * 0.6), ajar);
        color = mix(color, skirt, 1.0 - smoothstep(-0.12, 0.02, vAlong));
        float seat = (1.0 - smoothstep(0.7, 0.95, vRing)) * step(0.0, vAlong);
        color = mix(color, vec3(0.05, 0.035, 0.05), seat * 0.85);`}
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------------------
// 7. Scene assembly
// ---------------------------------------------------------------------------
function buildLock(renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 80);
  camera.position.set(0, 0, CAMERA.z);

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures = [];
  const toTexture = (canvas) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    textures.push(texture);
    return texture;
  };

  const { geometry: heart, heightSquared, picture } = heartModel();
  const heartMap = toTexture(picture);
  const keyMap = toTexture(paintKeyhole());

  // How bright it is inside, and how far the front half is from closed
  const glow = { value: 0 };
  const ajar = { value: 0 };

  const lock = new THREE.Group();
  const lockBase = onBoard(PIVOT[0], PIVOT[1]);
  lock.position.copy(lockBase);
  scene.add(lock);

  // A part that turns around a point of the padlock instead of its middle
  const hinged = (pivot, ...meshes) => {
    const group = new THREE.Group();
    group.position.copy(pivot);
    meshes.forEach((mesh) => mesh.position.sub(pivot));
    group.add(...meshes);
    lock.add(group);
    return group;
  };

  const insides = heart.insides.map((geometry, half) => (
    new THREE.Mesh(geometry, createInsideMaterial(glow, half ? { value: 0 } : ajar))
  ));
  const door = hinged(
    onLock(119, 232),
    new THREE.Mesh(heart.door, createLacquer(heartMap, { print: keyMap, lock: true, ajar })),
    new THREE.Mesh(
      createKeyholeGeometry((x, y) => Math.sqrt(heightSquared(x, y, 0))),
      createKeyholeMaterial(heartMap, keyMap),
    ),
    insides[0],
  );
  lock.add(new THREE.Mesh(heart.back, createLacquer(heartMap, { print: keyMap, lock: true })), insides[1]);

  const light = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: toTexture(paintGlow()), transparent: true, depthWrite: false,
    }),
  );
  light.position.copy(onLock(262, 268, -230));
  light.renderOrder = -1;
  lock.add(light);

  // The arch leaves the right collar and turns inside the left one.
  const bowPivot = onLock(202, 162);
  const bowAxis = new THREE.Vector3(-Math.sin(collars[0].tilt), Math.cos(collars[0].tilt), 0);
  const bow = hinged(
    bowPivot, new THREE.Mesh(createShackleGeometry(), createChrome(toTexture(paintShackle()), 'tube')),
  );

  const collarGeometry = createCollarGeometry();
  const collarMaterial = createChrome(toTexture(paintCollar()), 'collar', ajar);
  for (const { x, y, tilt } of collars) {
    const collar = new THREE.Mesh(collarGeometry, collarMaterial);
    collar.position.copy(onLock(x, y));
    collar.rotation.z = tilt;
    lock.add(collar);
  }

  // Small companion heart
  const smallHeart = new THREE.Mesh(heart.whole, createLacquer(heartMap));
  const smallBase = onLock(461.5, 271.5, 20);
  smallHeart.position.copy(smallBase);
  smallHeart.scale.setScalar(0.178);
  lock.add(smallHeart);

  const sparkleMaterial = new THREE.MeshBasicMaterial({ map: toTexture(paintSparkle()) });
  const sparkles = [
    { center: [479.2, 167.5], tips: [[480, 133.5], [516.5, 165], [473.3, 212.5], [429.8, 168.3]] },
    { center: [97.7, 308], tips: [[88.5, 281], [122, 298.3], [102, 345.7], [55.4, 320.5]] },
  ].map(({ center, tips }) => {
    const mesh = new THREE.Mesh(createSparkleGeometry(center, tips), sparkleMaterial);
    const base = onBoard(center[0], center[1], 20);
    mesh.position.copy(base);
    scene.add(mesh);
    return { mesh, base };
  });

  const shadowSize = new THREE.Vector2(toUnits(104), toUnits(17));
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: toTexture(paintShadow()), transparent: true, depthWrite: false,
    }),
  );
  groundShadow.position.copy(onBoard(276, 402, -60));
  groundShadow.renderOrder = -1;
  scene.add(groundShadow);

  // Every part of the opening, from 0 to 1. Closed, none of it is drawn.
  function setOpening({ rise, swing, door: opened, glow: shine }) {
    const inside = opened > 0;
    insides.forEach((mesh) => { mesh.visible = inside; });
    ajar.value = Math.min(1, opened * 4);
    door.rotation.y = opened * -2.05;
    bow.position.copy(bowPivot).addScaledVector(bowAxis, toUnits(rise * 46));
    bow.quaternion.setFromAxisAngle(bowAxis, swing * 0.95);
    glow.value = shine;
    light.visible = inside && shine > 0;
    light.material.opacity = shine * 0.85;
    light.scale.setScalar(toUnits(300 + shine * 330));
  }
  setOpening(CLOSED);

  return {
    scene, camera, lock, lockBase, smallHeart, smallBase, sparkles, groundShadow, shadowSize, textures,
    setOpening,
  };
}

// ---------------------------------------------------------------------------
// 8. Opening. When each move starts and ends, in milliseconds since the right
//    password: the heart takes a breath, the arch jumps and turns away, and
//    the front half swings open like a locket.
// ---------------------------------------------------------------------------
export const OPENING = {
  breath: [0, 260],
  rise: [200, 540],
  swing: [430, 1000],
  door: [600, 1380],
  glow: [560, 1250],
  // The light is about to leave the heart: whoever opened it can take over.
  open: 1120,
};
const CLOSED = { rise: 0, swing: 0, door: 0, glow: 0, breath: 0, face: 0 };

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((2 - 2 * t) ** 3) / 2);
const easeOutBack = (t) => 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2;

function openingAt(elapsed) {
  const part = ([from, to]) => Math.min(1, Math.max(0, (elapsed - from) / (to - from)));
  return {
    breath: Math.sin(part(OPENING.breath) * Math.PI) * -0.05 + Math.sin(part(OPENING.rise) * Math.PI) * 0.05,
    rise: elapsed > OPENING.rise[0] ? easeOutBack(part(OPENING.rise)) : 0,
    swing: easeInOut(part(OPENING.swing)),
    door: easeInOut(part(OPENING.door)),
    glow: easeInOut(part(OPENING.glow)),
    face: easeInOut(part([0, OPENING.door[1]])),
  };
}

// `onTurn` hears the angle of the padlock on every frame.
export function mountHeartLock(canvas, host, { onTurn } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const {
    scene, camera, lock, lockBase, smallHeart, smallBase, sparkles, groundShadow, shadowSize, textures,
    setOpening,
  } = buildLock(renderer);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Inside the welcome the padlock waits, still, until the tunnel opens on it.
  let resting = window.self !== window.top;

  const page = document.documentElement;
  const pointer = {
    targetX: 0, targetY: 0, x: 0, y: 0,
  };

  let raf = 0;
  let lastTime = 0;
  let visible = true;
  let disposed = false;
  let compiled = false;
  let openedAt = -1;
  let sizeW = 0;
  let sizeH = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // The words, the chrome fields and the small hearts follow the same pose.
  let sharedX = 0;
  let sharedY = 0;
  function sharePose() {
    if (Math.abs(pointer.x - sharedX) + Math.abs(pointer.y - sharedY) < 0.002) return;
    sharedX = pointer.x;
    sharedY = pointer.y;
    page.style.setProperty('--sx', sharedX.toFixed(3));
    page.style.setProperty('--sy', sharedY.toFixed(3));
  }

  function applyPose(time, dt) {
    const still = reducedMotion.matches;
    const seconds = time / 1000;
    const idle = still ? 0 : 1;
    const damping = still ? 1 : 1 - Math.exp(-dt * 7.5);
    pointer.x += (pointer.targetX - pointer.x) * damping;
    pointer.y += (pointer.targetY - pointer.y) * damping;

    sharePose();

    const idleSway = Math.sin(seconds * 0.55) * 0.05 * idle;
    const idleNod = Math.sin(seconds * 0.42 + 1) * 0.03 * idle;
    const idleRoll = Math.sin(seconds * 0.5 + 0.4) * 0.012 * idle;

    const opening = openedAt < 0 ? CLOSED : openingAt(time - openedAt);
    if (openedAt >= 0) setOpening(opening);
    // Opening, it turns to face whoever is there.
    const free = 1 - opening.face;

    const bob = Math.sin(seconds * 0.8) * 0.03 * idle;
    lock.rotation.y = (pointer.x * 0.42 + idleSway) * free + opening.face * 0.12;
    lock.rotation.x = (pointer.y * 0.22 + idleNod) * free;
    lock.rotation.z = (pointer.x * -0.05 + idleRoll) * free;
    lock.position.x = lockBase.x + opening.door * 0.62;
    lock.position.y = lockBase.y + bob;
    lock.scale.setScalar(1 + opening.breath - opening.door * 0.06);
    onTurn?.(lock.rotation.x, lock.rotation.y);

    const shadowScale = clamp(1 - bob * 0.35, 0.72, 1.08);
    groundShadow.scale.set(shadowSize.x * shadowScale, shadowSize.y * shadowScale, 1);

    smallHeart.position.x = smallBase.x + pointer.x * 0.08;
    smallHeart.position.y = smallBase.y + Math.sin(seconds * 1.15 + 0.8) * 0.06 * idle
      + pointer.y * -0.04 + opening.rise * 0.16;
    smallHeart.rotation.y = Math.sin(seconds * 0.8) * 0.12 * idle + pointer.x * 0.3
      + opening.swing * TAU;
    smallHeart.rotation.x = pointer.y * 0.18 + Math.sin(seconds * 1.05) * 0.05 * idle;
    smallHeart.rotation.z = -0.12 + Math.sin(seconds * 0.9 + 0.5) * 0.04 * idle - pointer.x * 0.06;

    sparkles.forEach(({ mesh, base }, i) => {
      const phase = i * 1.9;
      mesh.position.x = base.x + pointer.x * (0.12 + i * 0.04);
      mesh.position.y = base.y + Math.sin(seconds * 0.95 + phase) * 0.05 * idle - pointer.y * 0.08;
      mesh.rotation.y = pointer.x * 0.38 + Math.sin(seconds * 0.7 + phase) * 0.18 * idle;
      mesh.rotation.x = pointer.y * 0.26 + Math.cos(seconds * 0.65 + phase) * 0.1 * idle;
      mesh.rotation.z = Math.sin(seconds * 0.8 + phase) * 0.05 * idle + opening.swing * Math.PI / 2;
    });
  }

  function render(time, dt) {
    if (!compiled || !sizeW || !sizeH) return;
    applyPose(time, dt);
    renderer.render(scene, camera);
  }

  function shouldLoop() {
    return !disposed && visible && !document.hidden && !reducedMotion.matches && !resting && compiled;
  }

  function frame(time) {
    raf = 0;
    if (!shouldLoop()) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = time;
    followTilt(dt);
    render(time, dt);
    raf = requestAnimationFrame(frame);
  }

  // On a phone the padlock follows the way it is held instead of the finger.
  let tilted = false;
  const tilt = createTilt();
  function followTilt(dt) {
    const look = tilt.read(dt);
    tilted = Boolean(look);
    if (look) [pointer.targetX, pointer.targetY] = look;
  }

  function start() {
    if (raf || !shouldLoop()) return;
    tilt.start();
    lastTime = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    tilt.stop();
    tilted = false;
  }

  function resize() {
    if (disposed) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    sizeW = width;
    sizeH = height;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (!raf) render(performance.now(), 1 / 60);
  }

  function setPointerTargets(clientX, clientY) {
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    pointer.targetX = clamp((clientX / width) * 2 - 1, -1, 1);
    pointer.targetY = clamp((clientY / height) * 2 - 1, -1, 1);
  }

  function resetPointer() {
    pointer.targetX = 0;
    pointer.targetY = 0;
  }

  const cleanups = [];

  const onPointerMove = (event) => {
    if (resting || tilted || reducedMotion.matches) return;
    setPointerTargets(event.clientX, event.clientY);
  };
  const onPointerLeave = () => { if (!tilted) resetPointer(); };
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('pointercancel', onPointerLeave);
  window.addEventListener('blur', onPointerLeave);
  cleanups.push(() => {
    window.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('pointercancel', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
  });

  // The tunnel needs every frame, so the padlock holds still while it plays.
  const onRest = () => {
    resting = true;
    resetPointer();
    stop();
  };
  const onWake = () => {
    resting = false;
    start();
  };
  // Some phones only send readings to listeners added after the permission.
  const onTiltAllowed = () => {
    tilt.stop();
    if (raf) tilt.start();
  };
  host.addEventListener('heartlock:rest', onRest);
  host.addEventListener('heartlock:tilt', onTiltAllowed);
  host.addEventListener('heartlock:wake', onWake);
  cleanups.push(() => {
    host.removeEventListener('heartlock:rest', onRest);
    host.removeEventListener('heartlock:tilt', onTiltAllowed);
    host.removeEventListener('heartlock:wake', onWake);
  });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  cleanups.push(() => resizeObserver.disconnect());

  const intersectionObserver = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1]?.isIntersecting ?? true;
    if (visible) start();
    else stop();
  });
  intersectionObserver.observe(canvas);
  cleanups.push(() => intersectionObserver.disconnect());

  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  cleanups.push(() => document.removeEventListener('visibilitychange', onVisibilityChange));

  const onMotionChange = () => {
    if (reducedMotion.matches) {
      stop();
      resetPointer();
      render(performance.now(), 1 / 60);
    } else {
      start();
    }
  };
  reducedMotion.addEventListener('change', onMotionChange);
  cleanups.push(() => reducedMotion.removeEventListener('change', onMotionChange));

  const onContextLost = (event) => {
    event.preventDefault();
    stop();
    host.classList.remove('has-3d');
    host.classList.add('is-fallback');
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  cleanups.push(() => canvas.removeEventListener('webglcontextlost', onContextLost));

  // Shaders compile in the background: waiting for them would freeze the page.
  const ready = Promise.race([
    Promise.resolve().then(() => renderer.compileAsync(scene, camera)).catch(() => {}),
    new Promise((resolve) => { setTimeout(resolve, 4000); }),
  ]).then(() => {
    if (disposed) return;
    compiled = true;
    resize();
    start();
  });

  return {
    ready,
    resize,
    // Settles when the light inside is ready to come out.
    open() {
      if (!shouldLoop()) return Promise.resolve();
      openedAt = performance.now();
      return new Promise((resolve) => { setTimeout(resolve, OPENING.open); });
    },
    close() {
      openedAt = -1;
      setOpening(CLOSED);
      if (!raf) render(performance.now(), 1 / 60);
    },
    dispose() {
      disposed = true;
      stop();
      cleanups.forEach((cleanup) => cleanup());
      textures.forEach((texture) => texture.dispose());
      scene.traverse((child) => {
        child.geometry?.dispose();
        child.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
