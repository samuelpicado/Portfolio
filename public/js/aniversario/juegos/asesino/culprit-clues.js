import { PEOPLE, traitsOf } from './culprit-people.js';
import { KINDS, SCENES } from './culprit-scenes.js';

const SIGNS = Object.fromEntries(Object.entries(KINDS).map(([kind, { sign }]) => [sign, kind]));
const STEPS = {
  n: [-1, 0], s: [1, 0], e: [0, 1], w: [0, -1],
};
const WAYS = {
  n: 'norte', s: 'sur', e: 'este', w: 'oeste',
};
const TRAITS = { glasses: 'usaba *lentes*', beard: 'tenía *barba*', hat: 'llevaba *sombrero* o *gorra*' };
const NUMBERS = ['', 'otra persona', 'otras dos personas', 'otras tres personas', 'otras cuatro personas'];

const plans = new Map();
export function planOf(id) {
  if (plans.has(id)) return plans.get(id);
  const scene = SCENES.find((some) => some.id === id);
  const size = scene.plan.length;
  const cells = Array.from({ length: size * size }, (_, at) => {
    const [row, col] = [Math.floor(at / size), at % size];
    const room = scene.plan[row][col];
    const kind = SIGNS[scene.things[row][col]];
    return {
      at, row, col, kind, room: room === '.' ? undefined : room, isOpen: room !== '.' && (!kind || Boolean(KINDS[kind].isOpen)),
    };
  });
  const beside = ({ row, col }, way) => {
    const [to, side] = [row + STEPS[way][0], col + STEPS[way][1]];
    return to < 0 || side < 0 || to >= size || side >= size ? undefined : cells[to * size + side];
  };
  cells.forEach((cell) => {
    cell.sides = Object.fromEntries(Object.keys(STEPS).map((way) => {
      const next = beside(cell, way);
      return [way, cell.room && next?.room === cell.room ? next : undefined];
    }));
  });
  let groups = 0;
  cells.forEach((cell) => {
    if (!cell.kind || cell.group !== undefined) return;
    groups += 1;
    cell.group = groups;
    const waiting = [cell];
    while (waiting.length && KINDS[cell.kind].isLong) {
      Object.values(waiting.pop().sides).forEach((next) => {
        if (next?.kind !== cell.kind || next.group !== undefined) return;
        next.group = groups;
        waiting.push(next);
      });
    }
  });
  cells.forEach((cell) => {
    const {
      n, s, e, w,
    } = cell.sides;
    cell.isCorner = (!n || !s) && (!e || !w);
    cell.isInner = Boolean(n && s && e && w);
    cell.isClear = cell.isInner && [n.sides.e, n.sides.w, s.sides.e, s.sides.w].every(Boolean);
    cell.near = new Set([n, s, e, w].filter((next) => next?.kind && next.group !== cell.group).map(({ kind }) => kind));
  });
  const fixed = cells.filter(({ kind }) => kind && !KINDS[kind].isOpen);
  const lines = ['row', 'col'].map((axis) => Array.from({ length: size }, (_, line) => fixed.filter((cell) => cell[axis] === line)));
  const plan = {
    id, scene, size, cells, beside, lines, open: cells.filter(({ isOpen }) => isOpen).map(({ at }) => at),
  };
  plans.set(id, plan);
  return plan;
}

const has = (axis) => (cell, kind, { lines }) => lines[axis][axis ? cell.col : cell.row].some((some) => some.kind === kind);
const away = (axis) => (cell, kind, plan) => has(axis)(cell, kind, plan) && !plan.lines[axis][axis ? cell.col : cell.row].some((some) => some.kind === kind && some.room === cell.room);
export const OWN = {
  on: (cell, kind) => cell.kind === kind,
  onlyOn: (cell, kind) => cell.kind === kind,
  by: (cell, kind) => cell.near.has(kind),
  in: (cell, room) => cell.room === room,
  out: (cell, room) => cell.room !== room,
  corner: (cell) => cell.isCorner,
  inner: (cell) => cell.isInner,
  row: (cell, line) => cell.row === line - 1,
  col: (cell, line) => cell.col === line - 1,
  rowHas: has(0),
  colHas: has(1),
  rowAway: away(0),
  colAway: away(1),
};
export const SHARED = {
  n: (one, other) => one.row < other.row,
  s: (one, other) => one.row > other.row,
  e: (one, other) => one.col > other.col,
  w: (one, other) => one.col < other.col,
  n1: (one, other) => one.row === other.row - 1,
  s1: (one, other) => one.row === other.row + 1,
  e1: (one, other) => one.col === other.col + 1,
  w1: (one, other) => one.col === other.col - 1,
  with: (one, other) => one.room === other.room,
  diag: (one, other) => Math.abs(one.row - other.row) === 1 && Math.abs(one.col - other.col) === 1,
};

export const isOwn = ([sort]) => sort in OWN;
export const isShared = ([sort]) => sort in SHARED;
export const personOf = (file, who) => PEOPLE[file.cast[who]];
export const traitOf = (file, who, trait) => traitsOf(personOf(file, who))[trait];

const thing = (kind) => {
  const [first, ...rest] = KINDS[kind].a.split(' ');
  return rest.length ? `${first} *${rest.join(' ')}*` : `*${first}*`;
};
const roomName = (file, room) => `*${planOf(file.scene).scene.rooms[room][0]}*`;
export const of = (name) => name.replace(/^el /, 'del ').replace(/^(la|las|los) /, 'de $1 ');

function part(file, who, [sort, value]) {
  const ending = personOf(file, who).isShe ? 'a' : 'o';
  const name = () => `*${personOf(file, value).name}*`;
  if (sort === 'on') return KINDS[value].on;
  if (sort === 'by') return `junto a ${thing(value)}`;
  if (sort === 'in') return `en ${roomName(file, value)}`;
  if (sort === 'corner') return 'en una *esquina* de su zona';
  if (sort === 'row') return `en la *fila ${value}*`;
  if (sort === 'col') return `en la *columna ${value}*`;
  if (sort === 'with') return `en la *misma zona* que ${name()}`;
  if (sort === 'diag') return `pegad${ending} en *diagonal* a ${name()}`;
  if (sort === 'alone') return `*sol${ending}* en su zona`;
  if (sort === 'company') return `con alguien que ${TRAITS[value]}`;
  if (sort in WAYS) return `al *${WAYS[sort]}* de ${name()}`;
  if (sort[0] in WAYS && sort[1] === '1') return `una ${'ns'.includes(sort[0]) ? 'fila' : 'columna'} *justo al ${WAYS[sort[0]]}* de ${name()}`;
  return undefined;
}
function whole(file, who, [sort, value]) {
  const isShe = personOf(file, who).isShe;
  if (sort === 'onlyOn') return `Era la *única* persona ${KINDS[value].on}.`;
  if (sort === 'inner') return 'No tocaba *ninguna pared*.';
  if (sort === 'rowHas') return `En su fila había ${thing(value).replace(/^la /, '')}.`;
  if (sort === 'colHas') return `En su columna había ${thing(value).replace(/^la /, '')}.`;
  if (sort === 'rowAway') return `En su fila había ${thing(value).replace(/^la /, '')}, pero en *otra zona*.`;
  if (sort === 'colAway') return `En su columna había ${thing(value).replace(/^la /, '')}, pero en *otra zona*.`;
  if (sort === 'crowd') return `En su zona había *${NUMBERS[value]}*.`;
  if (sort === 'out') return `No estaba en ${roomName(file, value)}.`;
  if (sort === 'duo') return `Es la víctima. Estaba *a solas* con quien ${isShe ? 'la' : 'lo'} mató.`;
  return undefined;
}
export function tell(file, who, clue = file.clues[who]) {
  const not = clue.length > 1 && clue.find(([sort]) => sort === 'out');
  const place = clue.find(([sort]) => sort === 'in');
  const isCorner = clue.some(([sort]) => sort === 'corner');
  const parts = clue.filter((atom) => atom !== place).map((atom) => part(file, who, atom)).filter(Boolean);
  if (place && isCorner) parts[0] = `en una *esquina* de ${roomName(file, place[1])}`.replace('de *el ', 'del *');
  else if (place) parts.splice(0, parts.length, [part(file, who, place), ...parts].join(', '));
  const isJoined = parts.length > 0 && not;
  const rest = clue.filter((atom) => !(isJoined && atom === not)).map((atom) => whole(file, who, atom)).filter(Boolean);
  const first = parts.length ? [`Estaba ${parts.join(' y ')}${isJoined ? `, pero no en ${roomName(file, not[1])}` : ''}.`] : [];
  return [...first, ...rest].join(' ');
}
export const plain = (text) => text.replaceAll('*', '');
