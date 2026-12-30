import { decode } from './sketch-ink.js';

const SLOWEST = 420;
const CATCH = 0.24;
const MANY = 4;

export function lengthsOf(points) {
  let sum = 0;
  return points.map(([x, y], i) => {
    if (i) sum += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    return sum;
  });
}
export function placeAt(lengths, long) {
  const next = lengths.findIndex((some) => some >= long);
  if (next < 0) return lengths.length - 1;
  if (!next) return 0;
  const before = lengths[next - 1];
  return next - 1 + (long - before) / (lengths[next] - before || 1);
}

export function createFollower(sheet, { reducedMotion, onTip, onSpeed }) {
  let goal = [];
  let live;
  let shown = 0;
  let index = -1;
  let frame = 0;
  let last = 0;

  const rest = () => {
    onTip();
    onSpeed();
  };
  function step(now) {
    frame = 0;
    const passed = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const at = sheet.codes.length;
    const code = goal[at];
    const shape = code ?? (live?.i === at ? live.code : undefined);
    if (!shape) {
      sheet.hide();
      rest();
      return;
    }
    if (index !== at) [index, shown] = [at, 0];
    const op = decode(shape);
    const lengths = lengthsOf(op.points);
    const all = lengths.at(-1);
    const far = Math.max(0, all - shown);
    const speed = Math.max(SLOWEST, far / CATCH);
    shown = Math.min(all, shown + speed * passed);
    const isBaked = code !== undefined && (shown >= all || op.tool === 'wash');
    if (isBaked) {
      sheet.set(goal.slice(0, at + 1), { isQuick: false });
      sheet.hide();
    } else {
      const spot = placeAt(lengths, shown);
      if (op.tool === 'eraser') {
        const points = op.points.slice(0, Math.max(1, Math.floor(spot) + 1));
        sheet.rub({ ...op, points });
        onTip(points.at(-1), op);
      } else onTip(sheet.show(op, spot), op);
    }
    onSpeed(op, far > 0 ? speed : 0);
    if (isBaked || far > 0) frame = requestAnimationFrame(step);
  }
  const stir = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  return {
    set(codes, isQuick = false) {
      const own = sheet.codes;
      const isSame = own.every((code, i) => codes[i] === code);
      goal = codes;
      if (live && live.i < codes.length) live = undefined;
      if (isQuick || !isSame || reducedMotion.matches || document.hidden || codes.length - own.length > MANY) {
        cancelAnimationFrame(frame);
        frame = 0;
        const known = isQuick || !isSame || reducedMotion.matches || document.hidden ? codes : codes.slice(0, -1);
        sheet.set(known);
        sheet.hide();
        rest();
      }
      if (codes.length > sheet.codes.length || live) stir();
    },
    live(i, code) {
      if (i < goal.length || reducedMotion.matches) return;
      live = { i, code };
      stir();
    },
    stop() {
      cancelAnimationFrame(frame);
      [frame, live, goal, index] = [0, undefined, [], -1];
      sheet.hide();
      rest();
    },
  };
}
