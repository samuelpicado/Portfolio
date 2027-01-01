import { CELLS } from './sketch-fill.js';
import {
  COLORS, flatten, GRID, trace, WIDTHS,
} from './sketch-ink.js';

const GRAIN = 256;
const blank = (wide, tall = wide) => Object.assign(document.createElement('canvas'), { width: wide, height: tall });
const rgbOf = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const hash = (x, y) => {
  let value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
};
function cloud(x, y, size, turns) {
  const [cx, cy] = [Math.floor(x / size), Math.floor(y / size)];
  const [px, py] = [x / size - cx, y / size - cy].map((part) => part * part * (3 - 2 * part));
  const at = (ox, oy) => hash(((cx + ox) % turns + turns) % turns, ((cy + oy) % turns + turns) % turns + size * 97);
  return (at(0, 0) * (1 - px) + at(1, 0) * px) * (1 - py) + (at(0, 1) * (1 - px) + at(1, 1) * px) * py;
}

let teeth;
function toothOf() {
  if (teeth) return teeth;
  teeth = new Float32Array(GRAIN * GRAIN);
  for (let y = 0; y < GRAIN; y += 1) {
    for (let x = 0; x < GRAIN; x += 1) {
      teeth[y * GRAIN + x] = cloud(x, y, 2, 128) * 0.44 + cloud(x, y, 4, 64) * 0.34 + hash(x, y) * 0.22;
    }
  }
  return teeth;
}
const within = (value, low, high) => Math.min(high, Math.max(low, value));
const LOOKS = {
  pencil: {
    fine: 0.5,
    coats: [[1, (tooth) => within((tooth - 0.3) * 1.9, 0.06, 0.66)], [0.64, (tooth) => within(0.5 + (tooth - 0.3) * 1.3, 0.5, 0.95)]],
  },
  crayon: {
    fine: 0.66,
    coats: [[1, (tooth) => within((tooth - 0.47) * 6, 0, 0.9)], [0.8, (tooth) => within((tooth - 0.22) * 4.5, 0.24, 0.96)]],
  },
};
const grains = new Map();
function grainOf(tool, color, coat) {
  const name = `${tool}${color}.${coat}`;
  if (!grains.has(name)) {
    const canvas = blank(GRAIN);
    const brush = canvas.getContext('2d');
    const picture = brush.createImageData(GRAIN, GRAIN);
    const [red, green, blue] = rgbOf(COLORS[color][1]);
    const { data } = picture;
    const look = LOOKS[tool].coats[coat][1];
    toothOf().forEach((tooth, i) => {
      data[i * 4] = red;
      data[i * 4 + 1] = green;
      data[i * 4 + 2] = blue;
      data[i * 4 + 3] = look(tooth) * 255;
    });
    brush.putImageData(picture, 0, 0);
    grains.set(name, canvas);
  }
  return grains.get(name);
}

const TAU = Math.PI * 2;
const CORNER = 0.82;
function widthsOf(tool, { xs, ys, ats, all }, half) {
  const phase = (xs[0] * 7 + ys[0] * 13) % 61;
  const sway = (at) => Math.sin(at * 0.061 + phase) * 0.6 + Math.sin(at * 0.153 + phase * 2) * 0.4;
  if (tool === 'crayon') return ats.map((at) => half * (0.95 + sway(at) * 0.05));
  const thin = Math.min(half * 9, all * 0.4) || 1;
  const end = (far) => {
    const part = Math.min(1, far / thin);
    return 0.42 + 0.58 * part * (2 - part);
  };
  return ats.map((at) => half * Math.min(end(at), end(all - at)) * (1 + sway(at) * 0.1));
}
function ribbon(brush, { xs, ys }, wide, part, scale) {
  const many = xs.length;
  const dot = (i) => {
    const [x, y, r] = [xs[i] * scale, ys[i] * scale, wide[i] * part * scale];
    brush.moveTo(x + r, y);
    brush.arc(x, y, r, 0, TAU);
  };
  const [leftX, leftY, rightX, rightY] = [0, 1, 2, 3].map(() => new Float32Array(many));
  const close = (from, to) => {
    if (to <= from) return;
    brush.moveTo(rightX[from], rightY[from]);
    for (let i = from + 1; i <= to; i += 1) brush.lineTo(rightX[i], rightY[i]);
    for (let i = to; i >= from; i -= 1) brush.lineTo(leftX[i], leftY[i]);
    brush.closePath();
  };
  brush.beginPath();
  dot(0);
  if (many < 2) return;
  dot(many - 1);
  let from = 0;
  let [lastX, lastY] = [0, 0];
  for (let i = 0; i < many; i += 1) {
    const [a, b] = [Math.max(0, i - 1), Math.min(many - 1, i + 1)];
    const long = Math.hypot(xs[b] - xs[a], ys[b] - ys[a]) || 1;
    const [wayX, wayY] = [(xs[b] - xs[a]) / long, (ys[b] - ys[a]) / long];
    const r = wide[i] * part * scale;
    leftX[i] = xs[i] * scale - wayY * r;
    leftY[i] = ys[i] * scale + wayX * r;
    rightX[i] = xs[i] * scale + wayY * r;
    rightY[i] = ys[i] * scale - wayX * r;
    if (i) {
      const area = (rightX[i] - leftX[a]) * (rightY[a] - leftY[i]) - (rightX[a] - leftX[i]) * (rightY[i] - leftY[a]);
      const isCorner = wayX * lastX + wayY * lastY < CORNER;
      if (isCorner) dot(i);
      if (area > 0) {
        close(from, a);
        brush.moveTo(leftX[a], leftY[a]);
        brush.lineTo(leftX[i], leftY[i]);
        brush.lineTo(rightX[i], rightY[i]);
        brush.lineTo(rightX[a], rightY[a]);
        brush.closePath();
        from = i;
      } else if (isCorner) {
        close(from, i);
        from = i;
      }
    }
    lastX = wayX;
    lastY = wayY;
  }
  close(from, many - 1);
}

export function drawStroke(brush, { tool, color, size, points }, scale, shown) {
  if (LOOKS[tool]) {
    const half = Math.max(0.5 / scale, WIDTHS[tool][size] / 2);
    const spots = flatten(points, Math.max(5, half * 0.8), shown);
    const wide = widthsOf(tool, spots, half);
    brush.save();
    LOOKS[tool].coats.forEach(([part], coat) => {
      const pattern = brush.createPattern(grainOf(tool, color, coat), 'repeat');
      pattern.setTransform(new DOMMatrix().scale(Math.max(0.3, scale * LOOKS[tool].fine)));
      brush.fillStyle = pattern;
      ribbon(brush, spots, wide, part, scale);
      brush.fill();
    });
    brush.restore();
    return [spots.xs.at(-1), spots.ys.at(-1)];
  }
  brush.save();
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  brush.lineWidth = Math.max(1, WIDTHS[tool][size] * scale);
  if (tool === 'eraser') brush.globalCompositeOperation = 'destination-out';
  brush.strokeStyle = COLORS[color]?.[1] ?? '#000';
  const tip = trace(brush, points, scale, shown);
  brush.stroke();
  brush.restore();
  return tip;
}

let pools;
export function readyWash() {
  if (pools) return pools;
  pools = new Float32Array(CELLS * CELLS);
  for (let i = 0; i < pools.length; i += 1) {
    const [x, y] = [i % CELLS, Math.floor(i / CELLS)];
    pools[i] = (cloud(x, y, 46, 9) * 0.62 + cloud(x, y, 19, 21) * 0.38 - 0.5) * 0.34 + (hash(x, y) - 0.5) * 0.05;
  }
  return pools;
}
const EDGES = [0.2, 0.17, 0.1, 0.04, 0];

export function washOf(region, color) {
  const pool = readyWash();
  const canvas = blank(CELLS);
  const brush = canvas.getContext('2d');
  const picture = brush.createImageData(CELLS, CELLS);
  const [red, green, blue] = rgbOf(COLORS[color][1]);
  const deep = new Uint8Array(region.length);
  let edge = region;
  for (let turn = 1; turn < 5; turn += 1) {
    const next = new Uint8Array(region.length);
    for (let i = CELLS; i < region.length - CELLS; i += 1) next[i] = Number(edge[i] && edge[i - 1] && edge[i + 1] && edge[i - CELLS] && edge[i + CELLS]);
    for (let i = 0; i < region.length; i += 1) if (next[i]) deep[i] = turn;
    edge = next;
  }
  const { data } = picture;
  for (let i = 0; i < region.length; i += 1) {
    if (!region[i]) continue;
    const at = i * 4;
    data[at] = red;
    data[at + 1] = green;
    data[at + 2] = blue;
    data[at + 3] = Math.round(Math.max(0.3, Math.min(0.94, 0.6 + pool[i] + EDGES[deep[i]])) * 255);
  }
  brush.putImageData(picture, 0, 0);
  return canvas;
}

let wet;
function soak(layer, part, from) {
  wet ??= blank(CELLS);
  const brush = wet.getContext('2d');
  const [x, y] = from.map((value) => (value / GRID) * CELLS);
  const reach = CELLS * (0.06 + 1.66 * part ** 1.7);
  const coat = brush.createRadialGradient(x, y, Math.max(0, reach - CELLS * 0.16), x, y, reach);
  coat.addColorStop(0, '#000');
  coat.addColorStop(1, 'rgba(0, 0, 0, 0)');
  brush.globalCompositeOperation = 'copy';
  brush.drawImage(layer, 0, 0);
  brush.globalCompositeOperation = 'destination-in';
  brush.fillStyle = coat;
  brush.fillRect(0, 0, CELLS, CELLS);
  return wet;
}
export function drawWash(brush, wash, side, part = 1, from = undefined) {
  const layer = (some) => (part < 1 ? soak(some, part, from) : some);
  brush.save();
  brush.imageSmoothingQuality = 'high';
  brush.globalCompositeOperation = 'destination-out';
  brush.drawImage(layer(wash.shape), 0, 0, side, side);
  brush.globalCompositeOperation = 'source-over';
  brush.drawImage(layer(wash.canvas), 0, 0, side, side);
  brush.restore();
}
export function shapeOf(region) {
  const canvas = blank(CELLS);
  const brush = canvas.getContext('2d');
  const picture = brush.createImageData(CELLS, CELLS);
  region.forEach((isIn, i) => { if (isIn) picture.data[i * 4 + 3] = 255; });
  brush.putImageData(picture, 0, 0);
  return canvas;
}

export function paintPaper(side) {
  const canvas = blank(side);
  const brush = canvas.getContext('2d');
  const picture = brush.createImageData(side, side);
  const tooth = toothOf();
  for (let i = 0; i < side * side; i += 1) {
    const [x, y] = [i % side, Math.floor(i / side)];
    const shade = (tooth[(y % GRAIN) * GRAIN + (x % GRAIN)] - 0.5) * 9;
    const at = i * 4;
    picture.data[at] = 254 + shade * 0.5;
    picture.data[at + 1] = 250 + shade;
    picture.data[at + 2] = 244 + shade;
    picture.data[at + 3] = 255;
  }
  brush.putImageData(picture, 0, 0);
  brush.lineCap = 'round';
  brush.lineWidth = side / 620;
  for (let i = 0; i < 90; i += 1) {
    const [x, y, lean, bend] = [hash(i, 3) * side, hash(i, 11) * side, hash(i, 23) * TAU, (hash(i, 37) - 0.5) * 2.4];
    const long = side * (0.008 + hash(i, 41) * 0.02);
    brush.strokeStyle = i % 3 ? 'rgba(176, 140, 120, .13)' : 'rgba(255, 255, 255, .7)';
    brush.beginPath();
    brush.moveTo(x, y);
    brush.quadraticCurveTo(x + Math.cos(lean) * long, y + Math.sin(lean) * long, x + Math.cos(lean + bend) * long * 1.7, y + Math.sin(lean + bend) * long * 1.7);
    brush.stroke();
  }
  return canvas;
}
