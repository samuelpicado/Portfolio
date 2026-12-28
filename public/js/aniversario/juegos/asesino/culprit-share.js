const OUT = -1;
const PLACE = 'aniversario-apuntes';
const KEY = /^([sxnc])(\d+)$/;

export const beginCase = (file, first) => ({
  file, spots: file.cast.map(() => OUT), crosses: [], notes: {}, strikes: [], cleared: [], owners: {}, points: [0, 0], turn: first, spent: 0, hints: 0, misses: 0,
});
export const publicOf = ({
  crosses, notes, spent, ...rest
}) => rest;

const isClash = (cells, one, other) => cells[one].row === cells[other].row || cells[one].col === cells[other].col;
export function gather(flat, cells, count) {
  const spots = Array.from({ length: count }, () => OUT);
  const [crosses, cleared, notes] = [[], [], {}];
  Object.entries(flat).reverse().forEach(([key, value]) => {
    const [, sort, digits] = KEY.exec(key) ?? [];
    const id = Number(digits);
    if (sort === 's' && !spots.some((cell) => cell >= 0 && isClash(cells, cell, value))) spots[id] = value;
    if (sort === 'x') crosses.push(id);
    if (sort === 'n') notes[id] = value;
    if (sort === 'c') cleared.push(id);
  });
  return {
    spots, crosses: crosses.sort((one, other) => one - other), notes, cleared: cleared.sort((one, other) => one - other), hints: flat.hints ?? 0, misses: flat.misses ?? 0,
  };
}
function spread({
  spots, crosses, notes, cleared, hints, misses,
}) {
  return Object.fromEntries([
    ...spots.flatMap((cell, who) => (cell >= 0 ? [[`s${who}`, cell]] : [])),
    ...crosses.map((cell) => [`x${cell}`, 1]),
    ...Object.entries(notes).map(([cell, list]) => [`n${cell}`, list]),
    ...cleared.map((who) => [`c${who}`, 1]),
    ...(hints ? [['hints', hints]] : []),
    ...(misses ? [['misses', misses]] : []),
  ]);
}
const isSame = (one, other) => JSON.stringify(one ?? null) === JSON.stringify(other ?? null);
export function changesOf(flat, state) {
  const next = spread(state);
  const gone = Object.keys(flat).filter((key) => KEY.test(key) && !(key in next)).map((key) => [key, null]);
  return Object.fromEntries([...gone, ...Object.entries(next).filter(([key, value]) => !isSame(flat[key], value))]);
}

export function remember(entry, flat, set) {
  Object.entries(set).forEach(([key, value]) => {
    if (!KEY.test(key)) return;
    entry[key] = [entry[key] ? entry[key][0] : flat[key] ?? null, value];
  });
}
export function takeBack(entry, flat, cells) {
  const set = Object.fromEntries(Object.entries(entry).filter(([key, [, now]]) => isSame(flat[key], now)).map(([key, [before]]) => [key, before]));
  const left = Object.entries(flat).filter(([key]) => key[0] === 's' && KEY.test(key) && !(key in set)).map(([, cell]) => cell);
  Object.entries(set).forEach(([key, value]) => {
    if (key[0] === 's' && value !== null && left.some((cell) => isClash(cells, cell, value))) delete set[key];
  });
  return set;
}

export function readNotes(id) {
  try {
    const found = JSON.parse(localStorage.getItem(PLACE));
    if (found?.id === id) return { crosses: found.crosses, notes: found.notes };
  } catch {}
  return { crosses: [], notes: {} };
}
export function writeNotes(id, { crosses, notes }) {
  try { localStorage.setItem(PLACE, JSON.stringify({ id, crosses, notes })); } catch {}
}
