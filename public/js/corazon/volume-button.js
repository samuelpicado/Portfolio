import { volume } from './volume.js';

const LEAVING = 280;
const LINGER = 3000;
const HOLD = 320;
const SLIDE = 6;
const OWN_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];
const PARTS = `
  <div class="volume-pill">
    <button class="volume-button" type="button">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="volume-cone" d="M4 9.400v5.200h3.300l4.700 4V5.400l-4.700 4z"/><path class="volume-near" d="M15 9.200a4 4 0 0 1 0 5.600"/><path class="volume-far" d="M17.600 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="volume-cross" d="m15.600 9.600 4.800 4.800m0-4.800-4.800 4.800"/></svg>
    </button>
    <div class="volume-rail">
      <input class="volume-range" type="range" min="0" max="100" step="5" aria-label="Volumen">
      <span class="volume-line" aria-hidden="true"></span>
    </div>
  </div>`;

export function createVolumeButton(host, { sample, isBusy } = {}) {
  host.classList.add('volume');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', 'Volumen de la web');
  host.innerHTML = PARTS;
  const [pill, button, rail, range, line] = ['pill', 'button', 'rail', 'range', 'line'].map((part) => host.querySelector(`.volume-${part}`));
  let isBlocked = false;
  let isOver = false;
  let leaving = 0;
  let holding = 0;
  let press;
  let isSpent = false;

  function draw() {
    const level = isBlocked ? 0 : volume.level;
    const shown = Math.round(level * 100);
    host.style.setProperty('--volume', level);
    host.dataset.level = !shown ? 'none' : level < 0.5 ? 'low' : 'high';
    button.setAttribute('aria-label', shown ? 'Silenciar' : 'Activar sonido');
    range.value = shown;
    range.setAttribute('aria-valuetext', shown ? `${shown} %` : 'En silencio');
  }

  const isFocused = () => host.querySelector(':focus-visible') !== null;

  function open(time) {
    clearTimeout(leaving);
    host.dataset.open = '';
    if (time) leaving = setTimeout(close, time);
  }

  function close() {
    clearTimeout(leaving);
    if (press?.isSliding || isOver || isFocused()) return;
    delete host.dataset.open;
  }

  function settle() {
    volume.keep();
    if (volume.gain) sample?.(volume.level);
  }

  const share = (x) => {
    const { left, width } = line.getBoundingClientRect();
    return (x - left) / width;
  };

  function slide(event) {
    if (!press.isSliding) {
      press.isSliding = true;
      host.dataset.held = '';
      pill.setPointerCapture(event.pointerId);
    }
    open();
    volume.set(press.onRail ? share(event.clientX) : press.level + (event.clientX - press.x) / line.offsetWidth);
  }

  pill.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    isSpent = false;
    press = { id: event.pointerId, x: event.clientX, level: volume.level, onRail: rail.contains(event.target), touch: event.pointerType !== 'mouse' };
    if (press.onRail) {
      event.preventDefault();
      slide(event);
    } else if (press.touch) {
      holding = setTimeout(() => {
        isSpent = true;
        open();
      }, HOLD);
    }
  });
  pill.addEventListener('pointermove', (event) => {
    if (event.pointerId !== press?.id) return;
    if (!press.isSliding && Math.abs(event.clientX - press.x) < SLIDE) return;
    if (!press.isSliding && !press.onRail) {
      clearTimeout(holding);
      isSpent = true;
      press.x = event.clientX;
    }
    slide(event);
  });
  const letGo = (event) => {
    if (event.pointerId !== press?.id) return;
    const { isSliding, touch } = press;
    clearTimeout(holding);
    press = undefined;
    delete host.dataset.held;
    if (isSliding) settle();
    if (touch) open(LINGER);
    else if (!isOver) leaving = setTimeout(close, LEAVING);
  };
  pill.addEventListener('pointerup', letGo);
  pill.addEventListener('pointercancel', letGo);
  pill.addEventListener('contextmenu', (event) => event.preventDefault());

  pill.addEventListener('pointerenter', ({ pointerType }) => {
    if (pointerType !== 'mouse') return;
    isOver = true;
    open();
  });
  pill.addEventListener('pointerleave', ({ pointerType }) => {
    if (pointerType !== 'mouse') return;
    isOver = false;
    clearTimeout(leaving);
    leaving = setTimeout(close, LEAVING);
  });
  host.addEventListener('focusin', () => { if (isFocused()) open(); });
  host.addEventListener('focusout', () => {
    clearTimeout(leaving);
    leaving = setTimeout(close, LEAVING);
  });

  button.addEventListener('click', (event) => {
    if (isSpent && event.detail) {
      isSpent = false;
      return;
    }
    if (isBusy?.()) return;
    volume.toggle();
    if (volume.gain) sample?.(volume.level);
  });
  range.addEventListener('input', () => volume.set(range.value / 100));
  range.addEventListener('change', settle);
  range.addEventListener('keydown', (event) => { if (OWN_KEYS.includes(event.key)) event.stopPropagation(); });

  volume.follow(draw);
  draw();

  return {
    block(value) {
      if (value === isBlocked) return;
      isBlocked = value;
      draw();
    },
  };
}
