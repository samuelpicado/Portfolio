export const TAU = Math.PI * 2;

// The classic heart curve, normalized to x [-1, 1] and y [-0.89, 0.89].
const verticalCenter = 2.75 / 16;

export function heartPoint(angle) {
  const sine = Math.sin(angle);
  const x = sine ** 3;
  const y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle)
    - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 16 - verticalCenter;
  return { x, y };
}

// Every glow layer traces the same few outlines on every frame.
const outlines = new Map();

export function heartPoints(steps = 200) {
  if (!outlines.has(steps)) {
    outlines.set(steps, Array.from({ length: steps }, (_, index) => heartPoint(index / steps * TAU)));
  }
  return outlines.get(steps);
}

export function traceHeart(context, x, y, rx, ry, steps = 160) {
  const points = heartPoints(steps);
  context.beginPath();
  points.forEach((point, index) => {
    const px = x + point.x * rx;
    const py = y + point.y * ry;
    if (index) context.lineTo(px, py);
    else context.moveTo(px, py);
  });
  context.closePath();
}

function pointAtDistance(points, lengths, distance) {
  const total = lengths[points.length];
  const d = ((distance % total) + total) % total;
  let index = 1;
  while (index < lengths.length && lengths[index] < d) index++;
  const previous = points[(index - 1) % points.length];
  const next = points[index % points.length];
  const span = lengths[index] - lengths[index - 1] || 1;
  const t = (d - lengths[index - 1]) / span;
  return {
    x: previous.x + (next.x - previous.x) * t,
    y: previous.y + (next.y - previous.y) * t,
  };
}

export function heartArcs({ steps = 220, count = 5, gap = .016, samples = 40 } = {}) {
  const points = heartPoints(steps);
  const lengths = [0];
  for (let index = 1; index <= points.length; index++) {
    const previous = points[index - 1];
    const next = points[index % points.length];
    lengths.push(lengths[index - 1] + Math.hypot(next.x - previous.x, next.y - previous.y));
  }

  const total = lengths[points.length];
  const gapLength = total * gap;
  const span = total / count;
  const arcs = [];

  for (let index = 0; index < count; index++) {
    const from = index * span + gapLength / 2;
    const to = (index + 1) * span - gapLength / 2;
    const arc = [];
    for (let sample = 0; sample <= samples; sample++) {
      arc.push(pointAtDistance(points, lengths, from + (to - from) * sample / samples));
    }
    arcs.push(arc);
  }

  return arcs;
}
