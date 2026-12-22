// Shared LED behaviour for the small heart and the heart-shaped tunnel rim.
// The palette, shimmer and blackout seeds mirror the welcome portal's letter O.

export const ledPalette = ['#ffd9ee', '#fff3fa', '#ffc4e6', '#ffb2dd', '#ffe7f5'];
export const ledLevels = [.37, .58, .51, .31, .42];

export function variation(seed) {
  const value = Math.sin(seed * 127.1 + 43.7) * 43758.5453;
  return value - Math.floor(value);
}

export function smooth(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function shimmer(time, index) {
  const position = time * (5.1 + index * .37);
  const slot = Math.floor(position);
  const start = variation(slot + index * 43);
  const end = variation(slot + index * 43 + 1);
  return start + (end - start) * smooth(position - slot);
}

export function blackoutAt(time, index, seed) {
  const period = 1.6;
  const segmentSeed = seed + index * 43;
  const shiftedTime = time + variation(segmentSeed) * period;
  const sample = segmentSeed + Math.floor(shiftedTime / period) * 17;
  const phase = shiftedTime % period;
  const start = .08 + variation(sample + 1) * .79;
  const end = start + .16 + variation(sample + 2) * .40;
  return variation(sample) > .21 && phase >= start && phase < end;
}

export function traceArc(context, arc, x, y, rx, ry) {
  arc.forEach((point, index) => {
    const px = x + point.x * rx;
    const py = y + point.y * ry;
    if (index) context.lineTo(px, py);
    else context.moveTo(px, py);
  });
}

export function traceLedPath(context, arcs, x, y, rx, ry) {
  context.beginPath();
  arcs.forEach(arc => {
    if (!arc.length) return;
    const first = arc[0];
    context.moveTo(x + first.x * rx, y + first.y * ry);
    for (let index = 1; index < arc.length; index++) {
      const point = arc[index];
      context.lineTo(x + point.x * rx, y + point.y * ry);
    }
  });
}
