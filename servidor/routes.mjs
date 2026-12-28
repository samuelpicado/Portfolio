import { randomBytes } from 'node:crypto';
import { accounts, check, closeSession, countWrong, forgive, mustWait, openSession, whoIs } from './accounts.mjs';
import { allow, FOLDER, formatOf, isReady, kindOf, open, readReference, remove, toReference, TYPES } from './cloudinary.mjs';
import { read, write } from './diary.mjs';
import { listen, look, order } from './far-games.mjs';
import * as games from './games.mjs';
import * as jar from './jar.mjs';
import { Refusal } from './refusal.mjs';
import * as story from './story.mjs';

const FILES = ['source', 'medium', 'small', 'live', 'video'];
const SLOW = 700;
const LONGEST = 2e6;
const AT_ONCE = 60;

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

function isOurs(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return Boolean(origin) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

const toPage = ({ memories }) => Object.entries(memories).filter(([, { dropped }]) => !dropped)
  .map(([id, { at, by, ...memory }]) => ({ id, ...memory }));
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

const words = (value, most) => (typeof value === 'string' && value.trim().slice(0, most)) || undefined;
const size = (value) => (Number.isFinite(value) && value > 0 && value < 20000 ? Math.round(value) : undefined);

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
    const { source, medium, small } = files;
    const { width, height } = changes[id];
    if (Object.keys(files).length && !memory.gone && !(source && medium && small && width && height)) throw new Refusal(400, 'A una foto le falta una parte.');
  });
  const whole = await write({ memories: changes });
  await Promise.all(left.map((file) => remove(file).catch((problem) => console.error(problem))));
  return say({ memories: toPage(whole) });
}

async function play(request) {
  const {
    saves = [], drops = [], made, known,
  } = await readBody(request);
  const finished = games.readFinished(made);
  if (![saves, drops].every(Array.isArray) || saves.length + drops.length > AT_ONCE) throw new Refusal(400, 'Son demasiadas partidas de una vez.');
  if (!saves.every(games.isGame) || !drops.every(games.isPlace)) throw new Refusal(400, 'No se entiende qué partida es.');
  const versions = await games.write({ saves, drops, finished });
  return say({ versions, ...(known && await games.read(Object(known))) });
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
  if (path === 'mapa') return say(method === 'POST' ? await story.write(name, await readBody(request)) : await story.read(name));
  if (path === 'frasco') return say(method === 'POST' ? await jar.write(name, await readBody(request)) : await jar.read(name));
  if (path === 'partidas' && method === 'POST') return play(request);
  if (path === 'mesa') return say(method === 'POST' ? await order(name, await readBody(request)) : await look(name));
  if (path.startsWith('mesa/') && method === 'GET') return listen(request, name, path.slice('mesa/'.length));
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
    console.error(problem);
    return say({ problem: 'El servidor no responde. Vuelve a intentarlo en un momento.' }, 502);
  }
}
