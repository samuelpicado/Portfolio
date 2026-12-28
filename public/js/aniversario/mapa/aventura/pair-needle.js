import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { clamp, mix, mixTurn, smooth, WAIST } from './pair-acts.js';
import { sewingAt } from './pair-sewing.js';

const STROKE = 2.6;
const REACH = 0.285;
const LONG = 1.12;

const blend = (from, to, t) => Object.fromEntries(Object.keys(from).map((name) => [name, name === 'turn' ? mixTurn(from.turn, to.turn, t) : mix(from[name], to[name], t)]));

export function createNeedleHold(plan, size) {
  const total = plan.stitches.length;
  const way = new THREE.Vector3();
  const [from, gap] = [new THREE.Vector3(), new THREE.Vector3()];
  let toss = 0;
  const hold = { x: 0, y: 0, z: 0, lean: 0, turn: 0, level: 0, slack: 0, free: 0, busy: 0, grip: 1, swap: 0, way, hands: [new THREE.Vector3(), new THREE.Vector3()], pair: 0, seam: sewingAt(0, total), palms: [] };

  return {
    hold,
    strokeAt: (time) => Math.floor((time * STROKE) / (Math.PI * 2)),

    move({ one, progress, time, run, seconds, still }) {
      const seam = sewingAt(plan.seamOf(progress), total);
      const [lance, hook, row, rest] = [one.lance ?? 0, one.hook ?? 0, one.row ?? 0, one.rest];
      const free = Math.max(lance, hook, row);
      const calm = 1 - run * 0.5;
      const [sin, cos] = [Math.sin(one.ahead), Math.cos(one.ahead)];
      const { x, y, z, turn } = plan.seamAt(clamp(seam.tip, 0, total));
      const [near, far] = [-0.5, 0.5].map((step) => plan.seamAt(clamp(seam.tip + step, 0, total)));
      const slope = Math.atan2(near.y - far.y, Math.hypot(near.x - far.x, near.z - far.z) + 0.001);
      const sew = { x, y: y + 0.006 + seam.high * (seam.high > 0 ? calm : 1), z, lean: Math.PI / 2 + mix(0.66, seam.lean, calm) + Math.max(0, slope) * 0.9, turn: turn + seam.aside * (1 - 0.7 * clamp(plan.bridgeAt(x, z) / 0.12)), grip: seam.grip };
      const home = one.home ?? one;
      const away = smooth(clamp((Math.hypot(one.x - home.x, one.z - home.z) - 0.06) / 0.2));
      const high = one.y + (one.leap ?? 0) * (1 - away) * hold.grip;
      toss = still ? Number(away > 0.4) : toss + clamp((away > 0.4 ? 1 : 0) - toss, -seconds * 2.4, seconds * 2.4);
      const flung = smooth(toss);
      const stand = { x: home.x + mix(0.27, -0.36, flung) * size, y: high + 0.006 + Math.sin(flung * Math.PI) * 0.75, z: home.z + mix(0.11, -0.16, flung) * size, lean: Math.PI + 0.07 + flung * Math.PI * 2, turn: 0.8, grip: 0.46 };
      const chest = mix(0.6, 0.4, one.sit ?? 0) * size;
      const reach = 0.96 + (one.sit ?? 0) * 0.14;
      const over = one.flip ?? 0;
      const ahead = reach + Math.sin(over) * WAIST * size;
      const seat = Math.max(0, (one.sit ?? 0) - row);
      const beside = 0.15 - seat * 0.08;
      const spear = { x: one.x + sin * ahead - cos * beside, y: high + chest - (1 - Math.cos(over)) * WAIST * size, z: one.z + cos * ahead + sin * beside, lean: Math.PI / 2 - 0.1, turn: one.ahead + 0.1 + seat * 0.2, grip: 0.7 };
      const pole = { x: one.x + sin * 0.2 - cos * 0.12, y: high + 0.05, z: one.z + cos * 0.2 + sin * 0.12, lean: Math.PI - 0.03, turn: one.ahead, grip: 0.46 };
      const trolley = { x: one.x - cos * 0.5, y: high + 1.15 * size + 0.165, z: one.z + sin * 0.5, lean: Math.PI / 2, turn: one.ahead - Math.PI / 2, grip: 0.36 };
      const [swing, dip] = [Math.cos(time * STROKE), Math.max(0, Math.sin(time * STROKE))];
      const hoist = one.hoist ?? 0;
      const tilted = 0.8 - dip * 0.12 * (1 - hoist) - hoist * 0.3;
      const out = 0.3 + LONG * Math.cos(tilted);
      const oar = { x: one.x - cos * out + sin * (0.14 + swing * 0.18), y: high + 0.56 - LONG * Math.sin(tilted) + dip * 0.1 * (1 - hoist) + hoist * 0.2 + Math.sin(row * Math.PI) * 0.6, z: one.z + sin * out + cos * (0.14 + swing * 0.18), lean: Math.PI / 2 + tilted, turn: one.ahead - Math.PI / 2 - swing * 0.2, grip: 0.98 };
      const pike = one.upright > 0 ? blend(spear, pole, one.upright) : spear;
      const held = row > 0 ? blend(pike, oar, row) : pike;
      const act = hook > 0 ? blend(held, trolley, hook) : held;
      ['x', 'y', 'z', 'lean', 'grip'].forEach((name) => { hold[name === 'grip' ? 'reach' : name] = mix(mix(sew[name], act[name], free), stand[name], rest); });
      hold.turn = mixTurn(mixTurn(sew.turn, act.turn, free), stand.turn, rest);
      const busy = (1 - free) * (1 - rest);
      Object.assign(hold, { seam, free, bow: [cos, sin].map((value, k) => value * (k ? 1 : -1) * free * 0.34), trail: 0.6 + (one.wide ?? 0) * 0.8 + (one.trail ?? 0) * plan.stitchesIn(progress), busy, level: rest, slack: mix(mix(seam.slack, 0.5, free), 0.3, rest), grip: (1 - away) * (1 - clamp(toss * 5)), swap: smooth(clamp((rest - 0.3) / 0.4)), pair: Math.max(lance, row) * (1 - rest) });
      const tilt = hold.lean - Math.PI;
      way.set(Math.sin(hold.turn) * Math.sin(tilt), Math.cos(tilt), Math.cos(hold.turn) * Math.sin(tilt));
      const air = busy * smooth(clamp(seam.rise * 2.4));
      hold.hands[0].set(hold.x, hold.y, hold.z).addScaledVector(way, hold.reach);
      if (air > 0) {
        from.set(one.x - cos * 0.13 * size + sin * 0.04, one.y + 0.54 * size, one.z + sin * 0.13 * size + cos * 0.04);
        gap.copy(hold.hands[0]).sub(from);
        const far = gap.length();
        gap.multiplyScalar((Math.max(0, far - REACH * size) / far) * -air);
        hold.x += gap.x;
        hold.y += gap.y;
        hold.z += gap.z;
        hold.hands[0].add(gap);
      }
      hold.hands[1].set(hold.x, hold.y, hold.z).addScaledVector(way, hold.reach + mix(mix(-0.17, 0.14, row), 0, hold.swap));
      const { rise, dig } = seam;
      hold.palms[1] = busy > 0.02 ? [mix(0.085 - dig * 0.03, 0.13, rise), mix(0.36 - dig * 0.05, 0.3, rise), mix(0.17 + dig * 0.05, 0.2, rise), 0.7, busy * (1 - run * 0.85) * 0.92] : undefined;
      return hold;
    },
  };
}
