const HALF_DEGREE = Math.PI / 360;
const RANGE = 24 * 2 * HALF_DEGREE;
const LEASH = 32 * 2 * HALF_DEGREE;
const LIMIT = 1.25;
const RECENTER_SECONDS = 7;
const SLOW_ANSWER = 600;
const SILENCE = 2500;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const isPhone = window.matchMedia('(hover: none) and (pointer: coarse)');
const Orientation = window.DeviceOrientationEvent;

const source = (() => {
  try {
    return window.top.document ? window.top : window;
  } catch {
    return window;
  }
})();

const mustAsk = isPhone.matches && !reducedMotion.matches && typeof Orientation?.requestPermission === 'function';
const waiting = new Set();
const moving = new Set();
let answer = mustAsk ? 'prompt' : 'granted';
let isKnown = false;

export function askTilt() {
  if (answer !== 'prompt') return Promise.resolve(answer);
  return Orientation.requestPermission().catch(() => 'prompt').then((given) => {
    isKnown = true;
    if (answer === 'prompt') answer = given;
    if (answer === 'granted') moving.forEach((listen) => listen());
    waiting.forEach((tell) => tell(answer));
    return answer;
  });
}

function awaitMotion(tell) {
  let patience;
  const hear = ({ beta }) => {
    if (beta === null) return;
    clearTimeout(patience);
    source.removeEventListener('deviceorientation', hear);
    tell('granted');
  };
  const giveUp = () => {
    if (document.hidden) patience = setTimeout(giveUp, SILENCE);
    else tell('silent');
  };
  source.addEventListener('deviceorientation', hear);
  patience = setTimeout(giveUp, SILENCE);
}

export function watchTilt(tell) {
  if (!isPhone.matches) return;
  if (!window.isSecureContext) {
    tell('insecure');
    return;
  }
  if (reducedMotion.matches) {
    tell('still');
    return;
  }
  const pass = (given) => {
    tell(given);
    if (given === 'granted') awaitMotion(tell);
  };
  if (!mustAsk || isKnown) {
    pass(answer);
    return;
  }
  waiting.add(pass);
  setTimeout(() => { if (!isKnown) tell('prompt'); }, SLOW_ANSWER);
}

function askOnTap({ target }) {
  if (answer !== 'prompt') window.removeEventListener('click', askOnTap, true);
  else if (!target.closest?.('form, .back-link')) askTilt();
}
if (mustAsk) {
  window.addEventListener('click', askOnTap, true);
  askTilt();
}

function multiply([ax, ay, az, aw], [bx, by, bz, bw]) {
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function toQuaternion({ alpha, beta, gamma }) {
  const [z, x, y] = [alpha ?? 0, beta, gamma].map((angle) => angle * HALF_DEGREE);
  return multiply(
    multiply([0, 0, Math.sin(z), Math.cos(z)], [Math.sin(x), 0, 0, Math.cos(x)]),
    [0, Math.sin(y), 0, Math.cos(y)],
  );
}

function blend(from, to, amount) {
  const side = from.reduce((sum, value, i) => sum + value * to[i], 0) < 0 ? -1 : 1;
  const mixed = from.map((value, i) => value + (to[i] * side - value) * amount);
  const length = Math.hypot(...mixed) || 1;
  return mixed.map((value) => value / length);
}

export function createTilt(onFirst) {
  let rest = null;
  let now = null;
  let listening = false;

  function onOrientation(event) {
    if (event.beta === null || event.gamma === null) return;
    const isFirst = !now;
    now = toQuaternion(event);
    if (isFirst) onFirst?.();
  }

  function listen() {
    source.removeEventListener('deviceorientation', onOrientation);
    source.addEventListener('deviceorientation', onOrientation);
  }

  return {
    start() {
      if (listening || !Orientation || !isPhone.matches) return;
      listening = true;
      moving.add(listen);
      listen();
    },
    stop() {
      listening = false;
      rest = null;
      now = null;
      moving.delete(listen);
      source.removeEventListener('deviceorientation', onOrientation);
    },
    read(seconds) {
      if (!now) return null;
      rest = rest ? blend(rest, now, 1 - Math.exp(-seconds / RECENTER_SECONDS)) : now;
      const [x, y, z, w] = multiply([-rest[0], -rest[1], -rest[2], rest[3]], now);
      const half = Math.hypot(x, y, z);
      const angle = 2 * Math.atan2(half, Math.abs(w));
      if (angle > LEASH) rest = blend(rest, now, 1 - LEASH / angle);

      const gain = half > 1e-5 ? (Math.sign(w) || 1) * (angle / half) : 0;
      const turn = (window.screen.orientation?.angle ?? window.orientation ?? 0) * 2 * HALF_DEGREE;
      const aroundX = (x * Math.cos(turn) - y * Math.sin(turn)) * gain;
      const aroundY = (x * Math.sin(turn) + y * Math.cos(turn)) * gain;

      return [-aroundY, -aroundX].map((value) => Math.min(LIMIT, Math.max(-LIMIT, value / RANGE)));
    },
  };
}
