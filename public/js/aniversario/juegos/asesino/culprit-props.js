import { raiseWalls, scatter, WALL } from './culprit-house.js';
import { INDOOR, themeOf } from '../base/model-indoor.js';
import { OUTDOOR } from './culprit-outdoor.js';
import { HALF } from '../base/model-parts.js';
import { KINDS } from './culprit-scenes.js';

export const MAKERS = { ...INDOOR, ...OUTDOOR };
export const RISE = {
  chair: 0.33, bed: 0.35, sofa: 0.36, bench: 0.33, tub: 0.2, hay: 0.27, puddle: 0.03, rug: 0.012, towel: 0.012,
};
export const riseOf = (kind) => RISE[kind] ?? 0;
export const RUGS = [['#5a2f7d', '#ffd98a', '#da9e8c'], ['#b1583d', '#fff0dc', '#ffbf57'], ['#1f7f86', '#ffeec6', '#ff9a76'], ['#3c4f94', '#fbeae5', '#ffc84f']];

export const centerOf = (size, at) => [(at % size) - (size - 1) / 2, (size - 1) / 2 - Math.floor(at / size)];

export function piecesOf(plan) {
  const groups = new Map();
  plan.cells.forEach((cell) => { if (cell.kind) groups.set(cell.group, [...(groups.get(cell.group) ?? []), cell]); });
  return [...groups.values()].map((cells) => {
    const [rows, cols] = ['row', 'col'].map((axis) => cells.map((cell) => cell[axis]));
    const [top, left] = [Math.min(...rows), Math.min(...cols)];
    const [tall, wide] = [Math.max(...rows) - top + 1, Math.max(...cols) - left + 1];
    const [x, y] = [left + (wide - 1) / 2 - (plan.size - 1) / 2, (plan.size - 1) / 2 - top - (tall - 1) / 2];
    return { kind: cells[0].kind, cells, top, left, wide, tall, at: [x, y] };
  });
}

const FLAT = new Set(['rug', 'towel']);
const LOW = new Set(['table', 'bench', 'bed', 'sofa', 'tub', 'hay', 'crate', 'chair', 'coffin']);
const TINTS = {
  carpet: '#7ab1d5', velvet: '#d9a441', wood: '#5aa7a3', planks: '#ff8a5c', marble: '#4b7693', checks: '#6daed9', tiles: '#5aa7d6', grass: '#ffd15c', stone: '#8a5fc4', sand: '#ff7f6a', dirt: '#5f8fc4',
};

function leanOf(piece, plan) {
  const { kind, cells, wide, tall } = piece;
  const [cell] = cells;
  if (FLAT.has(kind)) return 0;
  if (kind === 'bed') {
    if (wide === 2 && tall === 2) return cell.sides.n ? HALF : -HALF;
    if (tall === 2) return -HALF;
    return cell.sides.w && !cells[1].sides.e ? Math.PI : 0;
  }
  if (KINDS[kind].isLong) return tall > wide ? (kind === 'bench' || kind === 'sofa' ? (cell.sides.e ? HALF : -HALF) : HALF) : 0;
  if (kind !== 'chair') return 0;
  const beside = (way) => ['table', 'piano'].includes(cell.sides[way]?.kind);
  if (beside('s')) return 0;
  if (beside('e')) return HALF;
  if (beside('w')) return -HALF;
  return 0;
}

const SEATS = new Set(['chair', 'sofa', 'bench', 'bed', 'tub', 'hay']);
export function seatsOf(plan) {
  const seats = [];
  piecesOf(plan).filter(({ kind }) => SEATS.has(kind)).forEach((piece) => piece.cells.forEach(({ at }) => { seats[at] = ['chair', 'sofa', 'bench'].includes(piece.kind) ? leanOf(piece, plan) * 0.78 : 0; }));
  return seats;
}

export function furnish(heap, plan) {
  const { scene } = plan;
  return piecesOf(plan).map((piece, i) => () => {
    const [first] = piece.cells;
    const floor = scene.rooms[first.room][1];
    const [base, line] = RUGS[i % RUGS.length];
    heap.at(piece.at, leanOf(piece, plan), (put) => MAKERS[piece.kind](put, {
      length: Math.max(piece.wide, piece.tall),
      deep: Math.min(piece.wide, piece.tall),
      seed: i + (FLAT.has(piece.kind) ? 0 : scene.id.length * 3),
      tint: TINTS[floor],
      isPalm: scene.id === 'beach',
      theme: themeOf(scene.id, first.room),
      floor,
      wide: piece.wide,
      tall: piece.tall,
      base,
      line,
    }));
  });
}

export function signsOf(plan, tall, rim, [above, below]) {
  const { size, cells, scene } = plan;
  const half = size / 2;
  const roomAt = (row, col) => cells[row * size + col]?.room;
  const pole = half + rim - 0.21;
  const aside = (size % 2) / 2;
  const taken = [[aside, pole, 'N'], [aside, -pole, 'S'], [pole, aside, 'E'], [-pole, aside, 'O']].map(([x, y, title]) => ({ x, y, title, wide: 0.36, isPole: true }));
  const rooms = Object.entries(scene.rooms).map(([room, [name]]) => {
    const text = name.replace(/^(el|la|los|las) /, '');
    const title = text[0].toUpperCase() + text.slice(1);
    const wide = tall * (0.62 + title.length * 0.49);
    const choices = [];
    for (let row = 0; row < size; row += 1) {
      for (let from = 0; from < size; from += 1) {
        for (const isLow of [true, false]) {
          let to = from;
          const isEdge = (col) => col < size && roomAt(row, col) === room && roomAt(isLow ? row + 1 : row - 1, col) !== room;
          while (isEdge(to)) to += 1;
          if (to === from || (from && isEdge(from - 1))) continue;
          const line = isLow ? row + 1 : row;
          const isOuter = !(isLow ? row + 1 < size && cells.slice((row + 1) * size + from, (row + 1) * size + to).some((cell) => cell.room) : row > 0 && cells.slice((row - 1) * size + from, (row - 1) * size + to).some((cell) => cell.room));
          const limit = half - wide / 2 + 0.3;
          const slack = Math.max(0, (to - from - wide) / 2);
          (line && !isOuter ? [0, 0.3] : [0]).forEach((lift) => {
            const y = half - line + (line === size ? below : line ? lift - 0.17 : above);
            const covered = (x) => cells.filter((cell) => cell.row === (lift ? line - 1 : line) && Math.abs(cell.col + 0.5 - half - x) < (wide + 0.7) / 2)
              .reduce((sum, { kind, isOpen }) => sum + (!kind || FLAT.has(kind) || kind === 'puddle' ? 0.12 : LOW.has(kind) && !lift ? 0.1 : isOpen ? 0.3 : 0.42), lift / 4);
            [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2].filter((shift) => Math.abs(shift) <= slack).forEach((shift) => {
              const x = Math.max(-limit, Math.min(limit, (from + to) / 2 - half + shift));
              const clash = taken.slice(1).some((some) => Math.abs(some.x - x) < (some.wide + wide) / 2 + 0.05 && Math.abs(some.y - y) < tall + 0.05);
              choices.push({ x, y, wide, title, score: Math.min(0, to - from - wide) * 3 + (isOuter ? 1.6 : 0) + (isLow ? 0.5 : 0) - Math.abs(shift) * 0.2 - covered(x) - (clash ? 50 : 0) });
            });
          });
        }
      }
    }
    const best = choices.sort((one, other) => other.score - one.score)[0];
    taken.push(best);
    return best;
  });
  const [north, ...poles] = taken.slice(0, 4);
  const beside = rooms.filter(({ y }) => y > half - 0.5);
  const room = (x) => Math.min(0.04, ...beside.map((some) => Math.abs(some.x - x) - (some.wide + north.wide) / 2));
  const steps = Array.from({ length: size }, (_, i) => aside + (i % 2 ? 1 : -1) * Math.ceil(i / 2)).filter((x) => Math.abs(x) < half);
  north.x = steps.reduce((best, x) => (room(x) > room(best) + 0.01 ? x : best));
  return [...rooms, north, ...poles];
}
export { raiseWalls, scatter, WALL };
