import { cosine, neat, reach, sine } from '../base/steady.js';

export const BALL = 0.08;
export const CUP = 0.135;
export const DEPTH = 0.24;
const NEAR = 0.001;
const TAU = Math.PI * 2;

const eased = (part) => (part <= 0 ? 0 : part >= 1 ? 1 : part * part * (3 - 2 * part));

export function tracePath(corners) {
  const many = corners.length;
  const cuts = corners.map(([x, y, round = 0.05], i) => {
    const [before, after] = [corners[(i + many - 1) % many], corners[(i + 1) % many]];
    const [ux, uy, vx, vy] = [before[0] - x, before[1] - y, after[0] - x, after[1] - y];
    const [one, other] = [reach(ux, uy), reach(vx, vy)];
    const dot = Math.max(-0.99999, Math.min(0.99999, (ux * vx + uy * vy) / (one * other)));
    const half = Math.sqrt((1 - dot) / (1 + dot));
    const cut = Math.min(round / half, one * 0.499, other * 0.499);
    const radius = cut * half;
    const from = [x + (ux / one) * cut, y + (uy / one) * cut];
    const to = [x + (vx / other) * cut, y + (vy / other) * cut];
    const [mx, my] = [(from[0] + to[0]) / 2 - x, (from[1] + to[1]) / 2 - y];
    const middle = reach(mx, my);
    const away = Math.sqrt(radius * radius + cut * cut);
    const isLeft = ux * vy - uy * vx < 0;
    return { from: from.map((value) => neat(value)), to: to.map((value) => neat(value)), radius: neat(radius), center: [neat(x + (mx / middle) * away), neat(y + (my / middle) * away)], isLeft };
  });
  const lines = [];
  const arcs = [];
  cuts.forEach((cut, i) => {
    const next = cuts[(i + 1) % many];
    arcs.push(arcOf(cut));
    if (reach(next.from[0] - cut.to[0], next.from[1] - cut.to[1]) > 1e-4) lines.push({ from: cut.to, to: next.from });
  });
  return { cuts, lines, arcs, spots: samplesOf(cuts) };
}
function arcOf({ from, to, center: [x, y], radius }) {
  const [ax, ay, bx, by] = [(from[0] - x) / radius, (from[1] - y) / radius, (to[0] - x) / radius, (to[1] - y) / radius];
  const way = ax * by - ay * bx < 0 ? -1 : 1;
  return { x, y, radius, ax, ay, bx, by, way };
}

function samplesOf(cuts, gap = 0.07) {
  const spots = [];
  const push = (x, y, nx, ny) => {
    const last = spots.at(-1);
    if (last && reach(last.x - x, last.y - y) < 1e-3) return;
    spots.push({ x: neat(x), y: neat(y), nx, ny });
  };
  cuts.forEach((cut, i) => {
    const next = cuts[(i + 1) % cuts.length];
    const { center: [x, y], radius, isLeft } = cut;
    const start = Math.atan2(cut.from[1] - y, cut.from[0] - x);
    let turn = Math.atan2(cut.to[1] - y, cut.to[0] - x) - start;
    if (isLeft && turn < 0) turn += TAU;
    if (!isLeft && turn > 0) turn -= TAU;
    const steps = Math.max(2, Math.ceil(Math.max((Math.abs(turn) * radius) / gap, Math.abs(turn) / 0.26)));
    const side = isLeft ? 1 : -1;
    for (let k = 0; k <= steps; k += 1) {
      const angle = start + (turn * k) / steps;
      push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, Math.cos(angle) * side, Math.sin(angle) * side);
    }
    const [dx, dy] = [next.from[0] - cut.to[0], next.from[1] - cut.to[1]];
    const long = reach(dx, dy);
    const parts = Math.ceil(long / 0.14);
    for (let k = 1; k < parts; k += 1) push(cut.to[0] + (dx * k) / parts, cut.to[1] + (dy * k) / parts, dy / long, -dx / long);
  });
  return spots;
}

export function isInside(spots, x, y) {
  let isIn = false;
  for (let i = 0, k = spots.length - 1; i < spots.length; k = i, i += 1) {
    const [a, b] = [spots[i], spots[k]];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) isIn = !isIn;
  }
  return isIn;
}
export function edgeOf(spots, x, y) {
  let least = Infinity;
  for (let i = 0; i < spots.length; i += 1) {
    const [a, b] = [spots[i], spots[(i + 1) % spots.length]];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const part = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, reach(x - a.x - dx * part, y - a.y - dy * part));
  }
  return least;
}

const LIFTS = {
  rise({ from, to, by }) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = dx * dx + dy * dy;
    return (x, y) => by * eased(((x - from[0]) * dx + (y - from[1]) * dy) / long);
  },
  ridge({ from, to, by, flat = 0 }) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = dx * dx + dy * dy;
    const side = (1 - flat) / 2;
    return (x, y) => {
      const part = ((x - from[0]) * dx + (y - from[1]) * dy) / long;
      return by * eased(Math.min(part, 1 - part) / side);
    };
  },
  mound({ at, inner, outer, by }) {
    return (x, y) => by * eased((outer - reach(x - at[0], y - at[1])) / (outer - inner));
  },
  ramp({ from, to, by, wide }) {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = reach(dx, dy);
    return (x, y) => {
      const part = ((x - from[0]) * dx + (y - from[1]) * dy) / (long * long);
      const aside = ((y - from[1]) * dx - (x - from[0]) * dy) / long;
      return part <= 0 || part > 1 || Math.abs(aside) > wide / 2 ? 0 : by * part * part;
    };
  },
};
function cliffsOf({ from, to, by, wide }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = reach(dx, dy);
  const [nx, ny] = [(-dy / long) * (wide / 2), (dx / long) * (wide / 2)];
  const corner = ([x, y], side) => [neat(x + nx * side), neat(y + ny * side)];
  return [[corner(to, 1), corner(to, -1), by, by], [corner(from, 1), corner(to, 1), 0, by], [corner(from, -1), corner(to, -1), 0, by]].map(([one, other, low, high]) => ({ from: one, to: other, low, high }));
}

const phaseOf = (time, period, phase) => time / period + phase - Math.floor(time / period + phase);
const MOVERS = {
  spinner({ at: [x, y], long, thick, speed, turn = 0, core, arms = 1 }) {
    return {
      zone: (px, py) => reach(px - x, py - y) < long + thick + BALL - 0.002,
      wayOut(px, py) {
        const away = reach(px - x, py - y) || 1;
        return [(px - x) / away, (py - y) / away];
      },
      bodies(time) {
        return Array.from({ length: arms }, (_, i) => {
          const angle = turn + speed * time + (i * Math.PI) / arms;
          const [dx, dy] = [cosine(angle) * long, sine(angle) * long];
          return {
            ax: x - dx, ay: y - dy, bx: x + dx, by: y + dy, thick, cx: x, cy: y, vx: 0, vy: 0, spin: speed,
          };
        });
      },
      angleAt: (time) => turn + speed * time,
      core,
    };
  },
  mill({ at: [x, y], hub, long, wide, speed, turn = 0, low = 0.17 }) {
    const span = Math.sqrt(long * long - (hub - low) * (hub - low));
    return {
      zone: (px, py) => Math.abs(px - x) < span + wide * 0.5 && Math.abs(py - y) < BALL + 0.018,
      wayOut: () => [0, -1],
      bodies(time) {
        const all = [];
        for (let i = 0; i < 4; i += 1) {
          const angle = turn + speed * time + (i * Math.PI) / 2;
          const down = -sine(angle);
          if (down * long < hub - low) continue;
          const across = ((hub - low) * cosine(angle)) / down;
          const pace = (speed * (hub - low)) / (down * down);
          all.push({
            ax: x + across - wide, ay: y, bx: x + across + wide, by: y, thick: 0.02, cx: x + across, cy: y, vx: pace, vy: 0, spin: 0,
          });
        }
        return all;
      },
      angleAt: (time) => turn + speed * time,
    };
  },
  train({ y, reach: far, long, wide, period, rest }) {
    const run = period / 2 - rest;
    const placeAt = (time) => {
      const now = time - Math.floor(time / period) * period;
      const isBack = now >= period / 2;
      const part = Math.min(1, (now - (isBack ? period / 2 : 0)) / run);
      return { x: isBack ? far - part * far * 2 : -far + part * far * 2, pace: part < 1 ? ((isBack ? -2 : 2) * far) / run : 0 };
    };
    return {
      zone: (px, py) => Math.abs(py - y) < wide + BALL + 0.01,
      wayOut: (px, py) => [0, py < y ? -1 : 1],
      bodies(time) {
        const { x, pace } = placeAt(time);
        const [half, nose] = [long / 2, wide + 0.05];
        const corners = [[-half, 0], [-half + nose, wide], [half - nose, wide], [half, 0], [half - nose, -wide], [-half + nose, -wide]];
        return corners.map(([px, py], i) => {
          const [qx, qy] = corners[(i + 1) % 6];
          return {
            ax: x + px, ay: y + py, bx: x + qx, by: y + qy, thick: 0.012, cx: x, cy: y, vx: pace, vy: 0, spin: 0,
          };
        });
      },
      placeAt,
    };
  },
  shuttle({ from, to, long, wide, period, rest, phase = 0 }) {
    const far = reach(to[0] - from[0], to[1] - from[1]);
    const [dx, dy] = [neat((to[0] - from[0]) / far), neat((to[1] - from[1]) / far)];
    const run = 0.5 - rest / period;
    const placeAt = (time) => {
      const now = phaseOf(time, period, phase);
      const isBack = now >= 0.5;
      const part = Math.min(1, (now - (isBack ? 0.5 : 0)) / run);
      const away = (isBack ? 1 - part : part) * far;
      return {
        x: from[0] + dx * away, y: from[1] + dy * away, pace: part < 1 ? ((isBack ? -1 : 1) * far) / (run * period) : 0, isBack, part,
      };
    };
    return {
      way: [dx, dy],
      holds(px, py, time) {
        const { x, y } = placeAt(time);
        return Math.abs((px - x) * dx + (py - y) * dy) < long / 2 && Math.abs((py - y) * dx - (px - x) * dy) < wide;
      },
      zone(px, py) {
        const [x, y] = [px - from[0], py - from[1]];
        const along = x * dx + y * dy;
        return Math.abs(y * dx - x * dy) < wide + BALL + 0.01 && along > -long / 2 - BALL && along < far + long / 2 + BALL;
      },
      wayOut(px, py) {
        const side = (py - from[1]) * dx - (px - from[0]) * dy < 0 ? -1 : 1;
        return [-dy * side, dx * side];
      },
      bodies(time) {
        const { x, y, pace } = placeAt(time);
        const [half, cut] = [long / 2, Math.min(wide * 0.7, long * 0.3)];
        const corners = [[half, -wide + cut], [half, wide - cut], [half - cut, wide], [-half + cut, wide], [-half, wide - cut], [-half, -wide + cut], [-half + cut, -wide], [half - cut, -wide]]
          .map(([along, aside]) => [x + along * dx - aside * dy, y + along * dy + aside * dx]);
        return corners.map(([ax, ay], i) => {
          const [bx, by] = corners[(i + 1) % corners.length];
          return {
            ax, ay, bx, by, thick: 0.012, cx: x, cy: y, vx: pace * dx, vy: pace * dy, spin: 0,
          };
        });
      },
      placeAt,
    };
  },
  gate({ from, to, period, open, phase = 0, thick = 0.03 }) {
    const long = reach(to[0] - from[0], to[1] - from[1]);
    const [dx, dy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
    const isOpen = (time) => phaseOf(time, period, phase) < open;
    return {
      zone(px, py) {
        const [x, y] = [px - from[0], py - from[1]];
        const along = x * dx + y * dy;
        return Math.abs(y * dx - x * dy) < thick + BALL && along > -BALL && along < long + BALL;
      },
      wayOut(px, py) {
        const side = (py - from[1]) * dx - (px - from[0]) * dy < 0 ? -1 : 1;
        return [-dy * side, dx * side];
      },
      bodies: (time) => (isOpen(time) ? [] : [{
        ax: from[0], ay: from[1], bx: to[0], by: to[1], thick, cx: from[0], cy: from[1], vx: 0, vy: 0, spin: 0,
      }]),
      liftAt(time) {
        const now = phaseOf(time, period, phase) * period;
        const shut = open * period;
        return now < shut ? Math.min(1, now / 0.16 + 0.35, (shut - now) / 0.3 + 0.2) : Math.max(0, 0.35 - (now - shut) / 0.12, 1 - (period - now) / 0.2);
      },
    };
  },
};

function layRail({ line, mouth = 0.12, isHidden = false, isOneWay = false }) {
  const spots = line.map((spot) => spot.map((value) => neat(value)));
  const marks = [0];
  for (let i = 1; i < spots.length; i += 1) {
    const [a, b] = [spots[i - 1], spots[i]];
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    marks.push(marks[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz));
  }
  const long = marks.at(-1);
  const at = (length) => {
    let [low, high] = [0, marks.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (marks[middle] <= length) low = middle;
      else high = middle;
    }
    const [a, b] = [spots[low], spots[high]];
    const wide = marks[high] - marks[low];
    const part = (length - marks[low]) / wide;
    return {
      x: a[0] + (b[0] - a[0]) * part, y: a[1] + (b[1] - a[1]) * part, z: a[2] + (b[2] - a[2]) * part, slope: (b[2] - a[2]) / wide,
    };
  };
  const wayOf = (from, to) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const size = reach(dx, dy);
    return [neat(dx / size), neat(dy / size)];
  };
  const ends = [{ at: spots[0], way: wayOf(spots[0], spots[1]), from: 0, sign: 1 }, { at: spots.at(-1), way: wayOf(spots.at(-1), spots.at(-2)), from: long, sign: -1, isShut: isOneWay }];
  return { long, at, ends, mouth, isHidden, spots };
}

export const dipOf = (away) => 0.06 * eased(away / 0.2);

export function layGround(hole) {
  const lane = tracePath(hole.lane);
  const blocks = (hole.blocks ?? []).map((block) => ({ ...block, ...tracePath(block.lane) }));
  const lifts = (hole.lifts ?? []).map((lift) => ({ within: lift.within, at: LIFTS[lift.kind](lift) }));
  const zones = (list = []) => list.map((zone) => ({ ...zone, ...(zone.lane ? tracePath(zone.lane) : {}) }));
  const waters = zones(hole.waters);
  const sands = zones(hole.sands);
  const dips = sands.filter(({ look }) => look !== 'leaves');
  const [ices, flows] = [zones(hole.ices), zones(hole.flows)];
  const discs = hole.discs ?? [];
  const cliffs = (hole.lifts ?? []).filter(({ kind }) => kind === 'ramp').flatMap(cliffsOf);
  const covers = (list, x, y) => list.some(({ round, spots }) => (round ? reach(x - round[0], y - round[1]) < round[2] : isInside(spots, x, y)));
  const height = (x, y) => {
    let sum = 0;
    for (let i = 0; i < lifts.length; i += 1) {
      const { within, at } = lifts[i];
      if (!within || (x >= within[0] && y >= within[1] && x <= within[2] && y <= within[3])) sum += at(x, y);
    }
    return sum;
  };
  const movers = (hole.movers ?? []).map((mover) => ({ ...mover, ...MOVERS[mover.kind](mover) }));
  const rounds = [...(hole.rounds ?? []).map((round) => ({ kick: 0, ...round })), ...movers.filter(({ core }) => core).map(({ at, core }) => ({ at, r: core, kick: 0 }))];
  return {
    hole,
    lane,
    blocks,
    waters,
    sands,
    ices,
    flows,
    discs,
    cliffs,
    movers,
    rounds,
    rails: (hole.rails ?? []).map(layRail),
    lines: [...lane.lines, ...blocks.flatMap(({ lines, kind }) => lines.map((line) => ({ ...line, look: kind })))],
    arcs: [...lane.arcs, ...blocks.flatMap(({ arcs, kind }) => arcs.map((arc) => ({ ...arc, look: kind })))],
    height,
    slope(x, y) {
      if (!lifts.length) return [0, 0];
      if (!cliffs.length) return [(height(x + NEAR, y) - height(x - NEAR, y)) / (NEAR * 2), (height(x, y + NEAR) - height(x, y - NEAR)) / (NEAR * 2)];
      const here = height(x, y);
      const calm = (ahead, behind) => (Math.abs(ahead - here) < Math.abs(here - behind) ? ahead - here : here - behind) / NEAR;
      return [calm(height(x + NEAR, y), height(x - NEAR, y)), calm(height(x, y + NEAR), height(x, y - NEAR))];
    },
    isWet: (x, y) => waters.length > 0 && covers(waters, x, y),
    isSandy: (x, y) => sands.length > 0 && covers(sands, x, y),
    isSlick: (x, y) => ices.length > 0 && covers(ices, x, y),
    flowAt: (x, y) => (flows.length ? flows.find((flow) => covers([flow], x, y))?.push : undefined),
    discAt: (x, y) => (discs.length ? discs.find(({ at, r }) => reach(x - at[0], y - at[1]) < r) : undefined),
    sink(x, y) {
      const own = dips.find(({ spots }) => isInside(spots, x, y));
      return own ? -dipOf(edgeOf(own.spots, x, y)) : 0;
    },
    cup: [...hole.cup, height(...hole.cup)],
  };
}
