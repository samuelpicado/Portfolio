import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { clamp, mix, smooth } from './pair-acts.js';
import { createCards } from './pair-cards.js';
import { pushOut, solid } from './room.js';

const PAD = 0.05;
const EASE = 8;
const JUMP = 1.4;
const SNAP = 0.95;
const TURNS = 4;
const GIRTH = 0.25;
const SPLIT = 0.62;
const SHEET = { wide: 0.64, high: 0.1 };
const FIRM = new Set(['thing', 'mark', 'prop', 'garland']);
const HULL = { boat: { edge: [0, 0.56, -1.2], long: 1.16 }, plane: { edge: [-0.36, 0.17, -1], long: 0.95 } };

const hullAt = (kind, ahead) => {
  if (kind === 'plane') return { wide: 0.3 * (0.95 - ahead), high: 0.13 };
  const far = clamp((Math.abs(ahead) - 0.4) / 0.76);
  return { wide: 0.5 * (1 - far), high: 0.31 + far * 0.19 };
};

export function createStrand(plan, size, many) {
  const list = () => Array.from({ length: many + 1 }, () => new THREE.Vector3());
  const [spots, goals, shifts] = [list(), list(), list()];
  const [one, two, edge, local, last, now] = Array.from({ length: 6 }, () => new THREE.Vector3());
  const [paper, back, turn, whole] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(1, 1, 1)];
  const lean = new THREE.Quaternion();
  const cards = createCards(plan);
  let isLaid = false;

  function aim({ from, to, hold, time, ride, held }) {
    const slack = hold.slack * from.distanceTo(to);
    const floor = from.y + 0.05;
    const sway = Math.sin(time * 2.1) * 0.05 * slack;
    const [bowX, bowZ] = hold.bow;
    one.copy(from).lerp(to, 0.3);
    two.copy(from).lerp(to, 0.68);
    one.set(one.x + bowX * 0.7 + sway, mix(Math.max(floor, one.y - slack * 0.34), from.y + (to.y - from.y) * 0.04 + 0.03, hold.level), one.z + bowZ * 0.7);
    two.set(two.x + bowX, mix(Math.max(floor, two.y - slack * 0.46), from.y * 0.7 + to.y * 0.3, hold.level), two.z + bowZ + sway);
    if (held > 0) edge.set(...HULL[ride.kind].edge).applyMatrix4(paper);
    goals.forEach((goal, i) => {
      const t = i / many;
      const left = 1 - t;
      goal.set(0, 0, 0).addScaledVector(from, left ** 3).addScaledVector(one, 3 * left * left * t).addScaledVector(two, 3 * left * t * t).addScaledVector(to, t ** 3);
      if (held <= 0) return;
      const part = t < SPLIT ? t / SPLIT : (t - SPLIT) / (1 - SPLIT);
      now.lerpVectors(t < SPLIT ? from : edge, t < SPLIT ? edge : to, part);
      now.y += Math.sin(part * Math.PI) * (t < SPLIT ? -0.12 * slack : 0.03);
      goal.lerp(now, held);
    });
  }

  function clear(spot, reach, bodies, folk, ride) {
    bodies.forEach((body) => pushOut(body, spot, PAD));
    folk.forEach((body) => {
      if (body.isAloft && Math.hypot(spot.x - body.x, spot.z - body.z) < body.r + PAD * 3 && spot.y < body.high) spot.y = Math.min(spot.y, body.low - PAD);
      else pushOut(body, spot, PAD * reach);
    });
    if (ride) {
      local.copy(spot).applyMatrix4(back);
      const hull = hullAt(ride.kind, local.z);
      const [wide, high] = [mix(SHEET.wide, hull.wide, ride.folded), mix(SHEET.high, hull.high, ride.folded)];
      const { long } = HULL[ride.kind];
      if (Math.abs(local.z) < long + PAD && Math.abs(local.x) < wide + PAD && local.y > -0.5 && local.y < high + PAD) {
        if (local.y > -0.12 || local.z > -long * 0.5) local.setY(high + PAD);
        else local.setZ(-long - PAD);
        spot.copy(local.applyMatrix4(paper));
      }
    }
    const deck = plan.bridgeAt(spot.x, spot.z);
    spot.y = Math.max(spot.y, plan.landAt(spot.x) + deck + 0.03 + 0.04 * clamp(deck / 0.05));
  }

  return function settle({ progress, from, to, hold, folk, ride, time, seconds, still }) {
    const [him] = folk;
    const isRiding = Boolean(ride?.kind) && ride.grown > 0.5;
    const held = isRiding && ride.folded > 0.5 ? smooth(clamp(him?.sit ?? 0)) : 0;
    if (isRiding) {
      paper.compose(now.set(ride.x, ride.y, ride.z), lean.setFromEuler(turn.set(ride.pitch, ride.turn, ride.roll)), whole);
      back.copy(paper).invert();
    }
    aim({ from, to, hold, time, ride, held });
    const isFresh = !isLaid || still || last.distanceTo(to) > JUMP;
    last.copy(to);
    isLaid = true;
    const bodies = plan.room.near((from.x + to.x) / 2, (from.z + to.z) / 2, Math.hypot(to.x - from.x, to.z - from.z) / 2 + 0.7, ({ what }) => FIRM.has(what));
    bodies.push(...cards.tall(progress));
    const people = folk.map((own, i) => Object.assign(solid(own.x, own.z, { r: clamp(Math.hypot(to.x - own.x, to.z - own.z) - 0.02, 0.06, GIRTH * size), low: own.y, high: own.y + 0.96 * size }), { isAloft: i === 1 && (own.air ?? 0) > 0.02 }));
    const keep = isFresh ? 0 : Math.exp(-seconds * EASE);
    shifts.forEach((shift) => shift.multiplyScalar(shift.length() > SNAP ? 0 : keep));
    for (let pass = 0; pass < TURNS; pass += 1) {
      for (let k = 1; pass < TURNS - 1 && k < many * 2 - 1; k += 1) {
        const i = k < many ? k : many * 2 - 1 - k;
        shifts[i].lerp(now.addVectors(shifts[i - 1], shifts[i + 1]).multiplyScalar(0.5), 0.55);
      }
      for (let i = 1; i < many; i += 1) {
        spots[i].addVectors(goals[i], shifts[i]);
        clear(spots[i], clamp(spots[i].distanceTo(to) / 0.2), bodies, people, isRiding && ride);
        shifts[i].subVectors(spots[i], goals[i]);
      }
    }
    spots[0].copy(from);
    spots[many].copy(to);
    return spots;
  };
}
