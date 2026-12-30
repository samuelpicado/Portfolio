import { begin, giverOf, HANDS, itemsOf } from './rules-room.js';

const USED = 2;

export function gather(file, flat) {
  const state = begin();
  file.locks.forEach(({ id }) => { if (flat[`o${id}`]) state.opened[id] = true; });
  itemsOf(file).forEach((item) => {
    const giver = giverOf(file, item);
    if (!state.opened[giver.id]) return;
    const at = flat[`i-${item}`];
    state.items[item] = at === USED ? 'used' : HANDS.includes(at) ? at : giver.room;
  });
  file.locks.forEach(({ id }) => { if (flat[`p${id}`]) state.helped[id] = flat[`p${id}`]; });
  return { ...state, hints: flat.hints ?? 0, spent: flat.spent ?? 0 };
}
function spread(file, state) {
  return Object.fromEntries([
    ...Object.keys(state.opened).map((id) => [`o${id}`, 1]),
    ...Object.entries(state.items).flatMap(([item, at]) => (at === giverOf(file, item).room ? [] : [[`i-${item}`, at === 'used' ? USED : at]])),
    ...Object.entries(state.helped).map(([id, level]) => [`p${id}`, level]),
    ...(state.hints ? [['hints', state.hints]] : []),
  ]);
}
export function changesOf(file, flat, state) {
  const next = spread(file, state);
  const back = Object.keys(flat).filter((key) => key.startsWith('i-') && !(key in next)).map((key) => [key, giverOf(file, key.slice(2)).room]);
  return Object.fromEntries([...back.filter(([key, at]) => flat[key] !== at), ...Object.entries(next).filter(([key, value]) => flat[key] !== value)]);
}
