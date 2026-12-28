import { tables } from '../../comun/far-tables.js';

const ADDRESS = '/api/aniversario/mesa/';
const WAITS = [300, 900, 1800, 3500, 6000];
const QUIET = 45000;
const GREETING = 8000;
const PEEK = 4000;
const DOZE = 60000;
const PATIENCE = 3000;
const LEAVING = 3500;
const GAP = 110;
const LAST_TRIES = 5;
const LOSING = ['move', 'add', 'patch'];
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

export function patched(state, set) {
  const next = new Map(Object.entries(state ?? {}));
  Object.entries(set).forEach(([name, value]) => {
    next.delete(name);
    if (value !== null) next.set(name, value);
  });
  return Object.fromEntries(next);
}

export function createLink(first) {
  const { game, id } = first;
  const seat = first.seats.indexOf(tables.now.name);
  const isScript = 'base' in first;
  const news = [];
  let match = first;
  let { step } = first;
  let follower = () => {};
  let onTouch = () => {};
  let onPatch = () => {};
  let tell;
  let stream;
  let fails = 0;
  let heardAt = 0;
  let peekedAt = 0;
  let [quiet, opening, dozing, leaving, doubting, peeking] = [0, 0, 0, 0, 0, 0];
  let isClosed = false;
  let isNear;
  let hasCome = first.last.by === 1 - seat || Boolean(first.isMet);
  let isLater = false;
  let trouble = '';
  let line = Promise.resolve();
  let round = 0;
  let touching = false;
  let touch;

  const changed = () => { if (!isClosed) follower(); };
  function push(some) {
    news.push(some);
    tell?.();
    tell = undefined;
  }

  function setTrouble(text) {
    clearTimeout(doubting);
    doubting = 0;
    if (trouble === text) return;
    trouble = text;
    changed();
  }
  function doubt() {
    if (Date.now() - peekedAt < PEEK * 2) return;
    doubting ||= setTimeout(setTrouble, PATIENCE, 'Sin conexión: la partida sigue en cuanto vuelva');
  }

  function hear(now, isForced = false) {
    if (!now) {
      tables.learn(game, null);
      if (!match.over) push({ isGone: true });
      return;
    }
    if (now.version < match.version || (now.version === match.version && !isForced)) return;
    const isOther = now.id !== match.id;
    match = now;
    tables.learn(game, now);
    if (now.last.by === 1 - seat) [hasCome, isLater] = [true, false];
    if (isOther) push({ match: now, isOther });
    else if (isForced || (!isScript && now.step > step)) {
      step = now.step;
      push({ match: now, isForced });
    }
    onPatch(now.state);
    changed();
  }
  function hearMore({
    from, event, top, set, key, by, ...more
  }) {
    if (more.id !== match.id || more.version <= match.version) return;
    if (from !== match.version) {
      peek();
      return;
    }
    match = { ...match, ...more, ...top };
    if (event) match.log = [...match.log.filter((some) => some.step >= match.base), event];
    if (set) match.state = patched(match.state, set);
    tables.learn(game, match);
    if (match.last.by === 1 - seat) [hasCome, isLater] = [true, false];
    if (set && !isClosed) onPatch(match.state, { set, key, by });
    changed();
  }

  function setNear(value) {
    clearTimeout(leaving);
    if (value === isNear) return;
    if (isNear === undefined && !value) isNear = false;
    else if (!value) {
      leaving = setTimeout(() => {
        isNear = false;
        changed();
      }, LEAVING);
      return;
    } else [isNear, hasCome, isLater] = [true, true, false];
    changed();
  }

  let peeked;
  function peek() {
    peeked ??= lookAgain().finally(() => { peeked = undefined; });
    return peeked;
  }
  async function lookAgain() {
    try {
      const { match: now, isNear: isHere } = await tables.order('join', { game });
      if (isClosed) return;
      peekedAt = Date.now();
      setTrouble('');
      hear(now);
      setNear(isHere);
    } catch {}
  }
  function stopPeeking() {
    clearInterval(peeking);
    peeking = 0;
  }

  function heard() {
    heardAt = Date.now();
    clearTimeout(quiet);
    quiet = setTimeout(again, QUIET);
  }
  function shut() {
    stream?.close();
    stream = undefined;
    clearTimeout(quiet);
    clearTimeout(opening);
  }
  function open() {
    if (isClosed) return;
    shut();
    const mine = new EventSource(`${ADDRESS}${game}/`);
    stream = mine;
    const on = (name, act) => mine.addEventListener(name, ({ data }) => {
      if (stream !== mine) return;
      heard();
      act(JSON.parse(data));
    });
    heardAt = Date.now();
    quiet = setTimeout(() => {
      fails = Math.max(fails, 2);
      again();
    }, GREETING);
    on('hello', () => {
      fails = 0;
      stopPeeking();
      setTrouble('');
    });
    on('match', (now) => hear(now));
    on('more', hearMore);
    on('near', (some) => setNear(some.isNear));
    on('beat', () => {});
    on('gone', ({ gone, by, isOver }) => {
      if (gone !== match.id) return;
      tables.learn(game, null);
      if (!isOver) push({ isGone: true, by });
    });
    on('touch', (said) => {
      if (said.id !== match.id) return;
      if (said.touch.isLater) {
        isLater = true;
        changed();
      } else if (isScript || said.touch.step === step) onTouch(said.touch);
    });
    mine.addEventListener('error', () => { if (stream === mine) again(); });
  }
  function again() {
    if (isClosed) return;
    shut();
    doubt();
    opening = setTimeout(open, WAITS[Math.min(fails, WAITS.length - 1)]);
    fails += 1;
    if (fails <= 2 || peeking) return;
    peek();
    peeking = setInterval(peek, PEEK);
  }

  function wake() {
    clearTimeout(dozing);
    if (document.hidden) {
      dozing = setTimeout(() => {
        shut();
        stopPeeking();
      }, DOZE);
    }
    else if (!stream || Date.now() - heardAt > QUIET / 2) open();
  }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', open);
  window.addEventListener('offline', again);

  async function deliver(type, body, mine = round, isCalm = false) {
    for (let i = 0; mine === round && (!isClosed || i < LAST_TRIES); i += 1) {
      try {
        const { match: now, more, isLate } = await tables.order(type, { game, id, ...body }, true);
        setTrouble('');
        const isLost = isLate && !isCalm;
        if (isLost && LOSING.includes(type)) round += 1;
        if (more) hearMore(more);
        else if (!isClosed) hear(now, isLost);
        else if (now) tables.learn(game, now);
        return;
      } catch (problem) {
        if ([400, 401, 403].includes(problem.status)) {
          setTrouble(problem.message);
          return;
        }
        doubt();
        await wait(WAITS[Math.min(i, WAITS.length - 1)]);
      }
    }
  }

  tables.playing = game;
  tables.addNote(id);
  open();

  return {
    seat,
    get match() { return match; },
    get isNear() { return isNear; },
    get hasCome() { return hasCome; },
    get isLater() { return isLater; },
    get trouble() { return trouble; },
    follow(listener, touched = () => {}, patch = () => {}) { [follower, onTouch, onPatch] = [listener, touched, patch]; },
    peek,
    news: () => new Promise((resolve) => {
      if (news.length) resolve();
      else tell = resolve;
    }),
    take: () => news.shift(),
    play(body) {
      const [from, mine] = [step, round];
      step += 1;
      line = line.then(() => deliver('move', { step: from, ...body }, mine));
    },
    send(type, body, { isCalm } = {}) {
      const mine = round;
      line = line.then(() => deliver(type, body, mine, isCalm));
      return line;
    },
    async touch(value, gap = GAP) {
      if (!isNear) return;
      touch = { step, ...value };
      if (touching) return;
      touching = true;
      while (touch && !isClosed) {
        const now = touch;
        touch = undefined;
        await Promise.all([tables.order('feel', { game, id, touch: now }).catch(() => {}), wait(gap)]);
      }
      touching = false;
    },
    askUndo: () => deliver('ask', {}),
    reply: (isYes) => deliver('answer', { step, isYes }),
    finish: () => line.then(() => deliver('seen', {})),
    close() {
      isClosed = true;
      shut();
      stopPeeking();
      [dozing, leaving, doubting].forEach(clearTimeout);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', open);
      window.removeEventListener('offline', again);
      if (tables.playing === game) tables.playing = undefined;
    },
  };
}
