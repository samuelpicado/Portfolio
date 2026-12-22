import { heartArcs, traceHeart } from './heart-shape.js';
import {
  blackoutAt, ledLevels, ledPalette, shimmer, traceArc,
} from './heart-light.js';

const pink = '#ff9fd8';
const dimPink = '#e07ab8';

// `resumeFrom` continues a heart that was already lit on another page.
export function mountHeartPortal(canvas, resumeFrom) {
  const context = canvas.getContext('2d');
  if (!context) return null;

  const button = canvas.closest('button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const arcs = heartArcs({ steps: 200, count: 5, gap: .022, samples: 28 });
  const blackoutSeed = resumeFrom?.seed ?? Math.random() * 10000;
  let width = 0;
  let height = 0;
  let observer;
  let frame = 0;
  let paused = false;
  let elapsed = resumeFrom?.elapsed ?? 0;
  let started = performance.now() - elapsed * 1000;
  let cleanupDone = false;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.max(1, Math.round(bounds.width * density));
    const pixelHeight = Math.max(1, Math.round(bounds.height * density));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    width = bounds.width;
    height = bounds.height;
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    draw(elapsed, reducedMotion.matches);
  }

  function draw(time, staticFrame = false) {
    if (!width || !height) return;
    const reduced = staticFrame || reducedMotion.matches;
    context.clearRect(0, 0, width, height);

    const rx = width * .325;
    const ry = width * .325;
    const centerX = width / 2;
    const centerY = height / 2 + height * .015;
    const size = rx * 2;
    const boost = button?.matches(':hover, :focus-visible') ? 1.18 : 1;
    const reveal = reduced ? 1 : Math.min(1, elapsed / 1.25) ** 2;

    const alpha = ledLevels.map((level, index) =>
      level * (reduced ? 1 : .61 + .61 * shimmer(time, index)) * boost);

    if (!reduced) {
      // Keep at least three arcs lit, exactly like the letter O.
      let dark = 0;
      for (let index = 0; index < alpha.length && dark < 2; index++) {
        if (!blackoutAt(time, index, blackoutSeed)) continue;
        alpha[index] = 0;
        dark++;
      }
    }

    const level = Math.min(1, alpha.reduce((sum, value) => sum + value, 0)
      / alpha.length * 1.15);
    drawVolume(time, centerX, centerY, rx, ry, size, reveal, reduced ? 1 : level * boost, reduced);
    drawArcs(centerX, centerY, rx, ry, size, reveal, alpha);
  }

  // Heart-shaped volumetric light: soft pink beams, inner core and outer bloom
  // clipped to the LED heart silhouette.
  function drawVolume(time, centerX, centerY, rx, ry, size, reveal, level, still) {
    const breath = still ? 1 : .86 + .14 * Math.sin(elapsed * 1.7);
    const energy = Math.min(1.25, level) * reveal * breath;

    context.save();
    // Outer halo hugging the heart outline.
    context.beginPath();
    traceHeart(context, centerX, centerY, rx * 1.03, ry * 1.03, 120);
    context.globalAlpha = .5 * energy;
    context.fillStyle = 'rgba(255, 143, 212, .38)';
    context.shadowColor = pink;
    context.shadowBlur = size * .3;
    context.fill();
    context.restore();

    context.save();
    context.beginPath();
    traceHeart(context, centerX, centerY, rx * .99, ry * .99, 120);
    context.clip();
    context.globalCompositeOperation = 'lighter';

    // Inner volumetric core, brighter toward the upper-left lobe.
    const coreX = centerX - rx * .1;
    const coreY = centerY - ry * .1;
    const core = context.createRadialGradient(coreX, coreY, 0, coreX, coreY, size * .72);
    core.addColorStop(0, `rgba(255, 244, 252, ${.8 * energy})`);
    core.addColorStop(.28, `rgba(255, 196, 232, ${.58 * energy})`);
    core.addColorStop(.62, `rgba(255, 128, 204, ${.28 * energy})`);
    core.addColorStop(1, 'rgba(255, 110, 196, 0)');
    context.fillStyle = core;
    context.fillRect(centerX - rx, centerY - ry, size, size * 1.04);

    // Soft concentric heart shells give the glow the heart's own shape.
    for (let shell = 1; shell <= 4; shell++) {
      const k = 1 - shell * .17;
      const pulse = still ? 1 : .7 + .3 * Math.sin(elapsed * 1.3 - shell * .9);
      context.beginPath();
      traceHeart(context, centerX, centerY, rx * k, ry * k, 96);
      context.globalAlpha = (.055 + .035 * pulse) * energy;
      context.fillStyle = '#ffb4e0';
      context.shadowColor = '#ff8ad2';
      context.shadowBlur = size * .09;
      context.fill();
    }

    // Light beams radiating from the core, confined to the heart.
    const rays = 9;
    for (let index = 0; index < rays; index++) {
      const angle = index / rays * Math.PI * 2
        + (still ? 0 : elapsed * .08) + (index % 2 ? .35 : -.22);
      const spread = .05 + (index % 3) * .025;
      const sway = still ? 1 : .72 + .28 * Math.sin(elapsed * 1.1 + index * 1.9);
      const length = size * .62;
      const x1 = coreX + Math.cos(angle - spread) * length;
      const y1 = coreY + Math.sin(angle - spread) * length;
      const x2 = coreX + Math.cos(angle + spread) * length;
      const y2 = coreY + Math.sin(angle + spread) * length;
      const beam = context.createRadialGradient(coreX, coreY, 0, coreX, coreY, length);
      beam.addColorStop(0, `rgba(255, 236, 249, ${.34 * energy * sway})`);
      beam.addColorStop(.45, `rgba(255, 170, 222, ${.17 * energy * sway})`);
      beam.addColorStop(1, 'rgba(255, 150, 214, 0)');
      context.beginPath();
      context.moveTo(coreX, coreY);
      context.lineTo(x1, y1);
      context.lineTo(x2, y2);
      context.closePath();
      context.fillStyle = beam;
      context.fill();
    }

    // Bright vertical shimmer along the heart's central seam.
    context.globalCompositeOperation = 'lighter';
    context.globalAlpha = .3 * energy * (still ? 1 : .7 + .3 * Math.sin(elapsed * 2.1));
    context.strokeStyle = '#fff0fa';
    context.lineWidth = Math.max(.8, size * .022);
    context.shadowColor = '#ffb6e2';
    context.shadowBlur = size * .08;
    context.beginPath();
    context.moveTo(centerX, centerY + ry * .1);
    context.quadraticCurveTo(centerX + rx * .05, centerY - ry * .2, centerX, centerY - ry * .52);
    context.stroke();
    context.restore();

    // A faint continuous heart keeps the silhouette readable between blackouts.
    context.save();
    context.beginPath();
    traceHeart(context, centerX, centerY, rx, ry, 120);
    context.globalAlpha = .22 * reveal;
    context.strokeStyle = pink;
    context.lineWidth = Math.max(.8, size * .022);
    context.stroke();
    context.restore();
  }

  function drawArcs(centerX, centerY, rx, ry, size, reveal, alpha) {
    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';
    arcs.forEach((arc, index) => {
      if (alpha[index] <= 0) return;
      context.beginPath();
      traceArc(context, arc, centerX, centerY, rx, ry);

      context.globalAlpha = Math.min(1, alpha[index] * reveal * .4);
      context.strokeStyle = dimPink;
      context.lineWidth = Math.max(1.8, size * .068);
      context.shadowColor = pink;
      context.shadowBlur = Math.max(4, size * .17);
      context.stroke();

      context.globalAlpha = Math.min(1, alpha[index] * reveal);
      context.strokeStyle = ledPalette[index];
      context.lineWidth = Math.max(.95, size * .03);
      context.shadowBlur = Math.max(1.8, size * .065);
      context.stroke();
    });
    context.restore();
  }

  function tick(now) {
    frame = 0;
    if (paused || cleanupDone || document.hidden) return;
    elapsed = (now - started) / 1000;
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (paused || cleanupDone || document.hidden) return;
    if (reducedMotion.matches) {
      elapsed = 0;
      draw(0, true);
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    paused = true;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function resume() {
    if (!paused) return;
    paused = false;
    started = performance.now() - elapsed * 1000;
    start();
  }

  function onVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!paused) {
      started = performance.now() - elapsed * 1000;
      start();
    }
  }

  function dispose() {
    if (cleanupDone) return;
    cleanupDone = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    reducedMotion.removeEventListener('change', start);
    document.removeEventListener('visibilitychange', onVisibility);
  }

  context.lineCap = 'round';
  context.lineJoin = 'round';
  resize();
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(resize);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }
  reducedMotion.addEventListener('change', start);
  document.addEventListener('visibilitychange', onVisibility);
  start();

  return {
    resize, pause, resume, dispose,
    state: () => ({ seed: blackoutSeed, elapsed }),
  };
}
