import { lookOf } from './jar-order.js';
import { PAGE, paintSheet } from './jar-sheet.js';
import { dropNote, ideaOf, IDEAS, keepNote, KINDS, LIMITS, monthOf, sayDay } from './jar-story.js';

const LEAVING = 200;
const YEARS = ['Primer año', 'Segundo año', 'Tercer año'];
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const ICONS = {
  razon: 'M12 20C5 15 3 11.6 3 8.4 3 5.6 5.1 3.8 7.5 3.8c1.9 0 3.5 1 4.5 2.8 1-1.8 2.6-2.8 4.5-2.8 2.4 0 4.5 1.8 4.5 4.6 0 3.2-2 6.6-9 11.6Z',
  recuerdo: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3.2 2',
  risa: 'M4 5.5h16v10.5h-8L7.5 20v-4H4ZM8.5 9.5v.6M15.5 9.5v.6M8.8 12.3c1.9 1.7 4.5 1.7 6.4 0',
  vale: 'M3.5 6.5h17v3.7a1.9 1.9 0 0 0 0 3.6v3.7h-17v-3.7a1.9 1.9 0 0 0 0-3.6ZM9.5 7v1.6M9.5 11.2v1.6M9.5 15.4V17',
};
const PROOF = { width: 720, height: Math.round((PAGE.height * 720) / PAGE.width) };
const PARTS = `
  <header class="pen-head">
    <button class="pen-back" type="button">${icon('M14 5.5 7.5 12l6.5 6.5')}<span>Lista</span></button>
    <h2 id="pen-name" tabindex="-1">Escribir los papelitos</h2>
    <button class="pen-round pen-close" type="button" aria-label="Cerrar">${icon('m6.5 6.5 11 11M17.5 6.5l-11 11')}</button>
  </header>
  <div class="pen-work">
    <nav class="pen-list" aria-label="Los 36 papelitos"></nav>
    <div class="pen-sheet">
      <div class="pen-start">
        <p class="pen-lead">Un papelito por cada mes</p>
        <p>Las preguntas son plantillas para ayudarte. Solo las ves tú, y nada entra en el frasco de la otra persona hasta que marcas «Ya se puede sacar».</p>
      </div>
      <form class="pen-form jar-form" novalidate>
        <div class="pen-idea"><p class="pen-question"></p><p class="pen-hint"></p></div>
        <fieldset class="pen-field pen-detail">
          <legend>Qué es</legend>
          <div class="pen-kinds"></div>
          <p class="pen-hint" data-of="kind"></p>
        </fieldset>
        <div class="pen-field">
          <label for="pen-text"></label>
          <textarea id="pen-text" rows="5" aria-describedby="pen-text-left"></textarea>
          <p class="pen-hint" id="pen-text-left"></p>
        </div>
        <div class="pen-field pen-end">
          <label for="pen-end">Lo que va bajo el doblez <span>(opcional)</span></label>
          <textarea id="pen-end" rows="3" maxlength="${LIMITS.end}" aria-describedby="pen-end-left"></textarea>
          <p class="pen-hint" id="pen-end-left"></p>
        </div>
        <label class="pen-switch"><input id="pen-ready" type="checkbox" role="switch" aria-describedby="pen-ready-hint"><i aria-hidden="true"></i><span>Ya se puede sacar</span></label>
        <p class="pen-hint" id="pen-ready-hint"></p>
        <figure class="jar-proof"><canvas width="${PROOF.width}" height="${PROOF.height}" role="img" aria-label="Así se verá el papelito"></canvas><figcaption>Así se verá</figcaption></figure>
      </form>
    </div>
  </div>
  <footer class="pen-foot">
    <p class="pen-told" role="status"></p>
    <button class="pen-less" type="button">Vaciar</button>
    <button class="pen-more pen-see" type="button">Sacarlo del frasco</button>
    <button class="pen-main pen-next" type="button">Siguiente sin llenar</button>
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

export function createEditor(host, { sound, reducedMotion, start, onChange, onClose }) {
  const dialog = make('dialog', 'pen jar-pen');
  dialog.innerHTML = PARTS;
  dialog.setAttribute('aria-labelledby', 'pen-name');
  host.append(dialog);
  const part = (name) => dialog.querySelector(`.pen-${name}`);
  const [list, form, kinds, told, asking, keep, less, see, next] = ['list', 'form', 'kinds', 'told', 'ask', 'keep', 'less', 'see', 'next'].map(part);
  const [text, end, ready] = ['text', 'end', 'ready'].map((name) => dialog.querySelector(`#pen-${name}`));
  const proof = dialog.querySelector('.jar-proof canvas').getContext('2d');
  const sheet = Object.assign(document.createElement('canvas'), PAGE).getContext('2d');

  let story;
  let id;
  let saved = '';
  let painting = 0;
  let isBusy = false;
  let isLeaving = false;

  const found = (own) => story.notes.find((note) => note.id === own);
  const isDone = (own) => Boolean(found(own)?.ready);
  const kindNow = () => kinds.querySelector('input:checked')?.value ?? ideaOf(id).kind;
  const hasEnd = () => Boolean(KINDS[kindNow()].hasEnd);
  const pack = () => ({ id, kind: kindNow(), text: text.value.trim(), end: (hasEnd() && end.value.trim()) || undefined, ready: ready.checked });
  const isDirty = () => Boolean(id) && JSON.stringify(pack()) !== saved;
  const isTooLong = () => text.value.trim().length > (hasEnd() && end.value.trim() ? LIMITS.lead : LIMITS.text);
  const following = () => {
    const at = id ? IDEAS.findIndex((idea) => idea.id === id) : -1;
    return [...IDEAS.slice(at + 1), ...IDEAS.slice(0, Math.max(0, at))].find((idea) => !found(idea.id)?.text)?.id;
  };
  const say = (words = '', isBad = false) => {
    told.textContent = words;
    told.toggleAttribute('data-bad', isBad);
  };

  function paint() {
    clearTimeout(painting);
    painting = 0;
    if (!id) return;
    const { kind, text: said, end: under } = pack();
    const { question, hint } = ideaOf(id);
    const note = said ? { kind, text: said, end: under } : { kind: 'idea', name: KINDS[kind].name, question, hint };
    const number = Number(id.slice(1));
    paintSheet(sheet, note, { color: lookOf(id).paper, when: monthOf(id, start), seed: number * 13, number, used: story.used[id] && sayDay(story.used[id]) });
    proof.imageSmoothingQuality = 'high';
    proof.drawImage(sheet.canvas, 0, 0, PROOF.width, PROOF.height);
  }
  const paintSoon = () => {
    clearTimeout(painting);
    painting = setTimeout(paint, 140);
  };

  function entry(idea) {
    const note = found(idea.id);
    const kind = KINDS[note?.kind ?? idea.kind].name;
    const button = press('pen-entry', '', () => leaveTo(() => choose(idea.id)));
    const opened = story.read[idea.id];
    const used = story.used[idea.id];
    button.dataset.id = idea.id;
    button.dataset.state = !note?.text ? 'idea' : note.ready ? 'ready' : 'draft';
    const state = used ? `canjeado el ${sayDay(used)}` : opened ? `abierto el ${sayDay(opened)}` : !note?.text ? 'sin llenar' : note.ready ? 'listo' : 'borrador';
    button.append(make('b', '', note?.text || idea.question), make('span', '', `${kind}, ${state}`));
    if (id === idea.id) button.setAttribute('aria-current', 'true');
    return button;
  }
  function renderList() {
    const done = IDEAS.filter((idea) => isDone(idea.id)).length;
    const drafts = story.notes.filter((note) => note.text && !note.ready).length;
    const top = make('div', 'pen-top');
    const left = following();
    if (left) top.append(press('pen-main', done || drafts ? 'Seguir con el siguiente' : 'Empezar por el primero', () => leaveTo(() => choose(following()))));
    top.append(make('p', 'pen-hint', `${done} de ${IDEAS.length} listos${drafts ? `, ${drafts} en borrador` : ''}`));
    const blocks = YEARS.map((name, year) => {
      const block = make('section');
      block.append(make('h3', '', name), ...IDEAS.slice(year * 12, year * 12 + 12).map(entry));
      return block;
    });
    const at = list.scrollTop;
    list.replaceChildren(top, ...blocks);
    list.scrollTop = at;
  }

  function refresh() {
    if (!id) return;
    const kind = kindNow();
    const used = story.used[id];
    const opened = story.read[id];
    const under = hasEnd() && end.value.trim();
    const most = under ? LIMITS.lead : LIMITS.text;
    const count = text.value.trim().length;
    const spare = most - count;
    dialog.querySelector('[data-of="kind"]').textContent = KINDS[kind].about;
    dialog.querySelector('label[for="pen-text"]').textContent = kind === 'vale' ? 'Vale por…' : hasEnd() ? 'Lo que se lee primero' : 'Texto';
    dialog.querySelector('#pen-text-left').textContent = spare < 0 ? `Sobran ${-spare} letras${under ? ': con final escondido caben menos arriba' : ''}.` : spare < 60 ? `Quedan ${spare} letras.` : '';
    const spareEnd = LIMITS.end - end.value.length;
    dialog.querySelector('#pen-end-left').textContent = spareEnd < 40 ? `Quedan ${spareEnd} letras.` : 'Queda tapado hasta que se levante.';
    part('end').hidden = !hasEnd();
    if (ready.checked && !count) ready.checked = false;
    dialog.querySelector('#pen-ready-hint').textContent = used
      ? `Este vale se canjeó el ${sayDay(used)} y ya no se puede cambiar.`
      : opened ? `Ya se abrió el ${sayDay(opened)}. Si lo cambias, al releerlo saldrá el texto nuevo.`
        : !count ? 'Para que salga del frasco le falta el texto.'
          : ready.checked ? 'Está en el frasco, esperando.' : 'Mientras esté apagado, solo lo ves tú.';
    form.querySelectorAll('input, textarea').forEach((input) => { input.disabled = Boolean(used); });
    const dirty = isDirty();
    const isKept = Boolean(found(id));
    const follows = Boolean(following());
    keep.textContent = ready.checked ? 'Guardar' : 'Guardar borrador';
    keep.hidden = Boolean(used) || (!dirty && isKept && follows);
    keep.disabled = !dirty;
    next.hidden = !(!dirty && isKept && follows);
    see.hidden = dirty || !isKept || !found(id).text;
    less.hidden = !isKept || Boolean(used);
  }
  const typed = () => {
    if (told.textContent) say();
    refresh();
    paintSoon();
  };

  function show(which) {
    dialog.dataset.view = which;
    dialog.dataset.on = id ? 'moment' : 'none';
    closeAsk();
  }
  function choose(own) {
    say();
    id = own;
    const idea = ideaOf(id);
    const note = found(id);
    part('question').textContent = idea.question;
    part('idea').querySelector('.pen-hint').textContent = [idea.hint, monthOf(id, start) && `Lleva escrito «${monthOf(id, start)}».`].filter(Boolean).join(' ');
    kinds.querySelectorAll('input').forEach((input) => { input.checked = input.value === (note?.kind ?? idea.kind); });
    text.value = note?.text ?? '';
    end.value = note?.end ?? '';
    ready.checked = note ? Boolean(note.ready) : false;
    saved = JSON.stringify(pack());
    refresh();
    renderList();
    paint();
    part('sheet').scrollTop = 0;
    show('sheet');
    list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    if (matchMedia('(hover: hover)').matches && !text.disabled) text.focus({ preventScroll: true });
  }

  function closeAsk() {
    asking.hidden = true;
    part('work').inert = false;
  }
  function askFor(words, options) {
    asking.querySelector('p').textContent = words;
    asking.lastElementChild.replaceChildren(...options.map(([label, action, name = 'pen-more']) => press(name, label, () => {
      closeAsk();
      action?.();
    })));
    asking.hidden = false;
    part('work').inert = true;
    asking.querySelector('button').focus();
  }
  function leaveTo(go) {
    if (isBusy) return;
    if (!isDirty()) {
      go();
      return;
    }
    askFor('Hay cambios sin guardar.', [
      ['Seguir aquí', undefined, 'pen-less'],
      ['Descartar', () => { saved = JSON.stringify(pack()); go(); }],
      ['Guardar', async () => { if (await save()) go(); }, 'pen-main'],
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
    if (!now.text) {
      say('Escribe algo antes de guardar.', true);
      return false;
    }
    if (isTooLong()) {
      say('El texto no cabe en el papelito. Acórtalo un poco.', true);
      return false;
    }
    if (!await during(() => keepNote(now), now.ready ? 'Guardado. Ya está en el frasco.' : 'Borrador guardado. Solo lo ves tú.')) return false;
    saved = JSON.stringify(now);
    sound.play('press', 0.5);
    const isTyping = document.activeElement === keep;
    refresh();
    renderList();
    if (isTyping && !next.hidden) next.focus({ preventScroll: true });
    return true;
  }
  async function drop() {
    if (!await during(() => dropNote(id), 'Vaciado. La plantilla sigue aquí.')) return;
    const own = id;
    choose(own);
    say('Vaciado. La plantilla sigue aquí.');
  }

  function leave(own) {
    if (!dialog.open || isLeaving) return;
    isLeaving = true;
    dialog.dataset.leaving = '';
    setTimeout(() => {
      isLeaving = false;
      delete dialog.dataset.leaving;
      clearTimeout(painting);
      id = undefined;
      dialog.close();
      onClose(own);
    }, reducedMotion.matches ? 0 : LEAVING);
  }

  kinds.append(...Object.entries(KINDS).map(([value, { name }]) => {
    const label = make('label', 'pen-kind');
    const input = make('input');
    Object.assign(input, { type: 'radio', name: 'pen-kind', value });
    input.addEventListener('change', typed);
    label.append(input);
    label.insertAdjacentHTML('beforeend', icon(ICONS[value]));
    label.append(make('span', '', name));
    return label;
  }));
  [text, end].forEach((input) => input.addEventListener('input', typed));
  ready.addEventListener('change', () => {
    if (ready.checked && !text.value.trim()) {
      ready.checked = false;
      say('Para que salga del frasco le falta el texto.', true);
    } else say();
    refresh();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || !isDirty()) return;
    event.preventDefault();
    save();
  });
  keep.addEventListener('click', save);
  next.addEventListener('click', () => choose(following()));
  see.addEventListener('click', () => leave(id));
  less.addEventListener('click', () => askFor('¿Vaciar este papelito? El texto no se puede recuperar.', [['Seguir aquí', undefined, 'pen-less'], ['Vaciar', drop, 'pen-main']]));
  part('back').addEventListener('click', () => leaveTo(() => {
    const own = id;
    id = undefined;
    say();
    renderList();
    show('list');
    list.querySelector(`[data-id="${own}"]`)?.scrollIntoView({ block: 'center' });
  }));
  part('close').addEventListener('click', () => leaveTo(() => leave()));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!asking.hidden) closeAsk();
    else leaveTo(() => leave());
  });
  window.addEventListener('beforeunload', (event) => { if (dialog.open && isDirty()) event.preventDefault(); });

  return {
    get isOpen() { return dialog.open; },
    open(now, own) {
      story = now;
      say();
      show('list');
      renderList();
      dialog.showModal();
      sound.play('crease', 0, false);
      if (own) choose(own);
      else dialog.querySelector('#pen-name').focus({ preventScroll: true });
    },
  };
}
