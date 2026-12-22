import { mountHeartLock } from './heart-lock.js';
import { setupHeartReturn, setupInsideWelcome } from './heart-return.js';
import { requestTilt, tiltNeedsPermission } from './heart-tilt.js';

// Entrada lúdica del lado del cliente, sin backend.
// Define { username: '...', password: '...' } para exigir credenciales concretas.
// Con null se acepta cualquier usuario de 2+ caracteres y contraseña de 4+.
const ACCESS = null;

function setupLock() {
  const host = document.querySelector('.lock-visual');
  const canvas = host?.querySelector('.lock-canvas');
  if (!host || !canvas) return undefined;

  let lock = null;
  try {
    lock = mountHeartLock(canvas, host);
  } catch {
    lock = null;
  }

  if (!lock) {
    host.classList.add('is-fallback');
    return undefined;
  }

  return lock.ready.then(() => {
    if (!host.classList.contains('is-fallback')) host.classList.add('has-3d');
  });
}

// iPhone and iPad: the padlock can only follow the phone after a tap here.
function setupMotionAsk() {
  const ask = document.querySelector('.motion-ask');
  if (!ask || !tiltNeedsPermission || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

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

  const intro = document.getElementById('login-intro');
  const success = document.getElementById('gate-success');
  const successTitle = document.getElementById('success-title');
  const error = document.getElementById('form-error');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const reveal = form.querySelector('.reveal');

  function clearError() {
    error.hidden = true;
    error.textContent = '';
    username.removeAttribute('aria-invalid');
    password.removeAttribute('aria-invalid');
  }

  function showError(message, field) {
    error.textContent = message;
    error.hidden = false;
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus({ preventScroll: true });
    }
  }

  function showSuccess(user) {
    clearError();
    form.hidden = true;
    if (intro) intro.hidden = true;
    successTitle.textContent = `Hola, ${user}`;
    success.hidden = false;
    success.focus({ preventScroll: true });
    document.querySelector('.lock-visual')?.dispatchEvent(
      new CustomEvent('heartlock:unlock', { bubbles: true }),
    );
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

  form.addEventListener('submit', (event) => {
    event.preventDefault();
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

    if (ACCESS && (user !== ACCESS.username || pass !== ACCESS.password)) {
      showError('Usuario o contraseña incorrectos. Inténtalo de nuevo.', password);
      return;
    }

    showSuccess(user);
  });

  // Back to a blank form for the next visit.
  return () => {
    form.reset();
    clearError();
    password.type = 'password';
    reveal?.setAttribute('aria-pressed', 'false');
    reveal?.setAttribute('aria-label', 'Mostrar contraseña');
    form.hidden = false;
    if (intro) intro.hidden = false;
    success.hidden = true;
  };
}

const resetForm = setupForm();
setupMotionAsk();
const welcomeLinks = document.querySelectorAll('.back-link, .success-link');
if (!setupInsideWelcome({
  welcomeLinks,
  portfolioLink: document.querySelector('.success-alt'),
  lock: document.querySelector('.lock-visual'),
  mountLock: setupLock,
  resetForm,
})) {
  setupLock();
  setupHeartReturn(welcomeLinks);
}
