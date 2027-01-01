export const GRID = 940;
export const COLORS = [
  ['tinta', '#2f1d33'], ['gris', '#8f8796'], ['blanco', '#ffffff'], ['café', '#8a5233'], ['piel', '#f3bf97'], ['rojo', '#e2293b'], ['naranja', '#ff8427'],
  ['amarillo', '#ffcf2e'], ['verde claro', '#7ccb46'], ['verde', '#1f8f5a'], ['celeste', '#5cc3ee'], ['azul', '#2b5fd6'], ['morado', '#8443c9'], ['rosa', '#ff5fae'],
];
export const TOOLS = ['pencil', 'marker', 'crayon', 'wash', 'eraser'];
export const WIDTHS = { pencil: [4, 7, 12], marker: [9, 18, 34], crayon: [16, 28, 46], eraser: [26, 52, 96] };

const SIGNS = Array.from({ length: 87 }, (_, i) => String.fromCharCode(40 + i)).filter((sign) => sign !== '\\');
const PLACE = new Map(SIGNS.map((sign, i) => [sign, i]));
const [NEAR, SPAN, LONG] = [37, 86, 75];

const far = (value) => SIGNS[LONG + Math.floor(value / SPAN)] + SIGNS[value % SPAN];
const step = (value, before) => (before !== undefined && Math.abs(value - before) <= NEAR ? SIGNS[value - before + NEAR] : far(value));

export function encode({
  tool, color = 0, size = 0, points,
}) {
  let text = SIGNS[TOOLS.indexOf(tool)] + SIGNS[color] + SIGNS[size];
  points.forEach(([x, y], i) => {
    const [bx, by] = points[i - 1] ?? [];
    text += step(x, bx) + step(y, by);
  });
  return text;
}
export function decode(text) {
  const points = [];
  let at = 3;
  const read = (before) => {
    const value = PLACE.get(text[at]);
    at += 1;
    if (value < LONG) return before + value - NEAR;
    at += 1;
    return (value - LONG) * SPAN + PLACE.get(text[at - 1]);
  };
  while (at < text.length) {
    const [bx, by] = points.at(-1) ?? [0, 0];
    points.push([read(bx), read(by)]);
  }
  return {
    tool: TOOLS[PLACE.get(text[0])], color: PLACE.get(text[1]), size: PLACE.get(text[2]), points,
  };
}

export const snap = (value) => Math.max(0, Math.min(GRID, Math.round(value)));

export function simplify(points, loose) {
  if (points.length < 3) return points;
  const kept = new Uint8Array(points.length);
  kept[0] = 1;
  kept[points.length - 1] = 1;
  const spans = [[0, points.length - 1]];
  while (spans.length) {
    const [from, to] = spans.pop();
    const [[ax, ay], [bx, by]] = [points[from], points[to]];
    const [dx, dy] = [bx - ax, by - ay];
    const long = dx * dx + dy * dy;
    let [most, found] = [loose * loose, -1];
    for (let i = from + 1; i < to; i += 1) {
      const [x, y] = points[i];
      const part = long ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
      const [ox, oy] = [x - ax - dx * part, y - ay - dy * part];
      const away = ox * ox + oy * oy;
      if (away > most) [most, found] = [away, i];
    }
    if (found < 0) continue;
    kept[found] = 1;
    spans.push([from, found], [found, to]);
  }
  return points.filter((_, i) => kept[i]);
}

export function squeeze(codes, most) {
  let list = codes;
  for (let loose = 2; loose < 14 && list.join('').length + list.length * 3 > most; loose += 1.5) {
    list = codes.map((code) => {
      const op = decode(code);
      return op.points.length < 4 ? code : encode({ ...op, points: simplify(op.points, loose) });
    });
  }
  while (list.length && list.join('').length + list.length * 3 > most) list = list.slice(0, -1);
  return list;
}

const SHARP = 0.2;
export function handlesOf(points) {
  return points.map(([x, y], i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (!before || !after) return [0, 0, 0, 0];
    const [ax, ay, bx, by] = [x - before[0], y - before[1], after[0] - x, after[1] - y];
    const [one, other] = [Math.hypot(ax, ay) || 1, Math.hypot(bx, by) || 1];
    const turn = (ax * bx + ay * by) / (one * other);
    if (turn < SHARP) return [(-ax / 3), (-ay / 3), bx / 3, by / 3];
    const [tx, ty] = [ax / one + bx / other, ay / one + by / other];
    const long = Math.hypot(tx, ty) || 1;
    return [(-tx / long) * one * 0.34, (-ty / long) * one * 0.34, (tx / long) * other * 0.34, (ty / long) * other * 0.34];
  });
}

export function flatten(points, gap, shown = points.length - 1) {
  const handles = handlesOf(points);
  let [lastX, lastY] = points[0];
  let sum = 0;
  const [xs, ys, ats] = [[lastX], [lastY], [0]];
  for (let i = 0; i < Math.min(points.length - 1, Math.ceil(shown)); i += 1) {
    const [from, to] = [points[i], points[i + 1]];
    const [ax, ay, bx, by] = [from[0] + handles[i][2], from[1] + handles[i][3], to[0] + handles[i + 1][0], to[1] + handles[i + 1][1]];
    const most = Math.min(1, shown - i);
    const many = Math.max(1, Math.ceil((Math.hypot(to[0] - from[0], to[1] - from[1]) * most) / gap));
    for (let k = 1; k <= many; k += 1) {
      const part = (k / many) * most;
      const rest = 1 - part;
      const [one, two, three, four] = [rest ** 3, 3 * rest * rest * part, 3 * rest * part * part, part ** 3];
      const [x, y] = [from[0] * one + ax * two + bx * three + to[0] * four, from[1] * one + ay * two + by * three + to[1] * four];
      const far = Math.hypot(x - lastX, y - lastY);
      if (far < 0.05) continue;
      sum += far;
      xs.push(x);
      ys.push(y);
      ats.push(sum);
      lastX = x;
      lastY = y;
    }
  }
  return { xs, ys, ats, all: sum };
}

export function trace(brush, points, scale, shown = points.length - 1) {
  const handles = handlesOf(points);
  const [x, y] = points[0];
  brush.beginPath();
  brush.moveTo(x * scale, y * scale);
  if (points.length === 1 || shown <= 0) {
    brush.lineTo(x * scale + 0.01, y * scale);
    return points[0];
  }
  let tip = points[0];
  for (let i = 0; i < Math.min(points.length - 1, Math.ceil(shown)); i += 1) {
    const [from, to] = [points[i], points[i + 1]];
    let curve = [from[0] + handles[i][2], from[1] + handles[i][3], to[0] + handles[i + 1][0], to[1] + handles[i + 1][1], to[0], to[1]];
    const part = shown - i;
    if (part < 1) {
      const mix = (one, other) => one + (other - one) * part;
      const [ax, ay, bx, by, cx, cy] = curve;
      const [px, py, qx, qy, rx, ry] = [mix(from[0], ax), mix(from[1], ay), mix(ax, bx), mix(ay, by), mix(bx, cx), mix(by, cy)];
      const [sx, sy, tx, ty] = [mix(px, qx), mix(py, qy), mix(qx, rx), mix(qy, ry)];
      curve = [px, py, sx, sy, mix(sx, tx), mix(sy, ty)];
    }
    brush.bezierCurveTo(...curve.map((value) => value * scale));
    tip = [curve[4], curve[5]];
  }
  return tip;
}
