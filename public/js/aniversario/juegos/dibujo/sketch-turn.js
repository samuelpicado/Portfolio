import { make } from './sketch-view.js';

const STRIPS = 46;
const LASTS = 760;
const [WIDE, ABOVE, BELOW] = [1.3, 1.06, 0.14];
const FAR = 2.5;
const LAG = 0.72;
const WHOLE = Math.PI * 1.05;
const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (part) => part * part * (3 - 2 * part);

function bend(part) {
  const rows = [];
  let [y, z] = [0, 0];
  for (let i = 0; i <= STRIPS; i += 1) {
    const near = FAR / (FAR - z);
    rows.push([0.5 + (y - 0.5) * near, near]);
    const angle = WHOLE * smooth(clamp(part * (1 + LAG) - (1 - i / STRIPS) * LAG));
    rows.at(-1).push(angle);
    y += Math.cos(angle) / STRIPS;
    z += Math.sin(angle) / STRIPS;
  }
  return rows;
}

export function turnPage(leaf, front) {
  const side = front.width;
  const canvas = make('canvas', 'sketch-turn', { width: Math.round(side * WIDE), height: Math.round(side * (1 + ABOVE + BELOW)) });
  canvas.setAttribute('aria-hidden', 'true');
  const brush = canvas.getContext('2d');
  const [left, top] = [(canvas.width - side) / 2, side * ABOVE];
  const middle = canvas.width / 2;

  function draw(part) {
    const rows = bend(part);
    brush.clearRect(0, 0, canvas.width, canvas.height);
    brush.globalAlpha = 1 - smooth(clamp((part - 0.76) / 0.24));
    const low = top + Math.max(...rows.map(([y]) => y)) * side;
    const deep = side * (0.05 + 0.16 * Math.sin(part * Math.PI));
    const shade = brush.createLinearGradient(0, low - 2, 0, low + deep);
    shade.addColorStop(0, `rgba(84, 30, 60, ${0.3 * (1 - part)})`);
    shade.addColorStop(1, 'rgba(84, 30, 60, 0)');
    brush.fillStyle = shade;
    brush.fillRect(left, low - 2, side, Math.max(0, Math.min(deep, top + side - low) + 2));
    for (let i = 0; i < STRIPS; i += 1) {
      const [[from, near, angle], [to, next]] = [rows[i], rows[i + 1]];
      const wide = (side * (near + next)) / 2;
      const [x, y] = [middle - wide / 2, top + Math.min(from, to) * side];
      const tall = Math.abs(to - from) * side + 0.8;
      const cut = [0, (i * side) / STRIPS, side, side / STRIPS, x, y, wide, tall];
      const slope = 1 - Math.abs(Math.cos(angle));
      if (to > from) {
        brush.drawImage(front, ...cut);
        brush.fillStyle = `rgba(84, 30, 60, ${slope * 0.3})`;
      } else {
        const alpha = brush.globalAlpha;
        brush.fillStyle = '#fbf3ea';
        brush.fillRect(x, y, wide, tall);
        brush.save();
        brush.globalAlpha = alpha * 0.1;
        brush.translate(0, y * 2 + tall);
        brush.scale(1, -1);
        brush.drawImage(front, ...cut);
        brush.restore();
        brush.fillStyle = `rgba(84, 30, 60, ${0.05 + slope * 0.24})`;
      }
      brush.fillRect(x, y, wide, tall);
    }
  }

  draw(0);
  leaf.append(canvas);
  return new Promise((resolve) => {
    let start;
    const step = (now) => {
      start ??= now;
      const part = clamp((now - start) / LASTS);
      if (part >= 1 || !canvas.isConnected) {
        canvas.remove();
        resolve();
        return;
      }
      draw(part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
