import { readMemories } from './memories.js';
import { fileOf } from './server.js';

const DRAWINGS = new URL('../../../assets/imagenes/muestra/', import.meta.url);
const SAMPLES = [
  ['mar', 920, 690, '2024-02-18', 'Una tarde en el mar'],
  ['cine', 690, 920, '2024-04-06', 'Noche de cine'],
  ['montana', 966, 644, '2024-08-24', 'Bajo las estrellas'],
  ['cafe', 805, 805, '2024-11-02', 'Café para dos'],
  ['lluvia', 690, 920, '2025-03-15', 'Un paraguas para los dos'],
  ['picnic', 966, 644, '2025-06-22', 'Día de picnic'],
  ['feria', 690, 920, '2025-10-11', 'La rueda de la fortuna'],
  ['ciudad', 920, 690, '2026-02-28', 'La ciudad de noche'],
  ['pastel', 805, 805, '2026-05-16', 'Tres velas'],
  ['globo', 690, 920, '2026-08-08', 'Por encima de todo'],
  ['flores', 690, 920, '2026-11-21', 'Flores en la ventana'],
].map(([file, width, height, date, title]) => ({
  source: new URL(`${file}.webp`, DRAWINGS).href,
  medium: new URL(`${file}.webp`, DRAWINGS).href,
  small: new URL(`mini/${file}.webp`, DRAWINGS).href,
  width,
  height,
  date,
  title,
  text: 'Aquí irá lo que estaban viviendo ese día.',
  isSample: true,
}));
const COMPANY = 12;

export const EDGE = 0.04;
export const printRatio = ({ width, height }) => EDGE * 2 + (1 - EDGE * 2) * (width / height);

export const readDay = (date) => {
  const day = date && new Date(date.length > 10 ? date : `${date}T12:00`);
  return day && !Number.isNaN(day.getTime()) ? day : undefined;
};

export async function readData() {
  try {
    const address = await fileOf('datos.json');
    const response = address && await fetch(address);
    return response?.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

async function readList(file) {
  if (!file) return [];
  try {
    const address = await fileOf(file);
    const response = address && await fetch(address);
    if (!response?.ok) return [];
    const folder = file.slice(0, file.lastIndexOf('/') + 1);
    const at = (path) => path && fileOf(folder + path);
    return await Promise.all((await response.json()).filter(({ archivo, ancho, alto }) => archivo && ancho && alto).map(async (photo) => ({
      id: photo.id ?? photo.archivo,
      source: await at(photo.archivo),
      medium: await at(photo.medio || photo.archivo),
      small: await at(photo.mini || photo.archivo),
      live: await at(photo.vivo),
      video: await at(photo.video),
      width: photo.ancho,
      height: photo.alto,
      title: photo.titulo,
      date: photo.fecha,
      place: photo.lugar,
      text: photo.texto,
      favorite: Boolean(photo.favorita),
    })));
  } catch {
    return [];
  }
}

const FILES = ['source', 'medium', 'small', 'live', 'video'];
const addresses = new Map();
function toPhoto(memory) {
  const photo = { ...memory };
  FILES.filter((name) => memory[name] instanceof Blob).forEach((name) => {
    const key = `${memory.id} ${name} ${memory[name].size}`;
    Object.defineProperty(photo, name, {
      enumerable: true,
      get() {
        if (!addresses.has(key)) addresses.set(key, URL.createObjectURL(memory[name]));
        return addresses.get(key);
      },
    });
  });
  return photo;
}

export async function readPhotos(file) {
  const [list, memories] = await Promise.all([readList(file), readMemories()]);
  const own = new Map(memories.map((memory) => [memory.id, memory]));
  const photos = list.map((photo) => {
    const change = own.get(photo.id);
    own.delete(photo.id);
    return change ? Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(photo), ...Object.getOwnPropertyDescriptors(toPhoto(change)) }) : photo;
  });
  own.forEach((memory) => { if (memory.source) photos.push(toPhoto(memory)); });
  const left = photos.filter(({ gone }) => !gone);
  return left.length ? left : SAMPLES;
}

export async function loadPicture(address) {
  for (const [source, rest] of [[address, 0], [address, 600], [SAMPLES[0].small, 0]]) {
    if (rest) await new Promise((resolve) => { setTimeout(resolve, rest); });
    const picture = new Image();
    picture.src = source;
    try {
      await picture.decode();
      return picture;
    } catch {}
  }
  throw new Error('Sin fotos');
}

export const plainKey = (key) => key.replace(/^https?:.*(?=\/assets\/)/, '');
export const keyOf = (photo) => plainKey(photo.id ?? photo.source);
export const findPhoto = (key, photos) => [...photos, ...SAMPLES].find((photo) => keyOf(photo) === key);

export const movesOf = ({ live, video }) => live ?? video;

export const inCompany = (photos) => (photos.length < COMPANY ? [...photos, ...SAMPLES.filter((sample) => !photos.includes(sample))] : photos);

const GOLDEN = 0.6180339887;
export const spread = (photos) => [...photos].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
  .map((photo, i) => [photo, (i * GOLDEN) % 1]).sort((a, b) => a[1] - b[1]).map(([photo]) => photo);
