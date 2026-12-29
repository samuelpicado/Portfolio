import { createVolumeButton } from '../../../corazon/volume-button.js';
import { readTheme, readThemes, searchPhotos, Trouble, writeCredit } from './catalog.js';
import { madeMark, madeOf } from './puzzle-keep.js';

const AT_ONCE = 48;
const OURS = 'nuestras';
const PARTS = `
  <header class="catalog-head">
    <h2 id="catalog-title">Catálogo</h2>
    <form class="catalog-search" role="search">
      <input type="search" name="words" autocomplete="off" enterkeyhint="search" maxlength="60" placeholder="Buscar: pulpo, París, gatos" aria-label="Buscar más imágenes en Wikimedia Commons">
      <button class="games-plain" type="submit">Buscar</button>
    </form>
    <div class="catalog-volume"></div>
    <button class="games-plain catalog-close" type="button">Cerrar</button>
  </header>
  <nav class="catalog-themes" aria-label="Temas"></nav>
  <section class="catalog-wall" aria-labelledby="catalog-theme">
    <div class="catalog-line">
      <h3 id="catalog-theme" tabindex="-1" autofocus></h3>
      <p class="catalog-count"></p>
      <button class="games-plain catalog-any" type="button">Una al azar</button>
    </div>
    <div class="catalog-grid"></div>
    <p class="catalog-note" role="status"></p>
    <button class="games-plain catalog-retry" type="button" hidden>Volver a intentarlo</button>
    <span class="catalog-end" aria-hidden="true"></span>
  </section>
  <section class="catalog-sheet" aria-label="La imagen elegida" hidden>
    <img alt="">
    <div>
      <h3></h3>
      <p class="catalog-credit"></p>
      <div class="games-row">
        <button class="games-main" type="button">Elegir esta imagen</button>
        <button class="games-plain" type="button">Seguir viendo</button>
      </div>
    </div>
  </section>`;

const number = (value) => value.toLocaleString('es-MX');

export function createCatalog(host, { sound, reducedMotion, ours, onPick }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'catalog';
  dialog.setAttribute('aria-labelledby', 'catalog-title');
  dialog.innerHTML = PARTS;
  createVolumeButton(dialog.querySelector('.catalog-volume'), { sample: (level) => sound.play('gauge', level) });
  host.append(dialog);
  const find = (query) => dialog.querySelector(query);
  const [nav, wall, grid, note, retry, end, sheet, form, title, count, anyButton] = [
    '.catalog-themes', '.catalog-wall', '.catalog-grid', '.catalog-note', '.catalog-retry', '.catalog-end', '.catalog-sheet', '.catalog-search', '#catalog-theme', '.catalog-count', '.catalog-any',
  ].map(find);
  const [pickButton, backButton] = sheet.querySelectorAll('button');
  const large = sheet.querySelector('img');

  let list = [];
  let shown = 0;
  let more;
  let isLoading = false;
  let turn = 0;
  let looked;
  let asked;

  function check(button) {
    const size = madeOf(button.photo);
    button.querySelector('.made')?.remove();
    if (size) button.append(madeMark(size));
    button.setAttribute('aria-label', [button.photo.title || 'Foto sin título', size && `Completado con ${size} piezas`].filter(Boolean).join('. '));
  }

  function tile(photo) {
    const button = document.createElement('button');
    const picture = new Image();
    const ratio = photo.width / photo.height;
    button.type = 'button';
    button.className = 'catalog-photo';
    button.style.setProperty('--ratio', ratio.toFixed(3));
    if (photo.page) picture.crossOrigin = 'anonymous';
    Object.assign(picture, { alt: '', loading: 'lazy', decoding: 'async', src: photo.small });
    picture.addEventListener('load', () => { button.dataset.on = ''; });
    picture.addEventListener('error', () => button.remove());
    button.append(picture);
    button.photo = photo;
    check(button);
    return button;
  }

  function say(text, canRetry = false) {
    note.textContent = text;
    retry.hidden = !canRetry;
  }

  async function show() {
    if (isLoading) return;
    const own = turn;
    if (shown >= list.length && more) {
      isLoading = true;
      say('Buscando…');
      try {
        const next = await more();
        if (own !== turn) return;
        list.push(...next);
        if (!next.length) more = undefined;
        say(!list.length && !more ? 'No hubo resultados. Prueba con otra palabra o en inglés.' : '');
      } catch (problem) {
        if (own === turn) fail(problem);
        return;
      } finally {
        if (own === turn) isLoading = false;
      }
    }
    const next = list.slice(shown, shown + AT_ONCE);
    shown += next.length;
    grid.append(...next.map(tile));
    if ((next.length && shown < list.length) || more) requestAnimationFrame(() => { if (own === turn && end.getBoundingClientRect().top < dialog.clientHeight * 1.8) show(); });
  }

  function fail(problem) {
    if (!(problem instanceof Trouble)) {
      if (problem.name === 'AbortError') return;
      console.error(problem);
    }
    say(problem instanceof Trouble ? problem.message : 'Algo falló. Vuelve a intentarlo.', true);
  }

  function clear(name, isSearch) {
    turn += 1;
    asked?.abort();
    asked = undefined;
    list = [];
    shown = 0;
    more = undefined;
    isLoading = false;
    grid.replaceChildren();
    say('');
    title.textContent = name;
    count.textContent = '';
    anyButton.hidden = true;
    wall.scrollTop = 0;
    if (!isSearch) form.reset();
    closeSheet(false);
  }
  function mark(id) {
    nav.querySelectorAll('button').forEach((button) => {
      const isOn = button.dataset.theme === id;
      if (!isOn) button.removeAttribute('aria-current');
      else button.setAttribute('aria-current', 'true');
      if (isOn) button.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  }

  let last;
  async function openTheme(theme) {
    last = () => openTheme(theme);
    clear(theme.name);
    mark(theme.id);
    const own = turn;
    try {
      const photos = theme.id === OURS ? ours() : await readTheme(theme.id);
      if (own !== turn) return;
      list = [...photos];
      count.textContent = `${number(list.length)} ${list.length === 1 ? 'imagen' : 'imágenes'}`;
      anyButton.hidden = list.length < 2;
      show();
    } catch (problem) {
      if (own === turn) fail(problem);
    }
  }

  async function search(words) {
    last = () => search(words);
    clear(`“${words}”`, true);
    mark();
    const own = turn;
    asked = new AbortController();
    say('Buscando…');
    try {
      const next = await searchPhotos(words, asked.signal);
      if (own !== turn) return;
      more = next;
      show();
    } catch (problem) {
      if (own === turn) fail(problem);
    }
  }

  function look(photo) {
    looked = photo;
    sheet.querySelector('h3').textContent = photo.title || 'Foto sin título';
    writeCredit(sheet.querySelector('.catalog-credit'), photo);
    sheet.style.setProperty('--ratio', (photo.width / photo.height).toFixed(4));
    sheet.style.setProperty('--small', `url("${photo.small}")`);
    large.removeAttribute('src');
    large.crossOrigin = photo.page ? 'anonymous' : null;
    large.src = photo.medium;
    sheet.hidden = false;
    [wall, nav].forEach((some) => { some.inert = true; });
    sound.play('paper', 0.24, 0.45);
    pickButton.focus({ preventScroll: true });
  }
  function closeSheet(isBack = true) {
    if (sheet.hidden) return;
    sheet.hidden = true;
    large.removeAttribute('src');
    [wall, nav].forEach((some) => { some.inert = false; });
    if (isBack) ([...grid.children].find(({ photo }) => photo === looked) ?? title).focus({ preventScroll: true });
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('.catalog-photo');
    if (button) look(button.photo);
  });
  anyButton.addEventListener('click', () => {
    const others = list.filter((photo) => photo !== looked);
    if (others.length) look(others[Math.floor(Math.random() * others.length)]);
  });
  nav.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    sound.play('pick');
    openTheme(button.theme);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const words = form.elements.words.value.replace(/[^\p{L}\p{N}\s'-]/gu, ' ').trim();
    if (!words) return;
    form.elements.words.blur();
    search(words);
  });
  retry.addEventListener('click', () => {
    if (shown && more) show();
    else last?.();
  });
  backButton.addEventListener('click', () => closeSheet());
  pickButton.addEventListener('click', () => {
    const photo = looked;
    dialog.close();
    onPick(photo);
  });
  find('.catalog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', (event) => {
    if (sheet.hidden) return;
    event.preventDefault();
    closeSheet();
  });
  dialog.addEventListener('close', () => {
    asked?.abort();
    closeSheet(false);
  });
  new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting && list.length + Number(Boolean(more)) > 0) show(); }, { root: wall, rootMargin: '900px 0px' }).observe(end);

  async function fillThemes() {
    let themes = [];
    try {
      ({ themes } = await readThemes());
    } catch (problem) {
      fail(problem);
    }
    const all = [{ id: OURS, name: 'Nuestras fotos', count: ours().length }, ...themes];
    nav.replaceChildren(...all.map((theme) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.theme = theme.id;
      button.theme = theme;
      button.innerHTML = '<span></span><small></small>';
      button.firstElementChild.textContent = theme.name;
      button.lastElementChild.textContent = number(theme.count);
      return button;
    }));
    return all;
  }

  return {
    async open() {
      dialog.showModal();
      sound.play('paper', 0.3, 0.45);
      if (grid.childElementCount) {
        grid.querySelectorAll('.catalog-photo').forEach(check);
        return;
      }
      clear('');
      const all = await fillThemes();
      if (dialog.open) openTheme(all[1] ?? all[0]);
    },
    close() { if (dialog.open) dialog.close(); },
    get isOpen() { return dialog.open; },
  };
}
