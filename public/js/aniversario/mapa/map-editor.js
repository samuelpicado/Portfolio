import { newId } from '../comun/memories.js';
import { keyOf } from '../comun/photos.js';
import { nameOf, yearOf } from '../comun/years.js';
import { createFields, packDetail } from './detalles/fields.js';
import { icon, KINDS } from './detalles/kinds.js';
import { dropMoment, IDEAS, ideaDay, keepMoment, keepNote, leftToWrite, NOTES, placesOf, readDay, sayDay, stampOf } from './map-story.js';

const LEAVING = 200;
const PHOTOS = 6;
const CROSS = 'm6.5 6.5 11 11M17.5 6.5l-11 11';
const PARTS = `
  <header class="pen-head">
    <button class="pen-back" type="button">${icon('M14 5.5 7.5 12l6.5 6.5')}<span>Lista</span></button>
    <h2 id="pen-name" tabindex="-1">Escribir el mapa</h2>
    <button class="pen-round pen-close" type="button" aria-label="Cerrar">${icon(CROSS)}</button>
  </header>
  <div class="pen-work">
    <nav class="pen-list" aria-label="Momentos y plantillas"></nav>
    <div class="pen-sheet">
      <div class="pen-start">
        <p class="pen-lead">Elige una plantilla o empieza un momento nuevo</p>
        <p>Las plantillas son preguntas para ayudarte. Solo las ves tú, y nada sale en el mapa hasta que marcas «Ya se puede ver».</p>
      </div>
      <form class="pen-form" novalidate>
        <div class="pen-idea"><p class="pen-question"></p><p class="pen-hint"></p></div>
        <section class="pen-field" aria-labelledby="pen-photos">
          <span id="pen-photos">Fotos</span>
          <ul class="pen-photos"></ul>
          <button class="pen-more pen-choose" type="button">Elegir del álbum</button>
          <p class="pen-hint" data-of="photos"></p>
        </section>
        <div class="pen-field">
          <label for="pen-day">Día</label>
          <input id="pen-day" type="date" min="1990-01-01" aria-describedby="pen-day-hint">
          <label class="pen-check"><input id="pen-loose" type="checkbox"><span>No recuerdo el día exacto, solo el mes</span></label>
          <p class="pen-hint" id="pen-day-hint"></p>
        </div>
        <div class="pen-field"><label for="pen-title">Título</label><input id="pen-title" type="text" maxlength="70" autocomplete="off"></div>
        <div class="pen-field"><label for="pen-place">Lugar <span>opcional</span></label><input id="pen-place" type="text" maxlength="60" autocomplete="off"></div>
        <div class="pen-field"><label for="pen-text">Lo que pasó <span>opcional si hay foto</span></label><textarea id="pen-text" rows="6" maxlength="900"></textarea></div>
        <fieldset class="pen-field pen-detail">
          <legend>Detalle interactivo <span>opcional</span></legend>
          <div class="pen-kinds"></div>
          <p class="pen-hint" data-of="kind"></p>
          <div class="pen-own"></div>
          <button class="pen-more pen-try" type="button">Probarlo</button>
        </fieldset>
        <label class="pen-switch"><input id="pen-ready" type="checkbox" role="switch" aria-describedby="pen-ready-hint"><i aria-hidden="true"></i><span>Ya se puede ver</span></label>
        <p class="pen-hint" id="pen-ready-hint"></p>
      </form>
      <form class="pen-words" novalidate>
        <div class="pen-field"><label for="pen-note"></label><textarea id="pen-note" rows="5" maxlength="300" aria-describedby="pen-note-hint"></textarea><p class="pen-hint" id="pen-note-hint"></p></div>
      </form>
      <div class="pen-picker" role="group" aria-label="Fotos del álbum" hidden>
        <div class="pen-picker-head"><p></p><button class="pen-main" type="button">Listo</button></div>
        <div class="pen-grid"></div>
      </div>
    </div>
  </div>
  <footer class="pen-foot">
    <p class="pen-told" role="status"></p>
    <button class="pen-less" type="button"></button>
    <button class="pen-more pen-see" type="button">Verlo en el mapa</button>
    <button class="pen-main pen-keep" type="button"></button>
  </footer>
  <div class="pen-ask" role="alertdialog" aria-labelledby="pen-ask-text" hidden><p id="pen-ask-text"></p><div></div></div>`;

const make = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text) element.textContent = text;
  return element;
};
const press = (name, text, onClick) => {
  const button = make('button', name, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
};

export function createEditor(host, { sound, reducedMotion, try: tryOut, onChange, onClose }) {
  const dialog = make('dialog', 'pen');
  dialog.innerHTML = PARTS;
  dialog.setAttribute('aria-labelledby', 'pen-name');
  host.append(dialog);
  const part = (name) => dialog.querySelector(`.pen-${name}`);
  const [list, form, wording, picker, grid, told, asking, own, kinds] = ['list', 'form', 'words', 'picker', 'grid', 'told', 'ask', 'own', 'kinds'].map(part);
  const [keep, less, see, trying] = ['keep', 'less', 'see', 'try'].map(part);
  const typed = () => {
    if (told.hasAttribute('data-bad')) say();
    refresh();
  };
  const [day, loose, title, place, text, ready, note] = ['day', 'loose', 'title', 'place', 'text', 'ready', 'note'].map((name) => dialog.querySelector(`#pen-${name}`));
  const hintOf = (name) => dialog.querySelector(`[data-of="${name}"]`);

  let story;
  let photos = [];
  let known = new Map();
  let data = {};
  let names = [];
  let draft;
  let noteName;
  let saved = '';
  let detailsOf = {};
  let isBusy = false;
  let isLeaving = false;

  const start = () => readDay(data.juntos);
  const dates = () => readDay(data.pasos?.desde ?? data.saliendo);
  const written = () => story.moments.filter(({ dropped }) => !dropped);
  const found = (id) => written().find((moment) => moment.id === id);
  const ideaOf = (id) => IDEAS.find((idea) => idea.id === id);

  function pack() {
    if (noteName) return { name: noteName, text: note.value.trim() };
    if (!draft) return undefined;
    const { id, date, photos: chosen, kind } = draft;
    return {
      id, date, loose: loose.checked || undefined, title: title.value.trim(), place: place.value.trim(), text: text.value.trim(), photos: chosen, detail: packDetail({ ...detailsOf[kind], kind }), ready: ready.checked,
    };
  }
  const isDirty = () => Boolean(draft || noteName) && JSON.stringify(pack()) !== saved;
  const say = (words = '', isBad = false) => {
    told.textContent = words;
    told.toggleAttribute('data-bad', isBad);
  };

  const phrasesOf = () => ({ ...NOTES, ...Object.fromEntries(placesOf(data).map(({ id, title: name }) => [id, { name, hint: 'Una frase sobre este lugar.' }])) });

  function entry({ id, name, below, state }) {
    const button = press('pen-entry', '', () => leaveTo(() => choose(id)));
    button.dataset.id = id;
    button.dataset.state = state;
    button.append(make('b', '', name), make('span', '', below));
    if ((draft?.id ?? noteName) === id) button.setAttribute('aria-current', 'true');
    return button;
  }

  function renderList() {
    const [from, until] = [start(), dates()];
    const groups = new Map();
    const put = (year, at, item) => {
      const { name } = nameOf(year, from ?? (year < 100 ? new Date() : undefined));
      if (!groups.has(name)) groups.set(name, { name, year, items: [] });
      groups.get(name).items.push({ at, item });
    };
    written().forEach((moment) => {
      const when = readDay(moment.date);
      const idea = ideaOf(moment.id);
      const year = when ? yearOf(when, from, until) : idea?.year ?? Infinity;
      put(year, when?.getTime() ?? Infinity, entry({
        id: moment.id,
        name: moment.title || idea?.question || 'Sin título',
        below: `${moment.ready ? '' : 'Borrador'}${moment.date ? `${moment.ready ? '' : ', '}${sayDay(moment.date, moment.loose)}` : ''}`,
        state: moment.ready ? 'ready' : 'draft',
      }));
    });
    leftToWrite(story).forEach((idea, i) => put(idea.year, 1e15 + i, entry({ id: idea.id, name: idea.question, below: 'Plantilla sin llenar', state: 'idea' })));
    const total = written().length;
    const open = written().filter((moment) => moment.ready).length;
    const top = make('div', 'pen-top');
    top.append(press('pen-main', 'Nuevo momento', () => leaveTo(() => choose(newId()))), make('p', 'pen-hint', total ? `${open} a la vista, ${total - open} en borrador` : 'Todavía no hay ningún momento escrito'));
    const blocks = [...groups.values()].sort((a, b) => a.year - b.year).map(({ name, items }) => {
      const block = make('section');
      block.append(make('h3', '', name), ...items.sort((a, b) => a.at - b.at).map(({ item }) => item));
      return block;
    });
    const phrases = make('section');
    phrases.append(make('h3', '', 'Frases sueltas'), ...Object.entries(phrasesOf()).map(([name, { name: said }]) => entry({
      id: name, name: said, below: story.notes[name] || 'Sin escribir', state: story.notes[name] ? 'ready' : 'idea',
    })));
    const gone = story.moments.filter(({ id, dropped }) => dropped && ideaOf(id));
    const rest = [];
    if (gone.length) {
      const more = make('details', 'pen-gone');
      more.append(make('summary', '', `Plantillas quitadas (${gone.length})`), ...gone.map(({ id }) => entry({ id, name: ideaOf(id).question, below: 'Quitada', state: 'idea' })));
      rest.push(more);
    }
    const at = list.scrollTop;
    list.replaceChildren(top, ...blocks, phrases, ...rest);
    list.scrollTop = at;
  }

  const missing = () => {
    const now = pack();
    const need = [!now.date && 'el día', !now.title && 'el título', !now.text && !now.photos.length && 'un texto o una foto'].filter(Boolean);
    return need.length > 1 ? `${need.slice(0, -1).join(', ')} y ${need.at(-1)}` : need[0];
  };

  function refresh() {
    if (noteName) {
      keep.textContent = 'Guardar';
      less.hidden = true;
      see.hidden = true;
      return;
    }
    if (!draft) return;
    const now = pack();
    const need = missing();
    if (need && ready.checked) ready.checked = false;
    dialog.querySelector('#pen-ready-hint').textContent = need ? `Para que se vea falta ${need}.` : ready.checked ? 'Sale en el mapa para los dos.' : 'Mientras esté apagado, solo lo ves tú.';
    keep.textContent = ready.checked ? 'Guardar y mostrar' : 'Guardar borrador';
    const isKept = Boolean(found(draft.id));
    less.hidden = !isKept && !(ideaOf(draft.id) && !story.moments.some(({ id }) => id === draft.id));
    less.textContent = isKept ? 'Borrar' : 'Quitar plantilla';
    see.hidden = !found(draft.id)?.ready || isDirty();
    hintOf('photos').textContent = now.photos.length > 1 ? 'La primera sale en grande. Toca otra para ponerla de primera.' : '';
    const { kind } = draft;
    const kindHint = hintOf('kind');
    if (!kind) kindHint.textContent = 'Algo pequeño que se toca, además de la foto y el texto.';
    else if (kind === 'candado' && (!now.date || now.loose)) kindHint.textContent = `${KINDS[kind].about} Necesita el día exacto.`;
    else kindHint.textContent = KINDS[kind].about;
    trying.hidden = !kind;
    trying.disabled = !kind || !KINDS[kind].isReady(now.detail, now);
    dialog.querySelector('#pen-day-hint').textContent = draft.isKnownDay && now.date === draft.isKnownDay ? 'Es el día que ya está guardado en la web. Cámbialo si no fue ese.' : '';
  }

  function renderPhotos() {
    const rows = draft.photos.map((key, i) => {
      const photo = known.get(key);
      const item = make('li');
      const picture = press('pen-print', '', () => {
        if (!i) return;
        draft.photos.splice(i, 1);
        draft.photos.unshift(key);
        renderPhotos();
      });
      picture.setAttribute('aria-label', i ? 'Poner de primera' : 'Foto principal');
      if (photo) {
        const image = make('img');
        Object.assign(image, { src: photo.small, alt: '' });
        picture.append(image);
      } else picture.append(make('span', '', 'Ya no está en el álbum'));
      const drop = press('pen-round', '', () => {
        draft.photos.splice(i, 1);
        renderPhotos();
      });
      drop.setAttribute('aria-label', 'Quitar esta foto');
      drop.innerHTML = icon(CROSS);
      item.append(picture, drop);
      return item;
    });
    const box = part('photos');
    box.replaceChildren(...rows);
    box.hidden = !rows.length;
    refresh();
  }

  function openPicker() {
    const free = photos.filter(({ isSample }) => !isSample).map((photo) => ({ photo, when: readDay(photo.date) })).sort((a, b) => (a.when ?? Infinity) - (b.when ?? Infinity));
    const head = part('picker-head').querySelector('p');
    const count = () => { head.textContent = free.length ? `${draft.photos.length} de ${PHOTOS} fotos` : ''; };
    const marks = new Map();
    const mark = () => marks.forEach((button, key) => {
      const at = draft.photos.indexOf(key);
      button.setAttribute('aria-pressed', String(at >= 0));
      button.dataset.at = at >= 0 ? at + 1 : '';
    });
    grid.replaceChildren();
    let group;
    let last;
    free.forEach(({ photo, when }) => {
      const month = when ? sayDay(stampOf(when), true) : 'Sin fecha';
      if (month !== last) {
        last = month;
        group = make('div', 'pen-shots');
        group.dataset.time = when?.getTime() ?? '';
        grid.append(make('h3', '', month), group);
      }
      const key = keyOf(photo);
      const button = press('pen-shot', '', () => {
        const at = draft.photos.indexOf(key);
        if (at >= 0) draft.photos.splice(at, 1);
        else if (draft.photos.length < PHOTOS) draft.photos.push(key);
        else return;
        sound.play('pick');
        if (at < 0) suggest(photo);
        mark();
        count();
      });
      button.setAttribute('aria-label', photo.title || (when ? `Foto del ${sayDay(stampOf(when))}` : 'Foto'));
      button.style.setProperty('--ratio', photo.width / photo.height);
      const image = make('img');
      Object.assign(image, { loading: 'lazy', alt: '', src: photo.small });
      button.append(image);
      group.append(button);
      marks.set(key, button);
    });
    if (!free.length) grid.append(make('p', 'pen-none', 'Todavía no hay fotos propias en el álbum. Cuando agregues alguna, la verás aquí.'));
    mark();
    count();
    picker.hidden = false;
    dialog.dataset.picking = '';
    const near = readDay(day.value)?.getTime();
    if (near) {
      const closest = [...grid.querySelectorAll('.pen-shots')].filter(({ dataset }) => dataset.time).sort((a, b) => Math.abs(a.dataset.time - near) - Math.abs(b.dataset.time - near))[0];
      if (closest) grid.scrollTop = closest.previousElementSibling.offsetTop;
    }
    part('picker-head').querySelector('button').focus({ preventScroll: true });
  }
  function closePicker() {
    if (picker.hidden) return;
    picker.hidden = true;
    delete dialog.dataset.picking;
    if (told.hasAttribute('data-bad')) say();
    renderPhotos();
    part('choose').focus({ preventScroll: true });
  }
  function suggest(photo) {
    const when = readDay(photo.date);
    if (!day.value && when) {
      day.value = stampOf(when);
      draft.date = day.value;
    }
    if (!title.value && photo.title) title.value = photo.title.slice(0, 70);
    if (!text.value && photo.text) text.value = photo.text.slice(0, 900);
    if (!place.value && photo.place) place.value = photo.place.slice(0, 60);
  }

  function renderKind() {
    const { kind } = draft;
    kinds.querySelectorAll('input').forEach((input) => { input.checked = input.value === (kind ?? ''); });
    own.replaceChildren(...(kind ? createFields(kind, detailsOf[kind] ??= {}, names, typed) : []));
    own.hidden = !kind;
    refresh();
  }
  function renderKinds(advised) {
    const options = [['', { name: 'Ninguno', icon: 'M6 6l12 12M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z' }], ...Object.entries(KINDS)];
    kinds.replaceChildren(...options.map(([value, { name, icon: line }]) => {
      const label = make('label', 'pen-kind');
      const input = make('input');
      Object.assign(input, { type: 'radio', name: 'pen-kind', value });
      input.addEventListener('change', () => {
        draft.kind = value || undefined;
        renderKind();
      });
      const said = make('span', '', name);
      if (value && value === advised) said.append(make('small', '', 'queda bien aquí'));
      label.append(input);
      label.insertAdjacentHTML('beforeend', icon(line));
      label.append(said);
      return label;
    }));
  }

  function show(view) {
    dialog.dataset.view = view;
    dialog.dataset.on = noteName ? 'note' : draft ? 'moment' : 'none';
    closeAsk();
  }

  function choose(id) {
    say();
    picker.hidden = true;
    delete dialog.dataset.picking;
    draft = undefined;
    noteName = undefined;
    const phrase = phrasesOf()[id];
    if (phrase) {
      noteName = id;
      const { name, hint } = phrase;
      wording.querySelector('label').textContent = name;
      wording.querySelector('.pen-hint').textContent = `${hint} Se ve en cuanto la guardas. Si la dejas vacía, no aparece nada.`;
      note.value = story.notes[id] ?? '';
    } else {
      const moment = found(id);
      const idea = ideaOf(id);
      const isKnownDay = idea && ideaDay(idea, data);
      draft = {
        id, date: moment ? moment.date ?? '' : isKnownDay || '', photos: [...moment?.photos ?? []], kind: moment?.detail?.kind, isKnownDay,
      };
      detailsOf = moment?.detail ? { [moment.detail.kind]: structuredClone(moment.detail) } : {};
      day.value = draft.date;
      loose.checked = Boolean(moment?.loose);
      title.value = moment?.title ?? '';
      place.value = moment?.place ?? '';
      text.value = moment?.text ?? '';
      ready.checked = Boolean(moment?.ready);
      part('idea').hidden = !idea;
      part('question').textContent = idea?.question ?? '';
      part('idea').querySelector('.pen-hint').textContent = idea?.hint ?? '';
      renderKinds(idea?.kind);
      renderPhotos();
      renderKind();
    }
    refresh();
    saved = JSON.stringify(pack());
    refresh();
    renderList();
    part('sheet').scrollTop = 0;
    show('sheet');
    const first = noteName ? note : part('question').textContent ? part('choose') : title;
    if (matchMedia('(hover: hover)').matches) first.focus({ preventScroll: true });
  }

  function closeAsk() {
    asking.hidden = true;
    dialog.querySelector('.pen-work').inert = false;
  }
  function askFor(words, options) {
    asking.querySelector('p').textContent = words;
    asking.lastElementChild.replaceChildren(...options.map(([label, action, name = 'pen-more']) => press(name, label, () => {
      closeAsk();
      action?.();
    })));
    asking.hidden = false;
    dialog.querySelector('.pen-work').inert = true;
    asking.querySelector('button').focus();
  }
  function leaveTo(next) {
    if (isBusy) return;
    if (!isDirty()) {
      next();
      return;
    }
    askFor('Hay cambios sin guardar.', [
      ['Seguir aquí', undefined, 'pen-less'],
      ['Descartar', () => { saved = JSON.stringify(pack()); next(); }],
      ['Guardar', async () => { if (await save()) next(); }, 'pen-main'],
    ]);
  }

  async function during(work, words) {
    if (isBusy) return false;
    isBusy = true;
    dialog.dataset.busy = '';
    say('Guardando…');
    try {
      story = await work();
      onChange(story);
      say(words);
      return true;
    } catch (problem) {
      say(problem.message || 'No se pudo guardar. Prueba otra vez.', true);
      return false;
    } finally {
      isBusy = false;
      delete dialog.dataset.busy;
    }
  }

  async function save() {
    const now = pack();
    if (!now) return false;
    if (!noteName && !now.title && !now.text && !now.photos.length && !now.detail) {
      say('Escribe algo o elige una foto antes de guardar.', true);
      return false;
    }
    const isOut = noteName ? now.text : now.ready;
    const isDone = await during(() => (noteName ? keepNote(now.name, now.text) : keepMoment(now)), noteName ? 'Guardado' : isOut ? 'Guardado. Ya sale en el mapa.' : 'Borrador guardado. Solo lo ves tú.');
    if (!isDone) return false;
    saved = JSON.stringify(now);
    sound.play('press', 0.5);
    refresh();
    renderList();
    return true;
  }

  async function drop() {
    const { id } = draft;
    const isKept = Boolean(found(id));
    if (!await during(() => dropMoment(id), isKept ? 'Borrado' : 'Plantilla quitada')) return;
    draft = undefined;
    renderList();
    show('list');
  }

  function leave(id) {
    if (!dialog.open || isLeaving) return;
    isLeaving = true;
    dialog.dataset.leaving = '';
    setTimeout(() => {
      isLeaving = false;
      delete dialog.dataset.leaving;
      draft = undefined;
      noteName = undefined;
      dialog.close();
      onClose(id);
    }, reducedMotion.matches ? 0 : LEAVING);
  }

  day.addEventListener('input', () => {
    draft.date = day.value;
    typed();
  });
  [loose, title, place, text].forEach((input) => input.addEventListener('input', typed));
  ready.addEventListener('change', () => {
    const need = missing();
    if (ready.checked && need) {
      ready.checked = false;
      say(`Para que se vea falta ${need}.`, true);
    } else say();
    refresh();
  });
  note.addEventListener('input', typed);
  part('choose').addEventListener('click', openPicker);
  part('picker-head').querySelector('button').addEventListener('click', closePicker);
  trying.addEventListener('click', () => {
    const now = pack();
    tryOut({ ...now, photos: now.photos.map((key) => known.get(key)).filter(Boolean) });
  });
  [form, wording].forEach((own) => own.addEventListener('submit', (event) => event.preventDefault()));
  keep.addEventListener('click', save);
  see.addEventListener('click', () => leave(draft.id));
  less.addEventListener('click', () => {
    if (!found(draft.id)) {
      drop();
      return;
    }
    askFor('¿Borrar este momento? El texto no se puede recuperar. Las fotos siguen en el álbum.', [['Seguir aquí', undefined, 'pen-less'], ['Borrar', drop, 'pen-main']]);
  });
  part('back').addEventListener('click', () => {
    if (!picker.hidden) {
      closePicker();
      return;
    }
    leaveTo(() => {
      draft = undefined;
      noteName = undefined;
      say();
      renderList();
      show('list');
    });
  });
  part('close').addEventListener('click', () => leaveTo(() => leave()));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!asking.hidden) closeAsk();
    else if (!picker.hidden) closePicker();
    else leaveTo(() => leave());
  });
  window.addEventListener('beforeunload', (event) => { if (dialog.open && isDirty()) event.preventDefault(); });

  return {
    get isOpen() { return dialog.open; },
    open(now, id) {
      ({ story, photos, data } = now);
      known = new Map(photos.map((photo) => [keyOf(photo), photo]));
      names = [data.nombres?.[0] ?? 'Yo', data.nombres?.[1] ?? 'La otra persona'];
      say();
      show('list');
      renderList();
      dialog.showModal();
      sound.play('unfold', 0.5);
      if (id) choose(id);
      else dialog.querySelector('#pen-name').focus({ preventScroll: true });
    },
  };
}
