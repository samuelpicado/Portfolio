import { dropMemory, keepMemories, newId, readMemories } from './memories.js';
import { createMoving } from './moving.js';
import { printRatio, readDay } from './photos.js';
import { Refusal, session } from './server.js';

// The table where photos are got ready before they go into the album: whoever has
// some drops them here, one or a hundred, and each one gets its day, its title, its
// story and the film that makes it move. Everything but the photo can be left empty.
// The same table corrects a photo that is already in the album, or takes it away.
//
// What opens the files is a lot of code, so it only comes when there are files.

const LEAVING = 200;
const ACCEPT = 'image/*,video/*,.heic,.heif,.mov';

const ICON = (line) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${line}"/></svg>`;
const HEART = 'M12 20.300C5.900 15.700 3 12.700 3 9.100A4.700 4.700 0 0 1 7.700 4.300c1.700 0 3.300.9 4.300 2.400 1-1.500 2.600-2.400 4.300-2.400A4.700 4.700 0 0 1 21 9.100c0 3.600-2.900 6.600-9 11.200Z';
const PARTS = `
  <header class="memory-head">
    <h2 class="memory-name" id="memory-name" tabindex="-1"></h2>
    <button class="memory-close" type="button" aria-label="Cerrar">${ICON('m6.500 6.500 11 11M17.500 6.500l-11 11')}</button>
  </header>
  <div class="memory-empty">
    <div class="memory-spot">
      <p class="memory-lead">Suelta aquí las fotos</p>
      <button class="memory-pick memory-main" type="button">Elegir fotos</button>
      <p>Si alguna es una foto en vivo, elige también su archivo .mov y se moverá en el álbum.</p>
    </div>
    <p class="memory-where"></p>
  </div>
  <div class="memory-work">
    <div class="memory-side">
      <div class="memory-frame"><div class="memory-print"><img alt=""><p class="memory-doing"></p></div></div>
      <div class="memory-motion"><span></span><button type="button"></button></div>
    </div>
    <div class="memory-fields">
      <div>
        <label for="memory-day">Día</label>
        <input id="memory-day" type="date" min="1900-01-01" aria-describedby="memory-day-note">
        <p class="memory-note" id="memory-day-note"></p>
        <button class="memory-link" data-too="day" type="button"></button>
      </div>
      <div>
        <label for="memory-title">Título <span>opcional</span></label>
        <input id="memory-title" type="text" maxlength="70" autocomplete="off" enterkeyhint="next">
      </div>
      <div>
        <label for="memory-text">Descripción <span>opcional</span></label>
        <textarea id="memory-text" rows="4" maxlength="900"></textarea>
        <button class="memory-link" data-too="words" type="button"></button>
      </div>
      <label class="memory-favorite"><input type="checkbox"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg>Favorita, con más sitio en su página</label>
    </div>
  </div>
  <div class="memory-strip" role="group" aria-label="Fotos elegidas"></div>
  <p class="memory-told" role="status"></p>
  <footer class="memory-foot">
    <button class="memory-less" type="button"></button>
    <button class="memory-more" type="button">Elegir más</button>
    <button class="memory-keep memory-main" type="button"></button>
  </footer>
  <div class="memory-ask" hidden><p></p><button class="memory-stay" type="button">Seguir aquí</button><button class="memory-go memory-main" type="button"></button></div>
  <input class="memory-files" type="file" accept="${ACCEPT}" multiple hidden>
  <input class="memory-film" type="file" accept="video/*,.mov" hidden>`;

const many = (count, one, more) => `${count} ${count === 1 ? one : more}`;
const dayOf = (date) => date?.slice(0, 10) ?? '';
const say = (date, options) => readDay(dayOf(date))?.toLocaleDateString('es', options);
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
const SHORT = { day: 'numeric', month: 'short', year: 'numeric' };
const inSeconds = (length) => many(length.toLocaleString('es', { maximumFractionDigits: length < 10 ? 1 : 0 }), 'segundo', 'segundos');

export function createAdding(host, { reducedMotion, sound, onKept }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'memory';
  dialog.setAttribute('aria-labelledby', 'memory-name');
  dialog.innerHTML = PARTS;
  host.append(dialog);
  const part = (name) => dialog.querySelector(`.memory-${name}`);
  const [heading, print, doing, motion, strip, told, foot, ask] = ['name', 'print', 'doing', 'motion', 'strip', 'told', 'foot', 'ask'].map(part);
  const [day, title, text] = ['day', 'title', 'text'].map((name) => dialog.querySelector(`#memory-${name}`));
  const note = dialog.querySelector('#memory-day-note');
  const favorite = dialog.querySelector('.memory-favorite input');
  const [dayToo, wordsToo] = ['day', 'words'].map((name) => dialog.querySelector(`[data-too="${name}"]`));
  const [picker, filmPicker] = ['files', 'film'].map(part);
  const [keepButton, lessButton, moreButton] = ['keep', 'less', 'more'].map(part);
  const [askWords, stayButton, goButton] = ask.children;
  const moving = createMoving();
  // Nothing can be dropped with a finger.
  if (matchMedia('(hover: none)').matches) part('lead').textContent = 'Elige las fotos';
  session().then(({ hasServer }) => {
    part('where').textContent = hasServer ? 'Se guardan en privado: solo ustedes dos las ven.' : 'Se guardan solo en este navegador.';
  }, () => {});

  // Each photo on the table, and the one that is being written on
  let items = [];
  let chosen;
  // The photo of the album that is being corrected, if it is not a new one
  let editing = null;
  let reading = 0;
  let working = false;
  let keeping = false;
  let closing = false;
  // Everything of a table that has been cleared is of no use when it arrives.
  let turn = 0;
  let onYes;
  // Already safe, for the album to show them once the table is out of the way
  const landed = [];
  // What there was to say of the last files that arrived
  let news = '';

  const intake = () => import('./album-intake.js');
  const tell = (words) => { told.textContent = words; };
  const urls = new Set();
  const addressOf = (blob) => {
    const address = URL.createObjectURL(blob);
    urls.add(address);
    return address;
  };

  // -------------------------------------------------------------------------
  // What is seen
  // -------------------------------------------------------------------------
  const isBusy = (item) => item.state === 'waiting' || item.state === 'working' || item.making;
  const sameDay = (item) => items.filter((other) => other !== item && dayOf(other.date) === dayOf(item.date));

  function showPrint() {
    const { state, small, big, problem, width, height, name } = chosen;
    print.style.setProperty('--ratio', width ? printRatio(chosen) : 1.2);
    print.dataset.state = state;
    const picture = print.firstElementChild;
    if (big && picture.src !== big) picture.src = big;
    if (!big) picture.removeAttribute('src');
    picture.alt = big ? (title.value || name || 'La foto') : '';
    doing.textContent = state === 'failed' ? problem : small || big ? '' : 'Revelando la foto…';
  }

  function showMotion() {
    const [words, button] = motion.children;
    const { state, film, isVideo, making, done, filmProblem, length } = chosen;
    motion.hidden = state === 'failed';
    button.hidden = isVideo || making;
    if (making) words.textContent = `Preparando ${isVideo ? 'el video' : 'el movimiento'}, ${Math.round((done ?? 0) * 100)} %`;
    else if (filmProblem) words.textContent = `${filmProblem}.`;
    else if (isVideo) words.textContent = length ? `Video de ${inSeconds(length)}` : 'Es un video';
    else if (film) words.textContent = length ? `Se mueve ${inSeconds(length)}` : 'Se mueve';
    else words.textContent = 'Es una foto quieta';
    button.textContent = film && !filmProblem ? 'Quitar el movimiento' : 'Añadir su .mov';
  }

  function showDay() {
    const { date, taken, isVideo } = chosen;
    const what = isVideo ? 'el video' : 'la foto';
    if (day.value !== dayOf(date)) day.value = dayOf(date);
    if (!date) note.textContent = taken ? `Sin día irá al final del álbum. Se hizo el ${say(taken, LONG)}.` : `No se sabe cuándo se hizo ${what}. Sin día irá al final del álbum.`;
    else if (!taken || editing) note.textContent = '';
    else if (dayOf(taken) === dayOf(date)) note.textContent = `Es el día que trae ${what}.`;
    else note.textContent = `El día que trae ${what} es el ${say(taken, LONG)}.`;
    note.hidden = !note.textContent;
    const lost = date && !taken ? items.filter((other) => other !== chosen && !other.date).length : 0;
    dayToo.hidden = !lost;
    dayToo.textContent = `Poner este día en ${lost === 1 ? 'la otra' : `las otras ${lost}`} sin fecha`;
    showToo();
  }
  function showToo() {
    const others = title.value.trim() || text.value.trim() ? sameDay(chosen).length : 0;
    wordsToo.hidden = !others;
    wordsToo.textContent = `Poner lo mismo en ${others === 1 ? 'la otra' : `las otras ${others}`} de este día`;
  }

  // The film goes with the photo that is on the table: once when it is ready, and
  // then for whoever goes over it.
  const filmOf = ({ film, address }) => (film && address) || undefined;
  function play(again) {
    if (chosen && filmOf(chosen) && !reducedMotion.matches) moving.start(print, filmOf(chosen), again);
  }

  // Prints get their shape one by one and push the chosen one out of the strip.
  // Whoever moves the strip is looking for another, and it is left alone.
  let isMoved = false;
  let bringing = 0;
  function bring() {
    if (isMoved || bringing) return;
    bringing = requestAnimationFrame(() => {
      bringing = 0;
      strip.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  function show(item) {
    moving.stop();
    chosen = item;
    [title.value, text.value] = [item.title ?? '', item.text ?? ''];
    favorite.checked = Boolean(item.favorite);
    showPrint();
    showMotion();
    showDay();
    strip.querySelectorAll('button').forEach((button) => {
      if (button.item === item) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    isMoved = false;
    bring();
    play(false);
  }

  // One small print for each photo, together with the ones of its day
  function dressSmall(button) {
    const { item } = button;
    const { small, state, width } = item;
    const picture = button.firstElementChild;
    button.dataset.state = state;
    button.toggleAttribute('data-busy', Boolean(isBusy(item)));
    button.toggleAttribute('data-moves', Boolean(item.film && !item.filmProblem));
    if (width) button.style.setProperty('--ratio', printRatio(item));
    bring();
    if (small && picture.src !== small) picture.src = small;
    button.setAttribute('aria-label', [
      item.title || item.name || 'Foto', say(item.date, LONG) ?? 'sin día', state === 'failed' && item.problem,
    ].filter(Boolean).join(', '));
  }
  function showStrip() {
    strip.hidden = items.length < 2;
    if (strip.hidden) {
      strip.replaceChildren();
      return;
    }
    const old = new Map([...strip.querySelectorAll('button')].map((button) => [button.item, button]));
    const days = new Map();
    items.forEach((item) => {
      const key = dayOf(item.date);
      days.set(key, [...(days.get(key) ?? []), item]);
    });
    strip.replaceChildren(...[...days].sort(([a], [b]) => (a || '9').localeCompare(b || '9')).map(([key, some]) => {
      const group = document.createElement('div');
      const name = document.createElement('p');
      group.className = 'memory-group';
      name.textContent = say(key, SHORT) ?? 'Sin día';
      group.append(name, ...some.map((item) => {
        const button = old.get(item) ?? document.createElement('button');
        if (!button.item) {
          button.type = 'button';
          button.item = item;
          button.append(new Image());
          button.firstElementChild.alt = '';
          button.addEventListener('click', () => show(button.item));
        }
        dressSmall(button);
        return button;
      }));
      return group;
    }));
  }
  const smallOf = (item) => [...strip.querySelectorAll('button')].find((button) => button.item === item);

  function showFoot() {
    const ready = items.filter(({ state }) => state === 'ready');
    const left = items.filter(isBusy).length;
    if (keeping) keepButton.textContent = 'Guardando…';
    else if (left) keepButton.textContent = items.length > 1 ? `Preparando ${items.length - left + 1}/${items.length}` : 'Preparando…';
    else if (editing) keepButton.textContent = 'Guardar los cambios';
    else if (items.length === 1) keepButton.textContent = 'Guardar';
    else keepButton.textContent = ready.length > 1 && ready.some(({ isVideo }) => isVideo) ? `Guardar los ${ready.length}` : `Guardar ${many(ready.length, 'foto', 'fotos')}`;
    const off = Boolean(keeping || left || !ready.length);
    keepButton.setAttribute('aria-disabled', String(off));
    // On their way, nothing about them can change.
    [part('work'), strip, lessButton, moreButton].forEach((element) => { element.inert = keeping; });
    lessButton.textContent = editing ? 'Quitar del álbum' : 'Quitar';
    moreButton.hidden = Boolean(editing);
  }

  function layOut() {
    dialog.dataset.stage = items.length ? 'work' : 'empty';
    heading.textContent = editing ? 'Editar el recuerdo' : 'Añadir fotos';
    foot.hidden = !items.length;
    showStrip();
    showFoot();
  }

  // -------------------------------------------------------------------------
  // Files that arrive
  // -------------------------------------------------------------------------
  async function receive(files) {
    if (!files.length || keeping) return;
    if (editing) {
      const { isFilm } = await intake();
      const film = files.find(isFilm);
      if (film) attach(chosen, film);
      return;
    }
    const mine = turn;
    reading += 1;
    dialog.toggleAttribute('data-reading', true);
    tell(files.length > 3 ? 'Mirando los archivos…' : '');
    const [{ sortOut, nameOf, areApart }, kept] = await Promise.all([intake(), readMemories().catch(() => [])]);
    const { all, strange } = await sortOut(files);
    if (mine !== turn) return;
    reading -= 1;
    dialog.toggleAttribute('data-reading', reading > 0);
    const known = new Set([...kept.map(({ origin }) => origin), ...items.map(({ origin }) => origin)]);
    let again = 0;
    const added = [];
    all.forEach(({ photo, film, known: notes, day: taken, mark }) => {
      // A film that arrives after its photo goes with it.
      const own = !photo && items.find((item) => !item.film && !item.isVideo && item.source && nameOf(item.source) === nameOf(film) && !areApart(item.taken, taken));
      if (own) {
        attach(own, film, notes);
        return;
      }
      if (known.has(mark)) {
        again += 1;
        return;
      }
      known.add(mark);
      const item = {
        id: newId(), origin: mark, name: (photo ?? film).name, source: photo, film, notes, taken, date: taken, isVideo: !photo, state: 'waiting',
      };
      // And a photo that arrives after its film takes it.
      const lone = photo && !film ? items.findIndex((other) => other.isVideo && nameOf(other.film) === nameOf(photo) && !areApart(other.taken, taken)) : -1;
      if (lone >= 0) {
        const [{ film: own2, notes: notes2, title: name, text: story }] = items.splice(lone, 1);
        Object.assign(item, { film: own2, notes: notes2, title: name, text: story });
      }
      added.push(item);
    });
    items.push(...added);
    items.sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
    layOut();
    if (added.length && (!chosen || !items.includes(chosen))) show(added[0]);
    else if (chosen) show(chosen);
    news = [
      again && `${again === 1 ? 'Una ya estaba y no se repite' : `${again} ya estaban y no se repiten`}.`,
      strange.length && `No ${strange.length === 1 ? 'es una foto ni un video' : 'son fotos ni videos'}: ${strange.slice(0, 3).join(', ')}${strange.length > 3 ? ` y ${strange.length - 3} más` : ''}.`,
    ].filter(Boolean).join(' ');
    tell(news);
    if (added.length) sound.play('paper', 0.3, 0.42);
    work();
  }

  // One photo after another, and first the one that is being looked at
  async function work() {
    if (working) return;
    working = true;
    const { develop, developVideo } = await intake();
    for (;;) {
      const mine = turn;
      const item = chosen?.state === 'waiting' ? chosen : items.find(({ state }) => state === 'waiting');
      if (!item) break;
      item.state = 'working';
      if (item === chosen) showPrint();
      showFoot();
      try {
        if (item.isVideo) {
          item.making = true;
          Object.assign(item, { files: await developVideo(item.film, item.notes, (done) => progress(item, done)), making: false });
          item.length = item.files.length;
          item.address = addressOf(item.files.video);
        } else item.files = await develop(item.source);
        if (mine !== turn) continue;
        const { width, height, medium, small } = item.files;
        Object.assign(item, { width, height, big: addressOf(medium), small: addressOf(small), state: 'ready' });
      } catch (problem) {
        console.warn(problem);
        Object.assign(item, { state: 'failed', making: false, problem: /^(Est|El |Falt)/.test(problem.message) ? problem.message : 'Esta foto no se puede abrir' });
      }
      refresh(item);
      if (item.state === 'ready' && item.film && !item.isVideo) await animate(item);
    }
    working = false;
    const lost = items.filter(({ state }) => state === 'failed').length;
    if (lost && items.length > 1) tell(`${news && `${news} `}${many(lost, 'archivo no se puede', 'archivos no se pueden')} abrir y ${lost === 1 ? 'se queda' : 'se quedan'} fuera.`);
  }

  function refresh(item) {
    if (!items.includes(item)) return;
    const button = smallOf(item);
    if (button) dressSmall(button);
    if (item === chosen) {
      showPrint();
      showMotion();
    }
    showFoot();
  }
  function progress(item, done) {
    item.done = done;
    if (item === chosen) showMotion();
  }

  // The film of a photo, made small
  async function animate(item) {
    const mine = turn;
    const { film, notes } = item;
    Object.assign(item, { making: true, done: 0, filmProblem: undefined });
    refresh(item);
    try {
      const { developLive } = await intake();
      const { live, length } = await developLive(film, notes, (done) => progress(item, done));
      if (mine !== turn || item.film !== film) return;
      Object.assign(item, { live, length, address: addressOf(live) });
    } catch (problem) {
      console.warn(problem);
      if (item.film === film) item.filmProblem = /^(Est|El )/.test(problem.message) ? problem.message : 'Este video no se puede leer';
    } finally {
      if (item.film === film) item.making = false;
    }
    refresh(item);
    if (item === chosen) play(false);
  }
  function attach(item, film, notes) {
    Object.assign(item, { film, notes, live: undefined, address: undefined });
    if (item.state === 'ready') animate(item);
  }

  // -------------------------------------------------------------------------
  // Into the album
  // -------------------------------------------------------------------------
  const clean = (words) => words?.trim() || undefined;
  async function keep() {
    if (keepButton.getAttribute('aria-disabled') === 'true') return;
    keeping = true;
    showFoot();
    const words = ({ date, title: name, text: story, favorite: liked }) => ({ date: date || undefined, title: clean(name), text: clean(story), favorite: Boolean(liked) });
    try {
      let some;
      if (editing) {
        const known = (await readMemories()).find(({ id }) => id === chosen.id);
        some = [{ ...known, id: chosen.id, ...words(chosen), ...('live' in chosen ? { live: chosen.filmProblem ? null : chosen.live ?? null } : {}) }];
      } else {
        some = items.filter(({ state }) => state === 'ready').map((item) => {
          const { width, height, source, medium, small, video } = item.files;
          return { id: item.id, origin: item.origin, ...words(item), width, height, source, medium, small, ...(video ? { video } : {}), ...(item.live && !item.filmProblem ? { live: item.live } : {}) };
        });
      }
      await keepMemories(some, (part) => { keepButton.textContent = `Guardando ${Math.min(99, Math.floor(part * 100))} %`; });
      landed.push(...some.map(({ id }) => id));
      await leave();
      sound.play('press', 0.4);
    } catch (problem) {
      const { kept = [] } = problem;
      if (kept.length) {
        landed.push(...kept);
        items = items.filter(({ id }) => !kept.includes(id));
        layOut();
        show(items[0]);
      }
      tell([kept.length && `${many(kept.length, 'ya está guardada', 'ya están guardadas')}. Falta lo que ves aquí.`, whyNot(problem)].filter(Boolean).join(' '));
    } finally {
      keeping = false;
      if (dialog.open) showFoot();
    }
    if (!dialog.open) await arrive();
  }
  function whyNot(problem) {
    console.warn(problem);
    if (problem.name === 'QuotaExceededError') return 'No queda sitio en este navegador. Prueba a guardar menos fotos cada vez.';
    if (problem.status === 401) return 'El candado se ha cerrado. Recarga la página para abrirlo otra vez.';
    return problem instanceof Refusal ? problem.message : 'No se pudo guardar. Vuelve a intentarlo.';
  }
  async function arrive() {
    const ids = landed.splice(0);
    if (ids.length) await onKept(ids);
  }

  async function takeAway() {
    const { id } = editing;
    hideAsk(false);
    keeping = true;
    showFoot();
    keepButton.textContent = 'Quitando…';
    try {
      const known = (await readMemories()).find((memory) => memory.id === id);
      // One of the list cannot be deleted from here, only left out.
      if (known?.source) await dropMemory(id);
      else await keepMemories([{ ...known, id, gone: true }]);
    } catch (problem) {
      tell(whyNot(problem));
      return;
    } finally {
      keeping = false;
      showFoot();
    }
    await leave();
    sound.play('paper', 0.3, 0.42);
    await onKept([]);
  }

  // -------------------------------------------------------------------------
  // Opening and closing
  // -------------------------------------------------------------------------
  function clear() {
    turn += 1;
    reading = 0;
    moving.stop();
    items = [];
    chosen = undefined;
    editing = null;
    picker.value = '';
    dialog.removeAttribute('data-reading');
    dialog.removeAttribute('data-over');
    [...urls].forEach((address) => URL.revokeObjectURL(address));
    urls.clear();
    print.firstElementChild.removeAttribute('src');
    tell('');
    hideAsk(false);
  }
  function start() {
    if (dialog.open) return;
    closing = false;
    dialog.removeAttribute('data-leaving');
    layOut();
    dialog.showModal();
    heading.focus({ preventScroll: true });
    sound.play('paper', 0.3, 0.45);
  }
  async function leave() {
    if (closing || !dialog.open) return;
    closing = true;
    dialog.dataset.leaving = '';
    await new Promise((resolve) => { setTimeout(resolve, reducedMotion.matches ? 120 : LEAVING); });
    dialog.close();
    clear();
    closing = false;
  }

  function showAsk(words, yes, act) {
    askWords.textContent = words;
    goButton.textContent = yes;
    onYes = act;
    foot.hidden = true;
    ask.hidden = false;
    stayButton.focus();
  }
  function hideAsk(focus = true) {
    if (ask.hidden) return;
    ask.hidden = true;
    foot.hidden = !items.length;
    if (focus) keepButton.focus();
  }

  const isChanged = () => editing && (
    (chosen.title ?? '') !== (editing.title ?? '') || (chosen.text ?? '') !== (editing.text ?? '')
    || (chosen.date ?? '') !== (editing.date ?? '') || Boolean(chosen.favorite) !== Boolean(editing.favorite) || 'live' in chosen);
  function askToLeave() {
    if (keeping) return;
    if (!ask.hidden) hideAsk();
    else if (editing && isChanged()) showAsk('¿Salir sin guardar los cambios?', 'Salir', goAway);
    else if (!editing && items.length) {
      const [one, all] = items.some(({ isVideo }) => isVideo) ? ['el video', `los ${items.length} recuerdos`] : ['la foto', `las ${items.length} fotos`];
      showAsk(`¿Salir sin guardar ${items.length === 1 ? one : all}?`, 'Salir', goAway);
    } else goAway();
  }
  const goAway = () => leave().then(arrive);
  window.addEventListener('beforeunload', (event) => { if (keeping) event.preventDefault(); });

  part('pick').addEventListener('click', () => picker.click());
  moreButton.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => {
    const files = [...picker.files];
    picker.value = '';
    receive(files);
  });
  filmPicker.addEventListener('change', () => {
    const [film] = filmPicker.files;
    filmPicker.value = '';
    if (film && chosen) attach(chosen, film);
  });
  motion.lastElementChild.addEventListener('click', () => {
    if (!chosen.film || chosen.filmProblem) {
      filmPicker.click();
      return;
    }
    moving.stop();
    Object.assign(chosen, { film: undefined, live: undefined, address: undefined, length: undefined, filmProblem: undefined });
    refresh(chosen);
  });
  print.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') play(true); });
  print.addEventListener('pointerleave', ({ pointerType }) => { if (pointerType === 'mouse') moving.stop(); });
  print.addEventListener('click', () => play(false));

  day.addEventListener('change', () => {
    // The hour stays: it is what puts the photos of a day in order.
    const clock = chosen.taken?.slice(10) || chosen.date?.slice(10) || '';
    chosen.date = day.value ? day.value + clock : undefined;
    showDay();
    showStrip();
    show(chosen);
  });
  dayToo.addEventListener('click', () => {
    const others = items.filter((other) => other !== chosen && !other.date);
    others.forEach((other) => { other.date = dayOf(chosen.date); });
    showStrip();
    show(chosen);
    day.focus();
    tell(`${many(others.length, 'foto va', 'fotos van')} al ${say(chosen.date, LONG)}.`);
  });
  title.addEventListener('input', () => {
    chosen.title = title.value;
    showToo();
  });
  text.addEventListener('input', () => {
    chosen.text = text.value;
    showToo();
  });
  wordsToo.addEventListener('click', () => {
    const others = sameDay(chosen);
    others.forEach((other) => Object.assign(other, { title: chosen.title, text: chosen.text }));
    text.focus();
    tell(`${many(others.length, 'foto más lleva', 'fotos más llevan')} el mismo título y la misma descripción.`);
  });
  favorite.addEventListener('change', () => { chosen.favorite = favorite.checked; });

  lessButton.addEventListener('click', () => {
    if (editing) {
      showAsk('¿Quitar este recuerdo del álbum? No se puede deshacer.', 'Quitar', takeAway);
      return;
    }
    const i = items.indexOf(chosen);
    items.splice(i, 1);
    layOut();
    if (items.length) show(items[Math.min(i, items.length - 1)]);
    else {
      moving.stop();
      chosen = undefined;
      tell('');
      part('pick').focus();
    }
  });
  keepButton.addEventListener('click', keep);
  ['pointerdown', 'wheel'].forEach((kind) => strip.addEventListener(kind, () => { isMoved = true; }, { passive: true }));
  part('close').addEventListener('click', askToLeave);
  stayButton.addEventListener('click', () => hideAsk());
  goButton.addEventListener('click', () => onYes());
  dialog.addEventListener('cancel', (event) => {
    // The window where files are chosen says it too.
    if (event.target !== dialog) return;
    event.preventDefault();
    askToLeave();
  });
  dialog.addEventListener('close', () => { if (!closing) clear(); });
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  strip.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const all = [...strip.querySelectorAll('button')];
    const next = way && all[all.indexOf(document.activeElement) + way];
    if (!next) return;
    event.preventDefault();
    next.focus();
    show(next.item);
  });
  strip.addEventListener('wheel', (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || strip.scrollWidth <= strip.clientWidth) return;
    event.preventDefault();
    strip.scrollLeft += event.deltaY * (event.deltaMode ? 32 : 1);
  }, { passive: false });

  // Dropped anywhere over the album
  const hasFiles = ({ dataTransfer }) => [...(dataTransfer?.types ?? [])].includes('Files');
  window.addEventListener('dragover', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    const other = [...document.querySelectorAll('dialog[open]')].some((some) => some !== dialog);
    event.dataTransfer.dropEffect = other || keeping ? 'none' : 'copy';
    if (other || keeping) return;
    start();
    dialog.dataset.over = '';
  });
  window.addEventListener('dragleave', (event) => { if (!event.relatedTarget) dialog.removeAttribute('data-over'); });
  window.addEventListener('drop', async (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dialog.removeAttribute('data-over');
    if (!dialog.open) return;
    const { dataTransfer } = event;
    // What was dropped is gone after a moment: it has to be taken before waiting.
    const files = [...dataTransfer.files];
    const entries = [...dataTransfer.items].map((item) => item.webkitGetAsEntry?.()).filter(Boolean);
    const { filesOf } = await intake();
    receive(await filesOf(files, entries));
  });

  return {
    open: start,
    edit(photo) {
      if (dialog.open) return;
      const item = {
        id: photo.id, name: photo.title, date: photo.date, taken: photo.date, title: photo.title, text: photo.text, favorite: photo.favorite,
        width: photo.width, height: photo.height, big: photo.medium, small: photo.small, isVideo: Boolean(photo.video),
        film: photo.live ?? photo.video, address: photo.live ?? photo.video, state: 'ready',
      };
      editing = photo;
      items = [item];
      start();
      show(item);
    },
    get isOpen() { return dialog.open; },
  };
}
