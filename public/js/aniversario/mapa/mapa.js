import { createHeartSound } from '../../corazon/heart-sound.js';
import { volume } from '../../corazon/volume.js';
import { createVolumeButton } from '../../corazon/volume-button.js';
import { seatPeople } from '../comun/far-tables.js';
import { createTilt } from '../comun/heart-tilt.js';
import { createPhotoView } from '../comun/photo-view.js';
import { readData, readPhotos } from '../comun/photos.js';
import { requireInside } from '../comun/server.js';
import { createWorldSound } from './aventura/world-sound.js';
import { icon, isReady, KINDS } from './detalles/kinds.js';
import { createMapSong } from './map-song.js';
import { arrangeStory, readStory, sayDay, saySpan, stampOf } from './map-story.js';

const FOLLOW = 5.4;
const WALK = 2.7;
const LAG = 0.55;
const LOWERING = 1.5;
const SHOWN = 3;
const NEAR = 0.24;
const LONG = 420;
const SAFE = 76;
const LINES = { least: 3, spare: 2 };
const TALLEST = { wide: 0.52, tall: 0.44 };
const LEG = [1.95, 1.75];
const REST = 0.6;
const TOGETHER = 2.5;
const WORLDS = [
  ['Pulsen los dos a la vez para tocar la campana del colegio.', 'Sonó la campana: el colegio está abierto.'],
  ['Pulsen los dos a la vez para llamar a las ballenas.', 'Las ballenas vinieron a saludar.'],
  ['Pulsen los dos a la vez para pintar un arcoíris.', 'El arcoíris se queda aquí.'],
  ['Pulsen los dos a la vez para soltar los farolillos.', 'Los farolillos ya están arriba.'],
];
const SUNG = 1;

const map = document.querySelector('.map');
const part = (name) => map.querySelector(`.map-${name}`);
const [sky, canvas, way, names, news] = ['sky', 'canvas', 'way', 'names', 'news'].map(part);
const [wholeButton, writeButton] = ['whole', 'write'].map((name) => map.querySelector(`[data-act="${name}"]`));
const page = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound('map');
const worldSound = createWorldSound(sound);
const back = document.querySelector('.back-link');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const many = (count, one, more) => `${count.toLocaleString('es')} ${count === 1 ? one : more}`;
const sayLong = (day) => sayDay(stampOf(day));
const opened = new Set();
const make = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text) element.textContent = text;
  return element;
};

let data = {};
let photos = [];
let story;
let told;
let scene;
let song;
let sungFrom = Infinity;
let stops = [];
let progress = 0;
let shown = 1;
let isWhole = false;
let isAwake = false;
let raised = 0;
let hasBurst = false;
let arrived = 0;
let frame = 0;
let last = 0;
let speed = 0;
let rush = 0;
let flight;
let clock = 0;
const look = [0, 0];
let loosePrint;
let details;
let editor;

if (holder) {
  back.addEventListener('click', (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.parent.dispatchEvent(new Event('room:leave'));
  });
}

function paragraphs(text, name) {
  const block = make('div', name);
  text.split(/\n+/).forEach((line) => { if (line.trim()) block.append(make('p', '', line.trim())); });
  return block;
}

const calledOf = (who) => data.nombres?.[1 - who] ?? ['Izquierda', 'Derecha'][who];

function duoOf(i) {
  const [call] = WORLDS[scene.zoneOf(i)];
  const box = make('div', 'map-duo');
  box.setAttribute('role', 'group');
  const hint = make('p', 'map-duo-hint', call);
  hint.id = `duo-${i}`;
  hint.setAttribute('role', 'status');
  box.setAttribute('aria-labelledby', hint.id);
  const buttons = ['A', 'L'].map((key, who) => {
    const button = make('button', 'map-press');
    button.type = 'button';
    button.dataset.who = who;
    button.append(make('span', '', calledOf(who)), make('kbd', '', key));
    button.lastElementChild.setAttribute('aria-hidden', 'true');
    button.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      button.isHeld = true;
      push(who, i);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => button.addEventListener(name, () => {
      if (!button.isHeld) return;
      button.isHeld = false;
      fall(who);
    }));
    button.addEventListener('click', (event) => { if (!event.detail) push(who, i); });
    return button;
  });
  box.append(hint, ...buttons);
  return box;
}

const turns = [0, 0];
const duoHere = () => {
  const i = Math.round(progress);
  return !isWhole && Math.abs(progress - i) < NEAR && stops[i]?.stop.kind === 'chapter' ? i : -1;
};
const pressOf = (i, who) => stops[i]?.card.querySelector(`.map-press[data-who="${who}"]`);
function release(who, i) {
  clearTimeout(turns[who]);
  turns[who] = 0;
  pressOf(i, who)?.classList.remove('is-on', 'is-falling');
  scene?.press(who, false, clock);
}
function fall(who, i = duoHere()) {
  if (!turns[who]) return;
  clearTimeout(turns[who]);
  pressOf(i, who)?.classList.add('is-falling');
  turns[who] = setTimeout(() => release(who, i), TOGETHER * 1000);
}
function push(who, i = duoHere()) {
  if (!scene || i < 0 || i !== duoHere()) return;
  sound.wake();
  const button = pressOf(i, who);
  clearTimeout(turns[who]);
  button.classList.remove('is-falling');
  button.classList.add('is-on');
  scene.press(who, true, clock);
  worldSound.press();
  turns[who] = setTimeout(() => {}, 0);
  start();
  if (!button.isHeld) requestAnimationFrame(() => fall(who, i));
  if (!turns[1 - who]) return;
  const [, done] = WORLDS[scene.zoneOf(i)];
  button.parentElement.querySelector('.map-duo-hint').textContent = done;
  button.parentElement.classList.add('is-done');
  setTimeout(() => {
    if (!scene) return;
    scene.awake(i, clock);
    sound.play('complete');
    worldSound.wake(scene.zoneOf(i));
    start();
  }, 320);
  setTimeout(() => [0, 1].forEach((each) => release(each, i)), 720);
}

function taleOf(stop, i) {
  const tale = make('div', 'map-tale');
  const text = paragraphs(stop.text, 'map-text');
  tale.append(text);
  if (!scene) return { tale };
  const more = make('button', 'map-more', 'Leer más');
  more.type = 'button';
  more.hidden = true;
  text.id = `tale-${i}`;
  more.setAttribute('aria-controls', text.id);
  more.setAttribute('aria-expanded', 'false');
  more.addEventListener('click', () => unfold(i));
  tale.append(more);
  return { tale, text, more };
}

function cardOf(stop, i) {
  const section = make(stop.kind === 'moment' ? 'article' : 'section', 'map-stop');
  section.dataset.kind = stop.kind;
  const card = make('div', 'map-card');
  section.append(card);
  const buttons = [];
  let words;

  if (stop.kind === 'start') {
    card.append(make('h1', 'map-title', 'Tres años'));
    if (stop.note) card.append(paragraphs(stop.note, 'map-note'));
    if (stop.from) card.append(make('p', 'map-lead', `Empezamos a salir el ${sayLong(stop.from)}.${stop.isFirst ? ' El hilo sale de ese día.' : ''}`));
    const next = make('button', 'map-go');
    next.type = 'button';
    next.innerHTML = `<span>Seguir el hilo</span>${icon('M12 5v14M6.5 13.5 12 19l5.5-5.5')}`;
    next.addEventListener('click', () => {
      sound.wake();
      glide(1);
    });
    card.append(next);
  } else if (stop.kind === 'chapter') {
    const words = make('div', 'map-words');
    card.append(words);
    words.append(make('h2', 'map-chapter', stop.name));
    if (stop.from) words.append(make('p', 'map-lead', stop.says ?? `Del ${sayLong(stop.from)} al ${sayLong(stop.to)}`));
    if (stop.note) words.append(paragraphs(stop.note, 'map-note'));
    const facts = [stop.days && many(stop.days, 'día', 'días'), stop.count && many(stop.count, 'foto en el álbum', 'fotos en el álbum')].filter(Boolean);
    if (facts.length) words.append(make('p', 'map-facts', facts.join(', ')));
    if (scene) card.append(duoOf(i));
  } else if (stop.kind === 'end') {
    const { days, all, photos: count, moments } = stop.facts;
    card.append(make('h2', 'map-chapter', stop.day ? sayLong(stop.day) : 'Fin del hilo'));
    if (stop.day) card.append(make('p', 'map-lead', 'Tres años de novios.'));
    if (stop.note) card.append(paragraphs(stop.note, 'map-note'));
    const list = make('dl', 'map-sums');
    [
      [days, 'días de novios'], [all, 'días desde que empezamos a salir'],
      [moments, moments === 1 ? 'momento en este mapa' : 'momentos en este mapa'], [count, count === 1 ? 'foto en el álbum' : 'fotos en el álbum'],
    ].filter(([value]) => value).forEach(([value, name]) => {
      const row = make('div');
      row.append(make('dt', '', name), make('dd', '', value.toLocaleString('es')));
      list.append(row);
    });
    if (list.childElementCount) card.append(list);
    const look = make('button', 'map-go', 'Ver el mapa entero');
    look.type = 'button';
    look.addEventListener('click', () => { if (scene) lookWhole(true); else window.scrollTo({ top: 0 }); });
    if (!scene) look.textContent = 'Volver al principio';
    card.append(look);
  } else if (stop.kind === 'place') {
    card.append(make('p', 'map-date', saySpan(stop)), make('h3', 'map-name', stop.title));
    if (stop.note) card.append(paragraphs(stop.note, 'map-note'));
    if (stop.days > 2) card.append(make('p', 'map-facts', `Fotos de ${stop.days} días distintos`));
  } else {
    card.append(make('p', 'map-date', stop.isSealed ? 'La fecha está bajo candado' : sayDay(stop.date, stop.loose)), make('h3', 'map-name', stop.title));
    if (stop.text) {
      words = taleOf(stop, i);
      card.append(words.tale);
    }
    card.toggleAttribute('data-long', stop.text?.length > LONG);
    if (isReady(stop)) {
      const button = make('button', 'map-detail');
      button.type = 'button';
      button.innerHTML = `${icon(KINDS[stop.detail.kind].icon)}<span></span>`;
      button.lastElementChild.textContent = KINDS[stop.detail.kind].call;
      button.addEventListener('click', () => openDetail(stop));
      card.append(button);
    }
    stop.photos.forEach((photo, k) => {
      const button = make('button', 'map-photo');
      button.type = 'button';
      button.setAttribute('aria-label', `Ampliar la foto${photo.title ? `: ${photo.title}` : ''}`);
      const picture = make('img');
      Object.assign(picture, { alt: '', loading: 'lazy' });
      if (!scene) picture.src = photo.medium;
      button.append(picture);
      Object.assign(button, { photo, lean: 0, hidden: Boolean(scene) });
      button.style.setProperty('--ratio', photo.width / photo.height);
      button.dataset.k = k;
      button.addEventListener('click', () => {
        sound.wake();
        photoView.open(button);
      });
      buttons.push(button);
    });
    section.append(...buttons);
  }
  section.dataset.i = i;
  return { stop, section, card, buttons, i, words };
}

const photoView = createPhotoView(document.body, {
  reducedMotion,
  sound,
  tilt: createTilt(),
  beside(print, step) {
    const own = stops.find(({ buttons }) => buttons.includes(print))?.buttons ?? [print];
    return own[(own.indexOf(print) + step + own.length) % own.length];
  },
  onClose() {
    stops.forEach(({ buttons, i }) => buttons.forEach((button, k) => { if (k < SHOWN) scene?.show(i, k, true); }));
    loosePrint?.show(true);
    loosePrint?.button.remove();
    loosePrint = undefined;
    start();
  },
});

function fold() {
  if (!scene) return;
  const height = window.innerHeight;
  const share = window.innerWidth > height ? TALLEST.wide : TALLEST.tall;
  const long = stops.filter(({ words }) => words);
  long.forEach(({ card, words: { more } }) => {
    card.classList.remove('is-folded', 'is-open');
    more.hidden = true;
  });
  const fits = long.map(({ card, words: { text } }) => {
    const line = parseFloat(getComputedStyle(text).lineHeight);
    const room = height * share - (card.offsetHeight - text.offsetHeight);
    const lines = Math.max(LINES.least, Math.floor(room / line));
    return { lines, isLong: text.offsetHeight / line > lines + LINES.spare };
  });
  long.forEach(({ card, words: { more } }, k) => {
    const { lines, isLong } = fits[k];
    card.style.setProperty('--lines', lines);
    more.hidden = !isLong;
    if (isLong) card.classList.add(more.getAttribute('aria-expanded') === 'true' ? 'is-open' : 'is-folded');
  });
}

function unfold(i) {
  const { card, words: { more } } = stops[i];
  const isOpen = more.getAttribute('aria-expanded') === 'false';
  const before = card.getBoundingClientRect().top;
  land();
  more.setAttribute('aria-expanded', String(isOpen));
  more.textContent = isOpen ? 'Leer menos' : 'Leer más';
  fold();
  measure();
  const { from, rest } = stops[i];
  const top = Math.max(SAFE, Math.min(before, window.innerHeight - card.offsetHeight - 20));
  window.scrollTo({ top: isOpen ? from + Math.max(0, rest - top) : spotOf(i), behavior: 'instant' });
  sound.wake();
  sound.play('paper', 0.3, 0.32);
  start();
  if (reducedMotion.matches) return;
  const moved = before - card.getBoundingClientRect().top;
  card.animate({ translate: [`0 ${moved}px`, '0 0'] }, { duration: isOpen ? 340 : 260, easing: 'cubic-bezier(.2, 0, 0, 1)' });
}

function measure() {
  const height = window.innerHeight;
  const isWide = window.innerWidth > height;
  stops.forEach((own) => {
    const { stop, section, card } = own;
    const tall = card.offsetHeight;
    let rest;
    if (stop.kind === 'start') rest = isWide ? (height - tall) * 0.46 : height * 0.14;
    else if (stop.kind === 'chapter') rest = isWide ? height * 0.66 : height * 0.56;
    else if (stop.kind === 'end') rest = isWide ? (height - tall) / 2 : Math.min(height * 0.58, height - tall - 32);
    else rest = isWide ? (height - tall) / 2 : height * (stop.kind === 'place' ? 0.61 : 0.56);
    rest = Math.round(Math.max(SAFE, rest));
    const pinned = stop.kind === 'end' ? rest : Math.round(Math.min(rest, height - tall - (isWide ? 34 : 20)));
    own.rest = rest;
    if (own.words?.more?.getAttribute('aria-expanded') !== 'true') own.free = pinned / height;
    card.style.setProperty('--stick', `${pinned}px`);
    const dwell = !scene ? 0 : stop.kind === 'end' ? height * 1.35 : stop.kind === 'start' ? height * 0.12 : height * (reducedMotion.matches ? 0.42 : REST);
    section.style.setProperty('--dwell', `${Math.round(dwell)}px`);
    own.dwell = dwell + Math.max(0, rest - pinned);
  });
  let top = 0;
  stops.forEach((own, i) => {
    const gap = !i ? own.rest : Math.round(scene ? height * (reducedMotion.matches ? 0.62 : LEG[Number(!isWide)]) : 0);
    own.section.style.setProperty('--gap', `${gap}px`);
    top = own.section.offsetTop;
    own.from = i ? top + gap - own.rest : 0;
    own.to = own.from + own.dwell;
  });
  scene?.clear(stops.map(({ free }) => free));
}

function goal() {
  const at = window.scrollY;
  const end = stops.at(-1);
  if (at >= end.from) return stops.length - 1 + clamp((at - end.from) / (end.dwell * 0.72));
  const i = Math.max(0, stops.findLastIndex(({ from }) => at >= from));
  const [own, next] = [stops[i], stops[i + 1]];
  return at <= own.to || !next ? i : i + clamp((at - own.to) / (next.from - own.to));
}
const spotOf = (i) => {
  const { from, dwell } = stops[i];
  return i === stops.length - 1 ? from + dwell * 0.8 : from + Math.min(dwell * 0.4, window.innerHeight * 0.18);
};
function glide(i) {
  if (reducedMotion.matches || !scene) {
    window.scrollTo({ top: spotOf(i), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    return;
  }
  const [low, high] = [Math.min(progress, i), Math.max(progress, i)];
  let long = 0;
  for (let leg = Math.floor(low); leg < Math.min(high, stops.length - 1); leg += 1) long += scene.long(leg) * (Math.min(high, leg + 1) - Math.max(low, leg));
  flight = { stop: i, from: window.scrollY, to: spotOf(i), since: undefined, span: clamp((long / WALK) * 1.25, 0.7, 6) };
  start();
}
const land = () => { flight = undefined; };
function fly(time) {
  if (!flight) return;
  flight.since ??= time;
  const t = clamp((time - flight.since) / 1000 / flight.span);
  window.scrollTo({ top: flight.from + (flight.to - flight.from) * (0.5 - Math.cos(t * Math.PI) * 0.5), behavior: 'instant' });
  if (t >= 1) land();
}
function follow(wanted, seconds) {
  const gap = wanted - progress;
  const leg = clamp(Math.floor(progress), 0, stops.length - 2);
  const most = (WALK / Math.max(2, scene.long(leg))) * (1 + Math.max(0, Math.abs(gap) - LAG) ** 2 * 5);
  const reach = (most * 2) / FOLLOW;
  const near = clamp(gap, -reach, reach);
  const pull = (rush - FOLLOW * near) * seconds;
  const fade = Math.exp(-FOLLOW * seconds);
  const next = progress + near + (pull - near) * fade;
  rush = (rush - FOLLOW * pull) * fade;
  if (Math.abs(wanted - next) > 0.0004 || Math.abs(rush) > 0.002) return next;
  rush = 0;
  return wanted;
}
function jump(i) {
  land();
  rush = 0;
  window.scrollTo({ top: spotOf(i), behavior: 'instant' });
  progress = goal();
}

function fillNames() {
  names.replaceChildren(...stops.map(({ stop, i }) => {
    const button = make('button');
    button.type = 'button';
    button.dataset.kind = stop.kind;
    if (stop.kind === 'moment') button.append(make('b', '', stop.title), make('span', '', stop.isSealed ? '' : sayDay(stop.date, true)));
    else if (stop.kind === 'place') button.append(make('b', '', stop.title), make('span', '', sayDay(stampOf(stop.day), true)));
    else button.append(make('b', '', { start: 'Inicio', chapter: stop.name, end: 'Tres años' }[stop.kind]));
    button.addEventListener('click', () => {
      sound.play('pass', i % 10, 0.9);
      jump(i);
      lookWhole(false);
      stops[i].card.querySelector('h1, h2, h3')?.focus?.({ preventScroll: true });
    });
    return button;
  }));
}

function lookWhole(value) {
  if (!scene || isWhole === value) return;
  isWhole = value;
  sound.play('unfold', value ? 0.9 : 0.6);
  map.toggleAttribute('data-whole', value);
  page.style.overflow = value ? 'hidden' : '';
  way.inert = value;
  names.hidden = !value;
  wholeButton.setAttribute('aria-pressed', String(value));
  wholeButton.lastElementChild.textContent = value ? 'Volver al hilo' : 'Ver el mapa';
  if (value) names.querySelectorAll('button')[Math.round(clamp(progress, 0, stops.length - 1))]?.focus({ preventScroll: true });
  else wholeButton.focus({ preventScroll: true });
  start();
}

function mySeat() {
  const { isAuthor, name, people } = story;
  return people && data.nombres ? seatPeople([people[0], people[1]], data.nombres).indexOf(name) : Number(!isAuthor);
}

async function openDetail(stop) {
  sound.wake();
  details ??= (await import('./detalles/details.js')).createDetails(document.body, { sound, reducedMotion });
  details.open(stop, {
    names: data.nombres ?? [],
    me: mySeat(),
    onDone() {
      const own = stops.find((one) => one.stop === stop);
      if (!own || !stop.isSealed) return;
      stop.isSealed = false;
      opened.add(stop.id);
      own.card.querySelector('.map-date').textContent = sayDay(stop.date, stop.loose);
      scene?.unseal(own.i);
      fillNames();
    },
  });
}

async function openEditor(id) {
  sound.wake();
  editor ??= (await import('./map-editor.js')).createEditor(document.body, {
    sound,
    reducedMotion,
    try: openDetail,
    onChange(now) { told = now; },
    onClose(id) {
      if (told === story) return;
      story = told;
      const was = id ?? stops[Math.round(clamp(progress, 0, stops.length - 1))]?.stop.id;
      lay();
      const at = stops.findIndex(({ stop }) => stop.id && stop.id === was);
      if (at >= 0) jump(at);
      else progress = goal();
      start();
    },
  });
  editor.open({ story: told, photos, data }, id);
}

function placeButtons() {
  const now = Math.round(progress);
  const isNear = Math.abs(progress - now) < NEAR && !isWhole && shown < 0.1;
  stops.forEach(({ stop, buttons, i }) => {
    if (!buttons.length) return;
    const isHere = isNear && i === now;
    buttons.forEach((button, k) => {
      if (button.hidden === isHere) button.hidden = !isHere;
      if (!isHere) return;
      const rect = scene.rect(i, Math.min(k, SHOWN - 1, stop.photos.length - 1));
      button.style.transform = `translate(${rect.left.toFixed(1)}px, ${rect.top.toFixed(1)}px)`;
      button.style.width = `${rect.width.toFixed(1)}px`;
      button.style.height = `${rect.height.toFixed(1)}px`;
      if (k < SHOWN) scene.show(i, k, button.style.visibility !== 'hidden');
    });
  });
}

const friends = [0, 1].map((who) => {
  const button = make('button', 'map-friend');
  Object.assign(button, { type: 'button', hidden: true });
  button.addEventListener('click', () => (duoHere() < 0 ? greet(who) : push(who)));
  map.append(button);
  return button;
});
const MEETS = { five: 'chocan las manos', hug: 'se abrazan' };
function greet(who) {
  if (!scene || isWhole || friends[who].hidden) return;
  sound.wake();
  const said = scene.call(who, clock);
  if (said === 'five') setTimeout(() => worldSound.five(), 1050);
  if (said === 'hug') setTimeout(() => worldSound.hug(), 900);
  if (MEETS[said]) news.textContent = `${data.nombres ? `${calledOf(0)} y ${calledOf(1)}` : 'Los dos'} ${MEETS[said]}.`;
  start();
}
function placePair() {
  const isNear = !isWhole && shown < 0.1;
  friends.forEach((button, who) => {
    const box = isNear && scene.boxOf(who);
    const isHere = Boolean(box) && box.rest > 0.9;
    if (button.hidden === isHere) button.hidden = !isHere;
    if (!isHere) return;
    button.style.transform = `translate(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px)`;
    button.style.width = `${box.width.toFixed(1)}px`;
    button.style.height = `${box.height.toFixed(1)}px`;
  });
}

function fadeCards() {
  stops.forEach(({ card, i }) => {
    const away = progress - i;
    const level = clamp(away > 0 && i < stops.length - 1 ? 1 - (away - 0.08) / 0.12 : 1 - (-away - 0.1) / 0.12).toFixed(2);
    if (card.level === level) return;
    card.level = level;
    card.style.opacity = level;
  });
}

function placeNames() {
  if (names.hidden) return;
  const spots = scene.labels();
  [...names.children].forEach((button, i) => {
    button.style.transform = `translate(${spots[i][0].toFixed(1)}px, ${spots[i][1].toFixed(1)}px) translate(-50%, 0)`;
  });
  names.style.opacity = clamp((shown - 0.72) / 0.28).toFixed(3);
}

function tick(time) {
  frame = 0;
  if (!scene || document.hidden || details?.isOpen || editor?.isOpen) {
    last = 0;
    return;
  }
  const seconds = last ? Math.min(0.06, (time - last) / 1000) : 1 / 60;
  last = time;
  const still = reducedMotion.matches;
  fly(time);
  const wanted = goal();
  const before = progress;
  if (still) {
    const quiet = wanted > stops.length - 1 ? (wanted > stops.length - 0.6 ? stops.length : stops.length - 1) : Math.round(wanted);
    if (quiet !== progress) {
      progress = quiet;
      canvas.animate({ opacity: [0, 1] }, 260);
    }
  } else progress = follow(wanted, seconds);
  speed += ((progress - before) / seconds - speed) * (1 - Math.exp(-seconds * 6));
  const aim = isWhole || !isAwake ? 1 : 0;
  shown = still ? aim : clamp(shown + (Math.sign(aim - shown) * seconds) / LOWERING, Math.min(aim, shown), Math.max(aim, shown));
  const isDone = progress > stops.length - 0.01;
  raised = still ? Number(isDone) : clamp(raised + (isDone ? seconds : -seconds) / 1.3);
  if (isDone && !hasBurst) {
    hasBurst = true;
    sound.play('complete');
    if (!still) scene.burst();
  }
  scene.dress(progress, isWhole || shown > 0.4);
  if (isAwake) song?.follow(progress, sungFrom, stops.length - 1);
  clock = time / 1000;
  worldSound.move({ ...scene.draw({ progress, shown, seconds, time: clock, raised, speed, look, isReady: isAwake }), time: clock, speed, level: isAwake && !isWhole ? 1 - shown * 0.7 : 0.25 * Number(isAwake), music: song?.level ?? 0 });
  placePair();
  placeButtons();
  fadeCards();
  placeNames();
  const here = Math.round(progress);
  if (here !== arrived && Math.abs(progress - here) < 0.14) {
    arrived = here;
    if (stops[here]) {
      sound.play('pass', here % 10, 0.8);
      if (stops[here].stop.kind === 'moment') sound.play('paper', 0.3, 0.32);
      if (stops[here].stop.kind === 'place') worldSound.arrive(stops[here].stop.id);
    }
  }
  frame = requestAnimationFrame(tick);
}
function start() {
  if (frame || !scene || document.hidden) return;
  last = 0;
  frame = requestAnimationFrame(tick);
}

function arrange() {
  const arranged = arrangeStory(story, photos, data);
  arranged.stops.forEach((stop) => { stop.isSealed = stop.detail?.kind === 'candado' && isReady(stop) && !opened.has(stop.id); });
  return arranged;
}

function lay(made) {
  const arranged = made ?? arrange();
  if (scene && !made) scene.tell(arranged);
  stops = arranged.stops.map(cardOf);
  sungFrom = stops.findIndex(({ stop }) => stop.kind === 'chapter' && stop.year === SUNG);
  if (sungFrom < 0) sungFrom = Infinity;
  way.replaceChildren(...stops.map(({ section }) => section));
  stops.filter(({ stop: { kind } }) => kind === 'moment' || kind === 'place').forEach(({ section }, i) => { section.dataset.side = i % 2 ? 'right' : 'left'; });
  arrived = 0;
  hasBurst = false;
  const isBlank = !arranged.stops.some(({ kind }) => kind === 'moment');
  if (story.isAuthor && isBlank) {
    const write = make('button', 'map-plain', 'Escribir el primer momento');
    write.type = 'button';
    write.addEventListener('click', () => openEditor());
    stops[0].card.append(write);
  }
  fillNames();
  fold();
  measure();
  return arranged;
}

async function build(arranged) {
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!probe) return;
  try {
    const [{ createMapScene }] = await Promise.all([
      import('./map-scene.js'),
      ...['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"'].map((face) => document.fonts.load(face, 'Añoé')),
    ]);
    map.classList.add('has-3d');
    const made = createMapScene(canvas, map, { ...arranged, still: reducedMotion.matches });
    await made.open();
    scene = made;
    canvas.addEventListener('webglcontextlost', () => {
      scene = undefined;
      map.classList.remove('has-3d');
      if (isWhole) {
        isWhole = false;
        page.style.overflow = '';
        way.inert = false;
        names.hidden = true;
        delete map.dataset.whole;
      }
      wholeButton.hidden = true;
      lay();
    });
  } catch (problem) {
    console.error(problem);
    map.classList.remove('has-3d');
  }
}

function wake() {
  isAwake = true;
  map.classList.add('is-awake');
  if (scene) sound.play('unfold', 1.1);
  start();
  setTimeout(() => sound.prepare(), 900);
  setTimeout(() => { if (scene) worldSound.stock(); }, 1800);
}

let hovered = 0;
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  look[0] = (event.clientX / window.innerWidth) * 2 - 1;
  look[1] = (event.clientY / window.innerHeight) * 2 - 1;
  if (!scene || !isAwake) return;
  scene.stir(clock);
  if (event.target !== canvas || event.timeStamp - hovered < 90) return;
  hovered = event.timeStamp;
  canvas.style.cursor = scene.pick(event.clientX, event.clientY) || (!isWhole && shown < 0.1 && scene.canTouch(event.clientX, event.clientY)) ? 'pointer' : '';
}, { passive: true });

canvas.addEventListener('click', (event) => {
  if (!scene || photoView.isOpen) return;
  const found = scene.pick(event.clientX, event.clientY);
  if (!found) {
    if (isWhole || shown > 0.1) return;
    sound.wake();
    scene.touch(event.clientX, event.clientY, clock);
    start();
    return;
  }
  sound.wake();
  if (found.stop >= 0) {
    if (isWhole) {
      jump(found.stop);
      lookWhole(false);
    } else if (found.stop !== Math.round(progress)) glide(found.stop);
    return;
  }
  const rect = found.rect();
  const button = make('button', 'map-photo');
  Object.assign(button, { photo: found.photo, lean: 0, type: 'button' });
  button.append(make('img'));
  Object.assign(button.style, { transform: `translate(${rect.left}px, ${rect.top}px)`, width: `${rect.width}px`, height: `${rect.height}px` });
  map.append(button);
  loosePrint = { button, show: found.show };
  found.show(false);
  photoView.open(button);
});

wholeButton.addEventListener('click', () => {
  sound.wake();
  lookWhole(!isWhole);
});
function claimSpeaker() {
  if (volume.gain && navigator.audioSession) navigator.audioSession.type = 'playback';
}
volume.follow(claimSpeaker);
claimSpeaker();
createVolumeButton(document.querySelector('.corner-volume'), { sample: (level) => sound.play('gauge', level) });
const rouse = () => {
  if (!isAwake) return;
  if (scene) sound.wake();
  song?.wake();
};
['pointerup', 'touchend', 'click', 'keydown'].forEach((name) => window.addEventListener(name, rouse, { capture: true, passive: true }));
['wheel', 'touchstart', 'pointerdown'].forEach((name) => window.addEventListener(name, (event) => { if (!event.target.closest?.('.map-go')) land(); }, { passive: true }));
writeButton.addEventListener('click', () => openEditor());
document.addEventListener('keydown', (event) => {
  const who = ['a', 'l'].indexOf(event.key.toLowerCase());
  if (who >= 0 && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && !document.querySelector('dialog[open]')) (duoHere() < 0 ? greet : push)(who);
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) land();
  if (event.key === 'Escape' && isWhole && !document.querySelector('dialog[open]')) lookWhole(false);
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!step || isWhole || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
  event.preventDefault();
  glide(clamp(Math.round(flight ? flight.stop : goal()) + step, 0, stops.length - 1));
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
document.addEventListener('close', (event) => { if (event.target.matches?.('dialog')) start(); }, true);

window.addEventListener('scroll', () => { if (!scene && isAwake) song?.follow(goal(), sungFrom, stops.length - 1); }, { passive: true });

let resizing = 0;
let size = [0, 0];
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizing);
  resizing = requestAnimationFrame(() => {
    const now = [window.innerWidth, window.innerHeight];
    if (now[0] === size[0] && now[1] === size[1]) return;
    const isNew = now[0] !== size[0] || now[0] > now[1];
    size = now;
    const was = progress;
    if (isNew) fold();
    measure();
    if (scene) scene.resize();
    if (was <= stops.length - 1 && Number.isInteger(Math.round(was * 1000) / 1000)) window.scrollTo({ top: spotOf(Math.round(was)), behavior: 'instant' });
    start();
  });
});

window.tidyRoom = async () => {
  if (photoView.isOpen) await photoView.close();
  isAwake = false;
  song?.leave();
  map.classList.remove('is-awake');
  start();
  await wait(700);
};

await requireInside();
[data, photos, told] = await Promise.all([
  readData(), readData().then(({ fotos }) => readPhotos(fotos)),
  readStory().catch((problem) => {
    news.classList.remove('unseen');
    news.textContent = problem.message;
    return { moments: [], notes: {} };
  }),
]);
story = told;
if (data.cancionMapa) song = createMapSong(data.cancionMapa);
const arranged = arrange();
friends.forEach((button, who) => button.setAttribute('aria-label', data.nombres ? `Saludar a ${calledOf(who)}` : ['Saludar al muñeco de la izquierda', 'Saludar al muñeco de la derecha'][who]));
await build(arranged);
await wait(0);
lay(arranged);
size = [window.innerWidth, window.innerHeight];
wholeButton.hidden = !scene;
writeButton.hidden = !story.isAuthor;
if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => {
  fold();
  measure();
});
if (scene) {
  await Promise.race([scene.compile().catch(() => {}), wait(4000)]);
  scene.draw({ progress: 0, shown: 1, seconds: 1 / 60, time: 0, raised: 0, speed: 0, look });
  await wait(0);
  scene.dress(0, arranged.stops.length < 40);
}
map.classList.add('is-ready');
start();
if (holder && 'grown' in holder.dataset) window.addEventListener('room:shown', wake, { once: true });
else setTimeout(wake, 500);
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
