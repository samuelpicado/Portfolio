export const PIT = 0.74;
export const DEEP = 0.46;
export const LONG = 1.472;
export const STONE = 0.21;
export const FLAT = 0.74;

const ROUNDS = 90;
const CALM = 24;
const MOST = PIT - 0.06;
const STEPS = 72;

export const floorAt = (away) => (away >= PIT ? 0 : -DEEP * Math.sqrt(1 - (away / PIT) ** 3.8));

const LIFT = Array.from({ length: STEPS + 2 }, (_, i) => {
  const away = (i / STEPS) * MOST;
  let low = -DEEP;
  for (let k = -24; k <= 24; k += 1) {
    const t = k / 24;
    low = Math.max(low, floorAt(Math.abs(away + t * STONE)) + STONE * FLAT * Math.sqrt(1 - t * t));
  }
  return low;
});

function push(stone, long) {
  const middle = Math.max(-long, Math.min(long, stone.y));
  const [x, y] = [stone.x, stone.y - middle];
  const away = Math.hypot(x, y);
  const held = Math.min(away, MOST);
  const at = (held / MOST) * STEPS;
  const i = Math.floor(at);
  const low = LIFT[i] + (LIFT[i + 1] - LIFT[i]) * (at - i);
  let next = held;
  if (stone.z < low) {
    const slope = ((LIFT[i + 1] - LIFT[i]) * STEPS) / MOST;
    const share = (low - stone.z) / (1 + slope * slope);
    stone.z += share;
    next = Math.max(0, held - share * slope);
  }
  if (next === away || !away) return;
  stone.x = (x / away) * next;
  stone.y = middle + (y / away) * next;
}

export function settle(stones, long = 0) {
  for (let round = 0; round < ROUNDS + CALM; round += 1) {
    const pull = round < ROUNDS ? 0.016 * (1 - round / ROUNDS) + 0.001 : 0;
    stones.forEach((stone) => { stone.z -= pull; });
    for (let i = 1; i < stones.length; i += 1) {
      for (let k = 0; k < i; k += 1) {
        const [one, other] = [stones[i], stones[k]];
        let [x, y, z] = [one.x - other.x, one.y - other.y, (one.z - other.z) / FLAT];
        const far = Math.hypot(x, y, z);
        if (far >= STONE * 2) continue;
        if (far < 1e-4) [x, y, z] = [Math.cos(i * 2.4), Math.sin(i * 2.4), 0.4];
        const share = (STONE * 2 - far) / (Math.hypot(x, y, z) * 2);
        one.x += x * share;
        one.y += y * share;
        one.z += z * share * FLAT;
        other.x -= x * share;
        other.y -= y * share;
        other.z -= z * share * FLAT;
      }
    }
    stones.forEach((stone) => push(stone, long));
  }
  return stones;
}

export function entry(many, long = 0) {
  const along = long ? ((((many * 0.618) % 1) * 2 - 1) * (long + 0.2)) : 0;
  const away = long ? 0.24 : many ? 0.26 : 0;
  const angle = many * 2.4;
  return { x: Math.cos(angle) * away, y: along + Math.sin(angle) * away * (long ? 0.3 : 1), z: 0.1 + Math.floor(many / (long ? 18 : 6)) * 0.24 };
}
