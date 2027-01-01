import { clamp } from '../base/model-kit.js';
import { drawHeart, TAU } from '../base/table-set.js';
import { hueOf } from './pool-tools.js';

const EDGE = 0.8;
const make = (tag, className, more = {}) => Object.assign(document.createElement(tag), { className, ...more });

export function ballOf(ball) {
  const some = make('i', `pool-ball${ball > 8 ? ' is-striped' : ''}`);
  some.style.setProperty('--hue', hueOf(ball));
  some.dataset.ball = ball;
  some.append(make('b', '', { textContent: ball }));
  return some;
}

export function createSide({ onSpin, onPull, onRelease, onStart }) {
  const root = make('div', 'pool-side');
  const scope = make('canvas', 'pool-scope', { width: 192, height: 192 });
  scope.setAttribute('aria-hidden', 'true');
  const spinner = make('div', 'pool-spin', { tabIndex: 0 });
  spinner.setAttribute('role', 'slider');
  spinner.setAttribute('aria-label', 'Efecto de la blanca. Con las flechas eliges dónde le pegas; con Inicio vuelves al centro.');
  spinner.append(make('span', 'pool-spin-ball'), make('span', 'pool-spin-dot'));
  const pull = make('div', 'pool-pull', { tabIndex: 0 });
  pull.setAttribute('role', 'slider');
  pull.setAttribute('aria-label', 'Fuerza. Baja el corazón y suéltalo para tirar.');
  pull.setAttribute('aria-orientation', 'vertical');
  [['aria-valuemin', 0], ['aria-valuemax', 100]].forEach(([name, value]) => pull.setAttribute(name, value));
  const knob = make('span', 'pool-knob');
  knob.innerHTML = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg>';
  const tube = make('span', 'pool-tube');
  tube.append(make('span', 'pool-fill'));
  pull.append(tube, knob);
  root.append(scope, spinner, pull);

  let spin = [0, 0];
  let power = 0;
  let isOn = false;
  const showSpin = () => {
    spinner.style.setProperty('--sx', spin[0].toFixed(3));
    spinner.style.setProperty('--sy', (-spin[1]).toFixed(3));
    const words = [spin[1] > 0.12 ? 'arriba' : spin[1] < -0.12 ? 'abajo' : '', spin[0] > 0.12 ? 'a la derecha' : spin[0] < -0.12 ? 'a la izquierda' : ''].filter(Boolean).join(' y ');
    spinner.setAttribute('aria-valuetext', words || 'al centro');
    spinner.setAttribute('aria-valuenow', Math.round(Math.hypot(...spin) * 100));
  };
  const showPower = () => {
    pull.style.setProperty('--power', power.toFixed(3));
    pull.setAttribute('aria-valuenow', Math.round(power * 100));
  };
  function setSpin(x, y, isLoud = true) {
    const long = Math.hypot(x, y);
    const part = long > 1 ? 1 / long : long < 0.09 ? 0 : 1;
    spin = [Math.round(x * part * 100) / 100, Math.round(y * part * 100) / 100];
    showSpin();
    if (isLoud) onSpin(...spin);
  }

  function hold(place, { down, move, up }) {
    let id;
    place.addEventListener('pointerdown', (event) => {
      if (!isOn || event.button || !event.isPrimary) return;
      event.preventDefault();
      id = event.pointerId;
      try { place.setPointerCapture(id); } catch {}
      place.toggleAttribute('data-held', true);
      down(event);
    });
    place.addEventListener('pointermove', (event) => { if (event.pointerId === id) move(event); });
    const end = (event) => {
      if (event.pointerId !== id) return;
      id = undefined;
      place.removeAttribute('data-held');
      up(event.type === 'pointercancel');
    };
    place.addEventListener('pointerup', end);
    place.addEventListener('pointercancel', end);
  }
  let center;
  const spinAt = (event) => {
    const [x, y] = [(event.clientX - center.x) / (center.r * EDGE), -(event.clientY - center.y) / (center.r * EDGE)];
    setSpin(x, y);
  };
  hold(spinner, {
    down(event) {
      const { left, top, width, height } = spinner.getBoundingClientRect();
      const isTouch = event.pointerType !== 'mouse';
      const grown = isTouch ? 2.4 : 1.35;
      spinner.style.setProperty('--grown', grown);
      center = { x: left + width / 2, y: top + height / 2, r: (width / 2) * grown };
      if (isTouch) {
        const [ox, oy, was] = [event.clientX, event.clientY, [...spin]];
        center = { ...center, x: ox - was[0] * center.r * EDGE, y: oy + was[1] * center.r * EDGE };
      } else spinAt(event);
    },
    move: spinAt,
    up() {},
  });
  let from;
  hold(pull, {
    down(event) {
      from = { y: event.clientY, long: tube.getBoundingClientRect().height - knob.offsetHeight };
      onStart();
    },
    move(event) {
      power = clamp((event.clientY - from.y) / Math.max(80, from.long * 0.94));
      showPower();
      onPull(power);
    },
    up(isLost) {
      const sent = isLost ? 0 : power;
      power = 0;
      showPower();
      onRelease(sent);
    },
  });
  spinner.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2], Home: [-spin[0], -spin[1]] }[event.key];
    if (!way || !isOn) return;
    event.preventDefault();
    const next = [spin[0] + way[0], spin[1] + way[1]].map((value) => (Math.abs(value) < 0.1 ? 0 : value));
    setSpin(...next);
  });
  pull.addEventListener('keydown', (event) => {
    if (!isOn) return;
    const step = { ArrowDown: 0.05, ArrowUp: -0.05, PageDown: 0.2, PageUp: -0.2 }[event.key];
    if (step) {
      event.preventDefault();
      power = clamp(power + step);
      showPower();
      onStart();
      onPull(power);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const sent = power;
      power = 0;
      showPower();
      onRelease(sent);
    }
  });
  showSpin();
  showPower();

  const brush = scope.getContext('2d', { willReadFrequently: true });
  function drawBall(x, y, r, ball) {
    const hue = hueOf(ball);
    brush.save();
    brush.beginPath();
    brush.arc(x, y, r, 0, TAU);
    brush.clip();
    brush.fillStyle = ball > 8 || !ball ? '#fffaf0' : hue;
    brush.fillRect(x - r, y - r, r * 2, r * 2);
    if (ball > 8) {
      brush.fillStyle = hue;
      brush.fillRect(x - r, y - r * 0.6, r * 2, r * 1.2);
    }
    if (ball) {
      brush.fillStyle = '#fffaf0';
      brush.beginPath();
      brush.arc(x, y, r * 0.44, 0, TAU);
      brush.fill();
      brush.fillStyle = '#1c1420';
      brush.font = `${(r * 0.56).toFixed(0)}px "Archivo Black", sans-serif`;
      brush.textAlign = 'center';
      brush.textBaseline = 'middle';
      brush.fillText(ball, x, y + r * 0.04);
    } else drawHeart(brush, x, y, r * 0.7, '#ff3f97');
    const glow = brush.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
    [[0, 'rgba(255, 255, 255, .7)'], [0.3, 'rgba(255, 255, 255, .1)'], [0.7, 'rgba(50, 10, 40, 0)'], [1, 'rgba(50, 10, 40, .38)']].forEach(([stop, color]) => glow.addColorStop(stop, color));
    brush.fillStyle = glow;
    brush.fillRect(x - r, y - r, r * 2, r * 2);
    brush.restore();
  }
  return {
    root,
    get spin() { return spin; },
    setSpin: (x, y) => setSpin(x, y, false),
    setPower(value) {
      power = value;
      showPower();
    },
    toggle(value) {
      isOn = value;
      root.toggleAttribute('data-off', !value);
      [spinner, pull].forEach((some) => {
        some.tabIndex = value ? 0 : -1;
        some.setAttribute('aria-disabled', String(!value));
      });
    },
    look(sight) {
      scope.toggleAttribute('data-empty', !sight);
      if (!sight) return;
      const { ball, way, isWrong } = sight;
      brush.clearRect(0, 0, 192, 192);
      brush.save();
      brush.translate(96, 96);
      const r = 37;
      const [x, y] = way;
      brush.strokeStyle = 'rgba(255, 255, 255, .9)';
      brush.lineWidth = 4;
      brush.setLineDash([9, 8]);
      brush.beginPath();
      brush.moveTo(x * r, y * r);
      brush.lineTo(x * 96, y * 96);
      brush.stroke();
      brush.setLineDash([]);
      drawBall(x * r, y * r, r, ball);
      drawBall(-x * r, -y * r, r, 0);
      if (isWrong) {
        brush.strokeStyle = '#ff2f4f';
        brush.lineWidth = 9;
        brush.beginPath();
        brush.arc(0, 0, 90, 0, TAU);
        brush.stroke();
      }
      brush.restore();
    },
  };
}

export function createTray() {
  const root = make('div', 'pool-tray');
  let known = '';
  return {
    root,
    sink(ball) {
      const some = root.querySelector(`[data-ball="${ball}"]:not([data-in])`);
      if (!some) return;
      known = '';
      some.toggleAttribute('data-in', true);
      some.classList.add('is-fresh');
    },
    set({ rows, side, isOver }) {
      const key = JSON.stringify([rows, side, isOver]);
      if (key === known) return;
      known = key;
      root.replaceChildren(...rows.map(({ name, balls, words, kind }, i) => {
        const row = make('div', `pool-row is-${kind}`);
        row.toggleAttribute('data-now', i === side);
        row.setAttribute('role', 'img');
        row.setAttribute('aria-label', `${name}: ${words}.`);
        const list = make('span', 'pool-balls');
        list.append(...balls.map(({ ball, isIn }) => {
          const some = ballOf(ball);
          some.toggleAttribute('data-in', isIn);
          return some;
        }));
        row.append(make('span', 'pool-name', { textContent: name }), list);
        return row;
      }));
    },
  };
}
