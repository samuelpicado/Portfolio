import { piecesOf, RUGS } from './culprit-props.js';
import { FINE } from '../../comun/sharpness.js';
import { drawHeart, TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

export const RIM = 0.75;
const ASIDE = 0.4;
const GRID = [8, 4];
const TILE = 256;
const LETTERS = 'ABCDEFGHV';
export const GLYPHS = Object.fromEntries([
  ...[...LETTERS].map((letter, i) => [letter, i]), ...[...LETTERS].map((letter, i) => [`no${letter}`, 9 + i]),
  ['cross', 18], ['glow', 19], ['here', 20], ['chalk', 21], ['shade', 22], ['there', 23],
]);

function chaos(seed) {
  let state = (seed * 7919 + 13) % 2147483647;
  return (low = 0, high = 1) => {
    state = (state * 48271) % 2147483647;
    return low + (state / 2147483647) * (high - low);
  };
}

function edges(brush, x, y, wide, tall, thick, light = 0.5, dark = 0.2) {
  brush.fillStyle = `rgba(255, 255, 255, ${light})`;
  brush.fillRect(x, y, wide, thick);
  brush.fillRect(x, y, thick, tall);
  brush.fillStyle = `rgba(31, 52, 63, ${dark})`;
  brush.fillRect(x, y + tall - thick, wide, thick);
  brush.fillRect(x + wide - thick, y, thick, tall);
}
function round(brush, x, y, wide, tall, color, turn = 0) {
  brush.fillStyle = color;
  brush.beginPath();
  brush.ellipse(x, y, wide, tall, turn, 0, TAU);
  brush.fill();
}
function knot(brush, x, y, size, isUp) {
  [[1, 'rgba(120, 66, 34, .2)'], [0.7, 'rgba(120, 66, 34, .3)'], [0.38, 'rgba(84, 40, 22, .55)']].forEach(([part, color]) => round(brush, x, y, size * part * (isUp ? 0.55 : 1.25), size * part * (isUp ? 1.25 : 0.55), color));
}
function vein(brush, [x, y, unit], some, color, width) {
  brush.strokeStyle = color;
  brush.lineWidth = unit * width;
  brush.beginPath();
  brush.moveTo(x + some() * unit, y);
  brush.bezierCurveTo(x + some() * unit, y + unit * 0.35, x + some() * unit, y + unit * 0.65, x + some() * unit, y + unit);
  brush.stroke();
}

const FLOORS = {
  wood(brush, [x, y, unit], some, { row, col }) {
    const tones = ['#d9a36c', '#cf9660', '#e0ad78', '#c98f59'];
    for (let i = 0; i < 4; i += 1) {
      const top = y + (i * unit) / 4;
      brush.fillStyle = tones[Math.floor((((row * 4 + i) * 37 + Math.floor((col + i * 0.5) / 2) * 17) % 11) / 2.8)];
      brush.fillRect(x, top, unit + 1, unit / 4 + 1);
      brush.lineWidth = unit * 0.006;
      for (let k = 0; k < 4; k += 1) {
        brush.strokeStyle = `rgba(120, 66, 34, ${some(0.08, 0.24)})`;
        const level = top + some(0.1, 0.9) * (unit / 4);
        brush.beginPath();
        brush.moveTo(x, level);
        brush.bezierCurveTo(x + unit * 0.3, level + some(-0.03, 0.03) * unit, x + unit * 0.7, level + some(-0.03, 0.03) * unit, x + unit, level);
        brush.stroke();
      }
      if (some() > 0.72) knot(brush, x + some(0.15, 0.85) * unit, top + unit * some(0.09, 0.16), unit * some(0.022, 0.038));
      const sheen = brush.createLinearGradient(0, top, 0, top + unit / 4);
      [[0, 'rgba(255, 236, 200, .34)'], [0.22, 'rgba(255, 236, 200, .06)'], [0.8, 'rgba(96, 48, 26, .02)'], [1, 'rgba(96, 48, 26, .24)']].forEach(([stop, color]) => sheen.addColorStop(stop, color));
      brush.fillStyle = sheen;
      brush.fillRect(x, top, unit + 1, unit / 4);
      brush.fillStyle = 'rgba(80, 36, 20, .62)';
      brush.fillRect(x, top, unit, unit * 0.009);
      if ((col * 2 + i + row) % 4 === 1) {
        brush.fillRect(x + unit * 0.5, top, unit * 0.009, unit / 4);
        [[-0.03, 0.06], [-0.03, 0.19], [0.04, 0.06], [0.04, 0.19]].forEach(([right, low]) => {
          round(brush, x + (0.5 + right) * unit, top + low * unit, unit * 0.0085, unit * 0.0085, 'rgba(64, 30, 20, .75)');
          round(brush, x + (0.497 + right) * unit, top + (low - 0.003) * unit, unit * 0.003, unit * 0.003, 'rgba(255, 240, 214, .7)');
        });
      }
    }
  },
  planks(brush, [x, y, unit], some, { row, col }) {
    for (let i = 0; i < 3; i += 1) {
      const left = x + (i * unit) / 3;
      brush.fillStyle = ['#e2bb8d', '#d7ab7a', '#ebc79c', '#dcb284'][(col * 3 + i * 5) % 4];
      brush.fillRect(left, y, unit / 3 + 1, unit + 1);
      brush.lineWidth = unit * 0.006;
      for (let k = 0; k < 3; k += 1) {
        const at = left + some(0.12, 0.88) * (unit / 3);
        brush.strokeStyle = `rgba(130, 84, 48, ${some(0.1, 0.26)})`;
        brush.beginPath();
        brush.moveTo(at, y);
        brush.bezierCurveTo(at + some(-0.02, 0.02) * unit, y + unit * 0.3, at + some(-0.02, 0.02) * unit, y + unit * 0.7, at, y + unit);
        brush.stroke();
      }
      if (some() > 0.66) knot(brush, left + unit * some(0.1, 0.23), y + some(0.2, 0.8) * unit, unit * some(0.026, 0.044), true);
      const sheen = brush.createLinearGradient(left, 0, left + unit / 3, 0);
      [[0, 'rgba(255, 244, 218, .4)'], [0.16, 'rgba(255, 244, 218, .06)'], [0.84, 'rgba(110, 64, 38, .02)'], [1, 'rgba(110, 64, 38, .26)']].forEach(([stop, color]) => sheen.addColorStop(stop, color));
      brush.fillStyle = sheen;
      brush.fillRect(left, y, unit / 3, unit + 1);
      brush.fillStyle = 'rgba(70, 36, 26, .72)';
      brush.fillRect(left, y, unit * 0.014, unit);
      if ((row + i) % 2) {
        brush.fillRect(left, y, unit / 3, unit * 0.011);
        [0.25, 0.75].forEach((part) => {
          brush.beginPath();
          brush.arc(left + (unit / 3) * part, y + unit * 0.05, unit * 0.011, 0, TAU);
          brush.fill();
        });
      }
    }
  },
  checks(brush, [x, y, unit], some, { row, col }) {
    for (let i = 0; i < 4; i += 1) {
      const [down, across] = [Math.floor(i / 2), i % 2];
      brush.fillStyle = (down + across) % 2 ? '#b2dfd6' : '#fff6f1';
      brush.fillRect(x + (across * unit) / 2, y + (down * unit) / 2, unit / 2 + 1, unit / 2 + 1);
      brush.fillStyle = `rgba(255, 255, 255, ${0.08 + ((row + col + i) % 3) * 0.05})`;
      brush.beginPath();
      brush.moveTo(x + (across * unit) / 2, y + (down * unit) / 2);
      brush.lineTo(x + ((across + 0.8) * unit) / 2, y + (down * unit) / 2);
      brush.lineTo(x + (across * unit) / 2, y + ((down + 0.8) * unit) / 2);
      brush.fill();
      const isRosy = (down + across) % 2;
      for (let k = 0; k < 2; k += 1) vein(brush, [x + (across * unit) / 2, y + (down * unit) / 2, unit / 2], some, isRosy ? 'rgba(255, 226, 238, .3)' : 'rgba(224, 160, 188, .24)', 0.012);
      edges(brush, x + (across * unit) / 2, y + (down * unit) / 2, unit / 2, unit / 2, unit * 0.008, 0.62, 0.13);
    }
  },
  tiles(brush, [x, y, unit], some) {
    brush.fillStyle = '#f2fbfb';
    brush.fillRect(x, y, unit + 1, unit + 1);
    const step = unit / 4;
    for (let i = 0; i < 16; i += 1) {
      brush.fillStyle = ['#a9dfe0', '#bce8e6', '#9bd5da', '#c8eeec'][Math.floor(some(0, 4))];
      brush.beginPath();
      const [left, top] = [x + (i % 4) * step + step * 0.05, y + Math.floor(i / 4) * step + step * 0.05];
      brush.roundRect(left, top, step * 0.9, step * 0.9, step * 0.12);
      brush.fill();
      const glaze = brush.createLinearGradient(left, top, left + step * 0.9, top + step * 0.9);
      [[0, 'rgba(255, 255, 255, .62)'], [0.4, 'rgba(255, 255, 255, .05)'], [1, 'rgba(28, 108, 124, .24)']].forEach(([stop, color]) => glaze.addColorStop(stop, color));
      brush.fillStyle = glaze;
      brush.fill();
      brush.fillStyle = 'rgba(255, 255, 255, .78)';
      brush.beginPath();
      brush.roundRect(left + step * 0.12, top + step * 0.1, step * 0.3, step * 0.07, step * 0.035);
      brush.fill();
    }
  },
  marble(brush, [x, y, unit], some, { row, col }) {
    brush.fillStyle = (row + col) % 2 ? '#f1f2f3' : '#e4e6e8';
    brush.fillRect(x, y, unit + 1, unit + 1);
    for (let k = 0; k < 7; k += 1) vein(brush, [x, y, unit], some, `rgba(${k % 2 ? '168, 132, 166' : '206, 172, 190'}, ${some(0.14, 0.42)})`, some(0.003, 0.014));
    const polish = brush.createLinearGradient(x, y, x + unit, y + unit);
    [[0, 'rgba(255, 255, 255, .5)'], [0.32, 'rgba(255, 255, 255, 0)'], [0.46, 'rgba(255, 255, 255, .26)'], [0.56, 'rgba(255, 255, 255, 0)'], [1, 'rgba(80, 100, 110, .14)']].forEach(([stop, color]) => polish.addColorStop(stop, color));
    brush.fillStyle = polish;
    brush.fillRect(x, y, unit + 1, unit + 1);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([right, low]) => {
      brush.save();
      brush.translate(x + right * unit, y + low * unit);
      brush.rotate(Math.PI / 4);
      [[0.19, '#d9a24a'], [0.162, '#8d9fac'], [0.12, '#abbac5']].forEach(([wide, color]) => {
        brush.fillStyle = color;
        brush.fillRect((-unit * wide) / 2, (-unit * wide) / 2, unit * wide, unit * wide);
      });
      brush.restore();
    });
  },
  carpet(brush, box, some) {
    weave(brush, box, some, '#c2d6e7', '#a4c0d7', '#dbe8f3');
    const [x, y, unit] = box;
    [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.5]].forEach(([right, low], i) => {
      const [left, top, wide] = [x + right * unit, y + low * unit, unit * (i > 3 ? 0.13 : 0.09)];
      drawHeart(brush, left, top + unit * 0.007, wide, 'rgba(176, 62, 112, .42)');
      drawHeart(brush, left, top, wide, i > 3 ? 'rgba(255, 238, 244, .82)' : 'rgba(255, 224, 236, .7)');
    });
  },
  velvet(brush, [x, y, unit], some) {
    weave(brush, [x, y, unit], some, '#842e36', '#6b2028', '#9d414b');
    brush.strokeStyle = 'rgba(255, 205, 120, .62)';
    brush.lineWidth = unit * 0.014;
    brush.beginPath();
    brush.moveTo(x + unit / 2, y);
    brush.lineTo(x + unit, y + unit / 2);
    brush.lineTo(x + unit / 2, y + unit);
    brush.lineTo(x, y + unit / 2);
    brush.closePath();
    brush.stroke();
    brush.setLineDash([unit * 0.02, unit * 0.026]);
    brush.lineWidth = unit * 0.009;
    brush.beginPath();
    [[0.5, 0.1], [0.9, 0.5], [0.5, 0.9], [0.1, 0.5]].forEach(([right, low], i) => brush[i ? 'lineTo' : 'moveTo'](x + right * unit, y + low * unit));
    brush.closePath();
    brush.stroke();
    brush.setLineDash([]);
    [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]].forEach(([right, low]) => {
      drawHeart(brush, x + right * unit, y + low * unit + unit * 0.008, unit * 0.15, 'rgba(20, 39, 48, .5)');
      drawHeart(brush, x + right * unit, y + low * unit, unit * 0.14, '#e9b565');
      drawHeart(brush, x + right * unit, y + low * unit, unit * 0.08, '#7d2b32');
    });
  },
  grass(brush, [x, y, unit], some) {
    brush.fillStyle = '#8fc46a';
    brush.fillRect(x, y, unit + 1, unit + 1);
    for (let k = 0; k < 5; k += 1) {
      brush.fillStyle = ['rgba(120, 180, 84, .5)', 'rgba(172, 216, 126, .45)'][k % 2];
      brush.beginPath();
      brush.ellipse(x + some(0.15, 0.85) * unit, y + some(0.15, 0.85) * unit, unit * some(0.08, 0.15), unit * some(0.06, 0.12), some(0, 3), 0, TAU);
      brush.fill();
    }
    brush.lineWidth = unit * 0.012;
    brush.lineCap = 'round';
    for (let k = 0; k < 46; k += 1) {
      const [left, top] = [x + some(0.04, 0.96) * unit, y + some(0.08, 0.98) * unit];
      brush.strokeStyle = ['#6ea84e', '#7dba58', '#a9d67c', '#5f9845'][k % 4];
      brush.beginPath();
      brush.moveTo(left, top);
      brush.quadraticCurveTo(left, top - unit * 0.04, left + some(-0.03, 0.03) * unit, top - unit * some(0.05, 0.08));
      brush.stroke();
    }
    for (let k = 0; k < 3; k += 1) {
      const [left, top] = [x + some(0.1, 0.9) * unit, y + some(0.1, 0.9) * unit];
      brush.fillStyle = ['#ffffff', '#fbf1d7', '#fff1a8'][k];
      for (let i = 0; i < 5; i += 1) {
        brush.beginPath();
        brush.arc(left + Math.cos(i * 1.257) * unit * 0.018, top + Math.sin(i * 1.257) * unit * 0.018, unit * 0.014, 0, TAU);
        brush.fill();
      }
      brush.fillStyle = '#f2a52c';
      brush.beginPath();
      brush.arc(left, top, unit * 0.011, 0, TAU);
      brush.fill();
    }
  },
  sand(brush, [x, y, unit], some) {
    brush.fillStyle = '#f5ddad';
    brush.fillRect(x, y, unit + 1, unit + 1);
    brush.lineWidth = unit * 0.012;
    for (let k = 0; k < 6; k += 1) {
      const top = y + ((k + some(0.2, 0.8)) * unit) / 6;
      brush.strokeStyle = k % 2 ? 'rgba(214, 170, 104, .42)' : 'rgba(255, 246, 220, .8)';
      brush.beginPath();
      brush.moveTo(x, top);
      brush.bezierCurveTo(x + unit * 0.3, top - unit * 0.05, x + unit * 0.65, top + unit * 0.05, x + unit, top);
      brush.stroke();
    }
    for (let k = 0; k < 60; k += 1) {
      brush.fillStyle = ['rgba(176, 124, 66, .5)', 'rgba(255, 255, 255, .8)', 'rgba(222, 170, 98, .7)'][k % 3];
      brush.fillRect(x + some() * unit, y + some() * unit, unit * 0.011, unit * 0.011);
    }
  },
  stone(brush, [x, y, unit], some, { row, col }) {
    brush.fillStyle = '#8f8499';
    brush.fillRect(x, y, unit + 1, unit + 1);
    const layout = (row + col) % 2 ? [[0, 0, 0.6, 0.45], [0.6, 0, 0.4, 0.62], [0, 0.45, 0.32, 0.55], [0.32, 0.45, 0.28, 0.55], [0.6, 0.62, 0.4, 0.38]] : [[0, 0, 0.38, 0.6], [0.38, 0, 0.62, 0.38], [0.38, 0.38, 0.34, 0.62], [0.72, 0.38, 0.28, 0.62], [0, 0.6, 0.38, 0.4]];
    layout.forEach(([left, top, wide, tall]) => {
      brush.fillStyle = ['#cbc1d0', '#d8cfdb', '#beb3c5', '#d1c5cd'][Math.floor(some(0, 4))];
      const gap = 0.022;
      brush.beginPath();
      brush.roundRect(x + (left + gap) * unit, y + (top + gap) * unit, (wide - gap * 2) * unit, (tall - gap * 2) * unit, unit * 0.055);
      brush.fill();
      brush.strokeStyle = 'rgba(255, 255, 255, .4)';
      brush.lineWidth = unit * 0.01;
      brush.beginPath();
      brush.moveTo(x + (left + gap * 2.4) * unit, y + (top + gap * 1.7) * unit);
      brush.lineTo(x + (left + wide - gap * 2.4) * unit, y + (top + gap * 1.7) * unit);
      brush.stroke();
      brush.strokeStyle = 'rgba(52, 69, 78, .34)';
      brush.beginPath();
      brush.moveTo(x + (left + gap * 2.4) * unit, y + (top + tall - gap * 1.6) * unit);
      brush.lineTo(x + (left + wide - gap * 2.4) * unit, y + (top + tall - gap * 1.6) * unit);
      brush.stroke();
      for (let k = 0; k < 6; k += 1) round(brush, x + (left + some(0.14, 0.86) * wide) * unit, y + (top + some(0.14, 0.86) * tall) * unit, unit * some(0.004, 0.011), unit * some(0.004, 0.009), k % 2 ? 'rgba(76, 93, 102, .3)' : 'rgba(255, 255, 255, .42)');
      if (some() > 0.6) {
        const [from, down] = [x + (left + wide * some(0.25, 0.6)) * unit, y + (top + gap * 2) * unit];
        brush.strokeStyle = 'rgba(58, 75, 84, .5)';
        brush.lineWidth = unit * 0.006;
        brush.beginPath();
        brush.moveTo(from, down);
        [[0.03, 0.05], [-0.01, 0.1], [0.05, 0.16]].forEach(([right, low]) => brush.lineTo(from + right * unit, down + low * unit));
        brush.stroke();
      }
      if (some() > 0.5) for (let k = 0; k < 5; k += 1) round(brush, x + (left + some(-0.01, 0.05)) * unit, y + (top + some(0, 0.12)) * unit, unit * some(0.012, 0.024), unit * some(0.01, 0.018), ['rgba(126, 168, 104, .8)', 'rgba(154, 192, 122, .8)'][k % 2]);
    });
  },
  dirt(brush, [x, y, unit], some) {
    brush.fillStyle = '#c99c6d';
    brush.fillRect(x, y, unit + 1, unit + 1);
    for (let k = 0; k < 7; k += 1) {
      brush.fillStyle = k % 2 ? 'rgba(164, 114, 72, .3)' : 'rgba(226, 184, 134, .45)';
      brush.beginPath();
      brush.ellipse(x + some() * unit, y + some() * unit, unit * some(0.06, 0.18), unit * some(0.04, 0.1), some(0, 3), 0, TAU);
      brush.fill();
    }
    brush.lineWidth = unit * 0.011;
    for (let k = 0; k < 15; k += 1) {
      const [left, top, lean] = [x + some(0.05, 0.95) * unit, y + some(0.05, 0.95) * unit, some(0, 3.14)];
      brush.strokeStyle = ['#ecc873', '#d9ae52', '#f5dc9a'][k % 3];
      brush.beginPath();
      brush.moveTo(left, top);
      brush.lineTo(left + Math.cos(lean) * unit * 0.1, top + Math.sin(lean) * unit * 0.1);
      brush.stroke();
    }
    for (let k = 0; k < 7; k += 1) {
      const [left, top, wide] = [x + some(0.06, 0.94) * unit, y + some(0.06, 0.94) * unit, unit * some(0.01, 0.02)];
      round(brush, left, top + unit * 0.006, wide, wide * 0.8, 'rgba(88, 50, 34, .42)');
      round(brush, left, top, wide, wide * 0.8, ['#b89a86', '#d6c0ae', '#a4816c'][k % 3]);
    }
  },
};
function weave(brush, [x, y, unit], some, base, deep, light) {
  brush.fillStyle = base;
  brush.fillRect(x, y, unit + 1, unit + 1);
  const step = unit / 22;
  for (let row = 0; row < 22; row += 1) {
    for (let col = 0; col < 22; col += 1) {
      brush.globalAlpha = some(0.1, 0.42);
      brush.fillStyle = (row + col) % 2 ? deep : light;
      brush.fillRect(x + col * step, y + row * step, step * 0.8, step * 0.5);
    }
  }
  brush.globalAlpha = 1;
}

function paintRug(brush, piece, unit, seed) {
  const [x, y, wide, tall] = [piece.left, piece.top, piece.wide, piece.tall].map((value) => value * unit);
  const [base, line, accent] = RUGS[seed % RUGS.length];
  const edge = unit * 0.1;
  brush.save();
  brush.shadowColor = 'rgba(28, 44, 52, .45)';
  brush.shadowBlur = unit * 0.05;
  brush.shadowOffsetY = unit * 0.02;
  brush.fillStyle = base;
  brush.beginPath();
  brush.roundRect(x + edge, y + edge, wide - edge * 2, tall - edge * 2, unit * 0.03);
  brush.fill();
  brush.restore();
  [[0.045, line, 0.02], [0.085, accent, 0.03], [0.13, line, 0.012]].forEach(([inset, color, width]) => {
    const gap = edge + inset * unit;
    brush.strokeStyle = color;
    brush.lineWidth = width * unit;
    brush.strokeRect(x + gap, y + gap, wide - gap * 2, tall - gap * 2);
  });
  for (let row = 0; row < piece.tall; row += 1) {
    for (let col = 0; col < piece.wide; col += 1) {
      const [left, top] = [x + (col + 0.5) * unit, y + (row + 0.5) * unit];
      brush.save();
      brush.translate(left, top);
      brush.rotate(Math.PI / 4);
      [[0.36, line], [0.32, base], [0.26, accent], [0.19, base]].forEach(([size, color]) => {
        brush.fillStyle = color;
        brush.fillRect((-size * unit) / 2, (-size * unit) / 2, size * unit, size * unit);
      });
      brush.restore();
      drawHeart(brush, left, top + unit * 0.004, unit * 0.11, line);
    }
  }
  brush.globalAlpha = 0.09;
  brush.strokeStyle = '#ffffff';
  brush.lineWidth = unit * 0.006;
  for (let i = 0; i < (tall / unit) * 40; i += 1) {
    const level = y + edge + (i / ((tall / unit) * 40)) * (tall - edge * 2);
    brush.beginPath();
    brush.moveTo(x + edge, level);
    brush.lineTo(x + wide - edge, level);
    brush.stroke();
  }
  brush.globalAlpha = 1;
}
function paintTowel(brush, { left, top }, unit, seed) {
  const [x, y] = [(left + 0.5) * unit, (top + 0.5) * unit];
  const colors = [['#f47f6a', '#ffffff'], ['#2fa6c9', '#fff6d8'], ['#ffb03a', '#ffffff']][seed % 3];
  brush.save();
  brush.translate(x, y);
  brush.rotate(seed % 2 ? 0.1 : -0.12);
  const [wide, tall] = [unit * 0.56, unit * 0.82];
  brush.save();
  brush.shadowColor = 'rgba(120, 70, 30, .5)';
  brush.shadowBlur = unit * 0.04;
  brush.shadowOffsetY = unit * 0.016;
  brush.fillStyle = colors[1];
  brush.beginPath();
  brush.roundRect(-wide / 2, -tall / 2, wide, tall, unit * 0.03);
  brush.fill();
  brush.restore();
  brush.fillStyle = colors[0];
  for (let i = 0; i < 5; i += 1) brush.fillRect(-wide / 2, -tall / 2 + tall * (0.06 + i * 0.19), wide, tall * 0.1);
  drawHeart(brush, 0, 0, unit * 0.24, colors[1]);
  drawHeart(brush, 0, 0, unit * 0.17, colors[0]);
  brush.restore();
}

function paintContact(brush, { kind, left, top, wide, tall }, unit) {
  const isRound = wide === 1 && tall === 1;
  const reach = isRound ? 0.66 : 0.7;
  brush.save();
  brush.translate((left + wide / 2) * unit, (top + tall / 2 + 0.03) * unit);
  brush.scale(wide * unit, tall * unit);
  const shade = brush.createRadialGradient(0, 0, 0, 0, 0, reach);
  const deep = kind === 'puddle' ? 0.12 : 0.46;
  [[0, deep], [0.45, deep * 0.9], [0.72, deep * 0.4], [1, 0]].forEach(([stop, alpha]) => shade.addColorStop(stop, `rgba(21, 38, 47, ${alpha})`));
  brush.fillStyle = shade;
  brush.fillRect(-0.56, -0.56, 1.12, 1.12);
  brush.restore();
}

export function paintFloor(plan) {
  const { size, cells, scene } = plan;
  return blank(FINE, FINE, (brush) => {
    const unit = FINE / size;
    const isWatery = ['ship', 'castle'].includes(scene.id);
    cells.forEach((cell) => {
      const [x, y] = [cell.col * unit, cell.row * unit];
      const some = chaos(cell.at + scene.id.charCodeAt(1) * 31);
      brush.save();
      brush.beginPath();
      brush.rect(x, y, unit + 0.5, unit + 0.5);
      brush.clip();
      if (cell.room) FLOORS[scene.rooms[cell.room][1]](brush, [x, y, unit], some, cell);
      else if (isWatery) {
        brush.fillStyle = '#4ba6cf';
        brush.fillRect(x, y, unit + 1, unit + 1);
        brush.lineCap = 'round';
        for (let k = 0; k < 7; k += 1) {
          const [left, top] = [x + some(0, 0.8) * unit, y + ((k + some(0.2, 0.8)) / 7) * unit];
          brush.strokeStyle = k % 2 ? 'rgba(255, 255, 255, .6)' : 'rgba(34, 116, 168, .5)';
          brush.lineWidth = unit * 0.016;
          brush.beginPath();
          brush.moveTo(left, top);
          brush.quadraticCurveTo(left + unit * 0.07, top - unit * 0.045, left + unit * 0.14, top);
          brush.quadraticCurveTo(left + unit * 0.21, top + unit * 0.045, left + unit * 0.28, top);
          brush.stroke();
        }
      } else {
        brush.fillStyle = '#203540';
        brush.fillRect(x, y, unit + 1, unit + 1);
        for (let k = 0; k < 9; k += 1) drawHeart(brush, x + ((k % 3) + 0.5) * (unit / 3), y + (Math.floor(k / 3) + 0.5) * (unit / 3), unit * 0.075, 'rgba(255, 160, 214, .16)');
      }
      brush.restore();
    });
    cells.forEach(({ row, col, room }) => {
      if (!room) return;
      brush.strokeStyle = 'rgba(39, 62, 73, .3)';
      brush.lineWidth = unit * 0.016;
      brush.strokeRect(col * unit, row * unit, unit, unit);
      brush.strokeStyle = 'rgba(255, 255, 255, .26)';
      brush.lineWidth = unit * 0.01;
      brush.strokeRect((col + 0.017) * unit, (row + 0.017) * unit, unit * 0.966, unit * 0.966);
    });
    const pieces = piecesOf(plan);
    pieces.forEach((piece, i) => {
      if (piece.kind === 'rug') paintRug(brush, piece, unit, i);
      else if (piece.kind === 'towel') paintTowel(brush, piece, unit, i);
      else if (piece.kind === 'lamp') {
        const [x, y] = [(piece.left + 0.5) * unit, (piece.top + 0.5) * unit];
        const glow = brush.createRadialGradient(x, y, unit * 0.1, x, y, unit * 0.52);
        glow.addColorStop(0, 'rgba(255, 238, 160, .85)');
        glow.addColorStop(1, 'rgba(255, 238, 160, 0)');
        brush.fillStyle = glow;
        brush.fillRect(x - unit / 2, y - unit / 2, unit, unit);
      }
    });
    pieces.forEach((piece) => { if (!['rug', 'towel'].includes(piece.kind)) paintContact(brush, piece, unit); });
    cells.forEach(({ row, col, room, sides }) => {
      if (!room) return;
      const [x, y] = [col * unit, row * unit];
      [['n', 0, 0, 0, 0.2], ['s', 0, 1, 0, 0.88], ['w', 0, 0, 0.16, 0], ['e', 1, 0, 0.88, 0]].forEach(([side, fromX, fromY, toX, toY]) => {
        if (sides[side]) return;
        const fade = brush.createLinearGradient(x + fromX * unit, y + fromY * unit, x + toX * unit, y + toY * unit);
        fade.addColorStop(0, 'rgba(25, 48, 59, .36)');
        fade.addColorStop(1, 'rgba(25, 48, 59, 0)');
        brush.fillStyle = fade;
        brush.fillRect(x, y, unit, unit);
      });
    });
  });
}

export function paintRim(size) {
  const whole = size + RIM * 2;
  const detail = Math.round(FINE / 1.5);
  return blank(detail, detail, (brush) => {
    const unit = detail / whole;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = `700 ${unit * 0.26}px Bricolage, sans-serif`;
    brush.fillStyle = '#f8f2e3';
    for (let i = 0; i < size; i += 1) {
      const along = (RIM + i + 0.5) * unit;
      brush.fillText(String(i + 1), along, (whole - RIM + ASIDE + 0.13) * unit);
      [RIM - ASIDE, whole - RIM + ASIDE].forEach((across) => brush.fillText(String(i + 1), across * unit, along + 0.015 * unit));
    }
  });
}

export function paintSigns(signs, tall) {
  const unit = 190 / tall;
  const wide = Math.max(...signs.map((sign) => sign.wide)) + 0.1;
  const step = tall + 0.1;
  const [width, height] = [wide * unit, step * signs.length * unit].map(Math.ceil);
  const canvas = blank(width, height, (brush) => {
    brush.scale(unit, unit);
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    signs.forEach((sign, i) => {
      const [x, y] = [0.05, i * step + 0.05];
      if (sign.isPole) {
        const coat = brush.createLinearGradient(0, y + (tall - sign.wide) / 2, 0, y + (tall + sign.wide) / 2);
        [[0, '#fff2cc'], [0.5, '#ffcf6e'], [1, '#e0a23c']].forEach(([stop, color]) => coat.addColorStop(stop, color));
        brush.fillStyle = coat;
        brush.beginPath();
        brush.arc(x + sign.wide / 2, y + tall / 2, sign.wide / 2, 0, TAU);
        brush.fill();
        brush.fillStyle = '#29424f';
        brush.font = `400 ${sign.wide * 0.62}px "Archivo Black", Bricolage, sans-serif`;
        brush.fillText(sign.title, x + sign.wide / 2, y + tall * 0.53);
        return;
      }
      brush.fillStyle = '#29424f';
      brush.beginPath();
      brush.roundRect(x, y, sign.wide, tall, tall * 0.42);
      brush.fill();
      brush.fillStyle = '#fffaf5';
      brush.beginPath();
      brush.roundRect(x + tall * 0.075, y + tall * 0.075, sign.wide - tall * 0.15, tall * 0.85, tall * 0.36);
      brush.fill();
      brush.fillStyle = '#1d343f';
      brush.font = `750 ${tall * 0.6}px Bricolage, sans-serif`;
      brush.fillText(sign.title, x + sign.wide / 2, y + tall * 0.51, sign.wide - tall * 0.5);
    });
  });
  const places = signs.map((sign, i) => {
    const [left, top] = [0.05, i * step + 0.05];
    return [left * unit, top * unit, (left + sign.wide) * unit, (top + tall) * unit].map((value, k) => (k % 2 ? 1 - value / height : value / width));
  });
  return { canvas, places };
}

function paintGlyphs() {
  return blank(GRID[0] * TILE, GRID[1] * TILE, (brush) => {
    const on = (name, draw) => {
      const at = GLYPHS[name];
      brush.save();
      brush.translate((at % GRID[0]) * TILE + TILE / 2, Math.floor(at / GRID[0]) * TILE + TILE / 2);
      brush.scale(TILE / 100, TILE / 100);
      draw();
      brush.restore();
    };
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.lineCap = 'round';
    [...LETTERS].forEach((letter) => [letter, `no${letter}`].forEach((name) => on(name, () => {
      const isNo = name.length > 1;
      brush.shadowColor = 'rgba(20, 40, 50, .5)';
      brush.shadowBlur = 14;
      brush.fillStyle = isNo ? 'rgba(255, 246, 250, .8)' : '#fffdfb';
      brush.beginPath();
      brush.arc(0, 0, 38, 0, TAU);
      brush.fill();
      brush.shadowColor = 'transparent';
      brush.fillStyle = isNo ? '#7d949a' : '#0b5f53';
      brush.font = '400 50px "Archivo Black", Bricolage, sans-serif';
      brush.fillText(letter, 0, 3.5);
      if (!isNo) return;
      brush.strokeStyle = '#b82430';
      brush.lineWidth = 9;
      brush.beginPath();
      brush.moveTo(-27, 25);
      brush.lineTo(27, -25);
      brush.stroke();
    })));
    on('cross', () => {
      [[21, 'rgba(255, 255, 255, .92)'], [12.5, '#1f3540']].forEach(([width, tone]) => {
        brush.lineWidth = width;
        brush.strokeStyle = tone;
        [[-1, 1], [1, 1]].forEach(([side]) => {
          brush.beginPath();
          brush.moveTo(side * -26, -25);
          brush.quadraticCurveTo(side * 3, -3, side * 26, 26);
          brush.stroke();
        });
      });
    });
    on('there', () => {
      brush.shadowColor = 'rgba(40, 30, 90, .5)';
      brush.shadowBlur = 10;
      brush.strokeStyle = '#ffffff';
      brush.lineWidth = 11;
      brush.beginPath();
      brush.roundRect(-35, -35, 70, 70, 12);
      brush.stroke();
      brush.shadowColor = 'transparent';
      brush.strokeStyle = '#5b67b8';
      brush.lineWidth = 6;
      brush.setLineDash([11, 9]);
      brush.stroke();
    });
    on('glow', () => {
      brush.shadowColor = 'rgba(255, 246, 196, .95)';
      brush.shadowBlur = 20;
      brush.fillStyle = 'rgba(255, 240, 160, .36)';
      brush.strokeStyle = '#fffbe2';
      brush.lineWidth = 5;
      brush.beginPath();
      brush.roundRect(-41, -41, 82, 82, 13);
      brush.fill();
      brush.stroke();
    });
    on('here', () => {
      brush.shadowColor = 'rgba(26, 51, 64, .55)';
      brush.shadowBlur = 12;
      brush.strokeStyle = '#ffffff';
      brush.lineWidth = 12;
      brush.beginPath();
      brush.roundRect(-40, -40, 80, 80, 14);
      brush.stroke();
      brush.shadowColor = 'transparent';
      brush.strokeStyle = '#0d8a78';
      brush.lineWidth = 6.5;
      brush.stroke();
    });
    on('chalk', () => {
      brush.strokeStyle = 'rgba(255, 255, 255, .95)';
      brush.lineWidth = 3.6;
      brush.setLineDash([7, 5]);
      brush.beginPath();
      brush.moveTo(-9, -22);
      brush.bezierCurveTo(-26, -48, 26, -48, 9, -22);
      brush.bezierCurveTo(24, -20, 40, -14, 42, -3);
      brush.bezierCurveTo(38, 7, 27, 2, 20, 0);
      brush.bezierCurveTo(26, 18, 30, 34, 24, 43);
      brush.bezierCurveTo(8, 48, -8, 48, -24, 43);
      brush.bezierCurveTo(-30, 34, -26, 18, -20, 0);
      brush.bezierCurveTo(-27, 2, -38, 7, -42, -3);
      brush.bezierCurveTo(-40, -14, -24, -20, -9, -22);
      brush.stroke();
    });
    on('shade', () => {
      brush.fillStyle = 'rgba(26, 46, 56, .4)';
      brush.fillRect(-49, -49, 98, 98);
    });
  });
}

const MOST = 600;
export const drawGlyphs = (stage) => stage.painting('culprit-glyphs', paintGlyphs);
export function createMarks(stage, size, glyphs, isAbove = false) {
  const material = stage.keep(new THREE.MeshBasicMaterial({ map: glyphs, transparent: true, depthWrite: false, depthTest: !isAbove, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexColors: true }));
  const geometry = new THREE.BufferGeometry();
  const [spots, uvs, tones] = [new Float32Array(MOST * 12), new Float32Array(MOST * 8), new Float32Array(MOST * 16)];
  geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 4).setUsage(THREE.DynamicDrawUsage));
  const index = new Uint16Array(MOST * 6);
  for (let i = 0; i < MOST; i += 1) index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), size * 1.5);
  geometry.setDrawRange(0, 0);
  const mesh = stage.add(geometry, material, { casts: false, gets: false, order: isAbove ? 6 : 2 });
  mesh.frustumCulled = false;
  return {
    mesh,
    draw(list) {
      const count = Math.min(MOST, list.length);
      for (let i = 0; i < count; i += 1) {
        const {
          glyph, x, y, z = 0, size: wide = 1, alpha = 1,
        } = list[i];
        const at = GLYPHS[glyph];
        const [col, row] = [at % GRID[0], Math.floor(at / GRID[0])];
        const half = wide / 2;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([right, high], k) => {
          spots.set([x + right * half, y + high * half, z + 0.014], (i * 4 + k) * 3);
          uvs.set([(col + 0.5 + right * 0.496) / GRID[0], 1 - (row + 0.5 - high * 0.496) / GRID[1]], (i * 4 + k) * 2);
          tones.set([1, 1, 1, alpha], (i * 4 + k) * 4);
        });
      }
      ['position', 'uv', 'color'].forEach((name) => { geometry.attributes[name].needsUpdate = true; });
      geometry.setDrawRange(0, count * 6);
      stage.stir();
    },
  };
}
