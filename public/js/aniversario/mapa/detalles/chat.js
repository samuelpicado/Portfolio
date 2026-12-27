import { icon } from './kinds.js';
import { sayDay } from '../map-story.js';

const wait = (time, timers) => new Promise((resolve) => { timers.push([setTimeout(resolve, time), resolve]); });

export function create({ stage, detail, moment, names, me, sound, still, say, act, done }) {
  const other = names[1 - me] ?? '';
  stage.innerHTML = `
    <div class="chat">
      <header class="chat-head"><span class="chat-face" aria-hidden="true"></span><b></b></header>
      <div class="chat-list" tabindex="0" aria-label="Mensajes" aria-live="polite"><p class="chat-day"></p></div>
      <div class="chat-type" aria-hidden="true"><span></span><i>${icon('m4 12 16-7-5 15-3.5-6.2zM11.5 13.8 20 5')}</i></div>
    </div>`;
  const [phone, list, box] = ['.chat', '.chat-list', '.chat-type'].map((name) => stage.querySelector(name));
  const typed = box.firstElementChild;
  stage.querySelector('.chat-face').textContent = other.slice(0, 1);
  stage.querySelector('.chat-head b').textContent = other;
  stage.querySelector('.chat-day').textContent = sayDay(moment.date, moment.loose);
  const timers = [];
  let at = 0;
  let isRunning = false;
  let isOver = false;

  const toEnd = () => list.scrollTo({ top: list.scrollHeight, behavior: still ? 'instant' : 'smooth' });
  function bubble({ who, text }) {
    const own = document.createElement('p');
    own.className = 'chat-line';
    own.dataset.side = who === me ? 'me' : 'other';
    if (at && detail.lines[at - 1].who === who) own.dataset.next = '';
    const name = document.createElement('span');
    name.className = 'unseen';
    name.textContent = `${names[who] ?? ''}: `;
    own.append(name, text);
    return own;
  }

  async function arrive(line) {
    if (still) {
      list.append(bubble(line));
    } else if (line.who === me) {
      const letters = [...line.text];
      const pace = Math.min(34, 1100 / letters.length);
      box.dataset.typing = '';
      for (let i = 1; i <= letters.length && !isOver; i += Math.max(1, Math.round(16 / pace))) {
        typed.textContent = letters.slice(0, i).join('');
        typed.scrollLeft = typed.scrollWidth;
        await wait(Math.max(16, pace), timers);
      }
      if (isOver) return;
      typed.textContent = line.text;
      await wait(180, timers);
      typed.textContent = '';
      delete box.dataset.typing;
      list.append(bubble(line));
      sound.play('press', 0.32);
    } else {
      const dots = document.createElement('p');
      dots.className = 'chat-line chat-dots';
      dots.dataset.side = 'other';
      dots.innerHTML = '<i></i><i></i><i></i>';
      list.append(dots);
      toEnd();
      await wait(480 + Math.min(1100, line.text.length * 16), timers);
      if (isOver) return;
      dots.replaceWith(bubble(line));
      sound.play('pass', (at * 2) % 10, 1.5);
    }
    toEnd();
  }

  function hurry() {
    timers.splice(0).forEach(([timer, resolve]) => {
      clearTimeout(timer);
      resolve();
    });
  }

  async function run() {
    if (isRunning) {
      hurry();
      return;
    }
    isRunning = true;
    say(still ? '' : 'Toca para que lleguen más rápido');
    act(still ? 'Siguiente mensaje' : 'Más rápido', run);
    while (at < detail.lines.length && !isOver) {
      await arrive(detail.lines[at]);
      if (isOver) return;
      at += 1;
      if (still) break;
      if (at < detail.lines.length) await wait(420 + Math.min(1500, detail.lines[at - 1].text.length * 20), timers);
    }
    isRunning = false;
    if (at < detail.lines.length || isOver) return;
    say();
    phone.dataset.over = '';
    done();
  }

  phone.addEventListener('click', () => { if (at < detail.lines.length) run(); });
  say('Toca el chat para leerlo desde el principio');
  act('Empezar', run);
  return () => {
    isOver = true;
    hurry();
  };
}
