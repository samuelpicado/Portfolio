import { findWelcome, plainClick } from './heart-return.js';

// The letter opens over this page, in a frame, and not in its place. A page
// that has just loaded stays silent until somebody taps it: staying here, the
// song goes on by itself as soon as the film is back.
//
// The address changes all the same: the Back button closes the letter, and a
// reload opens it on its own.

export function setupLetter({ links, screen, film, inside }) {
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

  function open(address, link) {
    if (frame) return;
    const mine = document.createElement('iframe');
    frame = mine;
    opener = link;
    title = owner.document.title;
    leaving = false;
    film.cover(true);
    screen.inert = true;
    mine.className = 'letter-frame';
    mine.title = 'Tu carta';
    mine.addEventListener('load', () => {
      if (frame !== mine || !mine.src) return;
      owner.document.title = mine.contentDocument.title;
      mine.focus({ preventScroll: true });
    });
    document.body.append(mine);
    // Loading the 3D would freeze the fade, so it comes after. From then on
    // nothing under it has to be painted.
    fade(mine, [0, 1]).then(() => {
      if (frame !== mine) return;
      screen.dataset.covered = '';
      mine.src = address;
    });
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
    fade(old, [1, 0]).then(() => old.remove());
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
