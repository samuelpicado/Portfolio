import {
  isOwn, isShared, OWN, personOf, plain, planOf, SHARED, tell, traitOf,
} from './culprit-clues.js';
import { MOTIVES, PEOPLE, traitsOf } from './culprit-people.js';
import { SCENES } from './culprit-scenes.js';

const TRIES = 2;
const PATIENCE = 2600;
const MANY = 24;
const LONGEST = 6000;
const AXES = ['row', 'col'];
export const LEVELS = {
  easy: {
    size: 6, tier: 3, start: 1, twice: 0.34, weights: { on: 9, by: 9, in: 5, corner: 5, row: 3, col: 3, onlyOn: 2, n: 3, s: 3, e: 3, w: 3, alone: 2 },
  },
  normal: {
    size: 7, tier: 4, start: 3, twice: 0.3, weights: { on: 7, by: 8, in: 4, corner: 5, inner: 3, row: 2, col: 2, rowHas: 2, colHas: 2, onlyOn: 3, n: 4, s: 4, e: 4, w: 4, n1: 2, s1: 2, e1: 2, w1: 2, with: 3, alone: 3, company: 3 },
  },
  hard: {
    size: 8, tier: 5, start: 5, twice: 0.24, weights: { on: 5, by: 6, in: 3, out: 1, corner: 4, inner: 4, row: 1, col: 1, rowHas: 3, colHas: 3, rowAway: 3, colAway: 3, onlyOn: 3, n: 4, s: 4, e: 4, w: 4, n1: 3, s1: 3, e1: 3, w1: 3, with: 4, diag: 2, alone: 3, company: 4, crowd: 3 },
  },
  expert: {
    size: 9, tier: 6, start: 6, twice: 0.22, weights: { on: 4, by: 5, in: 3, out: 1, corner: 4, inner: 4, row: 1, col: 1, rowHas: 3, colHas: 3, rowAway: 4, colAway: 4, onlyOn: 3, n: 5, s: 5, e: 5, w: 5, n1: 3, s1: 3, e1: 3, w1: 3, with: 4, diag: 3, alone: 3, company: 5, crowd: 4 },
  },
};
const LONELY = ['out', 'inner', 'n', 's', 'e', 'w', 'rowHas', 'colHas', 'crowd'];
const NEVER_JOINED = ['onlyOn', 'crowd', 'alone', 'company', 'rowHas', 'colHas', 'rowAway', 'colAway', 'inner'];

export function chance(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(list, random) {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const other = Math.floor(random() * (i + 1));
    [all[i], all[other]] = [all[other], all[i]];
  }
  return all;
}

export function read(file) {
  const plan = planOf(file.scene);
  const count = file.cast.length;
  const only = file.clues.flatMap((clue, who) => clue.filter(([sort]) => sort === 'onlyOn').map(([, kind]) => ({ who, kind })));
  const domains = file.clues.map((clue, who) => plan.open.filter((at) => {
    const cell = plan.cells[at];
    return clue.every((atom) => !isOwn(atom) || OWN[atom[0]](cell, atom[1], plan)) && !only.some((some) => some.who !== who && some.kind === cell.kind);
  }));
  const links = file.cast.map(() => []);
  const groups = [];
  file.clues.forEach((clue, who) => clue.forEach((atom) => {
    const [sort, value] = atom;
    if (isShared(atom)) {
      const fits = SHARED[sort];
      links[who].push({ who: value, fits, owner: who, atom });
      links[value].push({ who, fits: (one, other) => fits(other, one), owner: who, atom });
    } else if (sort === 'alone') {
      file.cast.forEach((_, other) => {
        if (other === who) return;
        const fits = (one, some) => one.room !== some.room;
        links[who].push({ who: other, fits, owner: who, atom });
        links[other].push({ who, fits, owner: who, atom });
      });
    } else if (['duo', 'crowd', 'company'].includes(sort)) groups.push({ who, atom, sort, value });
  }));
  return { file, plan, count, domains, links, groups };
}

const fit = (one, other) => one.row !== other.row && one.col !== other.col;

export function solve(puzzle, most = 2) {
  const { file, plan: { cells }, count, domains, links, groups } = puzzle;
  const found = [];
  const spots = Array(count).fill(-1);
  let visits = 0;
  const limits = groups.filter(({ sort }) => sort !== 'company').map(({ who, sort, value }) => [who, sort === 'duo' ? 2 : value + 1]);
  const peopleIn = (room) => spots.reduce((total, at) => total + (at >= 0 && cells[at].room === room), 0);
  const isFull = () => limits.some(([who, limit]) => spots[who] >= 0 && peopleIn(cells[spots[who]].room) > limit);
  function isRight() {
    return groups.every(({ who, sort, value }) => {
      const { room } = cells[spots[who]];
      if (sort === 'company') return spots.some((at, other) => other !== who && cells[at].room === room && traitOf(file, other, value));
      return peopleIn(room) === (sort === 'duo' ? 2 : value + 1);
    });
  }
  function place(left, rows, cols) {
    visits += 1;
    if (!left) {
      if (isRight()) found.push([...spots]);
      return;
    }
    let least;
    let next;
    for (let who = 0; who < count; who += 1) {
      if (spots[who] >= 0) continue;
      const open = domains[who].filter((at) => {
        const cell = cells[at];
        if (rows & (1 << cell.row) || cols & (1 << cell.col)) return false;
        return links[who].every(({ who: other, fits }) => spots[other] < 0 || fits(cell, cells[spots[other]]));
      });
      if (!least || open.length < least.length) [least, next] = [open, who];
      if (!open.length) return;
    }
    for (const at of least) {
      spots[next] = at;
      if (!isFull()) place(left - 1, rows | (1 << cells[at].row), cols | (1 << cells[at].col));
      spots[next] = -1;
      if (found.length >= most || visits > LONGEST) return;
    }
  }
  place(count, 0, 0);
  return visits > LONGEST ? undefined : found;
}

function settle(puzzle, given = []) {
  const { plan: { cells, size }, count, domains, links, groups, file } = puzzle;
  const can = domains.map((list, who) => new Set(given[who] >= 0 ? [given[who]] : list));
  const why = domains.map(() => new Map());
  const everyone = [...Array(count).keys()];
  const only = (who) => (can[who].size === 1 ? cells[can[who].values().next().value] : undefined);
  const roomsOf = (who) => new Set([...can[who]].map((at) => cells[at].room));
  const isIn = (who, room) => { const rooms = roomsOf(who); return rooms.size === 1 && rooms.has(room); };
  const mayBeIn = (who, room) => [...can[who]].some((at) => cells[at].room === room);

  const rules = [
    () => everyone.flatMap((who) => {
      const cell = only(who);
      if (!cell) return [];
      return everyone.filter((other) => other !== who).flatMap((other) => [...can[other]].filter((at) => !fit(cells[at], cell)).map((at) => [other, at, cells[at].row === cell.row ? { sort: 'row', who, line: cell.row } : { sort: 'col', who, line: cell.col }]));
    }),
    () => everyone.flatMap((who) => links[who].flatMap(({ who: other, fits, owner, atom }) => [...can[who]].filter((at) => ![...can[other]].some((some) => fit(cells[at], cells[some]) && fits(cells[at], cells[some]))).map((at) => [who, at, { sort: 'link', who: other, owner, atom }]))),
    () => groups.flatMap(({ who, sort, value }) => {
      const others = everyone.filter((other) => other !== who);
      const least = sort === 'company' ? 1 : sort === 'duo' ? 1 : value;
      const most = sort === 'company' ? count : least;
      const suits = (other) => sort !== 'company' || traitOf(file, other, value);
      const out = [];
      roomsOf(who).forEach((room) => {
        const sure = others.filter((other) => isIn(other, room));
        const able = others.filter((other) => suits(other) && mayBeIn(other, room));
        const isWrong = sure.length > most || able.length < least;
        if (isWrong) [...can[who]].filter((at) => cells[at].room === room).forEach((at) => out.push([who, at, { sort: 'group', who }]));
        if (isWrong || !isIn(who, room)) return;
        if (sure.length === most) others.filter((other) => !sure.includes(other)).forEach((other) => [...can[other]].filter((at) => cells[at].room === room).forEach((at) => out.push([other, at, { sort: 'group', who }])));
        if (able.length === least) able.forEach((other) => [...can[other]].filter((at) => cells[at].room !== room).forEach((at) => out.push([other, at, { sort: 'group', who }])));
      });
      return out;
    }),
    () => AXES.flatMap((axis) => Array.from({ length: size }, (_, line) => {
      const able = everyone.filter((who) => [...can[who]].some((at) => cells[at][axis] === line));
      if (able.length !== 1) return [];
      return [...can[able[0]]].filter((at) => cells[at][axis] !== line).map((at) => [able[0], at, { sort: 'only', axis, line }]);
    }).flat()),
    () => AXES.flatMap((axis) => everyone.flatMap((who) => {
      const lines = new Set([...can[who]].map((at) => cells[at][axis]));
      if (lines.size !== 1 || can[who].size < 2) return [];
      const [line] = lines;
      return everyone.filter((other) => other !== who).flatMap((other) => [...can[other]].filter((at) => cells[at][axis] === line).map((at) => [other, at, { sort: 'held', who, axis, line }]));
    })),
    () => {
      const leaves = everyone.flatMap((who) => everyone.filter((other) => other !== who).flatMap((other) => [...can[who]].filter((at) => ![...can[other]].some((some) => fit(cells[at], cells[some]))).map((at) => [who, at, { sort: 'leaves', who: other }])));
      if (leaves.length) return leaves;
      for (const axis of AXES) {
        for (const one of everyone) {
          for (const other of everyone.slice(one + 1)) {
            const lines = new Set([one, other].flatMap((who) => [...can[who]].map((at) => cells[at][axis])));
            if (lines.size !== 2) continue;
            const out = everyone.filter((who) => who !== one && who !== other).flatMap((who) => [...can[who]].filter((at) => lines.has(cells[at][axis])).map((at) => [who, at, { sort: 'pair', who: [one, other], axis, lines: [...lines].sort() }]));
            if (out.length) return out;
          }
        }
      }
      return [];
    },
  ];
  function drop(list) {
    list.forEach(([who, at, reason]) => {
      if (can[who].delete(at) && !why[who].has(at)) why[who].set(at, reason);
    });
  }
  return { can, why, rules, drop, isBroken: () => can.some((some) => !some.size), isWhole: () => can.every((some) => some.size === 1) };
}

export function deduce(puzzle, { given = [], tier = 6, until = () => false, deep = 0 } = {}) {
  const work = settle(puzzle, given);
  let hardest = 0;
  let guesses = 0;
  let rounds = 0;
  while (!work.isBroken() && (deep || !work.isWhole()) && !until(work)) {
    const level = work.rules.slice(0, Math.min(tier + 1, work.rules.length)).findIndex((rule) => {
      const out = rule();
      if (out.length) work.drop(out);
      return out.length > 0;
    });
    rounds += 1;
    if (level >= 0) {
      hardest = Math.max(hardest, level);
      continue;
    }
    if (tier < 6 || deep || guesses >= TRIES) break;
    const wrong = refute(puzzle, work, given);
    if (!wrong) break;
    guesses += 1;
    hardest = 6;
    work.drop([wrong]);
  }
  return {
    ...work, hardest, guesses, rounds, isWhole: work.isWhole(), isBroken: work.isBroken(),
  };
}
function refute(puzzle, { can }, given) {
  const order = [...can.keys()].filter((who) => can[who].size > 1).sort((one, other) => can[one].size - can[other].size);
  for (const who of order) {
    for (const at of can[who]) {
      const narrowed = { ...puzzle, domains: can.map((some, other) => (other === who ? [at] : [...some])) };
      if (deduce(narrowed, { given, tier: 5, deep: 1 }).isBroken) return [who, at, { sort: 'try' }];
    }
  }
  return undefined;
}

function stage(plan, random) {
  const { size, cells, open } = plan;
  for (let turn = 0; turn < 400; turn += 1) {
    const spots = [];
    const isPlaced = (function place(row, used) {
      if (row === size) return true;
      return shuffled(open.filter((at) => cells[at].row === row && !(used & (1 << cells[at].col))), random).some((at) => {
        spots[row] = at;
        return place(row + 1, used | (1 << cells[at].col));
      });
    }(0, 0));
    if (!isPlaced) return undefined;
    const rooms = Object.groupBy ? Object.groupBy(spots, (at) => cells[at].room) : spots.reduce((all, at) => ({ ...all, [cells[at].room]: [...(all[cells[at].room] ?? []), at] }), {});
    const pairs = Object.values(rooms).filter((some) => some.length === 2);
    if (!pairs.length) continue;
    const [victim, killer] = shuffled(shuffled(pairs, random)[0], random);
    return { victim, killer, rest: shuffled(spots.filter((at) => at !== victim && at !== killer), random) };
  }
  return undefined;
}

function truths(file, plan, who, weights) {
  const { cells, scene } = plan;
  const here = cells[file.spots[who]];
  const victim = file.cast.length - 1;
  const list = [];
  const add = (sort, value) => { if (weights[sort]) list.push([sort, value].filter((some) => some !== undefined)); };
  if (here.kind) add('on', here.kind);
  if (here.kind && !file.spots.some((at, other) => other !== who && cells[at].kind === here.kind)) add('onlyOn', here.kind);
  here.near.forEach((kind) => add('by', kind));
  add('in', here.room);
  Object.keys(scene.rooms).forEach((room) => { if (room !== here.room) add('out', room); });
  if (here.isCorner) add('corner');
  if (here.isClear) add('inner');
  add('row', here.row + 1);
  add('col', here.col + 1);
  ['row', 'col'].forEach((axis, i) => {
    const line = plan.lines[i][here[axis]];
    [...new Set(line.map(({ kind }) => kind))].forEach((kind) => add(`${axis}${line.some((some) => some.kind === kind && some.room === here.room) ? 'Has' : 'Away'}`, kind));
  });
  const others = file.cast.map((_, other) => other).filter((other) => other !== who);
  const mates = others.filter((other) => cells[file.spots[other]].room === here.room);
  others.forEach((other) => {
    const there = cells[file.spots[other]];
    Object.keys(SHARED).forEach((sort) => {
      if (other === victim && sort === 'with') return;
      if (sort === 'diag' && here.room !== there.room) return;
      if (SHARED[sort](here, there)) add(sort, other);
    });
  });
  if (!mates.length) add('alone');
  else if (mates.length > 1 && mates.length < 4) add('crowd', mates.length);
  ['glasses', 'beard', 'hat'].forEach((trait) => { if (mates.some((other) => traitOf(file, other, trait))) add('company', trait); });
  return list;
}

const nameOf = (atom) => atom.join(':');
function choose(list, weights, taken, random) {
  const weigh = (atom) => {
    const [sort] = atom;
    let weight = weights[sort] ?? 0;
    const alike = taken.filter(([other]) => other === sort || (sort[0] in { n: 1, s: 1, e: 1, w: 1 } && sort.length < 3 && other[0] === sort[0] && other.length < 3)).length;
    weight *= 0.42 ** alike;
    if (taken.some((some) => nameOf(some) === nameOf(atom))) weight *= 0.12;
    return weight;
  };
  const all = list.map((atom) => [atom, weigh(atom)]);
  let left = random() * all.reduce((total, [, weight]) => total + weight, 0);
  return (all.find(([, weight]) => { left -= weight; return left <= 0; }) ?? all[0])?.[0];
}

const suits = (one, other) => {
  const [first, second] = [one[0], other[0]];
  if (first === second || [first, second].some((sort) => NEVER_JOINED.includes(sort))) return false;
  const both = [first, second].sort().join();
  if (['in,out', 'in,with', 'col,row'].includes(both)) return false;
  return !(isShared(one) && isShared(other) && one[1] === other[1]);
};

function write(file, plan, rules, random) {
  const { weights, twice } = rules;
  const victim = file.cast.length - 1;
  const known = file.cast.map((_, who) => (who === victim ? [] : truths(file, plan, who, weights)));
  const taken = (but) => file.clues.flatMap((clue, who) => (who === but ? [] : clue));
  file.clues = file.cast.map(() => []);
  file.clues[victim] = [['duo']];
  known.forEach((list, who) => { if (who !== victim) file.clues[who] = [choose(list, weights, taken(who), random)]; });
  if (file.clues.some((clue) => clue.some((atom) => !atom))) return false;
  let solutions = solve(read(file), MANY);
  for (let turn = 0; turn < 70 && solutions?.length > 1; turn += 1) {
    const wrong = solutions.filter((some) => some.some((at, who) => at !== file.spots[who]));
    const rival = wrong[Math.floor(random() * wrong.length)];
    const apart = shuffled([...rival.keys()].filter((who) => who !== victim && rival[who] !== file.spots[who]), random);
    const who = apart[0];
    if (who === undefined) return false;
    const helps = (atom) => !holdsIn(file, plan, who, atom, rival);
    const useful = known[who].filter(helps);
    if (!useful.length) continue;
    const before = file.clues[who];
    const atom = choose(useful, weights, taken(who), random);
    const isDouble = before.length === 1 && suits(before[0], atom) && random() < twice;
    file.clues[who] = isDouble ? [before[0], atom] : [atom];
    const next = solve(read(file), MANY);
    if (!next || (next.length > solutions.length && random() < 0.8)) file.clues[who] = before;
    else solutions = next;
  }
  if (solutions?.length !== 1) return false;
  file.clues.forEach((clue, who) => {
    if (clue.length < 2) return;
    shuffled(clue, random).some((atom) => {
      const alone = clue.filter((some) => some !== atom);
      const trial = { ...file, clues: file.clues.map((some, other) => (other === who ? alone : some)) };
      if (solve(read(trial))?.length !== 1) return false;
      file.clues = trial.clues;
      return true;
    });
  });
  return !file.clues.some((clue) => clue.length === 1 && clue[0][0] === 'out');
}
function holdsIn(file, plan, who, [sort, value], spots) {
  const { cells } = plan;
  const here = cells[spots[who]];
  if (sort in OWN) return OWN[sort](here, value, plan) && !(sort === 'onlyOn' && spots.some((at, other) => other !== who && cells[at].kind === value));
  if (sort in SHARED) return SHARED[sort](here, cells[spots[value]]);
  const mates = spots.map((_, other) => other).filter((other) => other !== who && cells[spots[other]].room === here.room);
  if (sort === 'alone') return !mates.length;
  if (sort === 'crowd') return mates.length === value;
  if (sort === 'company') return mates.some((other) => traitOf(file, other, value));
  return mates.length === 1;
}

function castFor(size, random) {
  const letters = {};
  Object.entries(PEOPLE).forEach(([id, { isVictim }]) => { if (!isVictim) (letters[id[0]] ??= []).push(id); });
  const victims = Object.keys(PEOPLE).filter((id) => PEOPLE[id].isVictim);
  for (;;) {
    const cast = Object.keys(letters).sort().slice(0, size - 1).map((letter) => shuffled(letters[letter], random)[0]);
    const traits = ['glasses', 'beard', 'hat'].map((trait) => cast.filter((id) => traitsOf(PEOPLE[id])[trait]).length);
    const women = cast.filter((id) => PEOPLE[id].isShe).length;
    if (Math.min(...traits) > 0 && women > 1 && cast.length - women > 1) return [...cast, shuffled(victims, random)[0]];
  }
}

export function openCase({ level, seed, past = [] }, now = () => performance.now()) {
  const rules = LEVELS[level];
  const random = chance(seed);
  const pick = (count) => Math.floor(random() * count);
  const scenes = SCENES.filter(({ plan }) => plan.length === rules.size);
  const fresh = scenes.filter(({ id }) => !past.includes(id));
  const scene = shuffled(fresh.length ? fresh : scenes, random)[0];
  const plan = planOf(scene.id);
  const from = now();
  let best;
  for (let turn = 0; turn < 4000 && (now() - from < PATIENCE || !best); turn += 1) {
    const set = stage(plan, random);
    if (!set) continue;
    const cast = castFor(rules.size, random);
    const killer = pick(cast.length - 1);
    const rest = [...set.rest];
    const spots = cast.map((_, who) => (who === cast.length - 1 ? set.victim : who === killer ? set.killer : rest.pop()));
    const file = { scene: scene.id, level, cast, spots, killer, clues: [] };
    if (!write(file, plan, rules, random)) continue;
    const puzzle = read(file);
    const proof = deduce(puzzle, { tier: rules.tier });
    if (!proof.isWhole || deduce(puzzle, { tier: rules.tier, until: ({ can }) => can.some((some) => some.size === 1) }).hardest > rules.start) continue;
    const isWorthy = { easy: proof.hardest >= 1, normal: proof.hardest >= 2, hard: proof.hardest >= 3, expert: proof.hardest >= 4 }[level];
    if (!best || proof.hardest > best.hardest) best = { file, hardest: proof.hardest };
    if (isWorthy) {
      best = { file, hardest: proof.hardest };
      break;
    }
  }
  return {
    ...best.file, title: pick(scene.titles.length), weapon: pick(scene.weapons.length), motive: pick(MOTIVES.length),
  };
}

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0]);
const lineName = (axis, line) => `la ${axis === 'row' ? 'fila' : 'columna'}\u00a0${line + 1}`;
function explain(file, reason) {
  const name = (some) => personOf(file, some).name;
  const { sort, axis, line } = reason;
  if (sort === 'link') {
    const text = plain(tell(file, reason.owner, [reason.atom]));
    return `La pista de ${name(reason.owner)}: «${text}»`;
  }
  if (sort === 'group') {
    const [atom] = file.clues[reason.who].filter(([some]) => ['duo', 'crowd', 'company'].includes(some));
    if (atom[0] === 'duo') return `${name(reason.who)} estaba a solas con una sola persona.`;
    return `La pista de ${name(reason.who)}: «${plain(tell(file, reason.who, [atom]))}»`;
  }
  if (sort === 'only') return `Nadie más puede estar en ${lineName(axis, line)}.`;
  if (sort === 'held') return `${name(reason.who)} tiene que estar en ${lineName(axis, line)}.`;
  if (sort === 'leaves') return `En otro lugar, le quitaría a ${name(reason.who)} su único espacio.`;
  if (sort === 'pair') return `${list(reason.who.map(name))} ocupan ${axis === 'row' ? 'las filas' : 'las columnas'} ${reason.lines.map((some) => some + 1).join(' y ')}.`;
  return 'En cualquier otro lugar, alguien termina sin espacio.';
}

export function hint(file, spots) {
  const puzzle = read(file);
  const wrong = spots.findIndex((at, who) => at >= 0 && at !== file.spots[who]);
  if (wrong >= 0) return { sort: 'wrong', who: wrong, at: spots[wrong] };
  const given = spots.map((at) => (at >= 0 ? at : undefined));
  const isNews = ({ can }) => can.some((some, who) => some.size === 1 && !(given[who] >= 0));
  const proof = deduce(puzzle, { given, until: isNews });
  const ready = proof.can.map((some, who) => who).filter((who) => proof.can[who].size === 1 && !(given[who] >= 0));
  if (!ready.length) return undefined;
  const who = ready.sort((one, other) => proof.why[one].size - proof.why[other].size)[0];
  const why = [...proof.why[who].values()];
  const isTaken = ({ sort }) => sort === 'row' || sort === 'col';
  const isMine = (reason) => (reason.sort === 'link' ? reason.owner === who : reason.sort === 'group' && reason.who === who && file.clues[who][0][0] !== 'duo');
  const own = file.clues[who].filter((atom) => atom[0] in OWN || why.some((reason) => isMine(reason) && (reason.atom === atom || (reason.sort === 'group' && ['crowd', 'company'].includes(atom[0])))));
  const place = puzzle.domains[who].length > 1 ? '' : ' Solo un lugar es así.';
  const reasons = own.length ? [`Su pista: «${plain(tell(file, who, own))}»${place}`] : [];
  [...new Set(why.filter((reason) => !isTaken(reason) && !isMine(reason)).map((reason) => explain(file, reason)))].slice(0, 3).forEach((text) => reasons.push(text));
  const placed = [...new Set(why.filter(isTaken).map((reason) => reason.who))].sort((one, other) => one - other);
  if (placed.length > 3) reasons.push('Las demás filas y columnas ya están ocupadas.');
  else if (placed.length) reasons.push(`${list(placed.map((some) => personOf(file, some).name))} ya ${placed.length > 1 ? 'ocupan sus filas y columnas' : 'ocupa su fila y su columna'}.`);
  return {
    sort: 'next', who, at: file.spots[who], among: puzzle.domains[who], reasons,
  };
}

export const fitsAlone = (file, who) => read(file).domains[who];
export const think = (state) => openCase(state);
