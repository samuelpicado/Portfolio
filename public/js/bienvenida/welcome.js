import { heartFlightDark, heartFlightDuration, heartFlightReturn, playHeartFlight } from '../corazon/heart-flight.js';
import { createHeartSound } from '../corazon/heart-sound.js';
import { mountHeartTunnel } from '../corazon/heart-tunnel.js';
import { mountHeartPortal } from '../corazon/welcome-heart.js';
import { playWelcomeFlight } from './welcome-flight.js';
import { loadWelcomeSound, playWelcomeSound } from './welcome-sound.js';
import { mountWelcomeTunnel } from './welcome-tunnel.js';

// State of the small heart when the visitor comes back through the tunnel.
function takeHeartReturn() {
  try {
    const saved = sessionStorage.getItem('heart-return');
    sessionStorage.removeItem('heart-return');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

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
  const destination = dialog.querySelector('.welcome-destination');
  const destinationFrame = dialog.querySelector('.welcome-destination-frame');
  const { title } = document;
  // The address changes while the access page is open, and relative paths would
  // change with it.
  const welcomeURL = new URL('./', location.href).href;
  const accessURL = new URL(destinationFrame?.dataset.src || 'aniversario/', welcomeURL).href;
  document.querySelector('link[rel="icon"]').href = new URL('favicon.ico', welcomeURL).href;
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
  const heartSound = createHeartSound();
  let turnBack;
  let arrived = false;
  let frameReady = false;
  let waiting;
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
    if (!portal || closing || document.hidden || signal.aborted || dialog.hasAttribute('data-heart-dark')) return;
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
      destinationFrame.src = accessURL;
    }
  }

  // Offsets ignore the hover and press scale, so the tunnel stays aligned.
  function heartDoor() {
    const size = heart.offsetWidth;
    return {
      x: heart.offsetLeft + size / 2,
      y: heart.offsetTop + heart.offsetHeight * .515,
      rx: size * .325,
      ry: size * .325,
    };
  }

  // Leaves the welcome as it was before the flight.
  function settleHeartFlight(focusHeart = true) {
    heartFlight?.abort();
    heartFlight = null;
    delete dialog.dataset.heartFlight;
    delete dialog.dataset.heartDark;
    delete dialog.dataset.heartLanding;
    heartTunnel?.clear();
    heartPortal?.resume();
    // A trip started with the Forward button may have been called off.
    if (history.state?.heartAccess) history.replaceState(null, '', welcomeURL);
    if (closing || signal.aborted) return;
    updateIdle();
    if (focusHeart) heart.focus({ preventScroll: true });
  }

  // The access page is already loaded in the frame, so opening it is a matter
  // of handing it the controls. Nothing navigates and nothing loads again.
  function openAccess(newEntry) {
    arrived = true;
    dialog.dataset.access = '';
    heartTunnel?.clear();
    destination.removeAttribute('aria-hidden');
    destinationFrame.inert = false;
    destinationFrame.removeAttribute('tabindex');
    dialog.removeAttribute('aria-labelledby');
    dialog.setAttribute('aria-label', destinationFrame.title);
    document.title = destinationFrame.contentDocument.title;
    if (newEntry) history.pushState({ heartAccess: true }, '', accessURL);
    destinationFrame.contentWindow.dispatchEvent(new Event('access:open'));
    destinationFrame.focus({ preventScroll: true });
  }

  function shutAccess() {
    arrived = false;
    destinationFrame.contentWindow.dispatchEvent(new Event('access:rest'));
    destination.setAttribute('aria-hidden', 'true');
    destinationFrame.inert = true;
    destinationFrame.tabIndex = -1;
    dialog.removeAttribute('aria-label');
    dialog.setAttribute('aria-labelledby', 'welcome-title');
    document.title = title;
    delete dialog.dataset.access;
  }

  function leaveAccess() {
    if (!arrived) return;
    shutAccess();
    if (reducedMotion.matches) settleHeartFlight();
    else startHeartFlight({ inbound: true });
  }

  // On a slow connection the heart keeps glowing until there is somewhere to go.
  function whenFrameReady(run) {
    if (waiting) return;
    if (frameReady) {
      run();
      return;
    }
    warmDestination();
    waiting = new AbortController();
    dialog.dataset.heartWaiting = '';
    const go = () => {
      waiting?.abort();
      waiting = undefined;
      delete dialog.dataset.heartWaiting;
      if (frameReady) run();
      else location.assign(accessURL);
    };
    const limit = setTimeout(go, 8000);
    waiting.signal.addEventListener('abort', () => clearTimeout(limit), { once: true });
    window.addEventListener('access:ready', () => requestAnimationFrame(go), { once: true, signal: waiting.signal });
  }

  function startHeartFlight({ inbound = false, newEntry = true } = {}) {
    if (closing || heartFlight || signal.aborted) return;
    heartPortal?.pause();
    heartTunnel?.resize();
    delete dialog.dataset.heartLanding;
    dialog.dataset.heartFlight = '';
    if (inbound) heartSound.play('back', heartFlightReturn());
    else heartSound.play('tunnel', heartFlightDuration);
    heartFlight = new AbortController();
    const flight = playHeartFlight({
      host: dialog,
      tunnel: heartTunnel,
      origin: heartDoor,
      signal: heartFlight.signal,
      inbound,
      onFrame(time) {
        const dark = time >= heartFlightDark;
        if (dark === dialog.hasAttribute('data-heart-dark')) return;
        dialog.toggleAttribute('data-heart-dark', dark);
        // The word is back in view while the black fades out.
        if (dark) cancelAnimationFrame(idleFrame);
        else updateIdle();
      },
      onTurn(length) {
        heartSound.hush();
        heartSound.play('back', length);
      },
      onLanding() {
        heartSound.play('landing');
        heartPortal?.resume();
        dialog.dataset.heartLanding = '';
      },
      onArrive() {
        heartFlight = null;
        openAccess(newEntry);
      },
      onHome() {
        settleHeartFlight();
        destinationFrame.contentWindow?.dispatchEvent(new Event('access:reset'));
      },
    });
    turnBack = flight.turnBack;
  }

  function openHeartDestination() {
    if (closing || heartFlight || arrived) return;
    if (reducedMotion.matches || !canReveal || !heartTunnel) {
      location.assign(accessURL);
      return;
    }
    heartSound.wake();
    whenFrameReady(() => startHeartFlight());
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
    delete dialog.dataset.heartDark;
    delete dialog.dataset.heartLanding;
    delete dialog.dataset.returned;
    delete dialog.dataset.heartWaiting;
    dialog.close();
    delete document.documentElement.dataset.welcomeOpen;
    delete dialog.dataset.lit;
    if (focusHome) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      home.focus({ preventScroll: true });
    }
  }

  function enterPortfolio() {
    if (closing || heartFlight || arrived || waiting) return;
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
  heart?.addEventListener('pointerdown', () => {
    if (!reducedMotion.matches) heartSound.prepare();
  }, { signal });
  heart?.addEventListener('click', openHeartDestination, { signal });
  // On the document: the heart loses the focus when the tunnel hides it.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (heartFlight) {
      event.preventDefault();
      turnBack();
    } else if (closing) {
      event.preventDefault();
      close(true);
    }
  }, { signal });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (heartFlight) turnBack();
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
    else if (heartFlight && document.hidden) settleHeartFlight(false);
    else updateIdle();
  }, { signal });
  reducedMotion.addEventListener('change', () => {
    if (closing && reducedMotion.matches) close(true);
    else if (heartFlight && reducedMotion.matches) {
      settleHeartFlight(false);
      location.assign(accessURL);
    } else updateIdle();
  }, { signal });
  window.addEventListener('access:ready', () => { frameReady = true; }, { signal });
  // "Volver" and the Back button take the same way home.
  window.addEventListener('access:leave', () => {
    if (!arrived) return;
    if (history.state?.heartAccess) history.back();
    else leaveAccess();
  }, { signal });
  window.addEventListener('access:portfolio', () => {
    if (!arrived) return;
    shutAccess();
    history.replaceState(null, '', `${welcomeURL}#inicio`);
    close(true);
  }, { signal });
  window.addEventListener('popstate', event => {
    if (arrived) {
      if (!event.state?.heartAccess) leaveAccess();
    } else if (heartFlight && !event.state?.heartAccess) {
      turnBack();
    } else if (event.state?.heartAccess && !heartFlight && !closing) {
      if (reducedMotion.matches || !heartTunnel) location.reload();
      else whenFrameReady(() => startHeartFlight({ newEntry: false }));
    }
  }, { signal });

  const heartReturn = takeHeartReturn();
  dialog.dataset.loading = '';
  if (heartReturn) dialog.dataset.returned = '';
  dialog.showModal();
  document.documentElement.dataset.welcomeOpen = '';
  tunnel = mountWelcomeTunnel(dialog.querySelector('.welcome-tunnel'));
  if (heart && heartCanvas && heartTunnelCanvas) {
    heartPortal = mountHeartPortal(heartCanvas, heartReturn);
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

// Going forward to the access page once the welcome is closed.
window.addEventListener('popstate', event => {
  if (event.state?.heartAccess && !document.documentElement.hasAttribute('data-welcome-open')) location.reload();
});

// Lifted in the same task that opens the dialog, so the home page never paints.
delete document.documentElement.dataset.welcomePending;
setupWelcome();
