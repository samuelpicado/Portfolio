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

export const SPOOL = { radius: 0.4, from: 0.27, to: 0.75 };
export const ZIP = { from: 0.24, to: 0.78, high: 2.35, low: 1.75 };
export const LEVER = { at: 0.43, half: 0.86, lift: 0.2, hit: 0.4 };
export const POND = { from: 0.22, to: 0.79 };

export const SPOTS = { him: [-0.62, 0.17], her: [-1.02, 0.47] };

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

const beside = ({ x, y, z, turn }, aside, ahead = 0) => ({ x: x + Math.cos(turn) * aside + Math.sin(turn) * ahead, y, z: z - Math.sin(turn) * aside + Math.cos(turn) * ahead, turn: turn - Math.PI / 2 });

function foldTogether({ her, ride, at, p }, kind, [from, to], aside) {
  const spot = at(clamp(p, from, to));
  const opening = p < 0.5;
  const grown = opening ? smooth(span(p, 0.095, 0.13)) : 1 - smooth(span(p, to + 0.095, to + 0.13));
  const folded = opening ? span(p, 0.125, 0.205) : 1 - span(p, to + 0.045, to + 0.1);
  Object.assign(ride, { ...spot, kind, grown, folded, pitch: 0, roll: 0 });
  const near = beside(spot, aside, opening ? 0.1 : -0.1);
  const busy = opening ? Math.min(smooth(span(p, 0.075, 0.125)), 1 - smooth(span(p, 0.2, 0.21))) : Math.min(smooth(span(p, to + 0.02, to + 0.045)), 1 - smooth(span(p, to + 0.115, to + 0.165)));
  toward(her, near, busy);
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

  bridge({ her, along, p }) {
    const ahead = smooth(span(p, 0.1, 0.26)) * (1 - smooth(span(p, 0.8, 0.92)));
    const [back, aside] = SPOTS.her;
    carry(her, along(mix(back, 0.98, ahead), mix(aside, 0, ahead)));
    her.lean = ahead * 0.2;
    her.lay = ahead;
  },

  plane(scene) {
    const { him, her, ride, at, p } = scene;
    const [from, to] = [0.27, 0.78];
    const spot = foldTogether(scene, 'plane', [from, to], 0.78);
    const flight = span(p, from, to);
    const isAloft = flight > 0 && flight < 1;
    const next = at(Math.min(to, clamp(p, from, to) + 0.03));
    const bend = Math.sin(next.turn - spot.turn);
    ride.y = spot.y + mix(0.014, 0.15, smooth(ride.folded)) + Math.sin(smooth(flight) * Math.PI) ** 0.8 * 2.05;
    ride.pitch = isAloft ? Math.cos(smooth(flight) * Math.PI) * -0.42 * Math.min(1, flight * 14, (1 - flight) * 14) : 0;
    ride.roll = bend * -2.2 * Math.sin(flight * Math.PI) + Math.sin(flight * TAU * 1.5) * 0.24 * Math.sin(flight * Math.PI);
    [[him, 0.02, [0.225, 0.268], [to + 0.004, to + 0.045]], [her, -0.36, [0.205, 0.25], [to + 0.012, to + 0.05]]].forEach(([own, ahead, on, off]) => {
      const seat = board(p, on, off);
      if (seat <= 0) return;
      toward(own, seatOn(ride, [0, 0.015, ahead]), seat, 0.34);
      Object.assign(own, { gait: 1 - seat, sit: seat, pitch: ride.pitch * seat, roll: ride.roll * seat, air: seat < 1 ? Math.sin(seat * Math.PI) : 0 });
    });
    him.lance = him.sit ?? 0;
    her.cling = smooth(clamp(((her.sit ?? 0) - 0.7) / 0.3)) * smooth(clamp(((him.sit ?? 0) - 0.7) / 0.3));
  },

  boat(scene) {
    const { him, her, ride, p, time } = scene;
    const [from, to] = [0.27, 0.78];
    const spot = foldTogether(scene, 'boat', [from, to], 0.86);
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
    [him, her].forEach((own) => { own.deep = 0.15 * (own.sit ?? 0); });
    if (her.sit > 0.6) her.palms = [undefined, [0.31, 0.16 + Math.sin(time * 1.9) * 0.02, 0.06 + Math.sin(time * 1.3) * 0.03, 0.5, smooth(clamp((her.sit - 0.7) / 0.3))]];
  },

  launch({ him, her, at, along, p }) {
    const { at: middle, hit } = LEVER;
    const pivot = at(middle);
    const [sin, cos] = [Math.sin(pivot.turn), Math.cos(pivot.turn)];
    const near = { x: pivot.x - sin * LEVER.half * 0.86, z: pivot.z - cos * LEVER.half * 0.86, y: pivot.y, turn: pivot.turn };
    const far = { x: pivot.x + sin * LEVER.half * 0.84, z: pivot.z + cos * LEVER.half * 0.84, y: pivot.y, turn: pivot.turn };
    const aboard = smooth(span(p, 0.15, 0.24));
    const leap = span(p, 0.28, hit);
    const tilt = smooth(span(p, hit - 0.008, hit + 0.025));
    const fly = span(p, hit + 0.005, 0.7);
    const land = at(0.74);
    if (p < 0.8 && p > 0.15) {
      if (fly <= 0) {
        carry(him, { x: mix(him.x, near.x, aboard), z: mix(him.z, near.z, aboard), y: mix(him.y, near.y + 0.05 + tilt * 0.36, aboard), turn: mixTurn(him.turn, near.turn, aboard) });
        him.gait = 1 - aboard;
        him.squat = aboard * smooth(span(p, 0.27, 0.36)) * (1 - tilt);
      } else {
        const back = smooth(span(p, 0.7, 0.8));
        carry(him, { x: mix(mix(near.x, land.x, fly), him.x, back), z: mix(mix(near.z, land.z, fly), him.z, back), y: mix(mix(near.y + 0.4, land.y, fly) + hop(fly, 2.1), him.y, back), turn: mixTurn(pivot.turn, land.turn, fly) });
        Object.assign(him, { gait: back, pitch: smooth(fly) * TAU, cheer: Math.sin(fly * Math.PI), air: clamp(Math.min(fly * 14, (1 - fly) * 14)) });
      }
      him.lance = aboard * (1 - smooth(span(p, 0.72, 0.8)));
    }
    if (p > 0.15 && p < 0.72) {
      const run = smooth(span(p, 0.12, 0.28));
      const start = along(...SPOTS.her);
      const edge = { x: pivot.x + cos * 0.62 + sin * 0.1, z: pivot.z - sin * 0.62 + cos * 0.1 };
      if (leap <= 0) {
        carry(her, { x: mix(start.x, edge.x, run), z: mix(start.z, edge.z, run), y: start.y, turn: pivot.turn });
        her.squat = smooth(span(p, 0.25, 0.28));
      } else {
        const off = smooth(span(p, 0.56, 0.7));
        const own = along(...SPOTS.her);
        carry(her, { x: mix(mix(edge.x, far.x, leap), own.x, off), z: mix(mix(edge.z, far.z, leap), own.z, off), y: mix(mix(pivot.y, far.y + 0.41 - tilt * 0.36, leap) + hop(leap, 1.25), own.y, off), turn: mixTurn(pivot.turn, own.turn, off) });
        Object.assign(her, { gait: off, air: leap < 1 ? clamp(Math.min(leap * 12, (1 - leap) * 12)) : 0, cheer: Math.sin(leap * Math.PI) + (leap >= 1 ? 1 - off : 0), squat: Math.sin(span(p, hit, hit + 0.06) * Math.PI) });
      }
    }
    return tilt;
  },

  spool({ him, her, at, p, distance }) {
    const { from, to, radius } = SPOOL;
    const here = at(clamp(p, from, to));
    const on = Math.min(smooth(span(p, from - 0.09, from)), 1 - smooth(span(p, to, to + 0.09)));
    if (on <= 0) return;
    const [sin, cos] = [Math.sin(here.turn), Math.cos(here.turn)];
    [[him, -0.27], [her, 0.27]].forEach(([own, aside], i) => {
      const wobble = (i ? -0.19 : 0.19) + Math.sin(distance * 2.6 + i * 1.7) * 0.04;
      const spot = { x: here.x + cos * aside + sin * wobble, z: here.z - sin * aside + cos * wobble };
      own.x = mix(own.x, spot.x, on);
      own.z = mix(own.z, spot.z, on);
      own.y = mix(own.y, here.y + radius * 1.9 - 0.02, on) + hop(on, 0.3);
      own.turn = mixTurn(own.turn, here.turn, on);
      own.wide = on;
      own.air = on < 1 ? Math.sin(on * Math.PI) : 0;
      own.roll = Math.sin(distance * 2.1 + i * 2.2) * 0.1 * on;
    });
    him.lance = on * 0.6;
  },

  zip({ him, her, at, along, p, time }) {
    const { from, to, high } = ZIP;
    [[him, 0, 1], [her, -0.055, 1.02]].forEach(([own, late, tall], i) => {
      const [start, end] = [at(from), at(to)];
      const [climb, slide, drop] = [smooth(span(p, from - 0.12 + i * 0.02, from + i * 0.02)), span(p + late, from, to), smooth(span(p + late, to, to + 0.08))];
      if (climb <= 0 || drop >= 1) return;
      const own0 = i ? along(...SPOTS.her) : along(...SPOTS.him);
      const shift = (start.turn > 0 ? -1 : 1) * (i ? 0.2 : 0.24);
      const [sin, cos] = [Math.sin(start.turn), Math.cos(start.turn)];
      const foot = { x: start.x + cos * shift - sin * (i ? 0.2 : 0), z: start.z - sin * shift - cos * (i ? 0.2 : 0) };
      const reach = climb < 1 ? smooth(span(climb, 0, 0.35)) : 1;
      const lift = smooth(span(climb, 0.25, 1));
      if (slide <= 0) {
        carry(own, { x: mix(own0.x, foot.x, reach), z: mix(own0.z, foot.z, reach), y: mix(own0.y, start.y + high - tall, lift), turn: mixTurn(own0.turn, start.turn, reach) });
        Object.assign(own, { gait: 1 - reach, climb: Math.sin(lift * Math.PI), hang: lift });
      } else {
        const line = { x: mix(start.x, end.x, slide), z: mix(start.z, end.z, slide), y: mix(start.y, end.y, slide) + zipAt(slide) - tall };
        const land = { x: own.x, y: own.y, z: own.z, turn: own.turn };
        const way = Math.atan2(end.x - start.x, end.z - start.z);
        carry(own, { x: mix(line.x, land.x, drop), z: mix(line.z, land.z, drop), y: mix(line.y, land.y, drop), turn: mixTurn(way, land.turn, drop) });
        Object.assign(own, { gait: drop, hang: 1 - drop, pitch: (-0.34 + Math.sin(time * 4 + i) * 0.07) * (1 - drop) * Math.sin(Math.min(1, slide * 1.4) * Math.PI * 0.5) });
      }
    });
    him.hook = him.hang ?? 0;
  },

  heart({ him, her, at, p }) {
    const here = at(1 - p * 0.5);
    if (p <= 0.02) return;
    carry(her, { ...here, turn: here.turn + Math.PI });
    her.gait = 1;
  },
};

const foley = (at, ...list) => [at, { kind: 'foley', list }];
const say = (at, who, name, level = 1) => [at, { kind: 'say', who, name, level }];
const FOLDING = [
  foley(0.1, ['paper-slide', { level: 0.7 }]), foley(0.13, ['paper-fold', { level: 0.7 }]), foley(0.152, ['paper-fold', { level: 0.8, rate: 1.1 }]), foley(0.176, ['paper-fold', { level: 0.8, rate: 1.22 }]),
  foley(0.198, ['paper-flap', { level: 0.6 }]), say(0.2, 1, 'ah', 0.7),
];
const UNFOLDING = [foley(0.828, ['paper-fold', { level: 0.6 }]), foley(0.852, ['paper-flap', { level: 0.6 }]), foley(0.88, ['paper-slide', { level: 0.6, rate: 1.2 }])];
export const CUES = {
  bridge: [foley(0.12, ['cloth', { level: 0.5 }]), say(0.2, 1, 'duda', 0.8), say(0.87, 1, 'ah')],
  plane: [...FOLDING, foley(0.236, ['cloth', { level: 0.5 }]), foley(0.262, ['whoosh', { level: 0.8 }]), say(0.31, 1, 'ah'), say(0.36, 0, 'risa', 0.8), say(0.52, 1, 'canto', 0.6), ...UNFOLDING],
  boat: [...FOLDING, foley(0.265, ['splash', { level: 0.34, rate: 1.24 }], ['wood-creak', { level: 0.3, late: 0.1 }]), say(0.4, 0, 'canto', 0.6), say(0.58, 1, 'risa', 0.7), foley(0.8, ['splash', { level: 0.2, rate: 1.5 }]), ...UNFOLDING],
  launch: [
    foley(0.19, ['wood-knock', { level: 0.4 }]), foley(0.275, ['cloth', { level: 0.6 }]), say(0.3, 1, 'risa', 0.8), foley(0.4, ['twang', { level: 1 }], ['cloth', { level: 0.5 }]), foley(0.412, ['whoosh', { level: 0.9 }]),
    say(0.43, 0, 'uy'), foley(0.58, ['whoosh', { level: 0.4, rate: 1.2 }]), say(0.76, 0, 'mareo', 0.9), say(0.9, 1, 'risa', 0.7),
  ],
  spool: [foley(0.19, ['cloth', { level: 0.5 }]), foley(0.275, ['wood-low', { level: 0.5, rate: 1.4 }]), say(0.34, 1, 'oh', 0.8), say(0.55, 0, 'duda', 0.7), foley(0.79, ['wood-knock', { level: 0.5, rate: 0.7 }]), say(0.9, 1, 'risa', 0.7)],
  zip: [foley(0.15, ['cloth', { level: 0.6 }], ['wood-knock', { level: 0.3 }]), foley(0.2, ['cloth', { level: 0.6 }]), foley(0.242, ['line', { level: 0.9 }], ['whoosh', { level: 0.5, late: 0.1 }]), say(0.3, 1, 'ah'), say(0.36, 0, 'ah'), foley(0.79, ['needle', { level: 0.7, rate: 0.8 }])],
  heart: [foley(0.2, ['yarn', { level: 0.7 }]), foley(0.5, ['yarn', { level: 0.7, rate: 1.12 }]), foley(0.8, ['yarn', { level: 0.7, rate: 1.26 }]), say(0.95, 0, 'risa', 0.8), say(0.97, 1, 'risa', 0.8)],
};

export const playAct = (name, scene) => MOVES[name](scene);
