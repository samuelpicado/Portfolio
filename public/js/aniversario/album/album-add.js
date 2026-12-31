import { dropMemory, keepMemories, newId, readMemories } from '../comun/memories.js';
import { createMoving } from '../comun/moving.js';
import { printRatio, readDay } from '../comun/photos.js';
import { Refusal, session } from '../comun/server.js';
import { createProgress } from './album-progress.js';

const LEAVING = 200;
const LANES = 2;
const MANY = 8;
const HELD = 120e6;
const HAS_FOLDERS = 'webkitdirectory' in HTMLInputElement.prototype;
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
      <div class="memory-picks">
        <button class="memory-pick memory-main" type="button">Elegir fotos</button>
        <button class="memory-folder" type="button">Elegir una carpeta</button>
      </div>
      <p class="memory-hint">Si alguna es una foto en vivo, elige también su archivo .mov y se moverá en el álbum.</p>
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
  <div class="memory-progress" hidden><div class="memory-bar" role="progressbar" aria-label="Fotos guardadas" aria-valuemin="0" aria-valuemax="100"><span></span></div><p></p><p></p></div>
  <p class="memory-told" role="status"></p>
  <footer class="memory-foot">
    <button class="memory-less" type="button"></button>
    <button class="memory-more" type="button">Elegir más</button>
    <button class="memory-folder" type="button">Otra carpeta</button>
    <button class="memory-keep memory-main" type="button"></button>
  </footer>
  <div class="memory-ask" hidden><p></p><button class="memory-stay" type="button">Seguir aquí</button><button class="memory-go memory-main" type="button"></button></div>
  <input class="memory-files" type="file" accept="${ACCEPT}" multiple hidden>
  <input class="memory-whole" type="file" webkitdirectory multiple hidden>
  <input class="memory-film" type="file" accept="video/*,.mov" hidden>`;

const many = (count, one, more) => `${count} ${count === 1 ? one : more}`;
const dayOf = (date) => date?.slice(0, 10) ?? '';
const say = (date, options) => readDay(dayOf(date))?.toLocaleDateString('es', options);
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
const SHORT = { day: 'numeric', month: 'short', year: 'numeric' };
const LIST = new Intl.ListFormat('es');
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
  const [picker, folderPicker, filmPicker] = ['files', 'whole', 'film'].map(part);
  const [keepButton, lessButton, moreButton] = ['keep', 'less', 'more'].map(part);
  const folderButtons = [...dialog.querySelectorAll('.memory-folder')];
  const [askWords, stayButton, goButton] = ask.children;
  const moving = createMoving();
  const isTouch = matchMedia('(hover: none)').matches;
  folderButtons.forEach((button) => { button.hidden = !HAS_FOLDERS; });
  if (HAS_FOLDERS) {
    part('hint').textContent = 'De una carpeta entran todas las fotos y los videos, cada uno en su día. Las fotos en vivo se unen solas con su archivo .mov.';
    if (!isTouch) part('lead').textContent = 'Suelta aquí fotos o carpetas';
  }
  if (isTouch) part('lead').textContent = 'Elige las fotos';
  session().then(({ hasServer }) => {
    part('where').textContent = hasServer ? 'Se guardan en privado: solo ustedes dos las ven.' : 'Se guardan solo en este navegador.';
  }, () => {});

  let items = [];
  let chosen;
  let editing = null;
  let reading = 0;
  let lanes = 0;
  let keeping = null;
  let wake;
  let closing = false;
  let turn = 0;
  let onYes;
  const landed = [];
  let news = '';

  const intake = () => import('./album-intake.js');
  const tell = (words) => { told.textContent = words; };
  const urls = new Set();
  const addressOf = (blob) => {
    const address = URL.createObjectURL(blob);
    urls.add(address);
    return address;
  };

  const isLost = ({ state }) => state === 'failed';
  const isWaiting = ({ state, wants, making }) => state === 'waiting' || (state === 'ready' && wants && !making);
  const isBusy = (item) => isWaiting(item) || item.state === 'working' || item.making;
  const hasVideo = (some) => some.some(({ isVideo }) => isVideo);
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

  const filmOf = ({ film, address }) => (film && address) || undefined;
  function play(again) {
    if (chosen && filmOf(chosen) && !reducedMotion.matches) moving.start(print, filmOf(chosen), again);
  }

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
    if (!keeping) play(false);
    if (isWaiting(item)) work();
  }

  function dressSmall(button) {
    const { item } = button;
    const { small, state, width } = item;
    const picture = button.firstElementChild;
    button.dataset.state = state;
    button.toggleAttribute('data-busy', Boolean(state === 'working' || item.making));
    button.toggleAttribute('data-moves', Boolean(item.film && !item.filmProblem));
    if (width) button.style.setProperty('--ratio', printRatio(item));
    bring();
    if (small && picture.src !== small) picture.src = small;
    button.setAttribute('aria-label', [
      item.title || item.name || 'Foto', say(item.date, LONG) ?? 'sin día', state === 'failed' && item.problem,
    ].filter(Boolean).join(', '));
  }
  let buttons = new Map();
  function showStrip() {
    const old = buttons;
    buttons = new Map();
    strip.hidden = items.length < 2 && !keeping;
    if (strip.hidden) {
      strip.replaceChildren();
      return;
    }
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
        buttons.set(item, button);
        return button;
      }));
      return group;
    }));
  }

  const sayKeeping = () => { if (keeping) keepButton.textContent = keeping.words ?? (keeping.isOver ? 'Terminando…' : meter.words); };
  const meter = createProgress(part('progress'), { sizeOf: (item) => weightOf(item), onDraw: () => sayKeeping() });
  function showFoot() {
    const good = items.filter((item) => !isLost(item));
    const isStuck = editing && items.some(isBusy);
    if (keeping) sayKeeping();
    else if (isStuck) keepButton.textContent = 'Preparando…';
    else if (editing) keepButton.textContent = 'Guardar los cambios';
    else if (!good.length) keepButton.textContent = 'Cerrar';
    else if (items.length === 1) keepButton.textContent = 'Guardar';
    else keepButton.textContent = good.length > 1 && hasVideo(good) ? `Guardar los ${good.length}` : `Guardar ${many(good.length, 'foto', 'fotos')}`;
    keepButton.setAttribute('aria-disabled', String(Boolean(keeping || isStuck)));
    const canStop = keeping?.total > 1;
    [part('work'), strip].forEach((element) => { element.inert = Boolean(keeping); });
    lessButton.inert = Boolean(keeping && (!canStop || keeping.isOver));
    lessButton.textContent = canStop ? 'Parar' : editing ? 'Quitar del álbum' : 'Quitar';
    [moreButton, ...folderButtons].forEach((button) => { button.hidden = Boolean(editing || keeping) || (button !== moreButton && !HAS_FOLDERS); });
  }

  function layOut() {
    dialog.dataset.stage = items.length ? 'work' : 'empty';
    heading.textContent = editing ? 'Editar el recuerdo' : 'Añadir fotos';
    foot.hidden = !items.length;
    showStrip();
    showFoot();
  }

  function sayFolders(names, added) {
    if (!added.length) return '';
    const videos = added.filter(({ isVideo }) => isVideo).length;
    const photos = added.length - videos;
    const days = added.map(({ date }) => dayOf(date)).filter(Boolean);
    const [from, to] = [days[0], days.at(-1)].map((date) => say(date, SHORT));
    const lost = added.length - days.length;
    return [
      `De ${names.length === 1 ? `«${names[0]}»` : `${names.length} carpetas`} ${added.length === 1 ? 'entra' : 'entran'} ${[photos && many(photos, 'foto', 'fotos'), videos && many(videos, 'video', 'videos')].filter(Boolean).join(' y ')}`,
      days.length && (from === to ? `, del ${from}` : `, del ${from} al ${to}`),
      '.',
      lost && days.length && ` ${lost === 1 ? 'Una va' : `${lost} van`} al final, sin día.`,
      lost && !days.length && ' No se sabe de qué día.',
    ].filter(Boolean).join('');
  }

  async function receive(files) {
    if (keeping) return;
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
    const [{ sortOut, nameOf, areApart }, { topFolders }, kept] = await Promise.all([intake(), import('./album-folder.js'), readMemories().catch(() => [])]);
    const names = topFolders(files);
    const { all, strange, broken } = await sortOut(files, (seen, total) => {
      if (mine === turn && total > MANY) tell(`Mirando los archivos, ${seen} de ${total}`);
    });
    if (mine !== turn) return;
    reading -= 1;
    dialog.toggleAttribute('data-reading', reading > 0);
    const known = new Set([...kept.map(({ origin }) => origin), ...items.map(({ origin }) => origin)]);
    let again = 0;
    let joined = 0;
    const added = [];
    all.forEach(({ photo, film, known: notes, day: taken, mark, text: story, favorite: liked }) => {
      const own = !photo && items.find((item) => !item.film && !item.isVideo && item.source && nameOf(item.source) === nameOf(film) && !areApart(item.taken, taken));
      if (own) {
        attach(own, film, notes);
        joined += 1;
        return;
      }
      if (known.has(mark)) {
        again += 1;
        return;
      }
      known.add(mark);
      const item = {
        id: newId(), origin: mark, name: (photo ?? film).name, source: photo, film, notes, taken, date: taken, text: story, favorite: liked, isVideo: !photo, state: 'waiting',
      };
      const lone = photo && !film ? items.findIndex((other) => other.isVideo && nameOf(other.film) === nameOf(photo) && !areApart(other.taken, taken)) : -1;
      if (lone >= 0) {
        const [other] = items.splice(lone, 1);
        Object.assign(item, { film: other.film, notes: other.notes, title: other.title, text: other.text ?? story });
      }
      added.push(item);
    });
    items.push(...added);
    items.sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
    layOut();
    if (added.length && (!chosen || !items.includes(chosen))) show(added[0]);
    else if (chosen) show(chosen);
    const out = [...strange, ...broken];
    const isEmpty = !all.length && !out.length;
    news = [
      isEmpty && (names.length === 1 ? `En «${names[0]}» no hay fotos ni videos.` : 'Ahí no hay fotos ni videos.'),
      names.length && sayFolders(names, added),
      joined && `${joined === 1 ? 'Un .mov se unió a su foto' : `${joined} .mov se unieron a sus fotos`}.`,
      again && `${again === 1 ? 'Una ya estaba y no se repite' : `${again} ya estaban y no se repiten`}.`,
      out.length && `Se ${out.length === 1 ? 'queda' : 'quedan'} fuera ${LIST.format([...out.slice(0, 3), out.length > 3 && `${out.length - 3} más`].filter(Boolean))}.`,
    ].filter(Boolean).join(' ');
    tell(news);
    if (added.length) sound.play('paper', 0.3, 0.42);
    work();
  }

  const weightOf = ({ files, live }) => [files?.source, files?.medium, files?.small, files?.video, live].reduce((sum, file) => sum + (file?.size ?? 0), 0);
  const isFull = () => items.reduce((sum, item) => sum + (item.isSent ? 0 : weightOf(item)), 0) > HELD;
  function nextItem() {
    if (chosen && isWaiting(chosen)) return chosen;
    return isFull() ? undefined : items.find(isWaiting);
  }

  function work() {
    while (lanes < LANES) {
      lanes += 1;
      runLane();
    }
  }
  async function runLane() {
    const tools = await intake();
    for (let item = nextItem(); item; item = nextItem()) {
      if (item.state === 'waiting') await prepare(item, tools);
      if (item.state === 'ready' && item.wants && !item.making) await animate(item);
    }
    lanes -= 1;
    const lost = items.filter(isLost).length;
    if (!lanes && !keeping && lost && items.length > 1) tell(`${news && `${news} `}${many(lost, 'archivo no se puede', 'archivos no se pueden')} abrir y ${lost === 1 ? 'se queda' : 'se quedan'} fuera.`);
  }

  async function prepare(item, { develop, developVideo }) {
    const mine = turn;
    item.state = 'working';
    if (item === chosen) showPrint();
    const small = buttons.get(item);
    if (small) dressSmall(small);
    showFoot();
    try {
      let length;
      if (item.isVideo) item.making = true;
      const files = item.isVideo ? await developVideo(item.film, item.notes, (done) => progress(item, done)) : await develop(item.source);
      if (mine !== turn || !items.includes(item)) return;
      if (item.isVideo) length = files.length;
      const { width, height } = files;
      Object.assign(item, {
        files, length, width, height, making: false, big: addressOf(files.medium), small: addressOf(files.small), ...(files.video ? { address: addressOf(files.video) } : {}), state: 'ready',
      });
      item.wants = Boolean(item.film && !item.isVideo);
    } catch (problem) {
      console.warn(problem);
      Object.assign(item, { state: 'failed', making: false, problem: /^(Est|El |Falt)/.test(problem.message) ? problem.message : 'Esta foto no se puede abrir' });
    }
    refresh(item);
  }

  function refresh(item) {
    wake?.();
    if (!items.includes(item)) return;
    const button = buttons.get(item);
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
    if (keeping) meter.draw();
  }

  async function animate(item) {
    const mine = turn;
    const { film, notes } = item;
    Object.assign(item, { making: true, wants: false, done: 0, filmProblem: undefined });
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
    Object.assign(item, { film, notes, live: undefined, address: undefined, filmProblem: undefined, making: false, wants: true });
    refresh(item);
    work();
  }

  const clean = (words) => words?.trim() || undefined;
  const wordsOf = ({ date, title: name, text: story, favorite: liked }) => ({ date: date || undefined, title: clean(name), text: clean(story), favorite: Boolean(liked) });
  function toMemory(item) {
    const { width, height, source, medium, small, video } = item.files;
    return { id: item.id, origin: item.origin, ...wordsOf(item), width, height, source, medium, small, ...(video ? { video } : {}), ...(item.live && !item.filmProblem ? { live: item.live } : {}) };
  }

  async function* readyOnes() {
    while (!keeping.isOver) {
      const item = items.find((some) => some.state === 'ready' && !isBusy(some) && !some.isTaken);
      if (item) {
        item.isTaken = true;
        show(item);
        yield toMemory(item);
      } else if (items.some(isBusy)) await new Promise((resolve) => { wake = resolve; });
      else return;
    }
  }
  function letGo(ids) {
    const gone = new Set(ids);
    items.filter(({ id }) => gone.has(id)).forEach((item) => {
      const { big, small, address, filmProblem } = item;
      if (filmProblem) keeping.still += 1;
      const button = buttons.get(item);
      const group = button?.parentElement;
      button?.remove();
      buttons.delete(item);
      if (group && !group.querySelector('button')) group.remove();
      if (item !== chosen) [big, small, address].filter((one) => urls.delete(one)).forEach((one) => URL.revokeObjectURL(one));
    });
    items = items.filter(({ id }) => !gone.has(id));
    landed.push(...ids);
    keeping.done += ids.length;
    work();
  }
  const ofId = (id) => items.find((item) => item.id === id);
  function showSent(id, sent) {
    keeping.parts.set(id, sent);
    const item = ofId(id);
    if (item && sent === 1) item.isSent = true;
    const button = buttons.get(item);
    if (button) {
      button.style.setProperty('--sent', sent);
      button.dataset.sent = sent === 1 ? 'whole' : 'part';
    }
    meter.draw();
  }
  async function keepNew() {
    const known = new Set(items.filter(isLost));
    items.forEach((item) => { item.isTaken = false; });
    if (keeping.total > MANY) tell('Deja esta página abierta hasta que termine. Si se cierra, elige la misma carpeta y sigue por donde iba.');
    work();
    await keepMemories(readyOnes(), {
      isPatient: keeping.total > MANY,
      onSent: showSent,
      onKept: letGo,
      onRefused(id, problem) {
        keeping.parts.delete(id);
        delete buttons.get(ofId(id))?.dataset.sent;
        Object.assign(ofId(id), { state: 'failed', problem: problem.message });
        refresh(ofId(id));
      },
    });
    const lost = items.filter((item) => isLost(item) && !known.has(item));
    const left = items.filter((item) => !isLost(item));
    const { done, still } = keeping;
    if (!lost.length && !left.length && !still) return true;
    if (items.length) {
      layOut();
      show(items[0]);
    } else rest();
    tell([
      done ? `${many(done, 'recuerdo ya está', 'recuerdos ya están')} en el álbum.` : 'Todavía no se ha guardado ninguno.',
      left.length && `${left.length === 1 ? 'Falta uno' : `Faltan ${left.length}`}.`,
      lost.length && `${lost.length === 1 ? 'Uno se queda' : `${lost.length} se quedan`} fuera.`,
      still && `${still === 1 ? 'Una foto se guardó quieta' : `${still} fotos se guardaron quietas`} porque su .mov no se puede leer.`,
    ].filter(Boolean).join(' '));
    return false;
  }
  function rest() {
    moving.stop();
    chosen = undefined;
    layOut();
  }

  let lamp;
  const stayAwake = async () => { if (keeping && !document.hidden) lamp = await navigator.wakeLock?.request('screen').catch(() => undefined); };
  document.addEventListener('visibilitychange', stayAwake);

  async function keep() {
    if (keepButton.getAttribute('aria-disabled') === 'true') return;
    if (!editing && items.every(isLost)) {
      goAway();
      return;
    }
    const good = items.filter((item) => !isLost(item));
    let isWhole = false;
    keeping = { total: good.length, parts: new Map(), done: 0, still: 0, isOver: false };
    meter.start(good, keeping.parts);
    showFoot();
    stayAwake();
    try {
      if (editing) {
        const known = (await readMemories()).find(({ id }) => id === chosen.id);
        await keepMemories([{ ...known, id: chosen.id, ...wordsOf(chosen), ...('live' in chosen ? { live: chosen.filmProblem ? null : chosen.live ?? null } : {}) }], { onSent: showSent });
        landed.push(chosen.id);
        isWhole = true;
      } else isWhole = await keepNew();
      if (isWhole) await leave();
      sound.play('press', 0.4);
    } catch (problem) {
      const { done } = keeping;
      if (done && items.length) show(items[0]);
      tell([done && `${many(done, 'ya está guardada', 'ya están guardadas')}. Falta lo que ves aquí.`, whyNot(problem)].filter(Boolean).join(' '));
    } finally {
      keeping = null;
      meter.stop(isWhole);
      items.forEach((item) => { delete buttons.get(item)?.dataset.sent; });
      lamp?.release().catch(() => {});
      lamp = undefined;
      hideAsk(false);
      if (dialog.open) layOut();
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
    keeping = { total: 1, words: 'Quitando…' };
    showFoot();
    try {
      const known = (await readMemories()).find((memory) => memory.id === id);
      if (known?.source) await dropMemory(id);
      else await keepMemories([{ ...known, id, gone: true }]);
    } catch (problem) {
      tell(whyNot(problem));
      return;
    } finally {
      keeping = null;
      showFoot();
    }
    await leave();
    sound.play('paper', 0.3, 0.42);
    await onKept([]);
  }

  function clear() {
    turn += 1;
    reading = 0;
    moving.stop();
    items = [];
    chosen = undefined;
    editing = null;
    news = '';
    wake?.();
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
  function stopKeeping() {
    hideAsk(false);
    keeping.isOver = true;
    wake?.();
    meter.finish();
    showFoot();
  }
  function askToLeave() {
    if (!ask.hidden) hideAsk();
    else if (keeping) {
      if (keeping.total > 1 && !keeping.isOver) showAsk('Todavía se están guardando. ¿Parar aquí?', 'Parar', stopKeeping);
    }
    else if (editing && isChanged()) showAsk('¿Salir sin guardar los cambios?', 'Salir', goAway);
    else if (!editing && !items.every(isLost)) {
      const [one, all] = hasVideo(items) ? ['el video', `los ${items.length} recuerdos`] : ['la foto', `las ${items.length} fotos`];
      showAsk(`¿Salir sin guardar ${items.length === 1 ? one : all}?`, 'Salir', goAway);
    } else goAway();
  }
  const goAway = () => leave().then(arrive);
  window.addEventListener('beforeunload', (event) => { if (keeping) event.preventDefault(); });

  part('pick').addEventListener('click', () => picker.click());
  moreButton.addEventListener('click', () => picker.click());
  folderButtons.forEach((button) => button.addEventListener('click', () => folderPicker.click()));
  folderPicker.addEventListener('change', () => {
    const files = [...folderPicker.files];
    folderPicker.value = '';
    receive(files);
  });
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
    Object.assign(chosen, { film: undefined, live: undefined, address: undefined, length: undefined, filmProblem: undefined, wants: false });
    refresh(chosen);
  });
  print.addEventListener('pointerenter', ({ pointerType }) => { if (pointerType === 'mouse') play(true); });
  print.addEventListener('pointerleave', ({ pointerType }) => { if (pointerType === 'mouse') moving.stop(); });
  print.addEventListener('click', () => play(false));

  day.addEventListener('change', () => {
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
    if (keeping) {
      stopKeeping();
      return;
    }
    if (editing) {
      showAsk('¿Quitar este recuerdo del álbum? No se puede deshacer.', 'Quitar', takeAway);
      return;
    }
    const i = items.indexOf(chosen);
    items.splice(i, 1);
    layOut();
    if (items.length) show(items[Math.min(i, items.length - 1)]);
    else {
      rest();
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
    const files = [...dataTransfer.files];
    const entries = [...dataTransfer.items].map((item) => item.webkitGetAsEntry?.()).filter(Boolean);
    const { filesOf } = await import('./album-folder.js');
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
