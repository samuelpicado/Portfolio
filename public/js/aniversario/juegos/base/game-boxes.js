import { paintDisc, paintPanel } from '../tableros/four-paint.js';
import { carve, castShadow, cutPieces } from '../rompecabezas/puzzle-cut.js';
import { SOFT } from '../../comun/sharpness.js';

const [WIDE, TALL] = [560, 700];
const DENSITY = 0.75 * Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';

function sheet() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE * DENSITY;
  canvas.height = TALL * DENSITY;
  const context = canvas.getContext('2d', SOFT);
  context.imageSmoothingQuality = 'high';
  context.scale(DENSITY, DENSITY);
  return { canvas, context };
}

function shadow(context, color, blur, drop) {
  context.shadowColor = color;
  context.shadowBlur = blur * DENSITY;
  context.shadowOffsetY = drop * DENSITY;
}

function cover(context, picture, x, y, width, height) {
  const zoom = Math.max(width / picture.naturalWidth, height / picture.naturalHeight);
  const [wide, tall] = [width / zoom, height / zoom];
  context.drawImage(picture, (picture.naturalWidth - wide) / 2, (picture.naturalHeight - tall) / 2, wide, tall, x, y, width, height);
}

function title(context, lines, note) {
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  let size = 118;
  const face = (value) => `400 ${value}px "Archivo Black", Bricolage, sans-serif`;
  context.font = face(size);
  size = Math.min(size, (size * (WIDE - 88)) / Math.max(...lines.map((line) => context.measureText(line).width)));
  context.font = face(size);
  context.letterSpacing = `${-size * 0.035}px`;
  context.fillStyle = '#fff';
  shadow(context, 'rgba(60, 6, 44, .55)', 16, 4);
  lines.forEach((line, i) => context.fillText(line, 42, TALL - 92 - size * 0.86 * (lines.length - 1 - i)));
  context.letterSpacing = '0px';
  shadow(context, 'rgba(60, 6, 44, .55)', 8, 4);
  context.font = '600 30px Bricolage, sans-serif';
  context.fillText(note, 44, TALL - 40);
  context.shadowColor = 'transparent';
}

function wear(context) {
  const light = context.createLinearGradient(0, 0, WIDE, TALL);
  light.addColorStop(0, 'rgba(255, 255, 255, .3)');
  light.addColorStop(0.3, 'rgba(255, 255, 255, .05)');
  light.addColorStop(1, 'rgba(48, 6, 36, .12)');
  context.fillStyle = light;
  context.fillRect(0, 0, WIDE, TALL);
  context.strokeStyle = 'rgba(255, 255, 255, .5)';
  context.lineWidth = 3;
  context.strokeRect(1.5, 1.5, WIDE - 3, TALL - 3);
}

function paintPuzzle([picture], lines, note) {
  const { canvas, context } = sheet();
  const { canvas: whole, context: under } = sheet();
  cover(under, picture, 0, 0, WIDE, TALL);
  context.drawImage(whole, 0, 0, WIDE, TALL);
  const cut = cutPieces({ columns: 4, rows: 5, width: WIDE, height: TALL, seed: 7 });
  const loose = cut.pieces[6];
  cut.pieces.forEach((piece) => {
    context.save();
    context.translate(piece.x, piece.y);
    context.lineWidth = 3;
    context.strokeStyle = 'rgba(255, 255, 255, .5)';
    context.translate(1.4, 1.8);
    context.stroke(piece.path);
    context.lineWidth = 2.6;
    context.strokeStyle = 'rgba(52, 8, 40, .62)';
    context.translate(-1.4, -1.8);
    context.stroke(piece.path);
    context.restore();
  });
  context.save();
  context.translate(loose.x, loose.y);
  context.fillStyle = '#7d1457';
  context.fill(loose.path);
  context.clip(loose.path);
  shadow(context, 'rgba(30, 0, 22, .9)', 22, 9);
  context.lineWidth = 12;
  context.strokeStyle = '#5a0d3e';
  context.stroke(loose.path);
  context.restore();

  const shade = context.createLinearGradient(0, TALL * 0.4, 0, TALL);
  shade.addColorStop(0, 'rgba(84, 10, 62, 0)');
  shade.addColorStop(0.45, 'rgba(84, 10, 62, .74)');
  shade.addColorStop(1, 'rgba(84, 10, 62, .95)');
  context.fillStyle = shade;
  context.fillRect(0, 0, WIDE, TALL);
  wear(context);

  const { face, board, margin } = carve(loose, { ...cut, picture: whole, width: WIDE, height: TALL, density: DENSITY, options: SOFT });
  context.save();
  context.translate(loose.x + cut.wide / 2 + 62, loose.y + cut.tall / 2 - 70);
  context.rotate(0.3);
  context.scale(1.12, 1.12);
  context.translate(-cut.wide / 2, -cut.tall / 2);
  castShadow(context, { blur: 22, drop: 20, color: 'rgba(40, 2, 30, .6)', density: DENSITY }, (some) => some.fill(loose.path));
  [board, face].forEach((layer) => context.drawImage(layer, -margin, -margin, layer.width / DENSITY, layer.height / DENSITY));
  context.restore();
  title(context, lines, note);
  return canvas;
}

function paintCards(pictures, lines, note) {
  const { canvas, context } = sheet();
  const coat = context.createLinearGradient(0, 0, WIDE * 0.5, TALL);
  coat.addColorStop(0, '#ff4fc6');
  coat.addColorStop(0.36, '#e2059f');
  coat.addColorStop(1, '#8f0a63');
  context.fillStyle = coat;
  context.fillRect(0, 0, WIDE, TALL);
  const heart = new Path2D(HEART);
  context.fillStyle = 'rgba(255, 255, 255, .13)';
  for (let row = 0; row < 9; row += 1) {
    for (let column = -1; column < 7; column += 1) {
      context.save();
      context.translate(column * 92 + (row % 2) * 46 + 30, row * 80 + 28);
      context.scale(0.42, 0.42);
      context.fill(heart);
      context.restore();
    }
  }
  wear(context);
  [[164, 210, -0.17, 0], [WIDE - 168, 236, 0.13, 0]].forEach(([x, y, lean, which]) => {
    const [wide, tall] = [232, 283];
    context.save();
    context.translate(x, y);
    context.rotate(lean);
    shadow(context, 'rgba(50, 2, 36, .55)', 30, 16);
    context.fillStyle = '#fffaf5';
    context.beginPath();
    context.roundRect(-wide / 2, -tall / 2, wide, tall, 16);
    context.fill();
    context.shadowColor = 'transparent';
    context.beginPath();
    context.roundRect(-wide / 2 + 13, -tall / 2 + 13, wide - 26, tall - 26, 8);
    context.clip();
    cover(context, pictures[which], -wide / 2 + 13, -tall / 2 + 13, wide - 26, tall - 26);
    context.restore();
  });
  title(context, lines, note);
  return canvas;
}

const LAID = [
  [0, 0, 'chrome'], [1, 0, 'rose'], [2, 0, 'chrome'], [3, 0, 'rose'], [4, 0, 'chrome'], [5, 0, 'rose'],
  [1, 1, 'chrome'], [2, 1, 'rose'], [3, 1, 'chrome'], [4, 1, 'chrome'], [2, 2, 'chrome'], [3, 2, 'rose'], [4, 2, 'chrome'], [4, 3, 'rose'],
];

function paintFour([picture], lines, note) {
  const { canvas, context } = sheet();
  const coat = context.createLinearGradient(0, 0, WIDE * 0.4, TALL);
  coat.addColorStop(0, '#ffd3e6');
  coat.addColorStop(0.5, '#ff9ccc');
  coat.addColorStop(1, '#f06db2');
  context.fillStyle = coat;
  context.fillRect(0, 0, WIDE, TALL);
  const cell = 96;
  context.save();
  context.translate(-34, 60);
  context.rotate(-0.09);
  context.save();
  context.beginPath();
  context.rect(0, 0, cell * 7, cell * 6);
  context.clip();
  cover(context, picture, 0, 0, cell * 7, cell * 6);
  context.fillStyle = 'rgba(58, 12, 52, .6)';
  context.fillRect(0, 0, cell * 7, cell * 6);
  context.restore();
  LAID.forEach(([column, row, name], i) => {
    const { canvas: coin, side } = paintDisc(name, cell * 0.455, DENSITY, SOFT);
    context.save();
    context.translate((column + 0.5) * cell, (4.5 - row) * cell);
    context.rotate(((i * 7) % 5) * 0.09 - 0.18);
    context.drawImage(coin, -side / 2, -side / 2, side, side);
    context.restore();
  });
  paintPanel(context, cell);
  context.restore();
  const shade = context.createLinearGradient(0, TALL * 0.46, 0, TALL);
  shade.addColorStop(0, 'rgba(62, 10, 54, 0)');
  shade.addColorStop(0.46, 'rgba(62, 10, 54, .86)');
  shade.addColorStop(1, 'rgba(62, 10, 54, .98)');
  context.fillStyle = shade;
  context.fillRect(0, 0, WIDE, TALL);
  wear(context);
  title(context, lines, note);
  return canvas;
}

const COATS = {
  chess: ['#f1eaf6', '#a493b8'],
  draughts: ['#ffd3e6', '#ef79b5'],
  reversi: ['#ffe9b8', '#eda94c'],
  mancala: ['#ffc0de', '#df4ba2'],
  parchis: ['#d9c6ff', '#8f5bdc'],
  path: ['#ffd9ea', '#f05aac'],
  domino: ['#ffeaf4', '#f59cc8'],
  fleet: ['#cfe6ff', '#6f92f2'],
  tower: ['#ffd3c4', '#f3857a'],
  twentyone: ['#2f9c7c', '#0b4e40'],
  monopoly: ['#ffe1ee', '#f46bb4'],
  culprit: ['#f3dcff', '#a95fd0'],
  room: ['#ffe2b8', '#d8735e'],
  golf: ['#d8f5b0', '#57b35c'],
  pool: ['#ffc4df', '#a02a72'],
  sketch: ['#fff3d6', '#f3a4bd'],
};

function paintStill(name, lines, note) {
  const { canvas, context } = sheet();
  const paint = (picture) => {
    const coat = context.createLinearGradient(0, 0, WIDE * 0.6, TALL);
    COATS[name].forEach((color, i) => coat.addColorStop(i, color));
    context.fillStyle = coat;
    context.fillRect(0, 0, WIDE, TALL);
    if (picture) cover(context, picture, 0, 0, WIDE, TALL);
    const shade = context.createLinearGradient(0, TALL * 0.52, 0, TALL);
    shade.addColorStop(0, 'rgba(74, 10, 60, 0)');
    shade.addColorStop(0.5, 'rgba(74, 10, 60, .78)');
    shade.addColorStop(1, 'rgba(74, 10, 60, .96)');
    context.fillStyle = shade;
    context.fillRect(0, 0, WIDE, TALL);
    wear(context);
    title(context, lines, note);
  };
  paint();
  const picture = new Image();
  picture.src = new URL(`../../../../assets/imagenes/juegos/${name}.webp`, import.meta.url);
  picture.decode().then(() => paint(picture), () => {});
  return canvas;
}

const PAINTERS = { puzzle: paintPuzzle, cards: paintCards, four: paintFour };
export const paintLid = (name, pictures, lines, note) => (PAINTERS[name] ? PAINTERS[name](pictures, lines, note) : paintStill(name, lines, note));
