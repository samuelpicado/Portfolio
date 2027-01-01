import {
  aimed, box, dome, drum, facingOut, HALF, hoop, mix, orb, pale, tint as shade, tube, tubeOf, web,
} from '../base/model-parts.js';
import { TAU } from '../base/table-set.js';
import {
  book, bow, BRASS, brass, linen, felt, flower, heartOf, heartPrint, knit, leaf, rose, round, shiny, STEEL, wood, WOODS,
} from '../base/model-trinkets.js';

const FRONT = -HALF;
const CREAM = '#fff8f0';
const DROP = 0.112;
const HIDE = { grain: 'hide' };
const SKIN = { grain: 'skin' };
const FORM = [[0.085, 0.092, 0.08], [0.13, 0.122, 0.106], [0.18, 0.135, 0.115], [0.24, 0.131, 0.111], [0.3, 0.137, 0.105], [0.345, 0.134, 0.096], [0.375, 0.114, 0.084], [0.395, 0.084, 0.069], [0.418, 0.058, 0.056], [0.46, 0.05, 0.05]];
function formAt(z) {
  const i = Math.max(0, Math.min(FORM.length - 2, FORM.findIndex(([high]) => high > z) - 1));
  const [a, b, c, d] = [FORM[Math.max(0, i - 1)], FORM[i], FORM[i + 1], FORM[Math.min(FORM.length - 1, i + 2)]];
  const part = Math.max(0, Math.min(1, (z - b[0]) / (c[0] - b[0])));
  return [1, 2].map((k) => {
    const [before, after] = [((c[k] - a[k]) / (c[0] - a[0] || 1)) * (c[0] - b[0]), ((d[k] - b[k]) / (d[0] - b[0] || 1)) * (c[0] - b[0])];
    const [p2, p3] = [part * part, part ** 3];
    return b[k] * (2 * p3 - 3 * p2 + 1) + before * (p3 - 2 * p2 + part) + c[k] * (3 * p2 - 2 * p3) + after * (p3 - p2);
  });
}
const onBody = (angle, z, grow = 0) => { const [wide, deep] = formAt(z); return [Math.cos(angle) * (wide + grow), Math.sin(angle) * (deep + grow), z]; };
const wayOut = (angle, z) => { const [wide, deep] = formAt(z); const [above, below] = [formAt(z + 0.01)[1], formAt(z - 0.01)[1]]; return [Math.cos(angle) / wide, Math.sin(angle) / deep, ((below - above) / 0.02) * 8]; };
const outOf = ({ x, y }) => [x * 0.7, y, 0.12];
const pinned = (put) => (geometry, color, angle, z, { grow = 0, spin = 0, ...options } = {}) => put(geometry, color, onBody(angle, z, grow), { turn: facingOut(wayOut(angle, z), spin), ...options });
const shell = (name, [low, high], grow, { grid = [32, 8], map = [0.8, 0.3], gap } = {}) => web(`shell ${name}`, grid, (u, v) => {
  const z = mix(low, high, v);
  const open = gap ? gap(z) : 0;
  const angle = (gap ? FRONT : HALF) + open + u * (TAU - open * 2);
  return onBody(angle, z, typeof grow === 'function' ? grow(angle, z, v) : grow);
}, { isRound: !gap, map });
const belt = (put, color, z, tall, grow, options = linen) => put(web(`belt ${z} ${tall} ${grow}`, [32, 3], (u, v) => onBody(HALF + u * TAU, z + (v - 0.5) * tall, grow + 0.004 * Math.sin(v * Math.PI)), { isRound: true, map: [0.8, tall] }), color, [0, 0, 0], options);
const strip = (put, name, spots, wide, color, grow, options = linen, flat = 0.24) => put(tube(`strip ${name}`, spots.map(([angle, z, lift = 0]) => onBody(angle, z, grow + lift)), wide, { sides: wide < 0.0095 ? 4 : 6, steps: (spots.length - 1) * 3, flat, up: outOf }), color, [0, 0, 0], options);
const button = (pin, color, angle, z, grow, size = 0.0095, options = shiny) => {
  pin(drum(1, 0.86, 0.5, 26, 0.16), color, angle, z, { grow: grow + 0.002, size, ...options });
  [[-0.26, 0.26], [0.26, -0.26]].forEach(([x, y]) => pin(orb(0.16, 5), shade(color, 0.5), angle + (x * size) / 0.11, z + y * size, { grow: grow + 0.0045, size }));
};

const POSES = {
  relaxed: [[[0.186, 0.012, 0.258], [0.196, -0.062, 0.182]], [[0.186, 0.012, 0.258], [0.196, -0.062, 0.182]]],
  hip: [[[0.186, 0.01, 0.258], [0.194, -0.07, 0.186]], [[0.236, 0.03, 0.272], [0.158, -0.064, 0.212]]],
  hold: [[[0.196, -0.002, 0.262], [0.178, -0.13, 0.248]], [[0.186, 0.012, 0.258], [0.192, -0.066, 0.184]]],
  wave: [[[0.21, -0.03, 0.29], [0.238, -0.112, 0.385]], [[0.186, 0.012, 0.258], [0.194, -0.064, 0.184]]],
  clasp: [[[0.2, -0.012, 0.262], [0.062, -0.148, 0.226]], [[0.2, -0.012, 0.262], [0.062, -0.152, 0.232]]],
};
function hand(put, skin, wrist, way, side, isGripping) {
  const own = aimed(put, wrist, way);
  own(orb(1, 12), skin, [0, 0, 0.016], { size: [0.0265, 0.0175, 0.031], ...SKIN });
  for (let i = 0; i < 4; i += 1) {
    const x = (i - 1.5) * 0.0125;
    const long = [0.022, 0.028, 0.0265, 0.02][side > 0 ? i : 3 - i];
    own(tube(`finger ${i} ${long} ${Boolean(isGripping)}`, isGripping ? [[x, -0.004, 0.034], [x * 1.05, -0.018, 0.046], [x * 1.05, -0.034, 0.036], [x, -0.034, 0.02]] : [[x, 0, 0.032], [x * 1.12, -0.002, 0.036 + long * 0.5], [x * 1.16, -0.008, 0.036 + long]], 0.0075, { sides: 6, steps: 4 }), skin, [0, 0, 0], SKIN);
  }
  own(tube(`thumb ${side} ${Boolean(isGripping)}`, [[-side * 0.018, -0.004, 0.006], [-side * 0.03, -0.012, 0.02], [-side * (isGripping ? 0.014 : 0.031), -0.024, 0.034]], 0.0082, { sides: 6, steps: 4 }), skin, [0, 0, 0], SKIN);
}
function arms(put, look, skin, draw) {
  const pose = POSES[look.pose] ?? POSES.relaxed;
  [1, -1].forEach((side, i) => {
    const [elbow, wrist] = pose[i].map(([x, y, z]) => [side * x, y, z]);
    const shoulder = [side * 0.112, 0.004, 0.35];
    const way = wrist.map((value, k) => value - elbow[k]);
    const line = [shoulder, [side * 0.152, 0.008, 0.326], elbow, wrist];
    draw({ side, line, name: `${look.pose} ${side}`, wrist, elbow, way });
    hand(put, skin, wrist, look.pose === 'wave' && i === 0 ? [side * 0.12, -0.18, 1] : way, side, look.holds && i === 0);
  });
}
const partOf = (line, part) => {
  const spans = line.slice(1).map((spot, i) => Math.hypot(...spot.map((value, k) => value - line[i][k])));
  let left = part * spans.reduce((sum, value) => sum + value, 0);
  const i = Math.max(0, spans.findIndex((span) => { if (left <= span) return true; left -= span; return false; }));
  return line[i].map((value, k) => mix(value, line[i + 1][k], left / spans[i]));
};
const cutAt = (line, part) => { const end = partOf(line, part); return part > 0.86 ? [...line.slice(0, 3), end] : [...line.slice(0, 2), partOf(line, part * 0.72), end]; };
function sleeve(put, { line, name, way, side }, color, {
  to = 0.985, wide = [0.05, 0.04, 0.0355], cuff, cuffWide = 0.041, options = linen, folds = true,
} = {}) {
  put(tube(`sleeve ${name} ${to} ${wide}`, cutAt(line, to), (part) => (part < 0.5 ? mix(wide[0], wide[1], part * 2) : mix(wide[1], wide[2], part * 2 - 1)) + (folds ? 0.0018 * Math.sin(part * 21) : 0), { sides: 12, steps: 13 }), color, [0, 0, 0], options);
  if (!cuff) return;
  const end = partOf(line, to);
  const own = aimed(put, end, way);
  own(web(`cuff ${cuffWide}`, [16, 4], (u, v) => { const r = cuffWide + 0.003 * Math.sin(v * Math.PI); return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.012 + v * 0.024]; }, { isRound: true, map: [0.24, 0.03] }), cuff, [0, 0, 0], options);
  own(hoop(cuffWide - 0.003, 0.005, 16), shade(cuff, 0.12), [0, 0, 0.012], options);
  own(orb(0.0055, 7), BRASS, [side * cuffWide, 0, 0.002], brass);
}
const bareArm = (put, { line, name }, skin) => put(tube(`arm ${name}`, line, (part) => 0.034 - part * 0.008, { sides: 10, steps: 12 }), skin, [0, 0, 0], SKIN);

function shoe(put, at, turn, kind, color) {
  const own = aimed(put, at, turn.way, turn.roll);
  const [rim, ankle] = [(u, grow = 0) => { const angle = u * TAU; const y = Math.sin(angle); return [Math.cos(angle) * (0.034 + grow) * (y < 0 ? 1.06 : 0.9), -0.024 + y * (0.062 + grow)]; }, (u) => [Math.cos(u * TAU) * 0.029, 0.012 + Math.sin(u * TAU) * 0.028]];
  const sole = { boots: '#4a2e22', sneakers: '#fffaf5', clogs: WOODS.warm }[kind] ?? shade(color, 0.55);
  const thick = kind === 'sneakers' ? 0.017 : 0.012;
  own(web(`sole ${thick}`, [20, 3], (u, v) => { const [x, y] = rim(u, 0.0035 * (v < 0.95 ? 1 : -9)); return [x, y, v < 0.95 ? v * thick * 1.5 : thick]; }, { isRound: true }), sole, [0, 0, 0], kind === 'clogs' ? wood : HIDE);
  own(web(`upper ${kind === 'boots'}`, [20, 7], (u, v) => {
    const [[ax, ay], [bx, by]] = [rim(u), ankle(u)];
    const part = v ** 1.5;
    return [mix(ax, bx, part), mix(ay, by, part), 0.01 + (kind === 'boots' ? 0.056 : 0.044) * Math.sin(v * HALF) ** 0.9];
  }, { isRound: true, map: [0.3, 0.1] }), color, [0, 0, 0], kind === 'shine' || kind === 'straps' ? shiny : kind === 'sneakers' ? linen : HIDE);
  if (kind !== 'sneakers') own(box(0.052, 0.036, 0.014, 0.014, 0.003), shade(sole, 0.2), [0, 0.018, 0.004]);
  if (kind === 'straps') {
    own(tube('shoe strap', [[-0.034, -0.012, 0.02], [-0.02, -0.022, 0.046], [0.02, -0.022, 0.046], [0.034, -0.012, 0.02]], 0.0058, { sides: 5, steps: 9, flat: 0.5 }), color, [0, 0, 0], shiny);
    own(orb(0.0065, 8), '#fff3df', [0.026, -0.021, 0.041], shiny);
    return;
  }
  if (kind === 'clogs') { own(heartOf(0.026, 0.004, 0.002), '#f5bb89', [0, -0.05, 0.043], { turn: [-0.5, 0, 0], ...shiny }); return; }
  if (kind === 'sneakers') own(web('toe cap', [10, 4], (u, v) => { const angle = Math.PI + u * Math.PI; return [Math.cos(angle) * 0.0375 * (1 - v * 0.42), -0.026 + Math.sin(angle) * 0.064 * (1 - v * 0.34), 0.012 + 0.029 * Math.sin(v * HALF)]; }), '#fffaf5', [0, 0, 0]);
  const lace = kind === 'boots' || kind === 'sneakers' ? CREAM : shade(color, 0.4);
  for (let i = 0; i < 3; i += 1) own(tube(`lace ${i}`, [[-0.0155 + i * 0.001, 0, 0], [0, -0.003, 0.005], [0.0155 - i * 0.001, 0, 0]], 0.0028, { sides: 4, steps: 2, isOpen: true }), lace, [0, -0.047 + i * 0.013, 0.0405 + i * 0.0068], { turn: [0, 0, i % 2 ? 0.16 : -0.16] });
  own(tube('lace loop', [[0, 0, 0], [-0.013, -0.006, 0.006], [-0.022, 0, -0.002], [-0.01, 0.003, 0], [0, 0, 0.001], [0.01, 0.003, 0], [0.022, 0, -0.002], [0.013, -0.006, 0.006], [0, 0, 0]], 0.0024, { sides: 3, steps: 12 }), lace, [0, -0.02, 0.0585]);
  if (kind === 'boots') {
    own(web('boot shaft', [16, 4], (u, v) => { const r = 0.0345 + 0.004 * v; return [Math.cos(u * TAU) * r, 0.012 + Math.sin(u * TAU) * r, 0.05 + v * 0.052]; }, { isRound: true }), color, [0, 0, 0], HIDE);
    own(hoop(0.0385, 0.006, 18), shade(color, 0.18), [0, 0.012, 0.102], HIDE);
  }
}
const LEGS = {
  stand: (side) => ({ line: [[side * 0.058, 0, 0.17], [side * 0.064, -0.006, 0.105], [side * 0.066, 0.004, 0.034]], foot: [side * 0.068, -0.006, 0], way: [0, 0, 1], roll: side * 0.2 }),
  sit: (side) => ({ line: [[side * 0.054, 0.01, 0.168], [side * 0.072, -0.085, 0.168], [side * 0.088, -0.186, 0.15]], foot: [side * 0.092, -0.224, 0.142], way: [side * 0.1, 0.94, 0.3], roll: side * 0.24 }),
};
const seatedFoot = (side) => ({ foot: [side * 0.09, -0.222, 0.148] });
function legs(put, pose, {
  color, options = linen, wide = [0.061, 0.054, 0.05], shoes, shoeColor, cuff, seam, isCreased,
}) {
  [-1, 1].forEach((side) => {
    const { line, way, roll } = LEGS[pose](side);
    const foot = pose === 'sit' ? seatedFoot(side).foot : LEGS[pose](side).foot;
    put(tube(`leg ${pose} ${side} ${wide}`, line, (part) => (part < 0.5 ? mix(wide[0], wide[1], part * 2) : mix(wide[1], wide[2], part * 2 - 1)) + 0.0014 * Math.sin(part * 24) * (wide[2] > 0.034 ? 1 : 0), { sides: 12, steps: 9 }), color, [0, 0, 0], options);
    const [knee, end] = line.slice(1);
    const own = aimed(put, end, end.map((value, i) => value - knee[i]));
    if (cuff) own(web(`turn up ${wide[2]}`, [16, 4], (u, v) => { const r = wide[2] + 0.0055 * Math.sin(v * Math.PI) ** 0.5; return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.022 + v * 0.024]; }, { isRound: true, map: [0.3, 0.03] }), cuff, [0, 0, 0], options);
    if (seam || isCreased) {
      const lift = (spot, i) => (pose === 'sit' ? [spot[0] + (seam ? side * wide[i] : 0), spot[1], spot[2] + (seam ? 0 : wide[i])] : [spot[0] + (seam ? side * wide[i] : 0), spot[1] - (seam ? 0 : wide[i]), spot[2]]);
      put(tube(`crease ${pose} ${side} ${wide} ${Boolean(seam)}`, line.map(lift), 0.0028, { sides: 4, steps: 7 }), seam ?? shade(color, 0.16));
    }
    shoe(put, foot, { way, roll: pose === 'sit' ? roll : roll }, shoes, shoeColor);
  });
}
function hips(put, color, { top = 0.232, options = linen, grow = 0.007 } = {}) {
  put(shell(`hips ${top} ${grow}`, [0.1, top], (angle, z) => grow - 0.02 * Math.max(0, (0.13 - z) / 0.03), { grid: [30, 6], map: [0.8, 0.13] }), color, [0, 0, 0], options);
}

const skirtAt = ({
  waist, hem, flare, pleats, deep, gap = 0, grow = 0.006, sharp = 1,
}, pose) => (u, v, more = 0) => {
  const angle = FRONT + gap + u * (TAU - gap * 2);
  const [wide, tall] = formAt(waist);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const fold = Math.cos(pleats * angle);
  const wave = deep * v * Math.sign(fold) * Math.abs(fold) ** sharp;
  const reach = (r, to) => mix(r + grow, to, v ** 0.72) + wave + more;
  if (pose !== 'sit') return [c * reach(wide, flare), s * reach(tall, flare * 0.96), mix(waist, hem, v) + 0.35 * wave];
  const front = Math.max(0, -s) ** 0.75;
  const [side, ahead] = [reach(wide, flare * 0.92), reach(tall, 0.232)];
  const lap = v < 0.72 ? mix(waist, 0.224, Math.min(1, v * 2.6)) : mix(0.224, 0.152, ((v - 0.72) / 0.28) ** 1.6);
  return [c * side, s * mix(side * 0.94, ahead, front), mix(Math.max(DROP + 0.004, mix(waist, DROP, v * 1.35)), lap, front) + 0.3 * wave];
};
function skirt(put, name, cut, pose, color, { options = linen, band, bandFrom = 0.86, rows = 7, lace } = {}) {
  const at = skirtAt(cut, pose);
  const grid = cut.pleats * (cut.sharp < 1 ? 8 : 6);
  const look = { isRound: !cut.gap, map: [1.1, 0.24] };
  put(web(`skirt ${name} ${pose}`, [grid, rows], (u, v) => at(u, v), look), color, [0, 0, 0], options);
  if (band) put(web(`skirt band ${name} ${pose}`, [grid, 1], (u, v) => at(u, mix(bandFrom, 1.004, v), 0.0022), { ...look, map: [1.1, 0.04] }), band, [0, 0, 0], options);
  if (lace) put(web(`lace ${name} ${pose}`, [grid, 1], (u, v) => { const [x, y, z] = at(u, 1, -0.008 + v * 0.008); return [x, y, z - v * (0.014 + 0.008 * Math.abs(Math.sin(u * 40 * Math.PI)))]; }, look), lace, [0, 0, 0]);
  return at;
}
const stockings = (put, pose, color, shoes, shoeColor, options = SKIN) => legs(put, pose, { color, options, wide: [0.032, 0.03, 0.027], shoes, shoeColor });
function socks(put, pose, color, trim) {
  [-1, 1].forEach((side) => {
    const [, knee, end] = LEGS[pose](side).line;
    const own = aimed(put, end, end.map((value, i) => value - knee[i]));
    own(web('sock', [14, 4], (u, v) => { const r = 0.0295 + 0.002 * Math.sin(v * 9); return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.03 + v * 0.05]; }, { isRound: true, map: [0.2, 0.05] }), color, [0, 0, 0], knit);
    own(web('sock frill', [28, 2], (u, v) => { const r = 0.031 + v * (0.008 + 0.003 * Math.cos(u * TAU * 9)); return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.03 + v * 0.007]; }, { isRound: true }), trim);
  });
}
function collar(put, color, { tall = 0.03, spread = 0.62, isPointed = true, options = linen } = {}) {
  put(web(`collar stand ${tall}`, [26, 4], (u, v) => { const angle = FRONT + 0.1 + u * (TAU - 0.2); const r = 0.058 + 0.004 * Math.sin(v * Math.PI) + v * 0.003; return [Math.cos(angle) * r, Math.sin(angle) * r * 0.96, 0.402 + v * tall]; }, { map: [0.36, 0.04] }), color, [0, 0, 0], options);
  put(web(`collar fold ${tall} ${spread} ${isPointed}`, [30, 5], (u, v) => {
    const own = u * 2 - 1;
    const angle = FRONT + 0.1 + u * (TAU - 0.2);
    const tip = Math.max(0, Math.abs(own) - 0.72) / 0.28;
    const long = isPointed ? 0.034 + 0.034 * tip ** 1.4 : 0.05 * Math.sqrt(Math.max(0.05, 1 - tip ** 3));
    const r = 0.0625 + v * (long * spread + 0.006);
    const lean = angle - own * tip * v * (isPointed ? 0.16 : -0.1);
    return [Math.cos(lean) * r, Math.sin(lean) * r * 0.97, 0.402 + tall - v * long * (0.86 + tip * 0.3) + 0.004 * Math.sin(v * Math.PI)];
  }, { map: [0.4, 0.06] }), color, [0, 0, 0], options);
}

const OUTFITS = {
  dress(put, pin, look, skin) {
    const { cloth: dye, trim } = look;
    put(shell('bodice', [0.215, 0.412], (angle, z) => 0.005 + 0.0016 * Math.sin(angle * 16) * Math.max(0, 1 - Math.abs(z - 0.24) / 0.05), { grid: [48, 8], map: [0.8, 0.2] }), dye, [0, 0, 0], linen);
    collar(put, trim, { isPointed: false, spread: 0.9, tall: 0.018 });
    belt(put, trim, 0.226, 0.03, 0.007);
    bow(put, onBody(HALF, 0.232, 0.018), trim, 0.07, [HALF, 0, Math.PI]);
    pin(heartOf(0.03, 0.007), '#ffd27a', FRONT, 0.226, { grow: 0.012, ...brass });
    [0.272, 0.306, 0.34].forEach((z) => button(pin, trim, FRONT, z, 0.005));
    [-1, 1].forEach((side) => strip(put, `ruffle ${side}`, [[FRONT + side * 0.24, 0.244], [FRONT + side * 0.29, 0.3], [FRONT + side * 0.4, 0.362]], 0.0085, trim, 0.005));
    arms(put, look, skin, (arm) => {
      bareArm(put, arm, skin);
      const [from, to] = [arm.line[0], arm.line[1]];
      aimed(put, from.map((value, i) => mix(value, to[i], 0.55)), to.map((value, i) => value - from[i] + (i === 2 ? -0.012 : 0)))(web('puff', [40, 9], (u, v) => {
        const r = 0.031 + 0.031 * Math.sin(v * Math.PI) ** 0.7 + 0.003 * Math.cos(u * TAU * 10) * Math.sin(v * Math.PI);
        return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.044 + v * 0.088];
      }, { isRound: true, map: [0.3, 0.1] }), dye, [0, 0, 0], linen);
      aimed(put, partOf(arm.line, 0.42), to.map((value, i) => arm.elbow[i] - value))(hoop(0.0335, 0.0062, 18), trim, [0, 0, 0], linen);
    });
    if (look.isOld || look.isVictim) return;
    for (let i = 0; i < 11; i += 1) { const angle = FRONT + (i / 10 - 0.5) * 1.5; put(orb(0.0068, 8), '#fff6f0', [Math.cos(angle) * (0.072 + 0.012 * Math.cos(angle - FRONT)), Math.sin(angle) * (0.07 + 0.02 * Math.cos(angle - FRONT)), 0.402 - 0.02 * Math.cos(angle - FRONT)], shiny); }
  },
  braces(put, pin, look, skin) {
    const { cloth: dye, trim } = look;
    put(shell('shirt', [0.2, 0.412], (angle, z) => 0.004 + 0.0014 * Math.sin(angle * 9 + z * 60), { grid: [36, 9], map: [0.8, 0.22] }), dye, [0, 0, 0], linen);
    const [light, deep] = [pale(dye, 0.34), shade(dye, 0.24)];
    for (let i = 0; i < 12; i += 1) strip(put, `plaid ${i}`, [[(i / 12) * TAU + 0.2, 0.22], [(i / 12) * TAU + 0.2, 0.3], [(i / 12) * TAU + 0.2, 0.36]], i % 2 ? 0.0026 : 0.0052, i % 2 ? light : deep, 0.0052, {}, 0.12);
    [0.262, 0.302, 0.338].forEach((z, i) => belt(put, i % 2 ? light : deep, z, 0.007, 0.0036, {}));
    collar(put, pale(dye, 0.12));
    strip(put, 'placket', [[FRONT, 0.215], [FRONT, 0.3], [FRONT, 0.386]], 0.0125, pale(dye, 0.1), 0.0045, linen, 0.2);
    [0.262, 0.302, 0.34].forEach((z) => button(pin, CREAM, FRONT, z, 0.0078, 0.0075));
    hips(put, trim, { top: 0.226 });
    belt(put, shade(trim, 0.35), 0.222, 0.02, 0.0075, HIDE);
    [-1, 1].forEach((side) => {
      strip(put, `brace ${side}`, [[FRONT + side * 0.62, 0.226], [FRONT + side * 0.6, 0.29], [FRONT + side * 0.66, 0.345], [FRONT + side * 0.86, 0.386]], 0.0142, trim, 0.0095, HIDE, 0.22);
      put(tube(`brace back ${side}`, [onBody(FRONT + side * 0.86, 0.386, 0.0095), [side * 0.07, 0.045, 0.404], onBody(HALF - side * 0.36, 0.345, 0.0095), onBody(HALF, 0.292, 0.011), onBody(HALF + side * 0.42, 0.226, 0.0095)], 0.0142, { sides: 6, steps: 16, flat: 0.22, up: ({ x, y }) => [x, y, 0.09] }), trim, [0, 0, 0], HIDE);
      pin(box(0.032, 0.022, 0.006, 0.004, 0.002), BRASS, FRONT + side * 0.62, 0.236, { grow: 0.0135, ...brass });
      pin(box(0.03, 0.008, 0.006, 0.003, 0.002), BRASS, FRONT + side * 0.6, 0.3, { grow: 0.0135, ...brass });
      strip(put, `pocket ${side}`, [[FRONT + side * 0.5, 0.206], [FRONT + side * 0.78, 0.19], [FRONT + side * 1.06, 0.164]], 0.0034, shade(trim, 0.4), 0.0072, {}, 0.6);
    });
    pin(web('shirt pocket', [6, 5], (u, v) => [(u - 0.5) * 0.044, (v - 0.5) * 0.04 - (v < 0.1 ? 0.006 * (1 - Math.abs(u - 0.5) * 2) : 0), 0.0024]), pale(dye, 0.08), FRONT + 0.36, 0.312, { grow: 0.0058, ...linen });
    arms(put, look, skin, (arm) => { bareArm(put, arm, skin); sleeve(put, arm, dye, { to: 0.62, wide: [0.051, 0.045, 0.042], cuff: pale(dye, 0.14), cuffWide: 0.0445 }); });
  },
  apron(put, pin, look, skin) {
    const { cloth: dye, trim, isShe } = look;
    put(shell('blouse', [0.12, 0.412], (angle, z) => 0.004 + 0.0014 * Math.sin(angle * 8 + z * 50), { grid: [34, 10], map: [0.8, 0.3] }), dye, [0, 0, 0], linen);
    collar(put, isShe ? CREAM : dye, { isPointed: !isShe, tall: 0.022 });
    if (!isShe) [0.35, 0.372].forEach((z) => button(pin, CREAM, FRONT, z, 0.005, 0.0072));
    put(web('bib', [16, 7], (u, v) => { const own = u * 2 - 1; const wide = 0.74 - 0.2 * v; const z = 0.235 + v * 0.115 - 0.01 * own * own * v; return onBody(FRONT + own * wide, z, 0.0105); }, { map: [0.2, 0.12] }), trim, [0, 0, 0], linen);
    strip(put, 'bib top', Array.from({ length: 5 }, (_, i) => { const own = i / 2 - 1; return [FRONT + own * 0.54, 0.35 - 0.01 * own * own]; }), 0.0062, '#f5bb89', 0.012, linen, 0.5);
    pin(heartOf(0.05, 0.006), '#f47f6a', FRONT, 0.302, { grow: 0.013, ...linen });
    round(12, (angle) => pin(orb(0.0026, 5), '#ffffff', FRONT + (Math.cos(angle) * 0.031) / 0.115, 0.301 + Math.sin(angle) * 0.03, { grow: 0.0125 }));
    [-1, 1].forEach((side) => {
      put(tube(`apron strap ${side}`, [onBody(FRONT + side * 0.52, 0.342, 0.0118), onBody(FRONT + side * 0.7, 0.376, 0.0108), [side * 0.078, 0.02, 0.412], [side * 0.03, 0.074, 0.404]], 0.0105, { sides: 6, steps: 12, flat: 0.25, up: ({ x, y }) => [x, y, 0.14] }), trim, [0, 0, 0], linen);
      button(pin, '#f5bb89', FRONT + side * 0.47, 0.334, 0.0125, 0.0085);
    });
    belt(put, '#f5bb89', 0.232, 0.024, 0.0105);
    bow(put, onBody(HALF, 0.236, 0.022), '#f5bb89', 0.076, [HALF, 0, Math.PI]);
    arms(put, look, skin, (arm) => { bareArm(put, arm, skin); sleeve(put, arm, dye, { to: 0.58, wide: [0.052, 0.046, 0.042], cuff: isShe ? CREAM : pale(dye, 0.16), cuffWide: 0.0445 }); });
  },
  suit(put, pin, look, skin) {
    const { cloth: dye, trim, tie } = look;
    const [deep, light] = [shade(dye, 0.26), pale(dye, 0.08)];
    hips(put, shade(dye, 0.1), { top: 0.24, grow: 0.003 });
    put(shell('dress shirt', [0.2, 0.412], 0.002, { grid: [28, 7], map: [0.8, 0.2] }), trim, [0, 0, 0], linen);
    const isVested = look.holds === 'cane';
    if (isVested) {
      put(shell('vest', [0.185, 0.36], 0.0055, { grid: [28, 7], gap: (z) => 0.02 + Math.max(0, (z - 0.29) / 0.07) * 0.42, map: [0.8, 0.2] }), shade(tie, 0.35, '#4e332b'), [0, 0, 0], linen);
      [0.212, 0.244, 0.276].forEach((z) => button(pin, BRASS, FRONT, z, 0.0055, 0.007, brass));
      put(tube('watch chain', [onBody(FRONT, 0.244, 0.011), onBody(FRONT + 0.24, 0.222, 0.016), onBody(FRONT + 0.5, 0.24, 0.01)], 0.0036, { sides: 5, steps: 10 }), BRASS, [0, 0, 0], brass);
    }
    const open = (z) => (z > 0.246 ? 0.025 + 0.5 * ((z - 0.246) / 0.14) ** 0.85 : isVested ? 0.05 + ((0.246 - z) / 0.12) * 0.5 : 0.012 + Math.max(0, (0.2 - z) / 0.08) ** 1.6 * 0.42);
    put(shell(`jacket ${isVested}`, [0.112, 0.404], (angle, z) => 0.0115 + 0.013 * Math.max(0, (0.2 - z) / 0.09) + 0.0012 * Math.sin(angle * 7 + z * 40), { grid: [38, 14], gap: open, map: [0.84, 0.3] }), dye, [0, 0, 0], linen);
    [-1, 1].forEach((side) => {
      const line = [0.115, 0.15, 0.19, 0.225, 0.25];
      put(tube(`jacket edge ${side} ${isVested}`, [...line, 0.29, 0.34, 0.385].map((z) => onBody(FRONT + side * open(z), z, 0.012 + 0.013 * Math.max(0, (0.2 - z) / 0.09))), 0.0036, { sides: 5, steps: 20 }), deep, [0, 0, 0], linen);
      put(web(`lapel ${side}`, [7, 14], (u, v) => {
        const z = mix(0.246, 0.392, v);
        const notch = v > 0.7 && v < 0.79 ? 0.4 : 1;
        const wide = (v < 0.74 ? 0.05 + v * 0.44 : 0.33 - (v - 0.74) * 0.5) * notch;
        return onBody(FRONT + side * (open(z) - 0.012 + u * wide), z + u * (v > 0.76 ? 0.012 : 0.006), 0.0155 + 0.006 * Math.sin(Math.min(1, u * 1.4) * HALF));
      }, { map: [0.06, 0.16] }), light, [0, 0, 0], { ...linen, grain: 'felt' });
      pin(box(0.05, 0.013, 0.006, 0.004, 0.002), deep, FRONT + side * 0.74, 0.186, { grow: 0.0145, spin: side * -0.1, ...linen });
    });
    put(web('jacket collar', [20, 4], (u, v) => { const angle = HALF + (u - 0.5) * 3.5; const r = 0.068 + v * 0.022; return [Math.cos(angle) * r * 1.06, Math.sin(angle) * r, 0.425 - v * 0.032 + 0.004 * Math.sin(v * Math.PI)]; }), light, [0, 0, 0], { ...linen, grain: 'felt' });
    collar(put, trim, { tall: 0.026, spread: 0.42 });
    if (!isVested) button(pin, shade(dye, 0.5), FRONT, 0.232, 0.013, 0.0098);
    button(pin, shade(dye, 0.5), FRONT + (isVested ? 0.36 : 0.02), isVested ? 0.21 : 0.194, 0.0145, 0.0098);
    if (isVested) bow(put, onBody(FRONT, 0.396, 0.014), tie, 0.044, [HALF - 0.25, 0, 0]);
    else {
      pin(web('knot', [8, 4], (u, v) => [Math.cos(u * TAU) * (0.0098 + v * 0.0052), -0.013 + v * 0.026, Math.sin(u * TAU) * 0.0085], { isRound: true }), shade(tie, 0.1), FRONT, 0.386, { grow: 0.0125, ...shiny, grain: 'linen' });
      put(web('tie', [6, 10], (u, v) => {
        const z = 0.378 - v * 0.142;
        const wide = v < 0.86 ? 0.06 + v * 0.115 : 0.16 * (1 - (v - 0.86) / 0.14);
        return onBody(FRONT + (u * 2 - 1) * wide, z, 0.0075 + 0.005 * (1 - (u * 2 - 1) ** 2));
      }, { map: [0.05, 0.14] }), tie, [0, 0, 0], { ...shiny, grain: 'linen' });
      [0.352, 0.326, 0.3].forEach((z, i) => strip(put, `tie stripe ${i}`, [[FRONT - 0.075 - i * 0.016, z - 0.006, 0], [FRONT, z, 0.0045], [FRONT + 0.075 + i * 0.016, z + 0.008, 0]], 0.0032, pale(tie, 0.5), 0.0084, {}, 0.3));
      pin(box(0.034, 0.0056, 0.004, 0.002, 0.001), BRASS, FRONT, 0.31, { grow: 0.0145, ...brass });
    }
    pin(box(0.04, 0.0085, 0.005, 0.003, 0.002), deep, FRONT + 0.78, 0.31, { grow: 0.0135, spin: 0.08, ...linen });
    [[-0.01, 0.009, 0.3], [0.002, 0.014, 0], [0.013, 0.009, -0.3]].forEach(([x, y, lean], i) => pin(tube(`square ${i}`, [[0, -0.008, 0], [0, 0.004, 0.001], [0, 0.013, 0]], (part) => 0.0088 * (1.02 - part), { sides: 4, steps: 3, flat: 0.35 }), i % 2 ? pale(tie, 0.3) : tie, FRONT + 0.78 + x / 0.12, 0.314 + y * 0.4, { grow: 0.0148, spin: lean, ...linen }));
    if (!look.isVictim) rose(put, onBody(FRONT - 0.7, 0.352, 0.022), isVested ? '#ffffff' : '#e0315f', 0.0155);
    arms(put, look, skin, (arm) => {
      const end = aimed(put, partOf(arm.line, 0.97), arm.way);
      end(web('shirt cuff', [14, 2], (u, v) => [Math.cos(u * TAU) * 0.034, Math.sin(u * TAU) * 0.034, -0.012 + v * 0.026], { isRound: true }), trim, [0, 0, 0], linen);
      sleeve(put, arm, dye, { to: 0.93, wide: [0.053, 0.044, 0.041] });
      const cuff = aimed(put, partOf(arm.line, 0.9), arm.way);
      [0, 1, 2].forEach((i) => cuff(orb(0.0052, 7), shade(dye, 0.5), [arm.side * 0.0405, -0.006, -i * 0.0125], shiny));
    });
  },
  coat(put, pin, look, skin) {
    const { cloth: dye, trim } = look;
    const deep = shade(dye, 0.3);
    put(shell('coat', [0.2, 0.408], (angle, z) => 0.012 + 0.0014 * Math.sin(angle * 8 + z * 46), { grid: [36, 9], map: [0.84, 0.24] }), dye, [0, 0, 0], felt);
    strip(put, 'coat flap', [[FRONT - 0.26, 0.232], [FRONT - 0.28, 0.3], [FRONT - 0.36, 0.368]], 0.0036, deep, 0.0135, linen, 0.8);
    belt(put, deep, 0.226, 0.03, 0.0145, HIDE);
    pin(box(0.05, 0.042, 0.007, 0.009, 0.003), BRASS, FRONT, 0.226, { grow: 0.0205, ...brass });
    pin(box(0.032, 0.025, 0.009, 0.005, 0.002), deep, FRONT, 0.226, { grow: 0.0205, ...HIDE });
    pin(box(0.006, 0.028, 0.006, 0.002, 0.002), BRASS, FRONT + 0.02, 0.226, { grow: 0.026, ...brass });
    [[0.27, 0.2], [0.306, 0.22], [0.342, 0.25]].forEach(([z, wide]) => [-1, 1].forEach((side) => button(pin, side < 0 && z > 0.3 ? BRASS : BRASS, FRONT + side * wide, z, 0.0135, 0.0105, brass)));
    put(web('fur collar', [54, 12], (u, v) => {
      const [angle, turn] = [FRONT + u * TAU, v * TAU];
      const front = Math.max(0, Math.cos(u * TAU)) ** 3;
      const shag = 0.0032 * Math.sin(u * 27 * TAU + Math.round(v * 12) * 2.3) + 0.0026 * Math.sin(v * 5 * TAU + u * 60);
      const thick = 0.031 + shag + front * 0.004;
      const [r, z] = [0.094 + front * 0.014 + Math.cos(turn) * thick * 1.25, 0.398 - front * 0.026 + Math.sin(turn) * thick];
      return [Math.cos(angle) * r, Math.sin(angle) * r * 0.92, z];
    }, { isRound: true, map: [0.5, 0.2] }), trim, [0, 0, 0], { grain: 'crumb' });
    arms(put, look, skin, (arm) => {
      sleeve(put, arm, dye, { to: 0.93, wide: [0.056, 0.047, 0.045], options: felt });
      const cuff = aimed(put, partOf(arm.line, 0.92), arm.way);
      cuff(web('fur cuff', [32, 8], (u, v) => { const thick = 0.0155 + 0.0024 * Math.sin(u * 19 * TAU + Math.round(v * 8) * 2.1); const r = 0.041 + Math.cos(v * TAU) * thick; return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, Math.sin(v * TAU) * thick]; }, { isRound: true, map: [0.24, 0.1] }), trim, [0, 0, 0], { grain: 'crumb' });
    });
  },
  stripes(put, pin, look, skin) {
    const { cloth: dye, trim } = look;
    const [low, high, count] = [0.192, 0.4, 9];
    for (let i = 0; i < count; i += 1) {
      const [from, to] = [i, i + 1].map((k) => mix(low, high, k / count));
      put(shell(`stripe ${i}`, [from, to], (angle, z, v) => 0.0075 + 0.0016 * Math.sin(v * Math.PI) + 0.001 * Math.sin(angle * 8 + z * 50), { grid: [30, 1], map: [1.08, 0.03] }), i % 2 ? trim : dye, [0, 0, 0], knit);
    }
    put(web('ribbed hem', [64, 4], (u, v) => onBody(HALF + u * TAU, 0.172 + v * 0.03, 0.011 + 0.0024 * Math.cos(u * TAU * 32) * Math.sin(v * Math.PI)), { isRound: true, map: [1, 0.03] }), trim, [0, 0, 0], knit);
    put(web('crew neck', [48, 8], (u, v) => { const thick = 0.0145 + 0.0014 * Math.cos(u * TAU * 24); const r = 0.066 + Math.cos(v * TAU) * thick; return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r * 0.96, 0.402 + Math.sin(v * TAU) * thick * 0.9]; }, { isRound: true, map: [0.44, 0.08] }), trim, [0, 0, 0], knit);
    pin(heartOf(0.036, 0.007), look.isShe ? '#f47f6a' : '#ffd15c', FRONT + 0.42, 0.326, { grow: 0.0095, ...felt });
    hips(put, '#4f6fa8', { top: 0.19, grow: 0.004 });
    arms(put, look, skin, (arm) => {
      const parts = 7;
      const line = cutAt(arm.line, 0.95);
      for (let i = 0; i < parts; i += 1) {
        const spots = [0, 0.5, 1].map((part) => partOf(line, (i + part) / parts));
        put(tube(`ring ${arm.name} ${i}`, spots, (part) => mix(0.054, 0.042, (i + part) / parts) + 0.0016 * Math.sin(part * Math.PI), { sides: 12, steps: 3, isOpen: i > 0 }), i % 2 ? trim : dye, [0, 0, 0], knit);
      }
      aimed(put, partOf(arm.line, 0.955), arm.way)(web('ribbed cuff', [32, 3], (u, v) => { const r = 0.0415 + 0.002 * Math.cos(u * TAU * 16) + 0.002 * Math.sin(v * Math.PI); return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.012 + v * 0.026]; }, { isRound: true, map: [0.26, 0.03] }), trim, [0, 0, 0], knit);
    });
  },
  scarf(put, pin, look, skin) {
    const { cloth: dye, trim } = look;
    put(shell('jersey', [0.19, 0.412], (angle, z) => 0.0085 + 0.0015 * Math.sin(angle * 8 + z * 50), { grid: [32, 7], map: [1.08, 0.24] }), dye, [0, 0, 0], knit);
    put(web('ribbed hem', [64, 4], (u, v) => onBody(HALF + u * TAU, 0.172 + v * 0.03, 0.011 + 0.0024 * Math.cos(u * TAU * 32) * Math.sin(v * Math.PI)), { isRound: true, map: [1, 0.03] }), shade(dye, 0.12), [0, 0, 0], knit);
    [-0.34, 0.34].forEach((lean) => {
      for (let i = 0; i < 6; i += 1) {
        const z = 0.216 + i * 0.024;
        [-1, 1].forEach((side) => strip(put, `cable ${lean} ${i} ${side}`, [[FRONT + lean - side * 0.055, z - 0.012], [FRONT + lean, z, 0.004], [FRONT + lean + side * 0.055, z + 0.012]], 0.0068, pale(dye, side > 0 ? 0.12 : 0.05), 0.011, knit, 0.7));
      }
    });
    [0, 1].forEach((i) => put(web(`wrap ${i}`, [40, 10], (u, v) => {
      const [angle, turn] = [FRONT + u * TAU, v * TAU];
      const slump = Math.cos(u * TAU + i * 1.2);
      const thick = 0.029 + 0.002 * Math.sin(u * TAU * 7 + i);
      const r = 0.09 - i * 0.006 + Math.cos(turn) * thick * 1.12;
      return [Math.cos(angle) * r * 1.03, Math.sin(angle) * r, 0.374 + i * 0.04 - slump * 0.011 + Math.sin(turn) * thick * 0.86];
    }, { isRound: true, map: [0.6, 0.18] }), i ? trim : shade(trim, 0.07), [0, 0, 0], knit));
    const ends = [[FRONT + 0.36, 0.2, 0.031], [FRONT + 0.62, 0.245, 0.028]];
    ends.forEach(([angle, low, wide], i) => {
      const line = [[FRONT + 0.4, 0.372, 0.03], [angle, 0.335, 0.02 + i * 0.004], [angle + 0.02, 0.28, 0.0155 + i * 0.004], [angle + 0.05, low, 0.016 + i * 0.004]];
      strip(put, `tail ${i}`, line, wide, i ? shade(trim, 0.07) : trim, 0, knit, 0.3);
      const z = low + 0.012;
      strip(put, `tail stripe ${i}`, [[angle + 0.05 - wide * 7.4, z, 0.0165 + i * 0.004], [angle + 0.05, z, 0.026 + i * 0.004], [angle + 0.05 + wide * 7.4, z, 0.0165 + i * 0.004]], 0.0058, look.isVictim ? '#c9b8cc' : i ? pale(dye, 0.3) : dye, 0, knit, 0.5);
      for (let k = 0; k < 6; k += 1) {
        const own = angle + 0.05 + (k - 2.5) * wide * 2.9;
        put(tubeOf([onBody(own, low, 0.018 + i * 0.004), onBody(own + 0.02 * ((k % 2) - 0.5), low - 0.024, 0.021 + i * 0.004), onBody(own + 0.03 * ((k % 2) - 0.5), low - 0.043, 0.018 + i * 0.004)], (part) => 0.0042 + 0.0018 * part, { sides: 5, steps: 4 }), k % 2 ? pale(trim, 0.14) : trim, [0, 0, 0], knit);
      }
    });
    arms(put, look, skin, (arm) => {
      sleeve(put, arm, dye, { to: 0.94, wide: [0.055, 0.047, 0.043], options: knit });
      aimed(put, partOf(arm.line, 0.955), arm.way)(web('ribbed cuff', [32, 3], (u, v) => { const r = 0.0415 + 0.002 * Math.cos(u * TAU * 16) + 0.002 * Math.sin(v * Math.PI); return [Math.cos(u * TAU) * r, Math.sin(u * TAU) * r, -0.012 + v * 0.026]; }, { isRound: true, map: [0.26, 0.03] }), shade(dye, 0.12), [0, 0, 0], knit);
    });
  },
};

const LOWERS = {
  dress(put, pose, look, skin) {
    const cut = { waist: 0.226, hem: 0.088, flare: 0.196, pleats: 14, deep: 0.0125 };
    const at = skirt(put, 'dress', cut, pose, look.cloth, { band: look.trim, lace: CREAM });
    for (let i = 0; i < 26; i += 1) {
      const [u, v] = [(i * 0.381966) % 1, 0.22 + ((i * 7) % 26) / 26 * 0.56];
      const [here, right, down] = [at(u, v, 0.0014), at(u + 0.004, v, 0.0014), at(u, v + 0.01, 0.0014)];
      const [one, two] = [right.map((value, k) => value - here[k]), down.map((value, k) => value - here[k])];
      const way = [one[1] * two[2] - one[2] * two[1], one[2] * two[0] - one[0] * two[2], one[0] * two[1] - one[1] * two[0]].map((value) => value * -1);
      const isOut = way[0] * here[0] + way[1] * here[1] + way[2] * 0.12 > 0;
      put(i % 3 ? dome(7) : heartPrint(0.024), i % 3 ? pale(look.trim, 0.3) : look.trim, here, { turn: facingOut(isOut ? way : way.map((value) => -value)), size: i % 3 ? [0.0066, 0.0066, 0.0022] : 1 });
    }
    stockings(put, pose, skin, 'straps', shade(look.cloth, 0.3));
    socks(put, pose, CREAM, look.trim);
  },
  braces(put, pose, look) {
    legs(put, pose, { color: look.trim, shoes: 'boots', shoeColor: look.isOld ? '#6d3f27' : '#8a5a34', cuff: pale(look.trim, 0.2), seam: shade(look.trim, 0.3) });
  },
  apron(put, pose, look, skin) {
    if (look.isShe) {
      const cut = { waist: 0.226, hem: 0.092, flare: 0.186, pleats: 12, deep: 0.011 };
      skirt(put, 'house dress', cut, pose, look.cloth, { band: pale(look.cloth, 0.4) });
      stockings(put, pose, skin, 'clogs', '#d9705d');
      socks(put, pose, '#fef9f4', '#f8cca5');
    } else {
      hips(put, '#3f4a63', { top: 0.226, grow: 0.0055 });
      legs(put, pose, { color: '#3f4a63', shoes: 'clogs', shoeColor: '#4a5a7a', cuff: '#5a6785' });
    }
    const cut = { waist: 0.23, hem: 0.108, flare: 0.194, pleats: 10, deep: 0.009, grow: 0.011 };
    const at = skirtAt(cut, pose);
    const over = (u, v, more = 0) => at(((u - 0.5) * 0.52 + 1) % 1, v, 0.004 + more);
    put(web(`apron ${pose}`, [30, 8], (u, v) => over(u, v), { map: [0.4, 0.16] }), look.trim, [0, 0, 0], linen);
    put(web(`apron frill ${pose}`, [60, 3], (u, v) => { const [x, y, z] = over(u, 0.94 + v * 0.13, 0.002 + v * 0.006 * Math.cos(u * 58)); return [x, y, z]; }, { map: [0.5, 0.03] }), '#f8cca5', [0, 0, 0], linen);
    put(web(`apron pocket ${pose}`, [12, 5], (u, v) => { const own = u * 2 - 1; return over(0.5 + own * 0.17, 0.4 + v * 0.36 + (v > 0.9 ? -0.05 * own * own : 0), 0.0045); }, { map: [0.1, 0.06] }), '#f8cca5', [0, 0, 0], linen);
    put(tubeOf([-1, -0.5, 0, 0.5, 1].map((own) => over(0.5 + own * 0.17, 0.4, 0.0055)), 0.004, { sides: 5, steps: 9 }), CREAM);
  },
  suit(put, pose, look) {
    legs(put, pose, { color: shade(look.cloth, 0.1), wide: [0.06, 0.052, 0.049], shoes: 'shine', shoeColor: look.isVictim ? '#8d8298' : '#3a2230', isCreased: true });
  },
  coat(put, pose, look) {
    const cut = {
      waist: 0.23, hem: 0.092, flare: 0.186, pleats: 7, deep: 0.0095, gap: 0.09, grow: 0.0135,
    };
    skirt(put, 'coat', cut, pose, look.cloth, { options: felt, band: shade(look.cloth, 0.14), bandFrom: 0.93 });
    legs(put, pose, { color: '#4a3548', options: knit, wide: [0.042, 0.038, 0.034], shoes: 'boots', shoeColor: '#7a3f2a' });
  },
  stripes(put, pose, look) {
    hips(put, '#4f6fa8', { top: 0.19, grow: 0.004 });
    legs(put, pose, { color: '#4f6fa8', shoes: 'sneakers', shoeColor: look.trim, cuff: '#8fa9d4', seam: '#ffd9a0' });
  },
  scarf(put, pose, look) {
    if (look.isShe) {
      const cut = {
        waist: 0.2, hem: 0.1, flare: 0.178, pleats: 13, deep: 0.0105, grow: 0.004, sharp: 0.45,
      };
      const dye = look.isVictim ? '#b7a6bd' : shade(look.trim, 0.12, '#42312c');
      skirt(put, 'pleated', cut, pose, dye, { band: pale(dye, 0.45), bandFrom: 0.78 });
      stockings(put, pose, look.isVictim ? '#9a8ba6' : '#5a4458', 'boots', look.isVictim ? '#8d7f98' : '#8a4a34', knit);
    } else {
      hips(put, '#5a4a3a', { top: 0.19, grow: 0.004 });
      legs(put, pose, { color: '#6d5a44', shoes: 'boots', shoeColor: '#7a4a2e', cuff: '#8a7458', seam: '#4f4030' });
    }
  },
};

const HELD = {
  book(put, [x, y, z]) {
    book(put, [x - 0.026, y - 0.05, z + 0.026], '#2f7f86', { tall: 0.13, deep: 0.1, thick: 0.034, turn: [0.1, 0, 0.3], isFlat: true });
    book(put, [x - 0.024, y - 0.048, z + 0.054], '#ffb84a', { tall: 0.11, deep: 0.086, thick: 0.022, turn: [0.1, 0, 0.12], isFlat: true });
  },
  spoon(put, [x, y, z]) {
    put(tube('ladle', [[0, 0, -0.06], [0, 0, 0.04], [0, -0.012, 0.13]], 0.0066, { sides: 6, steps: 6 }), WOODS.light, [x, y - 0.026, z + 0.006], wood);
    put(orb(1, 12), WOODS.light, [x, y - 0.042, z + 0.155], { size: [0.0255, 0.011, 0.034], turn: [-0.14, 0, 0], ...wood });
    put(orb(1, 10), WOODS.warm, [x, y - 0.048, z + 0.156], { size: [0.0185, 0.0085, 0.0265], turn: [-0.14, 0, 0], ...wood });
  },
  whisk(put, [x, y, z]) {
    put(drum(0.0105, 0.0085, 0.1, 9, 0.003), '#d9705d', [x, y - 0.026, z + 0.0], shiny);
    [0, 1, 2, 3].forEach((i) => put(tube('wire', [[0, 0, 0.05], [0.026, 0, 0.1], [0.022, 0, 0.142], [0, 0, 0.158], [-0.022, 0, 0.142], [-0.026, 0, 0.1], [0, 0, 0.05]], 0.0022, { sides: 4, steps: 18 }), STEEL, [x, y - 0.026, z], { turn: [0, 0, i * 0.785], ...brass }));
  },
  bag(put, [x, y, z]) {
    const at = [x + 0.012, y - 0.03, z - 0.102];
    put(web('handbag', [28, 8], (u, v) => { const r = Math.min(1, Math.sin(v * Math.PI) * 1.9) ** 0.6; const wide = 0.056 - v * 0.012; return [Math.sign(Math.cos(u * TAU)) * Math.abs(Math.cos(u * TAU)) ** 0.7 * wide * r, Math.sin(u * TAU) * 0.027 * r, v * 0.082]; }, { isRound: true }), '#ffd27a', at, { turn: [0, 0, 0.5], ...HIDE });
    put(web('bag flap', [12, 5], (u, v) => { const own = u * 2 - 1; const reach = 0.046 * (1 - 0.36 * v ** 2); return [own * reach, -0.0285 + 0.012 * (1 - v) * (v < 0.3 ? 1 : 0.4) - 0.001, 0.08 - v * (0.05 - 0.018 * own * own)]; }), '#e8a93c', at, { turn: [0, 0, 0.5], ...HIDE });
    put(heartOf(0.02, 0.005, 0.002), BRASS, [at[0] + 0.0165, at[1] - 0.0275, at[2] + 0.034], { turn: [HALF, 0, 0.5, 'ZYX'], ...brass });
    put(tube('bag handle', [[-0.036, 0, 0.07], [-0.028, 0, 0.115], [0, 0, 0.134], [0.028, 0, 0.115], [0.036, 0, 0.07]], 0.0056, { sides: 6, steps: 14 }), '#7b2229', at, { turn: [0, 0, 0.5], ...HIDE });
  },
  flower(put, [x, y, z]) {
    [['#ffffff', 0, 0], ['#ffd15c', 0.028, 0.01], ['#f7c497', -0.026, 0.006], ['#ffffff', 0.006, 0.026], ['#ffb04a', 0.0, -0.026]].forEach(([color, dx, dy], i) => {
      const top = [x + dx * 1.2, y - 0.04 + dy, z + 0.118 - Math.abs(dx) * 0.5];
      put(tubeOf([[x, y - 0.026, z - 0.045], [x, y - 0.026, z + 0.03], top], 0.0032, { sides: 4, steps: 6 }), '#5a9a4a');
      flower(put, top, color, 0.03, { petals: 8, lean: [0.5 - dy * 14, dx * 14] });
    });
    [0, 1.9, 3.6, 5].forEach((angle, i) => leaf(put, [x, y - 0.03, z + 0.044], [0, -0.5, angle], 0.052, i % 2 ? '#5a9a4a' : '#7cc24d'));
    bow(put, [x, y - 0.05, z + 0.03], '#f5bb89', 0.03, [HALF, 0, 0]);
  },
  cane(put, [x, y, z]) {
    put(tubeOf([[x, y - 0.034, 0.01], [x, y - 0.03, z * 0.6], [x, y - 0.026, z + 0.012]], 0.0088, { sides: 8, steps: 5 }), '#4a2a1e', [0, 0, 0], shiny);
    put(orb(0.0225, 14), BRASS, [x, y - 0.026, z + 0.032], brass);
    put(hoop(0.0105, 0.0042, 12), BRASS, [x, y - 0.0268, z - 0.03], brass);
    put(drum(0.0112, 0.0118, 0.022, 9, 0.003), BRASS, [x, y - 0.034, 0.012], brass);
  },
};

export function drawBody(put, look, skin) {
  put(tube('neck', [[0, 0.004, 0.385], [0, 0.004, 0.44], [0, -0.004, 0.49]], 0.05, { sides: 14, steps: 4 }), shade(skin, 0.06, '#a04a30'), [0, 0, 0], SKIN);
  OUTFITS[look.outfit](put, pinned(put), look, skin);
  if (look.holds) {
    const [, [x, y, z]] = POSES.hold[0];
    HELD[look.holds](put, [x, y - 0.004, z + 0.002]);
  }
}
export const drawLower = (put, look, skin, pose) => LOWERS[look.outfit](put, pose, look, skin);
export { DROP };
