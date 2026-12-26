import { FINE } from '../../comun/sharpness.js';
import { drawHeart, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

const CARD = [1, 1.4];
const SHEET = 0.013;
const [WIDE, TALL] = [100, 140];
const ROUND = 7;
const RED = '#d4005f';
const DARK = '#35103a';
const SKIN = '#ffe0cf';
const BLUSH = 'rgba(240, 90, 130, .38)';
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const [LEFT, MIDDLE, RIGHT] = [34, 50, 66];
const ROWS = { 2: [28, 112], 3: [28, 70, 112], 4: [28, 56, 84, 112] };
const sides = (rows) => ROWS[rows].flatMap((y) => [[LEFT, y], [RIGHT, y]]);
const middle = (...heights) => heights.map((y) => [MIDDLE, y]);
const PIPS = {
  2: middle(28, 112), 3: middle(28, 70, 112), 4: sides(2), 5: [...sides(2), ...middle(70)], 6: sides(3), 7: [...sides(3), ...middle(49)], 8: [...sides(3), ...middle(49, 91)], 9: [...sides(4), ...middle(70)], 10: [...sides(4), ...middle(42, 98)],
};
const COURTS = [
  { robe: '#e0008f', deep: '#a4006a', soft: '#ffc4e2', trim: '#f4bb4d', hair: '#7a4230', shade: '#5a2c22' },
  { robe: '#4d1a57', deep: '#2e0b38', soft: '#d9c8ea', trim: '#e9e2f0', hair: '#38203a', shade: '#22102a' },
  { robe: '#ef4f73', deep: '#b82850', soft: '#ffe0c4', trim: '#f4bb4d', hair: '#e2a24a', shade: '#b97a2c' },
  { robe: '#7a35c9', deep: '#4f1c8f', soft: '#e6d5ff', trim: '#f4bb4d', hair: '#96472c', shade: '#6e2f1d' },
];

const spade = new Path2D('M0-37C-10-22-38-8-38 12C-38 25-28 32-18 32C-11 32-6 29-3 24C-4 32-8 38-14 41L14 41C8 38 4 32 3 24C6 29 11 32 18 32C28 32 38 25 38 12C38-8 10-22 0-37Z');
const club = new Path2D('M0-38C-11-38-19-30-19-20C-19-14-16-9-12-6C-15-8-18-8-21-8C-32-8-40 0-40 11C-40 22-32 30-21 30C-12 30-6 26-3 19C-4 30-8 37-14 41L14 41C8 37 4 30 3 19C6 26 12 30 21 30C32 30 40 22 40 11C40 0 32-8 21-8C18-8 15-8 12-6C16-9 19-14 19-20C19-30 11-38 0-38Z');
const diamond = new Path2D('M0-42C8-27 19-12 32 0C19 12 8 27 0 42C-8 27-19 12-32 0C-19-12-8-27 0-42Z');
const inkOf = (suit) => (suit % 2 ? DARK : RED);

function drawSuit(brush, suit, x, y, size, color = inkOf(suit), isTurned = false) {
  if (!suit) {
    drawHeart(brush, x, y + (isTurned ? -0.01 : 0.01) * size, size, color, isTurned ? Math.PI : 0);
    return;
  }
  brush.save();
  brush.translate(x, y);
  if (isTurned) brush.rotate(Math.PI);
  brush.scale(size / 84, size / 84);
  brush.fillStyle = color;
  brush.fill([, spade, diamond, club][suit]);
  brush.restore();
}

const face = (size) => `400 ${size}px "Archivo Black", Bricolage, sans-serif`;
const twice = (brush, draw) => [0, 1].forEach((turn) => {
  brush.save();
  if (turn) {
    brush.translate(WIDE, TALL);
    brush.rotate(Math.PI);
  }
  draw(turn);
  brush.restore();
});

function drawIndex(brush, rank, suit) {
  twice(brush, () => {
    brush.save();
    brush.fillStyle = inkOf(suit);
    brush.font = face(23);
    brush.textAlign = 'center';
    brush.textBaseline = 'alphabetic';
    brush.translate(12.6, 23);
    const { width } = brush.measureText(RANKS[rank]);
    brush.scale(Math.min(1.06, 19.5 / width), 1);
    brush.fillText(RANKS[rank], 0, 0);
    brush.restore();
    drawSuit(brush, suit, 12.6, 34.6, 14);
  });
}

function drawAce(brush, suit) {
  const ink = inkOf(suit);
  brush.save();
  brush.translate(50, 70);
  brush.strokeStyle = ink;
  brush.lineWidth = 0.7;
  brush.globalAlpha = 0.55;
  for (let i = 0; i < 24; i += 1) {
    brush.save();
    brush.rotate((i * Math.PI) / 12);
    brush.beginPath();
    brush.moveTo(0, -27);
    brush.quadraticCurveTo(3.4, -31, 0, -35);
    brush.quadraticCurveTo(-3.4, -31, 0, -27);
    brush.stroke();
    if (i % 6 === 0) drawSuit(brush, suit, 0, -39.4, 5);
    brush.restore();
  }
  brush.beginPath();
  brush.arc(0, 0, 25.6, 0, Math.PI * 2);
  brush.stroke();
  brush.restore();
  drawSuit(brush, suit, 50, 70, 35);
  if (!suit) drawHeart(brush, 48.4, 67.4, 24, 'rgba(255, 140, 200, .34)');
}

function kit(brush, court) {
  const ink = '#35103a';
  const line = (width = 0.8, color = ink) => Object.assign(brush, { lineWidth: width, strokeStyle: color, lineCap: 'round', lineJoin: 'round' });
  const shape = (path, fill, width = 0.8) => {
    const some = new Path2D(path);
    brush.fillStyle = fill;
    brush.fill(some);
    if (width) {
      line(width);
      brush.stroke(some);
    }
    return some;
  };
  const trace = (path, width = 0.7, color = ink) => {
    line(width, color);
    brush.stroke(new Path2D(path));
  };
  const dot = (x, y, radius, fill, width = 0) => {
    brush.beginPath();
    brush.arc(x, y, radius, 0, Math.PI * 2);
    brush.fillStyle = fill;
    brush.fill();
    if (width) {
      line(width);
      brush.stroke();
    }
  };
  const inside = (path, draw) => {
    brush.save();
    brush.clip(new Path2D(path));
    draw();
    brush.restore();
  };
  const features = ({ y = 0, isSoft = false } = {}) => {
    [-1, 1].forEach((way) => {
      const x = 50 + way * 3.5;
      brush.save();
      brush.beginPath();
      brush.ellipse(x, 31.6 + y, 1.75, 1.15, 0, 0, Math.PI * 2);
      brush.fillStyle = '#fff';
      brush.fill();
      brush.restore();
      dot(x + 0.15, 31.7 + y, 0.95, ink);
      dot(x + 0.45, 31.35 + y, 0.3, '#fff');
      trace(`M${x - 2.1} ${31.3 + y}Q${x} ${29.4 + y} ${x + 2.1} ${31.3 + y}`, isSoft ? 0.75 : 0.6);
      if (isSoft) trace(`M${x + way * 2} ${31.2 + y}L${x + way * 2.9} ${30.4 + y}`, 0.55);
      trace(`M${x - 2} ${28.5 + y + (way < 0 ? 0.4 : -0.1)}Q${x} ${27.2 + y} ${x + 2} ${28.5 + y + (way > 0 ? 0.4 : -0.1)}`, isSoft ? 0.55 : 0.95, court.shade);
      dot(50 + way * 5, 35 + y, 1.9, BLUSH);
    });
    trace(`M50.2 ${31.5 + y}Q51.3 ${34.4 + y} 49.6 ${34.8 + y}`, 0.55, '#b9705f');
  };
  return { ink, line, shape, trace, dot, inside, features };
}

function drawRobe(brush, court, { shape, trace, dot, inside }, suit) {
  const cape = 'M24 71C24 58 31 50.5 42 47.5L58 47.5C69 50.5 76 58 76 71Z';
  shape(cape, court.robe);
  inside(cape, () => {
    for (let row = 0; row < 5; row += 1) {
      for (let column = 0; column < 9; column += 1) {
        const [x, y] = [22 + column * 7 + (row % 2) * 3.5, 50 + row * 5];
        dot(x, y, 0.95, court.trim);
        dot(x + 3.5, y + 2.4, 0.5, court.soft);
      }
    }
    trace('M31 71C31 62 34 56 39 52', 1, court.deep);
    trace('M69 71C69 62 66 56 61 52', 1, court.deep);
  });
  const panel = 'M43 47L57 47L59.5 71L40.5 71Z';
  shape(panel, court.soft);
  inside(panel, () => {
    [54, 61, 68].forEach((y) => drawSuit(brush, suit, 50, y, 5, court.robe));
    trace('M44.6 47L42.6 71', 1.1, court.trim);
    trace('M55.4 47L57.4 71', 1.1, court.trim);
  });
  trace(cape, 0.8);
}

function drawKing(brush, court, suit) {
  const some = kit(brush, court);
  const { shape, trace, dot, features } = some;
  trace('M70.5 18L70.5 71', 2.7);
  trace('M70.5 18L70.5 71', 1.3, court.trim);
  dot(70.5, 17, 3.7, court.trim, 0.8);
  drawSuit(brush, suit, 70.5, 17, 4.6, court.deep);
  drawRobe(brush, court, some, suit);
  shape('M39.5 45C35 47 32.5 50 32 54C35 56.5 39 55.5 42 53C44 56.5 47 58 50 58C53 58 56 56.5 58 53C61 55.5 65 56.5 68 54C67.5 50 65 47 60.5 45Z', '#fffaf4');
  [[36.6, 51.6], [41.5, 49.6], [46, 54.6], [54, 54.6], [58.5, 49.6], [63.4, 51.6]].forEach(([x, y]) => trace(`M${x} ${y - 0.9}L${x} ${y + 0.9}`, 0.9));
  shape('M39.6 25C36.4 28 36.4 33 37.6 36C35.8 38 36 42 38.6 43.6C41 45 43 43.4 43.4 41L43.4 25Z', court.hair);
  shape('M60.4 25C63.6 28 63.6 33 62.4 36C64.2 38 64 42 61.4 43.6C59 45 57 43.4 56.6 41L56.6 25Z', court.hair);
  shape('M41.4 24L58.6 24C59.4 32 58.4 38 55.6 41.6C53.6 44 46.4 44 44.4 41.6C41.6 38 40.6 32 41.4 24Z', SKIN);
  features();
  shape('M41.3 33.6C42.6 36.6 44.6 37 46.6 36.4C48 35.7 49.2 35.7 50 36.4C50.8 35.7 52 35.7 53.4 36.4C55.4 37 57.4 36.6 58.7 33.6C59.4 40 58 45 55 48C53.4 49.6 51.6 51.6 50 53.4C48.4 51.6 46.6 49.6 45 48C42 45 40.6 40 41.3 33.6Z', court.hair);
  trace('M46.8 38.9Q50 40.5 53.2 38.9', 1.2, '#d64a6a');
  trace('M50 36.6C48.6 38.6 45.8 39 43.8 37.8M50 36.6C51.4 38.6 54.2 39 56.2 37.8', 0.8, court.shade);
  trace('M45 42.4C45.6 45 47 47.4 48.4 49M55 42.4C54.4 45 53 47.4 51.6 49M50 43L50 50', 0.6, court.shade);
  shape('M39 24.4L37 13.6L42.6 18.4L45.6 11.4L50 17L54.4 11.4L57.4 18.4L63 13.6L61 24.4Z', court.trim);
  shape('M41.6 20.4L58.4 20.4L58.8 17.8L57 19.6L54.2 14.4L50 19.4L45.8 14.4L43 19.6L41.2 17.8Z', court.robe, 0);
  [[37, 13], [45.6, 10.8], [54.4, 10.8], [63, 13]].forEach(([x, y]) => dot(x, y, 1.35, '#fff', 0.7));
  shape('M38.6 21.6Q50 24.6 61.4 21.6L61 25.4Q50 28 39 25.4Z', court.trim);
  [43, 50, 57].forEach((x, i) => dot(x, i === 1 ? 24.9 : 24.3, 1.05, i === 1 ? court.robe : '#fff', 0.5));
  shape('M66.6 57.6C66 54.6 68 53 70.8 53.2C73.6 53.4 75 55.4 74.4 58C73.8 60.4 71.6 61.2 69.6 60.8C68 60.6 67 59.4 66.6 57.6Z', SKIN);
  trace('M68 55.8L73.8 56.2M67.6 58L73.6 58.4', 0.55);
}

function drawQueen(brush, court, suit) {
  const some = kit(brush, court);
  const { shape, trace, dot, features } = some;
  shape('M50 17C38 17 34.4 25 35 34C35.4 41 32 45 30.4 51C29.4 55 32 58.6 36.4 58L63.6 58C68 58.6 70.6 55 69.6 51C68 45 64.6 41 65 34C65.6 25 62 17 50 17Z', court.hair);
  trace('M37.6 30C38 38 35.6 44 34 51M41 34C41 42 39.4 48 38 54M62.4 30C62 38 64.4 44 66 51M59 34C59 42 60.6 48 62 54', 0.7, court.shade);
  drawRobe(brush, court, some, suit);
  shape('M45.6 40L54.4 40L55 48.6C58 49.4 59.6 50.6 60 52C56 57 44 57 40 52C40.4 50.6 42 49.4 45 48.6Z', SKIN);
  trace('M41.6 51.6C45 55.6 55 55.6 58.4 51.6', 1.7);
  trace('M41.6 51.6C45 55.6 55 55.6 58.4 51.6', 0.9, court.trim);
  dot(50, 55.8, 1.9, court.robe, 0.7);
  shape('M41.8 25L58.2 25C59 31.6 58.4 36.6 55.4 40.2C53 43 51.4 44 50 44C48.6 44 47 43 44.6 40.2C41.6 36.6 41 31.6 41.8 25Z', SKIN);
  features({ isSoft: true });
  shape('M46.8 38.2C48 37 49.2 36.9 50 37.6C50.8 36.9 52 37 53.2 38.2C52 40.2 48 40.2 46.8 38.2Z', '#d8305f', 0.35);
  shape('M41 33C40.4 27 43 23.6 50 22.8C57 23.6 59.6 27 59 33C62 28 61 21 50 19.6C39 21 38 28 41 33Z', court.hair, 0.7);
  [-1, 1].forEach((way) => dot(50 + way * 9.4, 37.6, 1.15, court.trim, 0.55));
  shape('M40 21.6L38.4 13.4L43.4 16.6L46 10.6L50 15L54 10.6L56.6 16.6L61.6 13.4L60 21.6Q50 24.6 40 21.6Z', court.trim);
  [[38.4, 12.8], [46, 10], [54, 10], [61.6, 12.8]].forEach(([x, y]) => dot(x, y, 1.15, court.soft, 0.6));
  drawHeart(brush, 50, 19.2, 4.4, court.robe);
  trace('M29.6 71C30 63 31 58 32 52', 1.9);
  trace('M29.6 71C30 63 31 58 32 52', 0.9, '#3f9a63');
  shape('M31 60C27.6 58.4 26 59.6 25.4 62C28 63 30 62.6 30.8 60.8Z', '#4fae74', 0.6);
  for (let i = 0; i < 5; i += 1) dot(32.4 + Math.cos(i * 1.257 - 1.57) * 2.7, 47.8 + Math.sin(i * 1.257 - 1.57) * 2.7, 2.7, court.robe, 0.7);
  dot(32.4, 47.8, 3.1, court.robe);
  trace('M30 47.4C30.4 44.6 34.4 44.6 34.8 47.2M35 48C34.4 51 30.4 51 30 48.6M31.2 48C31.4 46.2 33.6 46.2 33.6 47.8C33.6 49 32 49.2 32 48', 0.6, court.soft);
  shape('M29.4 61C29.8 58.8 31.8 58 34 58.6C36.4 59.2 37.2 61 36.4 62.8C35.4 64.8 33 65 31.2 64.2C29.8 63.6 29.2 62.4 29.4 61Z', SKIN);
  trace('M30.8 60.4L35.8 61M30.6 62.4L35.4 63', 0.5);
}

function drawJack(brush, court, suit) {
  const some = kit(brush, court);
  const { shape, trace, dot, features } = some;
  trace('M29 68L69.4 21.6', 2.5);
  trace('M29 68L69.4 21.6', 1.1, court.trim);
  brush.save();
  brush.translate(70, 20.8);
  brush.rotate(Math.PI / 4 - 0.04);
  drawSuit(brush, 0, 0, -1, 8.4, some.ink, true);
  drawSuit(brush, 0, 0, -1, 6.4, court.robe, true);
  brush.restore();
  drawRobe(brush, court, some, suit);
  shape('M40.2 25C36.4 28 35.4 36 36.6 43.4C40 45.4 43 44.6 44.4 42.4L55.6 42.4C57 44.6 60 45.4 63.4 43.4C64.6 36 63.6 28 59.8 25Z', court.hair);
  trace('M39.4 31C38.4 36 38.6 40 39.4 43.6M60.6 31C61.6 36 61.4 40 60.6 43.6', 0.7, court.shade);
  shape('M46 40L54 40L54.4 48L45.6 48Z', SKIN);
  shape('M41.8 25L58.2 25C59 32 58 37.4 55 40.8C53 43 51.4 43.8 50 43.8C48.6 43.8 47 43 45 40.8C42 37.4 41 32 41.8 25Z', SKIN);
  features();
  trace('M47.2 38.6Q50 40.3 52.8 38.6', 0.9, '#cf4866');
  shape('M41.4 31C41 26.4 45 24.4 50 24.4C55 24.4 59 26.4 58.6 31C56.4 28.4 53 27.4 50 28.4C47 27.4 43.6 28.4 41.4 31Z', court.hair, 0.6);
  for (let i = -3; i <= 3; i += 1) dot(50 + i * 3.7, 48.6 + Math.abs(i) * -0.45, 2.5, '#fffaf4', 0.7);
  shape('M37.4 23.6C36 15.6 42.4 11.4 50.4 11.6C59.6 11.8 64.6 17 62.6 23.6C54.6 20.8 45.4 20.8 37.4 23.6Z', court.robe);
  shape('M37 23.4C45 20 55 20 63 23.4L62.6 26.2C54.6 23 45.4 23 37.4 26.2Z', court.trim);
  shape('M41 19.6C35.6 20 29.6 17.4 28.6 11.6C33.6 9.6 41.6 12.4 43.6 18Z', '#fffaf4');
  trace('M42.4 18.6C38 17 33.6 14.8 30.6 12.4M36.4 15.6L35.2 12.4M39 16.8L38.2 13.4M34.6 14.8L31.6 15.8', 0.5);
  dot(42, 19, 1.8, court.trim, 0.7);
}

const FIGURES = [drawJack, drawQueen, drawKing];
function drawCourt(brush, rank, suit) {
  const court = COURTS[suit];
  const [x, y, wide, tall] = [24, 6, 52, 128];
  brush.save();
  brush.beginPath();
  brush.roundRect(x, y, wide, tall, 2.4);
  brush.fillStyle = suit % 2 ? '#fbf6ff' : '#fff5f8';
  brush.fill();
  brush.clip();
  twice(brush, () => {
    brush.save();
    brush.beginPath();
    brush.rect(x, y, wide, 64.02);
    brush.clip();
    const glow = brush.createRadialGradient(50, 32, 6, 50, 32, 40);
    glow.addColorStop(0, court.soft);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    brush.fillStyle = glow;
    brush.fillRect(x, y, wide, 64);
    FIGURES[rank - 10](brush, court, suit);
    brush.restore();
    drawSuit(brush, suit, 30.6, rank === 10 ? 33 : 14, 9.4);
  });
  brush.fillStyle = court.trim;
  brush.fillRect(x, 69, wide, 2);
  brush.strokeStyle = '#35103a';
  brush.lineWidth = 0.5;
  brush.strokeRect(x - 1, 69, wide + 2, 2);
  brush.restore();
  brush.lineWidth = 0.9;
  brush.strokeStyle = inkOf(suit);
  brush.beginPath();
  brush.roundRect(x, y, wide, tall, 2.4);
  brush.stroke();
}

const DETAIL = FINE > 2048 ? 432 : 344;
const sheetOf = (draw) => blank(DETAIL, Math.round((DETAIL * TALL) / WIDE), (brush) => {
  brush.scale(DETAIL / WIDE, DETAIL / WIDE);
  const coat = brush.createLinearGradient(0, 0, WIDE * 0.5, TALL);
  coat.addColorStop(0, '#fffefb');
  coat.addColorStop(1, '#fff7f3');
  brush.fillStyle = coat;
  brush.fillRect(0, 0, WIDE, TALL);
  draw(brush);
});

export const paintCard = (card) => sheetOf((brush) => {
  const [rank, suit] = [card % 13, Math.floor(card / 13)];
  if (rank > 9) drawCourt(brush, rank, suit);
  else if (!rank) drawAce(brush, suit);
  else PIPS[rank + 1].forEach(([x, y]) => drawSuit(brush, suit, x, y, 16.5, undefined, y > 70));
  drawIndex(brush, rank, suit);
});

export const paintBack = () => sheetOf((brush) => {
  brush.beginPath();
  brush.roundRect(5, 5, 90, 130, 4.4);
  const coat = brush.createLinearGradient(5, 5, 70, 135);
  coat.addColorStop(0, '#f0189f');
  coat.addColorStop(1, '#b30072');
  brush.fillStyle = coat;
  brush.fill();
  brush.save();
  brush.clip();
  brush.strokeStyle = 'rgba(255, 206, 233, .62)';
  brush.lineWidth = 0.7;
  for (let i = -16; i < 24; i += 1) {
    [1, -1].forEach((way) => {
      brush.beginPath();
      brush.moveTo(50 + i * 10 - way * 70, 0);
      brush.lineTo(50 + i * 10 + way * 70, 140);
      brush.stroke();
    });
  }
  for (let row = 0; row < 15; row += 1) {
    for (let column = 0; column < 11; column += 1) {
      const isEven = row % 2 === 0;
      drawHeart(brush, column * 10 + (isEven ? 0 : 5), row * 10 + 0.3, 3.8, 'rgba(255, 224, 241, .92)', row * 10 > 70 ? Math.PI : 0);
    }
  }
  brush.restore();
  brush.strokeStyle = '#ffd9ee';
  brush.lineWidth = 1;
  brush.beginPath();
  brush.roundRect(8, 8, 84, 124, 3);
  brush.stroke();
  brush.beginPath();
  brush.arc(50, 70, 17, 0, Math.PI * 2);
  brush.fillStyle = '#c00080';
  brush.fill();
  brush.lineWidth = 1.2;
  brush.stroke();
  brush.beginPath();
  brush.arc(50, 70, 14.4, 0, Math.PI * 2);
  brush.lineWidth = 0.5;
  brush.stroke();
  drawHeart(brush, 50, 64.4, 12.6, '#ffe3f2');
  drawHeart(brush, 50, 75.6, 12.6, '#ffe3f2', Math.PI);
});

export function cardShape() {
  const radius = ROUND / WIDE;
  const [across, up] = [CARD[0] / 2 - radius, CARD[1] / 2 - radius];
  const line = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], corner) => Array.from({ length: 9 }, (_, i) => {
    const angle = ((corner + i / 8) * Math.PI) / 2;
    return [x * across + Math.cos(angle) * radius, y * up + Math.sin(angle) * radius, Math.cos(angle), Math.sin(angle)];
  }));
  const [position, normal, uv] = [[], [], []];
  const add = (x, y, z, turned, u, v) => {
    position.push(x, y, z);
    normal.push(...turned);
    uv.push(u, v);
  };
  const spotOf = ([x, y], isBack) => [isBack ? 0.5 - x / CARD[0] : x / CARD[0] + 0.5, y / CARD[1] + 0.5];
  [1, -1].forEach((way) => line.forEach((one, i) => {
    const next = line[(i + 1) % line.length];
    [[0, 0], ...(way > 0 ? [one, next] : [next, one])].forEach((point) => add(point[0], point[1], (way * SHEET) / 2, [0, 0, way], ...spotOf(point, way < 0)));
  }));
  const count = line.length * 3;
  line.forEach((one, i) => {
    const next = line[(i + 1) % line.length];
    const [a, b] = [-SHEET / 2, SHEET / 2];
    [[one, a], [next, a], [next, b], [one, a], [next, b], [one, b]].forEach(([[x, y, nx, ny], z]) => add(x, y, z, [nx, ny, 0], 0.5, 0.01));
  });
  const geometry = new THREE.BufferGeometry();
  [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]].forEach(([name, list, size]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size)));
  geometry.addGroup(0, count, 0);
  geometry.addGroup(count, count + line.length * 6, 1);
  return geometry;
}
