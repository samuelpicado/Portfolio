import {
  box, chaos, cone, drum, HALF, hoop, orb, spun, tint, tubeOf, web,
} from '../base/model-parts.js';
import {
  BRASS, brass, heartOf, IRON, pick, round, shiny, stone, wood,
} from '../base/model-trinkets.js';
import { TAU, THREE } from '../base/table-set.js';
import { bricks, upright } from './golf-props.js';
import { BALL } from './golf-ground.js';
import { daisy, tulip } from './golf-garden.js';

const REDS = ['#b5533a', '#c4654a', '#a34630', '#bd5c41', '#cb7355'];
const iron = { bin: 'metal', grain: 'brushed' };

function archedWall(wide, tall, half, spring) {
  const shape = new THREE.Shape();
  shape.moveTo(-wide / 2, 0);
  shape.lineTo(-half, 0);
  shape.lineTo(-half, spring);
  shape.absarc(0, spring, half, Math.PI, 0, true);
  shape.lineTo(half, 0);
  shape.lineTo(wide / 2, 0);
  shape.lineTo(wide / 2, tall);
  shape.lineTo(-wide / 2, tall);
  shape.closePath();
  return shape;
}

const RIDES = {
  mill({ kit, root, updates }, mover) {
    const [x, y] = mover.at;
    const { hub, long, wide } = mover;
    const [wall, deep, tall] = [1.76, 0.86, 0.44];
    const middle = y + 0.17 + deep / 2;
    const [low, top] = [tall, 1.3];
    const reachAt = (z) => 0.4 - ((z - low) / (top - low)) * 0.1;
    kit.part(root, (put) => {
      put(upright(archedWall(wall - 0.03, tall, 0.21, 0.17), deep - 0.03, 0.01), '#d9ccb6', [x, middle, 0], { turn: [HALF, 0, 0], ...stone });
      const some = chaos(3);
      [-1, 1].forEach((face) => {
        for (let k = 0; k < 6; k += 1) {
          [-1, 1].forEach((side) => {
            const z = 0.036 + k * 0.071;
            const inner = z < 0.17 ? 0.29 : 0.29 * Math.sqrt(Math.max(0, 1 - ((z - 0.17) / 0.3) ** 2));
            const room = wall / 2 - inner;
            const count = Math.max(1, Math.round(room / 0.17));
            const own = room / count;
            for (let i = 0; i < count; i += 1) put(box(Number((own - 0.012).toFixed(3)), 0.03, 0.06, 0.006, 0.006), pick(REDS, Math.floor(some(0, 5))), [x + side * (inner + (i + 0.5) * own), middle + face * (deep / 2 - 0.008), z], { grain: 'brick' });
          });
        }
        for (let i = 0; i < 11; i += 1) {
          const angle = Math.PI * ((i + 0.5) / 11);
          put(box(0.052, 0.036, 0.078, 0.006, 0.006), i === 5 ? '#fff4e2' : '#e6dac5', [x + Math.cos(angle) * 0.25, middle + face * (deep / 2 - 0.004), 0.17 + Math.sin(angle) * 0.25], { turn: [0, HALF - angle, 0], ...stone });
        }
        [-1, 1].forEach((side) => put(box(0.052, 0.036, 0.165, 0.006, 0.006), '#e6dac5', [x + side * 0.25, middle + face * (deep / 2 - 0.004), 0.084], stone));
      });
      put(box(wall + 0.05, deep + 0.05, 0.05, 0.02, 0.014), '#e6dac5', [x, middle, tall + 0.012], stone);
      put(box(wall - 0.12, deep - 0.12, 0.03, 0.02, 0.01), '#66a94a', [x, middle, tall + 0.034], { grain: 'felt' });
      [[-0.72, -0.26], [-0.6, -0.31], [-0.74, -0.08], [0.72, -0.26], [0.6, -0.31], [0.75, -0.08], [-0.72, 0.28], [0.72, 0.28]].forEach(([dx, dy], i) => tulip(put, [x + dx, middle + dy, tall + 0.04], i, pick(['#ff5f9c', '#ffd23f', '#ffffff', '#ff8a5b'], i), 0.09));
      for (let i = 0; i < 18; i += 1) daisy(put, [x + (i % 2 ? 1 : -1) * some(0.5, 0.8), middle + some(-0.3, 0.3), tall + 0.045], i, { size: 0.03, tall: 0.03 });
      put(web('golf tower', [40, 8], (u, v) => {
        const angle = u * TAU;
        const z = low + 0.03 + v * (top - low - 0.03);
        return [Math.cos(angle) * reachAt(z), Math.sin(angle) * reachAt(z), z];
      }, { isRound: true }), '#fff3e0', [x, middle, 0], { grain: 'linen' });
      put(hoop(reachAt(low) + 0.004, 0.028, 40), '#a4552f', [x, middle, low + 0.05], wood);
      put(hoop(reachAt(0.88) + 0.002, 0.016, 40), '#a4552f', [x, middle, 0.88], wood);
      round(8, (angle) => put(tubeOf([[x + Math.cos(angle) * (reachAt(low) + 0.004), middle + Math.sin(angle) * (reachAt(low) + 0.004), low + 0.04], [x + Math.cos(angle) * (reachAt(top) + 0.004), middle + Math.sin(angle) * (reachAt(top) + 0.004), top]], 0.014, { sides: 5, steps: 2 }), '#a4552f', [0, 0, 0], wood), 0.39);
      put(web('golf mill roof', [40, 9], (u, v) => {
        const angle = u * TAU;
        const reach = (0.42 * (1 - v) ** 0.86) * (1 + 0.012 * Math.cos(angle * 20) * (1 - v));
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, v * 0.42];
      }, { isRound: true, tone: (u, v) => { const edge = (v * 9) % 1 < 0.3 ? 0.8 : 1; return [edge, edge, edge]; } }), '#cf4a55', [x, middle, top - 0.02], { grain: 'brick' });
      put(hoop(0.41, 0.022, 40), '#f7e5cf', [x, middle, top - 0.014], wood);
      put(orb(0.036, 14), BRASS, [x, middle, top + 0.42], brass);
      const front = (z) => middle - reachAt(z);
      put(box(0.15, 0.03, 0.17, 0.02, 0.006), '#a4552f', [x - 0.0, front(0.69) + 0.004, 0.69], wood);
      put(box(0.115, 0.036, 0.135, 0.014, 0.004), '#9fd4e6', [x, front(0.69) + 0.002, 0.69], shiny);
      put(box(0.008, 0.042, 0.136, 0.001, 0.001), '#a4552f', [x, front(0.69), 0.69]);
      put(box(0.116, 0.042, 0.008, 0.001, 0.001), '#a4552f', [x, front(0.69), 0.69]);
      put(drum(0.03, 0.03, front(hub) - y + 0.03, 14, 0.004), '#8a5232', [x, (front(hub) + y) / 2 + 0.01, hub], { turn: [HALF, 0, 0], ...wood });
    });
    const sails = kit.group(root, { at: [x, y, hub] });
    kit.part(sails, (put) => {
      put(drum(0.085, 0.085, 0.07, 24, 0.012), '#8a5232', [0, 0, 0], { turn: [HALF, 0, 0], ...wood });
      put(orb(0.052, 16), BRASS, [0, -0.04, 0], { size: [1, 0.7, 1], ...brass });
      for (let i = 0; i < 4; i += 1) {
        const lean = (i * Math.PI) / 2;
        const turn = [0, -lean, 0];
        const at = (along, side, out = 0) => [Math.cos(lean) * along - Math.sin(lean) * side, out, Math.sin(lean) * along + Math.cos(lean) * side];
        put(box(long, 0.034, 0.04, 0.006, 0.007), '#8a5232', at(long / 2, 0), { turn, ...wood });
        put(box(long * 0.76, 0.006, wide * 2 - 0.016, 0.004, 0.002), i % 2 ? '#fff6ea' : '#ff9cc2', at(long * 0.615, 0, 0.012), { turn, grain: 'linen' });
        [-1, 1].forEach((side) => put(box(long * 0.77, 0.022, 0.018, 0.004, 0.004), '#a4693f', at(long * 0.615, side * (wide - 0.009)), { turn, ...wood }));
        for (let k = 0; k <= 6; k += 1) put(box(0.016, 0.022, wide * 2, 0.004, 0.004), '#a4693f', at(long * (0.235 + k * 0.1265), 0), { turn, ...wood });
      }
    });
    updates.push((time) => { sails.rotation.y = -mover.angleAt(time); });
  },
  spinner({ kit, root, updates }, mover) {
    const [x, y] = mover.at;
    const { long, thick, core } = mover;
    kit.part(root, (put) => {
      put(drum(1.24, 1.24, 0.004, 72, 0.001), '#f3d9b8', [x, y, 0.002], { grain: 'felt' });
      put(drum(1.17, 1.17, 0.004, 72, 0.001), '#5cae5a', [x, y, 0.0045], { grain: 'felt' });
      round(12, (angle) => put(heartOf(0.13, 0.002, 0.0008), '#ffc4da', [x + Math.cos(angle) * 1.02, y + Math.sin(angle) * 1.02, 0.0075], { turn: [0, 0, angle - HALF] }));
    });
    const ride = kit.group(root, { at: [x, y, 0] });
    kit.part(ride, (put) => {
      put(spun('golf wheel base', [[0, 0], [core, 0], [core, 0.12], [core * 0.94, 0.15], [0, 0.15]], 44, 0.01), '#fff1e4', [0, 0, 0.004], shiny);
      put(hoop(core, 0.012, 44), BRASS, [0, 0, 0.125], brass);
      round(10, (angle, i) => put(orb(0.018, 10), i % 2 ? '#ff4f93' : '#ffd23f', [Math.cos(angle) * core * 0.985, Math.sin(angle) * core * 0.985, 0.07], shiny));
      put(drum(0.05, 0.05, 0.42, 18, 0.004), '#ff4f93', [0, 0, 0.36], shiny);
      for (let i = 0; i < 7; i += 1) put(hoop(0.05, 0.008, 18), '#fff6ee', [0, 0, 0.2 + i * 0.05], { turn: [0.3, 0, i * 0.8], ...shiny });
      put(web('golf canopy', [48, 6], (u, v) => {
        const angle = u * TAU;
        const drop = v > 0.86 ? 0.03 * (0.5 + 0.5 * Math.cos(angle * 12)) : 0;
        const reach = v > 0.86 ? 0.35 : 0.35 * (v / 0.86);
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.17 * (1 - Math.min(1, v / 0.86)) ** 0.8 - (v > 0.86 ? 0.03 : 0) - drop];
      }, { isRound: true, tone: (u) => (Math.floor(u * 12) % 2 ? [1, 1, 1] : [0.94, 0.12, 0.34]) }), '#fffaf4', [0, 0, 0.57]);
      put(orb(0.03, 14), BRASS, [0, 0, 0.76], brass);
      put(heartOf(0.1, 0.024, 0.008), '#ff4f93', [0, 0, 0.83], { turn: [HALF, 0, 0], ...shiny });
      [0, Math.PI].forEach((lean) => {
        for (let i = 0; i < 9; i += 1) {
          const from = core - 0.02;
          const own = (long - from) / 9;
          put(drum(thick * 0.96, thick * 0.96, Number(own.toFixed(4)), 20, 0.003), i % 2 ? '#ff4f93' : '#fff6ee', [Math.cos(lean) * (from + (i + 0.5) * own), 0, BALL], { turn: [0, HALF, 0], ...shiny });
        }
        put(orb(thick, 18), '#ffd23f', [Math.cos(lean) * long, 0, BALL], shiny);
        put(drum(0.009, 0.009, 0.2, 9, 0.002), BRASS, [Math.cos(lean) * (long - 0.12), 0, BALL + 0.14], brass);
        put(heartOf(0.12, 0.022, 0.008), '#ff86b8', [Math.cos(lean) * (long - 0.12), 0, BALL + 0.28], { turn: [HALF, 0, 0], ...shiny });
      });
    });
    updates.push((time) => { ride.rotation.z = mover.angleAt(time); });
  },
  train({ kit, root, updates, ground }, mover) {
    const { y, reach, long, wide } = mover;
    const side = Math.max(...ground.lane.spots.map(({ x }) => x));
    const end = reach + long / 2 + 0.1;
    kit.part(root, (put) => {
      const ties = Math.round((end * 2) / 0.13);
      for (let i = 0; i <= ties; i += 1) {
        const x = -end + (i / ties) * end * 2;
        put(box(0.055, 0.36, 0.012, 0.008, 0.003), pick(['#8a5a38', '#7b4e30', '#966341'], i), [x, y, Math.abs(x) < side + 0.1 ? -0.0025 : -0.002], wood);
      }
      [-1, 1].forEach((way) => put(box(end * 2, 0.02, 0.012, 0.004, 0.003), '#b9b4bd', [0, y + way * 0.105, 0.001], iron));
      [-1, 1].forEach((way) => {
        put(box(0.1, 0.4, 0.14, 0.016, 0.012), '#a4552f', [way * end, y, 0.05], wood);
        [-0.1, 0.1].forEach((dy) => put(drum(0.032, 0.032, 0.05, 16, 0.006), IRON, [way * (end - 0.07), y + dy, 0.075], { turn: [0, HALF, 0], ...iron }));
        put(box(0.02, 0.3, 0.05, 0.006, 0.004), '#e8443f', [way * (end - 0.055), y, 0.03], shiny);
        [-1, 1].forEach((up) => {
          const at = [way * (side + 0.06), y + up * 0.27];
          put(box(0.13, 0.09, 0.2, 0.014, 0.01), '#d8d0c2', [...at, 0.06], stone);
          put(box(0.15, 0.11, 0.026, 0.014, 0.008), '#eee6d8', [...at, 0.17], stone);
          put(orb(0.032, 14), up > 0 ? '#ffd23f' : '#ff5a5a', [...at, 0.205], shiny);
        });
      });
    });
    const gates = [-1, 1].flatMap((way) => [-1, 1].map((up) => {
      const hinge = kit.group(root, { at: [way * (side + 0.022), y + up * 0.215, 0] });
      kit.part(hinge, (put) => {
        put(drum(0.016, 0.016, 0.13, 12, 0.003), IRON, [0, 0, 0.07], iron);
        for (let i = 0; i < 4; i += 1) put(box(0.024, 0.05, 0.062, 0.004, 0.004), i % 2 ? '#e8443f' : '#fffaf2', [0, -up * (0.034 + i * 0.05), 0.075], shiny);
      });
      return { hinge, way, up };
    }));
    const cars = kit.group(root, { at: [0, y, 0] });
    kit.part(cars, (put) => {
      const [half, nose] = [long / 2, wide + 0.05];
      const plate = (from, to, isNose, color) => {
        const shape = new THREE.Shape();
        const line = isNose === 0 ? [[from, -wide], [to, -wide], [to, wide], [from, wide]] : isNose > 0 ? [[from, -wide], [to - nose, -wide], [to, 0], [to - nose, wide], [from, wide]] : [[from + nose, -wide], [to, -wide], [to, wide], [from + nose, wide], [from, 0]];
        line.forEach(([a, b], i) => shape[i ? 'lineTo' : 'moveTo'](a, b));
        shape.closePath();
        put(upright(shape, 0.07, 0.012), color, [0, 0, 0.072], shiny);
        return shape;
      };
      const wheels = (list) => list.forEach((x) => [-1, 1].forEach((way) => {
        put(drum(0.042, 0.042, 0.026, 18, 0.005), '#3a2f3a', [x, way * 0.112, 0.05], { turn: [HALF, 0, 0], ...shiny });
        put(drum(0.018, 0.018, 0.034, 10, 0.003), BRASS, [x, way * 0.113, 0.05], { turn: [HALF, 0, 0], ...brass });
      }));
      plate(0.16, half, 1, '#d5304a');
      plate(-0.24, 0.12, 0, '#2f8f86');
      plate(-half, -0.28, -1, '#e0a02e');
      [[0.12, 0.16], [-0.28, -0.24]].forEach(([a, b]) => put(box(b - a + 0.05, 0.03, 0.03, 0.006, 0.005), IRON, [(a + b) / 2, 0, 0.06], iron));
      wheels([0.24, 0.35, 0.44, -0.17, 0.05, -0.36, -0.46]);
      put(drum(0.088, 0.088, 0.26, 26, 0.012), '#e23b56', [0.41, 0, 0.195], { turn: [0, HALF, 0], ...shiny });
      [0.32, 0.42, 0.52].forEach((x) => put(hoop(0.089, 0.008, 26), BRASS, [x, 0, 0.195], { turn: [0, HALF, 0], ...brass }));
      put(drum(0.075, 0.075, 0.02, 24, 0.005), '#3a2f3a', [0.545, 0, 0.195], { turn: [0, HALF, 0], ...shiny });
      put(orb(0.03, 14), '#fff3b8', [0.56, 0, 0.215], shiny);
      put(spun('golf chimney', [[0, 0], [0.028, 0], [0.028, 0.09], [0.048, 0.13], [0.05, 0.145], [0.036, 0.145], [0.03, 0.12], [0, 0.12]], 20, 0.004), '#3a2f3a', [0.48, 0, 0.26], shiny);
      put(orb(0.034, 14), BRASS, [0.37, 0, 0.285], brass);
      put(box(0.16, 0.25, 0.2, 0.02, 0.012), '#d5304a', [0.245, 0, 0.205], shiny);
      [-1, 1].forEach((way) => put(box(0.09, 0.012, 0.075, 0.012, 0.004), '#bfe6f2', [0.245, way * 0.124, 0.245], shiny));
      put(box(0.21, 0.31, 0.026, 0.03, 0.01), '#fff1df', [0.245, 0, 0.318], shiny);
      put(heartOf(0.09, 0.014, 0.004), '#d5304a', [0.245, 0, 0.336], { turn: [0, 0, -HALF], ...shiny });
      const tub = (from, to, color, isNose) => {
        const middle = (from + to) / 2;
        put(box(to - from - 0.02, 0.26, 0.1, 0.02, 0.012), color, [middle, 0, 0.15], shiny);
        put(box(to - from + 0.004, 0.284, 0.02, 0.02, 0.008), '#fff1df', [middle, 0, 0.2], shiny);
        put(box(to - from - 0.05, 0.22, 0.016, 0.014, 0.004), isNose ? '#7a4a2c' : '#5c3d2a', [middle, 0, 0.204], { grain: 'crumb' });
      };
      tub(-0.235, 0.115, '#38a69b');
      tub(-half + 0.13, -0.285, '#efb23e', true);
      for (let i = 0; i < 12; i += 1) daisy(put, [-0.2 + (i % 6) * 0.055, (Math.floor(i / 6) - 0.5) * 0.12, 0.205], i, { color: pick(['#ff5f9c', '#ffffff', '#ffd23f'], i), size: 0.042, tall: 0.045 });
      [[-0.45, -0.05, '#ff6fa6', 0.1], [-0.36, 0.04, '#8a6bd8', 0.12], [-0.47, 0.06, '#58b7d8', 0.075]].forEach(([x, dy, color, size], i) => {
        const tall = size * 0.8;
        put(box(size, size, Number(tall.toFixed(3)), 0.01, 0.006), color, [x, dy, 0.21 + tall / 2], { turn: [0, 0, i * 0.4], ...shiny });
        [0, HALF].forEach((lean) => put(box(size + 0.003, 0.016, Number((tall + 0.003).toFixed(4)), 0.002, 0.002), '#fff6e6', [x, dy, 0.21 + tall / 2], { turn: [0, 0, i * 0.4 + lean] }));
      });
    });
    updates.push((time) => {
      const { x } = mover.placeAt(time);
      cars.position.x = x;
      gates.forEach(({ hinge, way, up }) => {
        const gap = Math.max(0, way > 0 ? side + 0.02 - (x + long / 2) : x - long / 2 + side + 0.02, way > 0 ? x - long / 2 - side - 0.24 : -side - 0.24 - (x + long / 2));
        const open = Math.min(1, Math.max(0, (0.24 - gap) / 0.18));
        hinge.rotation.z = way * up * -1.5 * open * open * (3 - 2 * open);
      });
    });
    return { smoke: () => [cars.position.x + 0.48, y, 0.42] };
  },
};

function track(kit, root, rail) {
  const { spots } = rail;
  const spine = spots.map(([x, y, z], i) => {
    const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]];
    const way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = new THREE.Vector3(0, 1, 0);
    side.addScaledVector(way, -side.dot(way)).normalize();
    return { at: new THREE.Vector3(x, y, z), side, up: new THREE.Vector3().crossVectors(way, side).normalize() };
  });
  const line = (across, high) => spine.map(({ at, side, up }) => at.clone().addScaledVector(side, across).addScaledVector(up, high).toArray());
  kit.part(root, (put) => {
    [-0.062, 0.062].forEach((across) => put(tubeOf(line(across, -0.012), 0.0125, { sides: 8, steps: 130 }), '#ff4f93', [0, 0, 0], shiny));
    [-0.098, 0.098].forEach((across) => put(tubeOf(line(across, 0.05), 0.0095, { sides: 7, steps: 130 }), '#fff3f6', [0, 0, 0], shiny));
    for (let length = 0.05; length < rail.long; length += 0.105) {
      const i = Math.min(spine.length - 1, Math.round((length / rail.long) * (spine.length - 1)));
      const { at, side, up } = spine[i];
      const spot = (across, high) => at.clone().addScaledVector(side, across).addScaledVector(up, high).toArray();
      put(tubeOf([spot(-0.098, 0.05), spot(-0.09, -0.012), spot(0, -0.03), spot(0.09, -0.012), spot(0.098, 0.05)], 0.0085, { sides: 6, steps: 12 }), '#fff3f6', [0, 0, 0], shiny);
    }
    const [cx, cy, radius] = [(spots[0][0] + spots.at(-1)[0]) / 2, (spots[0][1] + spots.at(-1)[1]) / 2, Math.max(...spots.map(([, , z]) => z)) / 2];
    [-1, 1].forEach((side) => {
      const y = cy + side * 0.3;
      put(tubeOf([[cx - 0.34, y, 0], [cx - 0.12, y - side * 0.03, radius * 1.4], [cx, y - side * 0.07, radius * 2 + 0.05], [cx + 0.12, y - side * 0.03, radius * 1.4], [cx + 0.34, y, 0]], 0.02, { sides: 9, steps: 30 }), '#fff3f6', [0, 0, 0], shiny);
      [-0.34, 0.34].forEach((dx) => put(drum(0.046, 0.04, 0.03, 18, 0.006), '#ff4f93', [cx + dx, y, 0.125], shiny));
    });
    put(tubeOf([[cx, cy - 0.23, radius * 2 + 0.05], [cx, cy + 0.23, radius * 2 + 0.05]], 0.018, { sides: 9, steps: 3 }), '#fff3f6', [0, 0, 0], shiny);
    put(heartOf(0.2, 0.05, 0.016), '#ff4f93', [cx, cy, radius * 2 + 0.17], { turn: [HALF, 0, 0], ...shiny });
  });
}

const PIPES = { rose: ['#f0437f', '#ffb3cc'], sun: ['#f5b52a', '#ffe49a'], sky: ['#35a6d6', '#b4e4f6'] };
function pipe(kit, root, rail, coat) {
  const [color, light] = PIPES[coat];
  const { spots } = rail;
  const lift = 0.095;
  const [first, last] = [spots[0], spots.at(-1)];
  kit.part(root, (put) => {
    const line = [[first[0], first[1] - 0.05, lift], ...spots.slice(1, -1).map(([x, y, z]) => [x, y, z + lift]), [last[0], last[1] + 0.05, lift]];
    put(tubeOf(line, 0.112, { sides: 20, steps: 72, isOpen: true }), color, [0, 0, 0], shiny);
    [[first, -1], [last, 1]].forEach(([[x, y], way]) => {
      put(web('golf pipe lip', [32, 9], (u, v) => {
        const angle = u * TAU;
        const [reach, out] = [[0.108, 0], [0.128, 0], [0.142, 0.012], [0.144, 0.034], [0.144, 0.066], [0.138, 0.084], [0.12, 0.088], [0.106, 0.078], [0.1, 0.05], [0.1, -0.1]][Math.round(v * 9)];
        return [Math.cos(angle) * reach, Math.sin(angle) * reach, out];
      }, { isRound: true }), light, [x, y + way * 0.012, lift], { turn: [way > 0 ? -HALF : HALF, 0, 0], ...shiny });
      put(drum(0.1, 0.1, 0.004, 28, 0.001), '#2a1420', [x, y - way * 0.085, lift], { turn: [HALF, 0, 0] });
    });
    const high = spots.reduce((top, spot, i) => (spot[2] > spots[top][2] ? i : top), 0);
    [high - 4, high, high + 4].forEach((i) => {
      const [a, b] = [spots[i - 1], spots[i + 1]];
      const way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const { x, y, z } = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way));
      put(hoop(0.112, 0.013, 30), light, [spots[i][0], spots[i][1], spots[i][2] + lift], { turn: [x, y, z], ...shiny });
    });
    if (spots[high][2] > 0.3) {
      const [x, y, z] = spots[high];
      put(drum(0.022, 0.022, Number((z - 0.17).toFixed(3)), 14, 0.004), '#e9e2da', [x, y, 0.17 + (z - 0.17) / 2], iron);
      put(drum(0.06, 0.05, 0.03, 20, 0.006), '#e9e2da', [x, y, 0.195], iron);
    }
  });
}

export function rideOf(ctx, mover) {
  return RIDES[mover.kind](ctx, mover);
}
export function railOf({ kit, root }, rail, { coat }) {
  if (rail.isHidden) pipe(kit, root, rail, coat);
  else track(kit, root, rail);
}

const RIPPLES = `
float drift(vec2 p) { return sin(p.x * 1.7 + sin(p.y * 1.9 + tide * 0.7) * 1.2 + tide * 0.8) * sin(p.y * 2.1 + sin(p.x * 1.6 - tide * 0.5) * 1.3 - tide * 0.6); }
float net(vec2 p) {
  float a = drift(p * 2.6);
  float b = drift(p.yx * 3.7 + 4.0);
  return pow(1.0 - abs(a * 0.6 + b * 0.4), 9.0);
}`;
export function waterOf(stage, { spots }, tide) {
  const outline = new THREE.Shape(spots.map(({ x, y }) => new THREE.Vector2(x, y)));
  const material = stage.keep(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  const { left, right, low, high } = spots.reduce((all, { x, y }) => ({ left: Math.min(all.left, x), right: Math.max(all.right, x), low: Math.min(all.low, y), high: Math.max(all.high, y) }), { left: 9, right: -9, low: 9, high: -9 });
  const area = { value: new THREE.Vector4((left + right) / 2, (low + high) / 2, (right - left) / 2, (high - low) / 2) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tide, area });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSpot;\nuniform float tide;\nuniform vec4 area;\n${RIPPLES}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 away = area.zw - abs(vSpot - area.xy);
      float shore = 1.0 - smoothstep(0.0, 0.34, min(away.x, away.y));
      float glint = net(vSpot * 1.3);
      vec3 water = mix(vec3(0.03, 0.29, 0.47), vec3(0.12, 0.56, 0.66), shore * 0.8 + drift(vSpot * 1.4) * 0.1 + 0.1);
      water += vec3(0.42, 0.62, 0.6) * glint * 0.5;
      water = mix(water, vec3(0.93, 1.0, 1.0), smoothstep(0.86, 0.99, shore + sin(tide * 1.1 + (vSpot.x + vSpot.y) * 9.0) * 0.03) * 0.42);
      diffuseColor.rgb = water;`);
  };
  material.customProgramCacheKey = () => 'golf water';
  return { geometry: new THREE.ShapeGeometry(outline), material };
}
export { cone, tint };
