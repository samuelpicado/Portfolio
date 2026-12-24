import { createHeartFilm } from './heart-film.js';
import { mountGloss } from './heart-gloss.js';
import { mountHeartLock, OPENING } from './heart-lock.js';
import { setupHeartReturn, setupInsideWelcome } from './heart-return.js';
import { GROWTH, prepareHeartReveal } from './heart-reveal.js';
import { setupRooms } from './heart-rooms.js';
import { createHeartSound } from '../corazon/heart-sound.js';
import { requestTilt, tiltNeedsPermission } from './heart-tilt.js';
import { createLobby } from './lobby.js';
import { session, signIn } from './server.js';

// The address of this page for someone who is already in, and who that is
const INSIDE = '#dentro';
const GUEST = 'aniversario-nombre';

function remember(name) {
  try { sessionStorage.setItem(GUEST, name); } catch { /* It will have to be typed again. */ }
}

function remembered() {
  try { return sessionStorage.getItem(GUEST); } catch { return null; }
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createHeartSound();
const lobby = createLobby(document.getElementById('gate-success'), sound);
const film = createHeartFilm(document.getElementById('gate-success'), lobby);
let lock = null;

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

  return lock.ready.then(() => {
    if (!host.classList.contains('is-fallback')) host.classList.add('has-3d');
    // Nobody sees it from inside.
    if (location.hash === INSIDE && remembered()) host.dispatchEvent(new Event('heartlock:rest'));
  });
}

// iPhone and iPad: the padlock can only follow the phone after a tap here.
function setupMotionAsk() {
  const ask = document.querySelector('.motion-ask');
  if (!ask || !tiltNeedsPermission || reducedMotion.matches) return;

  const settle = (answer) => {
    ask.hidden = answer !== 'prompt';
    if (answer === 'granted') {
      document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:tilt'));
    }
  };
  ask.addEventListener('click', () => requestTilt().then(settle));
  // Already granted on this visit
  requestTilt().then(settle);
}

function setupForm() {
  const form = document.getElementById('access-form');
  if (!form) return;

  // Everything the new screen covers
  const access = document.querySelectorAll('.login, .back-link, .motion-ask');
  const success = document.getElementById('gate-success');
  const successTitle = document.getElementById('success-title');
  const error = document.getElementById('form-error');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const reveal = form.querySelector('.reveal');
  const submit = form.querySelector('.login-submit');
  let entry = 0;
  let crossing;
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

  // The heart opens, its light grows into a new screen with hearts coming off
  // the edge, and the greeting turns into the film.
  async function showSuccess(user) {
    entry += 1;
    entering = true;
    const current = entry;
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
    // Nobody sees the padlock from here on.
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:rest'));
    film.roll();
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

  // Some phones shrink the page when the keyboard opens.
  window.addEventListener('resize', () => {
    const field = document.activeElement?.closest('.field');
    if (field) field.scrollIntoView({ block: 'nearest' });
  });

  username.addEventListener('input', clearError);
  password.addEventListener('input', clearError);
  // Ready to be heard by the time of entering
  form.addEventListener('focusin', () => {
    sound.prepare();
    film.prepare();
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

    // Phones only let a page sound from the tap itself, and the answer comes later.
    film.wake();
    sound.wake();
    entry += 1;
    const current = entry;
    setAsking(true);
    try {
      const name = await signIn(user, pass);
      if (current !== entry) return;
      setAsking(false);
      showSuccess(name);
    } catch (problem) {
      if (current !== entry) return;
      setAsking(false);
      showError(problem.message, problem.status === 401 ? password : undefined);
    }
  });

  // Back from a room, when it was a page of its own: nobody has to open the
  // padlock twice.
  function enterAgain(user) {
    access.forEach((element) => { element.inert = true; });
    successTitle.textContent = `Hola, ${user}`;
    success.style.setProperty('--letters', successTitle.textContent.length);
    success.hidden = false;
    film.arrive();
    success.focus({ preventScroll: true });
  }
  const guest = location.hash === INSIDE && remembered();
  if (guest) enterAgain(guest);
  // The server has the last word: too long after the last time, it asks again.
  const isOut = ({ name, hasServer }) => hasServer && !name;
  session().then((who) => {
    if (!guest || !isOut(who)) return;
    history.replaceState(history.state, '', location.pathname);
    reset();
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:wake'));
  }, () => {});

  // Back to a blank form for the next visit
  function reset() {
    entry += 1;
    entering = false;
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

  // Leaving halfway through the animation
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

const resetForm = setupForm();
setupRooms({
  links: document.querySelectorAll('[data-room]'),
  screen: document.getElementById('gate-success'),
  film,
  lobby,
  inside: INSIDE,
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
