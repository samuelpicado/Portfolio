import { patched } from './far-link.js';
import { ALONE, makeKey } from './far-script.js';
import { createSign } from './far-sign.js';

const BREATH = 60;
const nothing = () => {};

function joined(set, more) {
  const next = new Map(Object.entries(set));
  Object.entries(more).forEach(([name, value]) => {
    next.delete(name);
    next.set(name, value);
  });
  return Object.fromEntries(next);
}

export function createShared(link, room) {
  const { seat, match: first } = link;
  const sign = createSign(link, room);
  const sending = new Map();
  let waiting;
  let ending;
  let timer = 0;
  let isOver = false;
  let heed = { changed: nothing, touched: nothing, left: nothing };
  let giveUp;
  const failure = new Promise((resolve) => { giveUp = resolve; });

  const read = () => [...sending.values(), waiting ?? {}].reduce(patched, link.match.state);
  function hear(state, said) {
    if (said) sending.delete(said.key);
    else link.match.keys?.forEach((key) => sending.delete(key));
    if (!isOver) heed.changed(read(), said?.by);
  }
  async function flush() {
    clearTimeout(timer);
    timer = 0;
    if (!waiting) return;
    const key = makeKey();
    const body = { key, set: waiting, ...(ending && { over: ending }) };
    sending.set(key, waiting);
    [waiting, ending] = [undefined, undefined];
    await link.send('patch', body);
    if (sending.has(key)) await link.peek();
    if (sending.delete(key) && !isOver) heed.changed(read());
    if (!sending.size) flush();
  }
  function put(set) {
    waiting = joined(waiting ?? {}, set);
    if (!sending.size) timer ||= setTimeout(flush, BREATH);
  }

  async function watchNews() {
    for (;;) {
      await link.news();
      const {
        match, isGone, isOther, by,
      } = link.take();
      if (isGone || isOther) giveUp({ isGone, by, match });
    }
  }
  link.follow(() => {
    if (isOver) return;
    sign.refresh();
    if (link.isNear === false) heed.left();
  }, (touch) => { if (!isOver) heed.touched(touch); }, hear);
  watchNews();

  return {
    failure,
    kept: first.state,
    flush,
    finish() {
      flush();
      isOver = true;
      link.finish();
    },
    tools: {
      ...ALONE,
      seat,
      friend: sign.friend,
      isFar: true,
      keep: nothing,
      showTurn: sign.show,
      shared: {
        get isAlone() { return link.isNear === false; },
        get winner() { return link.match.over?.winner; },
        get isEnded() { return Boolean(link.match.over); },
        read,
        put,
        end(set, winner = null) {
          put(set);
          ending = { winner };
          flush();
        },
        follow(listeners) { heed = { ...heed, ...listeners }; },
        touch: (touch, gap) => link.touch(touch, gap),
      },
    },
  };
}
