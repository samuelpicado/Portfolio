import { accounts } from './accounts.mjs';
import { FOLDER, keep, listWhole, open } from './cloudinary.mjs';
import { Refusal } from './refusal.mjs';

const PLACE = `raw/${FOLDER}/mapa/momentos.json`;
const NAME = /^[a-z\d][\w-]{2,59}$/i;
const FIELD = /^[a-z]{1,16}$/;
const DAY = /^\d{4}-\d\d-\d\d$/;
const MOST = { moments: 80, photos: 6, items: 40, depth: 3, letters: 900, heaviest: 24000 };

const isNotKept = (value) => value === undefined || value === '' || value === null;
const words = (value, most) => (typeof value === 'string' && value.trim().slice(0, most)) || undefined;

function clean(value, depth = 0) {
  if (typeof value === 'string') return value.trim().slice(0, MOST.letters);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (!value || typeof value !== 'object' || depth >= MOST.depth) return undefined;
  if (Array.isArray(value)) return value.slice(0, MOST.items).map((item) => clean(item, depth + 1)).filter((item) => !isNotKept(item));
  return Object.fromEntries(Object.entries(value).filter(([name]) => FIELD.test(name))
    .map(([name, item]) => [name, clean(item, depth + 1)]).filter(([, item]) => !isNotKept(item)));
}

function toMoment({ date, loose, title, place, text, photos, detail, ready }, at) {
  const moment = {
    at,
    date: DAY.test(date) ? date : undefined,
    loose: loose ? true : undefined,
    title: words(title, 70),
    place: words(place, 60),
    text: words(text, MOST.letters),
    photos: Array.isArray(photos) ? photos.map((id) => words(id, 300)).filter(Boolean).slice(0, MOST.photos) : [],
    detail: detail && typeof detail === 'object' && !Array.isArray(detail) ? clean(detail) : undefined,
    ready: Boolean(ready),
  };
  if (moment.ready && !(moment.date && moment.title && (moment.text || moment.photos.length))) {
    throw new Refusal(400, 'Para que se vea le falta el día, el título, o un texto o una foto.');
  }
  if (JSON.stringify(moment).length > MOST.heaviest) throw new Refusal(413, 'Este momento es demasiado largo.');
  return moment;
}

const blank = () => ({ moments: {}, notes: {} });
let last = { whole: blank() };
async function readAll() {
  const found = (await listWhole(`${FOLDER}/mapa/`)).find(({ reference }) => reference === PLACE);
  if (!found) return blank();
  if (last.version !== found.version) {
    const response = await open(PLACE, { version: found.version });
    if (!response.ok) throw new Error(`Falta el mapa: ${response.status}`);
    last = { version: found.version, whole: { ...blank(), ...await response.json() } };
  }
  return structuredClone(last.whole);
}

const isAuthor = (name) => accounts()[0]?.name === name;
function show({ moments, notes }, name) {
  const mine = isAuthor(name);
  return {
    isAuthor: mine,
    name,
    people: accounts().map((account) => account.name),
    moments: Object.entries(moments).filter(([, moment]) => mine || (moment.ready && !moment.dropped)).map(([id, { at, ...moment }]) => ({ id, ...moment })),
    notes,
  };
}

export const read = async (name) => show(await readAll(), name);

export async function write(name, { moment, drop, note }) {
  if (!isAuthor(name)) throw new Refusal(403, 'Los momentos los escribe la otra cuenta.');
  const whole = await readAll();
  const at = Date.now();
  if (moment) {
    if (!NAME.test(moment.id)) throw new Refusal(400, 'No se entiende qué momento es.');
    if (!Object.hasOwn(whole.moments, moment.id) && Object.keys(whole.moments).length >= MOST.moments) throw new Refusal(413, 'Ya no caben más momentos.');
    whole.moments[moment.id] = toMoment(moment, at);
  }
  if (drop) {
    if (!NAME.test(drop)) throw new Refusal(400, 'No se entiende qué momento es.');
    if (drop.startsWith('idea-')) whole.moments[drop] = { at, dropped: true };
    else delete whole.moments[drop];
  }
  if (note) {
    if (!FIELD.test(note.name)) throw new Refusal(400, 'No se entiende qué texto es.');
    const text = words(note.text, 300);
    if (text) whole.notes[note.name] = text;
    else delete whole.notes[note.name];
  }
  last = { version: await keep(PLACE, whole), whole };
  return show(whole, name);
}
