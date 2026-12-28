export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const smooth = (t) => t * t * (3 - 2 * t);
export const mix = (from, to, t) => from + (to - from) * t;
export const span = (value, from, to) => clamp((value - from) / (to - from));
export const mixTurn = (from, to, t) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
const hop = (t, high) => 4 * t * (1 - t) * high;
const TAU = Math.PI * 2;

const ACTS = [['plane', 'launch', 'spool'], ['boat', 'spool', 'plane'], ['zip', 'launch', 'spool'], ['plane', 'zip', 'launch']];
export function chooseActs(legs, zones, bridged, isDeep) {
  const used = [0, 0, 0, 0];
  return Array.from({ length: legs }, (_, leg) => {
    if (leg === legs - 1) return 'heart';
    if (!leg) return 'walk';
    if (bridged.has(leg)) return 'bridge';
    if (isDeep(leg)) return 'plane';
    const zone = zones[leg];
    const list = ACTS[zone];
    used[zone] += 1;
    return list[(used[zone] - 1) % list.length];
  });
}

export const SPOOL = { radius: 0.4, from: 0.33, to: 0.7 };
export const ZIP = { from: 0.24, to: 0.78, high: 2.35, low: 1.75, clear: 0.58, apart: 0.62, least: 2.75 };
export const LEVER = { at: 0.43, half: 0.86, lift: 0.25, thick: 0.035, lean: 0.23, hit: 0.4 };
export const leanOf = (tilt) => mix(-LEVER.lean, LEVER.lean, tilt);
const topOf = (ahead, tilt) => LEVER.lift + LEVER.thick / 2 / Math.cos(leanOf(tilt)) - Math.tan(leanOf(tilt)) * ahead + 0.02;
export const WAIST = 0.56;
export const PAPER = { from: 0.27, to: 0.74 };
export const POND = { from: 0.22, to: 0.75 };

const MEET = { soft: 0.06, ahead: 1.15 };

export const SPOTS = { him: [-0.62, 0.22], behind: [-1.04, 0.52], before: [0.78, 0.44] };

function carry(pose, spot, more = 0) {
  Object.assign(pose, { x: spot.x, y: spot.y + more, z: spot.z, turn: spot.turn });
}

function toward(pose, spot, t, high = 0) {
  Object.assign(pose, { x: mix(pose.x, spot.x, t), y: mix(pose.y, spot.y, t) + hop(t, high), z: mix(pose.z, spot.z, t), turn: mixTurn(pose.turn, spot.turn, t) });
}

function seatOn({ x, y, z, turn, pitch = 0, roll = 0 }, [side, up, ahead], back = 0) {
  const [a, b] = [side * Math.cos(roll) - up * Math.sin(roll), side * Math.sin(roll) + up * Math.cos(roll)];
  const [c, d] = [b * Math.cos(pitch) - ahead * Math.sin(pitch), b * Math.sin(pitch) + ahead * Math.cos(pitch)];
  return { x: x + a * Math.cos(turn) + d * Math.sin(turn), y: y + c, z: z - a * Math.sin(turn) + d * Math.cos(turn), turn: turn + back };
}

function follow({ along, p, long }, [ahead, aside], goal, part, t) {
  const foot = along((part - p) * long, 0);
  const [sin, cos] = [Math.sin(foot.turn), Math.cos(foot.turn)];
  const [gx, gz] = [goal.x - foot.x, goal.z - foot.z];
  const spot = along(mix(ahead, (part - p) * long + gx * sin + gz * cos, smooth(span(t, 0, 0.8))), mix(aside, gx * cos - gz * sin, smooth(span(t, 0.45, 1))));
  const close = smooth(span(t, 0.6, 1));
  return { x: mix(spot.x, goal.x, close), y: spot.y, z: mix(spot.z, goal.z, close), turn: mixTurn(spot.turn, goal.turn, close) };
}

const beside = ({ x, y, z, turn }, aside, ahead = 0) => ({ x: x + Math.cos(turn) * aside + Math.sin(turn) * ahead, y, z: z - Math.sin(turn) * aside + Math.cos(turn) * ahead, turn: turn - (Math.sign(aside) * Math.PI) / 2 });

function foldTogether(scene, kind, [from, to], aside) {
  const { him, her, ride, at, p, long, inner, home, spot: base } = scene;
  const spot = at(clamp(p, from, to));
  const opening = p < 0.5;
  const grown = opening ? smooth(span(p, 0.095, 0.13)) : 1 - smooth(span(p, to + 0.095, to + 0.13));
  const folded = opening ? span(p, 0.125, 0.205) : 1 - span(p, to + 0.045, to + 0.1);
  Object.assign(ride, { ...spot, kind, grown, folded, toss: opening ? 1 : 0.12, pitch: 0, roll: 0 });
  const near = beside(spot, aside * (kind === 'boat' ? 1 : -inner(spot)), opening ? -0.24 : -0.3);
  const busy = opening ? Math.min(span(p, 0.03, 0.115), 1 - smooth(span(p, 0.255, 0.27)))  : 1 - smooth(span(p, to + 0.112, 0.975));
  if (opening) carry(her, follow(scene, base, near, from, busy));
  else if (p > to - 0.03) carry(her, { x: mix(home[0], near.x, busy), y: spot.y, z: mix(home[1], near.z, busy), turn: mixTurn(Math.atan2(home[0] - near.x, home[1] - near.z), near.turn, smooth(span(busy, 0.8, 1))) });
  const stay = opening ? smooth(span(p, 0.09, 0.19)) : 1 - smooth(span(p, to + 0.1, to + 0.17));
  const side = kind === 'boat' ? -1 : inner(spot);
  const post = kind === 'boat' && opening ? { ...beside(spot, SPOTS.him[1], -1.52), turn: spot.turn } : beside(spot, side * 1.06, kind === 'boat' ? -0.5 : 0.15);
  carry(him, follow(scene, SPOTS.him, post, opening ? from : to, stay));
  Object.assign(him, { gait: 1 - stay, upright: 1, lance: stay, trail: Math.max(0, (p - clamp(p, from, to)) * long + 1.27) * (1 - smooth(span(p, to + 0.165, to + 0.21))) });
  const isWorking = opening ? smooth(span(p, 0.115, 0.13)) * (1 - smooth(span(p, 0.2, 0.21))) : smooth(span(p, to + 0.035, to + 0.05)) * (1 - smooth(span(p, to + 0.11, to + 0.13)));
  her.gait = 1 - isWorking;
  her.squat = isWorking * 1.25;
  her.bow = isWorking * 0.42;
  if (isWorking > 0) {
    const pat = Math.sin(p * 260);
    her.palms = [-1, 1].map((side) => [0.075 + Math.max(0, pat * side) * 0.05, 0.25 + Math.max(0, -pat * side) * 0.06, 0.25, 0.5, isWorking]);
  }
  return spot;
}

const board = (p, [on, seated], [off, down]) => Math.min(smooth(span(p, on, seated)), 1 - smooth(span(p, off, down)));

export const zipAt = (t) => mix(ZIP.high, ZIP.low, t) - Math.sin(t * Math.PI) * 0.34;

const MOVES = {
  walk() {},

  bridge({ her, along, p, spot: [back, aside] }) {
    const ahead = smooth(span(p, 0.1, 0.26)) * (1 - smooth(span(p, 0.8, 0.92)));
    carry(her, along(mix(back, 0.98, ahead), mix(aside, 0, ahead)));
    her.lean = ahead * 0.2;
    her.lay = ahead;
  },

  plane(scene) {
    const { him, her, ride, at, p } = scene;
    const { from, to } = PAPER;
    const spot = foldTogether(scene, 'plane', [from, to], 0.78);
    const flight = span(p, from, to);
    const isAloft = flight > 0 && flight < 1;
    const next = at(Math.min(to, clamp(p, from, to) + 0.03));
    const bend = Math.sin(next.turn - spot.turn);
    ride.y = spot.y + mix(0.014, 0.15, smooth(ride.folded)) + Math.sin(smooth(flight) * Math.PI) ** 0.8 * 2.05;
    ride.pitch = isAloft ? Math.cos(smooth(flight) * Math.PI) * -0.42 * Math.min(1, flight * 14, (1 - flight) * 14) : 0;
    ride.roll = bend * -2.2 * Math.sin(flight * Math.PI) + Math.sin(flight * TAU * 1.5) * 0.24 * Math.sin(flight * Math.PI);
    [[him, 0.15, [0.225, 0.268], [to + 0.016, to + 0.055]], [her, -0.4, [0.205, 0.25], [to + 0.003, to + 0.036]]].forEach(([own, ahead, on, off]) => {
      const seat = board(p, on, off);
      if (seat <= 0) return;
      toward(own, seatOn(ride, [0, 0.015, ahead]), seat, own === her && p > to ? 0.6 : 0.34);
      Object.assign(own, { gait: 1 - seat, sit: seat, pitch: ride.pitch * seat, roll: ride.roll * seat, air: seat < 1 ? Math.sin(seat * Math.PI) : 0 });
    });
    him.lance = Math.max(him.lance, him.sit ?? 0);
    him.upright = 1 - smooth(clamp(((him.sit ?? 0) - 0.3) / 0.6));
    her.cling = smooth(clamp(((her.sit ?? 0) - 0.7) / 0.3)) * smooth(clamp(((him.sit ?? 0) - 0.7) / 0.3));
  },

  boat(scene) {
    const { him, her, ride, p, time } = scene;
    const { from, to } = PAPER;
    const spot = foldTogether(scene, 'boat', [from, to], 1);
    const sail = Math.min(1, span(p, from, from + 0.05), 1 - span(p, to - 0.05, to));
    ride.y = spot.y + mix(0.014, 0.0, ride.folded) + Math.sin(time * 2.3) * 0.014 * ride.folded;
    ride.roll = (Math.sin(time * 1.9) * 0.06 + Math.sin(p * 46) * 0.05 * sail) * ride.folded;
    ride.pitch = Math.sin(time * 1.5) * 0.035 * ride.folded - Math.sin(p * 92) * 0.03 * sail;
    [[him, -0.56, 0, [0.225, 0.268], [to + 0.004, to + 0.045]], [her, 0.56, Math.PI, [0.205, 0.25], [to + 0.012, to + 0.05]]].forEach(([own, ahead, back, on, off]) => {
      const seat = board(p, on, off);
      if (seat <= 0) return;
      toward(own, seatOn(ride, [0, 0.17, ahead], back), seat, 0.4);
      const way = back ? -1 : 1;
      Object.assign(own, { gait: 1 - seat, sit: seat, pitch: ride.pitch * seat * way, roll: ride.roll * seat * way, air: seat < 1 ? Math.sin(seat * Math.PI) : 0 });
    });
    him.row = him.sit ?? 0;
    him.hoist = 1 - smooth(Math.min(span(p, from + 0.03, from + 0.09), 1 - span(p, to - 0.09, to - 0.03)));
    [him, her].forEach((own) => { own.deep = 0.15 * (own.sit ?? 0); });
    if (her.sit > 0.6) her.palms = [undefined, [0.31, 0.16 + Math.sin(time * 1.9) * 0.02, 0.06 + Math.sin(time * 1.3) * 0.03, 0.5, smooth(clamp((her.sit - 0.7) / 0.3))]];
  },

  launch(scene) {
    const { him, her, at, along, p, spot: base, inner, isFirst, isAhead, size } = scene;
    const { at: middle, hit } = LEVER;
    const pivot = at(middle);
    const [sin, cos] = [Math.sin(pivot.turn), Math.cos(pivot.turn)];
    const [back, front] = [LEVER.half * -0.84, LEVER.half * 0.82];
    const near = { x: pivot.x + sin * back, z: pivot.z + cos * back };
    const far = { x: pivot.x + sin * front, z: pivot.z + cos * front };
    const aboard = smooth(span(p, 0.14, 0.22));
    const leap = span(p, 0.28, hit);
    const tilt = smooth(span(p, hit - 0.008, hit + 0.025));
    const fly = span(p, hit + 0.005, 0.7);
    const goal = at(0.74);
    const land = { ...beside(goal, SPOTS.him[1]), turn: goal.turn };
    if (p < 0.8 && p > 0.12) {
      if (fly <= 0) {
        const own = follow(scene, SPOTS.him, { ...near, turn: pivot.turn }, middle, span(p, 0.12, 0.22));
        carry(him, { ...own, y: mix(own.y, pivot.y + topOf(back, tilt), aboard) + hop(aboard, 0.12) });
        him.gait = 1 - aboard;
        him.squat = aboard * smooth(span(p, 0.27, 0.36)) * (1 - tilt);
        him.slope = aboard * leanOf(tilt);
      } else {
        const back = smooth(span(p, 0.7, 0.8));
        const spin = smooth(fly) * TAU;
        const waist = WAIST * size;
        carry(him, { x: mix(mix(near.x, land.x, fly), him.x, back), z: mix(mix(near.z, land.z, fly), him.z, back), y: mix(mix(pivot.y + topOf(back, 1), land.y, fly) + hop(fly, 2.1), him.y, back), turn: mixTurn(pivot.turn, land.turn, fly) });
        Object.assign(him, { x: him.x - Math.sin(him.turn) * Math.sin(spin) * waist, y: him.y + (1 - Math.cos(spin)) * waist, z: him.z - Math.cos(him.turn) * Math.sin(spin) * waist, gait: back, pitch: spin, flip: spin, cheer: Math.sin(fly * Math.PI), air: clamp(Math.min(fly * 14, (1 - fly) * 14)) });
      }
      him.lance = aboard * (1 - smooth(span(p, 0.72, 0.8)));
      him.upright = 1 - smooth(span(p, 0.235, 0.278));
    }
    if (p > 0.02 && p < 0.72) {
      const run = isFirst ? span(p, 0.05, 0.2) : span(p, 0.02, 0.18);
      const reach = inner(pivot) * 0.62;
      const edge = { x: pivot.x + cos * reach + sin * 0.1, z: pivot.z - sin * reach + cos * 0.1 };
      if (leap <= 0) {
        carry(her, follow(scene, base, { ...edge, turn: pivot.turn }, middle, run));
        her.squat = smooth(span(p, 0.262, 0.28));
      } else {
        const off = smooth(isAhead ? span(p, 0.5, 0.62) : span(p, 0.56, 0.7));
        const own = along(...base);
        carry(her, { x: mix(mix(edge.x, far.x, leap), own.x, off), z: mix(mix(edge.z, far.z, leap), own.z, off), y: mix(mix(pivot.y, pivot.y + topOf(front, tilt), leap) + hop(leap, 1.25), own.y, off) + hop(off, 0.3), turn: mixTurn(pivot.turn, own.turn, off) });
        Object.assign(her, { gait: off, air: leap < 1 ? clamp(Math.min(leap * 12, (1 - leap) * 12)) : 0, cheer: Math.sin(leap * Math.PI) + (leap >= 1 ? 1 - off : 0), squat: Math.sin(span(p, hit, hit + 0.06) * Math.PI), slope: leap >= 1 ? leanOf(tilt) * (1 - off) : 0 });
      }
    }
    return tilt;
  },

  spool({ him, her, at, p, distance, spot: base }) {
    const { from, to, radius } = SPOOL;
    const here = at(clamp(p, from, to));
    const on = Math.min(smooth(span(p, from - 0.09, from)), 1 - smooth(span(p, to, to + 0.09)));
    if (on <= 0) return;
    const [sin, cos] = [Math.sin(here.turn), Math.cos(here.turn)];
    const lead = clamp((base[0] - SPOTS.behind[0]) / (SPOTS.before[0] - SPOTS.behind[0])) * 2 - 1;
    [[him, -0.27], [her, 0.27]].forEach(([own, aside], i) => {
      const wobble = (i ? 0.19 : -0.19) * lead + Math.sin(distance * 2.6 + i * 1.7) * 0.04;
      const spot = { x: here.x + cos * aside + sin * wobble, z: here.z - sin * aside + cos * wobble };
      own.x = mix(own.x, spot.x, on);
      own.z = mix(own.z, spot.z, on);
      own.y = mix(own.y, here.y + radius * 1.9 - 0.02, on) + hop(on, 0.3);
      own.turn = mixTurn(own.turn, here.turn, on);
      own.wide = on;
      own.air = on < 1 ? Math.sin(on * Math.PI) : 0;
      own.roll = Math.sin(distance * 2.1 + i * 2.2) * 0.1 * on;
    });
    him.lance = on;
  },

  zip(scene) {
    const { him, her, at, p, time, size, spot: base, isFirst } = scene;
    const { from, to, high } = ZIP;
    const [start, end] = [at(from), at(to)];
    const way = Math.atan2(end.x - start.x, end.z - start.z);
    const [sin, cos] = [Math.sin(way), Math.cos(way)];
    const edge = Math.min(0.3, ZIP.clear / Math.hypot(end.x - start.x, end.z - start.z));
    const [low, late] = [edge, 1 - edge];
    const on = (t) => ({ x: mix(start.x, end.x, t), z: mix(start.z, end.z, t), y: mix(start.y, end.y, t) });
    const foot = on(low);
    const turns = [[-0.02, -0.08], [0.21, 0.06]];
    [[him, SPOTS.him, ...turns[Number(isFirst)]], [her, base, ...turns[Number(!isFirst)]]].forEach(([own, spot, wait, delay], i) => {
      const [reach, lift] = [smooth(span(p, from - (wait > 0 ? 0.19 : 0.21) + wait, from - (wait > 0 ? 0.085 : 0.108) + wait)), smooth(span(p, from - (wait > 0 ? 0.072 : 0.11) + wait, from - 0.006 + wait))];
      const [slide, drop] = [span(p, from + wait, to + delay), smooth(span(p, to + delay, to + 0.08 + delay))];
      if (reach <= 0 || drop >= 1) return;
      const tall = (1.15 + i * 0.01) * size;
      if (!i) him.lance = smooth(span(reach, 0, 0.3)) * (1 - smooth(span(drop, 0.8, 1)));
      if (slide <= 0) {
        const own0 = follow(scene, spot, { ...foot, turn: way }, from, reach);
        carry(own, { ...own0, y: mix(own0.y, mix(start.y, end.y, low) + zipAt(low) - tall, lift) });
        Object.assign(own, { gait: 1 - reach, squat: smooth(span(reach, 0.6, 1)) * (1 - smooth(span(lift, 0, 0.2))), climb: Math.sin(lift * Math.PI), hang: lift });
      } else {
        const t = mix(low, late, slide);
        const line = on(t);
        const land = { x: own.x, y: own.y, z: own.z, turn: own.turn };
        const [gx, gz] = [land.x - line.x, land.z - line.z];
        const [ahead, aside] = [(gx * sin + gz * cos) * smooth(span(drop, 0.35, 1)), (gx * cos - gz * sin) * smooth(span(drop, 0, 0.72))];
        carry(own, { x: line.x + sin * ahead + cos * aside, z: line.z + cos * ahead - sin * aside, y: mix(line.y + zipAt(t) - tall, land.y, drop), turn: mixTurn(way, land.turn, drop) });
        Object.assign(own, { gait: drop, hang: 1 - drop, pitch: (-0.24 + Math.sin(time * 4 + i) * 0.05) * (1 - drop) * Math.sin(Math.min(1, slide * 1.4) * Math.PI * 0.5) * (1 - smooth(span(slide, 0.5, 0.86))) });
      }
    });
    const [one, other] = isFirst ? [her, him] : [him, her];
    const wait = smooth(span(p, to - 0.06, to)) * (1 - smooth(span(p, to + 0.08, to + 0.15)));
    if (wait > 0 && other.hang !== undefined) {
      const tip = on(late);
      const [next, far] = [at(Math.min(1, to + 0.12)), [one.x - tip.x, one.z - tip.z]];
      const side = Math.sign((next.x - tip.x) * cos - (next.z - tip.z) * sin) || 1;
      const [ahead, aside] = [far[0] * sin + far[1] * cos, far[0] * cos - far[1] * sin];
      const need = Math.max(0, ZIP.apart * size - aside * side) * wait * (1 - smooth(clamp((ahead - 0.5) / 0.4)));
      one.x += cos * side * need;
      one.z -= sin * side * need;
    }
    him.hook = him.hang ?? 0;
    him.upright = 1;
  },

  heart({ her, along, p, long }) {
    const [back, front] = [1 - p, p + MEET.ahead / long];
    const near = Math.max(0, MEET.soft - Math.abs(back - front)) / MEET.soft;
    const goal = Math.max(back, front) + near * near * MEET.soft * 0.25;
    const here = along((goal - p) * long, SPOTS.before[1] + 0.3 * (1 - smooth(span(p, 0, 0.12))));
    carry(her, { ...here, turn: here.turn + Math.PI * (1 - smooth(span(back - front, MEET.soft, -MEET.soft))) });
  },
};

const foley = (at, ...list) => [at, { kind: 'foley', list }];
const say = (at, who, name, level = 1) => [at, { kind: 'say', who, name, level }];
const FOLDING = [
  foley(0.1, ['paper-slide', { level: 0.7 }]), foley(0.13, ['paper-fold', { level: 0.7 }]), foley(0.152, ['paper-fold', { level: 0.8, rate: 1.1 }]), foley(0.176, ['paper-fold', { level: 0.8, rate: 1.22 }]),
  foley(0.198, ['paper-flap', { level: 0.6 }]), say(0.2, 1, 'ah', 0.7),
];
const UNFOLDING = [foley(PAPER.to + 0.048, ['paper-fold', { level: 0.6 }]), foley(PAPER.to + 0.072, ['paper-flap', { level: 0.6 }]), foley(PAPER.to + 0.1, ['paper-slide', { level: 0.6, rate: 1.2 }])];
export const CUES = {
  bridge: [foley(0.12, ['cloth', { level: 0.5 }]), say(0.2, 1, 'duda', 0.8), say(0.87, 1, 'ah')],
  plane: [...FOLDING, foley(0.236, ['cloth', { level: 0.5 }]), foley(0.262, ['whoosh', { level: 0.8 }]), say(0.31, 1, 'ah'), say(0.36, 0, 'risa', 0.8), say(0.52, 1, 'canto', 0.6), ...UNFOLDING],
  boat: [...FOLDING, foley(0.265, ['splash', { level: 0.34, rate: 1.24 }], ['wood-creak', { level: 0.3, late: 0.1 }]), say(0.4, 0, 'canto', 0.6), say(0.58, 1, 'risa', 0.7), foley(PAPER.to + 0.02, ['splash', { level: 0.2, rate: 1.5 }]), ...UNFOLDING],
  launch: [
    foley(0.19, ['wood-knock', { level: 0.4 }]), foley(0.275, ['cloth', { level: 0.6 }]), say(0.3, 1, 'risa', 0.8), foley(0.4, ['twang', { level: 1 }], ['cloth', { level: 0.5 }]), foley(0.412, ['whoosh', { level: 0.9 }]),
    say(0.43, 0, 'uy'), foley(0.58, ['whoosh', { level: 0.4, rate: 1.2 }]), say(0.76, 0, 'mareo', 0.9), say(0.9, 1, 'risa', 0.7),
  ],
  spool: [foley(0.19, ['cloth', { level: 0.5 }]), foley(SPOOL.from, ['wood-low', { level: 0.5, rate: 1.4 }]), say(0.34, 1, 'oh', 0.8), say(0.55, 0, 'duda', 0.7), foley(SPOOL.to + 0.03, ['wood-knock', { level: 0.5, rate: 0.7 }]), say(0.9, 1, 'risa', 0.7)],
  zip: [foley(0.15, ['cloth', { level: 0.6 }], ['wood-knock', { level: 0.3 }]), foley(0.2, ['cloth', { level: 0.6 }]), foley(0.242, ['line', { level: 0.9 }], ['whoosh', { level: 0.5, late: 0.1 }]), say(0.3, 1, 'ah'), say(0.36, 0, 'ah'), foley(0.79, ['needle', { level: 0.7, rate: 0.8 }])],
  heart: [foley(0.2, ['yarn', { level: 0.7 }]), foley(0.5, ['yarn', { level: 0.7, rate: 1.12 }]), foley(0.8, ['yarn', { level: 0.7, rate: 1.26 }]), say(0.95, 0, 'risa', 0.8), say(0.97, 1, 'risa', 0.8)],
};

export const playAct = (name, scene) => MOVES[name](scene);
