import { sayDay } from '../map-story.js';
import { clamp, paragraphs } from './fit.js';

const TEETH = 17;
const PULL = 190;
const HEART = 'M12 20.3C5.9 15.7 3 12.7 3 9.1A4.7 4.7 0 0 1 7.7 4.3c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4A4.7 4.7 0 0 1 21 9.1c0 3.6-2.9 6.6-9 11.2Z';

export function create({ stage, detail, moment, sound, still, say, act, done }) {
  stage.innerHTML = `
    <div class="stub">
      <div class="stub-ticket">
        <div class="stub-main"><p class="stub-name"></p><p class="stub-line"></p><p class="stub-day"></p></div>
        <div class="stub-piece"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg><p></p></div>
      </div>
      <div class="stub-back"><div><div class="stub-note"></div></div></div>
    </div>`;
  const find = (name) => stage.querySelector(`.stub${name}`);
  const [whole, ticket, main, piece] = ['', '-ticket', '-main', '-piece'].map(find);
  const day = sayDay(moment.date, moment.loose);
  find('-name').textContent = detail.name;
  find('-line').textContent = detail.line ?? '';
  find('-day').textContent = day;
  piece.querySelector('p').textContent = moment.date?.slice(0, 4) ?? '';
  if (detail.text) find('-note').append(paragraphs(detail.text));

  const edge = (at) => (at % 2 ? 5 : 0);
  const teeth = Array.from({ length: TEETH + 1 }, (_, i) => [edge(i), `${((i / TEETH) * 100).toFixed(2)}%`]);
  main.style.clipPath = `polygon(0 0, ${teeth.map(([x, y]) => `calc(100% - ${x}px) ${y}`).join(',')}, 0 100%)`;
  piece.style.clipPath = `polygon(100% 0, 100% 100%, ${[...teeth].reverse().map(([x, y]) => `${5 - x}px ${y}`).join(',')})`;

  let torn = 0;
  let start;
  let from = 0;
  let heard = 0;
  let isOver = false;

  function show(value, isLoose) {
    piece.style.transition = isLoose ? 'transform .3s cubic-bezier(.2, 0, 0, 1)' : 'none';
    piece.style.transform = `translate(${value * 7}px, 0) rotate(${value * 15}deg)`;
  }
  function pull(value) {
    if (isOver) return;
    const next = clamp(value);
    if (next > heard + 0.07) {
      heard = next;
      sound.play('rip', 0.35 + next * 0.5);
    }
    torn = Math.max(torn, next);
    show(next);
    if (next >= 1) split();
  }
  function split() {
    isOver = true;
    act();
    say();
    sound.play('rip', 1);
    whole.dataset.torn = '';
    const fall = piece.animate([
      { transform: 'translate(7px, 0) rotate(15deg)', opacity: 1 },
      { transform: 'translate(38px, -14px) rotate(26deg)', opacity: 1, offset: 0.25 },
      { transform: `translate(${Math.min(120, innerWidth * 0.1)}px, ${innerHeight * 0.6}px) rotate(74deg)`, opacity: 0 },
    ], { duration: still ? 1 : 900, easing: 'cubic-bezier(.4, 0, .8, .6)', fill: 'forwards' });
    fall.finished.then(() => {
      if (detail.text) {
        whole.dataset.open = '';
        sound.play('paper', 0.6, 0.6);
      } else sound.play('complete');
      setTimeout(done, still ? 0 : 500);
    }, () => {});
  }

  ticket.addEventListener('pointerdown', (event) => {
    if (isOver || event.button) return;
    ticket.setPointerCapture(event.pointerId);
    start = [event.clientX, event.clientY];
    from = torn * 0.45;
    ticket.dataset.held = '';
  });
  ticket.addEventListener('pointermove', (event) => {
    if (!start || isOver) return;
    pull(from + (Math.max(0, event.clientX - start[0]) + Math.abs(event.clientY - start[1]) * 0.55) / Math.min(PULL, ticket.clientWidth * 0.42));
  });
  ['pointerup', 'pointercancel'].forEach((name) => ticket.addEventListener(name, () => {
    start = undefined;
    delete ticket.dataset.held;
    if (isOver) return;
    heard = 0;
    show(torn * 0.45, true);
  }));

  function tear() {
    if (isOver) return;
    if (still) {
      split();
      return;
    }
    let at = 0;
    const began = performance.now();
    act();
    const step = (time) => {
      if (isOver || !ticket.isConnected) return;
      at = clamp((time - began) / 620);
      pull(at);
      if (at < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  say('Tira del talón hacia la derecha para rasgarlo');
  act('Rasgar', tear);
  return () => { isOver = true; };
}
