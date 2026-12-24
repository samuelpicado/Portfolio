import { heartFlightDark, heartFlightReturn, playHeartFlight } from '../corazon/heart-flight.js';
import { mountHeartTunnel } from '../corazon/heart-tunnel.js';
import { mountHeartPortal } from '../corazon/welcome-heart.js';

export const plainClick = event => !(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

// The window of the welcome, when this page is inside it
export function findWelcome() {
  try {
    if (window.parent !== window && window.parent.document.getElementById('portfolio-welcome')) return window.parent;
  } catch { /* Framed by another site. */ }
  return undefined;
}

// Inside the welcome this page never navigates: the welcome owns the tunnel,
// so nothing has to load again on either side of it.
export function setupInsideWelcome({ welcomeLinks, portfolioLink, lock, film, mountLock, resetForm }) {
  const welcome = findWelcome();
  if (!welcome) return false;

  const tell = name => welcome.dispatchEvent(new Event(name));
  const ask = (link, name) => link?.addEventListener('click', event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    tell(name);
  });
  welcomeLinks.forEach(link => ask(link, 'access:leave'));
  ask(portfolioLink, 'access:portfolio');

  window.addEventListener('access:open', () => {
    lock?.dispatchEvent(new Event('heartlock:wake'));
    film?.resume();
  });
  window.addEventListener('access:rest', () => {
    document.activeElement?.blur();
    film?.leave();
    lock?.dispatchEvent(new Event('heartlock:rest'));
  });
  window.addEventListener('access:reset', resetForm);

  Promise.resolve(mountLock()).finally(() => {
    document.documentElement.dataset.accessReady = '';
    tell('access:ready');
  });
  return true;
}

// Way back to the welcome when this page was opened on its own: the heart
// closes over it, shrinks into the corner and stays lit there, where the
// welcome picks it up.
export function setupHeartReturn(links, sound, film) {
  const here = location.pathname;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let leave;

  function start(url) {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const stage = document.createElement('div');
    const canvas = document.createElement('canvas');
    const heart = document.createElement('div');
    const heartCanvas = document.createElement('canvas');
    stage.className = 'return-stage';
    stage.setAttribute('aria-hidden', 'true');
    canvas.className = 'return-tunnel';
    heart.className = 'return-heart';
    heart.append(heartCanvas);
    stage.append(canvas, heart);
    document.body.append(stage);

    const tunnel = mountHeartTunnel(canvas);
    let portal;
    let gone = false;

    function reset() {
      lifetime.abort();
      portal?.dispose();
      stage.remove();
      leave = undefined;
      document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:wake'));
      film?.resume();
    }

    function go() {
      if (gone) return;
      gone = true;
      try {
        sessionStorage.setItem('heart-return', JSON.stringify(portal?.state() ?? {}));
      } catch { /* The welcome then lights its heart from the start. */ }
      location.assign(url);
    }

    leave = { reset, go };
    document.querySelector('.lock-visual')?.dispatchEvent(new Event('heartlock:rest'));
    addEventListener('resize', () => tunnel.resize(), { signal });
    film?.leave();
    sound.hush();
    sound.play('back', heartFlightReturn());
    playHeartFlight({
      host: stage,
      tunnel,
      signal,
      inbound: true,
      home: heartFlightDark,
      origin: () => ({
        x: heart.offsetLeft + heart.offsetWidth / 2,
        y: heart.offsetTop + heart.offsetHeight * .515,
        rx: heart.offsetWidth * .325,
        ry: heart.offsetWidth * .325,
      }),
      onLanding() {
        sound.play('landing');
        portal = mountHeartPortal(heartCanvas, { elapsed: 2 });
        heart.dataset.lit = '';
      },
      // Let the small heart finish lighting up before changing page.
      onHome() {
        sound.hush(.18);
        const wait = setTimeout(go, 180);
        signal.addEventListener('abort', () => clearTimeout(wait), { once: true });
      },
    });
  }

  links.forEach(link => link.addEventListener('click', event => {
    if (!plainClick(event)) return;
    if (leave) {
      event.preventDefault();
      return;
    }
    if (reducedMotion.matches) return;
    event.preventDefault();
    start(link.href);
  }));

  // After a reload the Back button may only change the address.
  window.addEventListener('popstate', event => {
    if (location.pathname === here || leave || event.state?.letter) return;
    if (reducedMotion.matches) location.reload();
    else start(location.href);
  });
  document.addEventListener('visibilitychange', () => {
    // Animation frames stop in a hidden tab, so finish the trip directly.
    if (document.hidden && leave) leave.go();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) leave?.reset();
  });
}
