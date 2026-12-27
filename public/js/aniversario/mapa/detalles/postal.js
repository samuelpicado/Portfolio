import { sayDay } from '../map-story.js';
import { clamp, createLoop, fitText, paragraphs } from './fit.js';

const HEART = 'M12 20.3C5.9 15.7 3 12.7 3 9.1A4.7 4.7 0 0 1 7.7 4.3c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4A4.7 4.7 0 0 1 21 9.1c0 3.6-2.9 6.6-9 11.2Z';
const VIEW = `
  <svg class="postal-view" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="postal-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f63c4"/><stop offset=".45" stop-color="#ef7fae"/><stop offset="1" stop-color="#ffc58f"/></linearGradient></defs>
    <path fill="url(#postal-sky)" d="M0 0h300v200H0z"/><circle cx="150" cy="118" r="34" fill="#fff0c2"/>
    <path d="M0 128c30-22 58-20 84-4s48 12 76-6 62-22 84-6 40 16 56 6v82H0Z" fill="#b8518f"/>
    <path d="M0 152c40-16 70-10 104 2s70 8 104-6 66-8 92 2v50H0Z" fill="#853a7d"/><path d="M0 176c60-14 110-6 160 0s96 4 140-6v30H0Z" fill="#542460"/>
  </svg>`;

export function create({ stage, detail, moment, sound, still, say, act, done }) {
  const place = detail.place || moment.place || '';
  const photo = moment.photos?.[0];
  stage.innerHTML = `
    <div class="postal">
      <div class="postal-card">
        <div class="postal-side postal-front">${photo ? '<img alt="">' : VIEW}<p></p></div>
        <div class="postal-side postal-back">
          <div class="postal-words"></div>
          <div class="postal-post">
            <div class="postal-stamp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg></div>
            <svg class="postal-mark" viewBox="0 0 120 120" aria-hidden="true">
              <defs><path id="postal-ring" d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0"/></defs>
              <circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="33"/>
              <text class="postal-round"><textPath href="#postal-ring" startOffset="25%" text-anchor="middle"></textPath></text>
              <text class="postal-day" x="60" y="58" text-anchor="middle"></text><text class="postal-day" x="60" y="73" text-anchor="middle"></text>
              <path d="M112 40q8-8 16 0t16 0M114 54q8-8 16 0t16 0M114 68q8-8 16 0t16 0M112 82q8-8 16 0t16 0"/>
            </svg>
            <p class="postal-to"></p>
          </div>
        </div>
      </div>
    </div>`;
  const find = (name) => stage.querySelector(`.postal${name}`);
  const card = find('-card');
  const caption = find('-front').querySelector('p');
  if (place) caption.textContent = place;
  else caption.remove();
  if (photo) {
    const picture = find('-front').querySelector('img');
    picture.src = photo.source;
  }
  const said = sayDay(moment.date, moment.loose);
  const pieces = said.split(' de ');
  const days = [...stage.querySelectorAll('.postal-day')];
  days[0].textContent = pieces.length > 1 ? pieces.slice(0, -1).map((word) => word.slice(0, 3)).join(' ') : '';
  days[1].textContent = pieces.at(-1);
  stage.querySelector('textPath').textContent = place.length > 22 ? `${place.slice(0, 21)}…` : place;
  find('-to').textContent = said;
  const words = find('-words');
  const text = paragraphs(detail.text);
  words.append(text);
  const pad = getComputedStyle(words);
  fitText(text, { clientHeight: words.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom), clientWidth: text.clientWidth }, [12, 30]);
  const [front, behind] = [find('-front'), find('-back')];
  behind.inert = true;

  let turn = 0;
  let goal = 0;
  let speed = 0;
  let grip;
  let isRead = false;
  const paint = () => {
    card.style.transform = `rotateY(${turn.toFixed(2)}deg) rotateZ(${(Math.sin((turn * Math.PI) / 180) * 2.4).toFixed(2)}deg)`;
    card.style.setProperty('--edge', Math.abs(Math.sin((turn * Math.PI) / 180)).toFixed(3));
  };
  const loop = createLoop((seconds) => {
    if (grip) return false;
    speed += ((goal - turn) * 70 - speed * 13) * seconds;
    turn += speed * seconds;
    if (Math.abs(goal - turn) < 0.05 && Math.abs(speed) < 0.5) {
      turn = goal;
      speed = 0;
      paint();
      return false;
    }
    paint();
    return true;
  });
  function settle(to) {
    goal = to;
    const isBack = Math.abs(Math.round(goal / 180)) % 2 === 1;
    front.inert = isBack;
    behind.inert = !isBack;
    act(isBack ? 'Ver la foto'.replace('foto', photo ? 'foto' : 'postal') : 'Voltear', flip);
    if (still) {
      turn = goal;
      paint();
    } else loop.start();
    if (isBack && !isRead) {
      isRead = true;
      setTimeout(() => {
        done();
        act('Voltear', flip);
      }, still ? 0 : 700);
    }
  }
  function flip() {
    sound.play('flip', Math.abs(Math.round(goal / 180)) % 2 === 0);
    settle(goal + 180);
  }

  card.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    card.setPointerCapture(event.pointerId);
    grip = { x: event.clientX, from: turn, last: event.clientX, time: event.timeStamp, pace: 0, moved: 0 };
  });
  card.addEventListener('pointermove', (event) => {
    if (!grip) return;
    const way = 200 / card.clientWidth;
    const passed = Math.max(1, event.timeStamp - grip.time);
    grip.pace = grip.pace * 0.6 + (((event.clientX - grip.last) * way) / passed) * 400;
    grip.last = event.clientX;
    grip.time = event.timeStamp;
    grip.moved = Math.max(grip.moved, Math.abs(event.clientX - grip.x));
    turn = grip.from + (event.clientX - grip.x) * way;
    paint();
  });
  const release = () => {
    if (!grip) return;
    const { from, moved, pace } = grip;
    grip = undefined;
    if (moved < 6) {
      turn = from;
      flip();
      return;
    }
    speed = pace * 2.5;
    const base = Math.round(from / 180) * 180;
    const next = clamp(Math.round((turn + pace * 0.35) / 180) * 180, base - 180, base + 180);
    if (next !== goal) sound.play('flip', true);
    settle(next);
  };
  ['pointerup', 'pointercancel'].forEach((name) => card.addEventListener(name, release));

  paint();
  say('Tócala o arrástrala para darle la vuelta');
  act('Voltear', flip);
  return () => loop.stop();
}
