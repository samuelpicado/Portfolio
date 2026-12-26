export const END = 63;
export const HEARTS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
export const SPECIAL = { 6: 'bridge', 12: 'bridge', 19: 'inn', 26: 'dice', 31: 'well', 42: 'maze', 53: 'dice', 56: 'jail', 58: 'broken', 63: 'goal' };
const OTHER = { 6: 12, 12: 6, 26: 53, 53: 26 };
const HELD = { inn: 1, well: 2, jail: 2 };
export const KISSES = 2;

export const kindOf = (cell) => SPECIAL[cell] ?? (HEARTS.includes(cell) ? 'heart' : 'plain');
export const begin = ({ first }) => ({ at: [0, 0], held: [0, 0], kisses: [KISSES, KISSES], rolls: [0, 0], side: first });

export function walk(from, count) {
  const steps = [];
  let [cell, way] = [from, 1];
  for (let i = 0; i < count; i += 1) {
    if (cell === END) way = -1;
    cell += way;
    steps.push(cell);
  }
  return steps;
}

export function effect(cell) {
  const kind = kindOf(cell);
  if (kind === 'heart') return { kind, to: HEARTS[HEARTS.indexOf(cell) + 1] ?? END, isAgain: cell !== HEARTS.at(-1) };
  if (kind === 'bridge' || kind === 'dice') return { kind, to: OTHER[cell], isAgain: true };
  if (HELD[kind]) return { kind, held: HELD[kind] };
  if (kind === 'maze') return { kind, to: 30 };
  if (kind === 'broken') return { kind, to: 1 };
  return { kind };
}

export function spiral(wide, tall) {
  const [taken, cells] = [new Set(), []];
  const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let [x, y, way] = [0, 0, 0];
  const isFree = (left, up) => left >= 0 && up >= 0 && left < wide && up < tall && !taken.has(up * wide + left);
  while (cells.length < wide * tall) {
    cells.push([x, y]);
    taken.add(y * wide + x);
    if (!isFree(x + ways[way][0], y + ways[way][1])) way = (way + 1) % 4;
    x += ways[way][0];
    y += ways[way][1];
  }
  return cells;
}
