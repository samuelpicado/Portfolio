import { CELLS, GROUPS } from './monopoly-cells.js';
import { LOTS } from './rules-monopoly.js';
import { FINE } from '../../comun/sharpness.js';
import { drawHeart } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

export const [CORNER, SIDE] = [1.6, 12.2];
export const NOTES = [500, 100, 50, 20, 10, 5, 1];
const INK = '#1f3540';
const PAPER = '#fff8f3';
const TURN = Math.PI / 2;
const BLACK = '"Archivo Black", Bricolage, sans-serif';
const PLAIN = 'Bricolage, sans-serif';

const line = (brush, points, width, color, isClosed = false) => {
  brush.beginPath();
  points.forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](x, y));
  if (isClosed) brush.closePath();
  Object.assign(brush, { lineWidth: width, strokeStyle: color, lineCap: 'round', lineJoin: 'round' });
  brush.stroke();
};
const box = (brush, x, y, wide, tall, radius, fill) => {
  brush.beginPath();
  brush.roundRect(x, y, wide, tall, radius);
  brush.fillStyle = fill;
  brush.fill();
};
const disc = (brush, x, y, radius, fill) => {
  brush.beginPath();
  brush.arc(x, y, radius, 0, Math.PI * 2);
  brush.fillStyle = fill;
  brush.fill();
};
const arc = (brush, x, y, radius, from, to, width, color) => {
  brush.beginPath();
  brush.arc(x, y, radius, from, to);
  Object.assign(brush, { lineWidth: width, strokeStyle: color, lineCap: 'round' });
  brush.stroke();
};
const shape = (brush, path, fill) => {
  brush.fillStyle = fill;
  brush.fill(new Path2D(path));
};

const ICONS = {
  train(brush) {
    box(brush, -30, -40, 60, 66, 14, '#128270');
    box(brush, -22, -30, 44, 24, 6, '#f4faf7');
    box(brush, -30, 0, 60, 8, 0, '#ffd27a');
    [-17, 17].forEach((x) => disc(brush, x, 16, 5.5, '#f4faf7'));
    line(brush, [[-20, 28], [-32, 44]], 5, INK);
    line(brush, [[20, 28], [32, 44]], 5, INK);
    line(brush, [[-27, 37], [27, 37]], 4, INK);
    drawHeart(brush, 0, -17, 14, '#128270');
  },
  plane(brush) {
    brush.save();
    brush.rotate(0.6);
    shape(brush, 'M0-46C7-46 9-36 9-26L9-12L46 12L46 22L9 11L7 30L18 39L18 46L0 41L-18 46L-18 39L-7 30L-9 11L-46 22L-46 12L-9-12L-9-26C-9-36-7-46 0-46Z', '#8a3bd8');
    drawHeart(brush, 0, -4, 13, '#f4faf7');
    brush.restore();
  },
  ship(brush) {
    shape(brush, 'M-44 8L44 8L32 34L-32 34Z', '#1f3540');
    box(brush, -24, -12, 48, 18, 3, '#fff');
    line(brush, [[-24, -12], [24, -12], [24, 6], [-24, 6]], 3, INK, true);
    [-13, 0, 13].forEach((x) => disc(brush, x, -3, 3.4, '#2f57c4'));
    box(brush, -12, -36, 11, 24, 2, '#128270');
    box(brush, 4, -36, 11, 24, 2, '#128270');
    [[-30, 42], [0, 42], [30, 42]].forEach(([x, y]) => arc(brush, x, y - 6, 12, 0.3, Math.PI - 0.3, 4, '#2f57c4'));
  },
  cable(brush) {
    line(brush, [[-46, -28], [46, -42]], 4, INK);
    line(brush, [[0, -35], [0, -18]], 5, INK);
    box(brush, -32, -18, 64, 54, 13, '#2a9f60');
    box(brush, -24, -8, 21, 22, 4, '#f2fff7');
    box(brush, 3, -8, 21, 22, 4, '#f2fff7');
    box(brush, -32, 20, 64, 6, 0, '#ffd27a');
  },
  light(brush) {
    shape(brush, 'M0-46C-19-46-32-32-32-15C-32-2-24 5-18 13C-15 17-14 21-14 25L14 25C14 21 15 17 18 13C24 5 32-2 32-15C32-32 19-46 0-46Z', '#ffc93f');
    drawHeart(brush, 0, -14, 28, '#fff6d6');
    [[-12, 28, 24, 6], [-10, 36, 20, 6]].forEach((some) => box(brush, ...some, 3, INK));
  },
  signal(brush) {
    [[40, 9], [26, 9], [12, 8]].forEach(([radius, width], i) => arc(brush, 0, 22, radius + 8, -Math.PI * 0.76, -Math.PI * 0.24, width, ['#c5a2f0', '#8a3bd8', '#128270'][i]));
    drawHeart(brush, 0, 24, 19, '#be1825');
  },
  tax(brush) {
    [[14, 0], [4, -2], [-6, 2]].forEach(([y, x]) => {
      brush.save();
      brush.translate(x, y + 14);
      brush.scale(1, 0.42);
      disc(brush, 0, 12, 34, '#b97718');
      disc(brush, 0, 0, 34, '#ffd27a');
      brush.restore();
    });
    brush.save();
    brush.translate(-2, 15);
    brush.scale(1, 0.42);
    drawHeart(brush, 0, 2, 30, '#d89a35');
    brush.restore();
    line(brush, [[0, -44], [0, -18]], 6, '#128270');
    line(brush, [[-10, -27], [0, -16], [10, -27]], 6, '#128270');
  },
  gift(brush) {
    box(brush, -32, -8, 64, 46, 5, '#128270');
    box(brush, -37, -20, 74, 17, 5, '#45b8a3');
    box(brush, -6, -20, 12, 58, 0, '#ffd27a');
    [-1, 1].forEach((way) => {
      brush.save();
      brush.scale(way, 1);
      brush.beginPath();
      brush.moveTo(0, -20);
      brush.bezierCurveTo(6, -44, 34, -46, 30, -30);
      brush.bezierCurveTo(28, -21, 12, -20, 0, -20);
      Object.assign(brush, { lineWidth: 7, strokeStyle: '#f0b94e' });
      brush.stroke();
      brush.restore();
    });
  },
};

export function drawIcon(brush, name, x, y, size) {
  brush.save();
  brush.translate(x, y);
  brush.scale(size / 100, size / 100);
  ICONS[name](brush);
  brush.restore();
}

function envelope(brush, x, y, wide) {
  const tall = wide * 0.66;
  brush.save();
  brush.translate(x, y);
  brush.shadowColor = 'rgba(20, 44, 50, .35)';
  brush.shadowBlur = wide * 0.1;
  brush.shadowOffsetY = wide * 0.04;
  box(brush, -wide / 2, -tall / 2, wide, tall, wide * 0.05, '#fff');
  brush.shadowColor = 'transparent';
  line(brush, [[-wide / 2, -tall / 2 + wide * 0.03], [0, tall * 0.12], [wide / 2, -tall / 2 + wide * 0.03]], wide * 0.03, '#bcd2c9');
  brush.strokeStyle = '#bcd2c9';
  brush.lineWidth = wide * 0.022;
  brush.strokeRect(-wide / 2, -tall / 2, wide, tall);
  drawHeart(brush, 0, tall * 0.1, wide * 0.32, '#128270');
  brush.restore();
}

function split(brush, text, room) {
  const lines = [];
  text.split(' ').forEach((word) => {
    const last = lines.at(-1);
    if (last && brush.measureText(`${last} ${word}`).width <= room) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  });
  return lines;
}
function write(brush, text, x, y, {
  size, room, weight = 700, face = PLAIN, color = INK, lead = 1.06, most = 3,
}) {
  let now = size;
  let lines;
  for (;;) {
    brush.font = `${weight} ${now}px ${face}`;
    lines = room ? split(brush, text, room) : [text];
    const widest = Math.max(...lines.map((some) => brush.measureText(some).width));
    if (!room || (widest <= room && lines.length <= most) || now < size * 0.55) break;
    now *= 0.95;
  }
  Object.assign(brush, { fillStyle: color, textAlign: 'center', textBaseline: 'middle' });
  lines.forEach((some, i) => brush.fillText(some, x, y + (i - (lines.length - 1) / 2) * now * lead));
}

const shade = (brush, x, y, wide, tall, from, to) => {
  const coat = brush.createLinearGradient(x, y, x + wide * 0.4, y + tall);
  coat.addColorStop(0, from);
  coat.addColorStop(1, to);
  brush.fillStyle = coat;
  brush.fillRect(x, y, wide, tall);
};

function paintSlot(brush, cell, name) {
  const {
    kind, group, price, icon, amount,
  } = CELLS[cell];
  const [wide, tall] = [100, CORNER * 100];
  shade(brush, -wide / 2, -tall / 2, wide, tall, PAPER, '#f3eddc');
  if (kind === 'street') {
    const { color } = GROUPS[group];
    brush.fillStyle = color;
    brush.fillRect(-wide / 2, -tall / 2, wide, 36);
    const gloss = brush.createLinearGradient(0, -tall / 2, 0, -tall / 2 + 36);
    gloss.addColorStop(0, 'rgba(255, 255, 255, .3)');
    gloss.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    gloss.addColorStop(1, 'rgba(20, 30, 30, .16)');
    brush.fillStyle = gloss;
    brush.fillRect(-wide / 2, -tall / 2, wide, 36);
    brush.fillStyle = INK;
    brush.fillRect(-wide / 2, -tall / 2 + 35, wide, 1.8);
    write(brush, name, 0, -8, { size: 16.5, room: 90 });
    write(brush, `$${price}`, 0, 62, { size: 18, weight: 800 });
  } else if (kind === 'luck') {
    write(brush, name, 0, -60, { size: 18.5, weight: 800 });
    brush.save();
    brush.translate(0, 14);
    brush.shadowColor = 'rgba(20, 44, 50, .35)';
    brush.shadowBlur = 12;
    brush.shadowOffsetY = 4;
    drawHeart(brush, 0, 0, 84, '#be1825');
    brush.restore();
    write(brush, '?', 0, 11, { size: 48, weight: 400, face: BLACK, color: '#fff' });
  } else if (kind === 'mail') {
    write(brush, name, 0, -60, { size: 18.5, weight: 800 });
    envelope(brush, 0, 14, 80);
  } else {
    write(brush, name, 0, -54, { size: 16.5, room: 90, most: 2 });
    drawIcon(brush, icon, 0, 8, 66);
    write(brush, price ? `$${price}` : `Paga $${amount}`, 0, 62, { size: price ? 18 : 16.5, weight: 800 });
  }
}

const CORNERS = {
  go(brush) {
    shade(brush, -80, -80, 160, 160, '#dff0e9', '#a9d6c6');
    write(brush, 'Salida', 0, -44, { size: 41, weight: 400, face: BLACK, color: '#0c6a5c' });
    write(brush, 'Al pasar, cobra $200', 0, -10, { size: 14, weight: 700 });
    brush.save();
    brush.translate(4, 38);
    brush.fillStyle = '#128270';
    brush.beginPath();
    [[-66, 0], [-34, -26], [-34, -11], [58, -11], [58, 11], [-34, 11], [-34, 26]].forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](x, y));
    brush.closePath();
    brush.lineJoin = 'round';
    brush.lineWidth = 6;
    brush.strokeStyle = '#128270';
    brush.stroke();
    brush.fill();
    [-14, 12, 38].forEach((x) => drawHeart(brush, x, 1, 14, '#d8ede5'));
    brush.restore();
  },
  jail(brush) {
    shade(brush, -80, -80, 160, 160, PAPER, '#efe6cf');
    shade(brush, -36, -80, 116, 116, '#ffb35c', '#f0862f');
    brush.strokeStyle = INK;
    brush.lineWidth = 2;
    brush.strokeRect(-36, -80, 116, 116);
    write(brush, 'De visita', 8, 59, { size: 23, weight: 800 });
    brush.save();
    brush.translate(-58, 0);
    brush.rotate(-TURN);
    write(brush, 'De visita', 6, 0, { size: 23, weight: 800 });
    brush.restore();
  },
  rest(brush) {
    shade(brush, -80, -80, 160, 160, '#e6dcff', '#c4aaf4');
    disc(brush, 4, -18, 38, '#ffe39a');
    disc(brush, 22, -30, 33, '#d8c8fb');
    [[42, -52, 13], [58, -22, 9], [-50, -46, 9], [-56, 6, 7]].forEach(([x, y, size]) => drawHeart(brush, x, y, size, '#fff'));
    write(brush, 'Descanso', 0, 44, { size: 28, weight: 400, face: BLACK, color: '#4b2390' });
    write(brush, 'Aquí no pasa nada', 0, 66, { size: 14.5, weight: 700, color: '#4b2390' });
  },
  arrest(brush) {
    shade(brush, -80, -80, 160, 160, '#ffd9a6', '#ffab62');
    [-1, 1].forEach((way) => {
      arc(brush, way * 34, 2, 25, 0, Math.PI * 2, 10, '#8e8299');
      arc(brush, way * 34, 2, 25, Math.PI * 1.1, Math.PI * 1.6, 4, '#fff');
      box(brush, way * 34 - 9, -31, 18, 13, 3, '#6d6078');
    });
    [-6, 6].forEach((x) => arc(brush, x, -24, 6, 0, Math.PI * 2, 4, '#6d6078'));
    write(brush, 'A la cárcel', 0, -56, { size: 22.5, weight: 400, face: BLACK, color: '#8a2a00' });
    write(brush, 'Sin pasar por la Salida', 0, 55, { size: 16, weight: 700, room: 130, color: '#8a2a00' });
  },
};

function paintHeartland(brush, spots) {
  const half = (SIDE / 2 - CORNER) * 100;
  const coat = brush.createRadialGradient(0, 0, 60, 0, 0, half * 1.4);
  coat.addColorStop(0, '#fbf4e2');
  coat.addColorStop(1, '#ecd9b2');
  brush.fillStyle = coat;
  brush.fillRect(-half, -half, half * 2, half * 2);
  brush.save();
  brush.beginPath();
  brush.rect(-half, -half, half * 2, half * 2);
  brush.clip();
  for (let row = -8; row <= 8; row += 1) {
    for (let column = -8; column <= 8; column += 1) drawHeart(brush, column * 62 + (Math.abs(row) % 2) * 31, row * 58, 22, 'rgba(150, 104, 30, .085)');
  }
  brush.restore();
  brush.strokeStyle = 'rgba(120, 82, 24, .5)';
  brush.lineWidth = 2.4;
  brush.strokeRect(-half + 15, -half + 15, half * 2 - 30, half * 2 - 30);
  brush.save();
  brush.rotate(-0.1);
  brush.shadowColor = 'rgba(16, 44, 46, .45)';
  brush.shadowBlur = 40;
  brush.shadowOffsetY = 12;
  box(brush, -392, -86, 784, 172, 34, '#fff');
  brush.shadowColor = 'transparent';
  const band = brush.createLinearGradient(0, -76, 0, 76);
  [[0, '#2fa793'], [0.28, '#128270'], [0.72, '#0b6456'], [1, '#189180']].forEach(([stop, color]) => band.addColorStop(stop, color));
  box(brush, -382, -76, 764, 152, 26, band);
  brush.strokeStyle = 'rgba(255, 210, 122, .95)';
  brush.lineWidth = 4;
  brush.beginPath();
  brush.roundRect(-368, -62, 736, 124, 18);
  brush.stroke();
  brush.font = `400 112px ${BLACK}`;
  brush.letterSpacing = '4px';
  const width = brush.measureText('Monopoly').width;
  Object.assign(brush, { textAlign: 'center', textBaseline: 'middle', fillStyle: '#fff', shadowColor: 'rgba(4, 44, 38, .5)', shadowBlur: 10, shadowOffsetY: 5 });
  brush.save();
  brush.scale(Math.min(1, 690 / width), 1);
  brush.fillText('Monopoly', 2, -8);
  brush.restore();
  brush.restore();
  spots.forEach(({ at: [x, y], name }) => {
    brush.save();
    brush.translate(x * 100, -y * 100);
    brush.strokeStyle = 'rgba(120, 82, 24, .5)';
    brush.lineWidth = 2.4;
    brush.setLineDash([9, 8]);
    brush.beginPath();
    brush.roundRect(-116, -80, 232, 160, 12);
    brush.stroke();
    brush.restore();
    write(brush, name, x * 100, -y * 100 + 101, { size: 25, weight: 800, color: '#0b5f53' });
  });
}

export function paintBoard(names, spots) {
  return blank(FINE, FINE, (brush, size) => {
    brush.scale(size / SIDE / 100, size / SIDE / 100);
    brush.translate(SIDE * 50, SIDE * 50);
    paintHeartland(brush, spots);
    const reach = (SIDE / 2) * 100;
    CELLS.forEach(({ kind }, cell) => {
      const [side, step] = [Math.floor(cell / 10), cell % 10];
      const [x, y] = step ? [reach - CORNER * 100 - (step - 0.5) * 100, reach - CORNER * 50] : [reach - CORNER * 50, reach - CORNER * 50];
      brush.save();
      brush.rotate(side * TURN);
      brush.translate(x, y);
      if (!step) brush.rotate(-side * TURN);
      if (step) paintSlot(brush, cell, names[cell]);
      else CORNERS[kind](brush);
      brush.strokeStyle = INK;
      brush.lineWidth = 2;
      brush.strokeRect(...(step ? [-50, -CORNER * 50, 100, CORNER * 100] : [-CORNER * 50, -CORNER * 50, CORNER * 100, CORNER * 100]));
      brush.restore();
    });
  });
}

const TILE = [192, 248];
const DEEDS = [7, 5];
const deedAt = (i) => [(i % DEEDS[0]) / DEEDS[0], 1 - (Math.floor(i / DEEDS[0]) + 1) / DEEDS[1], 1 / DEEDS[0], 1 / DEEDS[1]];
export const deedPlace = (cell) => deedAt(LOTS.indexOf(cell));
export const [PAWNED, PLAIN_DEED] = [deedAt(LOTS.length), deedAt(LOTS.length + 1)];
export const paintDeeds = (names) => blank(TILE[0] * DEEDS[0], TILE[1] * DEEDS[1], (brush) => {
  const [wide, tall] = TILE;
  const tile = (i, paint) => {
    brush.save();
    brush.translate((i % DEEDS[0]) * wide, Math.floor(i / DEEDS[0]) * tall);
    paint();
    brush.restore();
  };
  LOTS.forEach((cell, i) => tile(i, () => {
    const { group, price, icon } = CELLS[cell];
    shade(brush, 0, 0, wide, tall, '#fffdfb', '#f2ecdb');
    const { color } = GROUPS[group];
    if (icon) {
      drawIcon(brush, icon, wide / 2, 74, 104);
      write(brush, names[cell], wide / 2, 162, { size: 29, room: wide - 26, most: 2 });
    } else {
      brush.fillStyle = color;
      brush.fillRect(12, 12, wide - 24, 78);
      write(brush, names[cell], wide / 2, 142, { size: 31, room: wide - 26 });
    }
    write(brush, `$${price}`, wide / 2, tall - 29, { size: 30, weight: 800 });
    brush.strokeStyle = 'rgba(31, 53, 64, .55)';
    brush.lineWidth = 5;
    brush.strokeRect(6, 6, wide - 12, tall - 12);
  }));
  tile(LOTS.length + 1, () => {
    brush.fillStyle = PAPER;
    brush.fillRect(0, 0, wide, tall);
  });
  tile(LOTS.length, () => {
    shade(brush, 0, 0, wide, tall, '#8f8199', '#6b5d76');
    write(brush, 'Hipo- teca', wide / 2, tall / 2, { size: 46, room: wide - 40, weight: 800, color: '#fff' });
    brush.strokeStyle = 'rgba(255, 255, 255, .6)';
    brush.lineWidth = 5;
    brush.strokeRect(12, 12, wide - 24, tall - 24);
  });
});

const NOTE = [300, 150];
const NOTE_INKS = ['#c98a1b', '#c8402a', '#6a2bb0', '#1f8a57', '#2f66c9', '#c9552a', '#6b7a80'];
export const notePlace = (kind) => [(kind % 2) / 2, 1 - (Math.floor(kind / 2) + 1) / 4, 1 / 2, 1 / 4];
export const PLAIN_NOTE = notePlace(NOTES.length);
export const paintNotes = () => blank(NOTE[0] * 2, NOTE[1] * 4, (brush) => {
  const [wide, tall] = NOTE;
  NOTES.forEach((value, kind) => {
    const ink = NOTE_INKS[kind];
    brush.save();
    brush.translate((kind % 2) * wide, Math.floor(kind / 2) * tall);
    brush.beginPath();
    brush.rect(0, 0, wide, tall);
    brush.clip();
    brush.fillStyle = '#fffaf2';
    brush.fillRect(0, 0, wide, tall);
    brush.globalAlpha = 0.24;
    brush.fillStyle = ink;
    brush.fillRect(0, 0, wide, tall);
    brush.lineWidth = 1.6;
    brush.strokeStyle = ink;
    for (let i = 0; i < 15; i += 1) {
      brush.beginPath();
      brush.ellipse(wide / 2, tall / 2, 62 + i * 9, 34 + i * 6, 0, 0, Math.PI * 2);
      brush.stroke();
    }
    brush.globalAlpha = 1;
    brush.lineWidth = 7;
    brush.strokeRect(10, 10, wide - 20, tall - 20);
    disc(brush, wide / 2, tall / 2, 50, '#fffaf2');
    drawHeart(brush, wide / 2, tall / 2 + 2, 88, ink);
    write(brush, String(value), wide / 2, tall / 2 - 3, { size: value > 99 ? 32 : 40, weight: 400, face: BLACK, color: '#fff' });
    [[42, 36], [wide - 42, tall - 36]].forEach(([x, y]) => write(brush, String(value), x, y, { size: 27, weight: 800, color: ink }));
    brush.restore();
  });
  brush.fillStyle = '#ece9dc';
  brush.fillRect(wide, tall * 3, wide, tall);
});

export const paintDeck = (kind) => blank(440, 296, (brush, wide, tall) => {
  const isLuck = kind === 'luck';
  shade(brush, 0, 0, wide, tall, isLuck ? '#ffb347' : '#f8fbf9', isLuck ? '#d2691e' : '#c6dfd6');
  brush.strokeStyle = isLuck ? 'rgba(255, 226, 164, .9)' : 'rgba(12, 106, 92, .6)';
  brush.lineWidth = 5;
  brush.beginPath();
  brush.roundRect(15, 15, wide - 30, tall - 30, 14);
  brush.stroke();
  if (isLuck) {
    drawHeart(brush, wide / 2, tall / 2, 196, '#fff');
    write(brush, '?', wide / 2, tall / 2 - 8, { size: 118, weight: 400, face: BLACK, color: '#0c6a5c' });
  } else envelope(brush, wide / 2, tall / 2, 236);
});
