const TAU = Math.PI * 2;
const block = (x0, y0, x1, y1, round = 0.06) => [[x0, y0, round], [x1, y0, round], [x1, y1, round], [x0, y1, round]];

function heartLane(x, y, size, neck) {
  const tip = Math.asin((neck / size) ** (1 / 3));
  const spots = [];
  const many = 44;
  for (let i = 0; i <= many; i += 1) {
    const turn = (1 - (i / many) * 2) * (Math.PI - tip);
    const across = 16 * Math.sin(turn) ** 3;
    const up = 13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn);
    spots.push([x + (across / 16) * size, y + (up / 16) * size]);
  }
  return spots;
}
const heart = heartLane(0, 1.02, 1.74, 0.5)
  .map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000, 0.5]);

function loopLine(x, y, radius, shift, run) {
  const spots = [[x - run, y, 0]];
  const many = 40;
  for (let i = 0; i <= many; i += 1) {
    const part = i / many;
    const turn = part * TAU;
    spots.push([x + Math.sin(turn) * radius, y + shift * part * part * (3 - 2 * part), radius * (1 - Math.cos(turn))]);
  }
  spots.push([x + run, y + shift, 0]);
  return spots;
}
function pipeLine(from, to, high) {
  const spots = [[from[0], from[1], 0], [from[0], from[1] + 0.12, 0]];
  const many = 18;
  for (let i = 1; i < many; i += 1) {
    const part = i / many;
    const side = part * part * (3 - 2 * part);
    const [y0, y1] = [from[1] + 0.12, to[1] - 0.12];
    spots.push([from[0] + (to[0] - from[0]) * side, y0 + (y1 - y0) * part, high * Math.sin(part * Math.PI) ** 2]);
  }
  spots.push([to[0], to[1] - 0.12, 0], [to[0], to[1], 0]);
  return spots;
}

export const HOLES = [
  {
    id: 'hill', name: 'La loma', par: 2, coat: 'brick',
    tee: [0, -2.62], cup: [0.12, 2.3],
    lane: [[-0.66, -3.05, 0.28], [0.66, -3.05, 0.28], [0.66, 3.02, 0.5], [-0.66, 3.02, 0.5]],
    lifts: [{ kind: 'ridge', from: [0, -1.2], to: [0, 1.1], by: 0.26, flat: 0.14 }],
    arrows: [-0.74, 0.64].flatMap((y) => [-0.36, 0, 0.36].map((x) => [x, y])),
  },
  {
    id: 'corner', name: 'La esquina', par: 2, coat: 'stone',
    tee: [-0.95, -2.5], cup: [1.12, 1.72],
    lane: [[-1.6, -2.95, 0.28], [-0.3, -2.95, 0.28], [-0.3, 1.08, 0.12], [1.68, 1.08, 0.34], [1.68, 2.42, 0.34], [-0.5, 2.42, 0.1], [-1.6, 1.32, 0.1]],
    blocks: [{ kind: 'planter', lane: block(-1.12, -0.35, -0.78, 0.05, 0.1) }],
  },
  {
    id: 'mill', name: 'El molino', par: 3, coat: 'brick',
    tee: [0, -2.62], cup: [0, 2.38],
    lane: [[-0.86, -3.05, 0.28], [0.86, -3.05, 0.28], [0.86, 0.9, 0.1], [1.2, 1.35, 0.3], [1.2, 3.05, 0.5], [-1.2, 3.05, 0.5], [-1.2, 1.35, 0.3], [-0.86, 0.9, 0.1]],
    blocks: [{ kind: 'mill', lane: [[-0.88, 0, 0.02], [-0.21, 0, 0.05], [-0.21, 0.86, 0.05], [-0.88, 0.86, 0.02]] }, { kind: 'mill', lane: [[0.21, 0, 0.05], [0.88, 0, 0.02], [0.88, 0.86, 0.02], [0.21, 0.86, 0.05]] }],
    movers: [{ kind: 'mill', at: [0, -0.17], hub: 1.16, long: 1.08, wide: 0.1, speed: 0.85, turn: 0.4 }],
  },
  {
    id: 'garden', name: 'Los setos', par: 3, coat: 'stone',
    tee: [-0.72, -2.66], cup: [0.8, 2.12],
    lane: [[-1.3, -3.08, 0.34], [1.3, -3.08, 0.34], [1.3, 3.02, 0.44], [-1.3, 3.02, 0.44]],
    blocks: [
      { kind: 'hedge', lane: block(-1.34, -1.42, 0.12, -1.08, 0.12) }, { kind: 'hedge', lane: block(-0.14, 0.1, 1.34, 0.44, 0.12) },
    ],
    rounds: [{ at: [-0.62, 1.62], r: 0.2, look: 'urn' }],
  },
  {
    id: 'bridge', name: 'El puente', par: 3, coat: 'stone',
    tee: [0, -2.62], cup: [0.55, 2.42],
    lane: [[-0.8, -3.05, 0.3], [0.8, -3.05, 0.3], [1.5, -1.5, 0.4], [1.5, 3.02, 0.6], [-1.5, 3.02, 0.6], [-1.5, -1.5, 0.4]],
    lifts: [{ kind: 'ridge', from: [0, -1.2], to: [0, 1.16], by: 0.26, flat: 0.2, within: [-0.46, -1.3, 0.46, 1.26] }],
    blocks: [[-0.6, -1.1], [0.46, -1.1], [-0.6, 0.76], [0.46, 0.76]].map(([x, y]) => ({ kind: 'pier', lane: block(x, y, x + 0.14, y + 0.3, 0.04) })),
    pool: [[-1.56, -0.86, 0.1], [1.56, -0.86, 0.1], [1.56, 0.82, 0.1], [-1.56, 0.82, 0.1]],
    waters: [{ lane: [[-1.56, -0.86, 0.1], [-0.47, -0.86, 0.04], [-0.47, 0.82, 0.04], [-1.56, 0.82, 0.1]] }, { lane: [[0.47, -0.86, 0.04], [1.56, -0.86, 0.1], [1.56, 0.82, 0.1], [0.47, 0.82, 0.04]] }],
  },
  {
    id: 'loop', name: 'El rizo', par: 3, coat: 'brick',
    tee: [-1.42, -1.92], cup: [-0.98, 1.92], stand: [-0.98, -0.2],
    lane: [[-1.84, -2.5, 0.28], [0.3, -2.5, 0.02], [0.5, -2.36, 0.02], [1.84, -2.36, 1.3], [1.84, 2.2, 1.5], [-1.84, 2.2, 0.44], [-1.84, 0.84, 0.3], [0.2, 0.84, 0.3], [0.2, -1.02, 0.12], [-1.84, -1.02, 0.28]],
    blocks: [{ kind: 'loop', lane: [[-0.62, -2.52, 0.04], [0.42, -2.52, 0.04], [0.42, -2.29, 0.03], [-0.42, -2.27, 0.04], [-0.54, -2.06, 0.03], [-0.62, -2.06, 0.03]] }, { kind: 'loop', lane: [[-0.62, -1.78, 0.04], [0.28, -1.78, 0.04], [0.36, -1.98, 0.02], [0.42, -1.98, 0.02], [0.42, -1, 0.04], [-0.62, -1, 0.04]] }],
    rails: [{ line: loopLine(-0.1, -1.92, 0.44, -0.21, 0.5), mouth: 0.17, loop: { x: -0.1, radius: 0.44 } }],
  },
  {
    id: 'sand', name: 'La playita', par: 3, coat: 'log',
    tee: [-0.92, -2.62], cup: [0.42, 1.92],
    lane: [[-1.62, -3.08, 0.56], [-0.14, -3.08, 0.56], [0.24, -1.15, 0.9], [1.72, -0.42, 0.9], [1.72, 2.98, 1.15], [-0.98, 2.98, 1.15], [-1.32, 0.55, 1.4]],
    sands: [{ lane: [[-0.36, 0.02, 0.24], [0.5, -0.02, 0.3], [0.94, 0.5, 0.3], [0.36, 0.92, 0.3], [-0.4, 0.66, 0.26]] }, { lane: [[1, 1.5, 0.2], [1.5, 1.36, 0.24], [1.56, 2.14, 0.26], [1.06, 2.16, 0.22]] }],
    rounds: [{ at: [-0.36, 1.62], r: 0.13, look: 'rock' }],
  },
  {
    id: 'wheel', name: 'El carrusel', par: 3, coat: 'brick',
    tee: [0, -2.68], cup: [0, 2.6],
    lane: [[-0.6, -3.08, 0.28], [0.6, -3.08, 0.28], [0.6, -1.56, 0.12], [1.6, -1.56, 1.12], [1.6, 1.5, 1.12], [0.66, 1.5, 0.12], [0.66, 3.05, 0.42], [-0.66, 3.05, 0.42], [-0.66, 1.5, 0.12], [-1.6, 1.5, 1.12], [-1.6, -1.56, 1.12], [-0.6, -1.56, 0.12]],
    movers: [{ kind: 'spinner', at: [0, 0], long: 0.98, thick: 0.055, speed: 1.05, core: 0.24 }],
  },
  {
    id: 'volcano', name: 'El volcán', par: 3, coat: 'rock',
    tee: [0, -2.62], cup: [0, 1.16],
    lane: [[-0.62, -3.05, 0.28], [0.62, -3.05, 0.28], [0.62, -0.5, 0.2], [1.72, -0.5, 1.2], [1.72, 2.84, 1.3], [-1.72, 2.84, 1.3], [-1.72, -0.5, 1.2], [-0.62, -0.5, 0.2]],
    lifts: [{ kind: 'mound', at: [0, 1.16], inner: 0.4, outer: 1.24, by: 0.4 }, { kind: 'mound', at: [0, 1.16], inner: 0.14, outer: 0.4, by: -0.1 }],
  },
  {
    id: 'train', name: 'El trenecito', par: 3, coat: 'brick',
    tee: [0.5, -2.62], cup: [-0.42, 2.4],
    lane: [[-1, -3.05, 0.3], [1, -3.05, 0.3], [1, 3.02, 0.5], [-1, 3.02, 0.5]],
    blocks: [{ kind: 'station', lane: block(-1.04, 1.02, 0.16, 1.4, 0.08) }],
    movers: [{ kind: 'train', y: -0.2, reach: 2.1, long: 1.36, wide: 0.17, period: 9, rest: 0.9 }],
  },
  {
    id: 'pipes', name: 'Las tuberías', par: 3, coat: 'stone',
    tee: [0, -2.64], cup: [0.86, 2.34],
    lane: [[-1.46, -3.06, 0.32], [1.46, -3.06, 0.32], [1.46, 3.02, 0.5], [-1.46, 3.02, 0.5]],
    blocks: [{ kind: 'pipes', lane: block(-1.5, -0.62, 1.5, 0.6, 0.03) }],
    rounds: [{ at: [-0.52, -1.62], r: 0.15, look: 'bumper', kick: 0.5 }, { at: [0.52, -1.62], r: 0.15, look: 'bumper', kick: 0.5 }],
    rails: [
      { line: pipeLine([-0.98, -0.62], [0.86, 0.6], 0.68), mouth: 0.13, isHidden: true, coat: 'rose' },
      { line: pipeLine([0, -0.62], [-0.98, 0.6], 0.2), mouth: 0.13, isHidden: true, coat: 'sun' },
      { line: pipeLine([0.98, -0.62], [0, 0.6], 0.34), mouth: 0.13, isHidden: true, coat: 'sky' },
    ],
  },
  {
    id: 'heart', name: 'El corazón', par: 3, coat: 'rose',
    tee: [0, -2.7], cup: [0, 1.22],
    lane: [[-0.56, -3.1, 0.28], [0.56, -3.1, 0.28], ...heart],
    rounds: [{ at: [0, 0.34], r: 0.17, look: 'heart', kick: 0.9 }, { at: [-0.86, 1.2], r: 0.17, look: 'heart', kick: 0.9 }, { at: [0.86, 1.2], r: 0.17, look: 'heart', kick: 0.9 }],
  },
];
