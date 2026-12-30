import { GRID, WIDTHS } from './sketch-ink.js';

export const CELLS = 376;
const UNIT = GRID / CELLS;
const GAPS = [5, 3, 1, 0];
const CORNER = 4;
const [WALL, OPEN] = [1, 0];

export function createMask() {
  const wall = new Uint8Array(CELLS * CELLS);

  function draw({ tool, size, points }) {
    const value = tool === 'eraser' ? OPEN : WALL;
    const r = Math.max(tool === 'eraser' ? 0 : 0.8, (WIDTHS[tool][size] / 2) / UNIT);
    points.forEach(([x, y], i) => {
      const [fx, fy] = points[i - 1] ?? points[i];
      const [ax, ay, bx, by] = [fx / UNIT, fy / UNIT, x / UNIT, y / UNIT];
      const [dx, dy] = [bx - ax, by - ay];
      const long = dx * dx + dy * dy;
      const [left, right] = [Math.max(0, Math.floor(Math.min(ax, bx) - r)), Math.min(CELLS - 1, Math.ceil(Math.max(ax, bx) + r))];
      const [top, bottom] = [Math.max(0, Math.floor(Math.min(ay, by) - r)), Math.min(CELLS - 1, Math.ceil(Math.max(ay, by) + r))];
      for (let row = top; row <= bottom; row += 1) {
        for (let column = left; column <= right; column += 1) {
          const [px, py] = [column + 0.5 - ax, row + 0.5 - ay];
          const part = long ? Math.max(0, Math.min(1, (px * dx + py * dy) / long)) : 0;
          const [ox, oy] = [px - dx * part, py - dy * part];
          if (ox * ox + oy * oy <= r * r) wall[row * CELLS + column] = value;
        }
      }
    });
  }

  function spread(from, times) {
    if (!times) return from;
    const away = new Uint8Array(from.length);
    for (let i = 0; i < from.length; i += 1) {
      const before = Math.min(i % CELLS ? away[i - 1] : 99, i >= CELLS ? away[i - CELLS] : 99);
      away[i] = from[i] ? 0 : Math.min(99, before + 1);
    }
    for (let i = from.length - 1; i >= 0; i -= 1) {
      const after = Math.min(i % CELLS < CELLS - 1 ? away[i + 1] : 99, i < from.length - CELLS ? away[i + CELLS] : 99);
      if (after + 1 < away[i]) away[i] = after + 1;
    }
    for (let i = 0; i < away.length; i += 1) away[i] = Number(away[i] <= times);
    return away;
  }

  function flood(start, blocked) {
    const region = new Uint8Array(wall.length);
    const list = [start];
    region[start] = 1;
    while (list.length) {
      const i = list.pop();
      const column = i % CELLS;
      const visit = (next) => {
        if (region[next] || blocked[next]) return;
        region[next] = 1;
        list.push(next);
      };
      if (column) visit(i - 1);
      if (column < CELLS - 1) visit(i + 1);
      if (i >= CELLS) visit(i - CELLS);
      if (i < wall.length - CELLS) visit(i + CELLS);
    }
    return region;
  }

  function fill([x, y]) {
    const at = [Math.min(CELLS - 1, Math.floor(x / UNIT)), Math.min(CELLS - 1, Math.floor(y / UNIT))];
    const start = at[1] * CELLS + at[0];
    if (wall[start]) return undefined;
    for (const gap of GAPS) {
      const blocked = spread(wall, gap);
      if (blocked[start]) continue;
      const region = flood(start, blocked);
      let edge = [];
      for (let i = 0; i < region.length; i += 1) if (region[i]) edge.push(i);
      for (let turn = 0; turn < (gap && gap + CORNER); turn += 1) {
        const next = [];
        edge.forEach((i) => {
          const column = i % CELLS;
          [column ? i - 1 : -1, column < CELLS - 1 ? i + 1 : -1, i - CELLS, i + CELLS].forEach((some) => {
            if (some < 0 || some >= region.length || region[some] || wall[some] || (turn >= gap && !blocked[some])) return;
            region[some] = 1;
            next.push(some);
          });
        });
        edge = next;
      }
      return spread(region, 1);
    }
    return undefined;
  }

  return { draw, fill, clear: () => wall.fill(OPEN) };
}
