import { createMoving } from '../comun/moving.js';
import { EDGE, movesOf, printRatio } from '../comun/photos.js';

const LANE = 40000;
const GAP = 12;
const HANG = 24;
const FEWEST = 7;
const WAKING = 3200;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = (value, size) => ((value % size) + size) % size;

function createRow(place, index, photos, { top, height }, moving) {
  const element = document.createElement('div');
  const lane = document.createElement('div');
  element.className = 'wall-row drift';
  element.style.cssText = `top:${top}px;height:${height}px;--edge:${(height * EDGE).toFixed(2)};--from:${5 + ((index * 7) % 4) * 6}cqh`;
  lane.className = 'wall-lane';
  element.append(lane);
  place.append(element);

  const side = index % 2 ? 1 : -1;
  const natural = 13 + ((index * 5) % 4) * 3.5;
  const widths = photos.map((photo) => height * printRatio(photo) + GAP);
  const starts = [];
  const cycle = widths.reduce((sum, width) => {
    starts.push(sum);
    return sum + width;
  }, 0);
  const startOf = (slot) => Math.floor(slot / photos.length) * cycle + starts[wrap(slot, photos.length)];

  const reach = Math.max(LANE, cycle);
  const duration = ((reach * 2) / natural) * 1000;
  const motion = lane.animate(
    [{ transform: `translateX(${-side * reach}px)` }, { transform: `translateX(${side * reach}px)` }],
    { duration, fill: 'both' },
  );
  motion.pause();
  motion.currentTime = duration / 2;
  const at = () => side * ((motion.currentTime / duration) * 2 - 1) * reach;
  const go = (x) => { motion.currentTime = ((x * side) / reach + 1) * 0.5 * duration; };
  go(-index * 137);

  let shown = new Map();
  const spare = [];
  let speed = null;

  function put(slot) {
    let print = spare.pop();
    if (!print) {
      print = document.createElement('div');
      const picture = new Image();
      print.className = 'photo';
      picture.alt = '';
      picture.draggable = false;
      picture.decoding = 'async';
      print.append(picture);
      lane.append(print);
    }
    const which = wrap(slot, photos.length);
    const photo = photos[which];
    if (print.photo !== photo) {
      if (moving.host === print) moving.stop();
      const picture = print.firstChild;
      picture.removeAttribute('src');
      delete print.dataset.shown;
      print.toggleAttribute('data-video', Boolean(photo.video));
      picture.src = photo.small;
      print.photo = photo;
      picture.decode().then(() => { if (print.photo === photo) print.dataset.shown = ''; }, () => {});
    }
    print.hidden = false;
    print.lean = Math.sin(slot * 12.9 + index * 4.1) * 1.3;
    print.style.cssText = `left:${startOf(slot)}px;width:${widths[which] - GAP}px;--lean:${print.lean.toFixed(2)}deg`;
    shown.set(slot, print);
  }

  function fill(width, more = 0) {
    let x = at();
    if (Math.abs(x) > reach * 0.8) {
      const turns = Math.round(x / cycle);
      x -= turns * cycle;
      go(x);
      shown = new Map([...shown].map(([slot, print]) => {
        const moved = slot + turns * photos.length;
        print.style.left = `${startOf(moved)}px`;
        return [moved, print];
      }));
    }
    const from = -x - height * 1.6 - more;
    const to = -x + width + height * 1.6 + more;
    let slot = Math.floor(from / cycle) * photos.length;
    while (startOf(slot + 1) < from) slot += 1;
    const first = slot;
    while (startOf(slot) < to) slot += 1;
    shown.forEach((print, key) => {
      if (key >= first && key < slot) return;
      shown.delete(key);
      if (moving.host === print) moving.stop();
      print.hidden = true;
      spare.push(print);
    });
    for (let key = first; key < slot; key += 1) if (!shown.has(key)) put(key);
  }

  function beside(print, way, width, glide) {
    const slotOf = () => [...shown].find(([, other]) => other === print)?.[0];
    if (slotOf() === undefined) return null;
    fill(width, width + height * 3);
    const next = slotOf() + way;
    const from = at();
    const to = (width - widths[wrap(next, photos.length)] + GAP) / 2 - startOf(next);
    const start = performance.now();
    const move = (now) => {
      const part = glide ? clamp((now - start) / glide, 0, 1) : 1;
      go(from + (to - from) * (1 - (1 - part) ** 3));
      if (part < 1) requestAnimationFrame(move);
    };
    move(start);
    return shown.get(next) ?? null;
  }

  return {
    element,
    fill,
    beside,
    get prints() { return [...shown.values()]; },
    play() { if (speed === null) motion.play(); },
    pause: () => motion.pause(),
    pace: (rate) => motion.updatePlaybackRate(rate),
    hold() {
      speed = 0;
      motion.pause();
    },
    move: (distance) => go(at() + distance),
    release(value) { speed = value; },
    coast(seconds) {
      if (speed === null) return true;
      go(at() + speed * seconds);
      speed += (side * natural - speed) * (1 - Math.exp(-seconds * 2.2));
      if (Math.abs(speed - side * natural) > 3) return false;
      speed = null;
      return true;
    },
    stop() { speed = null; },
  };
}

export async function warmPrints(settled) {
  const row = document.createElement('div');
  row.className = 'wall-row wall-trial';
  row.setAttribute('aria-hidden', 'true');
  for (const kind of ['shown', 'video']) {
    const print = document.createElement('div');
    print.className = 'photo';
    print.dataset[kind] = '';
    row.append(print);
  }
  document.body.append(row);
  await settled();
  row.remove();
}

export function createWall(place, reducedMotion) {
  let photos;
  let rows = [];
  let size = [0, 0];
  let running = false;
  let timer = 0;
  let held;
  let near;
  let lively = false;
  let waking = 0;
  const moving = createMoving();

  const width = () => place.clientWidth || window.innerWidth;
  const height = () => place.clientHeight || window.innerHeight * 1.04;

  let before;
  function wakeOne() {
    if (moving.host || held || near) return;
    const [left, right] = [size[0] * 0.02, size[0] * 0.98];
    const all = rows.flatMap((row) => row.prints).filter((print) => {
      if (!print.photo.live || !('shown' in print.dataset)) return false;
      const box = print.getBoundingClientRect();
      return box.left > left && box.right < right && box.top > -box.height * 0.2 && box.bottom < window.innerHeight + box.height * 0.2;
    });
    const some = all.length > 1 ? all.filter(({ photo }) => photo !== before) : all;
    const chosen = some[Math.floor(Math.random() * some.length)];
    if (!chosen) return;
    before = chosen.photo;
    moving.start(chosen, chosen.photo.live, false);
  }

  function sync() {
    clearInterval(waking);
    if (running && lively && !reducedMotion.matches) waking = setInterval(wakeOne, WAKING);
    if (!running) moving.stop();
    clearInterval(timer);
    if (running) timer = setInterval(() => rows.forEach((row) => row.fill(size[0])), 700);
    rows.forEach((row) => (running && !reducedMotion.matches ? row.play() : row.pause()));
  }

  function build() {
    if (!photos) return;
    const [wide, tall] = [width(), height()];
    if (wide === size[0] && tall < size[1] * 1.01 && tall > size[1] * 0.8) return;
    size = [wide, tall];
    moving.stop();
    rows.forEach((row) => row.element.remove());
    held = undefined;
    near = undefined;
    const count = clamp(Math.round(tall / (wide < tall ? 134 : 188)), 3, 9);
    const pitch = (tall + GAP) / count;
    const shared = photos.length < count * FEWEST;
    rows = Array.from({ length: count }, (_, i) => {
      const own = shared
        ? photos.map((_photo, k) => photos[(k + i * 4) % photos.length])
        : photos.filter((_photo, k) => k % count === i);
      return createRow(place, i, own, { top: i * pitch + HANG - GAP, height: pitch - HANG }, moving);
    });
    rows.forEach((row) => row.fill(wide));
    sync();
  }

  return {
    prepare(list) {
      if (photos) return;
      photos = list;
      build();
    },
    change(list) {
      photos = list;
      size = [0, 0];
      build();
    },
    resize: build,
    run(value) {
      if (value === running) return;
      running = value;
      sync();
    },
    wake(value) {
      lively = value;
      sync();
    },
    grab(y) {
      held = rows.find(({ element }) => {
        const box = element.getBoundingClientRect();
        return y >= box.top - GAP / 2 && y <= box.bottom + GAP / 2;
      });
      held?.hold();
    },
    drag(distance) {
      held?.move(distance);
      held?.fill(size[0]);
    },
    release(speed) {
      if (reducedMotion.matches) held?.stop();
      else held?.release(clamp(speed, -2600, 2600));
      held = undefined;
    },
    step(seconds) {
      let moving = false;
      rows.forEach((row) => {
        if (row === held) return;
        if (row.coast(seconds)) {
          if (running && !reducedMotion.matches) row.play();
          return;
        }
        moving = true;
        row.fill(size[0]);
      });
      return moving;
    },
    hover(print) {
      if (print === near) return;
      near?.removeAttribute('data-near');
      near = print;
      near?.setAttribute('data-near', '');
      rows.forEach((row) => row.pace(near && row.element.contains(near) ? 0.25 : 1));
      if (near && movesOf(near.photo) && !reducedMotion.matches) moving.start(near, movesOf(near.photo), true);
      else moving.stop();
    },
    beside: (print, way) => rows.find((row) => row.element.contains(print))?.beside(print, way, size[0], reducedMotion.matches ? 0 : 420),
    pick: (x, y) => document.elementsFromPoint(x, y).find((element) => element.matches('.photo')),
  };
}
