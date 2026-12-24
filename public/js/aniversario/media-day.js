import { nameAt, read } from './media-boxes.js';
import { readHeicNotes } from './media-heic.js';

// The day and the hour a photo was taken, as the clock of that place said it. The
// camera writes it in the photo; some apps only leave it in the name of the file.

const [IMAGE_NOTES, TAKEN, CHANGED] = [0x8769, 0x9003, 0x0132];

// The notes of a camera: little lists of numbered things, one inside the other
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

async function jpegNotes(blob) {
  const view = await read(blob, 0, Math.min(blob.size, 1 << 18));
  if (view.getUint16(0) !== 0xffd8) return null;
  for (let at = 2; at + 10 < view.byteLength && view.getUint8(at) === 0xff;) {
    const [kind, size] = [view.getUint8(at + 1), view.getUint16(at + 2)];
    if (kind === 0xe1 && nameAt(view, at + 4) === 'Exif') return new DataView(view.buffer, at + 10, size - 8);
    if (kind === 0xda) break;
    at += 2 + size;
  }
  return null;
}

export const isHeic = async (blob) => {
  if (blob.size < 16) return false;
  const view = await read(blob, 0, 12);
  return nameAt(view, 4) === 'ftyp' && /^(heic|heix|heim|heis|mif1|msf1)$/.test(nameAt(view, 8));
};

// IMG-20250214-WA0007.jpg, 2025-02-14 18.30.12.png
function dayInName(name) {
  const [, year, month, day, hour, minute, second] = name.match(/(?:^|\D)((?:19|20)\d\d)[-_.]?([01]\d)[-_.]?([0-3]\d)(?:[-_. T]+(?:at )?([0-2]\d)[-_.:h]?([0-5]\d)[-_.:m]?([0-5]\d)(?:\d{3})?)?(?!\d)/) ?? [];
  if (!year) return undefined;
  const date = `${year}-${month}-${day}`;
  const real = new Date(`${date}T12:00`);
  if (Number.isNaN(real.getTime()) || real.getDate() !== Number(day) || real > Date.now() + 864e5) return undefined;
  return hour ? `${date}T${hour}:${minute}:${second}` : date;
}

export async function dayOfPhoto(file) {
  try {
    const notes = await isHeic(file) ? await readHeicNotes(file) : await jpegNotes(file);
    const day = notes && dayIn(notes);
    if (day) return day;
  } catch { /* Notes that cannot be read are like none. */ }
  return dayInName(file.name ?? '');
}
export { dayInName };
