import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { secret } from './cloudinary.mjs';

// Who may come in. Each account is a variable of the server, never a file. If there is
// more than one, they go with a number: ANIVERSARIO_CUENTA_1, ANIVERSARIO_CUENTA_2…
//
//   ANIVERSARIO_CUENTA = name:password
//
// The session is a signed cookie that the page cannot read. Its key comes from
// the password too, so that changing it closes the sessions there were.

const SHORTEST = 8;
const LASTS = 30 * 24 * 60 * 60;
// Wrong passwords from the same place before it has to wait. Each copy of the
// server counts on its own: the firewall of Vercel is what counts them all.
const TRIES = 8;
const REST = 10 * 60 * 1000;

const hash = (value) => createHash('sha256').update(value).digest();
const same = (one, other) => timingSafeEqual(hash(one), hash(other));
const plain = (name) => name.trim().normalize('NFC').toLocaleLowerCase('es');

export function accounts() {
  return Object.entries(process.env).filter(([key]) => /^ANIVERSARIO_CUENTA(_\d+)?$/.test(key)).map(([key, value]) => {
    const cut = value.indexOf(':');
    const account = { name: value.slice(0, cut).trim(), password: value.slice(cut + 1).trim() };
    if (cut > 0 && account.name && account.password.length >= SHORTEST) return account;
    console.error(`${key} no vale: tiene que ser usuario:contraseña, con ${SHORTEST} caracteres o más de contraseña.`);
    return undefined;
  }).filter(Boolean);
}

const keyOf = ({ name, password }) => createHmac('sha256', secret()).update(`session\n${plain(name)}\n${password}`).digest();
const sign = (account, body) => createHmac('sha256', keyOf(account)).update(body).digest('base64url');

// The secure name can only be used with HTTPS, which a server at home has not got.
const cookieName = (isSafe) => (isSafe ? '__Host-aniversario' : 'aniversario');
function cookie(value, seconds, isSafe) {
  return [`${cookieName(isSafe)}=${value}`, 'Path=/', `Max-Age=${seconds}`, 'HttpOnly', 'SameSite=Strict', isSafe && 'Secure'].filter(Boolean).join('; ');
}

export function openSession(account, isSafe) {
  const body = Buffer.from(JSON.stringify({ name: account.name, until: Math.floor(Date.now() / 1000) + LASTS })).toString('base64url');
  return cookie(`${body}.${sign(account, body)}`, LASTS, isSafe);
}
export const closeSession = (isSafe) => cookie('', 0, isSafe);

// The name of whoever sends this request, if they are in
export function whoIs(request, isSafe) {
  const name = `${cookieName(isSafe)}=`;
  const found = (request.headers.get('cookie') ?? '').split('; ').find((part) => part.startsWith(name));
  const [body, seal] = found?.slice(name.length).split('.') ?? [];
  if (!body || !seal) return undefined;
  try {
    const session = JSON.parse(Buffer.from(body, 'base64url').toString());
    const account = accounts().find((some) => some.name === session.name);
    return account && same(seal, sign(account, body)) && session.until > Date.now() / 1000 ? account.name : undefined;
  } catch {
    return undefined;
  }
}

const tries = new Map();
export function mustWait(place) {
  const { count = 0, since = 0 } = tries.get(place) ?? {};
  if (Date.now() - since > REST) tries.delete(place);
  return count >= TRIES && Date.now() - since <= REST;
}
export function countWrong(place) {
  if (tries.size > 5000) tries.clear();
  const { count = 0 } = tries.get(place) ?? {};
  tries.set(place, { count: count + 1, since: Date.now() });
}
export const forgive = (place) => tries.delete(place);

// All of them are always compared, so that the time it takes says nothing.
export function check(name, password) {
  let found;
  accounts().forEach((account) => {
    const isName = same(plain(name), plain(account.name));
    const isPassword = same(password.trim(), account.password);
    if (isName && isPassword) found = account;
  });
  return found;
}
