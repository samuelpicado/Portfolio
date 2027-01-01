import {
  blanksOf, closing, guessesOf, heartsOf, MOST_LETTERS, nextStroke, readSketch, strokesOf, weighGuess, winnerOf, wordOf,
} from './rules-sketch.js';
import { createFollower } from './sketch-follow.js';
import { createGallery } from './sketch-gallery.js';
import {
  encode, GRID, simplify, snap, squeeze, TOOLS,
} from './sketch-ink.js';
import { createPen, createSheet } from './sketch-sheet.js';
import { turnPage } from './sketch-turn.js';
import { createView, HEART, make } from './sketch-view.js';

const FULL = 8500;
const KEPT = 5400;
const TICK = 200;
const SYNC = 4000;
const LIVE = 130;
const LAST = 10;
const STEP = 14;
const LEAP = 48;
const GLANCE = 1100;
const REST = 4000;
const NOISES = {
  pencil: ['lapiz', 0.62, 0.86], marker: ['plumon', 0.5, 0.9], crayon: ['crayon', 0.66, 0.84], eraser: ['goma', 0.62, 0.86],
};
const WARM = ['Frío', 'Tibio', 'Caliente'];
const nothing = () => {};

export const clockOf = (time) => {
  const seconds = Math.max(1, Math.round(time / 1000));
  return seconds < 60 ? `${seconds} ${seconds === 1 ? 'segundo' : 'segundos'}` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function createSketch(table, {
  sound, reducedMotion, cheer, names, showTurn, say,
}) {
  const view = createView(table);
  const { find, page, leaf } = view;
  const [tools, guess, end, peek, warm, input, typing] = [
    '.sketch-tools', '.sketch-guess', '.sketch-end', '.sketch-peek', '.sketch-warm', '#sketch-guess', '.sketch-typing',
  ].map(find);
  const sheet = createSheet(page, { reducedMotion });
  const holding = { tool: 'pencil', color: 0, size: 1 };
  const isTouch = matchMedia('(pointer: coarse)');
  let game;
  let quiet = 0;

  function rustle(op, speed = 0) {
    clearTimeout(quiet);
    Object.entries(NOISES).forEach(([tool, [name, most, slow]]) => {
      const force = op?.tool === tool ? Math.min(1, speed / 2600) : 0;
      sound.hold(name, force ? most * (0.16 + 0.84 * force ** 0.7) : 0, slow + force * 0.36);
    });
    if (speed) quiet = setTimeout(rustle, 110);
  }
  const gallery = createGallery(document.body, { sound, reducedMotion, onSpeed: rustle });
  const follower = createFollower(sheet, { reducedMotion, onTip: view.tip, onSpeed: rustle });

  const read = () => (game.shared ? game.shared.read() : game.flat);
  function put(set) {
    if (game.shared) game.shared.put(set);
    else {
      Object.entries(set).forEach(([key, value]) => {
        if (value === null) delete game.flat[key];
        else game.flat[key] = value;
      });
      game.keep(game.flat);
    }
    refresh();
  }
  const isDrawer = () => !game.shared || game.seat === game.now.drawer;
  const canDraw = () => isDrawer() && game.now.phase === 'draw' && !game.isFlipping;

  let movedAt = 0;
  let sentAt = 0;
  const pen = createPen(page, {
    sheet,
    toolOf: () => ({ ...holding }),
    onLive(op, far) {
      const now = performance.now();
      if (far) rustle(op, (far / Math.max(8, now - movedAt)) * 1000);
      movedAt = now;
      if (!game?.shared || now - sentAt < LIVE) return;
      sentAt = now;
      game.shared.touch({
        r: game.now.round, i: nextStroke(read(), game.now.round), s: encode({ ...op, points: simplify(op.points, 1.4) }), t: Math.round(game.spent),
      }, LIVE);
    },
    onStroke(code) {
      const { round } = game.now;
      const codes = strokesOf(read(), round);
      if (codes.join('').length + code.length > FULL) {
        tellSmall('La hoja ya no admite más trazos. Deshaz alguno para seguir.');
        return;
      }
      if (holding.tool === 'wash') {
        if (!sheet.canFill(game.last)) {
          tellSmall('Ahí hay una línea. Toca un hueco para pintarlo.');
          return;
        }
        sound.foley([['splat', { level: 0.6 }]]);
      }
      game.wiped = undefined;
      put({ [`s${round}.${nextStroke(read(), round)}`]: code });
    },
    onLift: () => rustle(),
    onMove(point, kind, isInside) {
      if (kind === 'touch') return;
      view.ring(point && isInside && canDraw() ? point : undefined, holding);
    },
  });
  page.addEventListener('pointerleave', () => view.ring(undefined, holding));
  let rolled = 0;
  page.addEventListener('wheel', (event) => {
    if (!canDraw() || pen.isBusy || holding.tool === 'wash' || event.ctrlKey) return;
    event.preventDefault();
    if (event.timeStamp - rolled < 110) return;
    rolled = event.timeStamp;
    const size = Math.max(0, Math.min(2, holding.size - Math.sign(event.deltaY)));
    if (size === holding.size) return;
    take({ size });
    const box = page.getBoundingClientRect();
    view.ring([snap(((event.clientX - box.left) / box.width) * GRID), snap(((event.clientY - box.top) / box.height) * GRID)], holding);
  }, { passive: false });

  function tellSmall(text) {
    const old = leaf.querySelector('.sketch-toast');
    old?.remove();
    const toast = make('p', 'sketch-toast', { textContent: text });
    leaf.append(toast);
    say(text);
    setTimeout(() => toast.remove(), 2600);
  }

  const known = (blanks) => blanks.map(({ char, isShown, isGap }) => (isShown || isGap ? char : '_')).join(' ');
  function showWord({ entry, round, letters, phase }, isOpen) {
    if (!entry) {
      view.word([], '');
      return;
    }
    const isAll = isOpen || phase === 'done';
    const blanks = blanksOf(entry, round, letters, isAll);
    const signature = `${round}|${letters}|${isAll}`;
    if (signature === game.shownWord) return;
    game.shownWord = signature;
    view.word(blanks, isAll ? `La palabra es ${wordOf(entry)}` : `${blanks.filter(({ isGap }) => !isGap).length} letras: ${known(blanks)}`);
  }

  function showGuesses(now, flat) {
    const list = guessesOf(flat, now.round);
    const place = find('.sketch-said');
    if (list.length < place.childElementCount) place.replaceChildren();
    list.forEach(({ text, warm: mark, i }, at) => {
      let item = place.children[at];
      if (!item) {
        const weight = weighGuess(text, now.entry);
        item = make('li', '');
        item.append(make('span', '', { textContent: text }), make('i', ''));
        item.dataset.weight = weight;
        if (weight === 'near') item.lastElementChild.textContent = 'Casi';
        place.append(item);
        if (at >= (game.heard ?? 0) && weight !== 'hit') {
          sound.foley([[weight === 'near' ? 'tine' : 'paper-tick', { level: weight === 'near' ? 0.4 : 0.5 }]]);
          if (weight === 'near' && !reducedMotion.matches) item.animate({ scale: [1, 1.12, 1] }, { duration: 420, easing: 'ease-in-out' });
        }
      }
      if (mark === undefined || item.dataset.warm === String(mark)) return;
      item.dataset.warm = mark;
      item.lastElementChild.textContent = WARM[mark];
      if (!isDrawer()) sound.play('pick');
      item.dataset.i = i;
    });
    game.heard = list.length;
    place.scrollTop = place.scrollHeight;
    place.scrollLeft = place.scrollWidth;
    const latest = list.at(-1);
    warm.hidden = !game.shared || !isDrawer() || now.phase !== 'draw' || !latest || latest.warm !== undefined;
    warm.dataset.i = latest?.i ?? '';
  }

  function tellTurn({ drawer, phase, points, mode }) {
    if (phase === 'end') return;
    const mine = game.seat === drawer;
    const note = !game.shared ? `Dibuja ${names[drawer]}` : mine ? 'Dibujas tú' : 'Adivinas tú';
    (game.tools?.showTurn ?? showTurn)({
      who: drawer, isBig: true, note, values: mode === 'versus' ? points : undefined,
    });
  }

  const button = (text, act, name = 'games-main') => {
    const some = make('button', name, { type: 'button', textContent: text });
    some.dataset.act = act;
    return some;
  };
  function noteCover({ drawer }) {
    const heart = make('span', 'coat-heart', { innerHTML: HEART });
    heart.dataset.who = drawer;
    return [
      heart, make('h2', '', { textContent: `Dibuja ${names[drawer]}` }),
      make('p', '', { textContent: `Que ${names[1 - drawer]} no mire: van a salir tres palabras.` }), button('Ver las palabras', 'words'),
    ];
  }
  function noteChoose({ options }) {
    const slips = make('div', 'sketch-options');
    slips.append(...options.map((entry, i) => {
      const slip = make('button', 'sketch-option', { type: 'button', textContent: wordOf(entry) });
      slip.dataset.option = i;
      return slip;
    }));
    return [make('h2', '', { textContent: '¿Cuál dibujas?' }), slips];
  }
  function noteWait({ drawer }) {
    const heart = make('span', 'coat-heart', { innerHTML: HEART });
    heart.dataset.who = drawer;
    return [heart, make('h2', '', { textContent: `${names[drawer]} está eligiendo` }), make('p', '', { textContent: 'En cuanto trace la primera línea, empieza el reloj.' })];
  }
  function showNote(now) {
    const { phase, round } = now;
    if (phase !== 'pick') {
      view.note();
      return;
    }
    const isWaiting = !isDrawer();
    const kind = isWaiting ? 'wait' : game.shared || game.isOpen ? 'choose' : 'cover';
    const name = `${kind}${round}`;
    if (find('.sketch-note').dataset.name === name && !find('.sketch-note').hidden) return;
    const note = view.note(name, () => ({ wait: noteWait, choose: noteChoose, cover: noteCover })[kind](now));
    note.dataset.kind = kind;
    if (!reducedMotion.matches) note.animate({ opacity: [0, 1], translate: ['0 10px', '0 0'] }, { duration: 260, easing: 'ease-out' });
    if (kind === 'choose' && !reducedMotion.matches) {
      note.querySelectorAll('.sketch-option').forEach((slip, i) => slip.animate(
        { opacity: [0, 1], translate: ['0 26px', '0 0'], rotate: [`${(i - 1) * 9}deg`, '0deg'] },
        { duration: 320, delay: 80 + i * 70, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' },
      ));
      sound.play('paper', 0.3, 0.5);
    }
    note.querySelector('button')?.focus({ preventScroll: true });
  }

  const stamps = [...find('.sketch-stamp').children];
  function showEnd(now, flat, isNews) {
    const {
      round, rounds, isHit, out, hearts, entry,
    } = now;
    const hit = flat[`h${round}`];
    const word = wordOf(entry);
    stamps.forEach((stamp, i) => stamp.toggleAttribute('data-on', i < hearts));
    find('.sketch-tells').textContent = isHit ? `Era «${word}». ${names[1 - now.drawer]} lo adivinó en ${clockOf(hit.t)}.`
      : `Era «${word}». ${out === 'time' ? 'Se acabó el tiempo.' : 'Esta no salió.'}`;
    find('[data-act="next"]').textContent = round + 1 < rounds ? `Ahora dibuja ${names[now.drawerOf(round + 1)]}` : 'Ver los dibujos';
    if (!isNews) return;
    say(find('.sketch-tells').textContent);
    if (isHit) {
      sound.play('charm', 0.34);
      navigator.vibrate?.([12, 60, 16]);
      const { left, top, width, height } = page.getBoundingClientRect();
      cheer({
        x: left + width / 2, y: top + height * 0.42, wide: width * 0.7, count: 12 + hearts * 7, force: 1, coat: now.drawer ? 'pink' : 'chrome',
      });
    } else sound.play('paper', 0.36, 0.4);
    stamps.slice(0, hearts).forEach((stamp, i) => {
      sound.foley([['stamp', { level: 0.55, late: 0.3 + i * 0.2, rate: 1 + i * 0.09 }]]);
      if (!reducedMotion.matches) {
        stamp.animate({ scale: [1.9, 0.94, 1], opacity: [0, 1, 1] }, {
          duration: 260, delay: 260 + i * 200, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards',
        });
      }
    });
    if (!isTouch.matches || !game.shared) setTimeout(() => { if (game?.now.phase === 'done') find('[data-act="next"]').focus({ preventScroll: true }); }, 60);
  }

  async function flip() {
    if (reducedMotion.matches || !sheet.codes.length || document.hidden) return;
    const own = game;
    own.isFlipping = true;
    sound.play('paper', 0.6, 0.7);
    await turnPage(leaf, sheet.copy(isTouch.matches ? 680 : 900));
    own.isFlipping = false;
    if (game === own) pen.toggle(canDraw());
  }

  function enter(now, flat, isFirst) {
    follower.stop();
    if (!isFirst) flip();
    sheet.clear();
    find('.sketch-said').replaceChildren();
    Object.assign(game, {
      spent: now.spent, isOpen: false, wiped: undefined, heard: isFirst ? guessesOf(flat, now.round).length : 0, shownWord: undefined, warned: undefined, cursor: [GRID / 2, GRID / 2],
    });
    Object.assign(holding, { tool: 'pencil', color: 0, size: 1 });
    view.hold(holding);
    input.value = '';
    typing.hidden = true;
    const long = (text) => make('span', 'sketch-long', { textContent: text });
    find('.sketch-round').replaceChildren(
      long('Dibujo '),
      `${Math.min(now.round + 1, now.rounds)} de ${now.rounds}`,
      long(now.mode === 'team' && now.total ? `. ${now.total} ${now.total === 1 ? 'corazón' : 'corazones'}` : ''),
    );
  }

  function refresh() {
    if (!game) return;
    const flat = read();
    const now = readSketch(flat);
    const { round, phase } = now;
    const before = game.now;
    game.now = now;
    if (phase === 'end') {
      close(flat, now);
      return;
    }
    const isNewRound = before?.round !== round;
    if (isNewRound) enter(now, flat, !before);
    const isNewPhase = isNewRound || before.phase !== phase;
    const codes = strokesOf(flat, round);
    if (isDrawer()) sheet.set(codes, { isQuick: isNewRound });
    else follower.set(codes, isNewRound || phase === 'done');
    table.dataset.phase = phase;
    table.dataset.part = !game.shared ? 'both' : isDrawer() ? 'draw' : 'guess';
    page.setAttribute('aria-label', isDrawer() ? 'Hoja de dibujo. Con el teclado: las flechas mueven el lápiz y Espacio lo baja o lo levanta.' : `El dibujo de ${names[now.drawer]}`);
    tools.hidden = !isDrawer();
    tools.toggleAttribute('data-away', phase === 'done');
    tools.inert = phase !== 'draw';
    guess.hidden = isDrawer();
    guess.toggleAttribute('data-away', phase === 'done');
    guess.inert = phase !== 'draw';
    end.hidden = phase !== 'done';
    peek.hidden = Boolean(game.shared) || phase !== 'draw';
    find('.sketch-tools [data-act="hit"]').textContent = game.shared ? 'Es esa' : '¡Adivinó!';
    table.querySelectorAll('[data-act="letter"]').forEach((some) => { some.disabled = now.letters >= MOST_LETTERS || phase !== 'draw'; });
    find('[data-act="undo"]').disabled = !codes.length && !game.wiped;
    find('[data-act="clear"]').disabled = !codes.length;
    showWord(now, game.shared ? isDrawer() : game.isPeeking);
    if (before && !isNewRound && now.letters > before.letters) sound.play('pick');
    showGuesses(now, flat);
    showNote(now);
    showTime();
    if (isNewPhase) {
      tellTurn(now);
      pen.toggle(false);
      if (phase === 'draw') {
        say(isDrawer() ? (game.shared ? `Dibuja «${wordOf(now.entry)}».` : 'A dibujar.') : `${names[now.drawer]} ya puede dibujar.`);
        if (isDrawer()) page.focus({ preventScroll: true });
        else if (!isTouch.matches) input.focus({ preventScroll: true });
      }
      if (phase === 'done') {
        game.spent = flat[`h${round}`]?.t ?? game.spent;
        showEnd(now, flat, Boolean(before) && !isNewRound);
        rustle();
        view.ring(undefined, holding);
      }
    }
    pen.toggle(canDraw());
  }

  function showTime() {
    const { time, phase } = game.now;
    view.time(phase === 'pick' ? time : time - game.spent, time);
  }
  function tick() {
    if (!game?.now) return;
    const now = performance.now();
    const passed = Math.min(1000, now - game.at);
    game.at = now;
    const { phase, time, round } = game.now;
    if (phase !== 'draw' || document.hidden) return;
    const isBegun = game.spent > 0 || sheet.codes.length > 0 || pen.isBusy;
    if (!isBegun || game.shared?.isAlone) return;
    game.spent += passed;
    if (time) {
      const left = Math.ceil((time - game.spent) / 1000);
      if (left <= LAST && left > 0 && game.warned !== left) {
        game.warned = left;
        sound.foley([['wood-knock', { level: 0.18 + (LAST - left) * 0.026, rate: left % 2 ? 1.5 : 1.68 }]]);
      }
    }
    showTime();
    if (!isDrawer()) return;
    if (time && game.spent >= time) {
      if (pen.isBusy) pen.finish();
      put({ [`t${round}`]: time, [`o${round}`]: 'time' });
    } else if (now - game.syncedAt > SYNC) {
      game.syncedAt = now;
      put({ [`t${round}`]: Math.round(game.spent) });
    }
  }

  function solve(isHit, why = 'out') {
    const { round, phase } = game.now;
    if (phase !== 'draw') return;
    if (pen.isBusy) pen.finish();
    const spent = Math.max(1, Math.round(game.spent));
    put({ [`t${round}`]: spent, ...(isHit ? { [`h${round}`]: { t: spent } } : { [`o${round}`]: why }) });
  }
  function next() {
    const flat = read();
    const { round, rounds, phase } = game.now;
    if (phase !== 'done') return;
    const codes = strokesOf(flat, round);
    const set = closing(flat, round, game.shared ? squeeze(codes, KEPT) : codes);
    if (round + 1 < rounds) {
      put(set);
      return;
    }
    if (game.shared) {
      const last = { ...flat, ...set };
      game.shared.end(set, winnerOf(readSketch(last)) ?? null);
      refresh();
    } else put(set);
  }
  function undo() {
    const { round } = game.now;
    if (!canDraw() || pen.isBusy) return;
    sound.play('paper', 0.24, 0.35);
    if (game.wiped) {
      const codes = game.wiped;
      game.wiped = undefined;
      put(Object.fromEntries(codes.map((code, i) => [`s${round}.${i}`, code])));
      return;
    }
    const last = nextStroke(read(), round) - 1;
    if (last >= 0) put({ [`s${round}.${last}`]: null });
  }
  function wipe() {
    const { round } = game.now;
    const flat = read();
    const codes = strokesOf(flat, round);
    if (!canDraw() || !codes.length) return;
    game.wiped = codes;
    sound.play('paper', 0.4, 0.6);
    put(Object.fromEntries(Object.keys(flat).filter((key) => key.startsWith(`s${round}.`)).map((key) => [key, null])));
  }
  const giveLetter = () => {
    const { round, letters, phase } = game.now;
    if (phase === 'draw' && letters < MOST_LETTERS) put({ [`l${round}`]: letters + 1 });
  };
  function take(more) {
    if (Object.entries(more).some(([key, value]) => holding[key] !== value)) sound.play('pick');
    Object.assign(holding, more);
    if ('color' in more && holding.tool === 'eraser') holding.tool = 'pencil';
    view.hold(holding);
  }
  function answer(text) {
    const { round, entry, phase } = game.now;
    const said = text.trim().slice(0, 36);
    if (phase !== 'draw' || !said) return;
    const weight = weighGuess(said, entry);
    input.value = '';
    if (weight === 'none') return;
    const list = guessesOf(read(), round);
    const spent = Math.max(1, Math.round(game.spent));
    put({ [`g${round}.${(list.at(-1)?.i ?? -1) + 1}`]: said, ...(weight === 'hit' && { [`h${round}`]: { t: spent } }) });
  }
  function tellTyping() {
    if (!game?.shared || isDrawer()) return;
    game.shared.touch({ r: game.now.round, g: input.value.slice(0, 36) }, 240);
  }

  const ACTS = {
    words() {
      sound.wake();
      game.isOpen = true;
      showNote(game.now);
    },
    undo, clear: wipe, letter: giveLetter, hit: () => solve(true), out: () => solve(false), give: () => solve(false, 'give'), next,
  };
  table.addEventListener('click', (event) => {
    if (!game?.now) return;
    const { act, tool, color, size, option, warm: mark } = event.target.closest('button')?.dataset ?? {};
    if (act && ACTS[act]) ACTS[act]();
    else if (tool) take({ tool });
    else if (color) take({ color: Number(color) });
    else if (size) take({ size: Number(size) });
    else if (option && game.now.phase === 'pick') {
      sound.play('paper', 0.36, 0.55);
      put({ [`c${game.now.round}`]: Number(option) });
    } else if (mark) put({ [`w${game.now.round}.${warm.dataset.i}`]: Number(mark) });
  });
  page.addEventListener('pointerdown', (event) => {
    sound.wake();
    const box = page.getBoundingClientRect();
    if (game) game.last = [snap(((event.clientX - box.left) / box.width) * GRID), snap(((event.clientY - box.top) / box.height) * GRID)];
  }, { capture: true });
  page.addEventListener('keydown', (event) => {
    if (!canDraw() || event.metaKey || event.altKey) return;
    if (event.ctrlKey) {
      if (event.key.toLowerCase() !== 'z') return;
      event.preventDefault();
      undo();
      return;
    }
    const way = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    }[event.key];
    if (way) {
      event.preventDefault();
      const far = event.shiftKey ? LEAP : STEP;
      game.cursor = game.cursor.map((value, i) => snap(value + way[i] * far));
      if (pen.isBusy) pen.move(game.cursor);
      view.ring(game.cursor, holding);
    } else if (event.key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      if (pen.isBusy) pen.finish();
      else {
        game.last = game.cursor;
        pen.start(game.cursor);
      }
      view.ring(game.cursor, holding);
    } else if (Number(event.key) >= 1 && Number(event.key) <= TOOLS.length) take({ tool: TOOLS[Number(event.key) - 1] });
  });
  page.addEventListener('blur', () => { if (pen.isBusy) pen.finish(); });

  let hiding = 0;
  const look = (value) => {
    clearTimeout(hiding);
    if (!game?.now || game.isPeeking === value) return;
    game.isPeeking = value;
    peek.toggleAttribute('data-held', value);
    showWord(game.now, value && game.now.phase === 'draw');
  };
  let peekedAt = 0;
  const open = () => {
    peekedAt = performance.now();
    look(true);
  };
  peek.addEventListener('pointerdown', (event) => {
    peek.setPointerCapture(event.pointerId);
    open();
  });
  ['pointerup', 'pointercancel', 'keyup'].forEach((name) => peek.addEventListener(name, () => {
    clearTimeout(hiding);
    hiding = setTimeout(look, Math.max(0, GLANCE - (performance.now() - peekedAt)), false);
  }));
  peek.addEventListener('blur', () => look(false));
  peek.addEventListener('keydown', (event) => { if ([' ', 'Enter'].includes(event.key) && !event.repeat) open(); });
  peek.addEventListener('contextmenu', (event) => event.preventDefault());

  guess.addEventListener('submit', (event) => {
    event.preventDefault();
    if (game?.now) answer(input.value);
    tellTyping();
  });
  input.addEventListener('input', tellTyping);
  const useOwnKeys = () => input.setAttribute('inputmode', isTouch.matches ? 'none' : 'text');
  isTouch.addEventListener('change', useOwnKeys);
  useOwnKeys();
  find('.sketch-keys').addEventListener('pointerdown', (event) => {
    const { key } = event.target.closest('button')?.dataset ?? {};
    if (!key || !game?.now) return;
    event.preventDefault();
    sound.wake();
    if (key === 'send') {
      guess.requestSubmit();
      return;
    }
    sound.foley([['paper-tick', { level: 0.3, rate: 1.3 }]]);
    if (key === 'back') input.value = input.value.slice(0, -1);
    else if (input.value.length < 36) input.value += key;
    tellTyping();
  });

  let resting = 0;
  function hearTouch({
    r, i, s, t, g,
  }) {
    if (!game?.now || r !== game.now.round || game.now.phase !== 'draw') return;
    if (typeof s === 'string' && !isDrawer()) {
      if (Number.isFinite(t)) game.spent = Math.max(game.spent, t);
      follower.live(i, s);
    } else if (typeof g === 'string' && isDrawer()) {
      clearTimeout(resting);
      typing.hidden = !g;
      typing.textContent = g ? `${g}…` : '';
      if (g) resting = setTimeout(() => { typing.hidden = true; }, REST);
    }
  }

  function close(flat, now) {
    const { done } = game;
    silence();
    done({
      flat,
      ...now,
      winner: winnerOf(now),
      works: now.rounds && flat.f.words.map((options, round) => {
        const hit = flat[`h${round}`];
        const [drawer, seeker] = [now.drawerOf(round), 1 - now.drawerOf(round)].map((who) => names[who]);
        return {
          word: wordOf(options[flat[`c${round}`] ?? 0]),
          codes: strokesOf(flat, round),
          hearts: heartsOf(flat, round),
          text: `Lo dibujó ${drawer}. ${hit ? `${seeker} lo adivinó en ${clockOf(hit.t)}.` : `${seeker} no lo adivinó.`}`,
        };
      }),
    });
  }
  function silence() {
    clearInterval(game?.ticking);
    game = undefined;
    pen.toggle(false);
    follower.stop();
    rustle();
    view.ring(undefined, holding);
    leaf.querySelectorAll('.sketch-turn, .sketch-toast').forEach((some) => some.remove());
  }

  new ResizeObserver(() => sheet.resize(page.clientWidth)).observe(page);
  view.hold(holding);

  return {
    get isOpen() { return gallery.isOpen; },
    prints: gallery.prints,
    play({ flat, keep = nothing, tools: far }) {
      this.stop();
      view.paper();
      sound.stock([...Object.values(NOISES).map(([name]) => name), 'splat']);
      return new Promise((resolve) => {
        game = {
          flat, keep, tools: far, shared: far?.shared, seat: far?.seat, done: resolve, spent: 0, at: performance.now(), syncedAt: performance.now(), isPeeking: false, cursor: [GRID / 2, GRID / 2],
        };
        sheet.resize(page.clientWidth);
        setTimeout(sheet.ready, 500);
        far?.shared.follow({ changed: refresh, touched: hearTouch });
        game.ticking = setInterval(tick, TICK);
        if (!far) keep(flat);
        refresh();
      });
    },
    stop() {
      if (gallery.isOpen) gallery.close();
      if (!game) return;
      const { done } = game;
      if (pen.isBusy) pen.finish();
      if (!game) return;
      if (!game.shared && game.now?.phase === 'draw') {
        game.flat[`t${game.now.round}`] = Math.round(game.spent);
        game.keep(game.flat);
      }
      silence();
      done(null);
    },
  };
}
