import { findWelcome, plainClick } from './heart-return.js';

// The letter opens over this page, in a frame, and not in its place. A page
// that has just loaded stays silent until somebody taps it: staying here, the
// song goes on by itself as soon as the film is back.
//
// The address changes all the same: the Back button closes the letter, and a
// reload opens it on its own.
//
// From the lobby, the envelope that is going around the heart grows until it is
// the one of the letter, which appears exactly over it.

// What the letter may take to be ready before it is shown as it is
const PATIENCE = 6000;

export function setupLetter({ links, screen, film, lobby, inside }) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Whoever has the address of the window
  const owner = findWelcome() ?? window;
  const home = location.pathname;
  let frame;
  let opener;
  let title = '';
  let leaving = false;

  // The browser asks for the icon again when the address changes.
  if (owner === window) document.querySelector('link[rel="icon"]').href = new URL('../favicon.ico', location.href).href;

  const fade = (element, opacity) => element.animate({ opacity }, {
    duration: reducedMotion.matches ? 120 : 320, easing: 'ease-out', fill: 'both',
  }).finished;

  async function open(address, link) {
    if (frame) return;
    const mine = document.createElement('iframe');
    frame = mine;
    opener = link;
    title = owner.document.title;
    leaving = false;
    screen.inert = true;
    mine.className = 'letter-frame';
    mine.title = 'Tu carta';
    mine.addEventListener('load', () => {
      if (frame !== mine || !mine.src) return;
      owner.document.title = mine.contentDocument.title;
      mine.focus({ preventScroll: true });
    });
    // Loading the 3D would freeze whatever is moving, so it comes after.
    if (link.closest('.beyond') && await lobby.enter('carta')) {
      if (frame !== mine) return;
      film.cover(true);
      mine.dataset.grown = '';
      mine.style.opacity = 0;
      const ready = new Promise((resolve) => {
        window.addEventListener('letter:ready', resolve, { once: true });
        setTimeout(resolve, PATIENCE);
      });
      mine.src = address;
      document.body.append(mine);
      await ready;
      if (frame !== mine) return;
      await fade(mine, [0, 1]);
    } else {
      if (frame !== mine) return;
      film.cover(true);
      document.body.append(mine);
      await fade(mine, [0, 1]);
      if (frame === mine) mine.src = address;
    }
    // From here on nothing under it has to be painted.
    if (frame === mine) screen.dataset.covered = '';
  }

  function close() {
    if (!frame) return;
    const old = frame;
    frame = undefined;
    owner.document.title = title;
    delete screen.dataset.covered;
    screen.inert = false;
    // Unless this page is on its way out as well
    if (owner.location.pathname === home) {
      film.cover(false);
      opener.focus({ preventScroll: true });
    }
    old.inert = true;
    // Before it was even there
    if (!old.isConnected) lobby.leave();
    else {
      old.getAnimations().forEach((animation) => animation.commitStyles());
      fade(old, [Number(getComputedStyle(old).opacity), 0]).then(() => {
        old.remove();
        lobby.leave();
      });
    }
  }

  links.forEach((link) => link.addEventListener('click', (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (frame) return;
    const address = link.href;
    open(address, link);
    if (owner === window) history.replaceState(history.state, '', inside);
    owner.history.pushState({ ...owner.history.state, letter: true }, '', address);
  }));

  // "Volver", from the letter
  window.addEventListener('letter:leave', () => {
    if (leaving) return;
    leaving = true;
    if (owner.history.state?.letter) owner.history.back();
    else close();
  });

  owner.addEventListener('popstate', (event) => {
    if (!event.state?.letter) close();
    else if (screen.hidden) owner.location.reload();
    else open(owner.location.href, links[0]);
  });
}
