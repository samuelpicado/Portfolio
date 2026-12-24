import { printRatio, readDay } from './photos.js';

// A photo of the wall or of the album, in the hand: it leaves its place, grows,
// turns over by itself and has the story written on its back. It leans as it is
// looked at, and the next one can be picked too. Closing it takes it back. A
// video plays, and only turns over when somebody asks. A live photo moves once by
// itself, in silence, and again with its sound for a finger that stays on it.
//
// What is opened can be an element, or something that answers like one: its
// `photo`, its `lean`, its `offsetWidth`, its box, and `style.visibility`.

const LOOK = 1100;
const TURN = 820;
const SWIPE = 52;
const LEAN = 8;
// How long a finger stays before the photo moves again
const STAY = 280;
// The click of the touch that opened it arrives when it is already open.
const DEAF = 420;

const pause = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const STEP = (way, words, line) => `<button class="print-step" type="button" data-way="${way}" aria-label="${words}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${line}"/></svg></button>`;
const PARTS = `
  <div class="print-place">
    <div class="print-card">
      <div class="print-front">
        <img alt="">
        <button class="print-live" type="button" aria-label="Ver cómo se mueve, con sonido" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.600" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="5.800"/><circle cx="12" cy="12" r="9.600" stroke-dasharray="1.200 2.150"/></svg>
        </button>
      </div>
      <div class="print-back">
        <p class="print-stamp" aria-hidden="true"><span></span><span></span></p>
        <h3 class="print-title"></h3>
        <p class="print-when"></p>
        <p class="print-text"></p>
      </div>
    </div>
  </div>
  <div class="print-tools">
    ${STEP(-1, 'Foto anterior', 'm14.500 5.500-6.500 6.500 6.500 6.500')}
    <button class="print-turn" type="button">Ver la historia</button>
    <button class="print-close" type="button">Cerrar</button>
    <button class="print-edit" type="button" aria-label="Editar" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 19 1-4.200L15.800 5l3.200 3.200L9.200 18 5 19Zm8.600-11.800 3.200 3.200"/></svg></button>
    ${STEP(1, 'Foto siguiente', 'm9.500 5.500 6.500 6.500-6.500 6.500')}
  </div>`;

export function createPhotoView(host, { reducedMotion, sound, tilt, beside, onEdit, onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'print';
  dialog.setAttribute('aria-label', 'Una foto nuestra');
  dialog.innerHTML = PARTS;
  host.append(dialog);
  const card = dialog.querySelector('.print-card');
  const place = dialog.querySelector('.print-place');
  const picture = dialog.querySelector('.print-front img');
  const back = dialog.querySelector('.print-back');
  const [title, when, text, stamp] = ['.print-title', '.print-when', '.print-text', '.print-stamp'].map((part) => back.querySelector(part));
  const turnButton = dialog.querySelector('.print-turn');
  const closeButton = dialog.querySelector('.print-close');
  const liveButton = dialog.querySelector('.print-live');
  const editButton = dialog.querySelector('.print-edit');
  let print;
  let film;
  // How a live photo moves
  let motion;
  let turned = false;
  let waiting = 0;
  let closing = false;
  let changing = null;
  let openedAt = 0;
  let swipe;
  let frame = 0;
  let last = 0;
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };

  // Where it hangs, seen from where it is now
  function home() {
    const from = print.getBoundingClientRect();
    const to = place.getBoundingClientRect();
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    return `translate(${x}px, ${y}px) scale(${print.offsetWidth / to.width}) rotate(${print.lean}deg)`;
  }

  const angle = () => (turned ? 'rotateY(180deg)' : 'rotateY(0deg)');

  function turn(value = !turned) {
    clearTimeout(waiting);
    if (closing || changing || value === turned) return;
    const before = angle();
    turned = value;
    face();
    if (turned) {
      film?.pause();
      hush();
    } else film?.play().catch(() => {});
    sound.play('paper', 0.34, 0.5);
    const quick = reducedMotion.matches;
    card.animate(
      quick ? { transform: angle() }
        : [{ transform: before }, { transform: `scale(1.05) ${before.replace(/\d+deg/, '90deg')}`, offset: 0.46 }, { transform: angle() }],
      { duration: quick ? 0 : TURN, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'both' },
    );
    // Not on the card: its two sides would become one flat picture.
    if (quick) place.animate({ opacity: [0, 1] }, 180);
  }

  function face() {
    dialog.toggleAttribute('data-turned', turned);
    turnButton.textContent = turned ? `Ver ${film ? 'el video' : 'la foto'}` : 'Ver la historia';
    back.setAttribute('aria-hidden', String(!turned));
  }

  // -------------------------------------------------------------------------
  // It leans towards the mouse, or the way the phone does.
  // -------------------------------------------------------------------------
  function sway(time) {
    frame = 0;
    if (!dialog.open || reducedMotion.matches) return;
    const seconds = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60);
    last = time;
    const held = tilt.read(seconds);
    if (held) [lean.toX, lean.toY] = held;
    const follow = 1 - Math.exp(-seconds * 9);
    lean.x += (lean.toX - lean.x) * follow;
    lean.y += (lean.toY - lean.y) * follow;
    card.style.rotate = `${-lean.y || 0.001} ${lean.x} 0 ${(Math.hypot(lean.x, lean.y) * LEAN).toFixed(2)}deg`;
    card.style.setProperty('--gleam', lean.x.toFixed(3));
    if (held || Math.abs(lean.toX - lean.x) + Math.abs(lean.toY - lean.y) > 0.002) frame = requestAnimationFrame(sway);
  }
  function wake() {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(sway);
  }

  // -------------------------------------------------------------------------
  // What is on it
  // -------------------------------------------------------------------------
  function size({ width, height }) {
    const ratio = printRatio({ width, height });
    const tall = Math.min(window.innerHeight * 0.76 - 40, (window.innerWidth * 0.9) / ratio, 760);
    dialog.style.setProperty('--tall', `${tall}px`);
    dialog.style.setProperty('--wide', `${tall * ratio}px`);
  }

  function write({ title: name, date, place: where, text: story }) {
    title.textContent = name || '';
    const day = readDay(date);
    const written = day ? day.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    when.textContent = [written, where].filter(Boolean).join(', ');
    text.textContent = story || (canEdit() ? 'Todavía no has escrito su historia.' : '');
    text.toggleAttribute('data-empty', !story);
    const lines = [title, when, text];
    lines.forEach((line) => { line.hidden = !line.textContent; });
    const month = day?.toLocaleDateString('es', { month: 'short' }).replace('.', '');
    [stamp.firstElementChild.textContent, stamp.lastElementChild.textContent] = day
      ? [day.getDate(), `${month} ${day.getFullYear()}`] : ['3', 'años'];
    // Small enough for everything to fit
    let letter = 1.3;
    back.style.setProperty('--letter', letter);
    while (letter > 0.8 && back.scrollHeight > back.clientHeight + 1) {
      letter -= 0.05;
      back.style.setProperty('--letter', letter);
    }
    back.scrollTop = 0;
    // The postmark only goes where there is room for it.
    const top = lines.find((line) => !line.hidden)?.offsetTop ?? Infinity;
    stamp.style.visibility = top < stamp.offsetTop + stamp.offsetHeight ? 'hidden' : '';
  }

  // It has just been tapped, so the video may be heard. If the browser does not
  // agree, it plays in silence.
  function project({ video, small }) {
    film?.pause();
    film?.remove();
    film = undefined;
    if (!video) return;
    film = document.createElement('video');
    Object.assign(film, { src: video, poster: small, loop: true, playsInline: true });
    picture.after(film);
    const own = film;
    own.play().catch(() => {
      if (own !== film) return;
      own.muted = true;
      own.play().catch(() => {});
    });
  }

  // Its movement goes over the photo and leaves it as it was.
  function prepareLive({ live }) {
    motion?.pause();
    motion?.remove();
    motion = undefined;
    liveButton.hidden = !live;
    if (!live) return;
    motion = document.createElement('video');
    Object.assign(motion, { src: live, muted: true, playsInline: true, preload: 'auto', className: 'moving', disableRemotePlayback: true });
    motion.addEventListener('playing', ({ target }) => { target.dataset.on = ''; });
    picture.after(motion);
  }
  function hush() {
    if (!motion) return;
    motion.pause();
    delete motion.dataset.on;
  }
  async function moveOnce(isHeard) {
    if (!motion) return;
    const own = motion;
    own.muted = !isHeard;
    own.currentTime = 0;
    const ended = new Promise((resolve) => {
      ['ended', 'pause', 'error'].forEach((name) => own.addEventListener(name, resolve, { once: true }));
    });
    try {
      await own.play();
    } catch {
      own.muted = true;
      if (!await own.play().then(() => true, () => false)) return;
    }
    await ended;
    delete own.dataset.on;
  }

  const canEdit = () => Boolean(onEdit && !print.photo.isSample);

  function load() {
    const { photo } = print;
    turned = false;
    project(photo);
    prepareLive(photo);
    editButton.hidden = !canEdit();
    face();
    card.getAnimations().forEach((animation) => animation.cancel());
    // The small one is already here, and the big one arrives over it.
    picture.parentElement.style.backgroundImage = `url("${photo.small}")`;
    picture.removeAttribute('src');
    picture.src = photo.source;
    picture.alt = photo.title || 'Foto';
    size(photo);
    write(photo);
    print.style.visibility = 'hidden';
  }

  // It moves, and if there is something written on its back, it turns over.
  function turnLater(after) {
    const { photo } = print;
    if (film) return;
    const own = motion;
    const isWritten = Boolean(photo.title || photo.text);
    const turnSoon = (time) => { if (isWritten) waiting = setTimeout(() => turn(true), time); };
    if (!own || reducedMotion.matches) {
      turnSoon(after + LOOK);
      return;
    }
    waiting = setTimeout(async () => {
      await moveOnce(false);
      if (own === motion && !turned && !closing && !changing && !asked) turnSoon(LOOK * 0.7);
    }, after + 160);
  }

  // Asked for, it is heard too, and it stays on this side.
  let asked = false;
  function relive() {
    if (!motion || turned || closing || changing) return;
    clearTimeout(waiting);
    asked = true;
    moveOnce(true);
  }

  // -------------------------------------------------------------------------
  // From the wall, to the next one, and back
  // -------------------------------------------------------------------------
  // The first time that all of this is drawn takes a while. Done before anybody
  // is looking, the first photo opens as smoothly as the rest.
  async function rehearse(photos) {
    for (const photo of photos) {
      picture.src = photo.source;
      picture.parentElement.style.backgroundImage = `url("${photo.small}")`;
      await Promise.race([picture.decode().catch(() => {}), pause(700)]);
      if (dialog.open) return;
      size(photo);
      dialog.inert = true;
      dialog.dataset.rehearsal = '';
      const moves = [place, card].map((element) => element.animate(
        { transform: ['rotate(2deg) scale(.4)', 'rotateY(120deg)'] }, { duration: 130, fill: 'both' },
      ));
      await Promise.race([moves[0].finished.catch(() => {}), pause(500)]);
      moves.forEach((move) => move.cancel());
      delete dialog.dataset.rehearsal;
      dialog.inert = false;
    }
  }

  function open(chosen) {
    if (dialog.open) return;
    print = chosen;
    closing = false;
    asked = false;
    dialog.removeAttribute('data-leaving');
    place.style.translate = '';
    Object.assign(lean, { x: 0, y: 0, toX: 0, toY: 0 });
    // Its back can only be measured once it is in the page.
    dialog.showModal();
    openedAt = performance.now();
    load();
    turnButton.focus({ preventScroll: true });
    sound.play('paper', 0.3, 0.45);
    const quick = reducedMotion.matches;
    place.animate(
      quick ? { opacity: [0, 1] } : { transform: [home(), 'none'] },
      { duration: quick ? 180 : 640, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
    tilt.start();
    wake();
    turnLater(quick ? 0 : 640);
  }

  async function change(way) {
    const next = beside(print, way);
    if (!next || next === print) return;
    const quick = reducedMotion.matches;
    const aside = (side) => (quick ? 'none' : `translateX(${side * 24}%) rotate(${side * 3}deg)`);
    sound.play('paper', 0.2, 0.42);
    const from = place.style.translate || '0px';
    const out = place.animate(
      { opacity: [1, 0], transform: ['none', aside(-way)], translate: [from, from] },
      { duration: quick ? 90 : 160, easing: 'ease-in', fill: 'forwards' },
    );
    await out.finished.catch(() => {});
    print.style.visibility = '';
    print = next;
    asked = false;
    load();
    place.style.translate = '';
    out.cancel();
    place.animate(
      { opacity: [0, 1], transform: [aside(way), 'none'] }, { duration: quick ? 120 : 320, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
    turnLater(quick ? 0 : 320);
  }

  function step(way) {
    if (closing || changing || !dialog.open) return;
    clearTimeout(waiting);
    changing = change(way).finally(() => { changing = null; });
  }

  async function close() {
    if (closing || !dialog.open) return;
    closing = true;
    clearTimeout(waiting);
    await changing;
    clearTimeout(waiting);
    hush();
    dialog.dataset.leaving = '';
    [lean.toX, lean.toY] = [0, 0];
    tilt.stop();
    wake();
    const quick = reducedMotion.matches;
    const time = { duration: quick ? 140 : 460, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' };
    if (turned && !quick) card.animate({ transform: ['rotateY(180deg)', 'rotateY(0deg)'] }, time);
    const flight = place.animate(quick ? { opacity: [1, 0] } : { transform: ['none', home()] }, time);
    await flight.finished.catch(() => {});
    print.style.visibility = '';
    project({});
    prepareLive({});
    dialog.close();
    flight.cancel();
    onClose();
  }

  // -------------------------------------------------------------------------
  // Hands
  // -------------------------------------------------------------------------
  turnButton.addEventListener('click', () => turn());
  closeButton.addEventListener('click', close);
  liveButton.addEventListener('click', (event) => {
    event.stopPropagation();
    if (listening()) relive();
  });
  editButton.addEventListener('click', async () => {
    const { photo } = print;
    await close();
    onEdit(photo);
  });
  dialog.querySelectorAll('.print-step').forEach((button) => {
    button.addEventListener('click', () => step(Number(button.dataset.way)));
  });
  const listening = () => performance.now() - openedAt > DEAF;
  card.addEventListener('click', () => {
    if (listening() && !swipe?.moved && !getSelection()?.toString()) turn();
  });
  dialog.addEventListener('click', (event) => { if (event.target === dialog && listening()) close(); });
  dialog.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    step(way);
  });
  dialog.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || closing) return;
    lean.toX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    lean.toY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
    wake();
  });

  // A finger to the side brings the next one.
  place.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    clearTimeout(swipe?.staying);
    swipe = { id: event.pointerId, x: event.clientX, touch: event.pointerType !== 'mouse', moved: false, on: true };
    if (!motion || turned || event.button) return;
    const own = swipe;
    // It is not a tap any more: it does not turn it over.
    own.staying = setTimeout(() => {
      if (!own.on || own.moved) return;
      own.moved = 'stayed';
      relive();
    }, STAY);
  });
  place.addEventListener('pointermove', (event) => {
    if (!swipe?.on || !swipe.touch || swipe.moved === 'stayed' || event.pointerId !== swipe.id || closing || changing) return;
    const distance = event.clientX - swipe.x;
    if (!swipe.moved && Math.abs(distance) < 8) return;
    if (!swipe.moved) {
      swipe.moved = true;
      place.setPointerCapture(swipe.id);
    }
    place.style.translate = `${distance}px`;
  });
  const letGo = (event) => {
    if (!swipe?.on || event.pointerId !== swipe.id) return;
    swipe.on = false;
    clearTimeout(swipe.staying);
    if (!swipe.moved || swipe.moved === 'stayed') return;
    const distance = event.clientX - swipe.x;
    if (event.type === 'pointerup' && Math.abs(distance) > SWIPE) step(distance < 0 ? 1 : -1);
    if (changing) return;
    place.animate({ translate: [place.style.translate || '0px', '0px'] }, { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    place.style.translate = '';
  };
  place.addEventListener('pointerup', letGo);
  place.addEventListener('pointercancel', letGo);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  // Closed by the browser, without asking
  dialog.addEventListener('close', () => {
    if (closing) return;
    clearTimeout(waiting);
    project({});
    prepareLive({});
    tilt.stop();
    print.style.visibility = '';
    onClose();
  });
  window.addEventListener('resize', () => { if (dialog.open) size(print.photo); });

  return { open, close, rehearse, get isOpen() { return dialog.open; } };
}
