const CELL = 1.6;

const BODIES = {
  ball: [[0, 0, 0, 0, 0.06, 0, 0.16], [0.04, 0.02, 0, 0, 0.42, 0.16, 1.17]],
  pine: [[0, 0, 0, 0, 0.43, 0, 0.6], [0, 0, 0, 0, 0.32, 0.6, 1], [0, 0, 0, 0, 0.17, 1, 1.42]],
  bush: [[0, 0, 0, 0, 0.49, 0, 0.6]],
  tall: [[0, 0.1, 0.32, 0.51, 0, 0, 0.14], [0, 0.04, 0.27, 0.31, 0, 0.14, 0.6], [0, 0, 0.37, 0.34, 0, 0.6, 1], [0, 0, 0.19, 0.39, 0, 1, 1.27]],
  wide: [[0, 0.24, 0.42, 0.51, 0, 0, 0.14], [0, 0.08, 0.42, 0.35, 0, 0.14, 0.34], [0, 0.02, 0.52, 0.38, 0, 0.34, 0.62], [0, 0.01, 0.55, 0.26, 0, 0.62, 1.02]],
  shop: [[0, 0.18, 0.36, 0.46, 0, 0, 0.14], [0, 0.1, 0.37, 0.38, 0, 0.14, 0.6], [0, 0.02, 0.4, 0.34, 0, 0.6, 1.01]],
  lamp: [[0, 0, 0, 0, 0.09, 0, 0.6], [0, 0, 0, 0, 0.12, 0.6, 1.37]],
  hut: [[0, 0.04, 0.36, 0.34, 0, 0, 0.14], [0, 0.03, 0.31, 0.3, 0, 0.14, 0.6], [0, 0, 0.36, 0.34, 0, 0.6, 1.24]],
  parasol: [[0.25, 0.12, 0.33, 0.37, 0, 0, 0.14], [0.1, 0.23, 0.09, 0.24, 0, 0.14, 0.34], [0.01, 0, 0, 0, 0.05, 0, 0.6], [-0.1, 0, 0, 0, 0.53, 0.58, 1.21]],
  palm: [[0.02, 0, 0, 0, 0.11, 0, 0.6], [0.12, 0, 0, 0, 0.74, 0.58, 1.11]],
  shell: [[0, 0, 0.47, 0.115, 0, 0, 0.66]],
  starfish: [[0, 0, 0, 0, 0.68, 0, 0.27]],
  bucket: [[0, 0.02, 0, 0, 0.42, 0, 0.72], [0.06, 0, 0.3, 0.12, 0, 0.72, 1.22]],
  pencil: [[0, 0, 0, 0, 0.165, 0, 1.73]],
  crayon: [[0, 0, 0, 0, 0.19, 0, 1.15]],
  curl: [[0, 0, 0, 0, 0.17, 0, 0.14], [0.03, 0.05, 0, 0, 0.43, 0.14, 0.62], [0, 0.02, 0, 0, 0.31, 0.62, 1.23]],
  books: [[0, 0.02, 0.32, 0.29, 0, 0, 0.52]],
  eraser: [[0.13, 0, 0.57, 0.25, 0, 0, 0.14], [0, 0, 0.44, 0.25, 0, 0.14, 0.41]],
  clip: [[0.02, -0.04, 0.23, 0.08, 0, 0, 0.32], [-0.04, -0.17, 0.29, 0.13, 0, 0.32, 1.08]],
  pin: [[-0.08, 0, 0.27, 0.25, 0, 0, 0.84]],
  lantern: [[0, 0, 0, 0, 0.12, 0, 0.14], [0.12, 0, 0.25, 0.03, 0, 0.14, 0.62], [0.26, 0, 0.08, 0, 0.22, 0.6, 1.42]],
  candle: [[0.08, 0, 0.1, 0, 0.42, 0, 0.34], [0, 0, 0, 0, 0.34, 0.3, 0.6], [0, 0, 0, 0, 0.1, 0.6, 0.87]],
  mailbox: [[0, 0, 0, 0, 0.1, 0, 0.34], [0, 0.02, 0.12, 0.18, 0, 0.3, 0.76]],
  bench: [[0.05, 0, 0.46, 0.21, 0, 0, 0.14], [0, -0.01, 0.38, 0.2, 0, 0.14, 0.51]],
  castle: [[0, 0, 0.36, 0.36, 0, 0, 0.6], [0.06, 0, 0.13, 0.05, 0, 0.6, 0.77]],
  sharpener: [[0.16, 0.08, 0.44, 0.28, 0, 0, 0.14], [0.08, 0.06, 0.37, 0.28, 0, 0.14, 0.5]],
  toadstool: [[0.04, 0.1, 0.38, 0.21, 0, 0, 0.32], [0.05, 0, 0, 0, 0.38, 0.3, 0.77]],
  tuft: [[-0.01, -0.01, 0, 0, 0.14, 0, 0.25]],
  flower: [[0.02, 0.03, 0, 0, 0.14, 0, 0.24]],
  pebbles: [[0.03, 0.03, 0, 0, 0.1, 0, 0.06]],
  scrap: [[0.01, 0.04, 0.18, 0.11, 0, 0, 0.14]],
  notions: [[0.07, 0.03, 0.19, 0.11, 0, 0, 0.05]],
  mushroom: [[0.02, 0.02, 0, 0, 0.12, 0, 0.16]],
  reed: [[0.01, 0.02, 0, 0, 0.2, 0, 0.65]],
  lily: [[0.07, 0.03, 0, 0, 0.2, 0, 0.08]],
  crossing: [[0, 0, 0.35, 0.94, 0, 0, 0.38]],
  wheel: [[-0.05, 0.13, 0.92, 0.58, 0, 0, 0.14], [0, 0.26, 1.04, 0.52, 0, 0.14, 0.8], [0, 0, 1.36, 0.29, 0, 0.4, 2.8], [0, 0, 0.82, 0.18, 0, 2.8, 3.12]],
  mill: [[0.05, 0.05, 0.75, 0.64, 0, 0, 0.42], [0, 0.03, 1.04, 0.6, 0, 0.42, 2.56]],
  lighthouse: [[0, 0, 0, 0, 0.72, 0, 0.42], [0, 0, 0, 0, 0.45, 0.42, 2.58]],
  balloon: [[0.29, -0.1, 0.13, 0.16, 0, 0, 0.8], [0, 0, 0, 0, 0.42, 0.6, 1.3], [0, 0, 0, 0, 0.62, 1.2, 1.9], [0, 0, 0, 0, 0.82, 1.8, 3.42]],
  clock: [[0, 0, 0, 0, 0.64, 0, 0.14], [0, 0, 0.35, 0.37, 0, 0.14, 2.66]],
  inkwell: [[0.18, 0, 1.28, 1.08, 0, 0, 0.13], [0, 0, 0, 0, 0.67, 0.13, 1.3], [0.35, 0.02, 0.41, 0.05, 0, 1.3, 2.56]],
  compass: [[0, 0, 0, 0, 1.1, 0, 1.98]],
  library: [[0, 0.06, 0.8, 0.68, 0, 0, 2.2]],
  moon: [[0, 0, 0, 0, 0.64, 0.74, 2], [0.1, 0, 0.96, 0.46, 0, 1.9, 3.1], [0, 0, 0, 0, 0.05, 3, 8]],
  telescope: [[0, 0, 0, 0, 0.64, 0, 0.14], [0, 0, 0, 0, 0.74, 0.14, 1.86]],
  whale: [[0, 0, 0, 0, 1.72, 0, 0.24], [0, 0, 0, 0, 1.24, 0.2, 1.1], [0, 0, 0, 0, 0.9, 1.1, 2.2]],
  cloud: [[0, 0.05, 1.4, 0.36, 0, -0.3, 0.98], [-0.2, 0, 0.18, 0, 0.04, 0.5, 7.6]],
  star: [[0, 0, 0, 0, 0.46, -0.02, 0.4], [0, 0, 0, 0, 0.03, 0.4, 7.5]],
  gull: [[0, 0, 0, 0, 0.62, -0.56, 0.6]],
  dart: [[0, 0, 0, 0, 0.58, -0.58, 0.62]],
  kite: [[0.09, 0, 0.14, 0.08, 0.04, 0, 0.6], [0.26, 0, 0.2, 0.2, 0.14, 0.6, 1.5], [0.52, 0, 0.44, 0.4, 0.3, 1.5, 3.05]],
  boat: [[0, 0, 0.44, 0.16, 0, 0, 0.5]],
  yarn: [[0, 0, 0, 0, 1.24, 0, 3.85], [1.27, 0.49, 1.96, 1.18, 0, 0, 0.3]],
  scissors: [[0, 0, 0.45, 0.1, 0, 0, 1.5], [0, 0, 1.14, 0.17, 0, 1.5, 4.19]],
  tape: [[2.54, 0, 3.01, 0.33, 0, 0, 0.6], [0.04, 0, 1.32, 0.31, 0, 0.6, 2.6]],
  cushion: [[0, 0, 0, 0, 1.45, 0, 2.39]],
  tin: [[0.35, 0.16, 2.47, 1.46, 0, 0, 0.32], [0.53, 0, 1.84, 1.34, 0, 0.32, 2.02]],
  cloth: [[-0.07, 0.01, 1.61, 1.08, 0, 0, 1.81]],
  spools: [[0.12, 0.2, 2.2, 1.04, 0, 0, 1.5], [0.74, 0.14, 1.58, 0.98, 0, 1.5, 3.64]],
};

const isNear = (a, b, far) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z) < far * far;
const spread = ({ hx, hz, r, cos, sin }, x, z) => Math.abs(x * cos - z * sin) * hx + Math.abs(x * sin + z * cos) * hz + r;

export const edgeOf = (list, x, z) => Math.max(...list.map((one) => one.x * x + one.z * z + spread(one, x, z)));

export function gapOf(a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const far = Math.sqrt(dx * dx + dz * dz);
  if (far > a.reach + b.reach + 0.4) return far - a.reach - b.reach;
  let most = far > 1e-6 && !(a.hx || a.hz || b.hx || b.hz) ? far - a.r - b.r : -Infinity;
  const along = (x, z) => { most = Math.max(most, Math.abs(dx * x + dz * z) - spread(a, x, z) - spread(b, x, z)); };
  const face = (own, other) => {
    if (!own.hx && !own.hz) return;
    along(own.cos, -own.sin);
    along(own.sin, own.cos);
    if (other.hx || other.hz) return;
    const u = other.x - own.x;
    const v = other.z - own.z;
    const p = Math.max(0, Math.abs(u * own.cos - v * own.sin) - own.hx);
    const q = Math.max(0, Math.abs(u * own.sin + v * own.cos) - own.hz);
    if (p || q) most = Math.max(most, Math.sqrt(p * p + q * q) - own.r - other.r);
  };
  face(a, b);
  face(b, a);
  return most;
}

export function solid(x, z, { hx = 0, hz = 0, r = 0, turn = 0, low = 0, high = 1, own, what = 'fixed' }) {
  return { x, z, hx, hz, r, cos: Math.cos(turn), sin: Math.sin(turn), low, high, reach: Math.hypot(hx, hz) + r, own, what };
}

export function pushOut({ x, z, hx, hz, r, cos, sin, low, high }, spot, pad) {
  if (spot.y < low - pad || spot.y > high + pad) return;
  const [dx, dz] = [spot.x - x, spot.z - z];
  const [u, v] = [dx * cos - dz * sin, dx * sin + dz * cos];
  const [a, b] = [Math.abs(u) - hx, Math.abs(v) - hz];
  const [p, q] = [Math.max(0, a), Math.max(0, b)];
  const far = Math.hypot(p, q);
  const need = pad + r - (far || Math.max(a, b));
  if (need <= 0) return;
  if (high + pad - spot.y < need) {
    spot.y = high + pad;
    return;
  }
  const [along, across] = far ? [(p / far) * Math.sign(u), (q / far) * Math.sign(v)] : a > b ? [Math.sign(u) || 1, 0] : [0, Math.sign(v) || 1];
  spot.x += (along * cos + across * sin) * need;
  spot.z += (across * cos - along * sin) * need;
}

export function bodyOf(kind, { x, y = 0, z, turn = 0, size = 1 }, own, what = 'thing') {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return BODIES[kind].map(([dx, dz, hx, hz, r, low, high]) => solid(x + (dx * cos + dz * sin) * size, z + (dz * cos - dx * sin) * size, {
    hx: hx * size, hz: hz * size, r: r * size, turn, low: y + low * size, high: y + high * size, own, what,
  }));
}

export function createRoom() {
  const cells = new Map();
  const around = ({ x, z, reach }, more, see) => {
    const wide = reach + more;
    const [right, near] = [Math.floor((x + wide) / CELL), Math.floor((z + wide) / CELL)];
    for (let i = Math.floor((x - wide) / CELL); i <= right; i += 1) {
      for (let k = Math.floor((z - wide) / CELL); k <= near; k += 1) if (see(i * 4096 + k)) return true;
    }
    return false;
  };
  const hits = (one, { gap = 0.03, skip } = {}) => around(one, gap, (key) => cells.get(key)?.some((other) => (
    other.low < one.high && other.high > one.low && !skip?.(other) && isNear(one, other, other.reach + one.reach + gap) && gapOf(one, other) < gap
  )));

  return {
    take(list) {
      list.forEach((one) => around(one, 0, (key) => {
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(one);
        return false;
      }));
    },
    near(x, z, r, isWanted) {
      const found = new Set();
      const one = solid(x, z, { r });
      around(one, 0, (key) => {
        cells.get(key)?.forEach((other) => { if (isWanted(other) && Math.hypot(other.x - x, other.z - z) < other.reach + r) found.add(other); });
        return false;
      });
      return [...found];
    },
    isFree: (list, options) => !list.some((one) => hits(one, options)),
    topAt(x, z, r, skip) {
      let top = 0;
      const one = solid(x, z, { r, high: 9 });
      around(one, 0, (key) => {
        cells.get(key)?.forEach((other) => { if (other.high > top && !skip?.(other) && gapOf(one, other) < 0) top = other.high; });
        return false;
      });
      return top;
    },
  };
}
