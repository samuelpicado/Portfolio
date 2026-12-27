import { clamp, createLoop, paragraphs } from './fit.js';

const ROW = 52;
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function createWheel({ name, values, at, onTick }) {
  const root = document.createElement('div');
  root.className = 'wheel';
  root.tabIndex = 0;
  root.setAttribute('role', 'spinbutton');
  root.setAttribute('aria-label', name);
  root.setAttribute('aria-valuemin', 0);
  root.setAttribute('aria-valuemax', values.length - 1);
  const reel = document.createElement('div');
  reel.className = 'wheel-reel';
  const rows = values.map(({ short }) => {
    const row = document.createElement('span');
    row.textContent = short;
    return row;
  });
  reel.append(...rows);
  root.append(reel);
  const many = values.length;
  const wrap = (value) => ((value % many) + many) % many;
  let spot = at;
  let goal = at;
  let speed = 0;
  let ticked = at;
  let grip;
  let isLocked = false;

  function tell(value) {
    root.setAttribute('aria-valuenow', wrap(value));
    root.setAttribute('aria-valuetext', values[wrap(value)].long);
  }

  function paint() {
    rows.forEach((row, i) => {
      let away = wrap(i - spot);
      if (away > many / 2) away -= many;
      const isNear = Math.abs(away) < 2.6;
      row.style.visibility = isNear ? '' : 'hidden';
      if (!isNear) return;
      row.style.transform = `rotateX(${(-away * 34).toFixed(1)}deg) translateZ(4.4rem)`;
      row.style.opacity = clamp(1.05 - Math.abs(away) * 0.42).toFixed(2);
    });
    const now = Math.round(spot);
    if (now === ticked) return;
    ticked = now;
    if (grip) tell(now);
    onTick();
  }
  const loop = createLoop((seconds) => {
    if (grip) return false;
    speed += ((goal - spot) * 190 - speed * 24) * seconds;
    spot += speed * seconds;
    if (Math.abs(goal - spot) < 0.004 && Math.abs(speed) < 0.05) {
      spot = goal;
      speed = 0;
      paint();
      return false;
    }
    paint();
    return true;
  });
  const go = (to) => {
    if (isLocked) return;
    goal = to;
    tell(to);
    root.classList.remove('is-right');
    loop.start();
  };
  root.addEventListener('pointerdown', (event) => {
    if (isLocked || event.button) return;
    root.setPointerCapture(event.pointerId);
    grip = { y: event.clientY, from: spot, last: event.clientY, time: event.timeStamp, pace: 0, moved: 0 };
  });
  root.addEventListener('pointermove', (event) => {
    if (!grip) return;
    const passed = Math.max(1, event.timeStamp - grip.time);
    grip.pace = grip.pace * 0.6 + ((grip.last - event.clientY) / ROW / passed) * 400;
    grip.last = event.clientY;
    grip.time = event.timeStamp;
    grip.moved = Math.max(grip.moved, Math.abs(event.clientY - grip.y));
    spot = grip.from + (grip.y - event.clientY) / ROW;
    root.classList.remove('is-right');
    paint();
  });
  const release = (event) => {
    if (!grip) return;
    const { moved, pace } = grip;
    grip = undefined;
    if (moved < 6 && event.type === 'pointerup') {
      const area = root.getBoundingClientRect();
      const part = (event.clientY - area.top) / area.height;
      go(Math.round(spot) + (part < 0.36 ? -1 : part > 0.64 ? 1 : 0));
      return;
    }
    go(Math.round(spot + clamp(pace * 0.45, -9, 9)));
  };
  ['pointerup', 'pointercancel'].forEach((kind) => root.addEventListener(kind, release));
  let rolled = 0;
  root.addEventListener('wheel', (event) => {
    event.preventDefault();
    rolled += event.deltaY;
    if (Math.abs(rolled) < 40) return;
    go(goal + Math.sign(rolled));
    rolled = 0;
  }, { passive: false });
  root.addEventListener('keydown', (event) => {
    const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[event.key];
    if (!step) return;
    event.preventDefault();
    go(goal + step);
  });
  tell(at);
  paint();
  return {
    root,
    get value() { return values[wrap(goal)].value; },
    lock() {
      isLocked = true;
      root.tabIndex = -1;
    },
    stop: () => loop.stop(),
  };
}

export function create({ stage, detail, moment, sound, still, say, act, done }) {
  const [year, month, day] = moment.date.split('-').map(Number);
  const newest = Math.max(new Date().getFullYear(), year);
  const oldest = Math.min(newest - 5, year - 1);
  const list = (from, to, short = String, long = String) => Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, short: short(from + i), long: long(from + i) }));
  const away = (value, many, by) => (value - 1 + by) % many;
  stage.innerHTML = `
    <div class="lock">
      <p class="lock-ask"></p>
      <div class="lock-whole">
        <svg class="lock-bow" viewBox="0 0 200 130" aria-hidden="true"><path d="M44 130V70a56 56 0 0 1 112 0v60"/><path d="M44 130V70a56 56 0 0 1 112 0v60"/></svg>
        <div class="lock-body"></div>
      </div>
      <div class="lock-open"><div><div class="lock-text"></div></div></div>
    </div>`;
  const find = (name) => stage.querySelector(`.lock${name}`);
  const [whole, body] = ['', '-body'].map(find);
  if (detail.ask) find('-ask').textContent = detail.ask;
  else find('-ask').remove();
  find('-text').append(paragraphs(detail.text));
  const tick = () => sound.play('pick');
  const parts = [
    { name: 'Día', values: list(1, 31), at: away(day, 31, 13), goal: day },
    { name: 'Mes', values: list(1, 12, (i) => MONTHS[i - 1].slice(0, 3), (i) => MONTHS[i - 1]), at: away(month, 12, 5), goal: month },
    { name: 'Año', values: list(oldest, newest), at: (year - oldest + 2) % (newest - oldest + 1), goal: year },
  ].map((own) => ({ goal: own.goal, wheel: createWheel({ ...own, onTick: tick }) }));
  body.append(...parts.map(({ wheel }) => wheel.root));
  let tries = 0;
  let isOver = false;

  function open() {
    if (isOver) return;
    const right = parts.map(({ wheel, goal }) => wheel.value === goal);
    if (right.every(Boolean)) {
      isOver = true;
      parts.forEach(({ wheel }) => {
        wheel.lock();
        wheel.root.classList.add('is-right');
      });
      whole.dataset.open = '';
      act();
      say();
      sound.play('unseal');
      setTimeout(done, still ? 0 : 1100);
      return;
    }
    tries += 1;
    sound.play('refuse');
    if (tries > 1) parts.forEach(({ wheel }, i) => wheel.root.classList.toggle('is-right', right[i]));
    const count = right.filter(Boolean).length;
    say(tries < 2 ? 'Esa no es. Prueba otra vez' : count ? `${count === 1 ? 'Una rueda ya está' : 'Dos ruedas ya están'} en su sitio` : 'Ninguna rueda está en su sitio todavía');
    if (!still) find('-whole').animate({ transform: ['translateX(0)', 'translateX(-9px)', 'translateX(8px)', 'translateX(-5px)', 'translateX(3px)', 'translateX(0)'] }, { duration: 380, easing: 'ease-out' });
  }
  say('Gira las ruedas hasta el día, el mes y el año de este momento');
  act('Abrir', open);
  return () => parts.forEach(({ wheel }) => wheel.stop());
}
