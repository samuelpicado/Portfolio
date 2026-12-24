import { dayInName, dayOfPhoto, isHeic } from './media-day.js';
import { decodeHeic } from './media-heic.js';
import { readFilm, shrinkFilm } from './media-film.js';

// From the files somebody chooses to what the album keeps: which photo goes with
// which film, the day of each one, and everything made small.

// How long the longest side of each picture is, and how tall the smallest one
const SOURCE = 1600;
const MEDIUM = 900;
const SMALL = 380;
const LIVE = 960;
const VIDEO = 1280;
// What a film can weigh when it has to be kept as it came
const HEAVY = 60e6;
const MINUTE = 61;

const PHOTOS = /\.(jpe?g|png|webp|hei[cf]|avif|gif|bmp)$/i;
const FILMS = /\.(mov|mp4|m4v|webm|3gp)$/i;
export const isPhoto = ({ name, type }) => PHOTOS.test(name) || (type.startsWith('image/') && !type.includes('svg'));
export const isFilm = ({ name, type }) => FILMS.test(name) || type.startsWith('video/');

// ---------------------------------------------------------------------------
// 1. Which files there are, and which ones go together
// ---------------------------------------------------------------------------

// What was dropped, with the insides of its folders
export async function filesOf(files, entries) {
  const open = async (entry) => {
    if (entry.isFile) return [await new Promise((resolve, reject) => { entry.file(resolve, reject); })];
    const reader = entry.createReader();
    const inside = [];
    for (;;) {
      const some = await new Promise((resolve, reject) => { reader.readEntries(resolve, reject); });
      if (!some.length) break;
      inside.push(...some);
    }
    return (await Promise.all(inside.map(open))).flat();
  };
  if (!entries.some(({ isDirectory }) => isDirectory)) return files;
  const all = (await Promise.all(entries.map((entry) => open(entry).catch(() => [])))).flat();
  // The computer leaves its own notes in the folders.
  return all.filter(({ name }) => !/^(\.|desktop\.ini$|thumbs\.db$)/i.test(name));
}

// The same bytes are the same file, whatever its name is.
async function markOf(file) {
  const piece = 1 << 16;
  const places = [0, Math.max(0, Math.floor(file.size / 2)), Math.max(0, file.size - piece)];
  let mark = 5381;
  for (const from of places) {
    const bytes = new Uint8Array(await file.slice(from, from + piece).arrayBuffer());
    for (let i = 0; i < bytes.length; i += 1) mark = (mark * 33 + bytes[i]) % 4294967296;
  }
  return `${file.size}-${mark.toString(36)}`;
}

// A photo and its film have the same name, and were taken at the same time.
export const nameOf = ({ name }) => name.replace(/\.[^.]+$/, '').toLowerCase();
const CLOSE = 90e3;
export const areApart = (one, other) => one?.length > 10 && other?.length > 10 && Math.abs(new Date(one) - new Date(other)) > CLOSE;

// [{ photo, film, known, day, mark }], in the order they were taken, and the names
// of the files that are neither a photo nor a video
export async function sortOut(files) {
  const strange = files.filter((file) => !isPhoto(file) && !isFilm(file)).map(({ name }) => name);
  const photos = await Promise.all(files.filter(isPhoto).map(async (photo) => (
    { photo, day: await dayOfPhoto(photo), mark: await markOf(photo) }
  )));
  const films = await Promise.all(files.filter((file) => !isPhoto(file) && isFilm(file)).map(async (film) => {
    const known = await readFilm(film).catch(() => undefined);
    return { film, known, day: known?.day ?? dayInName(film.name), mark: await markOf(film) };
  }));
  const alone = [];
  films.forEach((some) => {
    const own = photos.find(({ photo, film, day }) => !film && nameOf(photo) === nameOf(some.film) && !areApart(day, some.day));
    if (own) Object.assign(own, { film: some.film, known: some.known, day: own.day ?? some.day });
    else alone.push(some);
  });
  const all = [...photos, ...alone].sort((a, b) => (a.day ?? '9').localeCompare(b.day ?? '9'));
  return { all, strange };
}

// ---------------------------------------------------------------------------
// 2. The picture
// ---------------------------------------------------------------------------
async function openPhoto(file) {
  const picture = new Image();
  picture.src = URL.createObjectURL(file);
  try {
    await picture.decode();
    return { picture, width: picture.naturalWidth, height: picture.naturalHeight };
  } catch {
    if (!await isHeic(file)) throw new Error('Esta foto no se puede abrir');
    const canvas = await decodeHeic(file, SOURCE);
    return { picture: canvas, width: canvas.width, height: canvas.height };
  } finally {
    // The browser may still be painting from it.
    setTimeout(() => URL.revokeObjectURL(picture.src), 20000);
  }
}

function shrink({ picture, width, height }, scale) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height].map((side) => Math.max(1, Math.round(side * Math.min(1, scale))));
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  // Under a drawing without background, paper
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return { picture: canvas, width: canvas.width, height: canvas.height };
}

const write = (canvas, type, quality) => new Promise((resolve) => { canvas.toBlob(resolve, type, quality); });
// Not every browser writes WebP: the ones that do not give something else.
async function encode({ picture }) {
  const blob = await write(picture, 'image/webp', 0.82);
  if (blob?.type === 'image/webp') return blob;
  const other = await write(picture, 'image/jpeg', 0.86);
  if (!other) throw new Error('Esta foto no se puede abrir');
  return other;
}

async function pictures(opened) {
  const source = shrink(opened, SOURCE / Math.max(opened.width, opened.height));
  const medium = shrink(source, MEDIUM / Math.max(source.width, source.height));
  const small = shrink(medium, SMALL / medium.height);
  const [one, two, three] = await Promise.all([source, medium, small].map(encode));
  return { width: source.width, height: source.height, source: one, medium: two, small: three };
}

export const develop = async (file) => pictures(await openPhoto(file));

// ---------------------------------------------------------------------------
// 3. The film
// ---------------------------------------------------------------------------

// Where films cannot be made smaller, one that already plays is kept as it is.
async function keepFilm(file) {
  const film = document.createElement('video');
  const address = URL.createObjectURL(file);
  Object.assign(film, { muted: true, playsInline: true, preload: 'auto', src: address });
  try {
    await new Promise((resolve, reject) => {
      film.addEventListener('loadeddata', resolve, { once: true });
      film.addEventListener('error', reject, { once: true });
      setTimeout(reject, 9000);
      film.load();
    });
    if (!film.videoWidth) throw new Error();
  } catch {
    URL.revokeObjectURL(address);
    throw new Error('Este navegador no puede abrir el video');
  }
  if (film.duration > MINUTE) throw new Error('El video dura más de un minuto');
  if (file.size > HEAVY) throw new Error('El video pesa demasiado');
  const poster = shrink({ picture: film, width: film.videoWidth, height: film.videoHeight }, 1).picture;
  URL.revokeObjectURL(address);
  return { blob: new Blob([file], { type: /mov|quicktime/i.test(file.name + file.type) ? 'video/mp4' : file.type }), poster, length: film.duration };
}

const TOO_LONG = /minuto/;
async function makeFilm(file, known, most, onProgress) {
  try {
    return await shrinkFilm(file, { most, known, onProgress });
  } catch (problem) {
    if (TOO_LONG.test(problem.message)) throw problem;
    return keepFilm(file);
  }
}

// { live, length } for the film of a photo
export async function developLive(file, known, onProgress) {
  const { blob, length } = await makeFilm(file, known, LIVE, onProgress);
  return { live: blob, length };
}

// A video by itself: its first picture is its photo.
export async function developVideo(file, known, onProgress) {
  const { blob, poster, length } = await makeFilm(file, known, VIDEO, onProgress);
  return { ...await pictures({ picture: poster, width: poster.width, height: poster.height }), video: blob, length };
}
