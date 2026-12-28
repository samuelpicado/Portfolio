const MARGIN = 0.02;
const SLOP = 0.003;
const PUSH = 5;
const STIFF = 120;
const SAME = 0.05;
const QUIET = 0.05;
const CALM = 30;
const RESTLESS = 0.36;
const STEP = 1 / 60;
const ROW = 16;
const WIDE = ROW * 3;
const CROWD = 1600;

export function createPhysics(half, {
  most = 80, gravity = 46, radius = 9, substeps = 8, floor = 0, vessel, drag = 0.997,
} = {}) {
  const [hx, hy, hz] = half;
  const lever = [3 / (hy * hy + hz * hz), 3 / (hx * hx + hz * hz), 3 / (hx * hx + hy * hy)];
  const at = new Float64Array(most * 3);
  const spin = new Float64Array(most * 4);
  const axes = new Float64Array(most * 9);
  const speed = new Float64Array(most * 3 + 3);
  const whirl = new Float64Array(most * 3 + 3);
  const inertia = new Float64Array(most * 9 + 9);
  const moved = new Float64Array(most * 3 + 3);
  const turned = new Float64Array(most * 3 + 3);
  const rows = new Float64Array(CROWD * WIDE);
  const force = new Float64Array(CROWD * 3);
  const gaps = new Float64Array(CROWD);
  const rub = new Float64Array(CROWD);
  const pairs = new Int32Array(CROWD * 2);
  let crowd = 0;
  const grip = new Float64Array(most).fill(0.5);
  const isOn = new Uint8Array(most);
  let count = 0;
  let contacts = [];
  let known = new Map();
  let calm = 0;
  let isAsleep = false;
  let hold;
  let liveliest = 9;
  let knocks = [];
  const field = [0, 0, -gravity];

  function turn(i) {
    const [x, y, z, w] = [spin[i * 4], spin[i * 4 + 1], spin[i * 4 + 2], spin[i * 4 + 3]];
    const o = i * 9;
    axes[o] = 1 - 2 * (y * y + z * z);
    axes[o + 1] = 2 * (x * y + z * w);
    axes[o + 2] = 2 * (x * z - y * w);
    axes[o + 3] = 2 * (x * y - z * w);
    axes[o + 4] = 1 - 2 * (x * x + z * z);
    axes[o + 5] = 2 * (y * z + x * w);
    axes[o + 6] = 2 * (x * z + y * w);
    axes[o + 7] = 2 * (y * z - x * w);
    axes[o + 8] = 1 - 2 * (x * x + y * y);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        inertia[o + r * 3 + c] = axes[o + r] * axes[o + c] * lever[0] + axes[o + 3 + r] * axes[o + 3 + c] * lever[1] + axes[o + 6 + r] * axes[o + 6 + c] * lever[2];
      }
    }
  }

  function put(i, position, quaternion) {
    at.set(position, i * 3);
    spin.set(quaternion, i * 4);
    speed.fill(0, i * 3, i * 3 + 3);
    whirl.fill(0, i * 3, i * 3 + 3);
    turn(i);
  }

  const sizes = [hx, hy, hz];
  const cross = new Float64Array(9);
  const across = new Float64Array(9);

  function faceContact(one, other, axis, way, isSwapped) {
    const [ro, oo] = [one * 9 + axis * 3, other * 9];
    const n = [axes[ro] * way, axes[ro + 1] * way, axes[ro + 2] * way];
    let face = 0;
    let least = Infinity;
    let sign = 1;
    for (let k = 0; k < 3; k += 1) {
      const dot = axes[oo + k * 3] * n[0] + axes[oo + k * 3 + 1] * n[1] + axes[oo + k * 3 + 2] * n[2];
      if (-Math.abs(dot) < least) [least, face, sign] = [-Math.abs(dot), k, dot > 0 ? -1 : 1];
    }
    const [u, v] = [(face + 1) % 3, (face + 2) % 3];
    let shape = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [0, 1, 2].map((c) => at[other * 3 + c] + axes[oo + face * 3 + c] * sizes[face] * sign + axes[oo + u * 3 + c] * sizes[u] * a + axes[oo + v * 3 + c] * sizes[v] * b));
    [(axis + 1) % 3, (axis + 2) % 3].forEach((side) => {
      const so = one * 9 + side * 3;
      const center = at[one * 3] * axes[so] + at[one * 3 + 1] * axes[so + 1] + at[one * 3 + 2] * axes[so + 2];
      [1, -1].forEach((edge) => {
        const next = [];
        const reach = shape.map((p) => (p[0] * axes[so] + p[1] * axes[so + 1] + p[2] * axes[so + 2] - center) * edge - sizes[side]);
        shape.forEach((p, i) => {
          const j = (i + 1) % shape.length;
          if (reach[i] <= 0) next.push(p);
          if (reach[i] * reach[j] < 0) {
            const part = reach[i] / (reach[i] - reach[j]);
            next.push(p.map((value, c) => value + (shape[j][c] - value) * part));
          }
        });
        shape = next;
      });
    });
    const level = at[one * 3] * n[0] + at[one * 3 + 1] * n[1] + at[one * 3 + 2] * n[2] + sizes[axis];
    const points = shape.map((p) => {
      const apart = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - level;
      return { apart, own: p.map((value, c) => value - apart * n[c]), far: p };
    }).filter(({ apart }) => apart < MARGIN);
    return { n: isSwapped ? n.map((value) => -value) : n, points: points.map(({ apart, own, far }) => (isSwapped ? { apart, a: far, b: own } : { apart, a: own, b: far })) };
  }

  function edgeContact(i, j, first, second, way) {
    const [ao, bo] = [i * 9 + first * 3, j * 9 + second * 3];
    let n = [axes[ao + 1] * axes[bo + 2] - axes[ao + 2] * axes[bo + 1], axes[ao + 2] * axes[bo] - axes[ao] * axes[bo + 2], axes[ao] * axes[bo + 1] - axes[ao + 1] * axes[bo]];
    const long = Math.hypot(...n) * way;
    n = n.map((value) => value / long);
    const corner = (body, along, sign) => [0, 1, 2].map((c) => {
      let value = at[body * 3 + c];
      for (let k = 0; k < 3; k += 1) {
        if (k === along) continue;
        const o = body * 9 + k * 3;
        const dot = axes[o] * n[0] + axes[o + 1] * n[1] + axes[o + 2] * n[2];
        value += axes[o + c] * sizes[k] * Math.sign(dot || 1) * sign;
      }
      return value;
    });
    const [p, q] = [corner(i, first, 1), corner(j, second, -1)];
    const gap = p.map((value, c) => value - q[c]);
    const dot = (o, some) => axes[o] * some[0] + axes[o + 1] * some[1] + axes[o + 2] * some[2];
    const both = axes[ao] * axes[bo] + axes[ao + 1] * axes[bo + 1] + axes[ao + 2] * axes[bo + 2];
    const under = 1 - both * both;
    if (under < 1e-6) return undefined;
    const [d, e] = [dot(ao, gap), dot(bo, gap)];
    const [s, t] = [(both * e - d) / under, (e - both * d) / under];
    const a = p.map((value, c) => value + axes[ao + c] * s);
    const b = q.map((value, c) => value + axes[bo + c] * t);
    return { n, points: [{ apart: b.reduce((sum, value, c) => sum + (value - a[c]) * n[c], 0), a, b }] };
  }

  function meet(i, j) {
    const [oi, oj] = [i * 9, j * 9];
    const d = [at[j * 3] - at[i * 3], at[j * 3 + 1] - at[i * 3 + 1], at[j * 3 + 2] - at[i * 3 + 2]];
    const inside = [0, 1, 2].map((k) => d[0] * axes[oi + k * 3] + d[1] * axes[oi + k * 3 + 1] + d[2] * axes[oi + k * 3 + 2]);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const value = axes[oi + r * 3] * axes[oj + c * 3] + axes[oi + r * 3 + 1] * axes[oj + c * 3 + 1] + axes[oi + r * 3 + 2] * axes[oj + c * 3 + 2];
        cross[r * 3 + c] = value;
        across[r * 3 + c] = Math.abs(value) + 1e-9;
      }
    }
    let best = -Infinity;
    let found;
    for (let r = 0; r < 3; r += 1) {
      const apart = Math.abs(inside[r]) - sizes[r] - (hx * across[r * 3] + hy * across[r * 3 + 1] + hz * across[r * 3 + 2]);
      if (apart > MARGIN) return undefined;
      if (apart > best + 1e-4) [best, found] = [apart, [0, r, inside[r] < 0 ? -1 : 1]];
    }
    for (let c = 0; c < 3; c += 1) {
      const along = inside[0] * cross[c] + inside[1] * cross[3 + c] + inside[2] * cross[6 + c];
      const apart = Math.abs(along) - sizes[c] - (hx * across[c] + hy * across[3 + c] + hz * across[6 + c]);
      if (apart > MARGIN) return undefined;
      if (apart > best + 0.004) [best, found] = [apart, [1, c, along < 0 ? 1 : -1]];
    }
    for (let r = 0; r < 3; r += 1) {
      const [r1, r2] = [(r + 1) % 3, (r + 2) % 3];
      for (let c = 0; c < 3; c += 1) {
        const long = Math.sqrt(1 - Math.min(1, cross[r * 3 + c] ** 2));
        if (long < 0.05) continue;
        const [c1, c2] = [(c + 1) % 3, (c + 2) % 3];
        const along = inside[r2] * cross[r1 * 3 + c] - inside[r1] * cross[r2 * 3 + c];
        const apart = (Math.abs(along) - sizes[r1] * across[r2 * 3 + c] - sizes[r2] * across[r1 * 3 + c] - sizes[c1] * across[r * 3 + c2] - sizes[c2] * across[r * 3 + c1]) / long;
        if (apart > MARGIN) return undefined;
        if (apart > best + 0.02 && long > 0.1) [best, found] = [apart, [2, r, c, along < 0 ? -1 : 1]];
      }
    }
    if (found[0] === 0) return faceContact(i, j, found[1], found[2], false);
    if (found[0] === 1) return faceContact(j, i, found[1], found[2], true);
    return edgeContact(i, j, found[1], found[2], found[3]);
  }

  function ground(i) {
    const o = i * 9;
    const low = at[i * 3 + 2] - (Math.abs(axes[o + 2]) * hx + Math.abs(axes[o + 5]) * hy + Math.abs(axes[o + 8]) * hz);
    if (low > floor + MARGIN) return undefined;
    const points = [];
    for (let k = 0; k < 8; k += 1) {
      const [a, b, c] = [k & 1 ? hx : -hx, k & 2 ? hy : -hy, k & 4 ? hz : -hz];
      const p = [0, 1, 2].map((r) => at[i * 3 + r] + axes[o + r] * a + axes[o + 3 + r] * b + axes[o + 6 + r] * c);
      if (p[2] < floor + MARGIN && p[2] > floor - 1.2 && Math.hypot(p[0], p[1]) < radius) points.push({ apart: p[2] - floor, a: [p[0], p[1], floor], b: p });
    }
    return points.length ? { n: [0, 0, 1], points } : undefined;
  }

  const seams = [0, 1, 2].flatMap((k) => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => {
    const spot = [0, 0, 0];
    spot[(k + 1) % 3] = a;
    spot[(k + 2) % 3] = b;
    return spot;
  }));
  const tips = Array.from({ length: 8 }, (_, k) => [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
  function lean(seen, j) {
    const o = j * 9;
    (vessel.isNarrow(at[j * 3 + 2]) ? [...tips, ...seams] : tips).forEach(([a, b, c], k) => {
      const p = [0, 1, 2].map((r) => at[j * 3 + r] + axes[o + r] * a * hx + axes[o + 3 + r] * b * hy + axes[o + 6 + r] * c * hz);
      const met = vessel.meet(p, j);
      if (met && met.apart < MARGIN) add(seen, -2 - k, j, { n: met.n, points: [{ apart: met.apart, a: p.map((value, r) => value - met.apart * met.n[r]), b: p }] });
    });
  }

  function fewer(points, n) {
    if (points.length < 5) return points;
    const far = (p, q) => (p.a[0] - q.a[0]) ** 2 + (p.a[1] - q.a[1]) ** 2 + (p.a[2] - q.a[2]) ** 2;
    const top = (score) => points.reduce((best, p) => (score(p) > score(best) ? p : best));
    const first = top((p) => -p.apart);
    const second = top((p) => far(p, first));
    const area = (p) => {
      const [u, v] = [second, p].map((q) => q.a.map((value, c) => value - first.a[c]));
      return (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    };
    return [...new Set([first, second, top(area), top((p) => -area(p))])];
  }

  function lay(o, body, x, y, z, rx, ry, rz) {
    const [cx, cy, cz] = [ry * z - rz * y, rz * x - rx * z, rx * y - ry * x];
    const k = body * 9;
    rows[o] = cx;
    rows[o + 1] = cy;
    rows[o + 2] = cz;
    rows[o + 3] = inertia[k] * cx + inertia[k + 1] * cy + inertia[k + 2] * cz;
    rows[o + 4] = inertia[k + 3] * cx + inertia[k + 4] * cy + inertia[k + 5] * cz;
    rows[o + 5] = inertia[k + 6] * cx + inertia[k + 7] * cy + inertia[k + 8] * cz;
    return cx * rows[o + 3] + cy * rows[o + 4] + cz * rows[o + 5];
  }
  function slide(o, a, b) {
    return rows[o] * (speed[b] - speed[a]) + rows[o + 1] * (speed[b + 1] - speed[a + 1]) + rows[o + 2] * (speed[b + 2] - speed[a + 2])
      + rows[o + 3] * whirl[b] + rows[o + 4] * whirl[b + 1] + rows[o + 5] * whirl[b + 2] - rows[o + 9] * whirl[a] - rows[o + 10] * whirl[a + 1] - rows[o + 11] * whirl[a + 2];
  }
  function push(o, a, b, size) {
    const x = rows[o] * size;
    const y = rows[o + 1] * size;
    const z = rows[o + 2] * size;
    speed[b] += x;
    speed[b + 1] += y;
    speed[b + 2] += z;
    whirl[b] += rows[o + 6] * size;
    whirl[b + 1] += rows[o + 7] * size;
    whirl[b + 2] += rows[o + 8] * size;
    if (a === still) return;
    speed[a] -= x;
    speed[a + 1] -= y;
    speed[a + 2] -= z;
    whirl[a] -= rows[o + 12] * size;
    whirl[a + 1] -= rows[o + 13] * size;
    whirl[a + 2] -= rows[o + 14] * size;
  }

  const still = most * 3;
  const reach = Math.hypot(hx, hy, hz) * 2 + MARGIN;
  function addPoint(i, j, { apart, a, b }, axesOf, mu, old) {
    const p = crowd;
    if (p === CROWD) return undefined;
    crowd += 1;
    const body = i < 0 ? most : i;
    const [rax, ray, raz] = i < 0 ? [0, 0, 0] : [a[0] - at[i * 3], a[1] - at[i * 3 + 1], a[2] - at[i * 3 + 2]];
    const [rbx, rby, rbz] = [b[0] - at[j * 3], b[1] - at[j * 3 + 1], b[2] - at[j * 3 + 2]];
    const k = j * 9;
    const local = [rbx * axes[k] + rby * axes[k + 1] + rbz * axes[k + 2], rbx * axes[k + 3] + rby * axes[k + 4] + rbz * axes[k + 5], rbx * axes[k + 6] + rby * axes[k + 7] + rbz * axes[k + 8]];
    axesOf.forEach(([x, y, z], row) => {
      const o = p * WIDE + row * ROW;
      rows[o] = x;
      rows[o + 1] = y;
      rows[o + 2] = z;
      let sum = i < 0 ? 1 : 2;
      sum += lay(o + 3, j, x, y, z, rbx, rby, rbz);
      sum += lay(o + 9, body, x, y, z, rax, ray, raz);
      rows[o + 15] = 1 / sum;
    });
    pairs[p * 2] = body * 3;
    pairs[p * 2 + 1] = j * 3;
    gaps[p] = apart;
    rub[p] = mu;
    const same = old?.points.find((some) => (some.local[0] - local[0]) ** 2 + (some.local[1] - local[1]) ** 2 + (some.local[2] - local[2]) ** 2 < SAME * SAME);
    force[p * 3] = same?.press ?? 0;
    const f = same?.f;
    force[p * 3 + 1] = f ? f[0] * axesOf[1][0] + f[1] * axesOf[1][1] + f[2] * axesOf[1][2] : 0;
    force[p * 3 + 2] = f ? f[0] * axesOf[2][0] + f[1] * axesOf[2][1] + f[2] * axesOf[2][2] : 0;
    return { p, local, press: 0, f: [0, 0, 0] };
  }
  function add(seen, i, j, met) {
    if (!met?.points.length) return;
    const key = (i + 1) * most + j;
    const old = known.get(key);
    const [nx, ny, nz] = met.n;
    const side = Math.abs(nx) > 0.6 ? [ny, -nx, 0] : [0, nz, -ny];
    const long = Math.hypot(...side);
    const one = side.map((value) => value / long);
    const axesOf = [met.n, one, [ny * one[2] - nz * one[1], nz * one[0] - nx * one[2], nx * one[1] - ny * one[0]]];
    const mu = i < 0 ? 0.62 : Math.sqrt(grip[i] * grip[j]);
    const points = fewer(met.points, met.n).map((point) => addPoint(i, j, point, axesOf, mu, old)).filter(Boolean);
    if (!points.length) return;
    if (!old) {
      const hit = Math.abs(slide(points[0].p * WIDE, i < 0 ? still : i * 3, j * 3));
      if (hit > 1.4) knocks.push({ body: j, force: hit, onFloor: i < 0 });
    }
    const contact = { i, j, axesOf, points };
    contacts.push(contact);
    seen.set(key, contact);
  }
  function collide() {
    contacts = [];
    crowd = 0;
    const seen = new Map();
    for (let j = 0; j < count; j += 1) {
      if (!isOn[j]) continue;
      add(seen, -1, j, ground(j));
      if (vessel) lean(seen, j);
      const [x, y, z] = [at[j * 3], at[j * 3 + 1], at[j * 3 + 2]];
      for (let i = 0; i < j; i += 1) {
        if (!isOn[i]) continue;
        const [far, off, up] = [at[i * 3] - x, at[i * 3 + 1] - y, at[i * 3 + 2] - z];
        if (far * far + off * off + up * up > reach * reach) continue;
        add(seen, i, j, meet(i, j));
      }
    }
    known = seen;
  }

  function solve(p, h, isSoft, soft) {
    const a = pairs[p * 2];
    const b = pairs[p * 2 + 1];
    const o = p * WIDE;
    const k = o + ROW;
    const l = k + ROW;
    const q = p * 3;
    const before = force[q];
    if (before > 0 || force[q + 1] || force[q + 2]) {
      const most = rub[p] * before;
      let one = force[q + 1] - rows[k + 15] * slide(k, a, b);
      let other = force[q + 2] - rows[l + 15] * slide(l, a, b);
      const size = one * one + other * other;
      if (size > most * most) {
        const less = most / Math.sqrt(size);
        one *= less;
        other *= less;
      }
      push(k, a, b, one - force[q + 1]);
      push(l, a, b, other - force[q + 2]);
      force[q + 1] = one;
      force[q + 2] = other;
    }
    const apart = gaps[p] + rows[o] * (moved[b] - moved[a]) + rows[o + 1] * (moved[b + 1] - moved[a + 1]) + rows[o + 2] * (moved[b + 2] - moved[a + 2])
      + rows[o + 3] * turned[b] + rows[o + 4] * turned[b + 1] + rows[o + 5] * turned[b + 2] - rows[o + 9] * turned[a] - rows[o + 10] * turned[a + 1] - rows[o + 11] * turned[a + 2];
    let bias = 0;
    let part = 1;
    let leak = 0;
    if (apart > 0) bias = apart / h;
    else if (isSoft && apart < -SLOP) {
      bias = Math.max(soft.rate * (apart + SLOP), -PUSH);
      part = soft.part;
      leak = soft.leak;
    }
    const press = Math.max(0, before - rows[o + 15] * part * (slide(o, a, b) + bias) - leak * before);
    if (press === before) return;
    force[q] = press;
    push(o, a, b, press - before);
  }

  function carry(h) {
    const { body, to, pull, lift, twist } = hold;
    const b = body * 3;
    const want = [0, 1, 2].map((c) => (to[c] - at[b + c] - moved[b + c]) * (c === 2 ? 14 : 11));
    const flat = Math.hypot(want[0], want[1]);
    const less = flat > hold.fastest ? hold.fastest / flat : 1;
    [want[0], want[1]] = [want[0] * less, want[1] * less];
    const next = [0, 1, 2].map((c) => hold.p[c] + want[c] - speed[b + c]);
    const size = Math.hypot(next[0], next[1]);
    const cut = size > pull * h ? (pull * h) / size : 1;
    next[0] *= cut;
    next[1] *= cut;
    next[2] = Math.max(-lift * h, Math.min(lift * h, next[2]));
    for (let c = 0; c < 3; c += 1) {
      speed[b + c] += next[c] - hold.p[c];
      hold.p[c] = next[c];
    }
    for (let c = 0; c < 3; c += 1) {
      const mass = 1 / inertia[body * 9 + c * 4];
      const goal = c === 2 ? (hold.yaw ?? 0) : 0;
      const value = Math.max(-twist * h, Math.min(twist * h, hold.w[c] + (goal - whirl[b + c]) * mass));
      const change = value - hold.w[c];
      hold.w[c] = value;
      for (let r = 0; r < 3; r += 1) whirl[b + r] += inertia[body * 9 + r * 3 + c] * change;
    }
  }

  function step() {
    knocks = [];
    if (isAsleep && !hold) return false;
    isAsleep = false;
    collide();
    const h = STEP / substeps;
    const omega = Math.PI * 2 * Math.min(STIFF, 0.25 / h);
    const a1 = 20 + h * omega;
    const a2 = h * omega * a1;
    const soft = { rate: omega / a1, part: a2 / (1 + a2), leak: 1 / (1 + a2) };
    moved.fill(0);
    turned.fill(0);
    if (hold) {
      hold.p.fill(0);
      hold.w.fill(0);
    }
    for (let round = 0; round < substeps; round += 1) {
      for (let i = 0; i < count; i += 1) {
        if (!isOn[i]) continue;
        for (let c = 0; c < 3; c += 1) speed[i * 3 + c] += field[c] * h;
      }
      for (let p = 0; p < crowd; p += 1) {
        if (!force[p * 3]) continue;
        for (let row = 0; row < 3; row += 1) push(p * WIDE + row * ROW, pairs[p * 2], pairs[p * 2 + 1], force[p * 3 + row]);
      }
      if (hold) {
        hold.p.fill(0);
        hold.w.fill(0);
        carry(h);
      }
      const isUp = round % 2;
      for (let k = 0; k < crowd; k += 1) solve(isUp ? k : crowd - 1 - k, h, true, soft);
      if (hold) carry(h);
      for (let k = 0; k < count * 3; k += 1) {
        moved[k] += speed[k] * h;
        turned[k] += whirl[k] * h;
      }
      for (let k = 0; k < crowd; k += 1) solve(isUp ? crowd - 1 - k : k, h, false, soft);
    }
    contacts.forEach(({ axesOf: [, one, other], points }) => points.forEach((point) => {
      const [press, x, y] = [force[point.p * 3], force[point.p * 3 + 1], force[point.p * 3 + 2]];
      point.press = press;
      point.f = [one[0] * x + other[0] * y, one[1] * x + other[1] * y, one[2] * x + other[2] * y];
    }));
    let fastest = 0;
    const isFading = !hold && liveliest < RESTLESS;
    const [slow, stiff] = isFading ? [0.93, 0.93] : [drag, 0.985];
    for (let i = 0; i < count; i += 1) {
      if (!isOn[i]) continue;
      const [b, q] = [i * 3, i * 4];
      for (let c = 0; c < 3; c += 1) at[b + c] += moved[b + c];
      const angle = Math.hypot(turned[b], turned[b + 1], turned[b + 2]);
      if (angle > 1e-9) {
        const s = Math.sin(angle / 2) / angle;
        const [ex, ey, ez, ew] = [turned[b] * s, turned[b + 1] * s, turned[b + 2] * s, Math.cos(angle / 2)];
        const [x, y, z, w] = [spin[q], spin[q + 1], spin[q + 2], spin[q + 3]];
        const next = [ew * x + ex * w + ey * z - ez * y, ew * y - ex * z + ey * w + ez * x, ew * z + ex * y - ey * x + ez * w, ew * w - ex * x - ey * y - ez * z];
        const long = Math.hypot(...next);
        for (let c = 0; c < 4; c += 1) spin[q + c] = next[c] / long;
        turn(i);
      }
      for (let c = 0; c < 3; c += 1) {
        speed[b + c] *= slow;
        whirl[b + c] *= stiff;
      }
      fastest = Math.max(fastest, speed[b] ** 2 + speed[b + 1] ** 2 + speed[b + 2] ** 2 + (whirl[b] ** 2 + whirl[b + 1] ** 2 + whirl[b + 2] ** 2) * 0.5);
      if (at[b + 2] < -30) isOn[i] = 0;
    }
    liveliest = fastest;
    calm = fastest < QUIET * QUIET && !hold ? calm + 1 : 0;
    if (calm > CALM) {
      isAsleep = true;
      speed.fill(0);
      whirl.fill(0);
    }
    return true;
  }

  return {
    at, spin, axes, speed, whirl, grip, isOn, field, put, step,
    get isAsleep() { return isAsleep; },
    get knocks() { return knocks; },
    add(position, quaternion, friction = 0.5) {
      const i = count;
      count += 1;
      put(i, position, quaternion);
      grip[i] = friction;
      isOn[i] = 1;
      isAsleep = false;
      calm = 0;
      return i;
    },
    wake() {
      isAsleep = false;
      calm = 0;
    },
    rest() {
      speed.fill(0);
      whirl.fill(0);
      known = new Map();
      hold = undefined;
      isAsleep = true;
    },
    hold(body, options) {
      hold = { body, pull: 900, lift: 160, twist: 260, fastest: 7, p: [0, 0, 0], w: [0, 0, 0], to: [...at.subarray(body * 3, body * 3 + 3)], ...options };
      isAsleep = false;
      calm = 0;
      return hold;
    },
    drop() { hold = undefined; },
  };
}
