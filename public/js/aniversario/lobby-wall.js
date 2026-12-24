// The wall of photos behind the lobby: they hang from threads that never stop,
// one to each side.
// The browser moves each row by itself. A row only has the photos in sight and
// one more at each end, so it weighs the same with ten photos or with a
// thousand.
//
// The photos are private, like the film: `fotos` in datos.json says which file
// lists them. Without it there are some drawings in their place.

const PRIVATE = new URL('../../assets/privado/', import.meta.url);
const DRAWINGS = new URL('../../assets/imagenes/muestra/', import.meta.url);
const SAMPLES = [
  ['mar', 920, 690, 'Una tarde en el mar'],
  ['cine', 690, 920, 'Noche de cine'],
  ['montana', 966, 644, 'Bajo las estrellas'],
  ['cafe', 805, 805, 'Café para dos'],
  ['lluvia', 690, 920, 'Un paraguas para los dos'],
  ['picnic', 966, 644, 'Día de picnic'],
  ['feria', 690, 920, 'La rueda de la fortuna'],
  ['ciudad', 920, 690, 'La ciudad de noche'],
  ['pastel', 805, 805, 'Tres velas'],
  ['globo', 690, 920, 'Por encima de todo'],
  ['flores', 690, 920, 'Flores en la ventana'],
].map(([file, width, height, title]) => ({
  source: new URL(`${file}.webp`, DRAWINGS).href,
  small: new URL(`mini/${file}.webp`, DRAWINGS).href,
  width,
  height,
  title,
  text: 'Aquí irá lo que estaban viviendo ese día.',
}));

// How far a row goes, in pixels, before it has to be put back in the middle
const LANE = 40000;
const GAP = 12;
// Room over each row for its thread and the pegs
const HANG = 24;
// The white edge of the print, as a part of its height
const EDGE = 0.04;
const FEWEST = 7;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = (value, size) => ((value % size) + size) % size;

export const printRatio = ({ width, height }) => EDGE * 2 + (1 - EDGE * 2) * (width / height);

// [{ archivo, mini, ancho, alto, titulo, fecha, lugar, texto }]: `mini` is the
// same photo, 380 pixels tall. The wall only shows that one.
async function readPhotos(file) {
  if (!file) return SAMPLES;
  try {
    const address = new URL(file, PRIVATE);
    const response = await fetch(address);
    if (!response.ok) return SAMPLES;
    const photos = (await response.json()).filter(({ archivo, ancho, alto }) => archivo && ancho && alto);
    return photos.length ? photos.map((photo) => ({
      source: new URL(photo.archivo, address).href,
      small: new URL(photo.mini || photo.archivo, address).href,
      width: photo.ancho,
      height: photo.alto,
      title: photo.titulo,
      date: photo.fecha,
      place: photo.lugar,
      text: photo.texto,
    })) : SAMPLES;
  } catch {
    return SAMPLES;
  }
}

function createRow(place, index, photos, { top, height }) {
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

  const duration = ((LANE * 2) / natural) * 1000;
  const motion = lane.animate(
    [{ transform: `translateX(${-side * LANE}px)` }, { transform: `translateX(${side * LANE}px)` }],
    { duration, fill: 'both' },
  );
  motion.pause();
  motion.currentTime = duration / 2;
  const at = () => side * ((motion.currentTime / duration) * 2 - 1) * LANE;
  const go = (x) => { motion.currentTime = ((x * side) / LANE + 1) * 0.5 * duration; };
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
      const picture = print.firstChild;
      picture.removeAttribute('src');
      delete print.dataset.shown;
      picture.src = photo.small;
      print.photo = photo;
      picture.decode().then(() => { if (print.photo === photo) print.dataset.shown = ''; }, () => {});
    }
    print.hidden = false;
    print.lean = Math.sin(slot * 12.9 + index * 4.1) * 1.3;
    print.style.cssText = `left:${startOf(slot)}px;width:${widths[which] - GAP}px;--lean:${print.lean.toFixed(2)}deg`;
    shown.set(slot, print);
  }

  // Which photos there have to be right now, and `more` pixels at each end
  function fill(width, more = 0) {
    let x = at();
    if (Math.abs(x) > LANE * 0.8) {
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
      print.hidden = true;
      spare.push(print);
    });
    for (let key = first; key < slot; key += 1) if (!shown.has(key)) put(key);
  }

  // The one that hangs next to a print. The row takes `glide` milliseconds to
  // leave it in the middle of the window.
  function beside(print, way, width, glide) {
    const slotOf = () => [...shown].find(([, other]) => other === print)?.[0];
    if (slotOf() === undefined) return null;
    // Everything that will go by has to be there first.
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
    play() { if (speed === null) motion.play(); },
    pause: () => motion.pause(),
    pace: (rate) => motion.updatePlaybackRate(rate),
    hold() {
      speed = 0;
      motion.pause();
    },
    move: (distance) => go(at() + distance),
    release(value) { speed = value; },
    // Thrown, it goes back to its own pace little by little. Says if it is there.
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

export function createWall(place, reducedMotion) {
  let photos;
  let rows = [];
  let size = [0, 0];
  let running = false;
  let timer = 0;
  let held;
  let near;

  const width = () => place.clientWidth || window.innerWidth;
  const height = () => place.clientHeight || window.innerHeight * 1.04;

  function sync() {
    clearInterval(timer);
    if (running) timer = setInterval(() => rows.forEach((row) => row.fill(size[0])), 700);
    rows.forEach((row) => (running && !reducedMotion.matches ? row.play() : row.pause()));
  }

  function build() {
    if (!photos) return;
    const [wide, tall] = [width(), height()];
    // The bars of a phone come and go: that is not another window.
    if (wide === size[0] && tall < size[1] * 1.01 && tall > size[1] * 0.8) return;
    size = [wide, tall];
    rows.forEach((row) => row.element.remove());
    held = undefined;
    near = undefined;
    const count = clamp(Math.round(tall / (wide < tall ? 134 : 188)), 3, 9);
    const pitch = (tall + GAP) / count;
    // Each row has its own photos, unless there are too few of them.
    const shared = photos.length < count * FEWEST;
    rows = Array.from({ length: count }, (_, i) => {
      const own = shared
        ? photos.map((_photo, k) => photos[(k + i * 4) % photos.length])
        : photos.filter((_photo, k) => k % count === i);
      return createRow(place, i, own, { top: i * pitch + HANG - GAP, height: pitch - HANG });
    });
    rows.forEach((row) => row.fill(wide));
    sync();
  }

  return {
    async prepare(file) {
      if (photos) return;
      photos = await readPhotos(file);
      build();
    },
    resize: build,
    run(value) {
      if (value === running) return;
      running = value;
      sync();
    },
    // The row at that height of the window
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
    // Says if some row still needs the next frame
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
    // It slows down under the mouse, to be able to look.
    hover(print) {
      if (print === near) return;
      near?.removeAttribute('data-near');
      near = print;
      near?.setAttribute('data-near', '');
      rows.forEach((row) => row.pace(near && row.element.contains(near) ? 0.25 : 1));
    },
    // The next print of the same thread, or the one before
    beside: (print, way) => rows.find((row) => row.element.contains(print))?.beside(print, way, size[0], reducedMotion.matches ? 0 : 420),
    pick: (x, y) => document.elementsFromPoint(x, y).find((element) => element.matches('.photo')),
  };
}
