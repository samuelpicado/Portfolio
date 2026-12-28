import { dice } from '../comun/dice.js';
import { TAU } from '../lobby/lobby-kit.js';
import { board, drawHeart } from '../lobby/lobby-paint.js';

const CELL = 384;
export const PATTERNS = 4;

function fibres(context, roll, count) {
  for (let i = 0; i < count; i += 1) {
    const [x, y, long, way] = [roll(0, CELL), roll(0, CELL), roll(3, 16), roll(0, TAU)];
    context.strokeStyle = roll() < 0.5 ? `rgba(120, 60, 90, ${roll(0.03, 0.1)})` : `rgba(255, 255, 255, ${roll(0.2, 0.6)})`;
    context.lineWidth = roll(0.6, 1.4);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + Math.cos(way) * long * 0.5 + roll(-2, 2), y + Math.sin(way) * long * 0.5 + roll(-2, 2), x + Math.cos(way) * long, y + Math.sin(way) * long);
    context.stroke();
  }
}

export const PRINTS = [
  (context) => {
    for (let y = 0; y < 9; y += 1) for (let x = 0; x < 8; x += 1) drawHeart(context, 24 + x * 48 + (y % 2) * 24, 22 + y * 43, 0.17, { fill: 'rgba(150, 20, 84, .5)', lean: x % 2 ? 0.2 : -0.16 });
  },
  (context) => {
    context.fillStyle = 'rgba(150, 20, 84, .2)';
    for (let x = 0; x < 16; x += 1) context.fillRect(x * 24, 0, 9, CELL);
  },
  (context) => {
    context.fillStyle = 'rgba(150, 20, 84, .4)';
    for (let y = 0; y < 13; y += 1) {
      for (let x = 0; x < 13; x += 1) {
        context.beginPath();
        context.arc(15 + x * 30 + (y % 2) * 15, 15 + y * 30, 4.6, 0, TAU);
        context.fill();
      }
    }
  },
  (context) => {
    context.strokeStyle = 'rgba(150, 20, 84, .17)';
    context.lineWidth = 2.4;
    context.beginPath();
    for (let i = 1; i < 16; i += 1) {
      context.moveTo(i * 24, 0);
      context.lineTo(i * 24, CELL);
      context.moveTo(0, i * 24);
      context.lineTo(CELL, i * 24);
    }
    context.stroke();
  },
];

export function paintOutsides() {
  const [canvas, context] = board(CELL * 2, CELL * 2, '#fff');
  const roll = dice(53);
  PRINTS.forEach((print, i) => {
    context.save();
    context.translate((i % 2) * CELL, Math.floor(i / 2) * CELL);
    context.beginPath();
    context.rect(0, 0, CELL, CELL);
    context.clip();
    print(context);
    fibres(context, roll, 240);
    const rim = context.createLinearGradient(0, 0, 0, CELL);
    [[0, 0.24], [0.02, 0], [0.31, 0], [0.333, 0.16], [0.36, 0], [0.64, 0], [0.667, 0.16], [0.69, 0], [0.98, 0], [1, 0.24]].forEach(([at, alpha]) => rim.addColorStop(at, `rgba(110, 40, 76, ${alpha})`));
    context.fillStyle = rim;
    context.fillRect(0, 0, CELL, CELL);
    const side = context.createLinearGradient(0, 0, CELL, 0);
    [[0, 0.24], [0.02, 0], [0.42, 0], [0.5, 0.2], [0.58, 0], [0.98, 0], [1, 0.24]].forEach(([at, alpha]) => side.addColorStop(at, `rgba(110, 40, 76, ${alpha})`));
    context.fillStyle = side;
    context.fillRect(0, 0, CELL, CELL);
    context.restore();
  });
  return canvas;
}

export function paintPaperHeart() {
  const [canvas, context] = board(256, 230, '#fff');
  const roll = dice(19);
  fibres(context, roll, 200);
  const crease = context.createLinearGradient(96, 0, 160, 0);
  [[0, 0], [0.46, 0.2], [0.5, 0.4], [0.54, 0.06], [1, 0]].forEach(([at, alpha]) => crease.addColorStop(at, `rgba(110, 30, 70, ${alpha})`));
  context.fillStyle = crease;
  context.fillRect(96, 0, 64, 230);
  context.strokeStyle = 'rgba(110, 30, 70, .16)';
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(128, 78);
  context.lineTo(40, 26);
  context.moveTo(128, 78);
  context.lineTo(216, 26);
  context.moveTo(128, 120);
  context.lineTo(20, 104);
  context.moveTo(128, 120);
  context.lineTo(236, 104);
  context.stroke();
  return canvas;
}
