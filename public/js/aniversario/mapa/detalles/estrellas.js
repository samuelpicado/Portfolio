import { dice } from '../../comun/dice.js';
import { clamp, createLoop, paragraphs } from './fit.js';

const COUNT = 14;
const LONG = 70;
const NEAR = 36;
const TAU = Math.PI * 2;

const heartAt = (turn) => [
  50 + 2.65 * 16 * Math.sin(turn) ** 3,
  45 - 2.6 * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)),
];
const outline = (() => {
  const half = COUNT / 2;
  const path = Array.from({ length: 201 }, (_, i) => heartAt(Math.PI + (i / 200) * Math.PI));
  const lengths = path.map(() => 0);
  for (let i = 1; i < path.length; i += 1) lengths[i] = lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  const side = Array.from({ length: half + 1 }, (_, i) => path[lengths.findIndex((long) => long >= (lengths.at(-1) * i) / half - 1e-6)]);
  return [...side, ...side.slice(1, -1).reverse().map(([x, y]) => [100 - x, y])];
})();

export function create({ stage, detail, sound, still, say, act, done }) {
  stage.innerHTML = `
    <div class="stars">
      <canvas class="stars-sky" aria-hidden="true"></canvas>
      <div class="stars-field">${outline.map(([x, y], i) => `<button type="button" tabindex="-1" aria-label="Estrella ${i + 1} de ${COUNT}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"></button>`).join('')}</div>
      <div class="stars-text"></div>
    </div>`;
  const [whole, sky, field, text] = ['', '-sky', '-field', '-text'].map((name) => stage.querySelector(`.stars${name}`));
  text.append(paragraphs(detail.text));
  const isLong = detail.text.length > LONG;
  text.toggleAttribute('data-long', isLong);
  text.setAttribute('aria-hidden', 'true');
  const knots = [...field.children];
  const ink = sky.getContext('2d');
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const roll = dice(271);
  const dots = Array.from({ length: 170 }, () => ({ x: roll(), y: roll(), size: roll(0.4, 1.5), phase: roll(0, 6), pace: roll(0.6, 2) }));
  let spots = [];
  let wide = 1;
  let tall = 1;
  let joined = 1;
  let hand;
  let filled = 0;
  let flash = 0;
  let isOver = false;

  function measure() {
    const area = sky.getBoundingClientRect();
    [wide, tall] = [area.width, area.height];
    sky.width = wide * ratio;
    sky.height = tall * ratio;
    spots = knots.map((knot) => {
      const box = knot.getBoundingClientRect();
      return [box.left + box.width / 2 - area.left, box.top + box.height / 2 - area.top];
    });
  }

  function star(x, y, size, level) {
    ink.save();
    ink.translate(x, y);
    ink.globalAlpha = level;
    const halo = ink.createRadialGradient(0, 0, 0, 0, 0, size * 4.6);
    halo.addColorStop(0, 'rgb(255 214 236 / .75)');
    halo.addColorStop(0.35, 'rgb(255 150 205 / .2)');
    halo.addColorStop(1, 'rgb(255 150 205 / 0)');
    ink.fillStyle = halo;
    ink.fillRect(-size * 5, -size * 5, size * 10, size * 10);
    ink.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const reach = i % 2 ? size * 0.42 : size * 1.7;
      ink.lineTo(Math.sin((i / 8) * TAU) * reach, -Math.cos((i / 8) * TAU) * reach);
    }
    ink.closePath();
    ink.fillStyle = '#fffaf2';
    ink.fill();
    ink.restore();
  }

  function draw(time) {
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, wide, tall);
    dots.forEach(({ x, y, size, phase, pace }) => {
      ink.globalAlpha = still ? 0.6 : 0.4 + 0.35 * Math.sin(time * pace + phase);
      ink.fillStyle = '#ffe9f6';
      ink.beginPath();
      ink.arc(x * wide, y * tall, size, 0, TAU);
      ink.fill();
    });
    ink.globalAlpha = 1;
    const closed = joined > COUNT;
    const level = isLong ? 1 - filled * 0.68 : 1;
    if (filled > 0) {
      ink.save();
      ink.beginPath();
      spots.forEach(([x, y]) => ink.lineTo(x, y));
      ink.closePath();
      const [cx, cy] = [spots[0][0], (spots[0][1] + Math.max(...spots.map(([, y]) => y))) / 2];
      const glow = ink.createRadialGradient(cx, cy, 0, cx, cy, field.clientWidth * 0.5);
      glow.addColorStop(0, `rgb(255 96 170 / ${0.62 * filled})`);
      glow.addColorStop(1, `rgb(200 60 190 / ${0.16 * filled})`);
      ink.fillStyle = glow;
      ink.fill();
      ink.restore();
    }
    const line = spots.slice(0, Math.min(joined, COUNT));
    ink.lineWidth = 2.2;
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    ink.strokeStyle = `rgb(255 ${190 + flash * 50} ${226 + flash * 20} / .92)`;
    ink.shadowColor = '#ff5fb0';
    ink.shadowBlur = 10 + flash * 22;
    ink.globalAlpha = level;
    ink.beginPath();
    line.forEach(([x, y]) => ink.lineTo(x, y));
    if (closed) ink.closePath();
    ink.stroke();
    if (hand && !closed) {
      const [x, y] = spots[joined - 1];
      ink.globalAlpha = 0.6;
      ink.setLineDash([3, 8]);
      ink.beginPath();
      ink.moveTo(x, y);
      ink.lineTo(...hand);
      ink.stroke();
      ink.setLineDash([]);
      ink.globalAlpha = 1;
    }
    ink.shadowBlur = 0;
    ink.globalAlpha = 1;
    spots.forEach(([x, y], i) => {
      const isIn = i < joined;
      const pulse = still ? 0 : Math.sin(time * 2.2 + i) * 0.08;
      star(x, y, (isIn ? 5.6 : 4.2) * (1 + pulse + flash * 0.4), isIn ? level : 0.78);
    });
    if (!closed) {
      const [x, y] = spots[joined % COUNT];
      const beat = still ? 0.4 : (time * 0.9) % 1;
      ink.strokeStyle = '#ffd3e8';
      ink.lineWidth = 2;
      ink.globalAlpha = 1 - beat;
      ink.beginPath();
      ink.arc(x, y, 9 + beat * 17, 0, TAU);
      ink.stroke();
      ink.globalAlpha = 1;
    }
  }

  const loop = createLoop((seconds, time) => {
    if (joined > COUNT) filled = clamp(filled + seconds / 1.4);
    flash = clamp(flash - seconds / 1.2);
    draw(time);
    return !still;
  });

  function connect() {
    if (joined > COUNT) return;
    joined += 1;
    sound.play('pass', (joined - 2) % 10, 1.4);
    if (joined <= COUNT) {
      say(joined === COUNT ? 'Vuelve a la primera para cerrarla' : 'Sigue hasta la estrella que late');
      if (still) loop.start();
      return;
    }
    isOver = true;
    hand = undefined;
    flash = 1;
    if (still) filled = 1;
    loop.start();
    whole.dataset.over = '';
    text.removeAttribute('aria-hidden');
    say();
    act();
    sound.play('develop', still ? 0.3 : 1.4);
    setTimeout(done, still ? 0 : 1500);
  }
  function reach(event) {
    if (isOver) return;
    const area = sky.getBoundingClientRect();
    hand = [event.clientX - area.left, event.clientY - area.top];
    const [x, y] = spots[joined % COUNT];
    if (Math.hypot(hand[0] - x, hand[1] - y) < NEAR) connect();
    if (still) loop.start();
  }
  whole.addEventListener('pointerdown', (event) => {
    if (isOver || event.button) return;
    whole.setPointerCapture(event.pointerId);
    reach(event);
  });
  whole.addEventListener('pointermove', (event) => { if (hand && event.buttons) reach(event); });
  ['pointerup', 'pointercancel'].forEach((name) => whole.addEventListener(name, () => {
    hand = undefined;
    if (still) loop.start();
  }));

  const watch = new ResizeObserver(() => {
    measure();
    loop.start();
  });
  watch.observe(sky);
  say('Une las estrellas con el dedo, empezando por la que late');
  if (matchMedia('(hover: hover)').matches) say('Pulsa y arrastra de estrella en estrella, empezando por la que late');
  act('Unir la siguiente', connect);
  return () => {
    watch.disconnect();
    loop.stop();
  };
}
