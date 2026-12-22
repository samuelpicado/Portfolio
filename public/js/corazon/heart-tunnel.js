import { heartArcs, heartPoints, traceHeart } from './heart-shape.js';
import { ledPalette, shimmer, traceArc } from './heart-light.js';

const turn = Math.PI * 2;
const black = '#010101';
const lavender = '#ffc4e6';
const pink = '#ff9fd8';
const dimPink = '#e07ab8';

// Width in rim lines, opacity and color, from the faint edge inwards.
const glow = [
  [15, .035, pink], [12, .045, pink], [9.4, .06, pink], [7, .08, pink],
  [5, .11, pink], [3.4, .2, dimPink], [2.2, .3, dimPink],
];

const MASK_SIZE = 560;
const MASK_RX = 250;
const MASK_SCALE = (MASK_SIZE / 2) / MASK_RX;

function makeMask() {
  const surface = document.createElement('canvas');
  surface.width = MASK_SIZE;
  surface.height = MASK_SIZE;
  const mask = surface.getContext('2d');
  if (!mask) return null;
  if ('filter' in mask) mask.filter = 'blur(6px)';
  mask.fillStyle = '#fff';
  traceHeart(mask, MASK_SIZE / 2, MASK_SIZE / 2, MASK_RX, MASK_RX, 180);
  mask.fill();
  mask.filter = 'none';
  return surface;
}

const outline = heartPoints(34);
const stars = outline.map((point, index) => {
  const radius = .9 + .2 * ((index * 7) % outline.length) / (outline.length - 1);
  return {
    x: point.x * radius,
    y: point.y * radius,
    depth: 1.24 + .66 * ((index * 11) % outline.length) / (outline.length - 1),
    size: 1.35 + .7 * ((index * 3) % outline.length) / (outline.length - 1),
  };
});

export function mountHeartTunnel(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return { resize() {}, draw() {}, clear() {} };

  const mask = makeMask();
  const arcs = heartArcs({ steps: 220, count: 5, gap: .014, samples: 44 });
  let width = 0;
  let height = 0;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    const pixelWidth = Math.max(1, Math.round(bounds.width * density));
    const pixelHeight = Math.max(1, Math.round(bounds.height * density));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    width = bounds.width;
    height = bounds.height;
    if (width && height) context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  }

  function clear() {
    if (width && height) context.clearRect(0, 0, width, height);
  }

  function drawStars(x, y, zoom, trailingZoom, opacity) {
    const narrow = width < 520;
    const count = narrow ? Math.min(22, stars.length) : stars.length;
    const trailLimit = narrow ? 26 : 38;
    context.save();
    context.lineCap = 'round';
    context.fillStyle = lavender;

    for (let index = 0; index < count; index++) {
      const point = stars[index];
      const depth = point.depth - .68 * zoom;
      const trailingDepth = point.depth - .68 * trailingZoom;
      if (depth <= .22 || trailingDepth <= .22) continue;
      const offsetX = point.x * width * .54 / depth;
      const offsetY = point.y * height * .54 / depth;
      const headX = x + offsetX;
      const headY = y + offsetY;
      const trailScale = 1 - depth / trailingDepth;
      const trailX = offsetX * trailScale;
      const trailY = offsetY * trailScale;
      const length = Math.hypot(trailX, trailY);
      const size = Math.min(3, point.size / depth);
      const out = Math.min(1, Math.hypot(offsetX / (width / 2), offsetY / (height / 2)));
      context.globalAlpha = opacity * (.32 + .36 * out);

      if (length > size) {
        const limit = Math.min(1, trailLimit / length);
        const tailX = headX - trailX * limit;
        const tailY = headY - trailY * limit;
        const trail = context.createLinearGradient(tailX, tailY, headX, headY);
        trail.addColorStop(0, 'transparent');
        trail.addColorStop(1, lavender);
        context.strokeStyle = trail;
        context.lineWidth = size;
        context.beginPath();
        context.moveTo(tailX, tailY);
        context.lineTo(headX, headY);
        context.stroke();
      }

      context.beginPath();
      context.arc(headX, headY, size / 2, 0, turn);
      context.fill();
    }

    context.restore();
  }

  function drawRim(x, y, rx, ry, opacity, time) {
    if (opacity <= 0) return;
    const size = Math.min(rx, ry);
    const lineWidth = Math.max(1.2, Math.min(5, size * .011));
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';

    // Heart-shaped volumetric light spilling inward from the LED rim.
    context.save();
    context.beginPath();
    traceHeart(context, x, y, rx, ry, 120);
    context.clip();
    context.globalCompositeOperation = 'lighter';
    const breathe = .86 + .14 * Math.sin(time * 1.6);
    const halo = context.createRadialGradient(x, y, size * .18, x, y, size * 1.02);
    halo.addColorStop(0, 'rgba(255, 170, 222, 0)');
    halo.addColorStop(.72, `rgba(255, 150, 214, ${.05 * opacity * breathe})`);
    halo.addColorStop(.92, `rgba(255, 190, 230, ${.2 * opacity * breathe})`);
    halo.addColorStop(1, `rgba(255, 232, 247, ${.36 * opacity * breathe})`);
    context.fillStyle = halo;
    context.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    context.restore();

    context.beginPath();
    arcs.forEach(arc => traceArc(context, arc, x, y, rx, ry));
    // Stacked strokes stand in for a blurred shadow, which is too slow to
    // redraw at full screen on every frame.
    glow.forEach(([spread, alpha, color]) => {
      context.globalAlpha = opacity * alpha;
      context.strokeStyle = color;
      context.lineWidth = lineWidth * spread;
      context.stroke();
    });

    arcs.forEach((arc, index) => {
      const alpha = .62 + .38 * shimmer(time, index);
      context.beginPath();
      traceArc(context, arc, x, y, rx, ry);
      context.globalAlpha = opacity * alpha;
      context.strokeStyle = ledPalette[index];
      context.lineWidth = lineWidth;
      context.stroke();
    });

    context.restore();
  }

  function draw({ x, y, rx, ry, shade = 1, aperture = 1, opacity, zoom, trailingZoom, pointsOpacity, time }) {
    clear();
    if (!width || !height || rx <= 0 || ry <= 0) return;

    context.globalAlpha = shade;
    context.fillStyle = black;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 1;
    if (pointsOpacity > 0) drawStars(x, y, zoom, trailingZoom, pointsOpacity);

    if (mask && aperture > 0) {
      context.save();
      context.globalAlpha = aperture;
      context.globalCompositeOperation = 'destination-out';
      const drawWidth = 2 * rx * MASK_SCALE;
      const drawHeight = 2 * ry * MASK_SCALE;
      context.drawImage(mask, x - drawWidth / 2, y - drawHeight / 2, drawWidth, drawHeight);
      context.restore();
    }

    if (opacity > 0) drawRim(x, y, rx, ry, opacity, time);
  }

  resize();
  return { resize, draw, clear };
}
