import { clamp, createLoop, paragraphs } from './fit.js';

const BRUSH = 23;
const ENOUGH = 0.56;
const CELLS = [26, 13];

function paintFoil(context, wide, tall) {
  const foil = context.createLinearGradient(0, 0, wide, tall);
  [['#d99a3e', 0], ['#f8dc94', 0.2], ['#e5ac4e', 0.4], ['#fff0bf', 0.55], ['#dfa246', 0.74], ['#f6d283', 1]].forEach(([color, at]) => foil.addColorStop(at, color));
  context.fillStyle = foil;
  context.fillRect(0, 0, wide, tall);
  context.fillStyle = 'rgb(255 255 255 / .22)';
  const heart = new Path2D('M0 7C-6.3 2-9-1-9-4.3A4.5 4.5 0 0 1 0-6 4.5 4.5 0 0 1 9-4.3C9-1 6.3 2 0 7Z');
  for (let y = 0, row = 0; y < tall + 30; y += 30, row += 1) {
    for (let x = row % 2 ? 19 : 0; x < wide + 38; x += 38) {
      context.save();
      context.translate(x, y);
      context.fill(heart);
      context.restore();
    }
  }
  for (let i = 0; i < (wide * tall) / 90; i += 1) {
    context.fillStyle = i % 2 ? 'rgb(255 255 255 / .16)' : 'rgb(140 84 20 / .12)';
    context.fillRect(Math.random() * wide, Math.random() * tall, 1.4, 1.4);
  }
}

export function create({ stage, detail, sound, still, say, act, done }) {
  stage.innerHTML = `
    <div class="scratch">
      <p class="scratch-ask"></p>
      <div class="scratch-box"><div class="scratch-text"></div><canvas class="scratch-foil" aria-hidden="true"></canvas></div>
      <canvas class="scratch-bits" aria-hidden="true"></canvas>
    </div>`;
  const find = (name) => stage.querySelector(`.scratch${name}`);
  const [card, box, foil, bits] = ['', '-box', '-foil', '-bits'].map(find);
  if (detail.ask) find('-ask').textContent = detail.ask;
  else find('-ask').remove();
  const hidden = find('-text');
  hidden.append(paragraphs(detail.text));
  hidden.setAttribute('aria-hidden', 'true');

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [wide, tall] = [box.clientWidth, box.clientHeight];
  foil.width = wide * ratio;
  foil.height = tall * ratio;
  const ink = foil.getContext('2d');
  ink.scale(ratio, ratio);
  paintFoil(ink, wide, tall);
  const [roomWide, roomTall] = [card.offsetWidth, card.offsetHeight + 160];
  bits.width = roomWide * ratio;
  bits.height = roomTall * ratio;
  bits.style.width = `${roomWide}px`;
  bits.style.height = `${roomTall}px`;
  const dust = bits.getContext('2d');
  const [ox, oy] = [box.offsetLeft, box.offsetTop];

  const seen = new Set();
  let flakes = [];
  let last;
  let heard = 0;
  let isOver = false;

  const loop = createLoop((seconds) => {
    dust.setTransform(ratio, 0, 0, ratio, 0, 0);
    dust.clearRect(0, 0, roomWide, roomTall);
    flakes = flakes.filter((flake) => {
      flake.vy += 900 * seconds;
      flake.x += flake.vx * seconds;
      flake.y += flake.vy * seconds;
      flake.turn += flake.spin * seconds;
      flake.life -= seconds;
      if (flake.life <= 0) return false;
      dust.save();
      dust.globalAlpha = clamp(flake.life * 3);
      dust.translate(flake.x, flake.y);
      dust.rotate(flake.turn);
      dust.fillStyle = flake.color;
      dust.fillRect(-flake.size / 2, -flake.size / 4, flake.size, flake.size / 2);
      dust.restore();
      return true;
    });
    return flakes.length > 0;
  });

  function scrape(x, y) {
    const from = last ?? [x, y];
    const long = Math.hypot(x - from[0], y - from[1]);
    const steps = Math.max(1, Math.ceil(long / 7));
    ink.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= steps; i += 1) {
      const [a, b] = [from[0] + ((x - from[0]) * i) / steps, from[1] + ((y - from[1]) * i) / steps];
      for (let k = 0; k < 5; k += 1) {
        ink.beginPath();
        ink.arc(a + (Math.random() - 0.5) * 13, b + (Math.random() - 0.5) * 13, BRUSH * (0.62 + Math.random() * 0.4), 0, Math.PI * 2);
        ink.fill();
      }
      for (let cx = Math.floor(((a - BRUSH) / wide) * CELLS[0]); cx <= ((a + BRUSH) / wide) * CELLS[0]; cx += 1) {
        for (let cy = Math.floor(((b - BRUSH) / tall) * CELLS[1]); cy <= ((b + BRUSH) / tall) * CELLS[1]; cy += 1) {
          if (cx >= 0 && cy >= 0 && cx < CELLS[0] && cy < CELLS[1]) seen.add(cy * CELLS[0] + cx);
        }
      }
    }
    if (!still && flakes.length < 160) {
      for (let i = 0; i < Math.min(5, 1 + long / 6); i += 1) {
        flakes.push({
          x: x + ox + (Math.random() - 0.5) * BRUSH, y: y + oy + (Math.random() - 0.5) * BRUSH, vx: (Math.random() - 0.5) * 150, vy: -Math.random() * 130, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, size: 3 + Math.random() * 6, life: 0.5 + Math.random() * 0.6, color: ['#e5ac4e', '#f8dc94', '#c98a34'][i % 3],
        });
      }
      loop.start();
    }
    last = [x, y];
    const time = performance.now();
    if (time - heard > 85) {
      heard = time;
      sound.play('scratch', clamp(0.35 + long / 60));
    }
    if (seen.size > CELLS[0] * CELLS[1] * ENOUGH) reveal();
  }

  function reveal() {
    if (isOver) return;
    isOver = true;
    foil.dataset.gone = '';
    hidden.removeAttribute('aria-hidden');
    act();
    say();
    sound.play('complete');
    setTimeout(done, still ? 0 : 450);
  }

  const spot = (event) => {
    const area = foil.getBoundingClientRect();
    return [((event.clientX - area.left) / area.width) * wide, ((event.clientY - area.top) / area.height) * tall];
  };
  foil.addEventListener('pointerdown', (event) => {
    if (isOver || event.button) return;
    foil.setPointerCapture(event.pointerId);
    last = undefined;
    scrape(...spot(event));
  });
  foil.addEventListener('pointermove', (event) => {
    if (isOver || !last || !event.buttons) return;
    (event.getCoalescedEvents?.() ?? [event]).slice(-6).forEach((one) => { if (!isOver) scrape(...spot(one)); });
  });
  ['pointerup', 'pointercancel'].forEach((name) => foil.addEventListener(name, () => { last = undefined; }));

  say('Raspa la lámina dorada');
  act('Descubrir todo', reveal);
  return () => {
    isOver = true;
    loop.stop();
  };
}
