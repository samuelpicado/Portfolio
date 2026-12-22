import { playHeartFlight } from './heart-flight.js';
import { mountHeartTunnel } from './heart-tunnel.js';
import { mountHeartPortal } from './welcome-heart.js';
import { playWelcomeFlight } from './welcome-flight.js';
import { loadWelcomeSound, playWelcomeSound } from './welcome-sound.js';
import { mountWelcomeTunnel } from './welcome-tunnel.js';

function setupWelcome() {
  // A shared link to a section or case should open its destination directly.
  if (location.hash) return;

  const dialog = document.getElementById('portfolio-welcome');
  if (typeof dialog?.showModal !== 'function' || typeof ResizeObserver !== 'function') return;
  const enter = dialog.querySelector('#welcome-enter');
  const letter = dialog.querySelector('.welcome-letter-o');
  const home = document.getElementById('inicio');
  const canvas = dialog.querySelector('.welcome-light');
  const heart = dialog.querySelector('.welcome-heart');
  const heartCanvas = heart?.querySelector('canvas');
  const heartTunnelCanvas = dialog.querySelector('.welcome-heart-tunnel');
  const destinationFrame = dialog.querySelector('.welcome-destination-frame');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const aperture = 'radial-gradient(transparent, black)';
  const canReveal = CSS.supports('mask-image', aperture) || CSS.supports('-webkit-mask-image', aperture);
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const recordingBytes = !canReveal || reducedMotion.matches ? undefined : loadWelcomeSound(signal);
  let portal;
  let tunnel;
  let heartPortal;
  let heartTunnel;
  let heartFlight;
  let release;
  let closing = false;
  let lightReveal = 0;
  let fallbackStart;
  let idleFrame = 0;
  let idleStart = performance.now();
  let lastIdle = 0;

  function getDoor() {
    if (portal?.target) return portal.target;
    const glyph = letter.getBoundingClientRect();
    const bounds = dialog.getBoundingClientRect();
    return {
      x: glyph.left - bounds.left + glyph.width / 2,
      y: glyph.top - bounds.top + glyph.height / 2,
      rx: glyph.width * .29,
      ry: glyph.height * .24,
    };
  }

  function updateGeometry() {
    portal?.resize();
    tunnel?.resize();
    heartPortal?.resize();
    heartTunnel?.resize();
    const door = getDoor();
    if (door.rx > 0 && door.ry > 0) {
      dialog.style.setProperty('--welcome-portal-x', `${door.x}px`);
      dialog.style.setProperty('--welcome-portal-y', `${door.y}px`);
      dialog.style.setProperty('--welcome-portal-width', `${door.rx * 2}px`);
      dialog.style.setProperty('--welcome-portal-height', `${door.ry * 2}px`);
      dialog.dataset.portal = '';
    }
    if (reducedMotion.matches && !closing) drawPortal(0);
  }

  function drawPortal(time, options) {
    if (!portal) return;
    const fallback = !dialog.hasAttribute('data-lit') && !dialog.hasAttribute('data-loading');
    dialog.toggleAttribute('data-portal-text', fallback);
    const quiet = reducedMotion.matches;
    let reveal = lightReveal;
    if (fallback) {
      const now = performance.now();
      fallbackStart ??= now - 1600 * Math.sqrt(lightReveal);
      reveal = Math.min(1, (now - fallbackStart) / 1600) ** 2;
    }
    if (options?.launch && time >= options.cues[0]) reveal = 1;
    portal.draw(time, { ...options, fallback, quiet, reveal: quiet ? 1 : reveal });
  }

  function idle(now) {
    idleFrame = 0;
    if (closing || document.hidden || signal.aborted) return;
    if (now - lastIdle > 30) {
      drawPortal((now - idleStart) / 1000);
      lastIdle = now;
    }
    idleFrame = requestAnimationFrame(idle);
  }

  function updateIdle() {
    cancelAnimationFrame(idleFrame);
    if (!portal || closing || document.hidden || signal.aborted) return;
    if (reducedMotion.matches) drawPortal(0);
    else {
      idleStart = performance.now();
      idleFrame = requestAnimationFrame(idle);
    }
  }

  function releaseLight() {
    release?.();
    release = undefined;
  }

  function warmDestination() {
    if (destinationFrame && !destinationFrame.getAttribute('src')) {
      destinationFrame.src = destinationFrame.dataset.src;
    }
  }

  function heartDoor() {
    const bounds = heart.getBoundingClientRect();
    const frame = dialog.getBoundingClientRect();
    const radius = bounds.width * .325;
    return {
      x: bounds.left - frame.left + bounds.width / 2,
      y: bounds.top - frame.top + bounds.height / 2,
      rx: radius,
      ry: radius,
    };
  }

  function cancelHeartFlight() {
    if (!heartFlight) return;
    heartFlight.abort();
    heartFlight = null;
    delete dialog.dataset.heartFlight;
    heartTunnel?.clear();
    heartPortal?.resume();
    if (!closing && !signal.aborted) updateIdle();
    heart.focus({ preventScroll: true });
  }

  function startHeartFlight() {
    if (closing || heartFlight || signal.aborted) return;
    warmDestination();
    cancelAnimationFrame(idleFrame);
    heartPortal?.pause();
    heartTunnel?.resize();
    dialog.dataset.heartFlight = '';
    const controller = new AbortController();
    heartFlight = controller;
    playHeartFlight({
      dialog,
      tunnel: heartTunnel,
      origin: heartDoor(),
      startedAt: performance.now(),
      signal: controller.signal,
      finish: () => {
        heartFlight = null;
        location.assign(destinationFrame?.dataset.src || 'formulario.html');
      },
    });
  }

  function openHeartDestination() {
    if (closing || heartFlight) return;
    if (reducedMotion.matches || !canReveal) {
      location.assign('formulario.html');
      return;
    }
    startHeartFlight();
  }

  function close(focusHome = false) {
    if (signal.aborted) return;
    lifetime.abort();
    releaseLight();
    heartFlight?.abort();
    heartFlight = null;
    heartPortal?.dispose();
    heartPortal = undefined;
    heartTunnel?.clear();
    delete dialog.dataset.heartFlight;
    dialog.close();
    delete document.documentElement.dataset.welcomeOpen;
    delete dialog.dataset.lit;
    if (focusHome) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      home.focus({ preventScroll: true });
    }
  }

  function enterPortfolio() {
    if (closing) return;
    closing = true;
    if (reducedMotion.matches || !canReveal) {
      close(true);
      return;
    }
    cancelAnimationFrame(idleFrame);
    window.scrollTo({ top: 0, behavior: 'instant' });
    playWelcomeSound({
      recordingBytes: recordingBytes ?? loadWelcomeSound(signal), signal,
      startFlight(startedAt) {
        playWelcomeFlight({
          dialog, home, portal, tunnel, startedAt, drawPortal, signal,
          target: getDoor(),
          darken: releaseLight,
          finish: () => close(true),
        });
      },
    });
  }

  enter.addEventListener('click', event => {
    if (event.detail === 0) {
      enterPortfolio();
      return;
    }
    const bounds = dialog.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const door = getDoor();
    const inside = portal?.contains ? portal.contains(x, y)
      : ((x - door.x) / door.rx) ** 2 + ((y - door.y) / door.ry) ** 2 <= 1;
    if (inside) enterPortfolio();
  }, { signal });
  heart?.addEventListener('click', openHeartDestination, { signal });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (heartFlight) {
      event.preventDefault();
      cancelHeartFlight();
    } else if (closing) {
      event.preventDefault();
      close(true);
    }
  }, { signal });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (heartFlight) cancelHeartFlight();
    else if (closing) close(true);
  }, { signal });
  dialog.addEventListener('close', () => close(), { signal });
  dialog.addEventListener('pointermove', event => event.stopPropagation(), { passive: true, signal });
  canvas.addEventListener('webglcontextlost', () => {
    delete dialog.dataset.lit;
    if (!closing) drawPortal(0);
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (closing && document.hidden) close(true);
    else if (heartFlight && document.hidden) cancelHeartFlight();
    else updateIdle();
  }, { signal });
  reducedMotion.addEventListener('change', () => {
    if (closing && reducedMotion.matches) close(true);
    else if (heartFlight && reducedMotion.matches) {
      const destination = destinationFrame?.dataset.src || 'formulario.html';
      cancelHeartFlight();
      location.assign(destination);
    } else updateIdle();
  }, { signal });
  window.addEventListener('pagehide', () => close(), { once: true, signal });

  dialog.dataset.loading = '';
  dialog.showModal();
  document.documentElement.dataset.welcomeOpen = '';
  tunnel = mountWelcomeTunnel(dialog.querySelector('.welcome-tunnel'));
  if (heart && heartCanvas && heartTunnelCanvas) {
    heartPortal = mountHeartPortal(heartCanvas);
    heartTunnel = mountHeartTunnel(heartTunnelCanvas);
  }
  updateGeometry();
  const geometry = new ResizeObserver(updateGeometry);
  geometry.observe(dialog);
  signal.addEventListener('abort', () => {
    geometry.disconnect();
    cancelAnimationFrame(idleFrame);
    heartFlight?.abort();
    heartFlight = null;
  }, { once: true });
  Promise.all([document.fonts.load('500 48px Bricolage', 'WELCOME'), import('./welcome-portal.js')]).then(([, { mountWelcomePortal }]) => {
    if (signal.aborted || closing) return;
    portal = mountWelcomePortal(dialog.querySelector('.welcome-portal'));
    updateGeometry();
    updateIdle();
  }).catch(() => { /* Keep the welcome available if the font cannot be measured. */ });

  import('./welcome-light.js')
    .then(({ startWelcomeLight }) => signal.aborted ? null : startWelcomeLight(canvas, {
      signal,
      onReveal: reveal => { lightReveal = reveal; },
    }))
    .then(dispose => {
      if (!dispose) return;
      if (signal.aborted || closing) {
        dispose();
        return;
      }
      release = dispose;
      dialog.dataset.lit = '';
    })
    .catch(() => { /* A renderer failure leaves the static word. */ })
    .finally(() => {
      delete dialog.dataset.loading;
      if (closing || signal.aborted) return;
      updateGeometry();
      const warm = setTimeout(warmDestination, 900);
      signal.addEventListener('abort', () => clearTimeout(warm), { once: true });
    });
}

setupWelcome();
