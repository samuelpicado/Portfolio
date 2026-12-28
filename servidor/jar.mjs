import { accounts } from './accounts.mjs';
import { FOLDER, keep, listWhole, open } from './cloudinary.mjs';
import { Refusal } from './refusal.mjs';

const HOME = `${FOLDER}/frasco`;
const NOTES = `raw/${HOME}/papelitos.json`;
const MARKS = `raw/${HOME}/leidos.json`;
const NAME = /^p(0[1-9]|[12]\d|3[0-6])$/;
const KINDS = ['razon', 'recuerdo', 'risa', 'vale'];
const MOST = { text: 280, lead: 150, end: 120 };

const words = (value, most) => (typeof value === 'string' && value.trim().slice(0, most)) || undefined;
const isAuthor = (name) => accounts()[0]?.name === name;
const BLANKS = { [NOTES]: () => ({ notes: {} }), [MARKS]: () => ({ read: {}, used: {} }) };
const last = new Map();

async function readOne(place, found) {
  const { version } = found.find(({ reference }) => reference === place) ?? {};
  if (!version) return BLANKS[place]();
  if (last.get(place)?.version !== version) {
    const response = await open(place, { version });
    if (!response.ok) throw new Error(`Falta el frasco: ${response.status}`);
    last.set(place, { version, whole: { ...BLANKS[place](), ...await response.json() } });
  }
  return structuredClone(last.get(place).whole);
}
async function readAll() {
  const found = await listWhole(`${HOME}/`);
  const [{ notes }, marks] = await Promise.all([readOne(NOTES, found), readOne(MARKS, found)]);
  return { notes, ...marks };
}
async function keepOne(place, whole) {
  last.set(place, { version: await keep(place, whole), whole: structuredClone(whole) });
}

function show({ notes, read, used }, name) {
  const mine = isAuthor(name);
  return {
    isAuthor: mine,
    name,
    people: accounts().map((account) => account.name),
    notes: Object.entries(notes).filter(([, { ready }]) => mine || ready).map(([id, { at, ...note }]) => ({ id, ...note })),
    read,
    used,
  };
}

export const read = async (name) => show(await readAll(), name);

function toNote({ kind, text, end, ready }, at) {
  const twist = kind === 'risa' ? words(end, MOST.end) : undefined;
  const note = {
    at, kind: KINDS.includes(kind) ? kind : 'razon', text: words(text, twist ? MOST.lead : MOST.text), end: twist, ready: Boolean(ready),
  };
  if (note.ready && !note.text) throw new Refusal(400, 'Para que se vea le falta el texto.');
  return note;
}

function check(ids) {
  if (!Array.isArray(ids) || ids.length > 36 || !ids.every((id) => NAME.test(id))) throw new Refusal(400, 'No se entiende qué papelito es.');
  return ids;
}

export async function write(name, { note, drop, open: opened = [], use = [] }) {
  const whole = await readAll();
  const at = Date.now();
  if (note || drop) {
    if (!isAuthor(name)) throw new Refusal(403, 'Los papelitos los escribe la otra cuenta.');
    check([note?.id, drop].filter(Boolean));
    if (whole.used[note?.id] || whole.used[drop]) throw new Refusal(409, 'Este vale ya se canjeó y no se puede cambiar.');
    if (note) whole.notes[note.id] = toNote(note, at);
    if (drop) delete whole.notes[drop];
    await keepOne(NOTES, { notes: whole.notes });
    if (drop && whole.read[drop]) {
      delete whole.read[drop];
      await keepOne(MARKS, { read: whole.read, used: whole.used });
    }
    return show(whole, name);
  }
  if (isAuthor(name)) throw new Refusal(403, 'Los papelitos los abre la otra cuenta.');
  const before = JSON.stringify([whole.read, whole.used]);
  check(opened).filter((id) => whole.notes[id]?.ready).forEach((id) => { whole.read[id] ??= at; });
  check(use).filter((id) => whole.notes[id]?.ready && whole.notes[id].kind === 'vale').forEach((id) => {
    whole.read[id] ??= at;
    whole.used[id] ??= at;
  });
  if (JSON.stringify([whole.read, whole.used]) !== before) await keepOne(MARKS, { read: whole.read, used: whole.used });
  return show(whole, name);
}
