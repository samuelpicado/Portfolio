import {
  boxed, landed, placed, readTable, round,
} from './puzzle-share.js';

const GAP = 380;
const GLIDE = 430;
const RETURN = 260;
const SNAP = 140;
const OUT = 420;
const LINGER = 650;
const SAME = 0.3;
const HANDS = 3;

export function createTogether({ shared, seat }, kit) {
  const { game } = kit;
  const { pieces } = game.cut;
  const { width } = game.board;
  const [mine, others] = [`d${seat}`, `d${1 - seat}`];
  const theirs = new Map();
  let drops = shared.read()[mine] ?? 0;
  let owners = new Map();
  let held = new Set();
  let isHolding = false;
  let leaving = 0;
  let isEnded = false;

  const looseOf = (list) => [...new Set(list.map((index) => pieces[index].group))].filter(({ isHome }) => !isHome);
  const isBusy = (group) => kit.isMine(group) || theirs.has(group) || Boolean(group.isSettling);

  function write(set) {
    if (isEnded) return;
    drops += 1;
    shared.put({ ...set, [mine]: drops, spent: Math.round(kit.spent()) });
  }

  function follow(group, goal, time = RETURN) {
    if (isBusy(group)) return;
    const wasIn = group.isIn;
    if (wasIn) kit.leaveBox(group);
    const { x, y, turn } = group.move?.goal ?? group;
    if (Math.hypot(x - goal.x, y - goal.y) < SAME && Math.abs(turn - goal.turn) < 0.01) return;
    kit.send(group, goal, wasIn ? OUT : time);
  }
  function bring(group, target, goal) {
    if (group.isSettling) return;
    if (kit.isMine(group)) kit.release(group);
    if (theirs.delete(group)) group.held = false;
    const wasIn = group.isIn;
    if (wasIn) kit.leaveBox(group);
    const land = () => {
      if (kit.isOver() || !game.groups.includes(group) || group.held) return;
      if (target.isHome || game.groups.includes(target)) kit.unite(group, target);
      else refresh();
    };
    if (kit.isMine(target)) land();
    else kit.send(group, goal, wasIn ? OUT : SNAP).then(land);
  }

  function refresh() {
    if (kit.isOver()) return;
    const flat = shared.read();
    const { home, groups } = readTable(flat);
    const known = new Set(home);
    owners = new Map();
    kit.syncClock(flat.spent);
    looseOf(home).forEach((group) => bring(group, game.home, { x: 0, y: 0, turn: 0 }));
    groups.forEach(({
      x, y, turn, by, list,
    }) => {
      list.forEach((index) => {
        known.add(index);
        owners.set(index, by);
      });
      const parts = looseOf(list);
      const goal = { x: x * width, y: y * width, turn: list.length > 1 ? 0 : turn };
      const main = parts.find(kit.isMine) ?? parts.find((part) => theirs.has(part)) ?? parts.reduce((one, other) => (other.pieces.length > one.pieces.length ? other : one), { pieces: [] });
      if (!main.pieces.length || parts.some(({ isSettling }) => isSettling)) return;
      follow(main, goal);
      parts.filter((part) => part !== main).forEach((part) => bring(part, main, goal));
    });
    kit.stow(game.groups.filter((group) => !group.isHome && !isBusy(group) && !group.pieces.some(({ index }) => known.has(index))));
    kit.tell();
  }

  function letGo(isAll) {
    clearTimeout(leaving);
    if (isAll) held = new Set();
    theirs.forEach((_, group) => {
      if (held.has(group)) return;
      theirs.delete(group);
      group.held = false;
      if (game.groups.includes(group)) kit.sink(group);
    });
    refresh();
  }
  function touched({ d: count, h: list }) {
    if (kit.isOver() || !Array.isArray(list) || count < (shared.read()[others] ?? 0)) return;
    held = new Set();
    list.forEach(([index, x, y]) => {
      const piece = pieces[index];
      const group = piece?.group;
      if (!group || group.isHome || group.isSettling || kit.isMine(group)) return;
      if (group.isIn) kit.leaveBox(group);
      if (!theirs.has(group)) kit.raise(group);
      theirs.set(group, piece);
      held.add(group);
      kit.send(group, { x: x * width, y: y * width, turn: 0 }, GLIDE, 0, true);
    });
    clearTimeout(leaving);
    if ([...theirs.keys()].some((group) => !held.has(group))) leaving = setTimeout(letGo, LINGER);
  }

  shared.follow({
    changed(_, by) {
      if (kit.isOver()) return;
      if (by === 1 - seat) letGo(true);
      else refresh();
    },
    touched,
    left: () => { if (!kit.isOver()) letGo(true); },
  });

  return {
    get count() { return theirs.size; },
    get spent() { return shared.read().spent; },
    get mate() { return [...theirs].at(-1); },
    refresh,
    place(group) {
      write(placed(shared.read(), {
        x: group.x / width, y: group.y / width, turn: group.turn, pieces: group.pieces.map(({ index }) => index),
      }, seat));
      refresh();
    },
    land(list) { write(landed(shared.read(), list.map(({ index }) => index))); },
    giveBack(groups) {
      const gone = boxed(shared.read(), groups.flatMap((group) => group.pieces.map(({ index }) => index)));
      if (Object.keys(gone).length) write(gone);
    },
    canTidy: ({ pieces: [{ index }] }) => shared.isAlone || (owners.get(index) ?? seat) === seat,
    hold(hands) {
      const list = [...hands.values()].slice(-HANDS).map(({ group, piece }) => [piece.index, round(group.x / width), round(group.y / width)]);
      if (!list.length && !isHolding) return;
      isHolding = list.length > 0;
      shared.touch({ d: drops, h: list }, GAP);
    },
    end() {
      isEnded = true;
      clearTimeout(leaving);
      shared.end({ spent: Math.round(kit.spent()) });
    },
    close() {
      isEnded = true;
      clearTimeout(leaving);
    },
  };
}
