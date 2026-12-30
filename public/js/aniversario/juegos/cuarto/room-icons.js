import { HEART, TAU } from '../base/table-set.js';

const path = (text) => new Path2D(text);
const disc = (brush, x, y, radius) => {
  brush.beginPath();
  brush.arc(x, y, radius, 0, TAU);
  brush.fill();
};
const oval = (brush, x, y, wide, tall, lean = 0) => {
  brush.beginPath();
  brush.ellipse(x, y, wide, tall, lean, 0, TAU);
  brush.fill();
};
const line = (brush, text, width) => {
  brush.lineWidth = width;
  brush.stroke(path(text));
};
const cut = (brush, draw) => {
  brush.save();
  brush.globalCompositeOperation = 'destination-out';
  draw();
  brush.restore();
};
const ring = (count, act, from = -Math.PI / 2) => { for (let i = 0; i < count; i += 1) act(from + (i / count) * TAU, i); };

const DRAWN = {
  octopus(brush) {
    brush.fill(path('M-24 4C-32-34-16-44 0-44S32-34 24 4C22 14-22 14-24 4Z'));
    [[-20, 6, -44, 14, -40, 38, -30, 34], [-12, 8, -24, 24, -28, 42, -14, 40], [-4, 8, -8, 24, -8, 44, 2, 42], [20, 6, 44, 14, 40, 38, 30, 34], [12, 8, 24, 24, 28, 42, 14, 40], [4, 8, 8, 24, 10, 34, 8, 38]].forEach(([x, y, a, b, c, d, e, f]) => line(brush, `M${x} ${y}C${a} ${b} ${c} ${d} ${e} ${f}`, 9));
    cut(brush, () => {
      disc(brush, -10, -8, 5.5);
      disc(brush, 10, -8, 5.5);
      line(brush, 'M-6 4C-3 8 3 8 6 4', 3.4);
    });
  },
  cat(brush) {
    brush.fill(path('M-30-40L-14-26C-6-29 6-29 14-26L30-40C35-26 36-14 33-2C30 18 16 30 0 30S-30 18-33-2C-36-14-35-26-30-40Z'));
    cut(brush, () => {
      oval(brush, -13, -6, 4.6, 7);
      oval(brush, 13, -6, 4.6, 7);
      brush.fill(path('M-5 8H5L0 13Z'));
      line(brush, 'M0 13C0 19-8 20-10 16M0 13C0 19 8 20 10 16', 2.8);
    });
    line(brush, 'M-20 8L-42 3M-20 13L-42 16M20 8L42 3M20 13L42 16', 3);
  },
  moon(brush) {
    brush.fill(path('M14-42C-18-44-40-22-40 4C-40 30-18 46 8 44C26 42 36 32 40 22C22 30 0 22-6 4C-12-14-4-34 14-42Z'));
    disc(brush, 24, -20, 6);
    disc(brush, 36, 0, 4);
    cut(brush, () => {
      line(brush, 'M-26 4C-23 9-18 9-15 5', 3.4);
      line(brush, 'M-18 24C-12 27-8 26-5 22', 3.2);
    });
  },
  anchor(brush) {
    line(brush, 'M0-24V40', 9);
    line(brush, 'M-20-12H20', 9);
    line(brush, 'M-36 12C-34 32-18 42 0 42S34 32 36 12', 9);
    brush.fill(path('M-46 18L-36 2L-24 18ZM46 18L36 2L24 18Z'));
    brush.lineWidth = 8;
    brush.beginPath();
    brush.arc(0, -34, 9, 0, TAU);
    brush.stroke();
  },
  mushroom(brush) {
    brush.fill(path('M-44 2C-44-26-24-42 0-42S44-26 44 2C44 10-44 10-44 2Z'));
    brush.fill(path('M-15 12H15C12 24 14 34 19 42H-19C-14 34-12 24-15 12Z'));
    cut(brush, () => {
      disc(brush, -20, -12, 7.5);
      disc(brush, 4, -26, 7);
      disc(brush, 23, -9, 6);
      disc(brush, 1, -5, 4.4);
    });
  },
  snail(brush) {
    disc(brush, 8, -6, 27);
    line(brush, 'M-26-10C-30 14-34 30-20 34H40', 13);
    line(brush, 'M-28-10L-36-34M-24-12L-22-36', 4.4);
    disc(brush, -36, -35, 4.6);
    disc(brush, -22, -37, 4.6);
    cut(brush, () => line(brush, 'M8-6C8-12 16-12 17-5C18 4 6 9-1 4C-10-3-5-22 9-23C24-23 30-8 26 3', 4.4));
  },
  fish(brush) {
    brush.fill(path('M-42 0C-28-26 4-30 24-4L42-22C38-8 38 8 42 22L24 4C4 30-28 26-42 0Z'));
    brush.fill(path('M-12-22C-6-36 6-36 12-30L4-16Z'));
    cut(brush, () => {
      disc(brush, -24, -5, 4.6);
      line(brush, 'M-12-14C-6-6-6 6-12 14', 3.6);
      line(brush, 'M2-9C6-3 6 3 2 9M12-5C14-2 14 2 12 5', 3);
    });
  },
  butterfly(brush) {
    [1, -1].forEach((side) => {
      brush.save();
      brush.scale(side, 1);
      brush.fill(path('M3-6C8-36 40-44 42-22C43-6 24 0 4 0C26 0 38 10 32 26C26 40 8 34 3 8Z'));
      line(brush, 'M1-14C4-26 8-32 14-38', 3);
      cut(brush, () => {
        disc(brush, 27, -20, 6);
        disc(brush, 21, 17, 5);
      });
      brush.restore();
    });
    oval(brush, 0, 2, 4.6, 21);
  },
  owl(brush) {
    brush.fill(path('M-30-40C-20-32-10-34 0-34S20-32 30-40C36-24 34-10 34 8C34 30 20 42 0 42S-34 30-34 8C-34-10-36-24-30-40Z'));
    cut(brush, () => {
      disc(brush, -13, -13, 10);
      disc(brush, 13, -13, 10);
      brush.fill(path('M-5-2H5L0 8Z'));
      line(brush, 'M-12 18C-9 22-6 22-4 18M4 18C6 22 9 22 12 18M-4 28C-2 32 2 32 4 28', 3);
    });
    disc(brush, -13, -13, 5);
    disc(brush, 13, -13, 5);
  },
  cactus(brush) {
    line(brush, 'M0-34V30', 21);
    line(brush, 'M0 8H-26V-12M0-2H26V-22', 11);
    brush.fill(path('M-22 28H22L16 44H-16Z'));
    ring(5, (angle) => disc(brush, Math.cos(angle) * 6, -44 + Math.sin(angle) * 5, 4));
    cut(brush, () => line(brush, 'M-3-26V-18M4-10V-2M-3 6V14M4 18V24', 2.6));
  },

  heart(brush) {
    brush.save();
    brush.scale(1.04, 1.04);
    brush.fill(HEART);
    brush.restore();
  },
  star(brush) {
    brush.beginPath();
    ring(10, (angle, i) => brush.lineTo(Math.cos(angle) * (i % 2 ? 18 : 43), Math.sin(angle) * (i % 2 ? 18 : 43) + 3));
    brush.closePath();
    brush.lineWidth = 6;
    brush.stroke();
    brush.fill();
  },
  drop(brush) { brush.fill(path('M0-44C10-22 30-4 30 14A30 30 0 0 1-30 14C-30-4-10-22 0-44Z')); },
  sun(brush) {
    disc(brush, 0, 0, 20);
    ring(8, (angle) => line(brush, `M${Math.cos(angle) * 28} ${Math.sin(angle) * 28}L${Math.cos(angle) * 41} ${Math.sin(angle) * 41}`, 8));
  },
  cloud(brush) { brush.fill(path('M-26 24A18 18 0 0 1-30-11A22 22 0 0 1 10-22A19 19 0 0 1 34-4A15 15 0 0 1 30 24Z')); },
  boat(brush) {
    brush.fill(path('M-42 14H42C36 32 26 38 16 38H-16C-26 38-36 32-42 14Z'));
    brush.fill(path('M-4 6V-42C-22-30-32-12-34 6ZM5 6V-34C20-24 30-10 32 6Z'));
  },
  flower(brush) {
    ring(6, (angle) => oval(brush, Math.cos(angle) * 24, Math.sin(angle) * 24, 17, 12, angle));
    cut(brush, () => disc(brush, 0, 0, 12));
    disc(brush, 0, 0, 7.5);
  },
  umbrella(brush) {
    brush.fill(path('M-44 4C-42-26-22-40 0-40S42-26 44 4C36-4 28-4 21 4C14-4 7-4 0 4C-7-4-14-4-21 4C-28-4-36-4-44 4Z'));
    line(brush, 'M0 0V30C0 42-16 42-16 31', 6.4);
  },
  spiral(brush) { line(brush, 'M2 2C2-5 13-4 13 5C13 18-8 20-13 6C-20-14 4-29 22-18C42-4 36 32 6 38C-22 42-42 20-40-6C-38-26-24-38-10-42', 8); },
  waves(brush) { [-24, 0, 24].forEach((y) => line(brush, `M-40 ${y}C-30 ${y - 16}-20 ${y - 16}-10 ${y}S10 ${y + 16} 20 ${y}S36 ${y - 14} 42 ${y - 6}`, 8.4)); },
  hourglass(brush) {
    line(brush, 'M-28-38H28M-28 38H28', 9);
    line(brush, 'M-21-36C-21-12-4-8-4 0S-21 12-21 36M21-36C21-12 4-8 4 0S21 12 21 36', 6);
    brush.fill(path('M-12-18H12C9-8 3-6 0 0C-3-6-9-8-12-18ZM-16 36C-12 22-6 20 0 14C6 20 12 22 16 36Z'));
  },
  branch(brush) {
    line(brush, 'M0 42V-38', 8);
    line(brush, 'M0 22L-28-4M0 22L28-4M0-4L-22-26M0-4L22-26', 8);
  },
  ladder(brush) {
    line(brush, 'M-20-42L-26 42M20-42L26 42', 8);
    [-26, -5, 16].forEach((y, i) => line(brush, `M${-21 - i * 1.5} ${y}H${21 + i * 1.5}`, 8));
  },
  knot(brush) { line(brush, 'M-36 26C-10 40 26-2 14-24C6-40-14-34-14-18C-14 8 20 22 38 6M-38-16C-28-6-20 4-8 8M10 18C18 24 26 30 30 38', 8); },
  arrow(brush) { line(brush, 'M-34 34C-34 0-14-14 30-14M10-36L32-14L10 8M-14 38H26', 8.6); },
  eye(brush) {
    line(brush, 'M-42 4C-24-24 24-24 42 4C24 32-24 32-42 4Z', 7.4);
    disc(brush, 0, 4, 11);
    line(brush, 'M-26-24L-32-36M0-30V-43M26-24L32-36', 6.4);
  },
};

export function drawIcon(brush, name, x, y, size, color) {
  const pad = document.createElement('canvas');
  const side = Math.ceil(size * 1.1);
  pad.width = side;
  pad.height = side;
  const own = pad.getContext('2d');
  own.translate(side / 2, side / 2);
  own.scale(size / 100, size / 100);
  Object.assign(own, { fillStyle: color, strokeStyle: color, lineCap: 'round', lineJoin: 'round' });
  DRAWN[name](own);
  brush.drawImage(pad, x - side / 2, y - side / 2);
}
