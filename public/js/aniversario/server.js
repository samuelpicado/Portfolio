// The other side of the padlock: the server that knows who may come in and that
// keeps the photos, the film, the song and the letter.
//
// At home, opened as plain files, there is no server. Then the padlock opens to
// anybody, the private files are read from their folder and each browser keeps
// the photos that are added. Anywhere else, without a server nobody comes in.

export const AT_HOME = /^(localhost|127\.|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

const API = '/api/aniversario/';
const FOLDER = new URL('../../assets/privado/', import.meta.url);

export class Refusal extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function ask(path, body) {
  let response;
  try {
    response = await fetch(`${API}${path}/`, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Refusal('No hay conexión. Revisa tu internet y vuelve a intentarlo.', 0);
  }
  // Somebody else answered: there is no server of ours here.
  if (!response.headers.get('content-type')?.includes('json')) throw new Refusal('El candado no responde. Vuelve a intentarlo en un momento.', 404);
  const said = await response.json();
  if (!response.ok) throw new Refusal(said.problem, response.status);
  return said;
}

let open;
// Settled when the private things can be read, which may be never
export const inside = new Promise((resolve) => { open = resolve; });
let isOpen = false;

function welcome({ name, files, memories }) {
  isOpen = true;
  open(files);
  return { name, hasServer: true, memories };
}

// { name, hasServer, memories }: who is in, if anybody, if there is a server to ask,
// and the photos there were at that moment
let known;
export function session() {
  known ??= ask('sesion').then((answer) => (answer.name ? welcome(answer) : { name: null, hasServer: true }), (problem) => {
    if (!AT_HOME || problem.status !== 404) throw problem;
    isOpen = true;
    open(null);
    return { name: null, hasServer: false };
  });
  known.catch(() => { known = undefined; });
  return known;
}
export const isInside = () => session().then(() => isOpen, () => false);

// Says who it is, or throws a Refusal with the reason.
export async function signIn(user, password) {
  const { hasServer } = await session();
  if (!hasServer) return user;
  const who = welcome(await ask('sesion', { user, password }));
  known = Promise.resolve(who);
  return who.name;
}

// A page behind the padlock: without having opened it, this goes back to it.
export async function requireInside() {
  if (await isInside()) return;
  const page = window.frameElement ? window.parent : window;
  page.location.replace(new URL('../', location.href));
  await new Promise(() => {});
}

export const addressOf = (reference) => `${API}archivo/${reference}`;

// The address of a private file, or nothing if there is not one of that name
export async function fileOf(name) {
  const files = await inside;
  if (!files) return new URL(name, FOLDER).href;
  return files[name] && addressOf(files[name]);
}
