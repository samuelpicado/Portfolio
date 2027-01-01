import { FINE } from '../../comun/sharpness.js';
import { drawHeart, TAU } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { chaos } from '../base/model-parts.js';
import { drawIcon } from './room-icons.js';

const TILE = FINE > 2048 ? 1024 : 768;
export const HUES = { red: '#e23b4e', yellow: '#ffc62e', green: '#3fae5a', blue: '#3a78dc', purple: '#8b4fd0', white: '#fbf6f0' };
export const DARKS = { red: '#7b1e26', yellow: '#a8700a', green: '#1d6a32', blue: '#1c4390', purple: '#532390', white: '#a89aa4' };
export const shadeOf = (color, by) => {
  const parts = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const goal = by < 0 ? 0 : 255;
  return `#${parts.map((part) => Math.round(part + (goal - part) * Math.abs(by)).toString(16).padStart(2, '0')).join('')}`;
};
export const face = (size, weight = 700) => `${weight} ${size}px Bricolage, sans-serif`;

function gear(brush, x, y, radius, teeth, turn = 0) {
  brush.beginPath();
  for (let i = 0; i < teeth * 4; i += 1) {
    const reach = i % 4 < 2 ? radius : radius * 0.8;
    const angle = turn + ((i + (i % 2 ? 0.3 : -0.3)) / (teeth * 4)) * TAU;
    brush.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  brush.closePath();
  brush.moveTo(x + radius * 0.34, y);
  brush.arc(x, y, radius * 0.34, 0, TAU, true);
}

const MOTIFS = {
  stars(brush, size, line) {
    brush.fillStyle = line;
    const star = (x, y, radius) => {
      brush.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const reach = i % 2 ? radius * 0.32 : radius;
        brush.lineTo(x + Math.cos((i * TAU) / 8) * reach, y + Math.sin((i * TAU) / 8) * reach);
      }
      brush.fill();
    };
    [[0.125, 0.25, 0.052], [0.625, 0.25, 0.052], [0.375, 0.75, 0.052], [0.875, 0.75, 0.052]].forEach(([x, y, radius]) => star(x * size, y * size, radius * size));
    [[0.375, 0.25], [0.875, 0.25], [0.125, 0.75], [0.625, 0.75]].forEach(([x, y]) => star(x * size, y * size, 0.022 * size));
  },
  leaves(brush, size, line) {
    const sprig = (x, y, flip) => {
      brush.save();
      brush.translate(x * size, y * size);
      brush.scale(flip, 1);
      Object.assign(brush, { strokeStyle: line, fillStyle: line, lineWidth: size * 0.007, lineCap: 'round' });
      brush.beginPath();
      brush.moveTo(0, size * 0.2);
      brush.bezierCurveTo(size * 0.04, size * 0.08, -size * 0.03, 0, size * 0.02, -size * 0.18);
      brush.stroke();
      [[0.012, 0.13, 0.9], [0.014, 0.09, -0.9], [0.004, 0.03, 0.9], [-0.004, -0.02, -0.8], [0.004, -0.08, 0.8], [0.012, -0.12, -0.8], [0.02, -0.18, 0]].forEach(([dx, dy, lean], i) => {
        brush.save();
        brush.translate(dx * size, dy * size);
        brush.rotate(lean);
        brush.globalAlpha = i % 2 ? 0.95 : 0.7;
        brush.beginPath();
        brush.moveTo(0, 0);
        brush.quadraticCurveTo(size * 0.036, -size * 0.042, 0, -size * 0.09);
        brush.quadraticCurveTo(-size * 0.036, -size * 0.042, 0, 0);
        brush.fill();
        brush.restore();
      });
      brush.restore();
    };
    sprig(0.25, 0.25, 1);
    sprig(0.75, 0.75, -1);
    brush.fillStyle = '#ffffff';
    [[0.75, 0.25], [0.25, 0.75]].forEach(([x, y]) => {
      for (let i = 0; i < 5; i += 1) {
        brush.beginPath();
        brush.arc((x + Math.cos((i * TAU) / 5) * 0.026) * size, (y + Math.sin((i * TAU) / 5) * 0.026) * size, size * 0.021, 0, TAU);
        brush.fill();
      }
      brush.save();
      brush.fillStyle = '#f2b04a';
      brush.beginPath();
      brush.arc(x * size, y * size, size * 0.015, 0, TAU);
      brush.fill();
      brush.restore();
    });
  },
  sky(brush, size, line) {
    const some = chaos(5);
    brush.fillStyle = line;
    for (let i = 0; i < 34; i += 1) {
      const radius = size * some(0.003, 0.008);
      brush.globalAlpha = some(0.35, 0.9);
      brush.beginPath();
      brush.arc(some(0.03, 0.97) * size, some(0.03, 0.97) * size, radius, 0, TAU);
      brush.fill();
    }
    brush.globalAlpha = 1;
    drawIcon(brush, 'moon', 0.26 * size, 0.28 * size, size * 0.17, line);
    drawIcon(brush, 'star', 0.76 * size, 0.24 * size, size * 0.1, line);
    drawIcon(brush, 'star', 0.24 * size, 0.76 * size, size * 0.1, line);
    drawIcon(brush, 'cloud', 0.75 * size, 0.76 * size, size * 0.17, '#dfe8ff');
  },
  gears(brush, size, line) {
    brush.globalAlpha = 0.72;
    brush.fillStyle = line;
    [[0.25, 0.25, 0.13, 12, 0], [0.45, 0.36, 0.075, 8, 0.2], [0.75, 0.75, 0.13, 12, 0.13], [0.95, 0.64, 0.044, 7, 0], [0.55, 0.64, 0.075, 8, 0.1], [0.08, 0.42, 0.04, 7, 0]].forEach(([x, y, radius, teeth, turn]) => {
      gear(brush, x * size, y * size, radius * size, teeth, turn);
      brush.fill();
    });
    brush.globalAlpha = 1;
  },
  crests(brush, size, line) {
    const crest = (x, y, scale) => {
      brush.save();
      brush.translate(x * size, y * size);
      brush.scale(scale * size, scale * size);
      brush.fillStyle = line;
      brush.globalAlpha = 0.85;
      brush.beginPath();
      brush.moveTo(0, -1);
      brush.bezierCurveTo(0.44, -0.5, 0.2, -0.14, 0, 0.1);
      brush.bezierCurveTo(-0.2, -0.14, -0.44, -0.5, 0, -1);
      brush.fill();
      [1, -1].forEach((side) => {
        brush.beginPath();
        brush.moveTo(side * 0.08, 0.16);
        brush.bezierCurveTo(side * 0.36, -0.36, side * 0.92, -0.42, side * 0.88, 0.04);
        brush.bezierCurveTo(side * 0.84, 0.3, side * 0.5, 0.24, side * 0.58, 0.02);
        brush.bezierCurveTo(side * 0.4, 0.1, side * 0.24, 0.3, side * 0.08, 0.42);
        brush.fill();
      });
      brush.fillRect(-0.4, 0.42, 0.8, 0.11);
      brush.beginPath();
      brush.moveTo(-0.2, 0.62);
      brush.lineTo(0.2, 0.62);
      brush.lineTo(0, 1);
      brush.fill();
      brush.restore();
    };
    crest(0.25, 0.25, 0.115);
    crest(0.75, 0.75, 0.115);
    [[0.75, 0.25], [0.25, 0.75]].forEach(([x, y]) => drawHeart(brush, x * size, y * size, size * 0.05, line));
  },
  notes(brush, size, line) {
    const note = (x, y, lean, isPair) => {
      brush.save();
      brush.translate(x * size, y * size);
      brush.rotate(lean);
      Object.assign(brush, { fillStyle: line, strokeStyle: line, lineWidth: size * 0.013, lineCap: 'round' });
      const head = (dx, dy) => {
        brush.beginPath();
        brush.ellipse(dx * size, dy * size, size * 0.036, size * 0.027, -0.35, 0, TAU);
        brush.fill();
      };
      head(0, 0.06);
      brush.beginPath();
      brush.moveTo(size * 0.031, size * 0.055);
      brush.lineTo(size * 0.031, -size * 0.09);
      brush.stroke();
      if (isPair) {
        head(0.13, 0.04);
        brush.beginPath();
        brush.moveTo(size * 0.161, size * 0.035);
        brush.lineTo(size * 0.161, -size * 0.11);
        brush.stroke();
        brush.beginPath();
        brush.moveTo(size * 0.025, -size * 0.1);
        brush.lineTo(size * 0.167, -size * 0.12);
        brush.lineTo(size * 0.167, -size * 0.085);
        brush.lineTo(size * 0.025, -size * 0.065);
        brush.fill();
      } else {
        brush.beginPath();
        brush.moveTo(size * 0.031, -size * 0.09);
        brush.quadraticCurveTo(size * 0.045, -size * 0.04, size * 0.09, -size * 0.025);
        brush.stroke();
      }
      brush.restore();
    };
    note(0.17, 0.25, -0.1, true);
    note(0.72, 0.75, 0.1, true);
    note(0.72, 0.24, 0.14, false);
    note(0.22, 0.76, -0.14, false);
  },
};

export function paintPaper({ paper: [base, stripe, line], motif }) {
  return blank(TILE, TILE, (brush, size) => {
    brush.fillStyle = base;
    brush.fillRect(0, 0, size, size);
    brush.fillStyle = stripe;
    for (let i = 0; i < 4; i += 1) brush.fillRect((i + 0.06) * (size / 4), 0, size / 8, size);
    const some = chaos(9);
    for (let i = 0; i < 900; i += 1) {
      brush.fillStyle = i % 2 ? 'rgba(255, 255, 255, .035)' : 'rgba(12, 23, 28, .035)';
      brush.fillRect(some(0, 1) * size, some(0, 1) * size, some(1, 3), some(8, 40));
    }
    MOTIFS[motif](brush, size, line);
  });
}

const FLOORS = {
  planks(brush, size, colors, some) {
    const rows = 6;
    const tall = size / rows;
    for (let row = 0; row < rows; row += 1) {
      const shift = ((row * 0.37) % 1) * size;
      [0, 0.5].forEach((part, i) => {
        const x = (shift + part * size) % size;
        [x, x - size].forEach((from) => board(brush, from, row * tall, size / 2, tall, colors[(row + i) % 3], some, true));
      });
    }
  },
  herring(brush, size, colors, some) {
    const [long, wide] = [size / 2, size / 8];
    brush.save();
    for (let i = -8; i < 16; i += 1) {
      for (let j = -2; j < 3; j += 1) {
        const [x, y] = [i * wide + j * long, i * wide - j * long];
        board(brush, x, y, long, wide, colors[(((i * 2 + j) % 3) + 3) % 3], some, true);
        board(brush, x + long, y - long + wide, wide, long, colors[(((i * 2 + j + 1) % 3) + 3) % 3], some, false);
      }
    }
    brush.restore();
  },
  parquet(brush, size, colors, some) {
    const block = size / 2;
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        const isAcross = (row + col) % 2 === 0;
        for (let i = 0; i < 4; i += 1) {
          const wide = block / 4;
          if (isAcross) board(brush, col * block, row * block + i * wide, block, wide, colors[(i + row) % 3], some, true);
          else board(brush, col * block + i * wide, row * block, wide, block, colors[(i + col) % 3], some, false);
        }
      }
    }
  },
  checks(brush, size, colors, some) {
    const tile = size / 4;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const color = (row + col) % 2 ? colors[1] : colors[0];
        plate(brush, col * tile, row * tile, tile, color, some);
      }
    }
    brush.fillStyle = colors[2];
    for (let row = 0; row <= 4; row += 1) {
      for (let col = 0; col <= 4; col += 1) {
        brush.save();
        brush.translate(col * tile, row * tile);
        brush.rotate(Math.PI / 4);
        brush.fillRect(-tile * 0.12, -tile * 0.12, tile * 0.24, tile * 0.24);
        brush.restore();
      }
    }
  },
  hexes(brush, size, colors, some) {
    brush.fillStyle = '#f0ddc4';
    brush.fillRect(0, 0, size, size);
    const [across, down] = [size / 4, size / 4];
    for (let row = -1; row < 6; row += 1) {
      for (let col = -1; col < 6; col += 1) {
        const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * across, row * down];
        const color = colors[(((col + 4) % 4) * 2 + ((row + 4) % 4)) % 3];
        brush.beginPath();
        [[0, -0.655], [0.485, -0.33], [0.485, 0.33], [0, 0.655], [-0.485, 0.33], [-0.485, -0.33]].forEach(([dx, dy]) => brush.lineTo(x + dx * across, y + dy * down));
        brush.closePath();
        const glow = brush.createLinearGradient(x - across / 2, y - down / 2, x + across / 2, y + down / 2);
        glow.addColorStop(0, shadeOf(color, 0.1));
        glow.addColorStop(1, shadeOf(color, -0.06));
        brush.fillStyle = glow;
        brush.fill();
      }
    }
    for (let i = 0; i < 700; i += 1) {
      brush.fillStyle = i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(80,20,0,.07)';
      const radius = some(1, 3.4);
      brush.fillRect(some(0, 1) * size, some(0, 1) * size, radius, radius);
    }
  },
};
function board(brush, x, y, wide, tall, color, some, isAcross) {
  const tone = some(-0.07, 0.07);
  brush.save();
  brush.beginPath();
  brush.rect(x, y, wide, tall);
  brush.clip();
  brush.fillStyle = shadeOf(color, tone);
  brush.fillRect(x, y, wide, tall);
  const [long, thin] = isAcross ? [wide, tall] : [tall, wide];
  for (let i = 0; i < 15; i += 1) {
    const at = some(0, 1) * thin;
    const bend = some(-0.05, 0.05) * thin;
    brush.strokeStyle = `rgba(60, 20, 0, ${some(0.04, 0.16).toFixed(3)})`;
    brush.lineWidth = some(0.6, 2.2);
    brush.beginPath();
    if (isAcross) {
      brush.moveTo(x, y + at);
      brush.bezierCurveTo(x + long * 0.3, y + at + bend, x + long * 0.7, y + at - bend, x + long, y + at);
    } else {
      brush.moveTo(x + at, y);
      brush.bezierCurveTo(x + at + bend, y + long * 0.3, x + at - bend, y + long * 0.7, x + at, y + long);
    }
    brush.stroke();
  }
  brush.strokeStyle = 'rgba(50, 14, 4, .5)';
  brush.lineWidth = 3;
  brush.strokeRect(x, y, wide, tall);
  brush.strokeStyle = 'rgba(255, 236, 210, .2)';
  brush.lineWidth = 1.4;
  brush.strokeRect(x + 3, y + 3, wide - 6, tall - 6);
  brush.restore();
}
function plate(brush, x, y, size, color, some) {
  const glow = brush.createLinearGradient(x, y, x + size, y + size);
  glow.addColorStop(0, shadeOf(color, 0.12));
  glow.addColorStop(1, shadeOf(color, -0.05));
  brush.fillStyle = glow;
  brush.fillRect(x, y, size, size);
  for (let i = 0; i < 5; i += 1) {
    brush.strokeStyle = `rgba(255, 255, 255, ${some(0.05, 0.2).toFixed(3)})`;
    brush.lineWidth = some(0.8, 2.4);
    const from = some(0, 1) * size;
    brush.beginPath();
    brush.moveTo(x + from, y);
    brush.bezierCurveTo(x + from + some(-60, 60), y + size * 0.4, x + from + some(-60, 60), y + size * 0.6, x + Math.min(size, Math.max(0, from + some(-80, 80))), y + size);
    brush.stroke();
  }
  brush.strokeStyle = 'rgba(70, 30, 10, .4)';
  brush.lineWidth = 3;
  brush.strokeRect(x, y, size, size);
}
export const paintFloor = ({ floor, floors }) => blank(TILE, TILE, (brush, size) => FLOORS[floor](brush, size, floors, chaos(17)));

export function paintRug([base, line, spark]) {
  return blank(TILE, TILE, (brush, size) => {
    const middle = size / 2;
    const disc = (radius, color) => {
      brush.fillStyle = color;
      brush.beginPath();
      brush.arc(middle, middle, radius * middle, 0, TAU);
      brush.fill();
    };
    disc(0.985, shadeOf(base, -0.12));
    disc(0.94, line);
    disc(0.9, base);
    disc(0.62, line);
    disc(0.59, shadeOf(base, 0.12));
    const around = (count, reach, draw) => {
      for (let i = 0; i < count; i += 1) {
        brush.save();
        brush.translate(middle, middle);
        brush.rotate((i / count) * TAU);
        brush.translate(0, -reach * middle);
        draw(i);
        brush.restore();
      }
    };
    around(16, 0.76, (i) => drawHeart(brush, 0, 0, size * (i % 2 ? 0.05 : 0.075), i % 2 ? spark : line));
    around(48, 0.86, () => {
      brush.fillStyle = spark;
      brush.beginPath();
      brush.arc(0, 0, size * 0.006, 0, TAU);
      brush.fill();
    });
    around(8, 0.36, () => {
      brush.fillStyle = line;
      brush.beginPath();
      brush.moveTo(0, -size * 0.09);
      brush.quadraticCurveTo(size * 0.05, 0, 0, size * 0.07);
      brush.quadraticCurveTo(-size * 0.05, 0, 0, -size * 0.09);
      brush.fill();
    });
    drawHeart(brush, middle, middle, size * 0.15, spark);
    const some = chaos(23);
    for (let i = 0; i < 5200; i += 1) {
      const [angle, reach] = [some(0, TAU), Math.sqrt(some(0, 0.96)) * middle];
      brush.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(9, 17, 21,.08)';
      brush.lineWidth = 1.3;
      const [x, y] = [middle + Math.cos(angle) * reach, middle + Math.sin(angle) * reach];
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x + Math.cos(angle) * 9, y + Math.sin(angle) * 9);
      brush.stroke();
    }
  });
}

const SKIES = {
  night: ['#1b2358', '#4a3f8c'], garden: ['#a9dcff', '#f4fbe6'], dusk: ['#ff9a6e', '#ffd9a0'], rain: ['#7d95ab', '#c3d0d8'], snow: ['#aebfe0', '#eef3fb'], sea: ['#7cc8f0', '#e6f7ff'],
};
export function paintView(view) {
  return blank(640, 800, (brush, wide, tall) => {
    const sky = brush.createLinearGradient(0, 0, 0, tall);
    sky.addColorStop(0, SKIES[view][0]);
    sky.addColorStop(0.75, SKIES[view][1]);
    brush.fillStyle = sky;
    brush.fillRect(0, 0, wide, tall);
    const some = chaos(31);
    const hill = (base, swell, color, shift = 0) => {
      brush.fillStyle = color;
      brush.beginPath();
      brush.moveTo(0, tall);
      for (let x = 0; x <= wide; x += 16) brush.lineTo(x, tall * base - Math.sin(x / 130 + shift) * swell - Math.sin(x / 57 + shift * 2) * swell * 0.3);
      brush.lineTo(wide, tall);
      brush.fill();
    };
    const dots = (count, color, low, high, from = 0, to = 1) => {
      brush.fillStyle = color;
      for (let i = 0; i < count; i += 1) {
        brush.beginPath();
        brush.arc(some(0, wide), some(from * tall, to * tall), some(low, high), 0, TAU);
        brush.fill();
      }
    };
    if (view === 'night') {
      dots(90, 'rgba(255, 246, 214, .9)', 1, 3.4, 0, 0.62);
      drawIcon(brush, 'moon', wide * 0.68, tall * 0.2, 150, '#fff2c4');
      hill(0.76, 30, '#2a2a66', 1);
      hill(0.86, 22, '#1c1c4a', 3);
      brush.fillStyle = '#ffd98a';
      for (let i = 0; i < 26; i += 1) brush.fillRect(some(0, wide), some(tall * 0.86, tall * 0.98), 7, 9);
    } else if (view === 'garden') {
      drawIcon(brush, 'cloud', wide * 0.26, tall * 0.16, 190, 'rgba(255,255,255,.95)');
      drawIcon(brush, 'cloud', wide * 0.8, tall * 0.3, 130, 'rgba(255,255,255,.85)');
      hill(0.66, 34, '#9fd18b', 1);
      hill(0.8, 26, '#6fb56a', 4);
      dots(70, '#f7c497', 4, 9, 0.82, 1);
      dots(60, '#fff1a8', 4, 8, 0.84, 1);
    } else if (view === 'dusk') {
      brush.fillStyle = '#fff1c4';
      brush.beginPath();
      brush.arc(wide * 0.5, tall * 0.56, 84, 0, TAU);
      brush.fill();
      hill(0.68, 40, '#b7686f', 2);
      hill(0.82, 26, '#6f4145', 5);
      brush.fillStyle = '#52285e';
      [0.08, 0.2, 0.34, 0.62, 0.78, 0.92].forEach((x, i) => {
        const high = 80 + (i % 3) * 34;
        brush.fillRect(x * wide - 32, tall - high, 64, high);
        brush.beginPath();
        brush.moveTo(x * wide - 42, tall - high);
        brush.lineTo(x * wide, tall - high - 38);
        brush.lineTo(x * wide + 42, tall - high);
        brush.fill();
      });
    } else if (view === 'rain') {
      hill(0.72, 26, '#5f7a88', 1);
      hill(0.86, 20, '#486270', 3);
      brush.strokeStyle = 'rgba(255, 255, 255, .42)';
      brush.lineWidth = 3;
      for (let i = 0; i < 130; i += 1) {
        const [x, y] = [some(0, wide), some(0, tall)];
        brush.beginPath();
        brush.moveTo(x, y);
        brush.lineTo(x - 8, y + some(20, 46));
        brush.stroke();
      }
    } else if (view === 'snow') {
      hill(0.7, 30, '#c5d3ee', 1);
      hill(0.84, 24, '#ffffff', 4);
      brush.fillStyle = '#3d6a63';
      [[0.18, 0.86, 110], [0.36, 0.9, 80], [0.82, 0.88, 130]].forEach(([x, y, high]) => {
        for (let i = 0; i < 3; i += 1) {
          const top = tall * y - high + i * high * 0.24;
          brush.beginPath();
          brush.moveTo(wide * x, top);
          brush.lineTo(wide * x + high * (0.2 + i * 0.09), top + high * 0.42);
          brush.lineTo(wide * x - high * (0.2 + i * 0.09), top + high * 0.42);
          brush.fill();
        }
      });
      dots(150, 'rgba(255, 255, 255, .95)', 2, 6);
    } else {
      drawIcon(brush, 'cloud', wide * 0.72, tall * 0.18, 170, 'rgba(255,255,255,.95)');
      brush.fillStyle = '#2f8fc4';
      brush.fillRect(0, tall * 0.56, wide, tall);
      brush.fillStyle = 'rgba(255, 255, 255, .5)';
      for (let i = 0; i < 46; i += 1) brush.fillRect(some(0, wide), some(tall * 0.58, tall * 0.8), some(20, 60), 3.4);
      drawIcon(brush, 'boat', wide * 0.3, tall * 0.54, 116, '#fff7ee');
      hill(0.86, 16, '#f3d9a0', 2);
    }
  });
}

const GILT = [[0, '#fff0bf'], [0.55, '#f0c266'], [1, '#b9822e']];
const LEAFY = [[0, '#d8f7cf'], [0.55, '#62bd72'], [1, '#2c7d48']];
export function paintEmblems(names) {
  return blank(256 * (names.length + 1), 256, (brush) => [...names, undefined].forEach((name, i) => {
    const [x, y] = [i * 256 + 128, 128];
    const glow = brush.createRadialGradient(x - 34, y - 40, 10, x, y, 126);
    (name ? GILT : LEAFY).forEach(([stop, color]) => glow.addColorStop(stop, color));
    brush.fillStyle = glow;
    brush.fillRect(x - 128, 0, 256, 256);
    brush.strokeStyle = name ? 'rgba(94, 54, 12, .7)' : 'rgba(16, 70, 36, .55)';
    brush.lineWidth = 6;
    brush.beginPath();
    brush.arc(x, y, 106, 0, TAU);
    brush.stroke();
    if (name) {
      drawIcon(brush, name, x + 2, y + 3, 156, 'rgba(255, 246, 214, .8)');
      drawIcon(brush, name, x, y, 156, '#5b2a14');
      return;
    }
    Object.assign(brush, { lineWidth: 34, lineCap: 'round', lineJoin: 'round' });
    [['rgba(16, 70, 36, .5)', 5], ['#fffaf0', 0]].forEach(([color, low]) => {
      brush.strokeStyle = color;
      brush.beginPath();
      brush.moveTo(x - 50, y + 4 + low);
      brush.lineTo(x - 14, y + 42 + low);
      brush.lineTo(x + 54, y - 38 + low);
      brush.stroke();
    });
  }));
}
