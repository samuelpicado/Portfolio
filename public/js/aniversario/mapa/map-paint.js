import { dice } from '../comun/dice.js';
import { board, drawHeart, words } from '../lobby/lobby-paint.js';

const BLACK = '400 {}px "Archivo Black", sans-serif';
const PLUM = '#431a3d';
const TAU = Math.PI * 2;

export function paintGround() {
  const size = 1024;
  const [canvas, context] = board(size, size, '#fff3ee');
  const roll = dice(41);
  const cell = size / 8;
  const tones = ['#ffe6e6', '#fde4da', '#ffe1ea', '#fff0df'];
  const roofs = ['#f7bccb', '#f9c9b4', '#f3b0c6', '#fbd9ac', '#e9bddd'];
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const [x, y] = [column * cell + 9, row * cell + 9];
      context.fillStyle = tones[Math.floor(roll(0, 4))];
      context.beginPath();
      context.roundRect(x, y, cell - 18, cell - 18, 12);
      context.fill();
      for (let i = 0; i < 4; i += 1) {
        if (roll() < 0.42) continue;
        const [a, b] = [x + 11 + (i % 2) * 47, y + 11 + Math.floor(i / 2) * 47];
        const [wide, tall] = [roll(24, 38), roll(22, 36)];
        context.fillStyle = 'rgba(150, 70, 100, .13)';
        context.fillRect(a + 4, b + 5, wide, tall);
        context.fillStyle = roofs[Math.floor(roll(0, 5))];
        context.fillRect(a, b, wide, tall);
        context.strokeStyle = 'rgba(255, 255, 255, .7)';
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(a, b + tall / 2);
        context.lineTo(a + wide, b + tall / 2);
        context.stroke();
      }
    }
  }
  context.strokeStyle = 'rgba(214, 130, 160, .34)';
  context.lineWidth = 2;
  context.setLineDash([10, 12]);
  for (let i = 0; i < 8; i += 1) {
    context.beginPath();
    context.moveTo(0, i * cell);
    context.lineTo(size, i * cell);
    context.moveTo(i * cell, 0);
    context.lineTo(i * cell, size);
    context.stroke();
  }
  return canvas;
}

export function paintWater() {
  const [canvas, context] = board(512, 128, '#a9dcea');
  const roll = dice(5);
  context.lineCap = 'round';
  for (let i = 0; i < 15; i += 1) {
    const [x, y, wide] = [roll(0, 512), 14 + (i % 6) * 20 + roll(-4, 4), roll(16, 34)];
    [-512, 0, 512].forEach((move) => {
      context.strokeStyle = i % 3 ? 'rgba(255, 255, 255, .72)' : 'rgba(92, 168, 196, .5)';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(x + move, y);
      context.quadraticCurveTo(x + move + wide / 4, y - 9, x + move + wide / 2, y);
      context.quadraticCurveTo(x + move + (wide * 3) / 4, y + 9, x + move + wide, y);
      context.stroke();
    });
  }
  return canvas;
}

export function paintStrand() {
  const [canvas, context] = board(64, 64, '#d5156c');
  context.lineWidth = 9;
  for (let i = -2; i < 5; i += 1) {
    [['#a60c50', 0], ['#f2559a', 10]].forEach(([color, move]) => {
      context.strokeStyle = color;
      context.beginPath();
      context.moveTo(i * 32 + move, 70);
      context.lineTo(i * 32 + 44 + move, -6);
      context.stroke();
    });
  }
  return canvas;
}

function windowPane(context, glow, x, y, wide, tall, arched) {
  const shape = () => {
    context.beginPath();
    context.roundRect(x, y, wide, tall, arched ? [wide / 2, wide / 2, 3, 3] : 4);
  };
  context.fillStyle = '#fffdfb';
  context.beginPath();
  context.roundRect(x - 5, y - 5, wide + 10, tall + 11, arched ? [wide / 2 + 5, wide / 2 + 5, 4, 4] : 5);
  context.fill();
  shape();
  context.fillStyle = '#7c4a78';
  context.fill();
  context.strokeStyle = '#fffdfb';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x + wide / 2, y);
  context.lineTo(x + wide / 2, y + tall);
  context.moveTo(x, y + tall * 0.55);
  context.lineTo(x + wide, y + tall * 0.55);
  context.stroke();
  glow.fillStyle = '#ffc46b';
  glow.beginPath();
  glow.roundRect(x, y, wide, tall, arched ? [wide / 2, wide / 2, 3, 3] : 4);
  glow.fill();
  glow.fillStyle = '#000';
  glow.fillRect(x + wide / 2 - 1.5, y, 3, tall);
  glow.fillRect(x, y + tall * 0.55 - 1.5, wide, 3);
}

function door(context, x, base, wide, tall, color) {
  context.fillStyle = '#fffdfb';
  context.beginPath();
  context.roundRect(x - 5, base - tall - 5, wide + 10, tall + 5, [wide / 2 + 5, wide / 2 + 5, 0, 0]);
  context.fill();
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x, base - tall, wide, tall, [wide / 2, wide / 2, 0, 0]);
  context.fill();
  context.fillStyle = '#ffe3a8';
  context.beginPath();
  context.arc(x + wide * 0.78, base - tall * 0.42, 3.4, 0, TAU);
  context.fill();
}

export function paintHouse(kind) {
  const [canvas, context] = board(512, 512, '#ffffff');
  const [light, glow] = board(512, 512, '#000000');
  const roll = dice({ tall: 11, wide: 23, shop: 37 }[kind]);
  context.fillStyle = '#fff6f1';
  context.fillRect(0, 0, 512, 256);
  context.strokeStyle = 'rgba(160, 90, 110, .1)';
  context.lineWidth = 2;
  for (let y = 16; y < 256; y += 16) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(512, y);
    context.stroke();
  }
  if (kind === 'tall') {
    [[60, 66], [150, 66], [60, 130], [150, 130]].forEach(([x, y]) => windowPane(context, glow, x, y, 44, 42, y < 100));
    door(context, 104, 256, 46, 66, '#c4306c');
    [[322, 66], [402, 66], [322, 140], [402, 140]].forEach(([x, y]) => windowPane(context, glow, x, y, 40, 42, false));
  } else if (kind === 'wide') {
    [[26, 122], [184, 122]].forEach(([x, y]) => windowPane(context, glow, x, y, 48, 60, true));
    door(context, 102, 256, 52, 104, '#6f4aa0');
    [[26, 42], [104, 42], [184, 42]].forEach(([x, y]) => windowPane(context, glow, x, y, 46, 38, false));
    [[330, 110]].forEach(([x, y]) => windowPane(context, glow, x, y, 96, 60, false));
  } else {
    windowPane(context, glow, 20, 146, 116, 84, false);
    door(context, 164, 256, 62, 106, '#2f8f8a');
    [[30, 36], [106, 36], [182, 36]].forEach(([x, y]) => windowPane(context, glow, x, y, 46, 48, true));
    windowPane(context, glow, 322, 60, 110, 50, false);
    for (let i = 0; i < 9; i += 1) {
      context.fillStyle = i % 2 ? '#ffffff' : '#ef5f97';
      context.beginPath();
      context.roundRect(i * 28.5, 106, 28.5, 30, [0, 0, 14, 14]);
      context.fill();
    }
  }
  context.fillStyle = 'rgba(150, 70, 100, .16)';
  context.fillRect(0, 246, 512, 10);
  const roof = { tall: ['#e2487f', '#c93269'], wide: ['#f08a6c', '#dc6f52'], shop: ['#a57bc8', '#8c61b3'] }[kind];
  context.fillStyle = roof[1];
  context.fillRect(0, 256, 256, 256);
  for (let row = 0; row < 9; row += 1) {
    for (let i = -1; i < 9; i += 1) {
      context.fillStyle = roll() < 0.2 ? roof[1] : roof[0];
      context.beginPath();
      context.arc(i * 32 + (row % 2) * 16 + 16, 256 + row * 30, 15.4, 0, Math.PI);
      context.fill();
      context.fillRect(i * 32 + (row % 2) * 16 + 0.6, 256 + row * 30 - 16, 30.8, 16);
    }
  }
  context.fillStyle = '#ffffff';
  context.fillRect(256, 256, 256, 256);
  return [canvas, light];
}

export const LETTER = [150, 186];
export function paintGarland(name) {
  const letters = [...name];
  const [wide, tall] = LETTER;
  const [canvas, context] = board(wide * letters.length, tall);
  const colors = ['#e8357f', '#ffffff', '#f7a24f', '#9b6fd0', '#ffe08a', '#4fb0a8'];
  let turn = 0;
  letters.forEach((letter, i) => {
    if (letter === ' ') return;
    const color = colors[turn % colors.length];
    turn += 1;
    context.save();
    context.translate(i * wide, 0);
    context.beginPath();
    context.moveTo(4, 2);
    context.lineTo(wide - 4, 2);
    context.lineTo(wide - 10, tall * 0.62);
    context.lineTo(wide / 2, tall - 4);
    context.lineTo(10, tall * 0.62);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    context.clip();
    context.fillStyle = 'rgba(60, 10, 40, .12)';
    context.fillRect(0, 0, wide, 14);
    context.strokeStyle = 'rgba(255, 255, 255, .55)';
    context.setLineDash([8, 8]);
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(16, 22);
    context.lineTo(20, tall * 0.58);
    context.lineTo(wide / 2, tall - 22);
    context.lineTo(wide - 20, tall * 0.58);
    context.lineTo(wide - 16, 22);
    context.stroke();
    const isPale = ['#ffffff', '#ffe08a'].includes(color);
    words(context, letter.toLocaleUpperCase('es'), wide / 2, 112, 84, { face: BLACK, color: isPale ? '#c4306c' : '#ffffff' });
    context.restore();
  });
  return canvas;
}

export function paintPlace(text) {
  const [canvas, context] = board(1024, 144);
  let size = 82;
  context.font = `italic 400 ${size}px "Instrument Serif", Georgia, serif`;
  while (size > 40 && context.measureText(text).width > 980) {
    size -= 4;
    context.font = `italic 400 ${size}px "Instrument Serif", Georgia, serif`;
  }
  context.lineWidth = 18;
  context.lineJoin = 'round';
  context.textAlign = 'center';
  context.strokeStyle = '#fff6f2';
  context.strokeText(text, 512, 98);
  words(context, text, 512, 98, size, { color: PLUM });
  return canvas;
}

export function paintLeaf(day, isLoose, isSealed) {
  const [canvas, context] = board(720, 900, '#fffdfb');
  context.fillStyle = '#e8357f';
  context.fillRect(0, 0, 720, 210);
  context.fillStyle = 'rgba(80, 6, 44, .16)';
  context.fillRect(0, 196, 720, 14);
  [150, 570].forEach((x) => {
    context.fillStyle = 'rgba(80, 6, 44, .5)';
    context.beginPath();
    context.arc(x, 62, 24, 0, TAU);
    context.fill();
    context.strokeStyle = '#fff0f6';
    context.lineWidth = 14;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x, 62);
    context.lineTo(x, 4);
    context.stroke();
  });
  if (isSealed) {
    words(context, '?', 360, 700, 520, { face: BLACK, color: PLUM });
    return canvas;
  }
  const month = day.toLocaleDateString('es', { month: 'long' });
  words(context, month.replace(/^./, (letter) => letter.toUpperCase()), 360, 158, 100, { color: '#ffffff' });
  if (isLoose) drawHeart(context, 360, 490, 4.4, { fill: '#f0468c' });
  else words(context, String(day.getDate()), 360, 640, 400, { face: BLACK, color: PLUM });
  words(context, String(day.getFullYear()), 360, 806, 112, { color: '#c4306c' });
  return canvas;
}
