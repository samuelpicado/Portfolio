import { paintDepth } from './heart-depth.js';
import { createSong } from '../comun/heart-song.js';
import { fileOf, isInside } from '../comun/server.js';

const GREETING = 1300;
const FADE = 950;
const SOON = 700;
const IDLE = 2800;
const VERSIONS = ['movil', 'pc'];
const TOUCHES = ['pointerup', 'touchend', 'click', 'keydown'];

const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const once = (target, name) => new Promise((resolve) => { target.addEventListener(name, resolve, { once: true }); });

export function createHeartFilm(screen, lobby) {
  const view = screen.querySelector('.film-view');
  const film = screen.querySelector('.film');
  const copy = screen.querySelector('.inside-copy');
  const words = screen.querySelectorAll('.inside-eyebrow, .inside-title, .inside-copy');
  const playButton = screen.querySelector('.film-play');
  const soundButton = screen.querySelector('.film-sound');
  const moreButton = screen.querySelector('.film-more');
  const hint = screen.querySelector('.film-hint');
  const portrait = matchMedia('(orientation: portrait)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timelines = CSS.supports('animation-timeline', 'scroll()');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const farewell = copy.textContent;
  const pageColor = themeColor?.content;
  const song = createSong(hush);
  const shells = {};
  const versions = {};

  let files;
  let current;
  let stage = 'off';
  let paused = false;
  let away = false;
  let place = 0;
  let height = 1;
  let inSight = true;
  let turn = 0;
  let idle = 0;
  let animations = [];
  let isAllowed = false;
  let isRefused = false;
  let isMuted = false;
  let isHushed = false;
  let heardAt = -Infinity;

  async function read(name) {
    const address = await fileOf(name);
    const response = address && await fetch(address);
    if (!response?.ok) throw new Error(`Sin ${name}`);
    return response;
  }

  function shell(name) {
    if (shells[name]) return shells[name];
    const frame = document.createElement('div');
    const video = document.createElement('video');
    frame.className = 'film-frame';
    frame.dataset.version = name;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.setAttribute('aria-label', 'Nuestro video de aniversario');
    shells[name] = { frame, video };
    return shells[name];
  }

  function version(name) {
    versions[name] ??= (async () => {
      const response = await read(files[name]);
      const { frame, video } = shell(name);
      const seen = Promise.race([once(video, 'loadeddata'), wait(2500)]);
      const broken = once(video, 'error').then(() => { throw new Error('Video dañado'); });
      video.src = URL.createObjectURL(await response.blob());
      frame.append(video);
      film.prepend(frame);
      video.play().then(() => { if (!isRolling(video)) video.pause(); }).catch(() => {});
      await Promise.race([seen, broken]);
      return { frame, video };
    })();
    versions[name].catch(() => { delete versions[name]; });
    return versions[name];
  }

  const wanted = () => (portrait.matches ? 'movil' : 'pc');

  let loading;
  function load() {
    loading ??= (async () => {
      files = await (await read('datos.json')).json();
      const [ready] = await Promise.all([
        version(wanted()),
        fileOf(files.cancion.archivo).then((address) => song.load(address, files.cancion)).catch(() => {}),
      ]);
      return ready;
    })();
    loading.catch(() => {
      loading = undefined;
      files = undefined;
      if (stage === 'due') giveUp();
    });
    return loading;
  }

  let painted = false;
  function prepare() {
    song.prepare();
    if (!painted) paintDepth(screen.querySelector('.depth'));
    painted = true;
    const loaded = load();
    loaded.then(lobby.prepare).catch(() => {});
    return isInside().then((isIn) => isIn && loaded).then(lobby.prepare);
  }

  const isRolling = (video) => video === current?.video && stage === 'on' && inSight && !paused && !away && !document.hidden;

  function allow() {
    if (isAllowed || navigator.userActivation?.isActive === false) return;
    isAllowed = true;
    VERSIONS.map(shell).forEach(({ video }) => {
      if (!video.paused) return;
      video.play().then(() => { if (!isRolling(video)) video.pause(); }, () => {});
      if (!video.src) video.pause();
    });
  }

  function wake() {
    song.wake(true);
    allow();
  }

  function touched({ target }) {
    if (stage === 'off') return;
    song.wake();
    allow();
    if (isRefused && !target?.closest?.('.film-tools')) setPaused(false);
  }

  function heed(place) {
    TOUCHES.forEach((name) => place.addEventListener(name, touched, { capture: true, passive: true }));
  }

  function expect() {
    stage = 'due';
    away = false;
    screen.dataset.film = 'soon';
    view.hidden = false;
    load().then(({ frame }) => { if (stage === 'due') frame.dataset.shown = ''; }).catch(() => {});
  }

  async function arrive(calm) {
    turn += 1;
    const mine = turn;
    stage = 'on';
    paused = reducedMotion.matches;
    label(playButton, paused, ['Pausar', 'Reproducir']);
    if (!painted) paintDepth(screen.querySelector('.depth'));
    painted = true;
    screen.dataset.film = 'on';
    view.hidden = false;
    [film, ...words].forEach((element) => {
      animations.push(element.animate({ opacity: [element === film ? 1 : 0, element === film ? 1 : 0] }, { duration: 1, fill: 'both' }));
    });
    height = view.clientHeight;
    view.scrollTop = view.scrollHeight;
    follow();
    song.prepare();
    await calm;
    if (mine !== turn) return;
    lobby.prepare();
    try {
      const ready = await load();
      if (mine !== turn) return;
      current = ready;
      current.frame.dataset.shown = '';
      if (inSight) play();
    } catch {
      if (mine === turn) giveUp();
    }
  }

  function giveUp() {
    stage = 'off';
    animations.forEach((animation) => animation.cancel());
    animations = [];
    song.rewind();
    view.hidden = true;
    copy.textContent = farewell;
    delete screen.dataset.film;
  }

  function showTools() {
    clearTimeout(idle);
    delete screen.dataset.idle;
    if (stage === 'on' && !paused && !isHushed && !('below' in screen.dataset)) idle = setTimeout(() => { screen.dataset.idle = ''; }, IDLE);
  }

  function label(button, on, [first, second]) {
    button.setAttribute('aria-label', on ? second : first);
    button.toggleAttribute('data-on', on);
  }

  const labelSound = () => label(soundButton, isMuted || isHushed, ['Silenciar', 'Activar sonido']);

  function hush(value) {
    if (value === isHushed) return;
    isHushed = value;
    if (!value) heardAt = performance.now();
    hint.textContent = value ? 'Toca para oír la canción' : '';
    labelSound();
    showTools();
  }

  async function play(fade) {
    if (paused || away || !inSight || stage !== 'on' || !current || document.hidden) return;
    const { video } = current;
    try {
      const started = video.play();
      song.play(fade);
      await started;
    } catch (error) {
      if (error.name !== 'NotAllowedError' || !isRolling(current?.video)) return;
      setPaused(true);
      isRefused = true;
    }
  }

  function rest(fade) {
    current?.video.pause();
    song.pause(fade);
  }

  function setPaused(value) {
    isRefused = false;
    paused = value;
    label(playButton, paused, ['Pausar', 'Reproducir']);
    if (paused) rest();
    else play();
    showTools();
  }

  function follow() {
    if (stage !== 'on') return;
    place = view.scrollTop / height;
    const left = height - view.scrollTop;
    const seen = left < 1.5 ? 0 : Math.min(1, left / height);
    if (!timelines) view.style.setProperty('--s', 1 - seen);
    song.approach(seen);
    lobby.follow(1 - seen);
    if (inSight !== seen > 0) {
      inSight = seen > 0;
      if (inSight) play(0.2);
      else rest(0.1);
    }
    screen.toggleAttribute('data-below', seen < 0.85);
    const color = seen < 0.1 ? pageColor : '#000000';
    if (themeColor && themeColor.content !== color) themeColor.content = color;
    showTools();
  }

  function top() {
    view.scrollTop = 0;
    place = 0;
    inSight = true;
    view.style.removeProperty('--s');
    delete screen.dataset.below;
    song.approach(1);
  }

  async function roll(greeting = GREETING) {
    if (stage !== 'due') return;
    turn += 1;
    const mine = turn;
    const off = () => mine !== turn || stage !== 'due';
    const late = wait(greeting + SOON).then(() => 'late');
    try {
      const [first] = await Promise.all([Promise.race([load(), late]), wait(greeting)]);
      if (off()) return;
      if (first === 'late') {
        copy.textContent = 'El video está cargando.';
        screen.dataset.film = 'waiting';
      }
      await load();
      current = await version(wanted());
    } catch {
      if (!off()) giveUp();
      return;
    }
    if (off()) return;

    const { frame, video } = current;
    video.pause();
    video.currentTime = 0;
    await Promise.race([once(video, 'seeked'), wait(400)]);
    if (off()) return;
    film.querySelectorAll('.film-frame').forEach((other) => other.toggleAttribute('data-shown', other === frame));
    top();
    stage = 'on';
    paused = reducedMotion.matches;
    label(playButton, paused, ['Pausar', 'Reproducir']);

    const quick = reducedMotion.matches;
    const settle = (element, frames, options) => {
      const animation = element.animate(frames, { fill: 'both', ...options });
      animations.push(animation);
      return animation;
    };
    words.forEach((word) => settle(
      word,
      quick ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-1rem)' },
      { duration: quick ? 150 : 420, easing: 'ease-in' },
    ));
    if (!quick) settle(frame, { transform: ['scale(1.07)', 'none'] }, { duration: FADE * 1.7, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    const arrival = settle(film, { opacity: [0, 1] }, {
      duration: quick ? 250 : FADE, delay: quick ? 0 : 160, easing: 'cubic-bezier(.45, 0, .3, 1)',
    });

    if (!quick) await wait(160 + FADE * 0.55);
    if (mine !== turn) return;
    play(1.6);
    await arrival.finished.catch(() => {});
    if (mine !== turn) return;
    screen.dataset.film = 'on';
    height = view.clientHeight;
    if (document.activeElement === screen) view.focus({ preventScroll: true });
    follow();
    lobby.settle();
  }

  async function swap() {
    if (stage !== 'on' || !current) return;
    const mine = turn;
    const before = current;
    const next = await version(wanted()).catch(() => undefined);
    if (!next || next === current || mine !== turn || before !== current || next !== await versions[wanted()]) return;
    next.video.currentTime = before.video.currentTime;
    await Promise.race([once(next.video, 'seeked'), wait(400)]);
    if (mine !== turn || before !== current) return;
    current = next;
    if (!paused && !away && inSight && !document.hidden) await next.video.play().catch(() => {});
    before.frame.style.zIndex = 0;
    next.frame.style.zIndex = 1;
    next.frame.dataset.shown = '';
    await next.frame.animate({ opacity: [0, 1] }, 300).finished.catch(() => {});
    if (current !== next) return;
    delete before.frame.dataset.shown;
    before.video.pause();
  }

  function leave() {
    if (stage === 'off') return;
    away = true;
    turn += 1;
    lobby.rest(true);
    clearTimeout(idle);
    animations.forEach((animation) => animation.pause());
    rest(0.35);
  }

  function cover(value) {
    away = value;
    lobby.rest(value);
    if (away) rest(0.35);
    else play(0.6);
  }

  function resume() {
    away = false;
    lobby.rest(false);
    if (stage === 'due') roll(200);
    else if (stage === 'on') {
      animations.forEach((animation) => animation.finish());
      screen.dataset.film = 'on';
      height = view.clientHeight;
      play();
      showTools();
    }
  }

  function reset() {
    turn += 1;
    clearTimeout(idle);
    animations.forEach((animation) => animation.cancel());
    animations = [];
    current?.video.pause();
    if (current) delete current.frame.dataset.shown;
    current = undefined;
    lobby.reset();
    top();
    delete screen.dataset.idle;
    if (themeColor) themeColor.content = pageColor;
    giveUp();
  }

  heed(document);
  playButton.addEventListener('click', () => setPaused(!paused));
  soundButton.addEventListener('click', () => {
    if (isHushed || performance.now() - heardAt < SOON) return;
    isMuted = !isMuted;
    labelSound();
    song.mute(isMuted);
    showTools();
  });
  moreButton.addEventListener('click', () => {
    view.focus({ preventScroll: true });
    view.scrollTo({ top: view.scrollHeight, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
  view.addEventListener('scroll', follow, { passive: true });
  screen.querySelector('.film-tools').addEventListener('wheel', (event) => {
    if (stage === 'on') view.scrollBy(0, event.deltaY * (event.deltaMode ? 32 : 1));
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (stage !== 'on') return;
    height = view.clientHeight || height;
    view.scrollTop = place >= 1 ? view.scrollHeight : place * height;
    follow();
  });
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach((name) => {
    screen.addEventListener(name, showTools, { passive: true });
  });
  portrait.addEventListener('change', swap);
  document.addEventListener('visibilitychange', () => {
    if (stage !== 'on') return;
    if (document.hidden) rest(0);
    else play();
  });

  return { prepare, wake, touched, heed, expect, arrive, roll, cover, leave, resume, reset };
}
