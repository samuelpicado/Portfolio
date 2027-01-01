import { castShadow } from '../rompecabezas/puzzle-cut.js';

export const COLUMNS = 7;
export const ROWS = 6;
export const RIM = 0.15;
export const POST = 0.28;
export const FOOT = 0.13;
export const LEGS = 0.72;
const HOLE = 0.405;
const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';
const SPARK = 'M0-44C5-12 12-5 44 0C12 5 5 12 0 44C-5 12-12 5-44 0C-12-5-5-12 0-44Z';

const COATS = {
  rose: { light: '#f6c193', body: '#cd2432', deep: '#83101a', plate: ['#a51421', '#e1414e'], sign: ['#f8cca6', '#b41623'], dark: 'rgba(28, 55, 68, .7)', path: HEART },
  chrome: { light: '#ffffff', body: '#dcd6e2', deep: '#8d8498', plate: ['#b3abbd', '#f4f1f7'], sign: ['#ffffff', '#a59cb0'], dark: 'rgba(54, 65, 70, .62)', path: HEART },
  gold: { light: '#fff0bd', body: '#f0b844', deep: '#a3650f', plate: ['#cd8c22', '#ffd77c'], sign: ['#fff4cd', '#c98518'], dark: 'rgba(92, 48, 0, .62)', path: SPARK },
};
export const WHO = ['rose', 'chrome', 'gold'];

function blend(brush, from, to, stops) {
  const light = brush.createLinearGradient(...from, ...to);
  stops.forEach((color, i) => light.addColorStop(i / (stops.length - 1), color));
  return light;
}

export function paintDisc(name, radius, density, options) {
  const { light, body, deep, plate, sign, dark, path } = COATS[name];
  const canvas = document.createElement('canvas');
  const side = Math.ceil(radius * 2 + 4);
  canvas.width = Math.ceil(side * density);
  canvas.height = canvas.width;
  const brush = canvas.getContext('2d', options);
  brush.scale(density, density);
  brush.translate(side / 2, side / 2);
  const round = (size) => {
    brush.beginPath();
    brush.arc(0, 0, size * radius, 0, Math.PI * 2);
  };
  const coat = brush.createRadialGradient(-radius * 0.4, -radius * 0.5, radius * 0.08, 0, 0, radius * 1.1);
  coat.addColorStop(0, light);
  coat.addColorStop(0.5, body);
  coat.addColorStop(1, deep);
  brush.fillStyle = coat;
  round(1);
  brush.fill();
  brush.strokeStyle = dark;
  brush.lineWidth = radius * 0.022;
  for (let i = 0; i < 40; i += 1) {
    const angle = (i / 40) * Math.PI * 2;
    brush.beginPath();
    brush.moveTo(Math.cos(angle) * radius * 0.89, Math.sin(angle) * radius * 0.89);
    brush.lineTo(Math.cos(angle) * radius * 0.98, Math.sin(angle) * radius * 0.98);
    brush.stroke();
  }
  brush.fillStyle = blend(brush, [-radius * 0.4, -radius * 0.7], [radius * 0.4, radius * 0.7], plate);
  round(0.76);
  brush.fill();
  brush.lineWidth = radius * 0.05;
  brush.strokeStyle = blend(brush, [-radius * 0.5, -radius * 0.6], [radius * 0.5, radius * 0.6], [dark, 'rgba(255, 255, 255, .1)', 'rgba(255, 255, 255, .85)']);
  round(0.77);
  brush.stroke();
  brush.strokeStyle = blend(brush, [-radius * 0.5, -radius * 0.6], [radius * 0.5, radius * 0.6], ['rgba(255, 255, 255, .85)', 'rgba(255, 255, 255, 0)', dark]);
  round(0.965);
  brush.stroke();

  brush.save();
  const size = (radius * 0.98) / 92;
  brush.translate(0, radius * 0.03);
  brush.scale(size, size);
  const shape = new Path2D(path);
  brush.save();
  brush.translate(2.4, 3.6);
  brush.fillStyle = dark;
  brush.fill(shape);
  brush.translate(-4, -6);
  brush.fillStyle = 'rgba(255, 255, 255, .8)';
  brush.fill(shape);
  brush.restore();
  brush.fillStyle = blend(brush, [-20, -38], [18, 38], sign);
  brush.fill(shape);
  brush.restore();

  brush.save();
  round(1);
  brush.clip();
  brush.fillStyle = blend(brush, [-radius * 0.7, -radius], [radius * 0.3, radius * 0.3], ['rgba(255, 255, 255, .5)', 'rgba(255, 255, 255, .08)', 'rgba(255, 255, 255, 0)']);
  brush.beginPath();
  brush.ellipse(-radius * 0.18, -radius * 0.62, radius * 1.02, radius * 0.6, -0.32, 0, Math.PI * 2);
  brush.fill();
  brush.restore();
  return { canvas, side };
}

function eachHole(cell, visit) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) visit((column + 0.5) * cell, (row + 0.5) * cell);
  }
}

function paintPost(brush, x, top, bottom, cell) {
  const wide = cell * POST;
  const metal = brush.createLinearGradient(x, 0, x + wide, 0);
  [[0, '#8c8497'], [0.16, '#f7f4fa'], [0.34, '#ffffff'], [0.5, '#b5adc0'], [0.72, '#8a8196'], [0.88, '#e6e0ec'], [1, '#978ea3']].forEach(([at, color]) => metal.addColorStop(at, color));
  brush.fillStyle = metal;
  brush.beginPath();
  brush.roundRect(x, top, wide, bottom - top, [wide / 2, wide / 2, 0, 0]);
  brush.fill();
  const foot = [x - cell * FOOT, bottom - cell * 0.17, wide + cell * FOOT * 2, cell * 0.2];
  brush.fillStyle = blend(brush, [0, foot[1]], [0, foot[1] + foot[3]], ['#ffffff', '#cfc7d8', '#8a8196']);
  brush.beginPath();
  brush.roundRect(...foot, [cell * 0.09, cell * 0.09, cell * 0.04, cell * 0.04]);
  brush.fill();
}

export function paintPanel(brush, cell) {
  const [wide, tall, rim] = [cell * COLUMNS, cell * ROWS, cell * RIM];
  const outer = () => {
    const path = new Path2D();
    path.roundRect(-rim, -rim, wide + rim * 2, tall + rim * 2, cell * 0.2);
    return path;
  };
  const shape = outer();
  eachHole(cell, (x, y) => {
    shape.moveTo(x + cell * HOLE, y);
    shape.arc(x, y, cell * HOLE, 0, Math.PI * 2);
  });

  const low = tall + rim + cell * LEGS;
  [-rim - cell * POST, wide + rim].forEach((x) => paintPost(brush, x, -rim - cell * 0.16, low, cell));

  eachHole(cell, (x, y) => {
    const dim = brush.createRadialGradient(x, y + cell * 0.12, cell * 0.24, x, y + cell * 0.06, cell * 0.47);
    dim.addColorStop(0, 'rgba(6, 16, 32, 0)');
    dim.addColorStop(1, 'rgba(6, 16, 32, .66)');
    brush.fillStyle = dim;
    brush.beginPath();
    brush.arc(x, y, cell * (HOLE + 0.01), 0, Math.PI * 2);
    brush.fill();
  });

  brush.save();
  brush.fillStyle = blend(brush, [0, -rim], [wide * 0.3, tall + rim], ['#3f88dc', '#2764b4', '#194687']);
  brush.fill(shape, 'evenodd');
  brush.clip(shape, 'evenodd');
  brush.fillStyle = blend(brush, [0, 0], [wide, tall], ['rgba(206, 230, 255, .3)', 'rgba(206, 230, 255, .02)', 'rgba(206, 230, 255, .13)', 'rgba(206, 230, 255, 0)']);
  brush.fillRect(-rim, -rim, wide + rim * 2, tall + rim * 2);
  brush.lineWidth = cell * 0.05;
  brush.strokeStyle = blend(brush, [0, -rim], [0, tall + rim], ['rgba(214, 234, 255, .95)', 'rgba(214, 234, 255, .16)', 'rgba(4, 16, 40, .75)']);
  brush.stroke(outer());
  brush.restore();

  eachHole(cell, (x, y) => {
    const ring = (size, width, stops) => {
      brush.lineWidth = cell * width;
      brush.strokeStyle = blend(brush, [x - cell * 0.12, y - cell * 0.42], [x + cell * 0.12, y + cell * 0.42], stops);
      brush.beginPath();
      brush.arc(x, y, cell * size, 0, Math.PI * 2);
      brush.stroke();
    };
    ring(HOLE + 0.016, 0.036, ['#0a1c3a', '#1d4684', '#7db2ec']);
    ring(HOLE + 0.044, 0.018, ['rgba(200, 226, 255, .1)', 'rgba(200, 226, 255, .2)', 'rgba(220, 238, 255, .7)']);
  });
}

export function paintBar(brush, cell) {
  const [wide, low] = [cell * COLUMNS, cell * (ROWS + RIM)];
  brush.fillStyle = blend(brush, [0, low], [0, low + cell * 0.18], ['#ffffff', '#c3bbcd', '#847b90']);
  brush.beginPath();
  brush.roundRect(-cell * RIM, low + cell * 0.02, wide + cell * RIM * 2, cell * 0.16, cell * 0.06);
  brush.fill();
}

export function paintBase(brush, cell, density) {
  const [wide, tall, rim] = [cell * COLUMNS, cell * ROWS, cell * RIM];
  castShadow(brush, { blur: cell * 0.6, drop: cell * 0.34, color: 'rgba(22, 44, 66, .42)', density }, (some) => some.fillRect(-rim, 0, wide + rim * 2, tall + cell * 0.3));
  castShadow(brush, { blur: cell * 0.16, drop: cell * 0.05, color: 'rgba(22, 44, 66, .5)', density }, (some) => {
    [-rim - cell * (POST / 2), wide + rim + cell * (POST / 2)].forEach((x) => {
      some.beginPath();
      some.ellipse(x, tall + rim + cell * LEGS, cell * 0.3, cell * 0.07, 0, 0, Math.PI * 2);
      some.fill();
    });
  });
}
