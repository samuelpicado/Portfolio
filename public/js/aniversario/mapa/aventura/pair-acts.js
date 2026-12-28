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

function carry(pose, spot, more = 0) {
  Object.assign(pose, { x: spot.x, y: spot.y + more, z: spot.z, turn: spot.turn });
}

function fold(pose, t, shape) {
  pose.shape = shape;
  pose.fold = t;
}

export const zipAt = (t) => mix(ZIP.high, ZIP.low, t) - Math.sin(t * Math.PI) * 0.34;

const MOVES = {
  walk() {},

  bridge({ paper, along, p }) {
    const ahead = smooth(span(p, 0.1, 0.26)) * (1 - smooth(span(p, 0.8, 0.92)));
    const spot = along(mix(-0.75, 0.95, ahead), mix(0.34, 0, ahead));
    carry(paper, spot);
    paper.lean = ahead * 0.2;
    paper.lay = ahead;
  },

  plane({ felt, paper, along, at, p }) {
    const folded = smooth(span(p, 0.13, 0.22)) * (1 - smooth(span(p, 0.79, 0.87)));
    const flight = span(p, 0.27, 0.78);
    const high = Math.sin(smooth(flight) * Math.PI) ** 0.8 * 2.05;
    const ride = Math.min(smooth(span(p, 0.21, 0.27)), 1 - smooth(span(p, 0.78, 0.84)));
    const [here, next] = [at(p), at(Math.min(1, p + 0.03))];
    const bend = Math.sin(next.turn - here.turn);
    const deck = here.y + 0.16 + high;
    const slope = Math.cos(smooth(flight) * Math.PI) * -0.42 * (flight > 0 && flight < 1 ? 1 : 0);
    if (folded > 0) {
      const own = along(mix(-0.75, 0, smooth(span(p, 0.1, 0.2))), mix(0.34, 0, smooth(span(p, 0.1, 0.2))));
      carry(paper, folded > 0.5 && p > 0.2 ? { ...here, y: deck } : { ...own, y: mix(own.y, deck, folded) });
      paper.gait = 1 - folded;
      paper.pitch = slope * folded;
      paper.roll = (bend * -2.4 + Math.sin(flight * TAU * 1.5) * 0.24 * Math.sin(flight * Math.PI)) * folded;
      fold(paper, folded, 'plane');
    }
    if (ride > 0) {
      const from = { x: felt.x, y: felt.y, z: felt.z, turn: felt.turn };
      felt.x = mix(from.x, here.x - Math.sin(here.turn) * 0.2, ride);
      felt.z = mix(from.z, here.z - Math.cos(here.turn) * 0.2, ride);
      felt.y = mix(from.y, deck - 0.03, ride) + hop(ride, 0.34);
      felt.turn = here.turn;
      Object.assign(felt, { gait: 1 - ride, sit: ride, pitch: slope * ride, roll: paper.roll * ride, lance: ride });
    }
  },

  boat({ felt, paper, along, at, p, time }) {
    const folded = smooth(span(p, 0.13, 0.21)) * (1 - smooth(span(p, 0.81, 0.89)));
    const ride = Math.min(smooth(span(p, 0.2, 0.27)), 1 - smooth(span(p, 0.78, 0.84)));
    const here = at(p);
    const rock = Math.sin(time * 1.9) * 0.07 + Math.sin(p * 46) * 0.05;
    const float = here.y - 0.02 + Math.sin(time * 2.3) * 0.014;
    if (folded > 0) {
      const own = along(mix(-0.75, 0, smooth(span(p, 0.1, 0.2))), mix(0.34, 0, smooth(span(p, 0.1, 0.2))));
      carry(paper, p > 0.2 ? { ...here, y: float } : { ...own, y: own.y });
      Object.assign(paper, { gait: 1 - folded, roll: rock * folded, pitch: Math.sin(time * 1.5) * 0.04 * folded });
      fold(paper, folded, 'boat');
    }
    if (ride > 0) {
      felt.x = mix(felt.x, here.x + Math.sin(here.turn) * 0.2, ride);
      felt.z = mix(felt.z, here.z + Math.cos(here.turn) * 0.2, ride);
      felt.y = mix(felt.y, float - 0.02, ride) + hop(ride, 0.4);
      felt.turn = here.turn;
      Object.assign(felt, { gait: 1 - ride, sit: ride, roll: rock * ride, row: ride });
    }
  },

  launch({ felt, paper, at, along, p }) {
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
        carry(felt, { x: mix(felt.x, near.x, aboard), z: mix(felt.z, near.z, aboard), y: mix(felt.y, near.y + 0.05 + tilt * 0.36, aboard), turn: mixTurn(felt.turn, near.turn, aboard) });
        felt.gait = 1 - aboard;
        felt.squat = aboard * smooth(span(p, 0.27, 0.36)) * (1 - tilt);
      } else {
        const back = smooth(span(p, 0.7, 0.8));
        carry(felt, { x: mix(mix(near.x, land.x, fly), felt.x, back), z: mix(mix(near.z, land.z, fly), felt.z, back), y: mix(mix(near.y + 0.4, land.y, fly) + hop(fly, 2.1), felt.y, back), turn: mixTurn(pivot.turn, land.turn, fly) });
        Object.assign(felt, { gait: back, pitch: smooth(fly) * TAU, cheer: Math.sin(fly * Math.PI), air: clamp(Math.min(fly * 14, (1 - fly) * 14)) });
      }
      felt.lance = aboard * (1 - smooth(span(p, 0.72, 0.8)));
    }
    if (p > 0.15 && p < 0.72) {
      const run = smooth(span(p, 0.12, 0.28));
      const start = along(-0.75, 0.34);
      const edge = { x: pivot.x + cos * 0.62 + sin * 0.1, z: pivot.z - sin * 0.62 + cos * 0.1 };
      if (leap <= 0) {
        carry(paper, { x: mix(start.x, edge.x, run), z: mix(start.z, edge.z, run), y: start.y, turn: pivot.turn });
        paper.squat = smooth(span(p, 0.25, 0.28));
      } else {
        const off = smooth(span(p, 0.56, 0.7));
        const own = along(-0.75, 0.34);
        carry(paper, { x: mix(mix(edge.x, far.x, leap), own.x, off), z: mix(mix(edge.z, far.z, leap), own.z, off), y: mix(mix(pivot.y, far.y + 0.41 - tilt * 0.36, leap) + hop(leap, 1.25), own.y, off), turn: mixTurn(pivot.turn, own.turn, off) });
        Object.assign(paper, { gait: off, air: leap < 1 ? clamp(Math.min(leap * 12, (1 - leap) * 12)) : 0, cheer: Math.sin(leap * Math.PI) + (leap >= 1 ? 1 - off : 0), squat: Math.sin(span(p, hit, hit + 0.06) * Math.PI) });
      }
    }
    return tilt;
  },

  spool({ felt, paper, at, p, distance }) {
    const { from, to, radius } = SPOOL;
    const here = at(clamp(p, from, to));
    const on = Math.min(smooth(span(p, from - 0.09, from)), 1 - smooth(span(p, to, to + 0.09)));
    if (on <= 0) return;
    const [sin, cos] = [Math.sin(here.turn), Math.cos(here.turn)];
    [[felt, -0.27], [paper, 0.27]].forEach(([own, aside], i) => {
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
    felt.lance = on * 0.6;
  },

  zip({ felt, paper, at, along, p, time }) {
    const { from, to, high } = ZIP;
    [[felt, 0, 1], [paper, -0.055, 1.02]].forEach(([own, late, tall], i) => {
      const [start, end] = [at(from), at(to)];
      const [climb, slide, drop] = [smooth(span(p, from - 0.12 + i * 0.02, from + i * 0.02)), span(p + late, from, to), smooth(span(p + late, to, to + 0.08))];
      if (climb <= 0 || drop >= 1) return;
      const own0 = i ? along(-0.75, 0.34) : along(-0.52, 0.06);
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
    felt.hook = felt.hang ?? 0;
  },

  heart({ felt, paper, at, p }) {
    const here = at(1 - p * 0.5);
    const mine = at(Math.min(1, p));
    if (p <= 0.02) return;
    carry(paper, { ...here, turn: here.turn + Math.PI });
    paper.gait = 1;
    felt.near = mine;
  },
};

const foley = (at, ...list) => [at, { kind: 'foley', list }];
const say = (at, who, name, level = 1) => [at, { kind: 'say', who, name, level }];
const FOLDING = [foley(0.14, ['paper-fold', { level: 0.9 }]), foley(0.185, ['paper-fold', { level: 0.75, rate: 1.18 }], ['paper-flap', { level: 0.5, late: 0.1 }])];
export const CUES = {
  bridge: [foley(0.12, ['paper-slide', { level: 0.6 }]), say(0.2, 1, 'duda', 0.8), say(0.87, 1, 'ah')],
  plane: [...FOLDING, foley(0.262, ['whoosh', { level: 0.8 }]), say(0.31, 0, 'ah'), say(0.48, 0, 'canto', 0.6), foley(0.83, ['paper-fold', { level: 0.6 }], ['paper-flap', { level: 0.6, late: 0.14 }])],
  boat: [...FOLDING, foley(0.265, ['splash', { level: 0.34, rate: 1.24 }], ['wood-creak', { level: 0.3, late: 0.1 }]), say(0.44, 0, 'canto', 0.6), foley(0.8, ['splash', { level: 0.2, rate: 1.5 }]), foley(0.84, ['paper-fold', { level: 0.6 }])],
  launch: [
    foley(0.19, ['wood-knock', { level: 0.4 }]), foley(0.275, ['paper-flap', { level: 0.7 }]), say(0.3, 1, 'risa', 0.8), foley(0.4, ['twang', { level: 1 }], ['paper-flap', { level: 0.6 }]), foley(0.412, ['whoosh', { level: 0.9 }]),
    say(0.43, 0, 'uy'), foley(0.58, ['whoosh', { level: 0.4, rate: 1.2 }]), say(0.76, 0, 'mareo', 0.9), say(0.9, 1, 'risa', 0.7),
  ],
  spool: [foley(0.19, ['paper-tick', { level: 0.6 }]), foley(0.275, ['wood-low', { level: 0.5, rate: 1.4 }]), say(0.34, 1, 'oh', 0.8), say(0.55, 0, 'duda', 0.7), foley(0.79, ['wood-knock', { level: 0.5, rate: 0.7 }]), say(0.9, 1, 'risa', 0.7)],
  zip: [foley(0.15, ['cloth', { level: 0.6 }], ['wood-knock', { level: 0.3 }]), foley(0.2, ['cloth', { level: 0.6 }]), foley(0.242, ['line', { level: 0.9 }], ['whoosh', { level: 0.5, late: 0.1 }]), say(0.3, 1, 'ah'), say(0.36, 0, 'ah'), foley(0.79, ['needle', { level: 0.7, rate: 0.8 }])],
  heart: [foley(0.2, ['yarn', { level: 0.7 }]), foley(0.5, ['yarn', { level: 0.7, rate: 1.12 }]), foley(0.8, ['yarn', { level: 0.7, rate: 1.26 }]), say(0.95, 0, 'risa', 0.8), say(0.97, 1, 'risa', 0.8)],
};

export const playAct = (name, scene) => MOVES[name](scene);
