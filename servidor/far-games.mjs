import { randomUUID } from 'node:crypto';
import { accounts } from './accounts.mjs';
import {
  close, isSeat, openScript, SCRIPT_ORDERS, toMore, weigh, witness,
} from './far-script.mjs';
import { findStore, LASTS, swap } from './far-store.mjs';
import { Refusal } from './refusal.mjs';

const DUELS = ['chess', 'draughts', 'reversi', 'mancala'];
const SCRIPTS = ['parchis', 'path', 'domino', 'fleet', 'tower', 'twentyone', 'monopoly', 'culprit', 'room', 'golf', 'pool', 'sketch', 'cards', 'four', 'puzzle'];
const GAMES = [...DUELS, ...SCRIPTS];
const LIST = 'aniversario:mesas';
const BEAT = 20000;
const NEAR = 50;
const OPEN = 285000;
const RETRY = 2000;
const TRIES = 4;
const UNDOS = 12;
const HEAVIEST = 6e4;
const LIGHTEST = 400;
const HEAVIEST_TOUCH = 1600;

const keyOf = (game) => `aniversario:mesa:${game}`;
const chairOf = (game, name) => `aniversario:cerca:${game}:${encodeURIComponent(name)}`;
const isStep = (step) => Number.isSafeInteger(step) && step >= 0;
const isSame = (one, other) => JSON.stringify(one) === JSON.stringify(other);

const peopleOf = () => accounts().map(({ name }) => name).slice(0, 2);
const isReady = () => peopleOf().length === 2 && Boolean(findStore());

const canUndo = ({ past, over }) => [0, 1].map((seat) => !over && past.some(({ turn }) => turn === seat));
const isDuel = (game) => DUELS.includes(game);
const toPage = ({ past, keys, ...match }) => (isDuel(match.game) ? { ...match, canUndo: canUndo({ past, over: match.over }) } : { ...match, keys });
const toBrief = ({
  id, game, version, step, seats, turn, at, over, seen, last, asking, isMet,
}) => ({
  id, game, version, step, seats, turn, at, over, seen, kind: last.kind, by: last.by, asking, isMet,
});

function readPosition({
  state, turns, played, turn,
}) {
  if (!state || !Number.isFinite(turns) || !Array.isArray(played) || !isSeat(turn) || weigh([state, played]) > HEAVIEST) throw new Refusal(400, 'La jugada no llegó bien.');
  return {
    state, turns, played, turn,
  };
}

const ORDERS = {
  start(match, name, {
    game, seats, settings, first, replaces, ...rest
  }) {
    if (match && !match.over && match.id !== replaces) return match;
    const people = peopleOf();
    if (!Array.isArray(seats) || seats.length !== 2 || !people.every((some) => seats.includes(some)) || !isSeat(first) || weigh(settings) > LIGHTEST) throw new Refusal(400, 'No se entiende quiénes juegan.');
    const by = seats.indexOf(name);
    return {
      ...(isDuel(game) ? { ...readPosition(rest), past: [], asking: null } : openScript(rest, by)),
      id: randomUUID(), seats, settings, first, step: 0, over: null, seen: [], results: match?.results ?? [], last: { kind: 'start', by },
    };
  },

  move(match, name, { step, move, over, ...rest }) {
    const by = match.seats.indexOf(name);
    if (match.step === step + 1 && match.last.by === by && isSame(match.last.move, move)) return match;
    if (match.step !== step || match.over || match.turn !== by) return undefined;
    const {
      state, turns, played, turn,
    } = match;
    return {
      ...match,
      ...readPosition(rest),
      step: step + 1,
      past: [...match.past, {
        state, turns, played, turn,
      }].slice(-UNDOS),
      ...close(match, over),
      asking: null,
      last: { kind: 'move', by, move },
    };
  },

  ask(match, name) {
    const by = match.seats.indexOf(name);
    if (!canUndo(match)[by] || match.asking === by) return match;
    return { ...match, asking: by, last: { kind: 'ask', by } };
  },

  answer(match, name, { step, isYes }) {
    const by = match.seats.indexOf(name);
    const { asking, past } = match;
    if (match.step !== step || !isSeat(asking) || asking === by) return undefined;
    if (!isYes) return { ...match, asking: null, last: { kind: 'refuse', by } };
    const i = past.findLastIndex(({ turn }) => turn === asking);
    return {
      ...match, ...past[i], step: step + 1, past: past.slice(0, i), asking: null, last: { kind: 'undo', by: asking },
    };
  },

  seen: witness,
  drop: () => null,
};
const SHARED = ['start', 'seen', 'drop'];
const ordersOf = (game) => (isDuel(game) ? ORDERS : { ...SCRIPT_ORDERS, ...Object.fromEntries(SHARED.map((type) => [type, ORDERS[type]])) });

async function change(name, { type, game, id, ...body }) {
  const store = findStore();
  const key = keyOf(game);
  for (let i = 0; i < TRIES; i += 1) {
    const [before] = await store.run(['GET', key]);
    const match = before ? JSON.parse(before) : null;
    if (type !== 'start' && match?.id !== id) return { match: match && toPage(match), isLate: true };
    const made = ordersOf(game)[type](match, name, { game, ...body });
    if (made === undefined || made === match) return { match: match && toPage(match), isLate: made === undefined };
    const { said, ...next } = made ? { ...made, game, at: Date.now(), version: Math.max(Date.now(), (match?.version ?? 0) + 1) } : {};
    const [isDone] = await store.run(swap({
      key, list: LIST, field: game, before, after: made && JSON.stringify(next), brief: made && JSON.stringify(toBrief(next)),
    }));
    if (isDone) {
      const answer = !made ? { match: null } : said ? { more: toMore(match, { ...next, said }) } : { match: toPage(next) };
      await store.run(['PUBLISH', key, JSON.stringify(made ? answer : { gone: match.id, by: name, isOver: Boolean(match.over) })]);
      return answer;
    }
  }
  throw new Refusal(503, 'La mesa está ocupada. Vuelve a intentarlo.');
}

async function join(name, { game }) {
  const key = keyOf(game);
  const other = peopleOf().find((some) => some !== name);
  const [, near, text] = await findStore().run(['SET', chairOf(game, name), '1', 'EX', String(NEAR)], ['GET', chairOf(game, other)], ['GET', key], ['PUBLISH', key, JSON.stringify({ near: name, isNear: true })]);
  return { match: text ? toPage(JSON.parse(text)) : null, isNear: Boolean(near) };
}

async function feel(name, { game, id, touch }) {
  if (weigh(touch) > HEAVIEST_TOUCH) throw new Refusal(400, 'Eso no cabe.');
  await findStore().run(['PUBLISH', keyOf(game), JSON.stringify({ touch, id, by: name })]);
  return {};
}

export async function order(name, body) {
  const { type, game, step } = body;
  if (!isReady()) throw new Refusal(503, 'La mesa para dos pantallas todavía no está lista.');
  if (!peopleOf().includes(name)) throw new Refusal(403, 'Esta mesa es de dos.');
  if (!GAMES.includes(game) || (step !== undefined && !isStep(step))) throw new Refusal(400, 'No se entiende qué partida es.');
  if (type === 'feel') return feel(name, body);
  if (type === 'join') return join(name, body);
  if (!Object.hasOwn(ordersOf(game), type)) throw new Refusal(400, 'No se entiende qué hacer.');
  return change(name, body);
}

export async function look(name) {
  const people = peopleOf();
  if (!isReady() || !people.includes(name)) return { isReady: false, name, people, games: [] };
  const [found] = await findStore().run(['HGETALL', LIST]);
  const games = found.filter((_, i) => i % 2).map((text) => JSON.parse(text)).filter(({ at, seats }) => at > Date.now() - LASTS * 1000 && people.every((some) => seats.includes(some)));
  return {
    isReady: true, name, people, games,
  };
}

export function listen(request, name, game) {
  const people = peopleOf();
  if (!isReady() || !people.includes(name) || !GAMES.includes(game)) throw new Refusal(404, 'Esa mesa no está.');
  const store = findStore();
  const key = keyOf(game);
  const other = people.find((some) => some !== name);
  const ending = new AbortController();
  const writer = new TextEncoder();
  const { signal } = ending;
  const host = globalThis[Symbol.for('@vercel/request-context')]?.get?.();
  let busy = Promise.resolve();
  let output;
  let sent = 0;
  let isNear;

  const say = (event, value) => { if (!signal.aborted) output.enqueue(writer.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`)); };
  const sayMatch = (match) => {
    if (match && match.version <= sent) return;
    sent = match?.version ?? sent;
    say('match', match);
  };
  const sayMore = (more) => {
    if (more.version <= sent) return;
    if (more.from !== sent) {
      pulse();
      return;
    }
    sent = more.version;
    say('more', more);
  };
  const sayNear = (value) => {
    if (value === isNear) return;
    isNear = value;
    say('near', { name: other, isNear });
  };
  const shout = (value) => ['PUBLISH', key, JSON.stringify({ near: name, isNear: value })];

  async function beat({ isFirst = false, isBack = isFirst } = {}) {
    const [, near, text] = await store.run(['SET', chairOf(game, name), '1', 'EX', String(NEAR)], ['GET', chairOf(game, other)], ['GET', key], ...(isBack ? [shout(true)] : []));
    if (isFirst || text) sayMatch(text ? toPage(JSON.parse(text)) : null);
    sayNear(Boolean(near));
    say('beat', Date.now());
  }
  const tell = (problem) => { if (!signal.aborted) console.warn(`Mesa de ${game}: ${problem.message}`); };
  function pulse(options) {
    if (request.signal.aborted) end(true);
    if (signal.aborted) return;
    busy = beat(options).catch(tell);
  }

  function hear(text) {
    const said = JSON.parse(text);
    if (said.match) sayMatch(said.match);
    else if (said.more) sayMore(said.more);
    else if (said.gone) say('gone', said);
    else if (said.touch && said.by !== name) say('touch', said);
    else if (said.near === other) sayNear(said.isNear);
    else if (said.near === name && !said.isNear) pulse({ isBack: true });
  }

  async function follow() {
    while (!signal.aborted) {
      await store.follow(key, signal, { onOpen: () => pulse({ isFirst: true }), onText: hear }).catch(tell);
      if (signal.aborted) return;
      await new Promise((resolve) => { setTimeout(resolve, RETRY); });
      pulse();
      await busy;
    }
  }

  function end(hasLeft) {
    if (signal.aborted) return;
    ending.abort();
    clearInterval(beating);
    clearTimeout(closing);
    try { output.close(); } catch {}
    if (!hasLeft) return;
    const parting = busy.then(() => store.run(['DEL', chairOf(game, name)], shout(false))).catch((problem) => console.warn(problem.message));
    host?.waitUntil?.(parting);
  }

  const beating = setInterval(pulse, BEAT);
  const closing = setTimeout(end, OPEN, false);
  const body = new ReadableStream({
    start(controller) {
      output = controller;
      say('hello', { lasts: OPEN });
      follow();
    },
    cancel: () => end(true),
  });
  if (request.signal.aborted) end(true);
  else request.signal.addEventListener('abort', () => end(true), { once: true });
  return new Response(body, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no', 'x-content-type-options': 'nosniff',
    },
  });
}
