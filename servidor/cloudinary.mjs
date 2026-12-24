import { createHash, timingSafeEqual } from 'node:crypto';

// Cloudinary keeps the files, all of them as `authenticated`: without a signature
// their address does not open. Only this server knows how to sign, and it never
// gives a signed address away: whoever is in receives the file from here.
//
// A file is named by its reference: `image/aniversario/fotos/….webp`. The names
// never repeat, so what is behind one of them never changes.

export const FOLDER = 'aniversario';
const KINDS = ['image', 'video', 'raw'];
// A short film is kept as it is, which costs nothing. Cloudinary only takes files up
// to 10 MB that way: a longer one has to go as a video.
const RAW_MOST = 9.5e6;
const MOST = { image: 10e6, raw: 10e6, video: 100e6 };

function keys() {
  const [, key, secretKey, cloud] = /^cloudinary:\/\/([^:]+):([^@]+)@([\w-]+)/.exec((process.env.CLOUDINARY_URL ?? '').trim().replace(/^CLOUDINARY_URL=/, '')) ?? [];
  return cloud && { key, secret: secretKey, cloud };
}
export const isReady = () => Boolean(keys());
export const secret = () => keys().secret;

const sha = (words, kind = 'sha1') => createHash(kind).update(words);
const line = (fields) => Object.keys(fields).sort().map((name) => `${name}=${fields[name]}`).join('&');
const api = (path) => `https://api.cloudinary.com/v1_1/${keys().cloud}/${path}`;
const login = () => ({ authorization: `Basic ${Buffer.from(`${keys().key}:${keys().secret}`).toString('base64')}` });

async function ask(path, options = {}) {
  const response = await fetch(api(path), { ...options, headers: { ...login(), ...options.headers } });
  if (response.ok) return response.json();
  const problem = await response.json().catch(() => ({}));
  throw new Error(`Cloudinary ${response.status}: ${problem.error?.message ?? 'sin explicación'}`);
}

// ---------------------------------------------------------------------------
// References
// ---------------------------------------------------------------------------
const SHAPE = new RegExp(`^(${KINDS.join('|')})/(${FOLDER}(?:/[\\w-]+)+)\\.([a-z0-9]{2,5})$`);
export function readReference(reference) {
  const [, kind, name, format] = SHAPE.exec(reference) ?? [];
  // A raw file has its extension in the name.
  return kind && Object.hasOwn(TYPES, format) ? { kind, format, id: idOf({ kind, format }, name), path: `${name}.${format}` } : undefined;
}

// The address of a file, only for this server
function addressOf(reference) {
  const { kind, path } = readReference(reference);
  const seal = sha(path + keys().secret).digest('base64url').slice(0, 8);
  return `https://res.cloudinary.com/${keys().cloud}/${kind}/authenticated/s--${seal}--/${path}`;
}
export const open = (reference, { headers, signal } = {}) => fetch(addressOf(reference), { headers: { 'accept-encoding': 'identity', ...headers }, signal });

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------
const PICTURES = ['webp', 'jpg', 'png'];
const FILMS = ['mp4', 'webm', 'mov'];
export const TYPES = {
  webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', json: 'application/json', txt: 'text/plain; charset=utf-8',
};
// How a file of this format and size has to be kept, if it can be
export function kindOf(format, size) {
  if (!Object.hasOwn(TYPES, format) || !(size > 0)) return undefined;
  const kind = PICTURES.includes(format) ? 'image' : FILMS.includes(format) && size > RAW_MOST ? 'video' : 'raw';
  return size <= MOST[kind] ? { kind, format } : undefined;
}
export const formatOf = (type) => [...PICTURES, ...FILMS].find((format) => TYPES[format] === String(type).split(';')[0]);

const idOf = ({ kind, format }, name) => (kind === 'raw' ? `${name}.${format}` : name);
// Cloudinary does not take the folder from the name: without this, everything would be
// loose in the first page of its library.
const placeOf = (way, name, folder = name.slice(0, name.lastIndexOf('/'))) => ({ asset_folder: folder, public_id: idOf(way, name) });

// What a browser needs to send one file straight to Cloudinary, with this name and
// no other, in the next hour. The folder is only where the library shows it.
export function allow(way, name, folder) {
  const fields = { ...placeOf(way, name, folder), overwrite: 'false', timestamp: Math.floor(Date.now() / 1000), type: 'authenticated' };
  return { address: api(`${way.kind}/upload`), fields: { ...fields, api_key: keys().key, signature: sha(line(fields) + keys().secret).digest('hex') } };
}

// What Cloudinary said to the browser is signed too: nobody can make it up.
export function toReference({ public_id: id, version, signature, resource_type: kind, format } = {}) {
  if (!id || !KINDS.includes(kind) || typeof signature !== 'string') return undefined;
  const expected = sha(line({ public_id: id, version }) + keys().secret, signature.length === 64 ? 'sha256' : 'sha1').digest('hex');
  if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return undefined;
  const reference = `${kind}/${kind === 'raw' ? id : `${id}.${format === 'jpeg' ? 'jpg' : format}`}`;
  return readReference(reference) && reference;
}

// From this server, or from the PC of the house
export async function upload(way, name, blob) {
  const form = new FormData();
  Object.entries({ ...placeOf(way, name), type: 'authenticated', overwrite: 'false' }).forEach(([key, value]) => form.set(key, value));
  form.set('file', blob, `archivo.${way.format}`);
  return toReference(await ask(`${way.kind}/upload`, { method: 'POST', body: form }));
}

export async function remove(reference) {
  const { kind, id } = readReference(reference);
  await ask(`${kind}/destroy`, { method: 'POST', body: new URLSearchParams({ public_id: id, type: 'authenticated', invalidate: 'true' }) });
}

// The references of the raw files whose name starts like that, in order
export async function list(prefix) {
  const found = [];
  let next;
  do {
    const query = new URLSearchParams({ prefix, max_results: 500, ...(next ? { next_cursor: next } : {}) });
    const page = await ask(`resources/raw/authenticated?${query}`);
    found.push(...page.resources.map(({ public_id: id }) => `raw/${id}`));
    next = page.next_cursor;
  } while (next);
  return found.sort();
}
