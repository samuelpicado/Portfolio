import { dayInName, dayOfPhoto, isHeic } from '../comun/media-day.js';
import { decodeHeic } from '../comun/media-heic.js';
import { readFilm, shrinkFilm } from '../comun/media-film.js';
import { folderOf, lastFolder, readTold, sift, surestDay } from './album-folder.js';

const SOURCE = 1600;
const MEDIUM = 900;
const SMALL = 380;
const LIVE = 960;
const VIDEO = 1280;
const HEAVY = 60e6;
const MINUTE = 61;
const AT_ONCE = 6;

const PHOTOS = /\.(jpe?g|png|webp|hei[cf]|avif|gif|bmp)$/i;
const FILMS = /\.(mov|mp4|m4v|webm|3gp)$/i;
export const isPhoto = ({ name, type }) => PHOTOS.test(name) || (type.startsWith('image/') && !type.includes('svg'));
export const isFilm = ({ name, type }) => FILMS.test(name) || type.startsWith('video/');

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

export const nameOf = ({ name }) => name.replace(/\.[^.]+$/, '').toLowerCase();
const CLOSE = 90e3;
const hasClock = (day) => day?.length > 10;
export const areApart = (one, other) => hasClock(one) && hasClock(other) && Math.abs(new Date(one) - new Date(other)) > CLOSE;

async function inTurns(list, act) {
  const queue = [...list.entries()];
  const all = [];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (queue.length) {
      const [i, one] = queue.shift();
      all[i] = await act(one);
    }
  }));
  return all;
}

async function meet(file, told) {
  try {
    const mark = file.size ? await markOf(file) : undefined;
    if (!mark) return { broken: file.name };
    const known = isPhoto(file) ? undefined : await readFilm(file).catch(() => undefined);
    const own = isPhoto(file) ? await dayOfPhoto(file) : known?.day ?? dayInName(file.name);
    const { day, text, favorite } = told.get(file) ?? {};
    return {
      ...(isPhoto(file) ? { photo: file } : { film: file, known }), mark, text, favorite, day: surestDay(own, day) ?? dayInName(lastFolder(file) ?? ''),
    };
  } catch {
    return { broken: file.name };
  }
}

const plainName = (file) => nameOf(file).replace(/\(\d+\)$/, '');
function joinBy(photos, films, naming, isSure) {
  const named = new Map();
  photos.forEach((some) => {
    const name = naming(some.photo);
    named.set(name, [...(named.get(name) ?? []), some]);
  });
  return films.filter((some) => {
    const same = (named.get(naming(some.film)) ?? []).filter(({ film, day }) => !film && !areApart(day, some.day));
    const timed = same.filter(({ day }) => hasClock(day) && hasClock(some.day));
    const near = (isSure ? timed : same).find(({ photo }) => folderOf(photo) === folderOf(some.film));
    const own = near ?? timed[0] ?? (!isSure && same.length === 1 ? same[0] : undefined);
    if (own) Object.assign(own, { film: some.film, known: some.known, day: own.day ?? some.day, text: own.text ?? some.text, favorite: own.favorite || some.favorite });
    return !own;
  });
}
const joinFilms = (photos, films) => joinBy(photos, joinBy(photos, films, nameOf), plainName, true);

export async function sortOut(given, onProgress = () => {}) {
  const { files, told } = sift(given);
  const media = files.filter((file) => isPhoto(file) || isFilm(file));
  const strange = files.filter((file) => !media.includes(file)).map(({ name }) => name);
  const notes = await readTold(told, media);
  let seen = 0;
  const met = await inTurns(media, async (file) => {
    const some = await meet(file, notes);
    seen += 1;
    onProgress(seen, media.length);
    return some;
  });
  const photos = met.filter(({ photo }) => photo);
  const all = [...photos, ...joinFilms(photos, met.filter(({ film }) => film))].sort((a, b) => (a.day ?? '9').localeCompare(b.day ?? '9'));
  return { all, strange, broken: met.flatMap(({ broken }) => broken ?? []) };
}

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
    setTimeout(() => URL.revokeObjectURL(picture.src), 20000);
  }
}

function shrink({ picture, width, height }, scale, isMirror = false) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height].map((side) => Math.max(1, Math.round(side * Math.min(1, scale))));
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (isMirror) context.setTransform(-1, 0, 0, 1, canvas.width, 0);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return { picture: canvas, width: canvas.width, height: canvas.height };
}

const write = (canvas, type, quality) => new Promise((resolve) => { canvas.toBlob(resolve, type, quality); });
async function encode({ picture }) {
  const blob = await write(picture, 'image/webp', 0.82);
  if (blob?.type === 'image/webp') return blob;
  const other = await write(picture, 'image/jpeg', 0.86);
  if (!other) throw new Error('Esta foto no se puede abrir');
  return other;
}

async function pictures(opened, isMirror) {
  const source = shrink(opened, SOURCE / Math.max(opened.width, opened.height), isMirror);
  const medium = shrink(source, MEDIUM / Math.max(source.width, source.height));
  const small = shrink(medium, SMALL / medium.height);
  const [one, two, three] = await Promise.all([source, medium, small].map(encode));
  return { width: source.width, height: source.height, source: one, medium: two, small: three };
}

export const develop = async (file, isMirror) => pictures(await openPhoto(file), isMirror);
export const developCanvas = (canvas) => pictures({ picture: canvas, width: canvas.width, height: canvas.height });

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

export async function developLive(file, known, onProgress) {
  const { blob, length } = await makeFilm(file, known, LIVE, onProgress);
  return { live: blob, length };
}

export async function developVideo(file, known, onProgress) {
  const { blob, poster, length } = await makeFilm(file, known, VIDEO, onProgress);
  return { ...await pictures({ picture: poster, width: poster.width, height: poster.height }), video: blob, length };
}
