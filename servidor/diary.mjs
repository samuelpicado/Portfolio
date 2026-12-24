import { randomBytes } from 'node:crypto';
import { FOLDER, list, open, remove, upload } from './cloudinary.mjs';

// What is known of each photo, and which file is each private piece (the film, the
// song, the letter). There is no database: it is written in small files next to
// the photos themselves, as in a diary.
//
// Each change is a new page, so two people can add photos at the same time and
// neither erases what the other wrote. Read together, the last word on each thing
// is the good one, whatever the order. When there are many pages, one with
// everything takes the place of all of them.
//
//   { memories: { id: { at, by, date, title, … files } }, pieces: { name: { at, file } } }

const DIARY = `${FOLDER}/diario/`;
const MANY = 24;
const TRIES = 3;

const pages = new Map();
async function readPage(reference) {
  if (!pages.has(reference)) {
    const response = await open(reference);
    if (!response.ok) throw new Error(`Falta una página del diario: ${response.status}`);
    pages.set(reference, await response.json());
  }
  return pages.get(reference);
}

function merge(all) {
  const whole = { memories: {}, pieces: {} };
  all.forEach((page) => Object.keys(whole).forEach((shelf) => {
    Object.entries(page[shelf] ?? {}).forEach(([key, value]) => {
      if (value.at >= (whole[shelf][key]?.at ?? 0)) whole[shelf][key] = value;
    });
  }));
  return whole;
}

let last;
async function readAll() {
  for (let turn = 1; ; turn += 1) {
    try {
      const names = await list(DIARY);
      const whole = merge(await Promise.all(names.map(readPage)));
      [...pages.keys()].filter((name) => !names.includes(name)).forEach((name) => pages.delete(name));
      last = { names, whole };
      return last;
    } catch (problem) {
      // Somebody may have put the pages together in the meantime.
      if (turn < TRIES) continue;
      if (!last) throw problem;
      console.error(problem);
      return last;
    }
  }
}
export const read = async () => (await readAll()).whole;

const addPage = (page) => upload(
  { kind: 'raw', format: 'json' },
  `${DIARY}${String(Date.now()).padStart(14, '0')}-${randomBytes(6).toString('hex')}`,
  new Blob([JSON.stringify(page)], { type: 'application/json' }),
);

// Writes a change and gives back how everything is after it.
export async function write(change) {
  const reference = await addPage(change);
  pages.set(reference, change);
  const { names, whole } = await readAll();
  const now = merge([whole, change]);
  if (names.length >= MANY) {
    try {
      await addPage(now);
      // What these said is in the new one.
      await Promise.all(names.map(remove));
    } catch (problem) {
      console.error(problem);
    }
  }
  return now;
}
