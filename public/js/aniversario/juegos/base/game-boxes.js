import { paintDisc, paintPanel } from '../tableros/four-paint.js';
import { carve, castShadow, cutPieces } from '../rompecabezas/puzzle-cut.js';
import { SOFT } from '../../comun/sharpness.js';

const [WIDE, TALL] = [560, 700];
const DENSITY = 0.75 * Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';

const COATS = {
  puzzle: { side: '#33508f', shade: '22, 30, 70' },
  cards: { side: '#c04a2b', shade: '92, 28, 10' },
  four: { side: '#2459b0', shade: '12, 34, 82' },
  chess: { side: '#77502f', shade: '44, 28, 16', coat: ['#f3e6cd', '#c39a68'] },
  draughts: { side: '#2c6e5f', shade: '12, 48, 40', coat: ['#e9f1e4', '#8db9a6'] },
  reversi: { side: '#c07f22', shade: '74, 42, 8', coat: ['#ffe9b8', '#eda94c'] },
  mancala: { side: '#a65f2a', shade: '78, 38, 12', coat: ['#ffe6c4', '#dd9a58'] },
  path: { side: '#1f86ab', shade: '8, 56, 80', coat: ['#dcf2ff', '#62b9da'] },
  parchis: { side: '#6a48b8', shade: '42, 26, 92', coat: ['#e0d4ff', '#9670dd'] },
  domino: { side: '#2b4d86', shade: '16, 34, 68', coat: ['#dbe6f6', '#6d8fc4'] },
  fleet: { side: '#1f62b4', shade: '10, 42, 92', coat: ['#cfe6ff', '#6f92f2'] },
  tower: { side: '#c58238', shade: '92, 52, 14', coat: ['#ffe8c4', '#eeb064'] },
  twentyone: { side: '#0d6a54', shade: '4, 46, 38', coat: ['#2f9c7c', '#0b4e40'] },
  monopoly: { side: '#138071', shade: '6, 62, 56', coat: ['#dff3ec', '#6fbfae'] },
  culprit: { side: '#4c4ba8', shade: '30, 28, 78', coat: ['#e3e2ff', '#8482dc'] },
  room: { side: '#9c5434', shade: '68, 32, 18', coat: ['#ffe2b8', '#d8855e'] },
  golf: { side: '#2f8f48', shade: '12, 60, 28', coat: ['#d8f5b0', '#57b35c'] },
  pool: { side: '#14708a', shade: '6, 48, 62', coat: ['#c4ebf2', '#2c8ea6'] },
  sketch: { side: '#d39a24', shade: '88, 54, 8', coat: ['#fff3d6', '#f6c65c'] },
};

export const sideOf = (name) => COATS[name].side;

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
  shadow(context, 'rgba(6, 20, 26, .55)', 16, 4);
  lines.forEach((line, i) => context.fillText(line, 42, TALL - 92 - size * 0.86 * (lines.length - 1 - i)));
  context.letterSpacing = '0px';
  shadow(context, 'rgba(6, 20, 26, .55)', 8, 4);
  context.font = '600 30px Bricolage, sans-serif';
  context.fillText(note, 44, TALL - 40);
  context.shadowColor = 'transparent';
}

function darken(context, name, from) {
  const { shade } = COATS[name];
  const coat = context.createLinearGradient(0, TALL * from, 0, TALL);
  coat.addColorStop(0, `rgba(${shade}, 0)`);
  coat.addColorStop(0.5, `rgba(${shade}, .78)`);
  coat.addColorStop(1, `rgba(${shade}, .96)`);
  context.fillStyle = coat;
  context.fillRect(0, 0, WIDE, TALL);
}

function wear(context) {
  const light = context.createLinearGradient(0, 0, WIDE, TALL);
  light.addColorStop(0, 'rgba(255, 255, 255, .3)');
  light.addColorStop(0.3, 'rgba(255, 255, 255, .05)');
  light.addColorStop(1, 'rgba(8, 24, 30, .12)');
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
    context.strokeStyle = 'rgba(16, 26, 44, .62)';
    context.translate(-1.4, -1.8);
    context.stroke(piece.path);
    context.restore();
  });
  context.save();
  context.translate(loose.x, loose.y);
  context.fillStyle = '#27376b';
  context.fill(loose.path);
  context.clip(loose.path);
  shadow(context, 'rgba(6, 10, 28, .9)', 22, 9);
  context.lineWidth = 12;
  context.strokeStyle = '#18244c';
  context.stroke(loose.path);
  context.restore();

  darken(context, 'puzzle', 0.4);
  wear(context);

  const { face, board, margin } = carve(loose, { ...cut, picture: whole, width: WIDE, height: TALL, density: DENSITY, options: SOFT });
  context.save();
  context.translate(loose.x + cut.wide / 2 + 62, loose.y + cut.tall / 2 - 70);
  context.rotate(0.3);
  context.scale(1.12, 1.12);
  context.translate(-cut.wide / 2, -cut.tall / 2);
  castShadow(context, { blur: 22, drop: 20, color: 'rgba(8, 14, 34, .6)', density: DENSITY }, (some) => some.fill(loose.path));
  [board, face].forEach((layer) => context.drawImage(layer, -margin, -margin, layer.width / DENSITY, layer.height / DENSITY));
  context.restore();
  title(context, lines, note);
  return canvas;
}

function paintCards(pictures, lines, note) {
  const { canvas, context } = sheet();
  const coat = context.createLinearGradient(0, 0, WIDE * 0.5, TALL);
  coat.addColorStop(0, '#ff9f76');
  coat.addColorStop(0.36, '#e8623f');
  coat.addColorStop(1, '#9c3118');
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
    shadow(context, 'rgba(70, 22, 8, .5)', 30, 16);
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
  coat.addColorStop(0, '#d9ebff');
  coat.addColorStop(0.5, '#8fc0f5');
  coat.addColorStop(1, '#4a86d8');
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
  context.fillStyle = 'rgba(14, 34, 70, .6)';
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
  darken(context, 'four', 0.46);
  wear(context);
  title(context, lines, note);
  return canvas;
}

function paintStill(name, lines, note) {
  const { canvas, context } = sheet();
  const paint = (picture) => {
    const coat = context.createLinearGradient(0, 0, WIDE * 0.6, TALL);
    COATS[name].coat.forEach((color, i) => coat.addColorStop(i, color));
    context.fillStyle = coat;
    context.fillRect(0, 0, WIDE, TALL);
    if (picture) cover(context, picture, 0, 0, WIDE, TALL);
    darken(context, name, 0.52);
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
