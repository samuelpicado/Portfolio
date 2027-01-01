import { dice } from '../../comun/dice.js';

const TAB = 0.1;
const JITTER = 0.034;
const THICK = 2.4;
const MARGIN = 0.34;
const MISSING = 6;

export function gridFor(count, ratio) {
  let best;
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.floor(count / columns);
    const off = Math.abs(Math.log((ratio * rows) / columns)) + (1 - (columns * rows) / count) * MISSING;
    if (!best || off < best.off) best = { columns, rows, off };
  }
  return best;
}

export function drawLots(columns, rows, seed) {
  const roll = dice(seed);
  const lot = () => ({ side: roll() < 0.5 ? -1 : 1, bends: Array.from({ length: 5 }, () => roll(-JITTER, JITTER)) });
  return {
    level: Array.from({ length: rows + 1 }, () => Array.from({ length: columns }, lot)),
    upright: Array.from({ length: columns + 1 }, () => Array.from({ length: rows }, lot)),
  };
}

export function edgePoints({ side, bends: [a, b, c, d, e] }, length, unit) {
  const across = unit / length;
  return [
    [0, 0], [0.2, a], [0.5 + (b + d) * across, -TAB + c],
    [0.5 + (b - TAB) * across, TAB + c], [0.5 + (b - TAB * 2 - d) * across, TAB * 3 + c],
    [0.5 + (b + TAB * 2 - d) * across, TAB * 3 + c], [0.5 + (b + TAB) * across, TAB + c],
    [0.5 + (b + d) * across, -TAB + c], [0.8, e], [1, 0],
  ].map(([along, out]) => [along * length, out * side * unit]);
}

export function cutPieces({ columns, rows, width, height, seed }) {
  const [wide, tall] = [width / columns, height / rows];
  const unit = Math.min(wide, tall);
  const lots = drawLots(columns, rows, seed);
  const pieces = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const path = new Path2D();
      const walk = (lot, isFlat, length, place, isBack) => {
        const points = isFlat ? [[0, 0], [length, 0]] : edgePoints(lot, length, unit);
        if (isBack) points.reverse();
        const [, ...rest] = points.map(place);
        if (isFlat) path.lineTo(...rest[0]);
        else for (let i = 0; i < 9; i += 3) path.bezierCurveTo(...rest[i], ...rest[i + 1], ...rest[i + 2]);
      };
      path.moveTo(0, 0);
      walk(lots.level[row][column], row === 0, wide, ([x, y]) => [x, y]);
      walk(lots.upright[column + 1][row], column === columns - 1, tall, ([y, x]) => [wide + x, y]);
      walk(lots.level[row + 1][column], row === rows - 1, wide, ([x, y]) => [x, tall + y], true);
      walk(lots.upright[column][row], column === 0, tall, ([y, x]) => [x, y], true);
      path.closePath();
      pieces.push({
        index: row * columns + column, column, row, x: column * wide, y: row * tall, path,
        isEdge: !row || !column || row === rows - 1 || column === columns - 1,
      });
    }
  }
  return { pieces, wide, tall, unit };
}

let linen;
function weave(context) {
  if (!linen) {
    linen = document.createElement('canvas');
    linen.width = 6;
    linen.height = 6;
    const thread = linen.getContext('2d');
    thread.fillStyle = 'rgba(255, 255, 255, .055)';
    thread.fillRect(0, 0, 6, 1);
    thread.fillRect(0, 3, 6, 1);
    thread.fillRect(0, 0, 1, 6);
    thread.fillRect(3, 0, 1, 6);
    thread.fillStyle = 'rgba(20, 30, 40, .05)';
    thread.fillRect(1, 1, 1, 1);
    thread.fillRect(4, 4, 1, 1);
  }
  return context.createPattern(linen, 'repeat');
}

function sheet(wide, tall, margin, density, options) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((wide + margin * 2) * density);
  canvas.height = Math.ceil((tall + margin * 2) * density);
  const context = canvas.getContext('2d', options);
  context.setTransform(density, 0, 0, density, margin * density, margin * density);
  return { canvas, context };
}

const FAR = 4000;
export function castShadow(context, { density, blur, drop, color }, trace) {
  context.save();
  context.shadowColor = color;
  context.shadowBlur = blur * density;
  context.shadowOffsetX = FAR * density;
  context.shadowOffsetY = drop * density;
  context.translate(-FAR, 0);
  context.fillStyle = '#000';
  trace(context);
  context.restore();
}

const LYING = { blur: 5, drop: 2.6, color: 'rgba(22, 44, 66, .46)' };

export function carve(piece, { wide, tall, unit, picture, width, height, density, options }) {
  const margin = Math.ceil(unit * MARGIN) + 8;
  const { canvas: board, context: brush } = sheet(wide, tall, margin, density, options);
  castShadow(brush, { ...LYING, density }, (shade) => shade.fill(piece.path));
  brush.translate(0, THICK);
  brush.fillStyle = '#c79b8c';
  brush.fill(piece.path);
  brush.translate(0, -THICK / 2);
  brush.fillStyle = '#e0bcae';
  brush.fill(piece.path);

  const { canvas, context } = sheet(wide, tall, margin, density, options);
  context.save();
  context.clip(piece.path);
  context.drawImage(picture, -piece.x, -piece.y, width, height);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = weave(context);
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(density, 0, 0, density, margin * density, margin * density);
  const deep = Math.max(1.3, Math.min(2.4, unit * 0.026));
  context.lineJoin = 'round';
  context.lineWidth = deep * 1.5;
  context.strokeStyle = 'rgba(20, 30, 40, .5)';
  context.translate(-deep * 0.42, -deep * 0.62);
  context.stroke(piece.path);
  context.strokeStyle = 'rgba(255, 255, 255, .62)';
  context.lineWidth = deep * 1.15;
  context.translate(deep * 0.9, deep * 1.3);
  context.stroke(piece.path);
  context.restore();
  context.lineWidth = 0.7;
  context.strokeStyle = 'rgba(24, 36, 48, .42)';
  context.stroke(piece.path);
  return { face: canvas, board, margin };
}
