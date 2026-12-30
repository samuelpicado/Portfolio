export const LENGTHS = { short: 2, normal: 3, long: 4 };
export const SIZE = 5;
export const HANDS = [0, 1];

export const DEVICES = {
  chest: { spot: 'floor', clues: ['vases', 'clock', 'board'] },
  safe: { spot: 'floor', clues: ['dance'], item: 'knob' },
  chimes: { spot: 'floor', clues: ['musicbox'], item: 'mallet' },
  maze: { spot: 'floor', clues: ['plan'], item: 'marble' },
  drums: { spot: 'wall', clues: ['lantern', 'stars'] },
  books: { spot: 'wall', clues: ['pennants'], item: 'book' },
  keys: { spot: 'wall', clues: ['sketch'] },
  levers: { spot: 'wall', clues: ['painting', 'dollhouse'], item: 'fuse' },
};
export const CLUES = {
  vases: { spot: 'floor', item: 'can' },
  clock: { spot: 'wall', item: 'hand' },
  board: { spot: 'wall', item: 'torch' },
  dance: { spot: 'wall' },
  musicbox: { spot: 'floor', item: 'crank' },
  plan: { spot: 'wall' },
  lantern: { spot: 'floor', item: 'bulb' },
  stars: { spot: 'floor', item: 'lens' },
  pennants: { spot: 'high' },
  sketch: { spot: 'wall', item: 'duster' },
  painting: { spot: 'wall' },
  dollhouse: { spot: 'floor' },
};
export const ROOM = { wall: 4, floor: 4, high: 1 };
export const EMBLEMS = ['octopus', 'cat', 'moon', 'anchor', 'mushroom', 'snail', 'fish', 'butterfly', 'owl', 'cactus'];
export const PLACES = ['theatre', 'greenhouse', 'attic', 'clockwork', 'library', 'music'];
export const COLORS = ['red', 'yellow', 'green', 'blue', 'purple', 'white'];
export const GLYPHS = ['heart', 'star', 'drop', 'sun', 'cloud', 'boat', 'flower', 'umbrella', 'spiral', 'waves', 'hourglass', 'branch', 'ladder', 'knot', 'arrow', 'eye'];
const CLEAR = 8;
export const BOWS = ['heart', 'clover', 'ring', 'diamond'];
export const METALS = ['gold', 'silver', 'copper'];
export const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function chance(seed) {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const below = (many) => Math.floor(next() * many);
  const shuffled = (list) => {
    const mixed = [...list];
    for (let i = mixed.length - 1; i > 0; i -= 1) {
      const j = below(i + 1);
      [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
    }
    return mixed;
  };
  return { next, below, shuffled, pick: (list) => list[below(list.length)], among: (list, many) => shuffled(list).slice(0, many) };
}

export function carve(luck) {
  const open = Array.from({ length: SIZE * SIZE }, () => [false, false, false, false]);
  const seen = new Set([luck.below(SIZE * SIZE)]);
  const path = [...seen];
  while (path.length) {
    const at = path.at(-1);
    const [x, y] = [at % SIZE, Math.floor(at / SIZE)];
    const ways = luck.shuffled([0, 1, 2, 3]).filter((way) => {
      const [nx, ny] = [x + WAYS[way][0], y + WAYS[way][1]];
      return nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && !seen.has(ny * SIZE + nx);
    });
    if (!ways.length) path.pop();
    else {
      const [way] = ways;
      const next = at + WAYS[way][0] + WAYS[way][1] * SIZE;
      open[at][way] = true;
      open[next][(way + 2) % 4] = true;
      seen.add(next);
      path.push(next);
    }
  }
  return open;
}

export function routeOf(open, from, to) {
  const before = new Map([[from, undefined]]);
  const line = [from];
  for (const at of line) {
    if (at === to) break;
    open[at].forEach((isOpen, way) => {
      const next = at + WAYS[way][0] + WAYS[way][1] * SIZE;
      if (!isOpen || before.has(next)) return;
      before.set(next, at);
      line.push(next);
    });
  }
  const route = [];
  for (let at = to; at !== undefined; at = before.get(at)) route.unshift(at);
  return route;
}

const apart = (hour, minute) => Math.abs(((((hour % 12) * 30 - minute * 5.5) % 360) + 540) % 360 - 180);
const ANSWERS = {
  chest(luck, clue) {
    if (clue === 'clock') {
      let [hour, minute] = [1 + luck.below(12), luck.below(12) * 5];
      while (apart(hour, minute) < 45) [hour, minute] = [1 + luck.below(12), luck.below(12) * 5];
      return { digits: [Math.floor(hour / 10), hour % 10, Math.floor(minute / 10), minute % 10], hour, minute };
    }
    const colors = luck.among(COLORS, 4);
    const digits = colors.map(() => (clue === 'vases' ? 1 + luck.below(7) : luck.below(10)));
    return { digits, colors, shown: luck.shuffled([0, 1, 2, 3]) };
  },
  safe(luck) {
    const first = luck.below(2) ? 1 : -1;
    return { turns: [0, 1, 2].map((i) => ({ way: i % 2 ? -first : first, steps: 2 + luck.below(7) })) };
  },
  chimes(luck) {
    const notes = [];
    while (notes.length < 5) {
      const note = luck.below(6);
      if (note !== notes.at(-1) && notes.filter((some) => some === note).length < 2) notes.push(note);
    }
    return { notes, colors: luck.shuffled(COLORS) };
  },
  maze(luck) {
    for (;;) {
      const open = carve(luck);
      const [from, to] = [luck.below(SIZE), SIZE * (SIZE - 1) + luck.below(SIZE)];
      const route = routeOf(open, from, to);
      if (route.length > 8 && route.length < 16) {
        const studs = luck.among([...open.keys()].filter((at) => at !== from && at !== to), 3);
        return { open, from, to, route, studs: studs.map((at, i) => ({ at, color: ['red', 'yellow', 'blue'][i] })) };
      }
    }
  },
  drums(luck) {
    const set = luck.shuffled([...luck.among(GLYPHS.slice(0, CLEAR), 4), ...luck.among(GLYPHS.slice(CLEAR), 4)]);
    const symbols = luck.among([0, 1, 2, 3, 4, 5, 6, 7], 4);
    return { set, symbols, start: symbols.map((symbol) => (symbol + 1 + luck.below(7)) % 8) };
  },
  books(luck) {
    const shelf = luck.shuffled(COLORS);
    return { shelf, order: luck.among(COLORS, 5), missing: luck.below(6) };
  },
  keys(luck) {
    const all = BOWS.flatMap((bow) => [1, 2, 3].flatMap((teeth) => [1, 2].map((rings) => ({ bow, teeth, rings }))));
    const chosen = luck.pick(all);
    const like = (key) => ['bow', 'teeth', 'rings'].filter((name) => key[name] === chosen[name]).length;
    const others = luck.shuffled(all.filter((key) => key !== chosen));
    const near = others.filter((key) => like(key) === 2).slice(0, 5);
    const list = luck.shuffled([chosen, ...near, ...others.filter((key) => !near.includes(key)).slice(0, 11 - near.length)]);
    return { keys: list.map((key) => ({ ...key, metal: luck.pick(METALS) })), right: list.indexOf(chosen) };
  },
  levers(luck) {
    const many = 3 + luck.below(3);
    const lit = new Set(luck.among([0, 1, 2, 3, 4, 5, 6, 7], many));
    return { on: Array.from({ length: 8 }, (_, i) => lit.has(i)) };
  },
};

function choose(luck, stages) {
  const kinds = Object.keys(DEVICES);
  const floors = luck.shuffled(kinds.filter((kind) => DEVICES[kind].spot === 'floor'));
  const walls = luck.shuffled(kinds.filter((kind) => DEVICES[kind].spot === 'wall'));
  const locks = [];
  for (let stage = 0; stage < stages; stage += 1) {
    const pair = stage % 2 ? [walls.pop(), floors.pop()] : [floors.pop(), walls.pop()];
    luck.shuffled(pair).forEach((kind, room) => locks.push({ id: locks.length, kind, room, stage, clue: luck.pick(DEVICES[kind].clues) }));
  }
  return locks;
}

function seated(luck, locks) {
  const rooms = HANDS.map(() => ({ wall: [], floor: [], high: [] }));
  locks.forEach(({ id, kind, clue, room }) => {
    rooms[room][DEVICES[kind].spot].push({ id, isClue: false });
    rooms[1 - room][CLUES[clue].spot].push({ id, isClue: true });
  });
  if (rooms.some((room) => Object.entries(ROOM).some(([spot, most]) => room[spot].length > most))) return undefined;
  return rooms.map((room) => Object.fromEntries(Object.entries(ROOM).map(([spot, most]) => {
    const free = Array.from({ length: most }, (_, i) => room[spot][i] ?? null);
    return [spot, luck.shuffled(free)];
  })));
}

function needs(luck, locks) {
  locks.forEach((lock) => {
    if (!lock.stage) return;
    const ways = [];
    if (DEVICES[lock.kind].item) ways.push({ item: DEVICES[lock.kind].item, isClue: false, room: lock.room });
    if (CLUES[lock.clue].item) ways.push({ item: CLUES[lock.clue].item, isClue: true, room: 1 - lock.room });
    lock.need = luck.pick(ways);
  });
  return locks.every(({ stage, need }) => !stage || need);
}

function hide(luck, locks, stages) {
  for (let stage = 0; stage < stages; stage += 1) {
    const givers = locks.filter((lock) => lock.stage === stage);
    if (stage === stages - 1) {
      givers.forEach((lock) => { lock.gives = `half${lock.room}`; });
      continue;
    }
    const wanted = locks.filter((lock) => lock.stage === stage + 1).map(({ need }) => need);
    const isApart = ([one, other]) => Number(one.room !== givers[0].room) + Number(other.room !== givers[1].room);
    const flipped = [...wanted].reverse();
    const best = isApart(wanted) === isApart(flipped) ? luck.pick([wanted, flipped]) : isApart(wanted) > isApart(flipped) ? wanted : flipped;
    givers.forEach((lock, i) => { lock.gives = best[i].item; });
  }
}

export function openRoom({ level, seed }) {
  const stages = LENGTHS[level] ?? LENGTHS.normal;
  for (let round = 0; ; round += 1) {
    const luck = chance((seed + Math.imul(round, 7919)) >>> 0);
    const locks = choose(luck, stages);
    if (!needs(luck, locks)) continue;
    const spots = seated(luck, locks);
    if (!spots) continue;
    hide(luck, locks, stages);
    const emblems = luck.among(EMBLEMS, locks.length);
    locks.forEach((lock, i) => {
      lock.emblem = emblems[i];
      lock.answer = ANSWERS[lock.kind](luck, lock.clue);
    });
    return { seed, level, stages, places: luck.among(PLACES, 2), locks, spots, decor: luck.below(1e6) };
  }
}

export const itemsOf = (file) => file.locks.map(({ gives }) => gives);
export const giverOf = (file, item) => file.locks.find(({ gives }) => gives === item);
export const userOf = (file, item) => file.locks.find(({ need }) => need?.item === item);
export const roomFor = (file, item) => (item.startsWith('half') ? Number(item.at(-1)) : userOf(file, item).need.room);

export const begin = () => ({ opened: {}, items: {}, helped: {}, hints: 0, spent: 0, turned: [0, 0] });
export const isReady = (state, { need }) => !need || state.items[need.item] === 'used';
export const isAble = (state, lock) => !state.opened[lock.id] && isReady(state, lock);
export const heldBy = (state, room) => Object.keys(state.items).filter((item) => state.items[item] === room);
export const leftOf = (file, state) => file.locks.filter(({ id }) => !state.opened[id]).length;
export const isKeyed = (state, room) => state.items[`half${room}`] === 'used';

export function unlock(file, state, id) {
  const lock = file.locks[id];
  if (state.opened[id] || (!lock.need?.isClue && !isReady(state, lock))) return state;
  return { ...state, opened: { ...state.opened, [id]: true }, items: { ...state.items, [lock.gives]: lock.room } };
}
export const hand = (state, item) => (HANDS.includes(state.items[item]) ? { ...state, items: { ...state.items, [item]: 1 - state.items[item] } } : state);
export function fit(file, state, item) {
  return state.items[item] === roomFor(file, item) ? { ...state, items: { ...state.items, [item]: 'used' } } : state;
}

export function solve(file) {
  let state = begin();
  const steps = [];
  for (let i = 0; i < 60; i += 1) {
    const lock = file.locks.find((some) => isAble(state, some));
    if (lock) {
      state = unlock(file, state, lock.id);
      steps.push(`open ${lock.id}`);
      continue;
    }
    const item = Object.keys(state.items).find((some) => state.items[some] !== 'used');
    if (!item) break;
    if (state.items[item] !== roomFor(file, item)) {
      state = hand(state, item);
      steps.push(`hand ${item}`);
    } else {
      state = fit(file, state, item);
      steps.push(`fit ${item}`);
    }
  }
  return { isSolved: !leftOf(file, state) && HANDS.every((room) => isKeyed(state, room)), steps };
}

export function nextStep(file, state, room, focus) {
  const open = file.locks.filter(({ id }) => !state.opened[id]);
  if (!open.length || HANDS.every((some) => isKeyed(state, some))) {
    const missing = HANDS.find((some) => !isKeyed(state, some));
    return missing === undefined ? { sort: 'door' } : { sort: 'half', room: missing, holder: state.items[`half${missing}`] };
  }
  const lock = open.find(({ id }) => id === focus) ?? open.filter((some) => isReady(state, some)).sort((one, other) => Number(other.room === room) - Number(one.room === room) || one.stage - other.stage)[0] ?? open[0];
  if (isReady(state, lock)) return { sort: 'lock', lock };
  const { item } = lock.need;
  const holder = state.items[item];
  if (holder === undefined) return { sort: 'search', lock, item, giver: giverOf(file, item) };
  return holder === lock.need.room ? { sort: 'fit', lock, item } : { sort: 'hand', lock, item, holder };
}
