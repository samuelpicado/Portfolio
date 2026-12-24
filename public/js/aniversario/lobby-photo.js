import { printRatio } from './lobby-wall.js';

// A photo of the wall, in the hand: it leaves its place, grows, turns over by
// itself and has the story written on its back. It leans as it is looked at, and
// the next one of its thread can be picked too. Closing it takes it back.

const LOOK = 1100;
const TURN = 820;
const SWIPE = 52;
const LEAN = 8;
// The click of the touch that opened it arrives when it is already open.
const DEAF = 420;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createPhotoView(dialog, { reducedMotion, sound, tilt, beside, onClose }) {
  const card = dialog.querySelector('.print-card');
  const place = dialog.querySelector('.print-place');
  const picture = dialog.querySelector('.print-front img');
  const back = dialog.querySelector('.print-back');
  const [title, when, text, stamp] = ['.print-title', '.print-when', '.print-text', '.print-stamp'].map((part) => back.querySelector(part));
  const turnButton = dialog.querySelector('.print-turn');
  const closeButton = dialog.querySelector('.print-close');
  let print;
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
    turnButton.textContent = turned ? 'Ver la foto' : 'Ver la historia';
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
    const day = date && new Date(`${date}T12:00`);
    const known = day && !Number.isNaN(day.getTime());
    const written = known ? day.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    when.textContent = [written, where].filter(Boolean).join(', ');
    text.textContent = story || '';
    const lines = [title, when, text];
    lines.forEach((line) => { line.hidden = !line.textContent; });
    const month = known && day.toLocaleDateString('es', { month: 'short' }).replace('.', '');
    [stamp.firstElementChild.textContent, stamp.lastElementChild.textContent] = known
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

  function load() {
    const { photo } = print;
    turned = false;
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

  function turnLater(after) {
    const { photo } = print;
    if (photo.title || photo.text || photo.date) waiting = setTimeout(() => turn(true), after + LOOK);
  }

  // -------------------------------------------------------------------------
  // From the wall, to the next one, and back
  // -------------------------------------------------------------------------
  function open(chosen) {
    if (dialog.open) return;
    print = chosen;
    closing = false;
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
    dialog.close();
    flight.cancel();
    onClose();
  }

  // -------------------------------------------------------------------------
  // Hands
  // -------------------------------------------------------------------------
  turnButton.addEventListener('click', () => turn());
  closeButton.addEventListener('click', close);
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
    swipe = { id: event.pointerId, x: event.clientX, touch: event.pointerType !== 'mouse', moved: false, on: true };
  });
  place.addEventListener('pointermove', (event) => {
    if (!swipe?.on || !swipe.touch || event.pointerId !== swipe.id || closing || changing) return;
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
    if (!swipe.moved) return;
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
    tilt.stop();
    print.style.visibility = '';
    onClose();
  });
  window.addEventListener('resize', () => { if (dialog.open) size(print.photo); });

  return { open, close, get isOpen() { return dialog.open; } };
}
