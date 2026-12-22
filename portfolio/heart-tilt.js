// Turns the way a phone is held into a look direction for the padlock.
//
// The first reading is the resting pose, so it works lying down or standing.
// Orientations are compared as quaternions: near vertical, the raw angles of
// the event jump from one side to the other.

const HALF_DEGREE = Math.PI / 360;
const RANGE = 24 * 2 * HALF_DEGREE;
const LEASH = 32 * 2 * HALF_DEGREE;
const LIMIT = 1.25;
const RECENTER_SECONDS = 7;

const isPhone = window.matchMedia('(hover: none) and (pointer: coarse)');
const Orientation = window.DeviceOrientationEvent;

// Inside the welcome this page is a frame, and frames may get no readings.
const source = (() => {
  try {
    return window.top.document ? window.top : window;
  } catch {
    return window;
  }
})();

// iPhone and iPad only share their motion after asking the person.
export const tiltNeedsPermission = typeof Orientation?.requestPermission === 'function';

export async function requestTilt() {
  try {
    return await Orientation.requestPermission();
  } catch {
    // Not asked from a tap yet
    return 'prompt';
  }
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

export function createTilt() {
  let rest = null;
  let now = null;
  let listening = false;

  function onOrientation(event) {
    // Computers send a single empty reading.
    if (event.beta !== null && event.gamma !== null) now = toQuaternion(event);
  }

  return {
    start() {
      if (listening || !Orientation || !isPhone.matches) return;
      listening = true;
      source.addEventListener('deviceorientation', onOrientation);
    },
    stop() {
      listening = false;
      rest = null;
      now = null;
      source.removeEventListener('deviceorientation', onOrientation);
    },
    // Called on every frame, because a phone left on a table stops sending
    // readings. Returns nothing until the first one arrives.
    read(seconds) {
      if (!now) return null;
      // Whatever pose is held for a while becomes the new resting one.
      rest = rest ? blend(rest, now, 1 - Math.exp(-seconds / RECENTER_SECONDS)) : now;
      const [x, y, z, w] = multiply([-rest[0], -rest[1], -rest[2], rest[3]], now);
      const half = Math.hypot(x, y, z);
      const angle = 2 * Math.atan2(half, Math.abs(w));
      if (angle > LEASH) rest = blend(rest, now, 1 - LEASH / angle);

      const gain = half > 1e-5 ? (Math.sign(w) || 1) * (angle / half) : 0;
      const turn = (window.screen.orientation?.angle ?? window.orientation ?? 0) * 2 * HALF_DEGREE;
      const aroundX = (x * Math.cos(turn) - y * Math.sin(turn)) * gain;
      const aroundY = (x * Math.sin(turn) + y * Math.cos(turn)) * gain;

      // Turning against the phone keeps the padlock still in the room, so
      // moving the screen shows it from the side.
      return [-aroundY, -aroundX].map((value) => Math.min(LIMIT, Math.max(-LIMIT, value / RANGE)));
    },
  };
}
