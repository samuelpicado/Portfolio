import { Quaternion, Vector3 } from '../../assets/librerias/three.module.min.js';

// How the envelope turns. The hand rolls it like a ball, in any direction. Let
// go, it keeps its impulse, slows down, and settles upright on the side that it
// shows: the next step needs the wax in its place.

const SIDES = { seal: new Quaternion(0, 0, 0, 1), address: new Quaternion(0, 1, 0, 0) };
// How it follows the hand, and how it goes back to its place
const HELD = { stiffness: 260, damping: 27 };
const LOOSE = { stiffness: 26, damping: 8.4 };
const FRICTION = 2.2;
// Radians per second: the most it takes from a hand, and when it starts to settle
const FASTEST = 14;
const CALM = 3;

export function createSpin(reducedMotion, first = 'address') {
  // It comes in showing the address, and turns to show the seal.
  const now = SIDES[first].clone();
  const goal = SIDES.seal.clone();
  // Around the axes of the window
  const speed = new Vector3(0, 0.1, 0);
  const step = new Quaternion();
  const axis = new Vector3();
  let side = 'seal';
  // 'held' by the hand, 'free' after it, or on its way to rest on a 'side'
  let state = 'side';

  function rotate(target, x, y, z) {
    const angle = Math.hypot(x, y, z);
    if (angle) target.premultiply(step.setFromAxisAngle(axis.set(x, y, z).divideScalar(angle), angle)).normalize();
    return target;
  }

  // From 1, facing the viewer with the seal, to -1, with the address
  const facing = ({ x, y } = now) => 1 - 2 * (x * x + y * y);

  function settle(name) {
    side = name;
    state = 'side';
    goal.copy(SIDES[name]);
  }

  // The side that it will show in a moment
  function settleNear() {
    const { x, y, z } = speed;
    settle(facing(rotate(now.clone(), x * 0.25, y * 0.25, z * 0.25)) < 0 ? 'address' : 'seal');
  }

  function pullToGoal(seconds) {
    const { stiffness, damping } = state === 'held' ? HELD : LOOSE;
    step.copy(now).invert().premultiply(goal);
    // Half a turn away, both ways are as long: it takes the one it was going.
    const along = step.x * speed.x + step.y * speed.y + step.z * speed.z;
    const back = step.w < -0.1 || (step.w < 0.1 && along < 0) ? -1 : 1;
    const angle = 2 * Math.acos(Math.min(1, step.w * back));
    axis.set(step.x, step.y, step.z);
    const length = axis.length();
    speed.multiplyScalar(1 - damping * seconds);
    if (length > 1e-6) speed.addScaledVector(axis, (back * angle * stiffness * seconds) / length);
  }

  return {
    now,
    get isAway() { return state === 'side' ? side === 'address' : facing() < 0; },
    get isFree() { return state === 'free'; },
    get facing() { return facing(); },

    grab() {
      state = 'held';
      goal.copy(now);
    },

    // What the finger has moved since the last time, right and down
    roll(right, down) {
      rotate(goal, down, right, 0);
    },

    // Whether it still has a good way to go
    release() {
      speed.clampLength(0, FASTEST);
      state = 'free';
      if (reducedMotion.matches || speed.length() < CALM) settleNear();
      return state === 'free' || now.angleTo(goal) > 0.5;
    },

    settle,

    turnOver() {
      speed.y += 0.5;
      settle(this.isAway ? 'seal' : 'address');
    },

    follow(seconds) {
      if (reducedMotion.matches) {
        now.copy(goal);
        speed.set(0, 0, 0);
        return;
      }
      for (let left = seconds; left > 0; left -= 1 / 120) {
        const slice = Math.min(left, 1 / 120);
        if (state === 'free') {
          speed.multiplyScalar(Math.exp(-FRICTION * slice));
          if (speed.length() < CALM) settleNear();
        } else pullToGoal(slice);
        rotate(now, speed.x * slice, speed.y * slice, speed.z * slice);
      }
    },
  };
}
