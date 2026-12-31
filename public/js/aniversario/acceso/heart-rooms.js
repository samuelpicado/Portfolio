import { findWelcome, plainClick } from './heart-return.js';
import { askAhead } from '../comun/server.js';

const PATIENCE = 6000;
const TIDYING = 1100;
const SETTLING = 1400;
const MUSICAL = 'juegos';

export function setupRooms({ links, screen, film, lobby, inside }) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const owner = findWelcome() ?? window;
  const home = location.pathname;
  let frame;
  let opener;
  let title = '';
  let leaving = false;

  if (owner === window) document.querySelector('link[rel="icon"]').href = new URL('../favicon.ico', location.href).href;

  const fade = (element, opacity) => element.animate({ opacity }, {
    duration: reducedMotion.matches ? 120 : 320, easing: 'ease-out', fill: 'both',
  }).finished;
  const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

  const enter = async (link, room) => {
    new Worker(new URL('./room-ahead.js', import.meta.url)).postMessage(link.href);
    const asked = askAhead();
    const hasGrown = await lobby.enter(link.dataset.room);
    room.asked = asked;
    return hasGrown;
  };

  function lendVoice({ dataset }) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (dataset.room !== MUSICAL || !AudioContext) return undefined;
    try {
      const voice = new AudioContext({ latencyHint: 'playback' });
      voice.resume().catch(() => {});
      return voice;
    } catch {
      return undefined;
    }
  }

  const readiness = () => Promise.race([
    new Promise((resolve) => { window.addEventListener('room:ready', resolve, { once: true }); }), wait(PATIENCE),
  ]);

  async function open(link, { direct, address = link.href } = {}) {
    if (frame) return;
    const mine = document.createElement('iframe');
    frame = mine;
    opener = link;
    title = owner.document.title;
    leaving = false;
    screen.inert = true;
    mine.className = 'room-frame';
    mine.title = link.textContent;
    mine.voice = lendVoice(link);
    mine.addEventListener('load', () => {
      if (frame !== mine || !mine.src) return;
      owner.document.title = mine.contentDocument.title;
      film.heed(mine.contentWindow);
      mine.focus({ preventScroll: true });
    });
    if (direct) {
      film.cover(true);
      mine.src = direct;
      document.body.append(mine);
    } else if (link.closest('.beyond') && await enter(link, mine)) {
      if (frame !== mine) return;
      film.cover(true);
      mine.dataset.grown = '';
      mine.style.opacity = 0;
      const ready = readiness();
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
    if (frame !== mine) return;
    screen.dataset.covered = '';
    mine.contentWindow?.dispatchEvent(new Event('room:shown'));
  }

  async function close() {
    if (!frame) return;
    const old = frame;
    frame = undefined;
    owner.document.title = title;
    old.inert = true;
    old.contentWindow?.dispatchEvent(new Event('room:rest'));
    const takeVoice = () => old.voice?.close().catch(() => {});
    const stays = owner.location.pathname === home;
    if (stays && 'grown' in old.dataset) await Promise.race([old.contentWindow?.tidyRoom?.(), wait(TIDYING)]);
    if (!frame) {
      delete screen.dataset.covered;
      screen.inert = false;
      if (stays) {
        film.cover(false);
        opener.focus({ preventScroll: true });
      }
    }
    if (!old.isConnected) {
      lobby.leave();
      takeVoice();
    } else {
      old.getAnimations().forEach((animation) => animation.commitStyles());
      fade(old, [Number(getComputedStyle(old).opacity), 0]).then(async () => {
        lobby.leave();
        old.style.visibility = 'hidden';
        await Promise.allSettled([old.contentWindow?.keeping]);
        old.remove();
        takeVoice();
      });
    }
  }

  links.forEach((link) => { link.href = link.href; });

  links.forEach((link) => link.addEventListener('click', (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    if (frame) return;
    open(link);
    if (owner === window) history.replaceState(history.state, '', inside);
    owner.history.pushState({ ...owner.history.state, room: true }, '', link.href);
  }));

  window.addEventListener('room:leave', () => {
    film.touched({});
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

  return {
    async visit(name, trial) {
      const link = [...links].find(({ dataset }) => dataset.room === name);
      const address = `${link.href}#${trial}`;
      if (frame && opener === link && frame.contentDocument?.readyState === 'complete') {
        frame.contentWindow.dispatchEvent(new CustomEvent('room:visit', { detail: trial }));
        return;
      }
      if (frame) {
        owner.history.replaceState(owner.history.state, '', address);
        await close();
      } else {
        if (owner === window) history.replaceState(history.state, '', inside);
        owner.history.pushState({ ...owner.history.state, room: true }, '', address);
      }
      open(link, { address });
    },

    begin(name, trial) {
      const link = [...links].find(({ dataset }) => dataset.room === name);
      history.replaceState(null, '', inside);
      if (!link) return undefined;
      const address = trial ? `${link.href}#${trial}` : link.href;
      history.pushState({ room: true }, '', address);
      const ready = Promise.race([
        readiness().then(() => wait(SETTLING)),
        new Promise((resolve) => { window.addEventListener('popstate', resolve, { once: true }); }),
      ]);
      open(link, { direct: address });
      return ready;
    },
  };
}
