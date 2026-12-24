import { printRatio } from './lobby-wall.js';

// A photo of the wall, in the hand: it leaves its place, grows, turns over by
// itself and has the story written on its back. Closing it takes it back.

const LOOK = 1100;
const TURN = 820;

export function createPhotoView(dialog, { reducedMotion, sound, onClose }) {
  const card = dialog.querySelector('.print-card');
  const place = dialog.querySelector('.print-place');
  const picture = dialog.querySelector('.print-front img');
  const back = dialog.querySelector('.print-back');
  const [title, when, text] = ['.print-title', '.print-when', '.print-text'].map((part) => back.querySelector(part));
  const turnButton = dialog.querySelector('.print-turn');
  const closeButton = dialog.querySelector('.print-close');
  let print;
  let turned = false;
  let waiting = 0;
  let closing = false;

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
    if (closing || value === turned) return;
    const before = angle();
    turned = value;
    dialog.toggleAttribute('data-turned', turned);
    turnButton.textContent = turned ? 'Ver la foto' : 'Ver la historia';
    back.setAttribute('aria-hidden', String(!turned));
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

  function size({ width, height }) {
    const ratio = printRatio({ width, height });
    const tall = Math.min(window.innerHeight * 0.76 - 40, (window.innerWidth * 0.9) / ratio, 760);
    dialog.style.setProperty('--tall', `${tall}px`);
    dialog.style.setProperty('--wide', `${tall * ratio}px`);
  }

  function write({ title: name, date, place: where, text: story }) {
    title.textContent = name || '';
    const day = date && new Date(`${date}T12:00`);
    const written = day && !Number.isNaN(day.getTime())
      ? day.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    when.textContent = [written, where].filter(Boolean).join(', ');
    text.textContent = story || '';
    [title, when, text].forEach((line) => { line.hidden = !line.textContent; });
    // Small enough for everything to fit
    let letter = 1.3;
    back.style.setProperty('--letter', letter);
    while (letter > 0.8 && back.scrollHeight > back.clientHeight + 1) {
      letter -= 0.05;
      back.style.setProperty('--letter', letter);
    }
    back.scrollTop = 0;
  }

  function open(chosen) {
    if (dialog.open) return;
    print = chosen;
    turned = false;
    closing = false;
    delete dialog.dataset.turned;
    dialog.removeAttribute('data-leaving');
    card.getAnimations().forEach((animation) => animation.cancel());
    // The small one is already here, and the big one arrives over it.
    picture.parentElement.style.backgroundImage = `url("${print.photo.small}")`;
    picture.src = print.photo.source;
    picture.alt = print.photo.title || 'Foto';
    turnButton.textContent = 'Ver la historia';
    size(print.photo);
    dialog.showModal();
    write(print.photo);
    back.setAttribute('aria-hidden', 'true');
    turnButton.focus({ preventScroll: true });
    print.style.visibility = 'hidden';
    sound.play('paper', 0.3, 0.45);
    const quick = reducedMotion.matches;
    place.animate(
      quick ? { opacity: [0, 1] } : { transform: [home(), 'none'] },
      { duration: quick ? 180 : 640, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
    const { photo } = print;
    if (photo.title || photo.text || photo.date) waiting = setTimeout(() => turn(true), (quick ? 0 : 640) + LOOK);
  }

  async function close() {
    if (closing || !dialog.open) return;
    clearTimeout(waiting);
    closing = true;
    dialog.dataset.leaving = '';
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

  turnButton.addEventListener('click', () => turn());
  card.addEventListener('click', () => { if (!getSelection()?.toString()) turn(); });
  closeButton.addEventListener('click', close);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  // Closed by the browser, without asking
  dialog.addEventListener('close', () => {
    if (closing) return;
    clearTimeout(waiting);
    print.style.visibility = '';
    onClose();
  });
  window.addEventListener('resize', () => { if (dialog.open) size(print.photo); });

  return { open, close, get isOpen() { return dialog.open; } };
}
