import { createHeartSound } from '../../corazon/heart-sound.js';
import { createVolumeButton } from '../../corazon/volume-button.js';
import { createTilt } from '../comun/heart-tilt.js';
import { keepMemories, readMemories } from '../comun/memories.js';
import { readData, readDay, readPhotos } from '../comun/photos.js';
import { Refusal, requireInside } from '../comun/server.js';
import { canFilm, createCamera, whyNot } from './today-camera.js';
import { readToday } from './today.js';

const TIMES = [3, 10];
const FILMED = 3;
const SHINE = 280;
const DEVELOPING = 3.4;
const FRAME = 1.17;
const HOT = ['review', 'failed'];
const CLOSE = ['camera', 'counting', 'developing', 'review'];
const NEAR = 1.2;

const today = document.querySelector('.today');
const part = (name) => today.querySelector(`.today-${name}`);
const act = (name) => today.querySelector(`[data-act="${name}"]`);
const [canvas, flat, live, screen, clip, count, flash, foot, says, form, picker] = [
  'canvas', 'flat', 'live', 'screen', 'clip', 'count', 'flash', 'foot', 'says', 'words', 'file',
].map(part);
const parts = foot.querySelectorAll('[data-part]');
const [titled, told] = [part('title'), part('text')];
const [titleInput, textInput] = form.querySelectorAll('input, textarea');
const submit = form.querySelector('[type="submit"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isBeside = matchMedia('(max-height: 30rem) and (min-aspect-ratio: 1)');
const isTrial = location.hash === '#ensayo';
const sound = createHeartSound('today');
const camera = createCamera(live, screen, () => view.refresh());
const tilt = createTilt();
const back = document.querySelector('.back-link');
createVolumeButton(document.querySelector('.corner-volume'), { sample: (level) => sound.play('gauge', level) });
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const inWords = (day, options) => day.toLocaleDateString('es', options);
const FROM_PHONE = /^image\.jpe?g$/i;
const JUST_NOW = 3e5;
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
const twoOf = (value) => String(value).padStart(2, '0');
const stamp = (day) => `${day.getFullYear()}-${twoOf(day.getMonth() + 1)}-${twoOf(day.getDate())}T${[day.getHours(), day.getMinutes(), day.getSeconds()].map(twoOf).join(':')}`;

let data = {};
let photos = [];
let now;
let view;
let stage = '';
let turn = 0;
let shot;
let isNew = false;
let saving;
let isSaving = false;
let warned = false;
let playing = false;
let seconds = TIMES[0];
let isAwake = false;
let isGuided = false;
let frame = 0;
let last = 0;

const values = { lit: 0, iris: 0, filmed: 0, develop: 1, swell: 0, shake: 0 };
const moves = new Map();
const look = { x: 0, y: 0, toX: 0, toY: 0 };
const place = { lift: 0, aside: 0, fit: 1, toLift: 0, toAside: 0, toFit: 1 };

function to(name, goal, time, ease = smooth) {
  moves.get(name)?.resolve();
  moves.delete(name);
  if (reducedMotion.matches || !time) {
    values[name] = goal;
    start();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    moves.set(name, { from: values[name], goal, time, ease, at: 0, resolve });
    start();
  });
}

function draw(time) {
  view.pose({
    time, ...values, ...place, lookX: look.x, lookY: look.y, awake: stage === 'waiting' || stage === 'ready' ? 0.6 : 0.2, still: reducedMotion.matches,
  });
  view.render();
}

function tick(time) {
  frame = 0;
  if (!view || document.hidden) return;
  const passed = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
  last = time;
  moves.forEach((move, name) => {
    move.at = Math.min(1, move.at + passed / move.time);
    values[name] = move.from + (move.goal - move.from) * move.ease(move.at);
    if (move.at < 1) return;
    moves.delete(name);
    move.resolve();
  });
  const held = tilt.read(passed);
  if (held) [look.toX, look.toY] = held;
  const follow = reducedMotion.matches ? 1 : 1 - Math.exp(-passed * 6);
  look.x += (look.toX - look.x) * follow;
  look.y += (look.toY - look.y) * follow;
  [['lift', 'toLift'], ['aside', 'toAside'], ['fit', 'toFit']].forEach(([own, goal]) => { place[own] += (place[goal] - place[own]) * follow; });
  view.moveSparks(passed);
  draw(time);
  if (stage === 'counting') count.style.translate = `${place.aside}px ${view.crown() - count.offsetHeight / 2}px`;
  if (!reducedMotion.matches || moves.size || camera.isOpen || playing) frame = requestAnimationFrame(tick);
}
function start() {
  if (frame || !view || document.hidden) return;
  last = 0;
  if (!reducedMotion.matches) tilt.start();
  frame = requestAnimationFrame(tick);
}

function measure() {
  if (!view) return;
  const { width, height, unit } = view.view;
  const most = CLOSE.includes(stage) ? NEAR : 1;
  if (!isAwake) Object.assign(place, { toLift: 0, toAside: 0, toFit: 1 });
  else if (isBeside.matches) Object.assign(place, { toLift: -height * 0.035, toAside: -width * 0.25, toFit: clamp((height * 0.9) / (FRAME * unit), 0.4, most) });
  else {
    const top = back.offsetTop + back.offsetHeight * 0.6;
    const bottom = height - foot.offsetHeight - 6;
    const room = Math.max(120, bottom - top);
    place.toFit = clamp(room / (FRAME * unit), 0.4, most);
    place.toLift = height / 2 - (top + room / 2) - 0.02 * unit * place.toFit;
    place.toAside = 0;
  }
  start();
}

function go(name, words) {
  isGuided ||= foot.contains(document.activeElement);
  stage = name;
  today.dataset.stage = name;
  parts.forEach((some) => { some.hidden = !some.dataset.part.split(' ').includes(name); });
  if (words !== undefined) says.textContent = words;
  act('leave').hidden = !(isNew && now.photo && (name === 'ready' || name === 'camera'));
  act('camera').hidden = !canFilm;
  act('flip').hidden = !shot?.file;
  act('pick').classList.toggle('today-main', !canFilm);
  act('pick').classList.toggle('today-plain', canFilm);
  act('shoot').setAttribute('aria-label', name === 'counting' ? 'Cancelar' : 'Tomar la foto');
  act('change').toggleAttribute('data-idle', !camera.canChange);
  act('time').textContent = `${seconds} s`;
  act('time').setAttribute('aria-label', `La cuenta dura ${seconds} segundos`);
  measure();
  if (!isGuided || (foot.contains(document.activeElement) && document.activeElement.offsetParent)) return;
  const [next] = [...foot.querySelectorAll('button, a, input, textarea')].filter((some) => some.offsetParent && !some.hasAttribute('data-idle'));
  if (!next) return;
  isGuided = false;
  (stage === 'camera' || stage === 'counting' ? act('shoot') : next).focus({ preventScroll: true });
}

const invite = () => {
  if (isNew && now.photo) return 'La nueva ocupará el lugar de la que ya está.';
  return canFilm ? 'Hoy cabe una foto aquí: la de los dos, ahora mismo.' : 'Hoy cabe una foto aquí: la de los dos. Elígela de este dispositivo.';
};
const opensOn = () => `${inWords(now.next, { weekday: 'long' })} ${inWords(now.next, { day: 'numeric', month: 'long' })}`;

function getNow() {
  const found = readToday(photos, data.juntos);
  return isTrial ? { ...found, isOpen: true, days: 0, photo: undefined } : found;
}

async function openPicture(address) {
  const picture = new Image();
  picture.src = address;
  await picture.decode();
  return picture;
}

function hang(picture) {
  view.show({ picture });
  view.setPhoto(picture);
  Object.assign(values, { iris: 1, filmed: 0, develop: 1 });
}
function empty() {
  moves.forEach(({ resolve }) => resolve());
  moves.clear();
  view.show({ days: now.days, isLit: now.isOpen });
  view.setPhoto();
  view.setFilm();
  Object.assign(values, { iris: 0, filmed: 0, develop: 1, shake: 0 });
}

async function stir(address) {
  if (!address || playing || reducedMotion.matches) return;
  playing = true;
  const mine = turn;
  try {
    if (clip.dataset.from !== address) {
      clip.dataset.from = address;
      clip.src = address;
    } else clip.currentTime = 0;
    await clip.play();
    if (mine !== turn) return;
    view.setFilm(clip, false);
    const over = new Promise((resolve) => {
      ['ended', 'error', 'pause'].forEach((name) => clip.addEventListener(name, resolve, { once: true }));
      setTimeout(resolve, 9000);
    });
    await to('filmed', 1, 0.3);
    await over;
    if (mine === turn) await to('filmed', 0, 0.6);
  } catch (problem) {
    console.warn(problem);
  } finally {
    playing = false;
    clip.pause();
  }
}
const alive = () => (shot ? shot.address : now.photo?.live);

async function openCamera() {
  turn += 1;
  const mine = turn;
  shot = undefined;
  empty();
  view.show({ isLit: true });
  go('asking', 'Toca «Permitir» para verse en el marco.');
  try {
    if (!await camera.open()) return;
    await camera.warm();
  } catch (problem) {
    console.warn(problem);
    if (mine === turn) go('ready', whyNot(problem));
    return;
  }
  if (mine !== turn) return;
  view.setFilm(screen);
  values.filmed = 1;
  go('camera', 'Júntense: caben los dos.');
  sound.play('part', false);
  to('iris', 1, 1.15);
}

async function changeCamera() {
  if (stage !== 'camera') return;
  const mine = turn;
  await to('iris', 0, 0.3);
  if (!await camera.change().catch(() => false) || mine !== turn) return;
  view.setFilm(screen);
  go('camera');
  to('iris', 1, 0.7);
}

function beat(left) {
  const isLast = left <= FILMED;
  count.textContent = left;
  count.style.translate = `${place.aside}px ${view.crown() - count.offsetHeight / 2}px`;
  count.animate(
    reducedMotion.matches ? { opacity: [0, 1, 1, 0] } : [
      { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.12, offset: 0.16 }, { opacity: 1, scale: 1, offset: 0.3 }, { opacity: 1, scale: 1, offset: 0.74 }, { opacity: 0, scale: 0.7 },
    ], { duration: 960, easing: 'ease-out' },
  );
  sound.play(isLast ? 'count' : 'pass', isLast ? FILMED - left : 1, 0.8);
  navigator.vibrate?.(isLast ? 24 : 8);
  to('swell', 1, 0.16).then(() => to('swell', 0.62, 0.2)).then(() => { if (count.textContent === String(left)) to('swell', left === 1 ? 0 : 0.35, 0.3); });
}

async function shoot() {
  turn += 1;
  const mine = turn;
  if (stage === 'counting') {
    count.getAnimations().forEach((animation) => animation.cancel());
    count.textContent = '';
    to('swell', 0, 0.3);
    go('camera', 'Cuando quieran.');
    return;
  }
  go('counting', seconds > FILMED ? 'Corran, que hay tiempo.' : 'Miren arriba.');
  let film;
  for (let left = seconds; left > 0; left -= 1) {
    if (left === FILMED) film = camera.record();
    beat(left);
    await wait(1000);
    if (mine !== turn) {
      film?.drop();
      return;
    }
  }
  const filmed = film.stop();
  flash.animate({ opacity: [0, 1] }, { duration: 80, fill: 'forwards' });
  await wait(SHINE);
  if (mine !== turn) {
    flash.getAnimations().forEach((animation) => animation.cancel());
    return;
  }
  sound.play('shutter');
  navigator.vibrate?.([12, 40, 30]);
  const picture = camera.shoot();
  camera.stop();
  const own = { canvas: picture, date: stamp(new Date()) };
  shot = own;
  own.film = filmed.then((clip) => {
    own.clip = clip;
    own.address = clip && URL.createObjectURL(clip);
  }, () => {});
  await reveal(picture);
}

async function reveal(picture) {
  const mine = turn;
  hang(picture);
  view.setFilm();
  values.develop = 0;
  go('developing', 'Se está revelando…');
  flash.animate({ opacity: [1, 0] }, { duration: reducedMotion.matches ? 200 : 620, easing: 'ease-out', fill: 'forwards' });
  sound.play('develop', DEVELOPING);
  to('shake', 1, 0.5).then(() => to('shake', 0, 1.4));
  const done = to('develop', 1, DEVELOPING, (t) => t);
  await Promise.race([done, wait(DEVELOPING * 640)]);
  if (mine !== turn) return;
  go('review', '¿Se quedan con esta?');
  await done;
  if (mine === turn && stage === 'review') stir(alive());
}

async function pick(file) {
  turn += 1;
  const mine = turn;
  camera.stop();
  empty();
  view.show({ isLit: true });
  go('developing', 'Abriendo la foto…');
  try {
    const [{ develop }, { dayOfPhoto }] = await Promise.all([import('../album/album-intake.js'), import('../comun/media-day.js')]);
    const day = await dayOfPhoto(file).catch(() => undefined);
    const taken = readDay(day);
    const isMirror = FROM_PHONE.test(file.name) && !(taken && new Date() - taken > JUST_NOW);
    const files = await develop(file, isMirror);
    const picture = await openPicture(URL.createObjectURL(files.medium));
    if (mine !== turn) return;
    shot = { file, isMirror, files, date: taken && now.last && taken >= now.last && taken <= new Date() ? day : stamp(new Date()) };
    flash.animate({ opacity: [0, 1] }, { duration: 80, fill: 'forwards' });
    await wait(90);
    sound.play('shutter');
    await reveal(picture);
  } catch (problem) {
    console.warn(problem);
    if (mine === turn) go('ready', 'Esa foto no se puede abrir. Prueba con otra.');
  }
}

async function turnOver(own) {
  const mine = turn;
  try {
    const { develop } = await import('../album/album-intake.js');
    const [files] = await Promise.all([develop(own.file, !own.isMirror), to('iris', 0, 0.26)]);
    const picture = await openPicture(URL.createObjectURL(files.medium));
    Object.assign(own, { files, isMirror: !own.isMirror });
    if (mine === turn) view.setPhoto(picture);
  } catch (problem) {
    console.warn(problem);
  }
  own.turning = undefined;
  if (mine === turn) to('iris', 1, 0.6);
}

const tellLobby = () => { if (holder) window.parent.dispatchEvent(new Event('photos:changed')); };

function whyNotKept(problem) {
  console.warn(problem);
  if (problem.status === 401) return 'La sesión se cerró antes de guardar la foto. Descárgala, entra otra vez y añádela con «Elegir una foto».';
  if (problem.name === 'QuotaExceededError') return 'No queda sitio en este navegador. Descarga la foto para no perderla.';
  return `${problem instanceof Refusal ? problem.message : 'No se pudo guardar.'} La foto sigue aquí.`;
}

async function save() {
  const own = shot;
  isSaving = true;
  try {
    const { developCanvas } = await import('../album/album-intake.js');
    await own.turning;
    own.files ??= await developCanvas(own.canvas);
    await own.film;
    const { width, height, source, medium, small } = own.files;
    if (!isTrial) {
      await keepMemories([{
        id: now.id, origin: 'hoy', date: own.date, title: now.photo ? now.photo.title : now.title, text: now.photo?.text, favorite: true, width, height, source, medium, small, live: own.clip ?? null, video: null,
      }], { onSent: (_id, some) => { if (stage === 'words' && isSaving) says.textContent = `Guardando la foto… ${Math.min(99, Math.floor(some * 100))} %`; } });
      photos = await readPhotos(data.fotos);
      tellLobby();
    }
    own.isKept = true;
  } finally {
    isSaving = false;
  }
}

function fillWords() {
  titleInput.value = (now.photo ? now.photo.title : now.title) ?? '';
  textInput.value = now.photo?.text ?? '';
}

function keep(isRetry) {
  if (!isRetry) fillWords();
  go('words', 'Guardando la foto…');
  saving = save();
  window.keeping = saving;
  saving.then(() => {
    sound.play('press', 0.4);
    if (stage === 'words') says.textContent = isTrial ? 'Aquí ya estaría guardada.' : 'La foto ya está guardada.';
  }, (problem) => {
    act('download').href = URL.createObjectURL(shot.files?.source ?? new Blob());
    act('download').download = `hoy.${shot.files?.source.type.split('/')[1] ?? 'jpg'}`;
    go('failed', whyNotKept(problem));
  });
}

function setBusy(value) {
  submit.setAttribute('aria-disabled', String(value));
  submit.textContent = value ? 'Guardando…' : 'Guardar';
}

async function keepWords(isWriting) {
  if (submit.getAttribute('aria-disabled') === 'true') return;
  setBusy(true);
  const written = isWriting
    ? { title: titleInput.value.trim() || undefined, text: textInput.value.trim() || undefined }
    : { title: now.photo ? now.photo.title : now.title, text: now.photo?.text };
  try {
    await saving;
    if (isWriting && !isTrial) {
      const known = (await readMemories()).find(({ id }) => id === (now.photo?.id ?? now.id));
      await keepMemories([{ ...known, ...written }]);
      photos = await readPhotos(data.fotos);
      tellLobby();
    }
  } catch (problem) {
    if (stage === 'words') says.textContent = shot && !shot.isKept ? '' : whyNotKept(problem).replace('La foto sigue aquí.', 'La foto sí está guardada.');
    return;
  } finally {
    setBusy(false);
  }
  now = getNow();
  if (isTrial) now.photo = undefined;
  now.photo ??= { ...written, date: shot?.date };
  const isFirst = Boolean(shot && !shot.isShown);
  if (shot) shot.isShown = true;
  isNew = false;
  finish(isFirst);
}

function finish(isFirst) {
  const { title, text, date } = now.photo;
  const day = readDay(date);
  titled.textContent = title ?? '';
  told.textContent = text ?? '';
  act('another').hidden = !now.isOpen;
  const when = day ? inWords(day, LONG) : '';
  if (isTrial) go('done', `${when}. Era un ensayo: no se ha guardado nada.`);
  else if (isFirst) go('done', `${when}. Ya está en el álbum.`);
  else go('done', now.isOpen || !now.next ? when : `${when}. El marco se enciende otra vez el ${opensOn()}.`);
  to('lit', 0.55, 1.2);
  if (!isFirst) return;
  sound.play('arrive');
  if (!reducedMotion.matches) view.burst();
  stir(alive());
}

function write() {
  fillWords();
  saving = undefined;
  go('words', '');
  titleInput.focus({ preventScroll: true });
}

async function leaveAsWas() {
  turn += 1;
  camera.stop();
  isNew = false;
  shot = undefined;
  empty();
  hang(await openPicture(now.photo.medium));
  finish(false);
}

const ACTS = {
  camera: openCamera,
  pick: () => picker.click(),
  shoot,
  change: changeCamera,
  time() {
    seconds = TIMES[(TIMES.indexOf(seconds) + 1) % TIMES.length];
    go(stage);
  },
  keep: () => keep(false),
  flip() { shot.turning ??= turnOver(shot); },
  again: () => (shot.canvas ? openCamera() : picker.click()),
  skip: () => keepWords(false),
  retry: () => keep(true),
  write,
  another() {
    isNew = true;
    turn += 1;
    if (isTrial) now = getNow();
    if (canFilm) openCamera();
    else {
      shot = undefined;
      empty();
      view.show({ isLit: true });
      go('ready', invite());
    }
  },
  leave: leaveAsWas,
};

foot.addEventListener('click', (event) => {
  const name = event.target.closest('[data-act]')?.dataset.act;
  if (!ACTS[name]) return;
  sound.wake();
  if (name !== 'shoot' && name !== 'camera') sound.play('tap');
  warned = false;
  ACTS[name]();
});
titleInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  textInput.focus({ preventScroll: true });
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  keepWords(true);
});
picker.addEventListener('change', () => {
  const [file] = picker.files;
  picker.value = '';
  if (file) pick(file);
});

function touch() {
  sound.wake();
  if (stage === 'ready' && canFilm) openCamera();
  else if (stage === 'ready') picker.click();
  else if (stage === 'done' || stage === 'review') stir(alive());
  else if (stage === 'waiting') {
    sound.play('beat');
    navigator.vibrate?.([14, 110, 22]);
    if (!reducedMotion.matches) view.burst(0.9);
    to('swell', 0.5, 0.14).then(() => to('swell', 0, 0.7));
  }
}
const isOnFrame = (event) => Boolean(view?.spot(event.clientX, event.clientY)) && ['ready', 'done', 'review', 'waiting'].includes(stage);
let wasOn = false;
today.addEventListener('click', (event) => { if (!event.target.closest('.today-foot button, .today-foot a, form') && isOnFrame(event)) touch(); });
today.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  look.toX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
  look.toY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
  const isOn = isOnFrame(event);
  canvas.style.cursor = isOn ? 'pointer' : '';
  if (isOn && !wasOn && stage === 'done') stir(alive());
  wasOn = isOn;
  start();
});
document.documentElement.addEventListener('pointerleave', () => Object.assign(look, { toX: 0, toY: 0 }));

const WAITING = 'Espera un momento: la foto se está guardando.';
const mayLeave = () => {
  if (isSaving) {
    says.textContent = WAITING;
    return false;
  }
  if (!HOT.includes(stage) || warned || isTrial) return true;
  warned = true;
  says.textContent = 'Esta foto no está guardada. Toca «Volver» otra vez para salir sin ella.';
  measure();
  return false;
};
back.addEventListener('click', (event) => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!mayLeave()) {
    event.preventDefault();
    return;
  }
  if (!holder) return;
  event.preventDefault();
  window.parent.dispatchEvent(new Event('room:leave'));
});
window.addEventListener('beforeunload', (event) => { if (isSaving) event.preventDefault(); });
if (holder) today.classList.toggle('is-grown', 'grown' in holder.dataset);

window.tidyRoom = async () => {
  turn += 1;
  if (camera.isOpen) {
    camera.stop();
    await to('iris', 0, 0.25);
    empty();
  }
  isAwake = false;
  today.classList.remove('is-awake');
  Object.assign(look, { toX: 0, toY: 0 });
  to('lit', 0, 0.4);
  measure();
  await wait(reducedMotion.matches ? 0 : 520);
};

function createFlat() {
  const [words, picture] = flat.children;
  const box = { width: 1, height: 1, unit: 1 };
  return {
    view: box,
    resize() { Object.assign(box, { width: window.innerWidth, height: window.innerHeight, unit: window.innerHeight }); },
    show({ days, picture: some }) { words.textContent = some ? '' : days ? `${days} ${days === 1 ? 'día' : 'días'}` : 'Hoy'; },
    setPhoto(some) {
      picture.hidden = !some;
      if (!some) return;
      const ratio = (some.naturalWidth ?? some.width) / (some.naturalHeight ?? some.height);
      picture.toggleAttribute('data-whole', ratio >= 0.92 || ratio <= 0.62);
      picture.src = some.src ?? some.toDataURL('image/jpeg', 0.9);
    },
    setFilm(film) {
      [screen, clip].forEach((some) => some.toggleAttribute('data-on', some === film));
    },
    refresh() {},
    pose({ iris, filmed, develop }) { Object.entries({ iris, filmed, develop }).forEach(([name, value]) => flat.style.setProperty(`--${name}`, value.toFixed(3))); },
    crown: () => flat.offsetTop + 70,
    spot(x, y) {
      const { left, right, top, bottom } = flat.getBoundingClientRect();
      return x > left && x < right && y > top && y < bottom;
    },
    burst() {},
    moveSparks() {},
    compile: async () => {},
    render() {},
  };
}

async function build() {
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!probe) return createFlat();
  try {
    const [{ createTodayScene }] = await Promise.all([
      import('./today-scene.js'),
      ...['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"'].map((face) => document.fonts.load(face)),
    ]);
    const scene = createTodayScene(canvas, part('glow'));
    today.classList.add('has-3d');
    canvas.addEventListener('webglcontextlost', () => {
      today.classList.remove('has-3d');
      view = createFlat();
      view.resize();
      view.show({ days: now.days });
      if (shot || now.photo) openPicture(shot?.canvas?.toDataURL() ?? now.photo.medium).then((picture) => view.setPhoto(picture), () => {});
      if (camera.isOpen) view.setFilm(screen);
    });
    return scene;
  } catch (problem) {
    console.error(problem);
    today.classList.remove('has-3d');
    return createFlat();
  }
}

function wake() {
  isAwake = true;
  today.classList.add('is-awake');
  to('lit', now.isOpen ? (now.photo ? 0.55 : 1) : 0.25, 1.2);
  if (now.photo) finish(false);
  else if (now.isOpen) go('ready', invite());
  else go('waiting', `Se enciende el ${opensOn()}. Guarda sitio para una foto de los dos.`);
  if (now.isOpen && !now.photo) sound.play('part', false);
  setTimeout(() => sound.prepare(), 900);
  if (now.photo) setTimeout(() => { if (stage === 'done') stir(alive()); }, 900);
}

setInterval(() => {
  if (stage !== 'waiting') return;
  const { days } = now;
  now = getNow();
  if (now.days !== days) view.show({ days: now.days, isLit: now.isOpen });
  if (!now.isOpen) return;
  sound.play('arrive');
  if (!reducedMotion.matches) view.burst();
  to('lit', 1, 1.6);
  go('ready', invite());
}, 1000);

let resizing = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizing);
  resizing = requestAnimationFrame(() => {
    if (!view) return;
    view.resize();
    measure();
    draw(performance.now());
  });
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    start();
    if (stage === 'camera' && !camera.isOpen) openCamera();
    return;
  }
  cancelAnimationFrame(frame);
  frame = 0;
  tilt.stop();
  if (!camera.isOpen) return;
  turn += 1;
  camera.stop();
  if (stage === 'counting') go('camera', 'Júntense: caben los dos.');
});

go('');
await requireInside();
data = await readData();
photos = await readPhotos(data.fotos);
now = getNow();
part('trial').hidden = !isTrial;
view = await build();
view.resize();
const kept = now.photo && await openPicture(now.photo.medium).catch(() => undefined);
if (kept) hang(kept);
else {
  now.photo = undefined;
  empty();
}
await Promise.race([view.compile().catch(() => {}), wait(4000)]);
draw(performance.now());
today.classList.add('is-ready');
start();
if (holder && 'grown' in holder.dataset) window.addEventListener('room:shown', wake, { once: true });
else wake();
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
