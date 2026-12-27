import { clamp, createLoop, paragraphs } from './fit.js';

const REACH = 30;
const BLOWING = 1.5;
const FLAME = '<path class="flame-out" d="M0 0C-8.5-3-9.5-13-4-21-2.5-24-.5-29 0-36c3 6 4.5 9 6.5 14C10-13 8.5-3 0 0Z"/><path class="flame-in" d="M0-1.5c-4.5-1.7-5-7-2-11.5 1-1.7 1.7-4 2-7 1.5 3 2.5 5 3.5 7.5C5.3-8 4.5-3.2 0-1.5Z"/>';

function seats(count) {
  if (count === 1) return [[200, 170]];
  if (count === 2) return [[165, 170], [235, 170]];
  return Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * Math.PI * 2 + (count % 2 ? Math.PI / 2 : Math.PI / count);
    return [200 + Math.cos(turn) * 76, 170 + Math.sin(turn) * 15];
  }).sort((a, b) => a[1] - b[1]);
}

const drips = (left, right, top, low) => {
  const many = Math.round((right - left) / 22);
  const wide = (right - left) / many;
  let line = `M${left} ${top}`;
  for (let i = 0; i < many; i += 1) {
    const long = low * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.3 + left)));
    const x = left + i * wide;
    line += `V${top + 10}C${x} ${top + 14 + long} ${x + wide * 0.72} ${top + 14 + long} ${x + wide * 0.72} ${top + 10}Q${x + wide * 0.86} ${top + 4} ${x + wide} ${top + 10}`;
  }
  return `${line}V${top}Z`;
};

export function create({ stage, detail, sound, still, say, act, done }) {
  const spots = seats(clamp(detail.count || 1, 1, 9));
  const candles = spots.map(([x, y], i) => `
    <g class="candle" transform="translate(${x} ${y})">
      <rect x="-6" y="-52" width="12" height="54" rx="3" fill="${['#ff7fae', '#9b6fd0', '#f7a24f', '#58b8b0'][i % 4]}"/>
      <path d="M-6-40 6-48M-6-26 6-34M-6-12 6-20M-6 2 6-6" stroke="#fff" stroke-width="3.5" opacity=".75"/>
      <path d="M0-52v-8" stroke="#3a1a2c" stroke-width="2.2" stroke-linecap="round"/>
    </g>`).join('');
  stage.innerHTML = `
    <div class="cake">
      <div class="cake-wish"></div>
      <div class="cake-table">
        ${['', ' cake-dusk'].map((name) => `<svg class="cake-body${name}" viewBox="0 0 400 400" aria-hidden="true">
          <defs>
            <filter id="cake-night" color-interpolation-filters="sRGB"><feColorMatrix values=".5 .06 .06 0 .02 .04 .34 .08 0 .01 .08 .1 .56 0 .06 0 0 0 1 0"/></filter>
            <linearGradient id="cake-a" x1="0" x2="1"><stop offset="0" stop-color="#f3a9c6"/><stop offset=".35" stop-color="#ffd3e4"/><stop offset="1" stop-color="#e88fb4"/></linearGradient>
            <linearGradient id="cake-b" x1="0" x2="1"><stop offset="0" stop-color="#ffe9d2"/><stop offset=".35" stop-color="#fffaf2"/><stop offset="1" stop-color="#f3cfae"/></linearGradient>
          </defs>
          <ellipse cx="200" cy="366" rx="188" ry="26" fill="#5b2a52"/><ellipse cx="200" cy="360" rx="188" ry="25" fill="#f7e6ee"/><ellipse cx="200" cy="358" rx="160" ry="19" fill="#e4c3d3"/>
          <path d="M56 270v76c0 14 64 24 144 24s144-10 144-24v-76Z" fill="url(#cake-b)"/>
          <ellipse cx="200" cy="268" rx="144" ry="25" fill="#fffaf2"/>
          <path d="${drips(56, 344, 268, 30)}" fill="#e8357f"/><ellipse cx="200" cy="268" rx="144" ry="25" fill="#f0538f"/>
          <path d="M100 172v84c0 11 45 18 100 18s100-7 100-18v-84Z" fill="url(#cake-a)"/>
          <path d="${drips(100, 300, 170, 26)}" fill="#fffaf5"/><ellipse cx="200" cy="170" rx="100" ry="20" fill="#fffdfa"/>
          <g fill="#e8357f">${[74, 116, 158, 200, 242, 284, 326].map((x) => `<circle cx="${x}" cy="${350 + 12 * Math.sqrt(1 - ((x - 200) / 150) ** 2)}" r="9"/>`).join('')}</g>
          <g fill="#fffaf5">${[118, 151, 184, 217, 250, 283].map((x, i) => `<path transform="translate(${x} ${240 + (i % 2) * 6}) scale(.62)" d="M0 10C-9 3-13-1-13-6a6.5 6.5 0 0 1 13-2.5A6.5 6.5 0 0 1 13-6C13-1 9 3 0 10Z"/>`).join('')}</g>
          ${candles}
        </svg>`).join('')}
        <svg class="cake-fire" viewBox="0 0 400 400" aria-hidden="true">
          <defs>
            <linearGradient id="fire-a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a3c"/><stop offset=".45" stop-color="#ffa53a"/><stop offset="1" stop-color="#ffe27a"/></linearGradient>
            <radialGradient id="fire-glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb35c" stop-opacity=".28"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
          </defs>
          ${spots.map(([x, y], i) => `<g class="fire" transform="translate(${x} ${y - 58})" style="--i:${i}"><circle r="58" cy="-14" fill="url(#fire-glow)"/><g class="flame">${FLAME}</g><path class="smoke" d="M0-4C-14-26 14-44 0-68-14-92 16-110 2-140"/></g>`).join('')}
        </svg>
      </div>
      <svg class="cake-match" viewBox="0 0 60 150" aria-hidden="true"><path d="M30 44 44 146" stroke="#e9c79a" stroke-width="7" stroke-linecap="round"/><path d="M30 44 32 58" stroke="#5b2a2a" stroke-width="8" stroke-linecap="round"/><g transform="translate(30 46)"><g class="flame">${FLAME}</g></g></svg>
    </div>`;
  const cake = stage.querySelector('.cake');
  const match = stage.querySelector('.cake-match');
  const fire = stage.querySelector('.cake-fire');
  const fires = [...stage.querySelectorAll('.fire')];
  const wish = stage.querySelector('.cake-wish');
  wish.append(paragraphs(detail.text));
  const lit = fires.map(() => false);
  let stageNow = 'lighting';
  let power = 0;
  let isBlowing = false;
  let nextGust = 0;

  const share = () => lit.filter(Boolean).length / lit.length;
  const glow = () => cake.style.setProperty('--lit', share().toFixed(3));
  glow();

  function light(i) {
    if (lit[i] || stageNow !== 'lighting') return;
    lit[i] = true;
    fires[i].dataset.lit = '';
    sound.play('match', 0.55);
    glow();
    if (share() < 1) {
      say(`Faltan ${lit.filter((one) => !one).length}`.replace('Faltan 1', 'Falta 1'));
      return;
    }
    stageNow = 'wishing';
    cake.dataset.stage = 'wishing';
    say('Pide un deseo y mantén pulsado para soplar');
    act('Soplar', (value) => {
      isBlowing = value;
      if (value) loop.start();
    }, { holds: true });
  }

  function reach(x, y) {
    const box = fire.getBoundingClientRect();
    spots.forEach(([a, b], i) => {
      const [sx, sy] = [box.left + (a / 400) * box.width, box.top + ((b - 66) / 400) * box.height];
      if (Math.hypot(sx - x, sy - y) < REACH) light(i);
    });
  }

  function follow(event) {
    if (stageNow !== 'lighting') return;
    const lift = event.pointerType === 'touch' ? 46 : 0;
    const box = cake.getBoundingClientRect();
    match.style.transform = `translate(${event.clientX - box.left}px, ${event.clientY - box.top - lift}px)`;
    match.dataset.held = '';
    reach(event.clientX, event.clientY - lift);
    if (lift) reach(event.clientX, event.clientY);
  }
  cake.addEventListener('pointerdown', follow);
  cake.addEventListener('pointermove', follow);

  const order = fires.map((_, i) => i).sort((a, b) => Math.sin(a * 5.1 + 1) - Math.sin(b * 5.1 + 1));
  const loop = createLoop((seconds) => {
    power = clamp(power + (isBlowing ? seconds / BLOWING : -seconds / 0.7));
    cake.style.setProperty('--wind', power.toFixed(3));
    nextGust -= seconds;
    if (isBlowing && nextGust <= 0) {
      sound.play('blow', 0.5 + power * 0.5);
      nextGust = 0.42;
    }
    order.forEach((i, k) => {
      if (!lit[i] || power < 0.25 + (0.74 * (k + 1)) / order.length) return;
      lit[i] = false;
      delete fires[i].dataset.lit;
      fires[i].dataset.out = '';
      glow();
    });
    if (share() === 0) {
      reveal();
      return false;
    }
    return isBlowing || power > 0;
  });

  function reveal() {
    stageNow = 'over';
    cake.dataset.stage = 'over';
    act();
    say();
    sound.play('develop', still ? 0.3 : 1.6);
    setTimeout(done, still ? 0 : 1500);
  }

  say(matchMedia('(hover: hover)').matches ? 'Acerca el fósforo a cada vela' : 'Lleva el fósforo con el dedo hasta cada vela');
  act('Encender una', () => light(lit.indexOf(false)));
  return () => loop.stop();
}
