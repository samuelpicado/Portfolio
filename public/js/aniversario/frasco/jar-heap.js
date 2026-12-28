import { createBowl, NOTE, RIM, wallAt } from './jar-bowl.js';
import { REST } from './jar-rest.js';

const STEP = 1 / 60;
const MOST = REST.length;
const NARROW = 1.3;
export const ABOVE = RIM + 2.5;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function createHeap(slots) {
  const bowl = createBowl(MOST);
  slots.forEach(({ pose }) => bowl.add(pose.slice(0, 3), pose.slice(3)));
  bowl.rest();
  const { at, spin, axes, speed, isOn, isFree, field } = bowl;
  const [lastAt, lastSpin] = [Float64Array.from(at), Float64Array.from(spin)];
  const plumb = [0, 0, -1];
  let late = 0;
  let held = -1;
  let hand;
  let isStirred = true;

  function mend(i) {
    const [x, y, z] = at.subarray(i * 3, i * 3 + 3);
    const isLost = !Number.isFinite(x + y + z) || z < -6 || (z < RIM && Math.hypot(x, y) > wallAt(z)[0] + 0.6) || (z > RIM && i !== held && Math.hypot(x, y) > 1.6);
    if (isLost) bowl.put(i, [0, 0, isFree[i] ? ABOVE : 2.4], [0, 0, 0, 1]);
  }

  return {
    slots,
    get isStill() { return bowl.isAsleep && held < 0 && !isStirred; },
    get isAsleep() { return bowl.isAsleep; },

    pull(x, y, z) {
      const size = Math.hypot(x, y, z) || 1;
      const change = Math.hypot(x - field[0], y - field[1], z - field[2]);
      const lean = Math.hypot(x / size - plumb[0], y / size - plumb[1], z / size - plumb[2]);
      if (bowl.isAsleep && lean < 0.05 && change < 5) return;
      [field[0], field[1], field[2]] = [x, y, z];
      if (!bowl.isAsleep) return;
      [plumb[0], plumb[1], plumb[2]] = [x / size, y / size, z / size];
      bowl.wake();
    },

    step(seconds, tell, most = 3) {
      if (bowl.isAsleep && held < 0) {
        late = 0;
        return;
      }
      late = Math.min(late + seconds, STEP * most);
      while (late >= STEP) {
        late -= STEP;
        lastAt.set(at);
        lastSpin.set(spin);
        bowl.step();
        slots.forEach((_, i) => {
          if (!isOn[i]) return;
          if (isFree[i] && i !== held && at[i * 3 + 2] < 3.1) isFree[i] = 0;
          mend(i);
        });
        if (bowl.knocks.length) tell?.(bowl.knocks);
      }
      isStirred = true;
      if (!bowl.isAsleep) return;
      lastAt.set(at);
      lastSpin.set(spin);
    },

    draw(setPlace) {
      const part = late / STEP;
      slots.forEach((_, i) => {
        if (!isOn[i]) return;
        const [p, q] = [i * 3, i * 4];
        const same = lastSpin[q] * spin[q] + lastSpin[q + 1] * spin[q + 1] + lastSpin[q + 2] * spin[q + 2] + lastSpin[q + 3] * spin[q + 3] < 0 ? -1 : 1;
        const [x, y, z] = [0, 1, 2].map((c) => lastAt[p + c] + (at[p + c] - lastAt[p + c]) * part);
        const turned = [0, 1, 2, 3].map((c) => lastSpin[q + c] * same + (spin[q + c] - lastSpin[q + c] * same) * part);
        const long = Math.hypot(...turned) || 1;
        setPlace(i, x, y, z, ...turned.map((value) => value / long));
      });
      isStirred = !bowl.isAsleep;
    },

    poses() {
      return slots.filter((_, i) => isOn[i]).map((slot) => {
        const i = slots.indexOf(slot);
        return { ...slot, pose: [...at.subarray(i * 3, i * 3 + 3), ...spin.subarray(i * 4, i * 4 + 4)] };
      });
    },
    poseOf: (i) => [...at.subarray(i * 3, i * 3 + 3), ...spin.subarray(i * 4, i * 4 + 4)],
    isIn: (i) => Boolean(isOn[i]),

    reach(origin, way, accepts = () => true) {
      let [found, near] = [-1, Infinity];
      slots.forEach((_, i) => {
        if (!isOn[i] || !accepts(i)) return;
        const o = i * 9;
        const from = [0, 1, 2].map((c) => origin[c] - at[i * 3 + c]);
        let [into, out] = [0, near];
        for (let c = 0; c < 3; c += 1) {
          const axis = axes.subarray(o + c * 3, o + c * 3 + 3);
          const start = from[0] * axis[0] + from[1] * axis[1] + from[2] * axis[2];
          const run = way[0] * axis[0] + way[1] * axis[1] + way[2] * axis[2];
          const size = NOTE[c] + 0.08;
          if (Math.abs(run) < 1e-9) {
            if (Math.abs(start) > size) return;
          } else {
            const [one, other] = [(-size - start) / run, (size - start) / run];
            into = Math.max(into, Math.min(one, other));
            out = Math.min(out, Math.max(one, other));
          }
        }
        if (into <= out && into < near) [found, near] = [i, into];
      });
      return { i: found, near };
    },

    topmost(accepts) {
      let [found, best] = [-1, -Infinity];
      slots.forEach((_, i) => {
        if (!isOn[i] || !accepts(i)) return;
        const score = at[i * 3 + 2] - Math.hypot(at[i * 3], at[i * 3 + 1]) * 0.5;
        if (score > best) [found, best] = [i, score];
      });
      return found;
    },

    grab(i, isFast = false) {
      held = i;
      isFree[i] = 1;
      bowl.wake();
      hand = bowl.hold(i, isFast ? { pull: 1500, lift: 900, twist: 420, fastest: 14 } : { pull: 1200, lift: 640, twist: 300, fastest: 11 });
      this.lead(...at.subarray(i * 3, i * 3 + 3));
    },
    lead(x, y, z) {
      if (held < 0) return;
      const now = at[held * 3 + 2];
      const up = clamp(z, -4.4, ABOVE + 1);
      const room = Math.max(0.05, now > 1.4 ? Math.min(1.05, wallAt(Math.max(now, up))[0] - NARROW) : wallAt(now)[0] - NARROW);
      const away = Math.hypot(x, y);
      const less = away > room ? room / away : 1;
      const isWaiting = up > 2 && now < 2 && Math.hypot(at[held * 3], at[held * 3 + 1]) > 1.25;
      hand.to = [x * less, y * less, isWaiting ? Math.min(up, 1.7) : up];
    },
    letGo() {
      if (held < 0) return;
      bowl.drop();
      held = -1;
      bowl.wake();
    },
    get held() { return held; },

    take(i) {
      if (held === i) this.letGo();
      isOn[i] = 0;
      bowl.wake();
      return [...at.subarray(i * 3, i * 3 + 3), ...spin.subarray(i * 4, i * 4 + 4)];
    },
    give(i, position, quaternion, fall = -6) {
      isOn[i] = 1;
      isFree[i] = 1;
      bowl.put(i, position, quaternion);
      speed[i * 3 + 2] = fall;
      lastAt.set(position, i * 3);
      lastSpin.set(quaternion, i * 4);
      bowl.wake();
    },
  };
}
