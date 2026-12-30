import { THREE } from '../base/table-set.js';
import { wrap } from '../base/model-kit.js';

const LEAST = 21;
const REACH = 1.2;
const CENTER = 9;

export function createTouch(stage, hands, { read, heard, onLeave, onMiss }) {
  const [point, tip] = [new THREE.Vector3(), new THREE.Vector3()];
  const [inside, around] = [new THREE.Matrix4(), new THREE.Matrix4()];
  let held;

  const homeOf = (grip) => grip.within ?? read().root;
  function relative(grip) {
    const group = homeOf(grip);
    group.updateWorldMatrix(true, false);
    return around.copy(stage.world.matrixWorld).invert().multiply(group.matrixWorld);
  }
  function placeOf(grip) {
    const matrix = relative(grip);
    point.set(...grip.at).applyMatrix4(matrix);
    tip.set(grip.at[0], grip.at[1] + (grip.lean ?? 0), grip.at[2] + (grip.tall ?? 0)).applyMatrix4(matrix);
    return [point.toArray(), tip.toArray()];
  }
  function nearest({ x, y }) {
    let found;
    let least = 1;
    const list = read().grips();
    list.forEach((grip) => {
      const [low3, high3] = placeOf(grip);
      const [low, high] = [stage.project(...low3), stage.project(...high3)];
      const [ax, ay] = [high.x - low.x, high.y - low.y];
      const length = ax ** 2 + ay ** 2;
      const part = length ? Math.min(1, Math.max(0, ((x - low.x) * ax + (y - low.y) * ay) / length)) : 0;
      const away = Math.hypot(x - low.x - ax * part, y - low.y - ay * part) / Math.max(grip.r * stage.perUnit(...low3) * REACH, LEAST);
      if (away < least) [least, found] = [away, grip];
    });
    return found ?? list.find(({ isEverywhere }) => isEverywhere);
  }
  function whereOf(grip, spot) {
    if (grip.plane) {
      const [axis, value] = grip.plane;
      const { origin, direction } = stage.rayAt(spot.x, spot.y).clone().applyMatrix4(inside.copy(relative(grip)).invert());
      const far = (value - origin[axis]) / direction[axis];
      const at = [origin.x + direction.x * far, origin.y + direction.y * far, origin.z + direction.z * far];
      return axis === 'z' ? [at[0], at[1]] : [at[0], at[2]];
    }
    const [low] = placeOf(grip);
    const middle = stage.project(...low);
    return (middle.y - spot.y) / Math.max(1, (grip.reach ?? grip.r) * stage.perUnit(...low));
  }
  const angleAt = (grip, spot) => {
    const { x, y } = stage.project(...placeOf(grip)[0]);
    const [dx, dy] = [spot.x - x, spot.y - y];
    return Math.hypot(dx, dy) < CENTER ? undefined : Math.atan2(dx, -dy);
  };

  function start(grip, spot) {
    held = { grip, last: spot, angle: grip.spin && angleAt(grip, spot), hasMoved: false };
    grip.press?.();
    grip.take?.(whereOf(grip, spot));
  }
  function drag(spot, { isFar }) {
    if (!held) return;
    const { grip, last } = held;
    if (!isFar && !held.hasMoved) return;
    held.hasMoved = true;
    if (grip.move) grip.move(whereOf(grip, spot));
    if (grip.roll) grip.roll((spot.y - last.y) / Math.max(1, (grip.reach ?? grip.r) * stage.perUnit(...placeOf(grip)[0])));
    if (grip.spin) {
      const angle = angleAt(grip, spot);
      if (angle !== undefined && held.angle !== undefined) grip.spin(wrap(angle - held.angle));
      held.angle = angle;
    }
    held.last = spot;
  }
  function finish(spot, { isFar }, isLost) {
    if (!held) {
      if (!isFar && !isLost) onMiss?.(spot);
      return;
    }
    const { grip } = held;
    held = undefined;
    const isTap = !isFar && !isLost;
    grip.end?.(isTap, whereOf(grip, spot));
    if (isTap) grip.tap?.();
    heard?.();
  }
  const cursorOf = (grip) => (!grip ? '' : grip.roll || grip.spin || grip.move ? 'grab' : 'pointer');

  return {
    find: nearest,
    letGo() {
      const own = held;
      held = undefined;
      own?.grip.end?.(false, 0);
    },
    roam() {
      hands.roam({
        read: () => read().grips().map((grip) => {
          const [[x, y, z], [, , high]] = placeOf(grip);
          return { id: grip.id, x, y, z: (z + high) / 2, r: grip.r, label: grip.label(), grip };
        }),
        over: (spot) => cursorOf(nearest(spot)),
        down(spot) {
          const grip = nearest(spot);
          if (grip) start(grip, spot);
        },
        drag,
        up: finish,
        async key({ grip }) {
          const own = read().grips().find(({ id }) => id === grip.id) ?? grip;
          if (own.tap) await own.tap();
          else if (own.hold) own.hold();
          else if (own.press) await own.press();
          else if (own.key && !own.move) await own.key(own.roll ? [0, -1] : [1, 0]);
          heard?.();
          hands.refresh();
        },
        steer({ id, grip }, way) {
          const own = read().grips().find((some) => some.id === id);
          if (own?.key && (own.move || own.spin || way[1])) {
            Promise.resolve(own.key(way)).then(() => {
              heard?.();
              hands.refresh();
            });
            return id;
          }
          const from = stage.project(...placeOf(grip)[0]);
          let [next, least] = [undefined, Infinity];
          read().grips().forEach((some) => {
            if (some.id === id) return;
            const spot = stage.project(...placeOf(some)[0]);
            const [dx, dy] = [spot.x - from.x, spot.y - from.y];
            const ahead = dx * way[0] + dy * way[1];
            const cost = ahead + Math.abs(dx * way[1] + dy * way[0]) * 2.4;
            if (ahead > 3 && cost < least) [least, next] = [cost, some.id];
          });
          return next;
        },
        cancel() {
          onLeave();
          return true;
        },
      });
    },
  };
}
