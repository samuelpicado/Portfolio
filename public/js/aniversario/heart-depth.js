import { paintHearts } from './heart-reveal.js';

// The hearts of the screen under the film. A row of them hides its edge, like
// on the circle that opened the way, and others come loose and rise over the
// film. The closer they are, the bigger and the faster.

// Where each one waits, in hundredths of the screen, its size in hundredths of
// the shorter side, how far ahead of the page it gets, its tint and its lean
const LOOSE = [
  [31, 8, 5, 60, 1, -14],
  [66, 10, 5.5, 64, 0, 18],
  [11, 14, 9, 95, 0, -20],
  [84, 18, 11, 112, 1, 12],
  [48, 22, 7, 82, 2, 8],
  [57, 31, 4, 52, 0, -10],
  [92, 34, 6, 72, 2, -16],
  [23, 36, 13, 126, 0, 15],
  [4, 40, 6, 74, 1, 10],
  [73, 44, 8, 92, 0, -12],
];
// These ones stay around the words.
const SETTLED = [
  [13, 40, 8, 22, 1, -16],
  [82, 48, 11, 34, 0, 14],
  [8, 87, 11, 14, 0, -12],
  [86, 86, 13, 16, 1, 20],
];
const ROW = 56;

export function paintDepth(place) {
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const shorter = Math.min(window.innerWidth, window.innerHeight);
  const sprites = paintHearts(Math.ceil(shorter * 0.13 * density));

  const drift = (settled) => ([x, y, size, ahead, tint, lean]) => {
    const heart = document.createElement('canvas');
    heart.className = settled ? 'depth-heart drift' : 'depth-heart drift is-loose';
    heart.width = Math.ceil((shorter * size * density) / 100);
    heart.height = heart.width;
    // Leaning on the canvas and not on the page, where it would rise askew
    const context = heart.getContext('2d');
    context.translate(heart.width / 2, heart.width / 2);
    context.rotate((lean * Math.PI) / 180);
    context.scale(0.88, 0.88);
    context.drawImage(sprites[tint], -heart.width / 2, -heart.width / 2, heart.width, heart.width);
    Object.entries({ x, y, size, ahead }).forEach(([name, value]) => {
      heart.style.setProperty(`--${name}`, value);
    });
    return heart;
  };

  // One piece of the row, whose ends meet: the style sheet repeats it.
  const unit = Math.ceil(46 * density);
  const step = unit * 0.38;
  const tile = document.createElement('canvas');
  tile.width = Math.round(step * ROW);
  tile.height = unit * 2;
  const context = tile.getContext('2d');
  for (let i = 0; i < ROW; i += 1) {
    const size = unit * (0.72 + Math.random() * 0.62);
    const x = i * step;
    const y = tile.height / 2 + (Math.random() - 0.5) * unit * 0.42;
    const sprite = sprites[Math.random() < 0.5 ? 0 : 1 + Math.round(Math.random())];
    const lean = (Math.random() - 0.5) * 0.9;
    [x, x - tile.width, x + tile.width].forEach((at) => {
      context.setTransform(1, 0, 0, 1, at, y);
      context.rotate(lean);
      context.drawImage(sprite, -size / 2, -size / 2, size, size);
    });
  }
  const row = document.createElement('div');
  row.className = 'depth-row drift';
  tile.toBlob((image) => {
    if (image) row.style.backgroundImage = `url("${URL.createObjectURL(image)}")`;
  });

  place.append(row, ...LOOSE.map(drift(false)), ...SETTLED.map(drift(true)));
}
