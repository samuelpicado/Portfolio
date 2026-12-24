import { findWelcome, plainClick } from './heart-return.js';

// The letter and the album open over this page, in a frame, and not in its
// place. A page that has just loaded stays silent until somebody taps it:
// staying here, the song goes on by itself as soon as the film is back.
//
// The address changes all the same: the Back button closes the room, and a
// reload opens it on its own.
//
// From the lobby, the thing that is going around the heart grows until it is
// the one of its room, which appears exactly over it.

// What a room may take to be ready before it is shown as it is, and to put its
// things away before it leaves
const PATIENCE = 6000;
const TIDYING = 1100;

export function setupRooms({ links, screen, film, lobby, inside }) {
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
  const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

  async function open(link) {
    if (frame) return;
    const mine = document.createElement('iframe');
    frame = mine;
    opener = link;
    title = owner.document.title;
    leaving = false;
    screen.inert = true;
    mine.className = 'room-frame';
    mine.title = link.textContent;
    mine.addEventListener('load', () => {
      if (frame !== mine || !mine.src) return;
      owner.document.title = mine.contentDocument.title;
      mine.focus({ preventScroll: true });
    });
    // Loading the 3D would freeze whatever is moving, so it comes after.
    if (link.closest('.beyond') && await lobby.enter(link.dataset.room)) {
      if (frame !== mine) return;
      film.cover(true);
      mine.dataset.grown = '';
      mine.style.opacity = 0;
      const ready = Promise.race([
        new Promise((resolve) => { window.addEventListener('room:ready', resolve, { once: true }); }), wait(PATIENCE),
      ]);
      mine.src = link.href;
      document.body.append(mine);
      await ready;
      if (frame !== mine) return;
      await fade(mine, [0, 1]);
    } else {
      if (frame !== mine) return;
      film.cover(true);
      document.body.append(mine);
      await fade(mine, [0, 1]);
      if (frame === mine) mine.src = link.href;
    }
    if (frame !== mine) return;
    // From here on nothing under it has to be painted.
    screen.dataset.covered = '';
    mine.contentWindow?.dispatchEvent(new Event('room:shown'));
  }

  async function close() {
    if (!frame) return;
    const old = frame;
    frame = undefined;
    owner.document.title = title;
    old.inert = true;
    // Unless this page is on its way out as well
    const stays = owner.location.pathname === home;
    // The album closes its covers before it goes back to the lobby.
    if (stays && 'grown' in old.dataset) await Promise.race([old.contentWindow?.tidyRoom?.(), wait(TIDYING)]);
    if (!frame) {
      delete screen.dataset.covered;
      screen.inert = false;
      if (stays) {
        film.cover(false);
        opener.focus({ preventScroll: true });
      }
    }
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

  // Whole addresses: a relative one would mean something else once the address of
  // this page is the one of a room.
  links.forEach((link) => { link.href = link.href; });

  links.forEach((link) => link.addEventListener('click', (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (frame) return;
    open(link);
    if (owner === window) history.replaceState(history.state, '', inside);
    owner.history.pushState({ ...owner.history.state, room: true }, '', link.href);
  }));

  // "Volver", from the room
  window.addEventListener('room:leave', () => {
    if (leaving) return;
    leaving = true;
    if (owner.history.state?.room) owner.history.back();
    else close();
  });

  owner.addEventListener('popstate', (event) => {
    if (!event.state?.room) close();
    else if (screen.hidden) owner.location.reload();
    else open([...links].find((link) => link.href === owner.location.href.replace(/#.*/, '')) ?? links[0]);
  });
}
