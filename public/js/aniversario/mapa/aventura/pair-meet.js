import { clamp, mix, smooth, span } from './pair-acts.js';
import { bell, HUG } from './pair-gestures.js';
import { perform } from './pair-moods.js';

const KINDS = {
  five: { long: 2.3, spread: 0.235, deep: 0, come: 0.3, go: 0.66, face: Math.PI / 2 },
  hug: { long: 6, spread: 0.168, deep: 0.05, come: 0.15, go: 0.87, face: 0.62 },
};
const STOMP = 0.3;
const PARTY = 3.4;
const ARMS = [
  [{ who: 1, spot: [-0.045, 0.45, 0.135], out: 0.9 }, { who: 1, spot: [0.035, 0.475, -0.135], out: 0.5 }],
  [{ who: 0, spot: [0.02, 0.42, -0.14], out: 0.5 }, { who: 0, spot: [0.055, 0.5, 0.135], out: 1 }],
];

export function createMeet(plan, poses, size) {
  const stomps = poses.map(() => ({ since: -9, isOn: false }));
  const pressed = [0, 0];
  let party = -9;
  let own = { kind: 'five', since: -9 };
  const partOf = (time) => (time - own.since) / KINDS[own.kind].long;
  const isOn = (time) => partOf(time) >= 0 && partOf(time) < 1;

  return {
    pressed,
    isOn,
    lively: (time) => isOn(time) || time - party < PARTY,
    begin(kind, time) { own = { kind, since: time }; },
    fiveAt: KINDS.five.long * 0.46,
    longOf: (kind) => KINDS[kind].long,
    rejoice(time) { party = time; },
    press(who, isDown, time) {
      const stomp = stomps[who];
      if (isDown && !stomp.isOn) stomp.since = time;
      stomp.isOn = isDown;
    },
    settle({ time, seconds, still }) {
      stomps.forEach(({ since, isOn: isDown }, i) => {
        const goal = isDown && (still || time - since > STOMP * 0.9) ? 1 : 0;
        pressed[i] = still ? goal : pressed[i] + (goal - pressed[i]) * (1 - Math.exp(-seconds * 24));
      });
      return stomps.some(({ since }) => time - since < 1);
    },

    gather(time, share = 0.5) {
      stomps.forEach(({ since }, i) => {
        const t = (time - since) / STOMP;
        if (t < 0 || t > 1) return;
        const pose = poses[i];
        pose.leap = Math.max(pose.leap ?? 0, 4 * t * (1 - t) * 0.36);
        pose.cheer = Math.max(pose.cheer ?? 0, bell(t) * 0.5);
      });
      const glad = (time - party) / PARTY;
      if (glad >= 0 && glad <= 1) {
        const level = Math.min(1, glad * 8, (1 - glad) * 5);
        poses.forEach((pose, i) => {
          pose.leap = Math.max(pose.leap ?? 0, Math.abs(Math.sin((time - party) * 6.6 + i * 0.5)) * 0.24 * level);
          pose.cheer = Math.max(pose.cheer ?? 0, level);
        });
      }
      if (!isOn(time)) return;
      const t = partOf(time);
      const { spread, deep, come, go, face } = KINDS[own.kind];
      const [a, b] = poses;
      const center = [mix(a.x, b.x, own.kind === 'hug' ? share : 0.5), Math.max(a.z, b.z) + 0.14];
      const closer = Math.min(smooth(clamp(t / come)), 1 - smooth(clamp((t - go) / (1 - go))));
      const held = Math.min(smooth(span(t, come * 0.8, come * 1.5)), 1 - smooth(span(t, go - 0.05, go + 0.02)));
      poses.forEach((pose, i) => {
        const side = i ? 1 : -1;
        const calm = pose.rest;
        const from = pose.x;
        pose.home = { x: pose.x, z: pose.z };
        pose.x = mix(pose.x, center[0] + side * spread * size, closer * calm);
        pose.z = mix(pose.z, center[1] + side * deep * size, closer * calm);
        pose.y = plan.landAt(pose.x);
        const isGoing = t < come || t > go;
        pose.jog = isGoing ? Math.min(1, Math.abs(from - center[0]) * 1.4 * bell(t < come ? t / come : (t - go) / (1 - go))) : 0;
        pose.inward = closer * calm;
        pose.homeward = t > go;
        pose.facing = mix(Math.PI / 2, face, held);
        if (own.kind === 'hug') pose.grasp = ARMS[i].map((arm) => ({ ...arm, level: held * calm }));
      });
      if (own.kind !== 'five') return;
      const jump = 4 * span(t, 0.34, 0.6) * (1 - span(t, 0.34, 0.6)) * 0.34;
      const five = Math.min(smooth(span(t, 0.26, 0.42)), 1 - smooth(span(t, 0.58, 0.72)));
      const at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + jump + 0.86 * size, z: (a.z + b.z) / 2 + 0.04 };
      poses.forEach((pose, i) => {
        Object.assign(pose, { leap: jump, glee: five, squat: bell(span(t, 0.24, 0.36)) * 0.8 + bell(span(t, 0.58, 0.72)) * 0.7 });
        pose.grasp = [];
        pose.grasp[i ? 0 : 1] = { at, out: 0.6, level: five * pose.rest };
      });
    },

    feel(moods, time) {
      if (own.kind !== 'hug' || !isOn(time)) return;
      const t = partOf(time);
      moods.forEach((mood, who) => {
        perform(mood, HUG, t, time, who);
        mood.level = 1;
      });
    },
  };
}
