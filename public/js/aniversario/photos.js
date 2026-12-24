import { readMemories } from './memories.js';

// The photos of the two of them, for the wall of the lobby and for the album.
//
// They are private, like the film: `fotos` in datos.json says which file lists
// them, and there are also the ones added from the album. Without any there are
// some drawings in their place, with made-up days.

// What is not ready for everybody is only seen from the network of the house.
export const AT_HOME = /^(localhost|127\.|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

const PRIVATE = new URL('../../assets/privado/', import.meta.url);
const DRAWINGS = new URL('../../assets/imagenes/muestra/', import.meta.url);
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
// With fewer than these, the drawings keep them company where there are many.
const COMPANY = 12;

// The white edge of a print, as a part of its height
export const EDGE = 0.04;
export const printRatio = ({ width, height }) => EDGE * 2 + (1 - EDGE * 2) * (width / height);

export const readDay = (date) => {
  const day = date && new Date(date.length > 10 ? date : `${date}T12:00`);
  return day && !Number.isNaN(day.getTime()) ? day : undefined;
};

// Whatever is private about the two of them, or nothing
export const readData = () => fetch(new URL('datos.json', PRIVATE))
  .then((response) => (response.ok ? response.json() : {})).catch(() => ({}));

// [{ archivo, medio, mini, vivo, video, ancho, alto, titulo, fecha, lugar, texto,
//    favorita }]
// `mini` is the same photo, 380 pixels tall, for the wall, and `medio` the one
// for the pages of the album. `vivo` is how it moves, in a live photo. A video has
// its first frame as a photo.
async function readList(file) {
  if (!file) return [];
  try {
    const address = new URL(file, PRIVATE);
    const response = await fetch(address);
    if (!response.ok) return [];
    const at = (path) => new URL(path, address).href;
    return (await response.json()).filter(({ archivo, ancho, alto }) => archivo && ancho && alto).map((photo) => ({
      id: photo.id ?? photo.archivo,
      source: at(photo.archivo),
      medium: at(photo.medio || photo.archivo),
      small: at(photo.mini || photo.archivo),
      live: photo.vivo && at(photo.vivo),
      video: photo.video && at(photo.video),
      width: photo.ancho,
      height: photo.alto,
      title: photo.titulo,
      date: photo.fecha,
      place: photo.lugar,
      text: photo.texto,
      favorite: Boolean(photo.favorita),
    }));
  } catch {
    return [];
  }
}

// The files of a memory only get an address when somebody looks at them. Read
// again, the same file keeps the one it had.
const FILES = ['source', 'medium', 'small', 'live', 'video'];
const addresses = new Map();
function toPhoto(memory) {
  const photo = { ...memory };
  FILES.filter((name) => memory[name]).forEach((name) => {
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

// What there is to see when somebody looks at it for longer
export const movesOf = ({ live, video }) => live ?? video;

// Where a few photos would be the same one again and again
export const inCompany = (photos) => (photos.length < COMPANY ? [...photos, ...SAMPLES.filter((sample) => !photos.includes(sample))] : photos);

// Far from the ones of the same day: each one goes to the widest space there is left
const GOLDEN = 0.6180339887;
export const spread = (photos) => [...photos].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
  .map((photo, i) => [photo, (i * GOLDEN) % 1]).sort((a, b) => a[1] - b[1]).map(([photo]) => photo);
