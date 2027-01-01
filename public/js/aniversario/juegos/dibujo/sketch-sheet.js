import { createMask } from './sketch-fill.js';
import {
  decode, encode, GRID, simplify, snap,
} from './sketch-ink.js';
import { lengthsOf, placeAt } from './sketch-follow.js';
import {
  drawStroke, drawWash, paintPaper, readyWash, shapeOf, washOf,
} from './sketch-paint.js';

const MOST = 1300;
const LOOSE = 1.1;
const CHUNK = 420;
const BLOOM = 420;
const MARGIN = 1.02;
const PAPER = '#fefaf4';

export function createSheet(place, { reducedMotion } = {}) {
  const [wash, ink, live] = ['wash', 'ink', 'live'].map((name) => {
    const canvas = document.createElement('canvas');
    canvas.className = `sketch-${name}`;
    canvas.setAttribute('aria-hidden', 'true');
    place.append(canvas);
    return canvas;
  });
  const brushes = [wash, ink, live].map((canvas) => canvas.getContext('2d'));
  const mask = createMask();
  const washes = new Map();
  let codes = [];
  let side = 0;
  let tried;

  const scale = () => side / GRID;
  const wipe = (brush) => brush.clearRect(0, 0, side, side);
  function pour(op, code, index) {
    const name = `${index}|${code}`;
    if (!washes.has(name)) {
      const region = tried?.at === String(op.points[0]) ? tried.region : mask.fill(op.points[0]);
      tried = undefined;
      washes.set(name, region ? { canvas: washOf(region, op.color), shape: shapeOf(region) } : undefined);
    }
    return washes.get(name);
  }
  function bake(code, index, isQuick = true) {
    const op = decode(code);
    if (op.tool === 'wash') {
      const poured = pour(op, code, index);
      if (!poured) return;
      if (isQuick || reducedMotion?.matches) drawWash(brushes[0], poured, side);
      else bloom(poured, op.points[0]);
      return;
    }
    if (op.tool === 'eraser') drawStroke(brushes[0], op, scale());
    drawStroke(brushes[1], op, scale());
    mask.draw(op);
    tried = undefined;
  }
  let blooming = 0;
  function bloom(poured, from) {
    cancelAnimationFrame(blooming);
    const start = performance.now();
    const before = Object.assign(document.createElement('canvas'), { width: side, height: side });
    before.getContext('2d').drawImage(wash, 0, 0);
    const turn = (now) => {
      const part = Math.max(0, Math.min(1, (now - start) / BLOOM));
      wipe(brushes[0]);
      brushes[0].drawImage(before, 0, 0);
      drawWash(brushes[0], poured, side, part, from);
      blooming = part < 1 ? requestAnimationFrame(turn) : 0;
      if (!blooming) redrawWash();
    };
    turn(start);
  }
  function redrawWash() {
    cancelAnimationFrame(blooming);
    blooming = 0;
    draw();
  }
  function draw() {
    if (!side) return;
    brushes.slice(0, 2).forEach(wipe);
    mask.clear();
    codes.forEach((code, i) => bake(code, i));
  }
  function set(next, { isQuick = true } = {}) {
    const isLonger = next.length >= codes.length && codes.every((code, i) => next[i] === code);
    const from = codes.length;
    if (!isLonger) {
      const same = codes.findIndex((code, i) => next[i] !== code);
      [...washes.keys()].filter((name) => parseInt(name, 10) >= same).forEach((name) => washes.delete(name));
    }
    codes = [...next];
    if (!isLonger || blooming) draw();
    else if (side) codes.slice(from).forEach((code, i) => bake(code, from + i, isQuick));
  }
  function resize(size) {
    const next = Math.round(Math.min(1500, size * Math.min(3, Math.max(1, window.devicePixelRatio || 1))));
    if (!next || next === side) return;
    side = next;
    [wash, ink, live].forEach((canvas) => Object.assign(canvas, { width: side, height: side }));
    draw();
  }
  return {
    set,
    resize,
    get codes() { return codes; },
    show(op, shown) {
      wipe(brushes[2]);
      if (!op?.points.length || !side) return undefined;
      return drawStroke(brushes[2], op, scale(), shown);
    },
    rub(op) {
      const points = op.points.slice(-3);
      brushes.slice(0, 2).forEach((brush) => drawStroke(brush, { ...op, points }, scale()));
    },
    hide: () => wipe(brushes[2]),
    canFill(point) {
      tried = { at: String(point), region: mask.fill(point) };
      return Boolean(tried.region);
    },
    ready: () => readyWash(),
    copy(most) {
      const size = Math.min(side, most);
      const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
      const brush = canvas.getContext('2d');
      brush.fillStyle = PAPER;
      brush.fillRect(0, 0, size, size);
      [wash, ink].forEach((layer) => brush.drawImage(layer, 0, 0, size, size));
      return canvas;
    },
    clear() {
      cancelAnimationFrame(blooming);
      blooming = 0;
      washes.clear();
      set([]);
      wipe(brushes[2]);
    },
  };
}

export function createPen(place, {
  sheet, toolOf, onLive, onStroke, onMove, onLift = () => {},
}) {
  let op;
  let isOn = false;
  let pointer;
  const spotOf = (event) => {
    const box = place.getBoundingClientRect();
    return [snap(((event.clientX - box.left) / box.width) * GRID), snap(((event.clientY - box.top) / box.height) * GRID)];
  };
  const isInside = (event) => {
    const box = place.getBoundingClientRect();
    return Math.abs(event.clientX - box.left - box.width / 2) < (box.width / 2) * MARGIN && Math.abs(event.clientY - box.top - box.height / 2) < (box.height / 2) * MARGIN;
  };
  const codeOf = (some) => encode({ ...some, points: simplify(some.points, LOOSE) });

  function start(point) {
    op = { ...toolOf(), points: [point] };
    if (op.tool === 'wash') {
      const code = encode(op);
      op = undefined;
      onStroke(code);
      return;
    }
    refresh(0);
  }
  function refresh(far) {
    if (op.tool === 'eraser') sheet.rub(op);
    else sheet.show(op);
    onLive(op, far);
  }
  function reach(point) {
    if (!op) return 0;
    const before = op.points.at(-1);
    const far = Math.hypot(point[0] - before[0], point[1] - before[1]);
    if (far < 1.5) return 0;
    op.points.push(point);
    if (op.points.length > CHUNK || (op.points.length % 40 === 0 && codeOf(op).length > MOST)) {
      const next = { ...op, points: [point] };
      finish();
      op = next;
    }
    return far;
  }
  function finish() {
    if (!op) return;
    const some = op;
    op = undefined;
    sheet.hide();
    onStroke(codeOf(some));
    onLift();
  }
  place.addEventListener('pointerdown', (event) => {
    if (!isOn || pointer !== undefined || event.button) return;
    event.preventDefault();
    place.focus({ preventScroll: true });
    pointer = event.pointerId;
    place.setPointerCapture(pointer);
    start(spotOf(event));
  });
  place.addEventListener('pointermove', (event) => {
    onMove?.(isOn ? spotOf(event) : undefined, event.pointerType, isInside(event));
    if (event.pointerId !== pointer || !op) return;
    const list = event.getCoalescedEvents?.() ?? [];
    let far = 0;
    (list.length ? list : [event]).forEach((some) => { far += reach(spotOf(some)); });
    if (far && op) refresh(far);
  });
  const lift = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    finish();
  };
  place.addEventListener('pointerup', lift);
  place.addEventListener('pointercancel', lift);
  place.addEventListener('lostpointercapture', lift);
  place.addEventListener('touchstart', (event) => { if (isOn) event.preventDefault(); }, { passive: false });

  return {
    get isBusy() { return Boolean(op); },
    toggle(value) {
      isOn = value;
      if (!value && op) finish();
      if (!value) pointer = undefined;
    },
    start,
    move(point) {
      const far = reach(point);
      if (far && op) refresh(far);
    },
    finish,
  };
}

const PAUSE = 70;
export function createReplay(sheet, { onTip = () => {}, onSpeed = () => {} } = {}) {
  let turn = 0;
  return {
    stop() {
      turn += 1;
      sheet.hide();
      onSpeed();
      onTip();
    },
    async play(codes, { lasts = 4200, quick = 1 } = {}) {
      turn += 1;
      const own = turn;
      sheet.clear();
      const ops = codes.map(decode);
      const longs = ops.map(({ points }) => Math.max(40, points.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0), 0)));
      const all = longs.reduce((sum, long) => sum + long, 0);
      const span = Math.max(1200, Math.min(lasts, 700 + codes.length * 260)) / quick;
      for (const [i, op] of ops.entries()) {
        const time = Math.max(60, (longs[i] / all) * span);
        if (op.tool !== 'wash') {
          const lengths = lengthsOf(op.points);
          onSpeed(op, longs[i] / (time / 1000));
          await new Promise((resolve) => {
            const start = performance.now();
            const step = (now) => {
              if (own !== turn) return resolve();
              const part = Math.min(1, (now - start) / time);
              const spot = placeAt(lengths, part * lengths.at(-1));
              if (op.tool === 'eraser') {
                const points = op.points.slice(0, Math.floor(spot) + 1);
                sheet.rub({ ...op, points });
                onTip(points.at(-1), op);
              } else onTip(sheet.show(op, spot), op);
              return part < 1 ? requestAnimationFrame(step) : resolve();
            };
            requestAnimationFrame(step);
          });
          if (own === turn) onSpeed();
        }
        if (own !== turn) return false;
        sheet.set(codes.slice(0, i + 1), { isQuick: false });
        sheet.hide();
        await new Promise((resolve) => { setTimeout(resolve, op.tool === 'wash' ? 260 / quick : PAUSE / quick); });
        if (own !== turn) return false;
      }
      onTip();
      return true;
    },
  };
}

export function pictureOf(codes, side, { edge = 0 } = {}) {
  const place = document.createElement('div');
  const sheet = createSheet(place);
  const canvas = Object.assign(document.createElement('canvas'), { width: side + edge * 2, height: side + edge * 2 });
  const brush = canvas.getContext('2d');
  sheet.set(codes);
  sheet.resize(side / Math.min(3, Math.max(1, window.devicePixelRatio || 1)));
  brush.drawImage(paintPaper(canvas.width), 0, 0);
  [...place.children].slice(0, 2).forEach((layer) => brush.drawImage(layer, edge, edge, side, side));
  return canvas;
}
