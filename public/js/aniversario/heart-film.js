import { paintDepth } from './heart-depth.js';
import { createSong } from './heart-song.js';
import { fileOf, isInside } from './server.js';

// The screen the heart leads to: our film over and over, with its song. It
// lives in the same page as the padlock, so there is nothing to load when it
// appears, and it only appears once its first frame is ready.
//
// Under it there is another screen, the lobby, that slides over the film. The
// browser moves each layer at its own speed; the song fades away with the
// picture.
//
// The files are private: they are not in the repository, and once published they
// only come after opening the padlock. Without them the greeting stays, with its
// links.

// Time to read the greeting, and what it takes to turn into the film
const GREETING = 1300;
const FADE = 950;
const SOON = 700;
const IDLE = 2800;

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
  const portrait = matchMedia('(orientation: portrait)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timelines = CSS.supports('animation-timeline', 'scroll()');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const farewell = copy.textContent;
  const pageColor = themeColor?.content;
  const song = createSong();
  const versions = {};

  let files;
  let current;
  // 'off', 'due' while the greeting is on, 'on'
  let stage = 'off';
  let paused = false;
  // Somewhere else, with this page still open underneath
  let away = false;
  // How many screens down, and whether anything of the film is left in sight
  let place = 0;
  let height = 1;
  let inSight = true;
  let turn = 0;
  let idle = 0;
  let animations = [];

  async function read(name) {
    const address = await fileOf(name);
    const response = address && await fetch(address);
    if (!response?.ok) throw new Error(`Sin ${name}`);
    return response;
  }

  // The whole file goes to memory first: it can then start again as many times
  // as needed without asking the server for anything.
  function version(name) {
    versions[name] ??= (async () => {
      const response = await read(files[name]);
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
      const seen = Promise.race([once(video, 'loadeddata'), wait(2500)]);
      const broken = once(video, 'error').then(() => { throw new Error('Video dañado'); });
      video.src = URL.createObjectURL(await response.blob());
      frame.append(video);
      film.prepend(frame);
      // iPhones do not paint a video that has never been played.
      video.play().then(() => { if (current?.video !== video) video.pause(); }).catch(() => {});
      await Promise.race([seen, broken]);
      return { frame, video };
    })();
    // Try again next time
    versions[name].catch(() => { delete versions[name]; });
    return versions[name];
  }

  const wanted = () => (portrait.matches ? 'movil' : 'pc');

  let loading;
  function load() {
    loading ??= (async () => {
      files = await (await read('datos.json')).json();
      // The film can do without its song, but not the other way round.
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

  // While the form is being filled in and nothing moves
  let painted = false;
  function prepare() {
    song.prepare();
    if (!painted) paintDepth(screen.querySelector('.depth'));
    painted = true;
    // The lobby can only be reached through the film. Until the padlock opens there
    // is no film to wait for, and building it later would shake what is moving.
    isInside().then((isIn) => { if (!isIn) lobby.prepare(); });
    load().then(lobby.prepare).catch(() => {});
  }

  // Call it from the tap or the key press that sends the form.
  function wake() {
    song.wake();
  }

  // The words of the greeting make room for what is coming.
  function expect() {
    stage = 'due';
    away = false;
    screen.dataset.film = 'soon';
    view.hidden = false;
    load().then(({ frame }) => { if (stage === 'due') frame.dataset.shown = ''; }).catch(() => {});
  }

  // Straight to the screen under the film, which gets ready meanwhile.
  async function arrive() {
    turn += 1;
    const mine = turn;
    stage = 'on';
    away = false;
    paused = reducedMotion.matches;
    label(playButton, paused, ['Pausar', 'Reproducir']);
    if (!painted) paintDepth(screen.querySelector('.depth'));
    painted = true;
    lobby.prepare();
    screen.dataset.film = 'on';
    view.hidden = false;
    [film, ...words].forEach((element) => {
      animations.push(element.animate({ opacity: [element === film ? 1 : 0, element === film ? 1 : 0] }, { duration: 1, fill: 'both' }));
    });
    height = view.clientHeight;
    view.scrollTop = view.scrollHeight;
    follow();
    // There has been no tap on this page yet. Some browsers remember the ones of
    // the page before; on the others the song waits for the first one.
    song.prepare();
    const listen = new AbortController();
    const first = () => {
      listen.abort();
      song.wake();
      play(0.8);
    };
    ['pointerup', 'keydown'].forEach((name) => screen.addEventListener(name, first, { signal: listen.signal }));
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
    if (stage === 'on' && !paused && !('below' in screen.dataset)) idle = setTimeout(() => { screen.dataset.idle = ''; }, IDLE);
  }

  function label(button, on, [first, second]) {
    button.setAttribute('aria-label', on ? second : first);
    button.toggleAttribute('data-on', on);
  }

  async function play(fade) {
    if (paused || away || !inSight || stage !== 'on' || !current || document.hidden) return;
    const { video } = current;
    try {
      const started = video.play();
      song.play(fade);
      await started;
    } catch (error) {
      // Phones saving battery wait for a tap. A pause on the way is no problem.
      if (error.name === 'NotAllowedError') setPaused(true);
    }
  }

  function rest(fade) {
    current?.video.pause();
    song.pause(fade);
  }

  function setPaused(value) {
    paused = value;
    label(playButton, paused, ['Pausar', 'Reproducir']);
    if (paused) rest();
    else play();
    showTools();
  }

  // The song goes with the picture: it fades as the film leaves the screen, and
  // with nothing left to see both stop, to go on from there when it is back.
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

  // From the greeting to the film. Only opacity and size change, so the
  // browser moves two pictures it already has and never lays anything out.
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

    // The photos start to fall a quarter of a second into the film, so it moves
    // on just before the picture is whole.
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

  // Turning the phone round: the other version goes on from the same second.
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

  // Leaving: the last frame stays, for the tunnel to close over it.
  function leave() {
    if (stage === 'off') return;
    away = true;
    turn += 1;
    lobby.rest(true);
    clearTimeout(idle);
    animations.forEach((animation) => animation.pause());
    rest(0.35);
  }

  // Something opens over this page, or closes: the film waits where it is.
  function cover(value) {
    away = value;
    lobby.rest(value);
    if (away) rest(0.35);
    else play(0.6);
  }

  // Halfway out and back again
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

  playButton.addEventListener('click', () => {
    song.wake();
    setPaused(!paused);
  });
  soundButton.addEventListener('click', () => {
    const muted = !soundButton.hasAttribute('data-on');
    label(soundButton, muted, ['Silenciar', 'Activar sonido']);
    song.mute(muted);
    showTools();
  });
  moreButton.addEventListener('click', () => {
    view.focus({ preventScroll: true });
    view.scrollTo({ top: view.scrollHeight, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });
  view.addEventListener('scroll', follow, { passive: true });
  // The buttons float over the page: the wheel has to reach it through them.
  screen.querySelector('.film-tools').addEventListener('wheel', (event) => {
    if (stage === 'on') view.scrollBy(0, event.deltaY * (event.deltaMode ? 32 : 1));
  }, { passive: true });
  // The same place in the new size
  window.addEventListener('resize', () => {
    if (stage !== 'on') return;
    height = view.clientHeight || height;
    // All the way down it is a bit more than one screen.
    view.scrollTop = place >= 1 ? view.scrollHeight : place * height;
    follow();
  });
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach((name) => {
    screen.addEventListener(name, showTools, { passive: true });
  });
  portrait.addEventListener('change', swap);
  document.addEventListener('visibilitychange', () => {
    if (stage !== 'on') return;
    if (document.hidden) rest(0.05);
    else play();
  });

  return { prepare, wake, expect, arrive, roll, cover, leave, resume, reset };
}
