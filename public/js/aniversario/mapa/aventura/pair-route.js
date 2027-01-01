import { PLACE } from '../lugares/places.js';
import { clamp, mix, playAct, smooth, span, SPOOL, SPOTS } from './pair-acts.js';

const NEAR = 0.1;

export const sizeFor = (isWide) => (isWide ? 1.02 : 0.9);

export function restsOf(stops, { places, pads }, halfOf, isWide) {
  return stops.map((stop, i) => {
    const { x, z } = places[i];
    if (stop.kind === 'start') return [[x - 0.28, z + 0.34], [x + 0.62, z + 0.42]];
    if (stop.kind === 'chapter') return pads[i].map((pad) => [pad.x, pad.z]);
    if (stop.kind === 'end') return [[x - 0.62, z + 0.42], [x + 0.62, z + 0.42]];
    if (stop.kind === 'place') return [-1, 1].map((side) => [x + side * PLACE.beside * (isWide ? 1 : 0.86), z - PLACE.step]);
    const half = halfOf(stop);
    return isWide ? [[x - half - 0.34, z + 0.2], [x + half + 0.34, z + 0.28]] : [[x - half + 0.24, z + 0.5], [x + half - 0.24, z + 0.56]];
  });
}

const PARK = { from: 0.7, to: 0.84, curve: 1.2, long: 1.85 };
const OVER = 0.12;
const APART = 0.6;
const PIN = 0.4;
const POST = 0.42;
const CLOSE = 0.52;
const GIRTH = 0.35;
const LAST = [0.82, 0.84, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 0.999];
const STEP = { wide: 0.25, high: 0.24 };
const groundOf = (own) => 1 - Math.max(own.sit ?? 0, own.hang ?? 0, own.wide ?? 0, own.lay ?? 0, own.air ?? 0, own.climb ?? 0);

export function spoolAt({ pathAt, long, berths }, leg, p) {
  const here = pathAt(leg + clamp(p, SPOOL.from, SPOOL.to));
  const rolled = ((clamp(p, SPOOL.from, SPOOL.to) - SPOOL.from) * long(leg)) / SPOOL.radius;
  const kick = span(p, PARK.from, PARK.to);
  const back = (1 - (1 - kick) ** 2) * clamp(kick * 9) * PARK.long;
  const { park } = berths[leg];
  if (!back || !park) return { ...here, rolled, lift: 0 };
  const turn = here.turn + (park * back) / PARK.curve;
  const wide = PARK.curve / park;
  return {
    x: here.x - wide * (Math.cos(here.turn) - Math.cos(turn)), z: here.z - wide * (Math.sin(turn) - Math.sin(here.turn)), turn, rolled: rolled - back / SPOOL.radius, lift: OVER * smooth(clamp(kick * 9)) * (1 - smooth(clamp((Math.abs(wide) * (1 - Math.cos(turn - here.turn)) - 0.3) / 0.34))),
  };
}

export function createRoute({ pathAt, spotAt, landAt, bridgeAt, long, legs, acts, rests, pins, berths, sites }, stops, size) {
  function along(leg, p) {
    return (ahead, aside) => {
      const here = pathAt(leg + clamp(p + ahead / long(leg), 0, 1));
      const lift = bridgeAt(here.x, here.z);
      const off = aside * (1 - smooth(clamp(lift / 0.12)) * 0.14);
      const x = here.x + Math.cos(here.turn) * off;
      const z = here.z - Math.sin(here.turn) * off;
      return { x, z, turn: here.turn, y: landAt(x) + lift };
    };
  }

  const leads = acts.map((_, leg) => [[leg, 0.03], [Math.min(leg + 1, rests.length - 1), 0.97]].map(([stop, part]) => {
    const { turn } = pathAt(leg + part);
    const [[a, b], [x, z]] = rests[stop];
    return Number((x - a) * Math.sin(turn) + (z - b) * Math.cos(turn) > 0.3);
  }));

  const inner = ({ x, z, turn, part, leg }) => {
    const line = pathAt(leg + part);
    return (x - line.x) * Math.cos(turn) - (z - line.z) * Math.sin(turn) > 0 ? -1 : 1;
  };

  return function walk(progress, { time = 0, distance = 0, link = 0 }, poses, ride) {
    const leg = Math.min(legs - 1, Math.floor(progress));
    const p = progress - leg;
    const act = acts[leg];
    const near = along(leg, p);
    const isEnd = act === 'heart';
    const lead = mix(...leads[leg], smooth(span(p, 0.42, 0.62)));
    const spot = [0, 1].map((k) => mix(SPOTS.behind[k], SPOTS.before[k], lead));
    const spots = [near(...SPOTS.him), near(mix(spot[0], SPOTS.him[0] - 0.02, link), mix(spot[1], SPOTS.him[1] + 0.3 * size, link))];
    spots.forEach((from, i) => {
      Object.keys(poses[i]).forEach((name) => { delete poses[i][name]; });
      Object.assign(poses[i], from, { gait: 1, pitch: 0, roll: 0, lean: 0.1 });
    });
    Object.keys(ride).forEach((name) => { delete ride[name]; });
    const tilt = playAct(act, { him: poses[0], her: poses[1], ride, along: near, at: (t) => spotAt(leg, t), inner, p, time, distance, size, long: long(leg), spot, home: rests[Math.min(leg + 1, rests.length - 1)][1], isFirst: leads[leg][0] > 0, isAhead: leads[leg][1] > 0 }) ?? 0;
    const calm = isEnd
      ? [1 - smooth(clamp(p / 0.05)), 1 - smooth(span(p, 0.045, 0.1))]
      : [0, 1].map(() => Math.max(1 - smooth(clamp(p / NEAR)), smooth(clamp((p - 1 + NEAR) / NEAR))));
    const stop = Math.min(stops.length - 1, !isEnd && p > 0.5 ? leg + 1 : leg);
    const done = isEnd ? [smooth(span(p, 0.94, 1)), smooth(span(p, 0.86, 0.95))] : [0, 0];
    poses.forEach((pose, i) => {
      const [x, z] = rests[stop][i];
      const rest = Math.max(calm[i], done[i]);
      pose.rest = rest;
      pose.x = mix(pose.x, x, rest);
      pose.z = mix(pose.z, z, rest);
      pose.y = mix(pose.y, landAt(pose.x), rest);
      pose.lean *= 1 - rest;
      pose.ahead = pose.turn;
    });
    const line = pathAt(leg + p);
    const [sin, cos] = [Math.sin(line.turn), Math.cos(line.turn)];
    const [him, her] = poses;
    const [dx, dz] = [her.x - him.x, her.z - him.z];
    const isolated = Math.min(groundOf(him), groundOf(her)) * (1 - link);
    const need = Math.sqrt(Math.max(0, (APART * size) ** 2 - (dx * sin + dz * cos) ** 2));
    const aside = dx * cos - dz * sin;
    const more = need > Math.abs(aside) ? (need * clamp((aside / need) * 5, -1, 1) - aside) * Math.max(0, isolated) : 0;
    her.x += cos * more * 0.4;
    her.z -= sin * more * 0.4;
    him.x -= cos * more * 0.6;
    him.z += sin * more * 0.6;
    [leg - 1, leg, leg + 1].forEach((own) => {
      if (acts[own] !== 'zip') return;
      berths[own].anchors.forEach(({ body: [post] }) => poses.forEach((pose) => {
        const [a, b] = [pose.x - post.x, pose.z - post.z];
        const far = Math.hypot(a, b) || 0.001;
        const push = (Math.max(0, POST * size - far) / far) * Math.max(0, groundOf(pose));
        pose.x += a * push;
        pose.z += b * push;
      }));
    });
    pins.forEach((pin) => {
      if (pin.at !== leg && pin.at !== leg + 1) return;
      poses.forEach((pose) => {
        const across = Math.abs(pose.x - pin.x) / (PIN * size);
        if (across >= 1 || pose.z < pin.z - 0.3) return;
        const short = pin.z + PIN * size * Math.sqrt(1 - across * across) - pose.z;
        if (short > 0) pose.z += short * smooth(clamp((1 - across) * 3)) * Math.max(0, groundOf(pose));
      });
    });
    sites.forEach((site) => {
      if (site.at !== stop && site.at !== leg && site.at !== leg + 1) return;
      const front = site.z + (PLACE.front + 0.05) * site.size + GIRTH * size;
      poses.forEach((pose) => {
        const short = front - pose.z;
        const aside = (PLACE.half + 0.25) * site.size + GIRTH * size - Math.abs(pose.x - site.x);
        if (short > 0 && short < 1.4 && aside > 0) pose.z += short * smooth(clamp(aside * 2.6)) * Math.max(0, groundOf(pose));
      });
    });
    const gap = [her.x - him.x, her.z - him.z];
    const far = Math.hypot(...gap) || 0.001;
    const short = Math.max(0, CLOSE * size - far) * Math.min(groundOf(him), groundOf(her)) * (1 - link) * 0.5;
    if (short > 0) {
      poses.forEach((pose, i) => {
        pose.x += (gap[0] / far) * short * (i ? 1 : -1);
        pose.z += (gap[1] / far) * short * (i ? 1 : -1);
      });
    }
    const seams = leg && (p < 0.16 || (isEnd && p > 0.84)) ? LAST.map((part) => pathAt(leg - 1 + part)) : [];
    if (isEnd) seams.push(...LAST.map((part, i) => pathAt(leg + Math.max(0, p - i * 0.02))));
    if (isEnd && p > 0.84) seams.push(...LAST.map((part) => pathAt(leg + 1 - part)));
    poses.forEach((pose) => {
      const behind = (line.x - pose.x) * sin + (line.z - pose.z) * cos;
      const here = pathAt(Math.max(0, leg + p - behind / long(leg)));
      const aside = (pose.x - here.x) * Math.cos(here.turn) - (pose.z - here.z) * Math.sin(here.turn);
      const over = (1 - clamp(bridgeAt(here.x, here.z) / 0.06)) * smooth(clamp(1 - Math.abs(aside) / STEP.wide)) * smooth(clamp((behind + 0.3) / 0.25));
      const crossed = seams.reduce((most, spot) => Math.max(most, smooth(clamp(1 - Math.hypot(spot.x - pose.x, spot.z - pose.z) / STEP.wide))), 0);
      pose.y += Math.max(over, crossed) * Math.max(0, groundOf(pose)) * (1 - smooth(span(pose.rest, 0.8, 1))) * STEP.high;
    });
    return { act, p, leg, tilt, done: done[0], stop };
  };
}
