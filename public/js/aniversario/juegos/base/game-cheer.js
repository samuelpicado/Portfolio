import { inkDensity } from '../../comun/sharpness.js';

const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';
const COATS = {
  pink: ['#ff5ccd', '#e4009f', '#a80072', 'rgba(255, 255, 255, .92)'],
  chrome: ['#ffffff', '#cfc7d6', '#8f8799', 'rgba(255, 255, 255, .95)'],
};
const SIDE = 96;

function paintHeart([light, body, deep, gleam]) {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext('2d');
  const path = new Path2D(HEART);
  context.translate(SIDE / 2, SIDE / 2 + 2);
  const coat = context.createLinearGradient(-20, -38, 14, 36);
  coat.addColorStop(0, light);
  coat.addColorStop(0.42, body);
  coat.addColorStop(1, deep);
  context.fillStyle = coat;
  context.fill(path);
  context.save();
  context.clip(path);
  context.lineWidth = 5;
  context.strokeStyle = 'rgba(255, 255, 255, .34)';
  context.stroke(path);
  context.restore();
  context.fillStyle = gleam;
  context.beginPath();
  context.ellipse(-21, -21, 9, 5, -0.7, 0, Math.PI * 2);
  context.fill();
  return canvas;
}

export function createCheer(canvas, reducedMotion) {
  const context = canvas.getContext('2d');
  const coats = {};
  let sparks = [];
  let frame = 0;
  let last = 0;
  let density = 1;

  function step(time) {
    const seconds = Math.min(0.05, last ? (time - last) / 1000 : 1 / 60);
    last = time;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    sparks = sparks.filter((spark) => {
      spark.life -= seconds / spark.lasts;
      if (spark.life <= 0) return false;
      spark.speedX *= Math.exp(-seconds * 1.7);
      spark.speedY += (-70 - spark.speedY) * (1 - Math.exp(-seconds * 2.1));
      spark.x += (spark.speedX + Math.sin(spark.life * 9 + spark.sway) * 14) * seconds;
      spark.y += spark.speedY * seconds;
      const size = spark.size * Math.min(1, (1 - spark.life) * 9) * density;
      context.globalAlpha = Math.min(1, spark.life * 2.6);
      const lean = Math.sin(spark.life * 7 + spark.sway) * 0.4;
      const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
      context.setTransform(cos, sin, -sin, cos, spark.x * density, spark.y * density);
      context.drawImage(coats[spark.coat], -size / 2, -size / 2, size, size);
      return true;
    });
    context.globalAlpha = 1;
    if (sparks.length) frame = requestAnimationFrame(step);
    else {
      frame = 0;
      last = 0;
      canvas.hidden = true;
    }
  }

  return ({ x, y, wide = 120, count = 18, coat = 'pink', force = 1 }) => {
    if (reducedMotion.matches) return;
    coats[coat] ??= paintHeart(COATS[coat]);
    if (!frame) {
      canvas.hidden = false;
      density = inkDensity();
      canvas.width = Math.round(window.innerWidth * density);
      canvas.height = Math.round(window.innerHeight * density);
      frame = requestAnimationFrame(step);
    }
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const push = (90 + Math.random() * 210) * force;
      sparks.push({
        coat,
        x: x + Math.cos(angle) * wide * 0.32,
        y: y + Math.sin(angle) * wide * 0.26,
        speedX: Math.cos(angle) * push,
        speedY: Math.sin(angle) * push - 90 * force,
        size: 12 + Math.random() ** 2 * 26,
        life: 1,
        lasts: 1.1 + Math.random() * 0.9,
        sway: Math.random() * 6,
      });
    }
  };
}
