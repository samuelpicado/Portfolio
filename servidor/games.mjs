import { FOLDER, keep, listWhole, open, remove } from './cloudinary.mjs';

const HOME = `raw/${FOLDER}/juegos/`;
const GOING = `${HOME}en-curso/`;
const MADE = `${HOME}completados/rompecabezas.json`;
const SHELVES = {
  puzzle: 'rompecabezas',
  cards: 'memorama',
  four: 'cuatro-en-linea',
  chess: 'ajedrez',
  draughts: 'damas',
  reversi: 'reversi',
  mancala: 'mancala',
  path: 'nuestro-camino',
  parchis: 'parchis',
  domino: 'domino',
  fleet: 'batalla-naval',
  tower: 'jenga',
  twentyone: 'veintiuno',
  monopoly: 'monopoly',
  culprit: 'descubre-al-asesino',
  room: 'la-habitacion-cerrada',
  golf: 'minigolf',
  pool: 'billar-de-corazones',
  sketch: 'tu-dibujas-yo-adivino',
};
const HEAVIEST = 3e5;
const AT_ONCE = 8;
const TOGETHER = 60;

function placeOf(key) {
  const [, game, id] = /^([a-z]+)\/([\w-]{1,60})$/.exec(key) ?? [];
  return Object.hasOwn(SHELVES, game) ? `${GOING}${SHELVES[game]}/${id}.json` : undefined;
}
function keyOf(reference) {
  const [folder, file] = reference.slice(GOING.length).split('/');
  const game = Object.keys(SHELVES).find((some) => SHELVES[some] === folder);
  return game && file && `${game}/${file.replace(/\.json$/, '')}`;
}

export const isPlace = (key) => typeof key === 'string' && Boolean(placeOf(key));
export const isGame = (save) => isPlace(save?.key) && Number.isFinite(save.state?.at) && JSON.stringify(save.state).length <= HEAVIEST;

export const readFinished = (made) => Object.entries(Object(made)).map(([key, value]) => {
  const { size, at, time, title } = Object(value);
  if (!key || key.length > 300 || !(size > 0 && size <= 5000) || !Number.isFinite(at)) return undefined;
  return [key, {
    size: Math.round(size), at, ...(time > 0 && { time: Math.round(time) }), ...(typeof title === 'string' && title && { title: title.slice(0, 160) }),
  }];
}).filter(Boolean);

async function readFile({ reference, version }) {
  const response = await open(reference, { version });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`Falta una partida: ${response.status}`);
  return response.json();
}

const best = (one, other) => (one ? { ...(other.size >= one.size ? other : one), at: Math.max(one.at, other.at) } : other);
async function addFinished(news) {
  const known = (await listWhole(MADE.slice('raw/'.length))).find(({ reference }) => reference === MADE);
  const all = (known && await readFile(known)) ?? {};
  news.forEach(([key, value]) => { all[key] = best(all[key], value); });
  await keep(MADE, all);
}

export async function write({ saves, drops, finished }) {
  const versions = {};
  const there = saves.length ? await listWhole(GOING.slice('raw/'.length)) : [];
  await Promise.all([
    ...drops.map((key) => remove(placeOf(key))),
    ...saves.map(async ({ key, state, version }) => {
      const now = there.find(({ reference }) => reference === placeOf(key));
      if (now && now.version !== version && (await readFile(now))?.at > state.at) return;
      versions[key] = await keep(placeOf(key), state);
    }),
    finished.length && addFinished(finished),
  ]);
  return versions;
}

export async function read(known) {
  const found = await listWhole(HOME.slice('raw/'.length));
  const made = found.find(({ reference }) => reference === MADE);
  const going = found.filter(({ reference }) => reference.startsWith(GOING)).map((file) => ({ ...file, key: keyOf(file.reference) })).filter(({ key }) => key);
  const games = Object.fromEntries(going.map(({ key, version }) => [key, { version }]));
  const queue = going.filter(({ key, version }) => known[key] !== version).slice(0, TOGETHER);
  const [finished] = await Promise.all([
    made && readFile(made),
    ...Array.from({ length: AT_ONCE }, async () => {
      while (queue.length) {
        const file = queue.shift();
        const state = await readFile(file);
        if (state) games[file.key].state = state;
        else delete games[file.key];
      }
    }),
  ]);
  return { games, made: finished ?? {} };
}
