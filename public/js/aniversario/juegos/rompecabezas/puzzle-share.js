import { dice } from '../../comun/dice.js';
import { shuffled } from '../base/shuffle.js';

const FINE = 1e4;
const HOME = 'h.';
const GROUP = 'g.';

export const round = (value) => Math.round(value * FINE) / FINE;
const newName = () => `${GROUP}${Math.random().toString(36).slice(2, 6)}`;
const isGroup = (name) => name.startsWith(GROUP);
const homeOf = (pieces) => Object.fromEntries(pieces.map((index) => [`${HOME}${index}`, 1]));

export function beginTable({
  photo, size, columns, rows, seed, kept,
}) {
  const { home = [], groups = [], spent = 0 } = kept ?? {};
  return {
    photo, size, columns, rows, seed, spent, ...homeOf(home),
    ...Object.fromEntries(groups.map(([x, y, turn, ...pieces], i) => [`${GROUP}${i}`, [round(x), round(y), round(turn), null, ...pieces]])),
  };
}

export function readTable(flat) {
  const home = new Set();
  const owners = new Map();
  const groups = new Set();
  Object.entries(flat).forEach(([name, value]) => {
    if (name.startsWith(HOME)) home.add(Number(name.slice(HOME.length)));
    if (!isGroup(name)) return;
    const [x, y, turn, by, ...pieces] = value;
    const list = new Set(pieces);
    pieces.forEach((index) => {
      const old = owners.get(index);
      if (!old || !groups.delete(old)) return;
      old.list.forEach((some) => list.add(some));
    });
    const group = {
      x, y, turn, by, list,
    };
    list.forEach((index) => owners.set(index, group));
    groups.add(group);
  });
  groups.forEach((group) => {
    if (![...group.list].some((index) => home.has(index))) return;
    group.list.forEach((index) => home.add(index));
    groups.delete(group);
  });
  return { home: [...home], groups: [...groups].map((group) => ({ ...group, list: [...group.list] })) };
}

function without(flat, pieces) {
  const list = new Set(pieces);
  return Object.fromEntries(Object.entries(flat).filter(([name, value]) => isGroup(name) && value.slice(4).some((index) => list.has(index))).map(([name]) => [name, null]));
}
export const placed = (flat, {
  x, y, turn, pieces,
}, by) => ({ ...without(flat, pieces), [newName()]: [round(x), round(y), round(turn), by, ...pieces] });
export const landed = (flat, pieces) => ({ ...without(flat, pieces), ...homeOf(pieces) });
export const boxed = (flat, pieces) => without(flat, pieces);

export function keptOf(flat) {
  const { columns, rows, seed, spent } = flat;
  const { home, groups } = readTable(flat);
  const out = new Set([...home, ...groups.flatMap(({ list }) => list)]);
  return {
    columns, rows, seed, spent, home,
    groups: groups.map(({
      x, y, turn, list,
    }) => [x, y, turn, ...list]),
    box: shuffled(Array(columns * rows).keys(), dice(seed)).filter((index) => !out.has(index)),
  };
}
