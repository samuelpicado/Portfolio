import { createHeartFilm } from './heart-film.js';
import { mountGloss } from './heart-gloss.js';
import { mountHeartLock, OPENING } from './heart-lock.js';
import { setupHeartReturn, setupInsideWelcome } from './heart-return.js';
import { GROWTH, painted, prepareHeartReveal, rehearseHeartReveal } from './heart-reveal.js';
import { setupRooms } from './heart-rooms.js';
import { createHeartSound } from '../../corazon/heart-sound.js';
import { createVolumeButton } from '../../corazon/volume-button.js';
import { askTilt, watchTilt } from '../comun/heart-tilt.js';
import { setupInvitation } from '../lobby/invitation.js';
import { createLobby } from '../lobby/lobby.js';
import { warmPrints } from '../lobby/lobby-wall.js';
import { inside, session, signIn } from '../comun/server.js';

const INSIDE = '#dentro';
const GUEST = 'aniversario-nombre';
const PATIENCE = 20000;
const SETTLED = 3200;
const NO_MOTION = {
  insecure: 'Sin giroscopio: abre esta web con https://',
  still: 'Sin giroscopio: quita «Reducir movimiento»',
  denied: 'Sin permiso: cierra el navegador del todo y ábrelo',
  silent: 'El giroscopio no responde: cierra y abre el navegador',
};
const [way, door, trial] = location.hash.split('/');
let isComing = way === INSIDE;

function remember(name) {
  try { sessionStorage.setItem(GUEST, name); } catch {}
}

function remembered() {
  try { return sessionStorage.getItem(GUEST); } catch { return null; }
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound('heart');
const lobby = createLobby(document.getElementById('gate-success'), sound);
const tone = (level) => sound.play('gauge', level);
const film = createHeartFilm(document.getElementById('gate-success'), lobby, tone);
createVolumeButton(document.querySelector('.corner-volume'), { sample: tone });
let lock = null;
let settle;
const settled = new Promise((resolve) => { settle = () => setTimeout(resolve, SETTLED); });

function setupLock() {
  const host = document.querySelector('.lock-visual');
  const canvas = host?.querySelector('.lock-canvas');
  if (!host || !canvas) return undefined;

  const submit = document.querySelector('.login-submit');
  const turnGloss = submit ? mountGloss(submit) : undefined;
  try {
    lock = mountHeartLock(canvas, host, { onTurn: turnGloss });
  } catch {
    lock = null;
  }

  if (!lock) {
    host.classList.add('is-fallback');
    return undefined;
  }

  return Promise.all([lock.ready, isComing || warmPrints(painted)]).then(() => {
    if (!host.classList.contains('is-fallback')) host.classList.add('has-3d');
    if (isComing && remembered()) host.dispatchEvent(new Event('heartlock:rest'));
  });
}

function setupMotionAsk() {
  const ask = document.querySelector('.motion-ask');
  if (!ask) return;
  const [words] = ask.children;
  const invitation = words.textContent;
  watchTilt((answer) => {
    ask.hidden = answer === 'granted';
    ask.disabled = answer in NO_MOTION;
    words.textContent = NO_MOTION[answer] ?? invitation;
  });
}

function setupForm() {
  const form = document.getElementById('access-form');
  if (!form) return;

  const access = document.querySelectorAll('.login, .corner, .motion-ask');
  const success = document.getElementById('gate-success');
  const successTitle = document.getElementById('success-title');
  const error = document.getElementById('form-error');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const reveal = form.querySelector('.reveal');
  const submit = form.querySelector('.login-submit');
  let entry = 0;
  let crossing;
  let stopRehearsal;
  let entering = false;
  let asking = false;

  function clearError() {
    error.hidden = true;
    error.textContent = '';
    username.removeAttribute('aria-invalid');
    password.removeAttribute('aria-invalid');
  }

  function showError(message, field) {
    error.textContent = message;
    error.hidden = false;
    sound.hush(0.05);
    sound.play('locked');
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus({ preventScroll: true });
    }
  }

  async function showSuccess(user) {
    entry += 1;
    entering = true;
    const current = entry;
    stopRehearsal?.();
    clearError();
    document.activeElement?.blur();
    access.forEach((element) => { element.inert = true; });
    successTitle.textContent = `Hola, ${user}`;
    success.style.setProperty('--letters', successTitle.textContent.length);
    remember(user);

    film.expect();
    if (reducedMotion.matches) {
      success.hidden = false;
      sound.play('arrive');
    } else {
      sound.play('tap');
      crossing = prepareHeartReveal(success);
      await Promise.all([crossing.ready, sound.wake()]);
      if (current !== entry) return;
      if (lock) sound.play('open', OPENING);
      await lock?.open();
      if (current !== entry) return;
      sound.play('reveal', GROWTH);
      const heart = document.querySelector('.lock-art').getBoundingClientRect();
      await crossing.reveal({
        x: heart.left + heart.width * 0.51,
        y: heart.top + heart.height * 0.53,
      });
      if (current !== entry) return;
    }
    entering = false;
    success.focus({ preventScroll: true });
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:rest'));
    film.roll();
    settle();
  }

  reveal?.addEventListener('click', () => {
    const showing = password.type === 'text';
    const nextShowing = !showing;
    password.type = nextShowing ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(nextShowing));
    reveal.setAttribute('aria-label', nextShowing ? 'Ocultar contraseña' : 'Mostrar contraseña');
    password.focus({ preventScroll: true });
    if (nextShowing && typeof password.setSelectionRange === 'function') {
      password.setSelectionRange(password.value.length, password.value.length);
    }
  });

  window.addEventListener('resize', () => {
    const field = document.activeElement?.closest('.field');
    if (field) field.scrollIntoView({ block: 'nearest' });
  });

  username.addEventListener('input', clearError);
  password.addEventListener('input', clearError);
  form.addEventListener('focusin', () => {
    sound.prepare();
    film.prepare().then(() => {
      if (!entering && success.hidden && !reducedMotion.matches) stopRehearsal = rehearseHeartReveal(success);
    }).catch(() => {});
  }, { once: true });

  function setAsking(value) {
    asking = value;
    form.toggleAttribute('data-asking', value);
    submit.setAttribute('aria-busy', String(value));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (asking || entering) return;
    clearError();

    const user = username.value.trim();
    const pass = password.value;

    if (user.length < 2) {
      showError('Escribe un nombre de usuario de al menos 2 caracteres.', username);
      return;
    }

    if (pass.length < 4) {
      showError('La contraseña debe tener al menos 4 caracteres.', password);
      return;
    }

    film.wake();
    sound.wake();
    const settled = Promise.race([askTilt(), new Promise((resolve) => { setTimeout(resolve, PATIENCE); })]);
    entry += 1;
    const current = entry;
    setAsking(true);
    try {
      const name = await signIn(user, pass);
      await settled;
      if (current !== entry) return;
      setAsking(false);
      showSuccess(name);
    } catch (problem) {
      if (current !== entry) return;
      setAsking(false);
      showError(problem.message, problem.status === 401 ? password : undefined);
    }
  });

  function enterAgain(user) {
    access.forEach((element) => { element.inert = true; });
    successTitle.textContent = `Hola, ${user}`;
    success.style.setProperty('--letters', successTitle.textContent.length);
    success.hidden = false;
    remember(user);
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:rest'));
    film.arrive(door && rooms.begin(door, trial));
    if (!door) success.focus({ preventScroll: true });
    settle();
  }

  function stayOut() {
    history.replaceState(null, '', location.pathname);
    reset();
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:wake'));
  }
  const guest = isComing && remembered();
  if (guest) queueMicrotask(() => enterAgain(guest));
  session().then(({ name, hasServer }) => {
    if (!isComing || (guest && (name || !hasServer))) return;
    if (name) enterAgain(name);
    else stayOut();
  }, () => { if (isComing && !guest) stayOut(); });

  function reset() {
    entry += 1;
    entering = false;
    isComing = false;
    delete document.documentElement.dataset.inside;
    setAsking(false);
    crossing?.cancel();
    crossing = undefined;
    lock?.close();
    access.forEach((element) => { element.inert = false; });
    form.reset();
    clearError();
    password.type = 'password';
    reveal?.setAttribute('aria-pressed', 'false');
    reveal?.setAttribute('aria-label', 'Mostrar contraseña');
    film.reset();
    success.hidden = true;
  }

  window.addEventListener('access:rest', () => {
    sound.hush(0.3);
    if (asking) {
      entry += 1;
      setAsking(false);
    }
    if (!entering) return;
    entry += 1;
    crossing?.hold();
  });
  window.addEventListener('access:open', () => { if (entering) reset(); });

  return reset;
}

const rooms = setupRooms({
  links: document.querySelectorAll('[data-room]'),
  screen: document.getElementById('gate-success'),
  film,
  lobby,
  inside: INSIDE,
});
const resetForm = setupForm();
Promise.all([inside, settled]).then(([files]) => {
  if (!files) return;
  setupInvitation({
    card: document.querySelector('.invite'), place: document.getElementById('gate-success'), sound, visit: (game) => rooms.visit('juegos', `mesa-${game}`),
  });
});
setupMotionAsk();
const welcomeLinks = document.querySelectorAll('.back-link, .success-link');
if (!setupInsideWelcome({
  welcomeLinks,
  portfolioLink: document.querySelector('.success-alt:not([data-room])'),
  lock: document.querySelector('.lock-visual'),
  film,
  mountLock: setupLock,
  resetForm,
})) {
  setupLock();
  setupHeartReturn(welcomeLinks, sound, film);
}
