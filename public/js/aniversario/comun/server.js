export const AT_HOME = /^(localhost|127\.|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);

const API = '/api/aniversario/';
const FOLDER = new URL('../../../assets/privado/', import.meta.url);
const LIGHT = 50000;

export class Refusal extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const askAhead = () => fetch(`${API}sesion/`).catch(() => undefined);
function answerAhead() {
  const frame = window.frameElement;
  const answer = frame?.asked;
  if (answer) delete frame.asked;
  return answer;
}

export async function ask(path, body, isLasting = false, ahead = undefined) {
  let response = await ahead;
  const text = body && JSON.stringify(body);
  try {
    response ??= await fetch(`${API}${path}/`, body && {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: text, keepalive: isLasting && text.length < LIGHT,
    });
  } catch {
    throw new Refusal('No hay conexión. Revisa tu internet y vuelve a intentarlo.', 0);
  }
  if (!response.headers.get('content-type')?.includes('json')) throw new Refusal('El candado no responde. Vuelve a intentarlo en un momento.', 404);
  const said = await response.json();
  if (!response.ok) throw new Refusal(said.problem, response.status);
  return said;
}

let open;
export const inside = new Promise((resolve) => { open = resolve; });
let isOpen = false;

function welcome({ name, files, memories }) {
  isOpen = true;
  open(files);
  return { name, hasServer: true, memories };
}

let known;
export function session() {
  known ??= ask('sesion', undefined, false, answerAhead()).then((answer) => (answer.name ? welcome(answer) : { name: null, hasServer: true }), (problem) => {
    if (!AT_HOME || problem.status !== 404) throw problem;
    isOpen = true;
    open(null);
    return { name: null, hasServer: false };
  });
  known.catch(() => { known = undefined; });
  return known;
}
export const isInside = () => session().then(() => isOpen, () => false);

export async function signIn(user, password) {
  const { hasServer } = await session();
  if (!hasServer) return user;
  const who = welcome(await ask('sesion', { user, password }));
  known = Promise.resolve(who);
  return who.name;
}

export async function requireInside() {
  if (await isInside()) return;
  const page = window.frameElement ? window.parent : window;
  page.location.replace(new URL('../', location.href));
  await new Promise(() => {});
}

export const addressOf = (reference) => `${API}archivo/${reference}`;

export async function fileOf(name) {
  const files = await inside;
  if (!files) return new URL(name, FOLDER).href;
  return files[name] && addressOf(files[name]);
}
