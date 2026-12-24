import { randomBytes } from 'node:crypto';
import { FOLDER, list, open, remove, upload } from './cloudinary.mjs';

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

export async function write(change) {
  const reference = await addPage(change);
  pages.set(reference, change);
  const { names, whole } = await readAll();
  const now = merge([whole, change]);
  if (names.length >= MANY) {
    try {
      await addPage(now);
      await Promise.all(names.map(remove));
    } catch (problem) {
      console.error(problem);
    }
  }
  return now;
}
