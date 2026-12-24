import { isLeft, PAPER } from './album-pages.js';
import { dice } from './dice.js';
import { board, darkEdges, drawHeart, fit, grain, words } from './lobby-paint.js';
import { AT_HOME, EDGE } from './photos.js';

// The pages of the album, painted: cream paper, the prints with their corners or
// their washi tape, and what somebody wrote next to them.

const PLUM = '#431a3d';
const SOFT = 'rgba(67, 26, 61, .74)';
const CREAM = '#f5e8d6';
const SANS = '600 {}px Bricolage, "Segoe UI", sans-serif';
const TAPES = [['#f58fb6', 'dots'], ['#a99be8', 'lines'], ['#f0c46c', 'checks'], ['#8fcabb', 'lines'], ['#f4a58c', 'dots']];
const CORNERS = ['#c4306c', '#5b2a53', '#c9964a'];

const written = (day, options) => day.toLocaleDateString('es', options);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const monthOf = (day) => written(day, { month: 'long', year: 'numeric' });
// The days of a chapter, without saying the same year twice
function spanOf(from, to) {
  const [start, end] = [monthOf(from), monthOf(to)];
  if (start === end) return capital(start);
  return `De ${from.getFullYear() === to.getFullYear() ? written(from, { month: 'long' }) : start} a ${end}`;
}
const plural = (count, one, many) => `${count.toLocaleString('es')} ${count === 1 ? one : many}`;

// The size a text needs to fit in a width
function sizeFor(context, text, width, most, least, face) {
  context.font = (face ?? 'italic 400 {}px "Instrument Serif", Georgia, serif').replace('{}', most);
  return Math.max(least, Math.min(most, (most * width) / context.measureText(text).width));
}

// ---------------------------------------------------------------------------
// 1. The paper itself, one for each side, painted once
// ---------------------------------------------------------------------------
function paintPaper(width, left) {
  const [canvas, context] = board(width, Math.round((width * PAPER.height) / PAPER.width), CREAM);
  const { height } = canvas;
  grain(context, left ? 41 : 87, width * 2.4, 0.055);
  // Fibers
  const roll = dice(left ? 5 : 9);
  context.lineWidth = width / 900;
  for (let i = 0; i < 90; i += 1) {
    const [x, y, turn] = [roll(0, width), roll(0, height), roll(0, 6.28)];
    context.strokeStyle = `rgba(${roll() < 0.6 ? '150, 96, 70' : '255, 255, 255'}, ${roll(0.08, 0.22)})`;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + Math.cos(turn) * 9, y + Math.sin(turn) * 9, x + Math.cos(turn + 0.7) * 20, y + Math.sin(turn + 0.7) * 20);
    context.stroke();
  }
  darkEdges(context, 'rgba(120, 70, 44, .13)', width * 0.045);
  // It goes into the spine.
  const shade = left ? context.createLinearGradient(width, 0, width * 0.86, 0) : context.createLinearGradient(0, 0, width * 0.14, 0);
  [[0, 0.42], [0.3, 0.17], [1, 0]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(96, 44, 40, ${alpha})`));
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  return canvas;
}

// ---------------------------------------------------------------------------
// 2. What holds a print
// ---------------------------------------------------------------------------
function paintCorners(context, width, height, color, size = Math.min(64, height * 0.2)) {
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([right, down]) => {
    const [x, y] = [(right * width) / 2 + right * 5, (down * height) / 2 + down * 5];
    context.save();
    context.shadowColor = 'rgba(70, 20, 40, .35)';
    context.shadowBlur = 5;
    context.shadowOffsetY = 2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - right * size, y);
    context.lineTo(x, y - down * size);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.restore();
    // The fold of the paper it is made of
    context.strokeStyle = 'rgba(255, 255, 255, .34)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x - right * (size - 7), y - down * 2);
    context.lineTo(x - right * 2, y - down * (size - 7));
    context.stroke();
  });
}

function paintTape(context, x, y, lean, long, [color, kind]) {
  const tall = 44;
  context.save();
  context.translate(x, y);
  context.rotate(lean);
  context.beginPath();
  // Cut with a zigzag at both ends
  for (let i = 0; i <= 6; i += 1) context.lineTo(-long / 2 + (i % 2 ? 6 : 0), -tall / 2 + (tall * i) / 6);
  for (let i = 6; i >= 0; i -= 1) context.lineTo(long / 2 - (i % 2 ? 6 : 0), -tall / 2 + (tall * i) / 6);
  context.closePath();
  context.save();
  context.shadowColor = 'rgba(70, 20, 40, .22)';
  context.shadowBlur = 5;
  context.shadowOffsetY = 2;
  context.globalAlpha = 0.86;
  context.fillStyle = color;
  context.fill();
  context.restore();
  context.clip();
  context.fillStyle = 'rgba(255, 255, 255, .42)';
  if (kind === 'dots') {
    for (let i = 0; i < long / 18; i += 1) {
      context.beginPath();
      context.arc(-long / 2 + 10 + i * 18, i % 2 ? 9 : -9, 4, 0, Math.PI * 2);
      context.fill();
    }
  } else {
    context.save();
    context.rotate(kind === 'lines' ? 0.6 : 0);
    for (let i = -long; i < long; i += 17) context.fillRect(i, -long, 6, long * 2);
    if (kind === 'checks') for (let i = -34; i < 34; i += 17) context.fillRect(-long, i, long * 2, 6);
    context.restore();
  }
  context.restore();
}

// ---------------------------------------------------------------------------
// 3. A print on the page
// ---------------------------------------------------------------------------
function paintPicture(context, photo, picture, width, height) {
  if (picture) fit(context, picture, -width / 2, -height / 2, width, height);
  else {
    const sky = context.createLinearGradient(0, -height / 2, 0, height / 2);
    sky.addColorStop(0, '#f6cfdc');
    sky.addColorStop(1, '#e3a3bd');
    context.fillStyle = sky;
    context.fillRect(-width / 2, -height / 2, width, height);
  }
  context.strokeStyle = 'rgba(0, 0, 0, .1)';
  context.lineWidth = 2;
  context.strokeRect(-width / 2 + 1, -height / 2 + 1, width - 2, height - 2);
  if (!photo.video) return;
  const size = Math.min(58, height * 0.17);
  context.fillStyle = 'rgba(67, 26, 61, .56)';
  context.strokeStyle = '#fff';
  context.lineWidth = size * 0.09;
  context.beginPath();
  context.arc(0, 0, size, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = '#fff';
  context.beginPath();
  context.moveTo(-size * 0.28, -size * 0.42);
  context.lineTo(size * 0.48, 0);
  context.lineTo(-size * 0.28, size * 0.42);
  context.fill();
}

function paintPrint(context, print, picture) {
  const { width, height, photo } = print;
  const edge = EDGE * height;
  context.save();
  context.shadowColor = 'rgba(90, 40, 40, .4)';
  context.shadowBlur = 15;
  context.shadowOffsetY = 6;
  context.fillStyle = '#fffaf4';
  context.fillRect(-width / 2, -height / 2, width, height);
  context.restore();
  paintPicture(context, photo, picture, width - edge * 2, height - edge * 2);
}

function paintCaption(context, { photo, day, width, height, says }) {
  if (!says) return;
  const top = height / 2;
  const room = says === 'title' ? width : Math.max(width * 1.02, 190);
  // Where the day is already at the top, it is not said again.
  const date = says === 'title' ? '' : day ? written(day, { day: 'numeric', month: 'long' }) : photo.place;
  if (photo.title && width < 330 && !date) {
    let text = photo.title;
    const size = sizeFor(context, text, room, 36, 26);
    words(context, '', 0, 0, size);
    while (text.length > 4 && context.measureText(text).width > room * 1.04) text = `${text.slice(0, -2).trimEnd()}…`;
    words(context, text, 0, top + 10 + size * 0.8, size);
  } else if (photo.title) {
    let size = sizeFor(context, photo.title, room, 50, 1);
    let rows = [photo.title];
    if (size < 33) {
      // In two lines, as even as they can be
      const parts = photo.title.split(' ');
      const cuts = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(' '), parts.slice(i + 1).join(' ')]);
      cuts.sort((one, other) => Math.max(...one.map(({ length }) => length)) - Math.max(...other.map(({ length }) => length)));
      rows = cuts[0] ?? rows;
      size = Math.min(...rows.map((row) => sizeFor(context, row, room, 36, 27)));
    }
    rows.forEach((row, i) => {
      let text = row;
      words(context, '', 0, 0, size);
      while (text.length > 4 && context.measureText(text).width > room * 1.12) text = `${text.slice(0, -2).trimEnd()}…`;
      words(context, text, 0, top + 20 + size * (0.74 + i * 0.92), size);
    });
    if (date) words(context, date, 0, top + 50 + size * (0.74 + (rows.length - 1) * 0.9), 23, { face: SANS, color: SOFT });
  } else if (date) words(context, date, 0, top + 40, 25, { face: SANS, color: SOFT });
}

// ---------------------------------------------------------------------------
// 4. Small drawings by the photos
// ---------------------------------------------------------------------------
const DOODLES = [
  (context) => [[0, 0, 0.34, -0.2], [32, -26, 0.2, 0.3], [-20, -34, 0.15, -0.5]].forEach(([x, y, scale, lean]) => (
    drawHeart(context, x, y, scale, { stroke: '#e0227c', width: 3.2, lean })
  )),
  (context) => [[0, 0, 17], [32, -22, 10], [-24, -26, 8]].forEach(([x, y, size]) => {
    // A star with four points
    context.fillStyle = '#d99a2b';
    context.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2 - Math.PI / 2;
      if (!i) context.moveTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
      context.quadraticCurveTo(x, y, x + Math.cos(angle + Math.PI / 2) * size, y + Math.sin(angle + Math.PI / 2) * size);
    }
    context.fill();
  }),
  (context) => {
    context.strokeStyle = '#8b74e0';
    context.lineWidth = 3.4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-52, 6);
    for (let i = 0; i < 6; i += 1) context.quadraticCurveTo(-43 + i * 17, i % 2 ? 16 : -6, -35 + i * 17, 6);
    context.stroke();
  },
];

// Somewhere without photos or words, if there is any
function paintDoodles(context, prints, seed, opens) {
  const roll = dice(seed);
  let left = opens ? 0 : prints.length > 3 ? 1 : 2;
  for (let i = 0; i < 40 && left; i += 1) {
    const [x, y] = [roll(120, PAPER.width - 120), roll(80, PAPER.height - 80)];
    const free = prints.every((print) => (
      Math.abs(x - print.x) > print.width / 2 + 62 || y < print.y - print.height / 2 - 40 || y > print.y + print.height / 2 + 150
    ));
    if (!free) continue;
    context.save();
    context.translate(x, y);
    context.rotate(roll(-0.3, 0.3));
    DOODLES[Math.floor(roll(0, DOODLES.length))](context);
    context.restore();
    left = i % 2 ? 0 : left - 1;
  }
}

// ---------------------------------------------------------------------------
// 5. Each kind of page
// ---------------------------------------------------------------------------
const middleOf = (left) => PAPER.width / 2 + (left ? -14 : 14);

function paintFirst(context, { photo, years, count, from, to }, pictures, middle) {
  if (photo) {
    const ratio = Math.min(1.36, Math.max(0.78, photo.width / photo.height));
    const height = ratio > 1 ? 730 / ratio : 640;
    const print = { photo, width: height * ratio, height };
    context.save();
    context.translate(middle, 470);
    context.rotate(-0.045);
    paintPrint(context, print, pictures.get(photo));
    paintCorners(context, print.width, print.height, CORNERS[0], 78);
    context.restore();
  }
  words(context, years ? 'Nuestros años' : 'Nuestro álbum', middle, 978, 140);
  drawHeart(context, middle + 356, 862, 0.62, { fill: '#e0227c', lean: 0.24 });
  context.strokeStyle = 'rgba(196, 48, 108, .7)';
  context.lineWidth = 3;
  context.setLineDash([14, 10]);
  context.beginPath();
  context.moveTo(middle - 210, 1022);
  context.quadraticCurveTo(middle, 1046, middle + 210, 1022);
  context.stroke();
  context.setLineDash([]);
  words(context, plural(count, 'recuerdo', 'recuerdos'), middle, 1100, 34, { face: SANS, color: PLUM });
  if (from && to) words(context, spanOf(from, to), middle, 1146, 28, { face: SANS, color: SOFT });
}

function paintChapter(context, { chapter, photo, count, from, to }, pictures, middle) {
  // The photo is cut with the shape of a heart, and sewn to the page.
  const scale = 8.3;
  const [x, y] = [middle, 482];
  context.save();
  context.translate(x, y);
  context.rotate(-0.04);
  drawHeart(context, 0, 0, scale * 1.075, { fill: '#e8a9c2' });
  drawHeart(context, 0, 0, scale * 1.075, { stroke: 'rgba(120, 20, 66, .22)', width: 5 });
  context.save();
  context.clip(heartPath(scale));
  const picture = pictures.get(photo);
  if (picture) fit(context, picture, -42 * scale, -39 * scale, 84 * scale, 75 * scale);
  else {
    context.fillStyle = '#f3bdd2';
    context.fillRect(-42 * scale, -39 * scale, 84 * scale, 75 * scale);
  }
  context.restore();
  drawHeart(context, 0, 0, scale, { stroke: 'rgba(90, 20, 50, .24)', width: 5 });
  drawHeart(context, 0, 1, scale * 1.038, { stroke: '#fff6fa', width: 5.5, dash: [19, 14] });
  context.restore();
  const size = sizeFor(context, chapter.name, 760, 176, 80);
  words(context, chapter.name, middle, 984, size);
  drawHeart(context, middle - 300, 866, 0.3, { fill: '#e0227c', lean: -0.3 });
  drawHeart(context, middle + 322, 846, 0.42, { stroke: '#e0227c', width: 4, lean: 0.26 });
  if (from && to) words(context, spanOf(from, to), middle, 1056, 30, { face: SANS, color: SOFT });
  words(context, plural(count, 'recuerdo', 'recuerdos'), middle, 1102, 30, { face: SANS, color: SOFT });
}

function heartPath(scale) {
  const path = new Path2D();
  path.addPath(new Path2D('M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z'), new DOMMatrix([scale, 0, 0, scale, 0, 0]));
  return path;
}

// What holds each print: its corners, or one tape, or two. It is always the same for
// the same page.
const holdsOf = ({ seed }) => {
  const roll = dice(seed);
  return { corner: CORNERS[Math.floor(roll(0, CORNERS.length))], tape: TAPES[Math.floor(roll(0, TAPES.length))] };
};
function paintHold(context, page, print) {
  const { width, height } = print;
  const { corner, tape } = holdsOf(page);
  const roll = dice(page.seed + 97 * (page.prints.indexOf(print) + 1));
  const isSmall = page.prints.length > 4;
  if (print.hold === 'corners') paintCorners(context, width, height, corner, Math.min(isSmall ? 40 : 64, height * 0.2));
  // Up there, two strips would go over the words. On small prints they are too much.
  else if (roll() < 0.5 || isSmall || print.y - height / 2 < 180) {
    const [across, lean] = [roll(-0.16, 0.16) * width, roll(-0.09, 0.09)];
    if (isSmall) {
      context.save();
      context.translate(across, -height / 2 - 2);
      context.scale(0.66, 0.66);
      paintTape(context, 0, 0, lean, Math.min(150, width * 0.6), tape);
      context.restore();
    } else paintTape(context, across, -height / 2 - 2, lean, Math.min(190, width * 0.46), tape);
  } else {
    [-1, 1].forEach((side) => paintTape(context, side * (width / 2 - 8), -height / 2 + 8, side * 0.74, Math.min(126, width * 0.36), tape));
  }
}

// Where a print can move, if its photo does: all of its picture but what holds it
export function paintLiving(page, print) {
  const edge = EDGE * print.height;
  const [wide, tall] = [print.width - edge * 2, print.height - edge * 2];
  const width = 320;
  const [canvas, context] = board(width, Math.round((width * tall) / wide), '#fff');
  context.setTransform(width / wide, 0, 0, width / wide, width / 2, canvas.height / 2);
  context.globalCompositeOperation = 'destination-out';
  paintHold(context, page, print);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#000';
  context.fillRect(0, 0, width, canvas.height);
  return canvas;
}

function paintPhotos(context, page, pictures, left) {
  const { prints, seed, month, day, goesOn, opens } = page;
  const [side, align] = left ? [78, 'left'] : [PAPER.width - 78, 'right'];
  if (opens) {
    // A day with a lot of photos opens with its name.
    const middle = middleOf(left);
    const name = written(opens.day, { day: 'numeric', month: 'long' });
    words(context, name, middle, 158, sizeFor(context, name, 640, 118, 70));
    words(context, `${plural(opens.count, 'recuerdo', 'recuerdos')} de ${opens.day.getFullYear()}`, middle, 212, 28, { face: SANS, color: SOFT });
    drawHeart(context, middle - 392, 122, 0.34, { fill: '#e0227c', lean: -0.26 });
    drawHeart(context, middle + 388, 112, 0.42, { stroke: '#e0227c', width: 4, lean: 0.24 });
  } else if (day) {
    const name = written(day, { day: 'numeric', month: 'long', year: 'numeric' });
    words(context, goesOn ? `Sigue el ${written(day, { day: 'numeric', month: 'long' })}` : name, side, 58, 27, { face: SANS, color: SOFT, align });
  } else if (month) words(context, capital(monthOf(month)), side, 58, 27, { face: SANS, color: SOFT, align });
  paintDoodles(context, prints, seed, opens);
  prints.forEach((print) => {
    context.save();
    context.translate(print.x, print.y);
    context.rotate(print.lean);
    paintPrint(context, print, pictures.get(print.photo));
    paintHold(context, page, print);
    paintCaption(context, print);
    context.restore();
  });
}

function paintLast(context, middle) {
  [[-0.05, 330, 620, 440], [0.035, 800, 470, 330]].forEach(([lean, y, width, height], i) => {
    context.save();
    context.translate(middle + (i ? 86 : -34), y);
    context.rotate(lean);
    context.fillStyle = 'rgba(120, 70, 44, .07)';
    context.fillRect(-width / 2, -height / 2, width, height);
    paintCorners(context, width, height, CORNERS[0], 66);
    drawHeart(context, 0, 0, i ? 0.7 : 1, { stroke: 'rgba(196, 48, 108, .45)', width: 4, dash: [13, 11] });
    context.restore();
  });
  words(context, 'Aquí sigue', middle, 1094, 112);
  words(context, AT_HOME ? 'Toca aquí para añadir la próxima foto' : 'Hay sitio para la próxima foto', middle, 1146, 29, { face: SANS, color: SOFT });
}

// What is left on the page when its print is in the hand
export function paintMount() {
  const [canvas, context] = board(256, 192, '#ecdac2');
  darkEdges(context, 'rgba(120, 70, 44, .3)', 16);
  drawHeart(context, 128, 98, 0.9, { stroke: 'rgba(196, 48, 108, .55)', width: 4, dash: [11, 9] });
  return canvas;
}

export const photosOf = (page) => (page.prints?.map(({ photo }) => photo) ?? [page.photo]).filter(Boolean);

// A brush paints pages of one size, on the canvas it is given.
export function createBrush(width) {
  const papers = [false, true].map((left) => paintPaper(width, left));
  const { height } = papers[0];
  return {
    width,
    height,
    // `pictures` says which picture there is for each photo, if there is one.
    paint(context, number, page, pictures) {
      const left = isLeft(number);
      const middle = middleOf(left);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(papers[Number(left)], 0, 0);
      context.scale(width / PAPER.width, height / PAPER.height);
      if (page.kind === 'first') paintFirst(context, page, pictures, middle);
      else if (page.kind === 'chapter') paintChapter(context, page, pictures, middle);
      else if (page.kind === 'photos') paintPhotos(context, page, pictures, left);
      else paintLast(context, middle);
      context.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
