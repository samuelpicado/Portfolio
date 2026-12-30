import { CELLS } from './sketch-fill.js';
import { COLORS, trace, WIDTHS, GRID } from './sketch-ink.js';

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
const LOOKS = {
  pencil: (tooth) => 0.5 + Math.min(0.46, Math.max(0, (tooth - 0.3) * 1.5)),
  crayon: (tooth) => Math.min(0.97, Math.max(0, (tooth - 0.26) * 4.4)),
};
const grains = new Map();
function grainOf(tool, color) {
  const name = `${tool}${color}`;
  if (!grains.has(name)) {
    const canvas = blank(GRAIN);
    const brush = canvas.getContext('2d');
    const picture = brush.createImageData(GRAIN, GRAIN);
    const [red, green, blue] = rgbOf(COLORS[color][1]);
    toothOf().forEach((tooth, i) => picture.data.set([red, green, blue, Math.round(LOOKS[tool](tooth) * 255)], i * 4));
    brush.putImageData(picture, 0, 0);
    grains.set(name, canvas);
  }
  return grains.get(name);
}

export function drawStroke(brush, { tool, color, size, points }, scale, shown) {
  brush.save();
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  brush.lineWidth = Math.max(1, WIDTHS[tool][size] * scale);
  if (tool === 'eraser') brush.globalCompositeOperation = 'destination-out';
  if (LOOKS[tool]) {
    const pattern = brush.createPattern(grainOf(tool, color), 'repeat');
    pattern.setTransform(new DOMMatrix().scale(Math.max(0.42, scale * 0.86)));
    brush.strokeStyle = pattern;
  } else brush.strokeStyle = COLORS[color]?.[1] ?? '#000';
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

export function drawWash(brush, wash, side, part = 1, from = undefined) {
  brush.save();
  if (part < 1) {
    const [x, y] = from.map((value) => (value / GRID) * side);
    brush.beginPath();
    brush.arc(x, y, side * 1.5 * part * part + 2, 0, Math.PI * 2);
    brush.clip();
  }
  brush.imageSmoothingQuality = 'high';
  brush.globalCompositeOperation = 'destination-out';
  brush.drawImage(wash.shape, 0, 0, side, side);
  brush.globalCompositeOperation = 'source-over';
  brush.drawImage(wash.canvas, 0, 0, side, side);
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
    const shade = (tooth[(y % GRAIN) * GRAIN + (x % GRAIN)] - 0.5) * 9 + (hash(x >> 1, (y >> 4) + 71) > 0.996 ? -9 : 0);
    picture.data.set([254 + shade * 0.5, 250 + shade, 244 + shade, 255], i * 4);
  }
  brush.putImageData(picture, 0, 0);
  return canvas;
}
