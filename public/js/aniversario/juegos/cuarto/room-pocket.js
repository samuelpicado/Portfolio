import { ITEMS } from './room-items.js';

const FAR = 9;
const LONG = 520;

const fresh = (tag, className, more = {}) => Object.assign(document.createElement(tag), { className, ...more });
function copyOf(picture, className) {
  const copy = fresh('canvas', className, { width: picture.width, height: picture.height });
  copy.getContext('2d').drawImage(picture, 0, 0);
  return copy;
}
const middleOf = (element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, size: width };
};

export function createPocket(portraits, { reducedMotion, onPick, onDrop, onAim }) {
  const root = fresh('div', 'pocket');
  const things = fresh('div', 'pocket-things');
  const photos = fresh('div', 'pocket-photos');
  const tip = fresh('p', 'pocket-tip', { hidden: true });
  things.setAttribute('role', 'group');
  things.setAttribute('aria-label', 'Lo que hay en este cuarto');
  photos.setAttribute('role', 'group');
  photos.setAttribute('aria-label', 'Fotos de las pistas');
  root.append(things, photos, tip);
  const chips = new Map();
  let grip;
  let isDragged = false;
  let hiding = 0;

  const photoOf = (id) => [...photos.children].find((photo) => photo.dataset.id === `${id}`);
  function chipOf(item) {
    const chip = fresh('button', 'pocket-thing', { type: 'button' });
    chip.dataset.item = item;
    chip.setAttribute('aria-pressed', 'false');
    chip.append(copyOf(portraits[item], 'pocket-face'), fresh('span', 'pocket-name', { textContent: ITEMS[item].label }));
    return chip;
  }
  function ghostOf(item, { x, y, size }) {
    const ghost = copyOf(portraits[item], 'pocket-ghost');
    ghost.style.inlineSize = `${size}px`;
    ghost.style.blockSize = `${size}px`;
    ghost.style.left = `${x - size / 2}px`;
    ghost.style.top = `${y - size / 2}px`;
    document.body.append(ghost);
    return ghost;
  }
  async function travel(item, from, to) {
    if (reducedMotion.matches) return;
    const ghost = ghostOf(item, from);
    const [dx, dy, grow] = [to.x - from.x, to.y - from.y, to.size / from.size];
    const lift = Math.min(90, Math.hypot(dx, dy) * 0.22);
    const steps = Array.from({ length: 13 }, (_, i) => {
      const part = i / 12;
      return { transform: `translate(${dx * part}px, ${dy * part - Math.sin(part * Math.PI) * lift}px) scale(${1 + (grow - 1) * part})` };
    });
    await ghost.animate(steps, { duration: LONG, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' }).finished.catch(() => {});
    ghost.remove();
  }

  root.addEventListener('click', (event) => {
    const chip = event.target.closest('.pocket-thing');
    const photo = event.target.closest('.pocket-photo');
    if (isDragged) {
      isDragged = false;
      return;
    }
    if (chip) onPick(chip.dataset.item);
    if (!photo) return;
    tip.hidden = true;
    const isOpen = photo.getAttribute('aria-expanded') === 'true';
    [...photos.children].forEach((some) => some.setAttribute('aria-expanded', String(some === photo && !isOpen)));
  });
  root.addEventListener('pointerdown', (event) => {
    const chip = event.target.closest('.pocket-thing');
    grip = undefined;
    isDragged = false;
    if (!chip || event.button || !event.isPrimary) return;
    grip = { chip, id: event.pointerId, x: event.clientX, y: event.clientY };
    try { chip.setPointerCapture(event.pointerId); } catch {}
  });
  root.addEventListener('pointermove', (event) => {
    if (!grip || event.pointerId !== grip.id) return;
    const { clientX: x, clientY: y } = event;
    if (!grip.ghost) {
      if (Math.hypot(x - grip.x, y - grip.y) < FAR || !onAim({ x, y })) return;
      const { size } = middleOf(grip.chip.firstChild);
      grip.size = size * 1.25;
      grip.ghost = ghostOf(grip.chip.dataset.item, { x: 0, y: 0, size: grip.size });
      grip.ghost.dataset.held = '';
      grip.chip.dataset.away = '';
    }
    grip.ghost.style.transform = `translate(${x}px, ${y}px)`;
    grip.ghost.toggleAttribute('data-aimed', onAim({ x, y }) === 'yes');
  });
  const letGo = async (event) => {
    if (!grip || event.pointerId !== grip.id) return;
    const { ghost, chip, size } = grip;
    grip = undefined;
    if (!ghost) return;
    isDragged = true;
    const { item } = chip.dataset;
    const at = { x: event.clientX, y: event.clientY, size };
    ghost.remove();
    if (event.type === 'pointerup' && onDrop(item, at)) return;
    await travel(item, at, middleOf(chip.firstChild));
    delete chip.dataset.away;
  };
  ['pointerup', 'pointercancel'].forEach((type) => root.addEventListener(type, letGo));

  return {
    root,
    show({ items, chosen, isOff }) {
      [...chips].forEach(([item, chip]) => {
        if (items.includes(item)) return;
        chip.remove();
        chips.delete(item);
      });
      items.forEach((item) => {
        if (!chips.has(item)) {
          chips.set(item, chipOf(item));
          things.append(chips.get(item));
        }
        const chip = chips.get(item);
        chip.setAttribute('aria-pressed', String(item === chosen));
        chip.setAttribute('aria-disabled', String(isOff));
      });
    },
    async take(item, from) {
      const chip = chipOf(item);
      chip.dataset.away = '';
      chips.get(item)?.remove();
      chips.set(item, chip);
      things.append(chip);
      await travel(item, from, middleOf(chip.firstChild));
      delete chip.dataset.away;
      if (!reducedMotion.matches) chip.animate([{ scale: 0.86 }, { scale: 1.1 }, { scale: 1 }], { duration: 300, easing: 'ease-out' });
    },
    async give(item, to, from) {
      const chip = chips.get(item);
      if (!chip) return;
      const start = from ?? middleOf(chip.firstChild);
      chip.dataset.away = '';
      await travel(item, start, to);
      chip.remove();
      chips.delete(item);
    },
    viewOf: (id) => photoOf(id)?.dataset.view,
    addPhoto(id, view, picture, label, most) {
      const photo = fresh('button', 'pocket-photo', { type: 'button' });
      Object.assign(photo.dataset, { id, view });
      photo.setAttribute('aria-expanded', 'false');
      photo.setAttribute('aria-label', `Foto: pista ${label}`);
      photo.append(copyOf(picture, 'pocket-shot'), fresh('span', 'pocket-name', { textContent: label[0].toUpperCase() + label.slice(1) }));
      const old = photoOf(id);
      if (old) old.replaceWith(photo);
      else {
        while (photos.children.length >= most) photos.firstElementChild.remove();
        photos.append(photo);
      }
      if (!reducedMotion.matches) photo.animate([{ opacity: 0, transform: 'translateY(-1.4rem) rotate(9deg) scale(1.3)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2, .9, .3, 1)' });
    },
    dropPhotos(id) {
      [...photos.children].forEach((photo) => {
        if (photo.dataset.id !== String(id)) return;
        photo.setAttribute('aria-expanded', 'false');
        if (reducedMotion.matches) photo.remove();
        else photo.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(1.6rem) rotate(-12deg)' }], { duration: 300, easing: 'ease-in' }).finished.then(() => photo.remove(), () => photo.remove());
      });
    },
    foldPhotos() { [...photos.children].forEach((photo) => photo.setAttribute('aria-expanded', 'false')); },
    tell(text, long = 5200) {
      clearTimeout(hiding);
      tip.hidden = !text;
      tip.textContent = text || '';
      if (text) hiding = setTimeout(() => { tip.hidden = true; }, long);
    },
  };
}
