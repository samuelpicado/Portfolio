import { plainKey } from '../../comun/photos.js';
import { ask, session } from '../../comun/server.js';

const PLACE = 'aniversario-partidas/';
const CLOUD = 'aniversario-partidas-nube';
const MADE = 'aniversario-rompecabezas-armados';
const FORMER = { tables: 'aniversario-partidas', puzzles: 'aniversario-rompecabezas/' };
const ONLY = 'partida';
const SOON = 4000;
const LATER = 120000;
const APART = 10000;
const MANY = 40;
const HEAVY = 1.2e6;

const read = (place) => {
  try { return JSON.parse(localStorage.getItem(place)); } catch { return null; }
};
const write = (place, value) => {
  try {
    localStorage.setItem(place, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const erase = (place) => { try { localStorage.removeItem(place); } catch {} };
const places = (start) => {
  try { return Object.keys(localStorage).filter((place) => place.startsWith(start)); } catch { return []; }
};

function change(edit) {
  const cloud = { known: {}, drops: [], ...read(CLOUD) };
  const result = edit(cloud);
  write(CLOUD, cloud);
  return result;
}

function bringFormer() {
  places(FORMER.puzzles).forEach((place) => {
    const { photo, ...state } = read(place) ?? {};
    if (write(`${PLACE}puzzle/${place.slice(FORMER.puzzles.length)}`, { ...state, photo: photo && plainKey(photo) })) erase(place);
  });
  const tables = Object.entries(read(FORMER.tables) ?? {});
  if (tables.every(([game, state]) => write(`${PLACE}${game}/${ONLY}`, { ...state, at: Date.now() }))) erase(FORMER.tables);
  const made = Object.entries(read(MADE) ?? {});
  if (made.some(([, value]) => typeof value === 'number')) {
    write(MADE, Object.fromEntries(made.map(([key, value]) => [plainKey(key), typeof value === 'number' ? { size: value, at: Date.now() } : value])));
  }
}
bringFormer();

const changed = new Set();
let finished = {};
let timer = 0;
let due = Infinity;
let sending;
let isOn = false;
let since = 0;

export const readGames = (game) => places(`${PLACE}${game}/`).map((place) => {
  const state = read(place);
  return state && { ...state, id: place.slice(PLACE.length + game.length + 1) };
}).filter(Boolean);
export const readGame = (game, id = ONLY) => readGames(game).find((state) => state.id === id);
export const readMade = () => read(MADE) ?? {};

export function keepGame(game, state, id = ONLY) {
  const key = `${game}/${id}`;
  if (!write(PLACE + key, { ...state, at: Date.now() })) return false;
  const isKnown = change(({ known, drops }) => {
    if (drops.includes(key)) drops.splice(drops.indexOf(key), 1);
    return Boolean(known[key]?.version);
  });
  changed.add(key);
  schedule(isKnown ? LATER : SOON);
  return true;
}

export function dropGame(game, id = ONLY) {
  const key = `${game}/${id}`;
  erase(PLACE + key);
  changed.delete(key);
  const wasSent = change(({ known, drops }) => {
    if (!known[key]) return false;
    delete known[key];
    if (!drops.includes(key)) drops.push(key);
    return true;
  });
  if (wasSent) schedule(0);
}

const best = (one, other) => (one ? { ...(other.size >= one.size ? other : one), at: Math.max(one.at, other.at) } : other);
export function keepMade(key, value) {
  const made = readMade();
  made[key] = best(made[key], { ...value, at: Date.now() });
  write(MADE, made);
  finished[key] = made[key];
  schedule(0);
}

function schedule(delay) {
  const when = Date.now() + delay;
  if (!isOn || when >= due) return;
  clearTimeout(timer);
  due = when;
  timer = setTimeout(sendGames, delay);
}

function pack() {
  const saves = [];
  let weight = 0;
  for (const key of changed) {
    const state = read(PLACE + key);
    if (state) {
      weight += JSON.stringify(state).length;
      if (saves.length && (weight > HEAVY || saves.length === MANY)) break;
      saves.push({ key, state });
    }
    changed.delete(key);
  }
  const made = finished;
  finished = {};
  return change(({ known, drops }) => {
    saves.forEach((save) => {
      const { key, state } = save;
      save.version = known[key]?.version;
      known[key] = { ...known[key], sent: state.at };
    });
    return { saves, drops: drops.slice(0, MANY / 2), made };
  });
}

async function deliver({ saves, drops, made }) {
  try {
    const { versions } = await ask('partidas', { saves, drops, made }, true);
    change((cloud) => {
      cloud.drops = cloud.drops.filter((key) => !drops.includes(key));
      saves.forEach(({ key, state }) => {
        if (versions[key] && cloud.known[key]) cloud.known[key] = { version: versions[key], at: state.at };
        else if (!versions[key]) since = 0;
      });
    });
    return true;
  } catch (problem) {
    console.warn(problem.message);
    saves.forEach(({ key }) => { if (read(PLACE + key)) changed.add(key); });
    finished = { ...made, ...finished };
    change(({ known }) => saves.forEach(({ key }) => { delete known[key]?.sent; }));
    return false;
  }
}

export async function sendGames({ isLast = false } = {}) {
  clearTimeout(timer);
  due = Infinity;
  if (!isOn || (sending && !isLast)) return;
  const parcel = pack();
  if (![parcel.saves, parcel.drops, Object.keys(parcel.made)].some(({ length }) => length)) return;
  sending = deliver(parcel);
  const isDone = await sending;
  sending = undefined;
  if (changed.size || Object.keys(finished).length || change(({ drops }) => drops.length)) schedule(isDone ? 0 : LATER);
}

function settleMade(theirs) {
  const ours = readMade();
  let isNew = false;
  Object.entries(theirs).forEach(([key, value]) => {
    const now = best(ours[key], value);
    isNew ||= now.size !== ours[key]?.size;
    ours[key] = now;
  });
  write(MADE, ours);
  Object.entries(ours).forEach(([key, value]) => { if (value.size > (theirs[key]?.size ?? 0) || value.at > theirs[key].at) finished[key] = value; });
  return isNew;
}

function settle({ games, made }, sent) {
  let isNew = settleMade(made);
  let hasMore = false;
  const ours = readMade();
  change((cloud) => {
    const { known } = cloud;
    cloud.drops = cloud.drops.filter((key) => !sent.includes(key));
    Object.entries(games).forEach(([key, { version, state }]) => {
      const own = read(PLACE + key);
      if (cloud.drops.includes(key)) return;
      if (own && known[key]?.version === version) {
        if (own.at > known[key].at) changed.add(key);
      } else if (!state) hasMore = true;
      else if (own?.at > state.at) {
        known[key] = { version, at: state.at };
        changed.add(key);
      } else if (write(PLACE + key, state)) {
        known[key] = { version, at: state.at };
        isNew ||= own?.at !== state.at;
      }
    });
    places(PLACE).map((place) => place.slice(PLACE.length)).filter((key) => !games[key]).forEach((key) => {
      const own = read(PLACE + key);
      const last = known[key];
      const wasDropped = last?.version && own?.at <= Math.max(last.at, last.sent ?? 0);
      const wasMade = last && key.startsWith('puzzle/') && ours[own?.photo ?? own?.picture?.id]?.at > own.at;
      if (own && !wasDropped && !wasMade) {
        changed.add(key);
        return;
      }
      erase(PLACE + key);
      delete known[key];
      changed.delete(key);
      isNew = true;
    });
  });
  return { isNew, hasMore };
}

async function bring() {
  ({ hasServer: isOn } = await session());
  if (!isOn) return false;
  await sending;
  let isNew = false;
  for (let hasMore = true; hasMore;) {
    const { drops, known } = change((cloud) => structuredClone(cloud));
    const versions = Object.fromEntries(Object.entries(known).filter(([key, { version }]) => version && read(PLACE + key)).map(([key, { version }]) => [key, version]));
    const some = drops.slice(0, MANY);
    const settled = settle(await ask('partidas', { drops: some, known: versions }), some);
    isNew ||= settled.isNew;
    hasMore = settled.hasMore && settled.isNew;
  }
  if (changed.size || Object.keys(finished).length) schedule(0);
  return isNew;
}

let bringing = Promise.resolve(false);
export function bringGames() {
  if (Date.now() - since < APART) return bringing;
  since = Date.now();
  bringing = bring().catch((problem) => {
    console.warn(problem.message);
    since = 0;
    return false;
  });
  return bringing;
}
