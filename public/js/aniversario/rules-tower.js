export const [LONG, WIDE, HIGH] = [3, 1, 0.6];
export const HALF = [LONG / 2, WIDE / 2 - 0.01, HIGH / 2];
export const FLOORS = 18;
export const SEATS = [-1, 0, 1];
const TURNED = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
const LOOSE = 0.55;

export const poseOf = (floor, seat) => ({ at: floor % 2 ? [seat, 0, HIGH * (floor + 0.5)] : [0, seat, HIGH * (floor + 0.5)], turn: floor % 2 ? TURNED : [0, 0, 0, 1] });
export const frictionOf = () => (Math.random() < LOOSE ? 0.08 + Math.random() * 0.08 : 0.3 + Math.random() * 0.2);
export function begin() {
  let block = -1;
  return Array.from({ length: FLOORS }, () => SEATS.map(() => {
    block += 1;
    return block;
  }));
}

const isFull = (floor) => floor.every((block) => block >= 0);
export const topFull = (floors) => floors.length - (isFull(floors.at(-1)) ? 1 : 2);
export const ables = (floors) => floors.slice(0, topFull(floors)).flatMap((floor, level) => floor.flatMap((block, i) => (block < 0 ? [] : [{ block, level, seat: SEATS[i] }])));
export const freeSeats = (floors) => (isFull(floors.at(-1)) ? SEATS.map((seat) => ({ level: floors.length, seat })) : floors.at(-1).flatMap((block, i) => (block < 0 ? [{ level: floors.length - 1, seat: SEATS[i] }] : [])));

export const take = (floors, block) => floors.map((floor) => floor.map((some) => (some === block ? -1 : some)));
export function put(floors, block, { level, seat }) {
  const next = floors.map((floor) => [...floor]);
  next[level] ??= [-1, -1, -1];
  next[level][seat + 1] = block;
  return next;
}

export function safety(floors, at, without = -1) {
  let least = Infinity;
  let [x, y, weight] = [0, 0, 0];
  const left = floors.map((floor) => floor.filter((block) => block >= 0 && block !== without));
  for (let level = floors.length - 1; level > 0; level -= 1) {
    left[level].forEach((block) => {
      x += at[block * 3];
      y += at[block * 3 + 1];
      weight += 1;
    });
    if (!left[level].length || !left[level - 1].length) return -1;
    const [upper, lower] = [left[level], left[level - 1]];
    const isTurned = level % 2;
    const reach = (list, axis, center) => {
      const all = list.map((block) => at[block * 3 + axis]);
      return Math.min(center - Math.min(...all) + WIDE / 2, Math.max(...all) + WIDE / 2 - center);
    };
    least = Math.min(least, reach(upper, isTurned ? 0 : 1, isTurned ? x / weight : y / weight), reach(lower, isTurned ? 1 : 0, isTurned ? y / weight : x / weight));
  }
  return least;
}

export function restOf(floors, at, spin, { level, seat }) {
  const base = floors[level - 1];
  const center = [0, 1, 2].map((axis) => base.reduce((sum, block) => sum + at[block * 3 + axis], 0) / base.length);
  let [cos, sin] = [0, 0];
  base.forEach((block) => {
    const [x, y, z, w] = [0, 1, 2, 3].map((k) => spin[block * 4 + k]);
    const angle = Math.atan2(2 * (x * y + z * w), 1 - 2 * (y * y + z * z)) * 2;
    cos += Math.cos(angle);
    sin += Math.sin(angle);
  });
  let along = Math.atan2(sin, cos) / 2;
  const goal = (level - 1) % 2 ? Math.PI / 2 : 0;
  along += Math.round((goal - along) / Math.PI) * Math.PI;
  const yaw = along + (level % 2 ? 1 : -1) * (Math.PI / 2);
  const top = Math.max(...base.map((block) => at[block * 3 + 2]));
  return {
    at: [center[0] + Math.cos(along) * seat * WIDE, center[1] + Math.sin(along) * seat * WIDE, top + HIGH],
    turn: [0, 0, Math.sin(yaw / 2), Math.cos(yaw / 2)],
  };
}

export const PACE = { easy: 5, normal: 3.6, hard: 2.8 };
export function choose(floors, { at, grip }, level, refused = new Set()) {
  const all = ables(floors).filter(({ block }) => !refused.has(block)).map((one) => ({ ...one, safe: safety(floors, at, one.block), rub: grip[one.block] })).filter(({ level: floor }) => floors[floor].filter((block) => block >= 0).length > 1);
  const fine = all.filter(({ safe }) => safe > { easy: 0.1, normal: 0.24, hard: 0.3 }[level]);
  if (!fine.length) return all.sort((one, other) => other.safe - one.safe)[0];
  if (level === 'easy') return fine[Math.floor(Math.random() * fine.length)];
  const worth = ({ safe, rub, level: floor }) => Math.min(safe, 0.5) * 2 - rub * (level === 'hard' ? 3 : 1.6) - Math.max(0, floor - floors.length + 6) * 0.16 + Math.random() * (level === 'hard' ? 0.1 : 0.5);
  return fine.map((one) => [worth(one), one]).sort((one, other) => other[0] - one[0])[0][1];
}
