const WEB = 2;
const BEHIND = 6;
const REMEMBERED = 8;
const PATIENCE = 4000;
const never = () => new Promise(() => {});
const nothing = () => {};
const makeKey = () => [0, 1].map(() => Math.random().toString(36).slice(2, 10)).join('');
const sorted = (_, value) => (value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([one], [other]) => (one < other ? -1 : 1))) : value);
const textOf = (state) => JSON.stringify(state, sorted);

function draw(seed, count) {
  const state = (seed + Math.imul(count, 0x6d2b79f5)) >>> 0;
  let mixed = Math.imul(state ^ (state >>> 15), state | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
}

export const ALONE = {
  seat: undefined,
  decide: (who, label, ask) => ask(nothing),
  random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
  expect: nothing,
};

export function createScript(link, {
  names, showTurn, say, sound, mode,
}) {
  const { seat, match: first } = link;
  const friend = names[1 - seat];
  const mine = new Set();
  const queue = [];
  const waits = new Set();
  const tops = new Map();
  let next = first.base;
  let checked = -1;
  let count = first.base;
  let { draws } = first;
  let top;
  let ahead = {};
  let letter;
  let flushing = 0;
  let asking;
  let shown;
  let isOver = false;
  let wasNear = link.isNear;
  let giveUp;
  const failure = new Promise((resolve) => { giveUp = resolve; });

  const over = (winner) => ({ winner: mode === 'versus' && winner < WEB ? winner : null });
  function restart(reason, isClash = false) {
    if (!isOver) console.warn(`Se vuelve a poner la mesa: ${reason}`);
    giveUp({ isStale: true, isClash });
    return never();
  }

  function check() {
    const { base, state } = link.match;
    if (checked === base || count <= base) return;
    checked = base;
    if (state && tops.has(base) && !tops.get(base).has(textOf(state))) restart('las dos pantallas no coinciden', true);
  }
  function claim({ who, label, isFree }) {
    const i = isFree ? queue.findIndex((event) => event.isFree && event.by === who && event.label === label) : 0;
    const event = queue[i];
    if (!event || (event.by !== who && who !== WEB) || event.label !== label) return undefined;
    queue.splice(i, 1);
    count += 1;
    return event;
  }
  function serve() {
    [...waits].forEach((some) => {
      const event = claim(some);
      if (!event) return;
      waits.delete(some);
      some.resolve(event.value);
    });
    if (queue.length && (asking || [...waits].some(({ isFree }) => !isFree)) && !queue[0].isFree) restart('llegó una jugada que no se esperaba', queue[0].by !== seat);
  }
  function read() {
    const { match } = link;
    if (match.id !== first.id || isOver) return;
    if (match.base > next) {
      restart('faltan jugadas');
      return;
    }
    match.log.filter(({ step }) => step >= next).forEach((event) => {
      next = event.step + 1;
      if (!mine.has(event.key)) queue.push(event);
    });
    if (queue.length > BEHIND && match.base > count) {
      restart('se quedó atrás');
      return;
    }
    check();
    serve();
  }

  function flush() {
    clearTimeout(flushing);
    if (!letter) return;
    const body = { ...letter, ...ahead };
    [letter, ahead] = [undefined, {}];
    link.send('add', body);
  }
  function post(label, value, isFree) {
    flush();
    const key = makeKey();
    mine.add(key);
    letter = {
      step: count, key, label, value, isFree, top: top && (top.base > link.match.base || !link.match.state) ? top : undefined,
    };
    ahead = {};
    count += 1;
    flushing = setTimeout(flush);
  }
  function settleTurn(who) {
    const { turn, last, step } = link.match;
    if (letter) ahead.turn ??= who;
    else if (step === count && turn !== who && last.by === seat) link.send('turn', { step: count, turn: who });
  }
  async function host(label, think) {
    flush();
    const heard = new Promise((resolve) => { waits.add({ who: WEB, label, resolve }); });
    const step = count;
    if (link.match.last.by !== seat) await Promise.race([heard, new Promise((resolve) => { setTimeout(resolve, PATIENCE); })]);
    if (count === step) link.send('add', { step, key: makeKey(), label, value: await think() }, { isCalm: true });
    return heard;
  }

  function noteOf({ who, note }, isBig) {
    const turn = who === seat ? 'Te toca' : who === WEB ? 'Le toca a la web' : `Le toca a ${friend}`;
    const parts = isBig ? [note] : [turn, note];
    if (link.trouble) parts.push(link.trouble);
    else if (link.isNear === false) {
      if (!link.hasCome) parts.push(link.isLater ? `${friend} no puede ahora. La partida queda guardada` : `Esperando a ${friend}`);
      else parts.push(`${friend} no está en la mesa`);
    }
    return parts.filter(Boolean).join('. ');
  }
  function refresh() {
    if (isOver) return;
    if (shown?.who !== undefined) {
      const { who, title, isBig } = shown;
      showTurn({
        ...shown, title: title ?? (who === seat ? 'Te toca' : who === WEB ? undefined : `Le toca a ${friend}`), note: noteOf(shown, isBig), away: link.isNear === false ? 1 - seat : undefined,
      });
    }
    if (link.isNear && !wasNear) {
      sound.play('fit', 0.7);
      say(`${friend} está en la mesa.`);
    }
    wasNear = link.isNear;
    read();
  }

  async function watchNews() {
    for (;;) {
      await link.news();
      const {
        match, isGone, isOther, isForced, by,
      } = link.take();
      if (isGone || isOther) giveUp({ isGone, by, match });
      else if (isForced) restart('la jugada llegó tarde');
    }
  }

  link.follow(refresh, ({ at, ...touch }) => {
    if (at !== count) return;
    waits.forEach(({ watch }) => watch?.(touch));
  });
  watchNews();
  read();

  return {
    failure,
    kept: first.state ?? undefined,
    flush,
    finish(winner) {
      flush();
      isOver = true;
      link.send('end', { step: count, ...over(winner) });
    },
    tools: {
      seat,
      friend,
      isFar: true,
      random() {
        draws += 1;
        return draw(first.seed, draws);
      },
      expect(turn, end) { ahead = { ...(turn < WEB && { turn }), ...(end && { over: over(end.winner) }) }; },
      keep(state) {
        if (!state) return;
        const text = JSON.stringify(state);
        top = { base: count, draws, state: JSON.parse(text) };
        if (!tops.has(count)) tops.set(count, new Set());
        tops.get(count).add(textOf(top.state));
        if (tops.size > REMEMBERED) tops.delete(tops.keys().next().value);
        check();
      },
      showTurn(now) {
        shown = now;
        if (now.who === undefined) showTurn(now);
        else refresh();
      },
      async decide(who, label, ask, { watch, isFree = false } = {}) {
        const found = claim({ who, label, isFree });
        if (found) return found.value;
        if (queue.length && !isFree && !queue[0].isFree) return restart('la siguiente jugada es otra', true);
        if (who === WEB) return host(label, ask);
        if (!isFree) settleTurn(who);
        if (who !== seat) return new Promise((resolve) => { waits.add({ who, label, isFree, watch, resolve }); });
        asking = !isFree;
        const value = await ask((touch, gap) => link.touch({ at: count, ...touch }, gap));
        asking = false;
        post(label, value, isFree);
        return value;
      },
    },
  };
}
