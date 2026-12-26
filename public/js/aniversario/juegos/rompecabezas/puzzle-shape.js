import { drawLots, edgePoints } from './puzzle-cut.js';

const SLICE = 7;
const SHARP = 0.45;
export const STRIDE = 16;

const pause = () => new Promise((resolve) => { requestAnimationFrame(resolve); });

function trace(points, steps) {
  const line = [points[0]];
  for (let part = 0; part < 3; part += 1) {
    const [a, b, c, d] = points.slice(part * 3, part * 3 + 4);
    const count = part === 1 ? steps + 3 : steps;
    for (let i = 1; i <= count; i += 1) {
      const to = i / count;
      const from = 1 - to;
      const [one, two, three, four] = [from ** 3, 3 * from * from * to, 3 * from * to * to, to ** 3];
      line.push([one * a[0] + two * b[0] + three * c[0] + four * d[0], one * a[1] + two * b[1] + three * c[1] + four * d[1]]);
    }
  }
  return line;
}

function outlineOf(sides) {
  const spots = sides.flatMap((side) => side.slice(0, -1));
  const outline = new Float32Array(spots.length * 2);
  spots.forEach(([x, y], i) => { outline.set([x, y], i * 2); });
  return outline;
}

function slopes(outline) {
  const count = outline.length / 2;
  const facing = new Float32Array(outline.length);
  const reach = new Float32Array(count);
  const side = (i, k) => {
    const x = outline[k * 2] - outline[i * 2];
    const y = outline[k * 2 + 1] - outline[i * 2 + 1];
    const long = Math.hypot(x, y) || 1;
    return [y / long, -x / long];
  };
  for (let i = 0; i < count; i += 1) {
    const before = side((i + count - 1) % count, i);
    const after = side(i, (i + 1) % count);
    const [x, y] = [before[0] + after[0], before[1] + after[1]];
    const long = Math.hypot(x, y) || 1;
    facing[i * 2] = x / long;
    facing[i * 2 + 1] = y / long;
    reach[i] = 1 / Math.max(SHARP, (x * before[0] + y * before[1]) / long);
  }
  return { facing, reach };
}

function fill(spots, base, put) {
  const count = spots.length / 2;
  const next = Array.from({ length: count }, (_, i) => (i + 1) % count);
  const before = Array.from({ length: count }, (_, i) => (i + count - 1) % count);
  const turn = (a, b, c) => (spots[b * 2] - spots[a * 2]) * (spots[c * 2 + 1] - spots[a * 2 + 1]) - (spots[b * 2 + 1] - spots[a * 2 + 1]) * (spots[c * 2] - spots[a * 2]);
  const isEar = (a, b, c) => {
    if (turn(a, b, c) <= 0) return false;
    for (let some = next[c]; some !== a; some = next[some]) {
      if (turn(a, b, some) >= 0 && turn(b, c, some) >= 0 && turn(c, a, some) >= 0) return false;
    }
    return true;
  };
  let left = count;
  let tries = 0;
  let i = 0;
  while (left > 3) {
    const [a, c] = [before[i], next[i]];
    if (tries > left || isEar(a, i, c)) {
      put(base + a, base + i, base + c);
      next[a] = c;
      before[c] = a;
      left -= 1;
      tries = 0;
      i = next[c];
    } else {
      tries += 1;
      i = c;
    }
  }
  put(base + before[i], base + i, base + next[i]);
}

export function layPieces({
  columns, rows, width, height, seed,
}) {
  const [wide, tall] = [width / columns, height / rows];
  const unit = Math.min(wide, tall);
  const steps = Math.round(Math.min(9, Math.max(5, 11 - Math.log2(columns * rows) * 0.6)));
  const lots = drawLots(columns, rows, seed);
  const line = (lot, isFlat, length) => (isFlat ? [[0, 0], [length, 0]] : trace(edgePoints(lot, length, unit), steps));
  const level = lots.level.map((some, row) => some.map((lot) => line(lot, row === 0 || row === rows, wide)));
  const upright = lots.upright.map((some, column) => some.map((lot) => line(lot, column === 0 || column === columns, tall)));
  const [halfWide, halfTall] = [wide / 2, tall / 2];
  const pieces = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      pieces.push({
        index: row * columns + column,
        column,
        row,
        x: (column + 0.5) * wide,
        y: (row + 0.5) * tall,
        isEdge: !row || !column || row === rows - 1 || column === columns - 1,
        outline: outlineOf([
          level[row][column].map(([x, y]) => [x - halfWide, y - halfTall]),
          upright[column + 1][row].map(([y, x]) => [halfWide + x, y - halfTall]),
          level[row + 1][column].map(([x, y]) => [x - halfWide, halfTall + y]).reverse(),
          upright[column][row].map(([y, x]) => [x - halfWide, y - halfTall]).reverse(),
        ]),
      });
    }
  }
  return {
    pieces, columns, rows, wide, tall, unit,
  };
}

export async function shapePieces({ pieces, unit }, isWanted) {
  const total = pieces.reduce((sum, { outline }) => sum + outline.length / 2, 0);
  const spots = new ArrayBuffer(total * 2 * STRIDE);
  const [places, turns, owners] = [new Float32Array(spots), new Int8Array(spots), new Uint16Array(spots)];
  const faces = new Uint32Array((total * 3 - pieces.length * 2) * 3);
  const cards = new Uint32Array((total - pieces.length * 2) * 3);
  const deep = Math.min(5, unit * 0.055);
  let at = 0;
  let base = 0;
  let filled = 0;
  let since = performance.now();
  for (const { index, outline } of pieces) {
    const count = outline.length / 2;
    const { facing, reach } = slopes(outline);
    const inner = new Float32Array(outline.length);
    for (let i = 0; i < count; i += 1) {
      const [x, y] = [facing[i * 2], facing[i * 2 + 1]];
      inner[i * 2] = outline[i * 2] - x * deep * reach[i];
      inner[i * 2 + 1] = outline[i * 2 + 1] - y * deep * reach[i];
      [[outline, base + i, 127], [inner, base + count + i, 0]].forEach(([from, spot, edge]) => {
        places[spot * 4] = from[i * 2];
        places[spot * 4 + 1] = from[i * 2 + 1];
        turns[spot * STRIDE + 8] = Math.round(x * 127);
        turns[spot * STRIDE + 9] = Math.round(y * 127);
        turns[spot * STRIDE + 10] = edge;
        owners[spot * 8 + 6] = index;
      });
      const [one, other] = [base + i, base + ((i + 1) % count)];
      faces.set([one, other, one + count, other, other + count, one + count], at);
      at += 6;
    }
    fill(inner, base, (...three) => {
      cards.set(three, filled);
      filled += 3;
      faces.set(three.map((spot) => spot + count), at);
      at += 3;
    });
    base += count * 2;
    if (performance.now() - since > SLICE) {
      await pause();
      if (!isWanted()) return undefined;
      since = performance.now();
    }
  }
  return { spots, faces, cards };
}
