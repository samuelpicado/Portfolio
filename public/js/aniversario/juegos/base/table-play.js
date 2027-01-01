import { playFar } from './far-duel.js';
import { ALONE } from './far-script.js';
import { createHands } from './table-hands.js';
import { createStage } from './table-stage.js';

const WEB = 2;
const THINKING = 560;
const SHORT = 6;
const BREATH = 16;
const never = () => new Promise(() => {});
const nothing = () => {};
const GAMES = {
  chess: () => import('../tableros/play-chess.js'),
  draughts: () => import('../tableros/play-draughts.js'),
  reversi: () => import('../tableros/play-reversi.js'),
  mancala: () => import('../tableros/play-mancala.js'),
  parchis: () => import('../tableros/play-parchis.js'),
  path: () => import('../tableros/play-path.js'),
  domino: () => import('../tableros/play-domino.js'),
  fleet: () => import('../tableros/play-fleet.js'),
  tower: () => import('../tableros/play-tower.js'),
  twentyone: () => import('../tableros/play-twentyone.js'),
  monopoly: () => import('../monopoly/play-monopoly.js'),
  culprit: () => import('../asesino/play-culprit.js'),
  room: () => import('../cuarto/play-room.js'),
  golf: () => import('../golf/play-golf.js'),
  pool: () => import('../billar/play-pool.js'),
};

export function createTable(section, {
  sound, reducedMotion, cheer, names, showTurn, say, keep, signEnd,
}) {
  const [canvas, spots, tagsPlace, bar, card, side] = ['.board-canvas', '.board-spots', '.board-tags', '.board-bar', '.board-card', '.board-side'].map((query) => section.querySelector(query));
  let stage;
  let hands;
  let mind;
  let asked = 0;
  let head = 0;
  let listeners = [];

  function setBar({ text = '', buttons = [], body } = {}) {
    const line = document.createElement('p');
    line.textContent = text;
    bar.replaceChildren(...(body ? [body] : []), ...(text ? [line] : []), ...buttons.map(({ id, label, isMain, isOff }) => {
      const button = document.createElement('button');
      Object.assign(button, { type: 'button', className: isMain ? 'games-main' : 'games-plain', textContent: label, disabled: Boolean(isOff) });
      button.dataset.id = id;
      return button;
    }));
  }
  [bar, card].forEach((place) => place.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    sound.wake();
    const { id } = button.dataset;
    const heard = listeners.filter(({ ids }) => ids.includes(id));
    listeners = listeners.filter((some) => !heard.includes(some));
    heard.forEach(({ tell }) => tell(id));
  }));
  const press = (...ids) => new Promise((tell) => { listeners.push({ ids, tell }); });
  function ask(text, options) {
    setBar({ text, buttons: options.map(([id, label], i) => ({ id, label, isMain: !i })) });
    bar.querySelector('button').focus({ preventScroll: true });
    return press(...options.map(([id]) => String(id)));
  }

  let settling = 0;
  let shut = nothing;
  async function showCard({
    title, text, note, picture, body: more, says, buttons, lasts, isQuiet,
  }) {
    const paper = document.createElement('div');
    paper.className = 'board-paper';
    paper.toggleAttribute('data-quiet', Boolean(isQuiet));
    paper.toggleAttribute('data-wide', Boolean(more));
    paper.innerHTML = '<h2></h2><p></p><p class="board-note"></p><div class="games-row"></div>';
    const [head, body, aside, row] = paper.children;
    [[head, title], [body, text], [aside, note]].forEach(([place, words]) => {
      place.textContent = words ?? '';
      place.hidden = !words;
    });
    if (picture) {
      const frame = document.createElement('div');
      frame.className = 'board-photo';
      frame.style.setProperty('--ratio', (picture.naturalWidth / picture.naturalHeight).toFixed(4));
      frame.append(picture);
      paper.prepend(frame);
    }
    if (more) aside.before(more);
    row.append(...buttons.map(([id, label, { isOff = false } = {}], i) => {
      const button = document.createElement('button');
      Object.assign(button, { type: 'button', className: i ? 'games-plain' : 'games-main', textContent: label, disabled: isOff });
      button.dataset.id = id;
      return button;
    }));
    card.replaceChildren(paper);
    card.hidden = false;
    sound.play('paper', 0.3, 0.5);
    say([title || says ? `${title ?? says}.` : '', text, note].filter(Boolean).join(' '));
    row.querySelector('button:enabled')?.focus({ preventScroll: true });
    const closed = new Promise((resolve) => { shut = resolve; });
    const waiting = lasts && setTimeout(shut, lasts);
    const id = await Promise.race([press(...buttons.map(([some]) => some)), closed]);
    clearTimeout(waiting);
    if (paper.parentElement === card) {
      card.hidden = true;
      card.replaceChildren();
    }
    return id;
  }

  async function shareCard({ seat, decide }, who, label, card, theirs) {
    if (seat === undefined || who === seat) return decide(who, label, () => showCard(card));
    showCard({ ...card, buttons: [['close', 'Cerrar']], ...theirs });
    const value = await stage.bound(decide(who, label));
    shut();
    return value;
  }

  const waiting = new Map();
  function wakeMind() {
    const worker = new Worker(new URL('./mind.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      waiting.get(data.id)?.resolve(data.move);
      waiting.delete(data.id);
    };
    worker.onerror = () => {
      mind = undefined;
      const left = [...waiting.values()];
      waiting.clear();
      left.forEach(({ alone }) => alone());
    };
    return worker;
  }
  function ponder(game, rules, state, level) {
    asked += 1;
    const id = asked;
    return new Promise((resolve) => {
      const alone = () => resolve(rules.think(state, level === 'hard' ? 'normal' : level));
      waiting.set(id, { resolve, alone });
      try {
        mind ??= wakeMind();
        mind.postMessage({ id, game, state, level });
      } catch {
        waiting.delete(id);
        alone();
      }
    });
  }
  async function think(game, rules, state, level) {
    const [move] = await stage.bound(Promise.all([ponder(game, rules, state, level), new Promise((resolve) => { setTimeout(resolve, reducedMotion.matches ? 150 : THINKING); })]));
    return move;
  }

  async function duel(name, game, ctx, kept) {
    const { rules } = game;
    const { mode, level, coatsOf, namesOf } = ctx;
    let state = kept?.state ?? rules.begin({ first: ctx.first });
    let turns = kept?.turns ?? 0;
    let played = kept?.played ?? [];
    let before;
    const past = [];
    const skin = game.create(ctx, state);
    skin.set(state, played);
    const seatOf = (side) => (side === undefined ? undefined : rules.seatOf?.(state, side) ?? side);
    const white = rules.seatOf && mode === 'versus' ? seatOf(0) : undefined;
    const whoOf = (side, count) => {
      const seat = seatOf(side);
      return mode === 'versus' ? seat : seat ? WEB : mode === 'team' ? count % 2 : 0;
    };
    const plain = (move) => (typeof move === 'object' ? { from: move.from, to: move.to, path: move.path } : move);
    for (;;) {
      const over = rules.verdict(state);
      if (over) {
        keep(name);
        showTurn({ mode });
        setBar();
        hands.end();
        const { at = [0, 0] } = await skin.end(state, over);
        await stage.wait(reducedMotion.matches ? 200 : 650);
        return { winner: seatOf(over.winner), text: skin.tell(over, state, over.winner), at, coat: coatsOf[over.winner ?? 0], names: namesOf };
      }
      const who = whoOf(state.side, turns);
      const note = skin.note?.(state, before) ?? '';
      showTurn({ mode, who, note, white });
      say([who === WEB ? 'Le toca a la web.' : mode === 'solo' ? 'Te toca.' : `Le toca a ${names[who]}.`, note].filter(Boolean).join(' '));
      const moves = rules.moves(state);
      const canUndo = past.some((some) => whoOf(some.state.side, some.turns) !== WEB);
      setBar({ buttons: who === WEB || !canUndo ? [] : [{ id: 'undo', label: 'Deshacer' }] });
      let move;
      if (skin.isForced?.(moves)) {
        [move] = moves;
        await stage.wait(reducedMotion.matches ? 200 : 500);
      } else if (who === WEB) move = await think(name, rules, state, level);
      else move = await Promise.race([skin.ask(state, moves), press('undo')]);
      listeners = [];
      if (move === 'undo') {
        hands.end();
        if (skin.isMidway?.()) {
          sound.play('paper', 0.24, 0.5);
          skin.set(state, played);
          continue;
        }
        let last = past.pop();
        while (past.length && whoOf(last.state.side, last.turns) === WEB) last = past.pop();
        ({ state, turns, played, before } = last);
        sound.play('paper', 0.24, 0.5);
        skin.set(state, played);
        keep(name, { state, turns, played });
        continue;
      }
      setBar();
      past.push({ state, turns, played, before });
      const next = rules.play(state, move);
      await skin.show(state, move, next);
      if (mode !== 'team' || seatOf(state.side) === 0) turns += next.side === state.side ? 0 : 1;
      before = state;
      played = [plain(move)];
      state = next;
      keep(name, { state, turns, played });
    }
  }

  function insets() {
    const [top, low] = [8 + head, bar.offsetHeight + 14];
    if (side.hidden) return [top, 8, low, 8];
    const isBelow = side.offsetWidth > canvas.clientWidth * 0.7;
    return isBelow ? [top, 8, canvas.clientHeight - side.offsetTop + 8, 8] : [top, 8, low, side.offsetLeft + side.offsetWidth + 14];
  }
  function setSide(element) {
    side.replaceChildren(element);
    side.hidden = false;
    stage.setInset(insets());
  }
  function spotOf(at) {
    const { left, top } = canvas.getBoundingClientRect();
    const { x, y } = stage.project(at[0], at[1], at[2] ?? 0);
    return { x: left + x, y: top + y };
  }
  const room = () => [canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight];

  function lay(game, mode, settings) {
    const [width, height] = room();
    setBar({ buttons: (game.bar ?? ['Deshacer']).map((label) => ({ id: '', label })) });
    head = game.hasSign ? Math.max(0, signEnd() - canvas.getBoundingClientRect().top) : 0;
    const isUpright = height > width;
    const { size, at } = game.frame?.(width, height, mode, settings) ?? { size: game.isLong && isUpright ? [game.size[1], game.size[0], game.size[2]] : game.size };
    stage.open({ size, at, thick: game.thick, tilt: game.tilt, inset: insets(), ...game.scene });
    setBar();
    return isUpright;
  }

  function halt() {
    listeners = [];
    card.hidden = true;
    card.replaceChildren();
    side.hidden = true;
    side.replaceChildren();
    setBar();
    hands?.end();
    hands?.heed();
    stage?.close();
  }

  return {
    preload: (name) => GAMES[name](),
    async prepare(name) {
      const { default: game } = await GAMES[name]();
      stage ??= createStage(canvas, tagsPlace, { reducedMotion });
      hands ??= createHands(stage, spots, { sound, reducedMotion });
      return game;
    },
    async play(name, {
      mode, level, first, pictures, kept, settings, data, photos, link, tools,
    }) {
      halt();
      const { default: game } = await GAMES[name]();
      const isUpright = lay(game, mode, settings);
      const coatsOf = mode === 'versus' ? ['rose', 'chrome'] : ['rose', 'gold'];
      const namesOf = mode === 'versus' ? names : [mode === 'team' ? 'Ustedes' : 'Tú', 'La web'];
      const ctx = {
        stage, hands, sound, cheer, coatsOf, namesOf, names, pictures, isUpright, ask, setBar, press, say, showCard, hideCard: () => shut(), photos, showTurn, mode, level, first, settings, data, reducedMotion, setSide, spotOf, ponder: (state) => ponder(name, game.rules, state, level), keep: (state) => keep(name, state), link, ...ALONE, ...tools,
      };
      ctx.shareCard = (...some) => shareCard(ctx, ...some);
      const running = game.play ? game.play(ctx, kept) : link ? playFar(game, ctx, { press }) : duel(name, game, ctx, kept);
      if (!game.isLate) await stage.compile();
      return running;
    },
    async deal(name, settings, first) {
      const game = await this.prepare(name);
      return game.deal?.({ ...settings, first }, (state) => ponder(name, game.rules, state, settings.level));
    },
    async rehearse(name, { mode, level, settings, data, photos, pictures }) {
      const game = await this.prepare(name);
      let since = 0;
      for (const make of game.pieces?.(stage, room(), mode) ?? []) {
        if (performance.now() - since > SHORT) {
          await stage.wait(BREATH);
          since = performance.now();
        }
        make();
      }
      await stage.wait(80);
      const isUpright = lay(game, mode, settings);
      const now = stage.session;
      const ctx = {
        stage, hands: new Proxy({}, { get: () => never }), sound: { play: nothing, wake: nothing, stock: nothing }, cheer: nothing, coatsOf: ['rose', mode === 'versus' ? 'chrome' : 'gold'], namesOf: names, names, pictures, isUpright, ask: never, setBar: nothing, press: never, say: nothing, showCard: never, hideCard: nothing, photos, showTurn: nothing, mode, level, first: 0, settings, data, reducedMotion, isRehearsal: true, setSide: nothing, spotOf, ponder: (state) => ponder(name, game.rules, state, level), keep: nothing, ...ALONE, shareCard: never,
      };
      try {
        if (game.play) game.play(ctx).catch(console.warn);
        else {
          const state = game.rules.begin({ first: 0 });
          game.create(ctx, state).set(state, []);
        }
        if (game.isLate) await stage.bound(stage.drawn);
        else {
          await stage.wait(BREATH);
          await stage.compile();
        }
        if (now !== stage.session) return;
        stage.render();
      } catch (problem) {
        console.warn(problem);
      }
      if (now === stage.session) stage.close({ isSaving: true });
    },
    stop() {
      halt();
      stage?.forget();
    },
    empty: () => stage?.empty(),
    resize() {
      const fill = () => {
        if (!canvas.clientWidth || !stage) return;
        stage.setInset(insets());
        hands.refresh();
      };
      fill();
      clearTimeout(settling);
      settling = setTimeout(() => {
        if (stage && (canvas.clientWidth !== stage.view.width || canvas.clientHeight !== stage.view.height)) fill();
      }, 60);
    },
    spotOf,
    get stage() { return stage; },
  };
}
