import { dice } from '../comun/dice.js';
import { TAU } from '../lobby/lobby-kit.js';
import { darkEdges, drawHeart, grain, words } from '../lobby/lobby-paint.js';
import { PRINTS } from './jar-paint.js';

export const PAGE = { width: 1024, height: 1102 };
const [WIDE, TALL] = [PAGE.width, PAGE.height];
const FIRST = TALL / 3;
export const CUT = (TALL * 2) / 3;
const SERIF = 'italic 400 {}px "Instrument Serif", Georgia, serif';
const BLACK = '400 {}px "Archivo Black", sans-serif';
const PLAIN = '650 {}px Bricolage, sans-serif';
const PLUM = '#431a3d';
const RASPBERRY = '#c4306c';

function mixed(color, white) {
  const parts = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return `rgb(${parts.map((value) => Math.round(value + (255 - value) * white)).join(', ')})`;
}

function cutWord(context, word, width) {
  const pieces = [''];
  [...word].forEach((letter) => {
    if (pieces.at(-1) && context.measureText(pieces.at(-1) + letter).width > width) pieces.push('');
    pieces[pieces.length - 1] += letter;
  });
  return pieces;
}
function toLines(context, text, width) {
  return text.split('\n').flatMap((paragraph) => {
    const lines = [''];
    paragraph.split(/\s+/).filter(Boolean).flatMap((word) => (context.measureText(word).width > width ? cutWord(context, word, width) : [word])).forEach((word) => {
      const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (lines.at(-1) && context.measureText(longer).width > width) lines.push(word);
      else lines[lines.length - 1] = longer;
    });
    return lines;
  });
}

export function fitWords(context, text, { x, y, width, height, face = SERIF, most = 96, least = 34, leading = 1.12, align = 'center', color = PLUM, step = 2, base = 'middle' }) {
  let size = most;
  let lines;
  for (; ; size -= step) {
    context.font = face.replace('{}', size);
    lines = toLines(context, text, width);
    if (lines.length * size * leading <= height || size <= least) break;
  }
  if (align === 'center' && lines.length > 1) {
    let [narrow, wide] = [width * 0.5, width];
    for (let i = 0; i < 9; i += 1) {
      const middle = (narrow + wide) / 2;
      if (toLines(context, text, middle).length > lines.length) narrow = middle;
      else wide = middle;
    }
    lines = toLines(context, text, wide);
  }
  const line = size * leading;
  const top = base === 'middle' ? y - (lines.length * line) / 2 : y;
  lines.forEach((said, i) => words(context, said, x, top + line * (i + 0.5) + size * 0.3, size, { face, color, align }));
  return { size, line, top, bottom: top + lines.length * line, count: lines.length };
}

function paper(context, color, seed) {
  context.globalCompositeOperation = 'source-over';
  context.clearRect(0, 0, WIDE, TALL);
  context.fillStyle = color;
  context.fillRect(0, 0, WIDE, TALL);
  grain(context, seed, 2600, 0.05);
  const roll = dice(seed + 3);
  context.lineWidth = 1.5;
  for (let i = 0; i < 260; i += 1) {
    const [x, y, way, long] = [roll(0, WIDE), roll(0, TALL), roll(0, TAU), roll(8, 40)];
    context.strokeStyle = `rgba(${roll() < 0.5 ? '130, 60, 96' : '255, 255, 255'}, ${roll(0.03, 0.12)})`;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + Math.cos(way) * long * 0.5 + roll(-6, 6), y + Math.sin(way) * long * 0.5 + roll(-6, 6), x + Math.cos(way) * long, y + Math.sin(way) * long);
    context.stroke();
  }
  darkEdges(context, 'rgba(150, 70, 100, .16)', 34);
}

function creases(context) {
  const fold = (x0, y0, x1, y1, box) => {
    const shade = context.createLinearGradient(x0, y0, x1, y1);
    [[0, 'rgba(120, 50, 80, 0)'], [0.42, 'rgba(120, 50, 80, .1)'], [0.495, 'rgba(120, 50, 80, .2)'], [0.505, 'rgba(255, 255, 255, .55)'], [0.6, 'rgba(255, 255, 255, .12)'], [1, 'rgba(255, 255, 255, 0)']].forEach(([at, color]) => shade.addColorStop(at, color));
    context.fillStyle = shade;
    context.fillRect(...box);
  };
  fold(WIDE / 2 - 26, 0, WIDE / 2 + 26, 0, [WIDE / 2 - 26, 0, 52, TALL]);
  [FIRST, CUT].forEach((y) => fold(0, y - 20, 0, y + 20, [0, y - 20, WIDE, 40]));
}

function month(context, text, y = TALL - 58, color = 'rgba(67, 26, 61, .68)') {
  if (text) words(context, text, WIDE / 2, y, 40, { color });
}

function wreath(context, seed) {
  const roll = dice(seed);
  [[86, 92], [WIDE - 86, 92], [86, TALL - 92], [WIDE - 86, TALL - 92]].forEach(([x, y]) => {
    drawHeart(context, x, y, 0.62, { fill: RASPBERRY, lean: roll(-0.4, 0.4) });
    const [right, down] = [x < WIDE / 2 ? 1 : -1, y < TALL / 2 ? 1 : -1];
    context.strokeStyle = RASPBERRY;
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + right * 44, y - down * 2);
    context.bezierCurveTo(x + right * 100, y - down * 26, x + right * 140, y + down * 26, x + right * 208, y - down * 4);
    context.moveTo(x - right * 2, y + down * 44);
    context.bezierCurveTo(x - right * 26, y + down * 100, x + right * 26, y + down * 140, x - right * 4, y + down * 208);
    context.stroke();
    drawHeart(context, x + right * 232, y - down * 6, 0.24, { fill: RASPBERRY, lean: roll(-0.4, 0.4) });
    drawHeart(context, x - right * 6, y + down * 232, 0.24, { fill: RASPBERRY, lean: roll(-0.4, 0.4) });
  });
}

const INSIDES = {
  razon(context, { text }, { color, when, seed }) {
    paper(context, mixed(color, 0.72), seed);
    context.save();
    context.globalAlpha = 0.5;
    drawHeart(context, WIDE / 2, TALL / 2 - 10, 11.4, { fill: mixed(color, 0.4) });
    context.restore();
    wreath(context, seed);
    fitWords(context, text, { x: WIDE / 2, y: TALL / 2 - 14, width: WIDE - 250, height: TALL - 390, most: 118 });
    month(context, when);
  },

  recuerdo(context, { text }, { color, when, seed }) {
    paper(context, mixed(color, 0.78), seed);
    const shape = { x: 176, width: WIDE - 266, height: TALL - 330, align: 'left', most: 82, base: 'top', y: 196, leading: 1.18 };
    const probe = document.createElement('canvas').getContext('2d');
    const { line, top, count } = fitWords(probe, text, shape);
    context.strokeStyle = 'rgba(92, 104, 190, .34)';
    context.lineWidth = 2.5;
    context.beginPath();
    for (let y = top + line * 0.94 - line * Math.floor((top - 150) / line); y < TALL - 40; y += line) {
      context.moveTo(0, y);
      context.lineTo(WIDE, y);
    }
    context.stroke();
    context.strokeStyle = 'rgba(214, 62, 118, .55)';
    context.lineWidth = 3.5;
    context.beginPath();
    context.moveTo(138, 0);
    context.lineTo(138, TALL);
    context.stroke();
    context.save();
    context.translate(WIDE / 2, 62);
    context.rotate(-0.035);
    context.shadowColor = 'rgba(90, 40, 60, .3)';
    context.shadowBlur = 10;
    context.shadowOffsetY = 4;
    context.fillStyle = 'rgba(255, 143, 184, .92)';
    context.fillRect(-190, -34, 380, 68);
    context.shadowColor = 'transparent';
    context.fillStyle = 'rgba(255, 255, 255, .42)';
    for (let x = -176; x < 180; x += 44) context.fillRect(x, -34, 18, 68);
    context.restore();
    const spare = Math.floor((TALL - 330 - count * line) / line / 2);
    fitWords(context, text, { ...shape, y: shape.y + Math.max(0, spare) * line });
    if (when) words(context, when, WIDE - 74, TALL - 58, 40, { align: 'right', color: 'rgba(67, 26, 61, .68)' });
  },

  risa(context, { text, end }, { color, when, seed }) {
    paper(context, mixed(color, 0.7), seed);
    const bubble = (x, y, width, height, tail, fill, stroke) => {
      context.beginPath();
      context.roundRect(x, y, width, height, Math.min(70, height * 0.32));
      context.fillStyle = fill;
      context.strokeStyle = stroke;
      context.lineWidth = 9;
      context.lineJoin = 'round';
      context.stroke();
      context.fill();
      const [at, way] = tail;
      context.beginPath();
      context.moveTo(at, y + height - 5);
      context.quadraticCurveTo(at + way * 12, y + height + 34, at - way * 40, y + height + 54);
      context.quadraticCurveTo(at + way * 52, y + height + 44, at + way * 74, y + height - 5);
      context.fill();
      context.stroke();
      context.fillRect(Math.min(at, at + way * 74) + 5, y + height - 14, 64, 12);
    };
    if (end) {
      bubble(60, 40, WIDE - 120, 262, [190, 1], '#fff', PLUM);
      fitWords(context, text, { x: WIDE / 2, y: 171, width: WIDE - 210, height: 226, face: PLAIN, most: 66, least: 26 });
      bubble(66, 432, WIDE - 132, 462, [WIDE - 190, -1], RASPBERRY, PLUM);
      fitWords(context, end, { x: WIDE / 2, y: 663, width: WIDE - 250, height: 380, face: BLACK, most: 96, color: '#fff' });
    } else {
      bubble(66, 150, WIDE - 132, 690, [WIDE - 190, -1], '#fff', PLUM);
      fitWords(context, text, { x: WIDE / 2, y: 495, width: WIDE - 240, height: 600, face: PLAIN, most: 92, least: 34 });
    }
    month(context, when, TALL - 62);
  },

  vale(context, { text }, { color, when, seed, used, number }) {
    paper(context, mixed(color, 0.74), seed);
    const [left, top, width, height] = [44, 44, WIDE - 88, CUT - 88];
    context.strokeStyle = RASPBERRY;
    context.save();
    context.beginPath();
    context.rect(left, top, width, height);
    context.clip();
    context.globalAlpha = 0.13;
    context.lineWidth = 3;
    for (let i = 0; i < 46; i += 1) {
      context.beginPath();
      context.ellipse(WIDE / 2, CUT / 2, 640 - i * 6, 150 + i * 5, (i * TAU) / 92, 0, TAU);
      context.stroke();
    }
    context.restore();
    context.lineWidth = 12;
    context.strokeRect(left, top, width, height);
    context.lineWidth = 3;
    context.strokeRect(left + 20, top + 20, width - 40, height - 40);
    [[left, top], [left + width, top], [left, top + height], [left + width, top + height]].forEach(([x, y]) => {
      context.fillStyle = mixed(color, 0.74);
      context.beginPath();
      context.arc(x, y, 46, 0, TAU);
      context.fill();
      context.lineWidth = 9;
      context.beginPath();
      context.arc(x, y, 46, x === left ? (y === top ? 0 : -Math.PI / 2) : (y === top ? Math.PI / 2 : Math.PI), x === left ? (y === top ? Math.PI / 2 : 0) : (y === top ? Math.PI : Math.PI * 1.5));
      context.stroke();
    });
    words(context, 'Vale por', WIDE / 2, 176, 104);
    fitWords(context, text, { x: WIDE / 2, y: 358, width: WIDE - 240, height: 280, face: BLACK, most: 86, least: 32, color: RASPBERRY, leading: 1.1 });
    if (used) {
      context.save();
      context.translate(WIDE / 2 + 6, CUT - 146);
      context.rotate(-0.045);
      context.globalAlpha = 0.88;
      context.strokeStyle = PLUM;
      context.lineWidth = 10;
      context.strokeRect(-290, -72, 580, 144);
      context.lineWidth = 3;
      context.strokeRect(-276, -58, 552, 116);
      words(context, 'Canjeado', 0, -2, 64, { face: BLACK });
      words(context, used, 0, 44, 36);
      context.restore();
      return;
    }
    context.save();
    context.setLineDash([12, 12]);
    context.lineWidth = 3;
    context.globalAlpha = 0.6;
    context.beginPath();
    context.roundRect(WIDE / 2 - 284, CUT - 214, 580, 136, 14);
    context.stroke();
    words(context, 'Aquí va el sello', WIDE / 2 + 6, CUT - 133, 44, { color: RASPBERRY });
    context.restore();
    context.fillStyle = RASPBERRY;
    context.fillRect(44, CUT + 40, WIDE - 88, FIRST - 84);
    context.strokeStyle = 'rgba(255, 255, 255, .55)';
    context.lineWidth = 3;
    context.strokeRect(62, CUT + 58, WIDE - 124, FIRST - 120);
    words(context, 'Canjear', WIDE / 2, CUT + 206, 124, { color: '#fff' });
    drawHeart(context, 176, CUT + 176, 1.05, { fill: '#fff', lean: -0.2 });
    drawHeart(context, WIDE - 176, CUT + 176, 1.05, { fill: '#fff', lean: 0.2 });
    words(context, [number && `Papelito ${number}`, when].filter(Boolean).join(', '), WIDE / 2, CUT + 276, 38, { color: 'rgba(255, 255, 255, .92)' });
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = '#000';
    for (let x = 14; x < WIDE; x += 28) {
      context.beginPath();
      context.arc(x, CUT, 7.5, 0, TAU);
      context.fill();
    }
    context.globalCompositeOperation = 'source-over';
  },

  idea(context, { question, hint, name }, { seed }) {
    paper(context, '#fffaf4', seed);
    context.strokeStyle = RASPBERRY;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.setLineDash([26, 22]);
    context.beginPath();
    context.roundRect(56, 56, WIDE - 112, TALL - 112, 30);
    context.stroke();
    context.setLineDash([]);
    words(context, name, WIDE / 2, 178, 48, { face: PLAIN, color: RASPBERRY });
    const { bottom } = fitWords(context, question, { x: WIDE / 2, y: 470, width: WIDE - 260, height: 440, most: 122 });
    fitWords(context, hint, { x: WIDE / 2, y: Math.max(bottom + 30, 740), width: WIDE - 300, height: 170, face: PLAIN, most: 46, leading: 1.3, base: 'top', color: '#6b4762' });
    words(context, 'Plantilla vacía: solo la ves tú', WIDE / 2, TALL - 116, 38, { face: PLAIN, color: '#6b4762' });
  },
};

export function paintSheet(context, note, look) {
  INSIDES[note.kind in INSIDES ? note.kind : 'razon'](context, note, look);
  if (note.kind !== 'idea') creases(context);
}

export function paintOutside(context, { print, hasFlap, tint }) {
  const { width, height } = context.canvas;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  const cell = 384;
  context.save();
  context.scale(width / cell, height / cell);
  PRINTS[print](context);
  context.restore();
  const roll = dice(41);
  for (let i = 0; i < 200; i += 1) {
    context.fillStyle = `rgba(120, 60, 90, ${roll(0.02, 0.08)})`;
    context.fillRect(roll(0, width), roll(0, height), roll(2, 14), roll(0.6, 1.6));
  }
  [[width / 2, 0], [0, height / 3], [0, (height * 2) / 3]].forEach(([x, y]) => {
    const shade = x ? context.createLinearGradient(x - 14, 0, x + 14, 0) : context.createLinearGradient(0, y - 12, 0, y + 12);
    [[0, 0], [0.5, 0.2], [1, 0]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(110, 40, 76, ${alpha})`));
    context.fillStyle = shade;
    if (x) context.fillRect(x - 14, 0, 28, height);
    else context.fillRect(0, y - 12, width, 24);
  });
  if (!hasFlap) return;
  context.save();
  context.translate(width / 2, (height * 5) / 6);
  context.scale(1, -1);
  context.fillStyle = mixed(tint, 0.86);
  context.beginPath();
  context.roundRect(-width * 0.34, -height * 0.085, width * 0.68, height * 0.17, height * 0.085);
  context.fill();
  words(context, '¿Y entonces?', 0, height * 0.028, height * 0.092);
  context.restore();
}
