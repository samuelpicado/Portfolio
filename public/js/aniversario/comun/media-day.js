import { nameAt, read } from './media-boxes.js';
import { readHeicNotes } from './media-heic.js';

const [IMAGE_NOTES, TAKEN, CHANGED] = [0x8769, 0x9003, 0x0132];
const HEAD = 1 << 18;
const FEW = 40;
const WRITTEN = /(?:DateTimeOriginal|DateCreated|CreateDate)(?:="|>)((?:19|20)\d\d-\d\d-\d\d)(?:T(\d\d:\d\d)(:\d\d)?)?/;

function dayIn(notes) {
  const small = notes.getUint16(0) === 0x4949;
  const list = (at) => {
    const found = new Map();
    const count = notes.getUint16(at, small);
    for (let i = 0; i < count; i += 1) {
      const own = at + 2 + i * 12;
      found.set(notes.getUint16(own, small), notes.getUint32(own + 8, small));
    }
    return found;
  };
  const written = (at) => {
    const words = Array.from({ length: 19 }, (_, i) => String.fromCharCode(notes.getUint8(at + i))).join('');
    const [, year, month, day, clock] = words.match(/^(\d{4})[:-](\d\d)[:-](\d\d)[ T](\d\d:\d\d:\d\d)/) ?? [];
    return Number(year) > 1900 ? `${year}-${month}-${day}T${clock}` : undefined;
  };
  const main = list(notes.getUint32(4, small));
  const more = main.has(IMAGE_NOTES) ? list(main.get(IMAGE_NOTES)) : new Map();
  const at = more.get(TAKEN) ?? main.get(CHANGED);
  return at && written(at);
}

function jpegNotes(view) {
  for (let at = 2; at + 10 < view.byteLength && view.getUint8(at) === 0xff;) {
    const [kind, size] = [view.getUint8(at + 1), view.getUint16(at + 2)];
    if (kind === 0xe1 && nameAt(view, at + 4) === 'Exif') return new DataView(view.buffer, at + 10, size - 8);
    if (kind === 0xda) break;
    at += 2 + size;
  }
  return null;
}

function pngNotes(view) {
  for (let at = 8; at + 12 <= view.byteLength;) {
    const [size, kind] = [view.getUint32(at), nameAt(view, at + 4)];
    if (kind === 'eXIf' && at + 8 + size <= view.byteLength) return new DataView(view.buffer, at + 8, size);
    if (kind === 'IDAT') break;
    at += 12 + size;
  }
  return null;
}

async function webpNotes(blob) {
  for (let at = 12, turn = 0; at + 8 <= blob.size && turn < FEW; turn += 1) {
    const head = await read(blob, at, at + 8);
    const size = head.getUint32(4, true);
    if (nameAt(head, 0) === 'EXIF') {
      const notes = await read(blob, at + 8, at + 8 + size);
      return nameAt(notes, 0) === 'Exif' ? new DataView(notes.buffer, 6) : notes;
    }
    at += 8 + size + (size % 2);
  }
  return null;
}

function dayInWords(view) {
  const [, date, clock, seconds = ':00'] = new TextDecoder('latin1').decode(view).match(WRITTEN) ?? [];
  return date && (clock ? `${date}T${clock}${seconds}` : date);
}

const safely = async (find) => {
  try {
    return await find();
  } catch {
    return undefined;
  }
};
const dayOfNotes = (notes) => (notes ? dayIn(notes) : undefined);

async function dayInside(file) {
  if (await isHeic(file)) return safely(async () => dayOfNotes(await readHeicNotes(file)));
  const view = await read(file, 0, Math.min(file.size, HEAD));
  const notesOf = {
    0xffd8: () => jpegNotes(view), 0x8950: () => pngNotes(view), 0x5249: () => webpNotes(file),
  }[view.getUint16(0)];
  return notesOf && (await safely(async () => dayOfNotes(await notesOf())) ?? dayInWords(view));
}

export const isHeic = async (blob) => {
  if (blob.size < 16) return false;
  const view = await read(blob, 0, 12);
  return nameAt(view, 4) === 'ftyp' && /^(heic|heix|heim|heis|mif1|msf1)$/.test(nameAt(view, 8));
};

function dayInName(name) {
  const [, year, month, day, hour, minute, second] = name.match(/(?:^|\D)((?:19|20)\d\d)[-_.]?([01]\d)[-_.]?([0-3]\d)(?:[-_. T]+(?:at )?([0-2]\d)[-_.:h]?([0-5]\d)[-_.:m]?([0-5]\d)(?:\d{3})?)?(?!\d)/) ?? [];
  if (!year) return undefined;
  const date = `${year}-${month}-${day}`;
  const real = new Date(`${date}T12:00`);
  if (Number.isNaN(real.getTime()) || real.getDate() !== Number(day) || real > Date.now() + 864e5) return undefined;
  return hour ? `${date}T${hour}:${minute}:${second}` : date;
}

export async function dayOfPhoto(file) {
  return await safely(() => dayInside(file)) ?? dayInName(file.name ?? '');
}
export { dayInName };
