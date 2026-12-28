import { ask, session } from './server.js';

const EVERY = 6000;
const SELDOM = 24000;
const NOTES = 'aniversario-mesas';
const MANY = 80;
const EMPTY = { isReady: false, name: undefined, people: [], games: [] };

const plain = (name = '') => name.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
export function seatPeople(people, names) {
  const [one, other] = people.map(plain);
  return one === plain(names[1]) || other === plain(names[0]) ? [...people].reverse() : people;
}

function createTables() {
  const ears = new Set();
  let now = EMPTY;
  let timer = 0;
  let starting;
  let looking;

  const readNotes = () => {
    try { return JSON.parse(localStorage.getItem(NOTES)) ?? []; } catch { return []; }
  };

  function learn(news) {
    const isNew = JSON.stringify(news) !== JSON.stringify(now);
    now = news;
    if (isNew) [...ears].forEach((ear) => ear(now));
  }

  async function look() {
    clearTimeout(timer);
    looking ??= ask('mesa').then(learn, (problem) => {
      if (problem.status) learn(EMPTY);
    }).finally(() => { looking = undefined; });
    await looking;
    clearTimeout(timer);
    if (now.isReady && !document.hidden) timer = setTimeout(look, tables.playing ? SELDOM : EVERY);
  }

  async function start() {
    const { hasServer } = await session();
    if (!hasServer) return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer);
      else if (now.isReady) look();
    });
    await look();
  }

  return {
    playing: undefined,
    get now() { return now; },
    start() {
      starting ??= start().catch(() => { starting = undefined; });
      return starting;
    },
    look() { if (now.isReady) look(); },
    follow(ear) {
      ears.add(ear);
      return () => ears.delete(ear);
    },
    find: (game) => now.games.find((some) => some.game === game),
    learn(game, match) {
      const others = now.games.filter((some) => some.game !== game);
      if (!match) learn({ ...now, games: others });
      else {
        const {
          id, version, step, seats, turn, at, over, seen, last, asking, isMet,
        } = match;
        learn({
          ...now,
          games: [...others, {
            id, game, version, step, seats, turn, at, over, seen, kind: last.kind, by: last.by, asking, isMet,
          }],
        });
      }
    },
    order: (type, body, isLasting) => ask('mesa', { type, ...body }, isLasting),
    hasNote: (note) => readNotes().includes(note),
    addNote(note) {
      const notes = readNotes().filter((some) => some !== note);
      try { localStorage.setItem(NOTES, JSON.stringify([...notes, note].slice(-MANY))); } catch {}
    },
  };
}

function findShared() {
  try { return window.parent === window ? undefined : window.parent.farTables; } catch { return undefined; }
}
export const tables = findShared() ?? createTables();
window.farTables = tables;
