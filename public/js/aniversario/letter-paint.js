import { heartOutline } from './heart-paint.js';

// Everything printed or written on the paper of the letter and its envelope,
// drawn on 2D canvases over the pictures of the worn paper.

const PICTURES = new URL('../../assets/imagenes/carta/', import.meta.url);
const FILES = {
  back: 'dorso',
  sides: 'lados',
  front: 'abajo',
  flap: 'solapa',
  news: 'periodico',
  creases: 'relieve',
  wax: 'lacre',
  stamped: 'lacre-relieve',
  stamp: 'estampilla',
  flowers: 'ramo',
  sheet: 'hoja',
  sheetTop: 'hoja-arriba',
  sheetEnd: 'hoja-abajo',
  sheetOddEnd: 'hoja-abajo-impar',
};
const INK = '#2f1c14';
const RED = '#8f2a2c';
const SERIF = 'italic 400 {size}px "Instrument Serif", Georgia, serif';
const BLACK = '400 {size}px "Archivo Black", sans-serif';

const font = (face, size) => face.replace('{size}', size);

export async function loadArt() {
  const pictures = await Promise.all(Object.entries(FILES).map(async ([name, file]) => {
    const picture = new Image();
    picture.src = new URL(`${file}.webp`, PICTURES);
    await picture.decode();
    return [name, picture];
  }));
  return Object.fromEntries(pictures);
}

function board(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return [canvas, canvas.getContext('2d')];
}

// The silhouette of the padlock, `width` wide and centered on (x, y)
function traceHeart(context, x, y, width) {
  const scale = width / 291;
  context.beginPath();
  heartOutline.forEach(([px, py], i) => {
    context[i ? 'lineTo' : 'moveTo'](x + (px - 264) * scale, y + (py - 273) * scale);
  });
  context.closePath();
}

// The newspaper inside the envelope, with the shape of the paper it lines.
// `glue` leaves a strip of that paper around, where the flap is stuck.
// `flipped`: the flap is painted closed, and it is read when it is open.
export function cutLining(news, shape, { mirrored = false, flipped = false, glue = 1 } = {}) {
  const { naturalWidth: width, naturalHeight: height } = shape;
  const [canvas, context] = board(width, height);
  if (flipped) context.setTransform(1, 0, 0, -1, 0, height);
  context.drawImage(news, 0, 0, width, height);
  context.resetTransform();
  context.globalCompositeOperation = 'destination-in';
  if (mirrored) context.setTransform(-1, 0, 0, 1, width, 0);
  context.drawImage(shape, (width * (1 - glue)) / 2, 0, width * glue, height * glue);
  context.resetTransform();
  if (glue < 1) {
    context.globalCompositeOperation = 'destination-over';
    context.drawImage(shape, 0, 0);
  }
  return canvas;
}

function paintPostmark(context, x, y, radius) {
  context.save();
  context.translate(x, y);
  context.rotate(-0.2);
  context.globalAlpha = 0.62;
  context.strokeStyle = INK;
  context.fillStyle = INK;
  context.lineWidth = radius * 0.035;
  [1, 0.64].forEach((ring) => {
    context.beginPath();
    context.arc(0, 0, radius * ring, 0, Math.PI * 2);
    context.stroke();
  });
  context.font = font(BLACK, radius * 0.215);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const words = 'TERCER ANIVERSARIO ';
  [...words].forEach((letter, i) => {
    context.save();
    context.rotate((i / words.length) * Math.PI * 2 - Math.PI * 0.44);
    context.fillText(letter, 0, -radius * 0.815);
    context.restore();
  });
  traceHeart(context, 0, radius * 0.02, radius * 0.66);
  context.fill();
  // The wavy lines that cancel the stamp
  context.lineWidth = radius * 0.045;
  for (let line = -2; line <= 2; line += 1) {
    context.beginPath();
    for (let step = 0; step <= 60; step += 1) {
      const along = radius * (1.12 + (step / 60) * 2.3);
      context[step ? 'lineTo' : 'moveTo'](along, line * radius * 0.3 + Math.sin((step / 60) * Math.PI * 5) * radius * 0.075);
    }
    context.stroke();
  }
  context.restore();
}

// The side of the envelope with the name. `width` is the one of the picture in
// the units of the scene.
export function paintAddress(art, width, { to, from }) {
  const { naturalWidth, naturalHeight } = art.back;
  const [canvas, context] = board(naturalWidth, naturalHeight);
  context.drawImage(art.back, 0, 0);
  const unit = naturalWidth / width;

  const stamp = unit * 0.66;
  const margin = unit * 0.25;
  context.save();
  context.translate(canvas.width - margin - stamp, margin);
  context.rotate(0.035);
  context.shadowColor = 'rgba(47, 28, 20, .45)';
  context.shadowBlur = unit * 0.02;
  context.shadowOffsetY = unit * 0.008;
  context.drawImage(art.stamp, 0, 0, stamp, (stamp * art.stamp.naturalHeight) / art.stamp.naturalWidth);
  context.restore();
  paintPostmark(context, canvas.width - margin - stamp * 1.62, margin + stamp * 0.6, stamp * 0.44);

  // Ink soaks into the paper.
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = INK;
  context.textBaseline = 'alphabetic';
  if (from) {
    context.font = font(SERIF, unit * 0.14);
    context.fillText(`De ${from}`, margin, margin + unit * 0.14);
  }

  // As big as the name lets it be
  let size = unit * 0.52;
  context.font = font(SERIF, size);
  size = Math.min(size, (size * unit * 2.4) / context.measureText(to).width);
  context.font = font(SERIF, size);
  context.textAlign = 'center';
  const middle = canvas.width * 0.48;
  const line = canvas.height * 0.7;
  context.fillText(to, middle, line);
  const half = Math.min(unit * 1.17, context.measureText(to).width * 0.58);
  context.strokeStyle = RED;
  context.lineWidth = unit * 0.014;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(middle - half, line + size * 0.36);
  context.bezierCurveTo(
    middle - half * 0.2, line + size * 0.2, middle + half * 0.2, line + size * 0.5, middle + half, line + size * 0.28,
  );
  context.stroke();
  return canvas;
}

// Where the browser put every word of the sheet, to write them again on the
// 3D paper in the same place. Pictures go along with them.
export function readWords(sheet) {
  const frame = sheet.getBoundingClientRect();
  const texts = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const words = [];
  while (texts.nextNode()) {
    const node = texts.currentNode;
    const style = getComputedStyle(node.parentElement);
    const face = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const box = range.getBoundingClientRect();
      if (box.width) words.push({ word, face, color: style.color, x: box.left - frame.left, y: box.top - frame.top });
    }
  }
  sheet.querySelectorAll('img').forEach((picture) => {
    const box = picture.getBoundingClientRect();
    words.push({ picture, x: box.left - frame.left, y: box.top - frame.top, width: box.width, height: box.height });
  });
  return words;
}

// One of the folds of the letter. The style sheet puts the same paper, with the
// same shade on every fold, behind the real text.
export function paintPanel(art, words, { width, height, density }, index, count) {
  const [canvas, context] = board(width * density, height * density);
  context.scale(canvas.width / width, canvas.height / height);
  const { naturalWidth, naturalHeight } = art.sheet;
  const half = naturalHeight / 2;
  context.drawImage(art.sheet, 0, (index % 2) * half, naturalWidth, half, 0, 0, width, height);
  // The first and the last one end in worn paper too.
  [[0, art.sheetTop], [count - 1, count % 2 ? art.sheetOddEnd : art.sheetEnd]].forEach(([fold, edge]) => {
    if (index !== fold) return;
    const strip = (width * edge.naturalHeight) / edge.naturalWidth;
    const y = fold ? height - strip : 0;
    context.clearRect(0, y, width, strip);
    context.drawImage(edge, 0, y, width, strip);
  });
  const shade = context.createLinearGradient(0, 0, 0, height);
  [
    [0, index ? 0.17 : 0], [16 / height, 0], [1 - 24 / height, 0], [1, index < count - 1 ? 0.12 : 0],
  ].forEach(([at, alpha]) => (
    shade.addColorStop(at, `rgba(74, 44, 24, ${alpha})`)
  ));
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = 'source-over';
  context.textBaseline = 'alphabetic';
  for (const { word, face, color, x, y, picture, width: wide, height: tall = 90 } of words) {
    const top = y - index * height;
    if (top < -tall || top > height + 10) continue;
    if (picture) {
      context.drawImage(picture, x, top, wide, tall);
      continue;
    }
    context.font = face;
    context.fillStyle = color;
    context.fillText(word, x, top + context.measureText(word).fontBoundingBoxAscent);
  }
  return canvas;
}

// The shadow that floats behind the envelope, or behind a picture
export function paintShade(picture) {
  const [canvas, context] = board(256, picture ? (256 * picture.naturalHeight) / picture.naturalWidth : 192);
  const { width, height } = canvas;
  // Blurred with a shadow, because Safari has no ctx.filter
  context.shadowColor = picture ? 'rgba(84, 30, 44, .5)' : 'rgba(84, 30, 44, .55)';
  context.shadowBlur = picture ? 14 : 36;
  context.shadowOffsetX = 1000;
  if (picture) context.drawImage(picture, width / 7 - 1000, height / 7, (width * 5) / 7, (height * 5) / 7);
  else context.fillRect(62 - 1000, 54, width - 124, height - 108);
  return canvas;
}
