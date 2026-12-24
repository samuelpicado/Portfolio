import { randomBytes } from 'node:crypto';
import { accounts, check, closeSession, countWrong, forgive, mustWait, openSession, whoIs } from './accounts.mjs';
import { allow, FOLDER, formatOf, isReady, kindOf, open, readReference, remove, toReference, TYPES } from './cloudinary.mjs';
import { read, write } from './diary.mjs';

// What the anniversary can ask for, all of it under /api/aniversario/:
//
//   sesion/      who is in, come in, go out
//   recuerdos/   the photos, and any change to them
//   subidas/     permission to send files to Cloudinary
//   archivo/…    one file, only for whoever is in
//
// Without its keys, or without accounts, nobody comes in.

const FILES = ['source', 'medium', 'small', 'live', 'video'];
const SLOW = 700;
const LONGEST = 2e6;
const AT_ONCE = 60;

class Refusal extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const say = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
});

async function readBody(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Refusal(415, 'Falta el contenido.');
  const text = await request.text();
  if (text.length > LONGEST) throw new Refusal(413, 'Es demasiado de una vez.');
  try {
    return Object(JSON.parse(text));
  } catch {
    throw new Refusal(400, 'No se entiende.');
  }
}

// Only our own pages can change anything.
function isOurs(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return Boolean(origin) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Who is in
// ---------------------------------------------------------------------------
const toPage = ({ memories }) => Object.entries(memories).filter(([, { dropped }]) => !dropped)
  .map(([id, { at, by, ...memory }]) => ({ id, ...memory }));
// Everything a page needs to begin
async function welcome(name) {
  const whole = await read();
  return { name, memories: toPage(whole), files: Object.fromEntries(Object.entries(whole.pieces).map(([key, { file }]) => [key, file])) };
}

async function comeIn(request, isSafe) {
  const place = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'casa';
  if (mustWait(place)) throw new Refusal(429, 'Demasiados intentos. Espera unos minutos.');
  const { user, password } = await readBody(request);
  const account = check(String(user ?? '').slice(0, 200), String(password ?? '').slice(0, 200));
  if (!account) {
    countWrong(place);
    await new Promise((resolve) => { setTimeout(resolve, SLOW); });
    throw new Refusal(401, 'Usuario o contraseña incorrectos. Inténtalo de nuevo.');
  }
  forgive(place);
  return say(await welcome(account.name), 200, { 'set-cookie': openSession(account, isSafe) });
}

// ---------------------------------------------------------------------------
// The photos
// ---------------------------------------------------------------------------
const words = (value, most) => (typeof value === 'string' && value.trim().slice(0, most)) || undefined;
const size = (value) => (Number.isFinite(value) && value > 0 && value < 20000 ? Math.round(value) : undefined);

// A file arrives as what Cloudinary said of it. Null takes it away, and one that is
// not named stays.
function newFiles(files, old = {}) {
  const now = { ...old };
  FILES.filter((name) => files?.[name] !== undefined).forEach((name) => {
    now[name] = files[name] === null ? undefined : toReference(files[name]);
    if (files[name] && !now[name]) throw new Refusal(400, 'Un archivo no llegó bien.');
  });
  return JSON.parse(JSON.stringify(now));
}

async function change(request, by) {
  const { memories } = await readBody(request);
  if (!Array.isArray(memories) || !memories.length || memories.length > AT_ONCE) throw new Refusal(400, 'No hay nada que guardar.');
  const before = (await read()).memories;
  const at = Date.now();
  const changes = {};
  const left = [];
  memories.forEach((memory) => {
    const id = words(memory?.id, 200);
    if (!id) throw new Refusal(400, 'Falta de qué foto se trata.');
    const old = before[id]?.dropped ? undefined : before[id];
    const files = memory.drop ? {} : newFiles(memory.files, old?.files);
    left.push(...Object.values(old?.files ?? {}).filter((file) => !Object.values(files).includes(file)));
    changes[id] = memory.drop ? { at, by, dropped: true } : {
      at,
      by: old?.by ?? by,
      // Null, and not nothing: a photo of the list that has lost its title has none.
      date: /^\d{4}-\d\d-\d\d([T ][\d:.+Z-]{4,20})?$/.test(memory.date) ? memory.date : null,
      title: words(memory.title, 70) ?? null,
      text: words(memory.text, 900) ?? null,
      favorite: Boolean(memory.favorite),
      width: size(memory.width),
      height: size(memory.height),
      origin: words(memory.origin, 300),
      gone: memory.gone ? true : undefined,
      files,
    };
    // A photo is only one with all of its sizes. Without any, it is what has to change
    // in a photo of the list.
    const { source, medium, small } = files;
    const { width, height } = changes[id];
    if (Object.keys(files).length && !memory.gone && !(source && medium && small && width && height)) throw new Refusal(400, 'A una foto le falta una parte.');
  });
  const whole = await write({ memories: changes });
  // Nobody can see these any more.
  await Promise.all(left.map((file) => remove(file).catch((problem) => console.error(problem))));
  return say({ memories: toPage(whole) });
}

async function permissions(request) {
  const { files } = await readBody(request);
  if (!Array.isArray(files) || !files.length || files.length > FILES.length) throw new Refusal(400, 'No hay nada que subir.');
  return say({ uploads: files.map((file) => {
    const way = kindOf(formatOf(file?.type), file?.size);
    if (!way) throw new Refusal(413, 'Este archivo no se puede guardar: es demasiado grande o de otro tipo.');
    const place = `${FOLDER}/fotos`;
    return allow(way, `${place}/${randomBytes(16).toString('hex')}`, `${place}/${TYPES[way.format].startsWith('video/') ? 'videos' : 'imagenes'}`);
  }) });
}

// ---------------------------------------------------------------------------
// The files
// ---------------------------------------------------------------------------
// What is behind a name never changes, so a browser only asks once for each one.
async function send(reference, request) {
  const known = readReference(reference);
  if (!known) throw new Refusal(404, 'No está.');
  const range = request.headers.get('range');
  const found = await open(reference, { headers: range ? { range } : {}, signal: request.signal });
  if (!found.ok && found.status !== 416) throw new Refusal(found.status === 404 ? 404 : 502, 'No está.');
  const headers = new Headers({
    'content-type': TYPES[known.format],
    'cache-control': found.ok ? 'private, max-age=31536000, immutable' : 'no-store',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
    'x-robots-tag': 'noindex',
  });
  ['content-range', ...(found.headers.has('content-encoding') ? [] : ['content-length'])].forEach((name) => {
    if (found.headers.has(name)) headers.set(name, found.headers.get(name));
  });
  return new Response(found.body, { status: found.status, headers });
}

async function route(request) {
  const { pathname, protocol } = new URL(request.url);
  const path = pathname.replace(/^\/api\/aniversario\/?/, '').replace(/\/$/, '');
  const { method } = request;
  const isSafe = protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  if (!isReady() || !accounts().length) throw new Refusal(503, 'El candado todavía no tiene sus llaves.');
  if (method !== 'GET' && !(method === 'POST' || method === 'DELETE')) throw new Refusal(405, 'Así no.');
  if (method !== 'GET' && !isOurs(request)) throw new Refusal(403, 'Desde aquí no.');

  const name = whoIs(request, isSafe);
  if (path === 'sesion') {
    if (method === 'POST') return comeIn(request, isSafe);
    if (method === 'DELETE') return say({ name: null }, 200, { 'set-cookie': closeSession(isSafe) });
    return say(name ? await welcome(name) : { name: null });
  }
  if (!name) throw new Refusal(401, 'Hay que abrir el candado.');
  if (path === 'recuerdos') return method === 'POST' ? change(request, name) : say({ memories: toPage(await read()) });
  if (path === 'subidas' && method === 'POST') return permissions(request);
  if (path.startsWith('archivo/') && method === 'GET') return send(path.slice('archivo/'.length), request);
  throw new Refusal(404, 'No está.');
}

export async function answer(request) {
  try {
    return await route(request);
  } catch (problem) {
    if (problem instanceof Refusal) return say({ problem: problem.message }, problem.status);
    if (problem.name === 'AbortError') return new Response(null, { status: 499 });
    // The explanation stays here: it could say too much.
    console.error(problem);
    return say({ problem: 'El servidor no responde. Vuelve a intentarlo en un momento.' }, 502);
  }
}
