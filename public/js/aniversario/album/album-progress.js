const TICK = 1000;
const OFTEN = 110;
const RECENT = 45000;
const ENOUGH = 4000;
const QUIET = 15000;
const STEADY = 2500;
const LATE = 700;
const STILL = 3e5;
const PER_SECOND = 2.5e5;
const EXTRA = 5e4;
const FIRST = 0.25;

const secondsOf = ({ film, isVideo, notes, length }) => (film ? notes?.length ?? length ?? (isVideo ? 10 : 3) : 0);
const isReady = ({ state, wants, making }) => state === 'ready' && !wants && !making;
function readyPart({ state, wants, making, done = 0, isVideo }) {
  if (state !== 'ready') return isVideo ? done : 0;
  if (wants) return FIRST;
  return making ? FIRST + (1 - FIRST) * done : 1;
}

function timeLeft(seconds) {
  if (seconds < 8) return 'Ya casi';
  if (seconds < 50) return 'Falta menos de un minuto';
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes === 1) return 'Falta 1 minuto';
  if (minutes < 58) return `Faltan unos ${minutes > 20 ? Math.round(minutes / 5) * 5 : minutes} minutos`;
  const tens = Math.round(minutes / 10) * 10;
  const [hours, rest] = [Math.floor(tens / 60), tens % 60];
  return `Falta${hours > 1 ? 'n' : ''} ${hours} h${rest ? ` ${rest} min` : ''}`;
}
const inMega = (bytes) => (bytes / 1e6).toLocaleString('es', { maximumFractionDigits: bytes < 10e6 ? 1 : 0 });

function pageTitle() {
  const page = window.frameElement ? window.parent.document : document;
  let own;
  let before;
  return {
    write(words) {
      if (page.title !== own) before = page.title;
      page.title = words;
      own = page.title;
    },
    restore() {
      if (own && page.title === own) page.title = before;
      own = undefined;
    },
  };
}

export function createProgress(place, { sizeOf, onDraw }) {
  const [bar, count, left] = place.children;
  const fill = bar.firstElementChild;
  const title = pageTitle();
  let list;
  let parts;
  let first;
  let part = 0;
  let bytes = 0;
  let samples = [];
  let moved = 0;
  let drawn = 0;
  let said = 0;
  let wasEarly = false;
  let beat;
  let late;
  let isOver = false;

  const now = () => performance.now();
  function measure() {
    const early = list.length > 1 ? 0.12 : 0.35;
    let [sum, all, sent] = [0, 0, 0];
    list.forEach((one) => {
      const { item } = one;
      if (isReady(item) && !one.isKnown) Object.assign(one, { isKnown: true, size: EXTRA + sizeOf(item) });
      const done = item.state === 'failed' ? 1 : parts.get(item.id) ?? 0;
      all += one.size;
      sent += one.size * done;
      sum += one.size * (item.state === 'failed' ? 1 : readyPart(item) * early + done * (1 - early));
    });
    return { part: sum / all, sent, rest: all - sent };
  }

  const isEarly = () => list.length === 1 && !isReady(list[0].item);
  function sayCount() {
    if (list.length > 1) return `Van ${[...parts.values()].filter((sent) => sent === 1).length} de ${list.length}`;
    const [{ item }] = list;
    if (!isReady(item)) return `Preparando ${item.isVideo ? 'el video' : item.making ? 'el movimiento' : 'la foto'}`;
    const size = sizeOf(item);
    return size ? `Van ${inMega(size * (parts.get(item.id) ?? 0))} de ${inMega(size)} MB` : 'Guardando';
  }
  function sayLeft(time, left) {
    if (isOver) return 'Acabando las que ya iban';
    if (!navigator.onLine) return 'Sin internet. Sigue solo en cuanto vuelva.';
    if (time - moved > QUIET) return 'Va lento, sigue intentándolo';
    if (isEarly()) return 'Después se sube';
    const [oldest] = samples;
    const speed = (bytes - oldest.bytes) / (time - oldest.at);
    return time - oldest.at < ENOUGH || speed <= 0 ? 'Calculando cuánto falta' : timeLeft(left / speed / 1000);
  }

  function draw(isForced) {
    const time = now();
    if (!list || (!isForced && time - drawn < OFTEN)) return;
    drawn = time;
    const seen = measure();
    const next = Math.max(part, Math.min(1, (seen.part - first) / (1 - first || 1)));
    if (next > part) moved = time;
    part = next;
    bytes = seen.sent;
    if (!navigator.onLine) samples = [];
    if (!samples.length || (!bytes && list.length === 1)) samples = [{ at: time, bytes }];
    else if (time - samples.at(-1).at > 400) samples.push({ at: time, bytes });
    while (samples.length > 2 && time - samples[1].at > RECENT) samples.shift();
    const whole = Math.min(99, Math.floor(part * 100));
    fill.style.setProperty('--part', part);
    bar.setAttribute('aria-valuenow', whole);
    count.textContent = sayCount();
    if (isForced || isEarly() !== wasEarly || time - said > STEADY) {
      said = time;
      wasEarly = isEarly();
      left.textContent = sayLeft(time, seen.rest);
      bar.setAttribute('aria-valuetext', `${count.textContent}. ${left.textContent}`);
    }
    title.write(`${whole} % guardando fotos`);
    onDraw();
  }

  const redraw = () => draw(true);
  ['online', 'offline'].forEach((kind) => window.addEventListener(kind, redraw));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (list) redraw();
    else title.restore();
  });

  return {
    get words() { return part ? `Guardando ${Math.min(99, Math.floor(part * 100))} %` : 'Guardando…'; },
    start(items, sent) {
      list = items.map((item) => ({ item, size: EXTRA + STILL + PER_SECOND * secondsOf(item) }));
      parts = sent;
      isOver = false;
      part = 0;
      samples = [];
      moved = now();
      first = measure().part;
      redraw();
      beat = setInterval(draw, TICK);
      late = setTimeout(() => { place.hidden = false; }, list.length > 1 ? 0 : LATE);
    },
    draw: () => draw(false),
    finish() {
      isOver = true;
      if (list) redraw();
    },
    stop(isWhole) {
      clearInterval(beat);
      clearTimeout(late);
      list = undefined;
      place.hidden = true;
      if (isWhole && document.hidden) title.write('Fotos guardadas');
      else title.restore();
    },
  };
}
