import { SIZE, WAYS } from './rules-room.js';
import { blank } from '../base/table-stage.js';
import { slab } from '../base/table-set.js';
import { tubeOf } from '../base/model-parts.js';
import { book, IRON, straw } from '../base/model-trinkets.js';
import { drawIcon } from './room-icons.js';
import { DARKS, face, shadeOf } from './room-paint.js';
import {
  BRASS, brass, box, cloth, desk, drawer, drawKey, drum, fair, FRONT, HALF, heartOf, hoop, hueName, HUES, judge, knob, lamp, medal, metal, METAL, mix, nookOf, openWith, orb, paintDigits, pale, reader, repaint, shiny, slideOut, spun, STEEL, stud, TAU, THREE, tint, UPRIGHT, web, wheel, wood,
} from './room-parts.js';

const PITCHES = [0, 2, 4, 7, 9, 12];
export const pitchOf = (note) => 2 ** (PITCHES[note] / 12);
export const GLYPH_NAMES = {
  heart: 'corazón', star: 'estrella', drop: 'gota', sun: 'sol', cloud: 'nube', boat: 'barco', flower: 'flor', umbrella: 'sombrilla', spiral: 'espiral', waves: 'olas', hourglass: 'reloj de arena', branch: 'rama', ladder: 'escalera', knot: 'nudo', arrow: 'flecha', eye: 'ojo',
};

function chest(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { digits, colors } = lock.answer;
  const [w, d, h] = [1.24, 0.74, 0.5];
  const rim = 0.56;
  kit.part(root, (put) => {
    put(box(w + 0.05, d + 0.05, 0.09, 0.03, 0.014), tint(theme.wood, 0.3), [0, 0, 0.045], wood);
    const wall = 0.045;
    [[0, -d / 2 + wall / 2, w, wall], [0, d / 2 - wall / 2, w, wall], [-w / 2 + wall / 2, 0, wall, d], [w / 2 - wall / 2, 0, wall, d]].forEach(([x, y, a, b]) => put(box(a, b, rim - 0.072, 0.012, 0.006), theme.wood, [x, y, 0.035 + rim / 2], wood));
    put(box(w - 0.08, d - 0.08, 0.02, 0.01, 0.004), tint(theme.wood, 0.3), [0, 0, 0.1], wood);
    put(web('chest velvet', [14, 10], (u, v) => [(u - 0.5) * (w - 0.1), (v - 0.5) * (d - 0.1), 0.012 * Math.sin(u * 15) * Math.cos(v * 11)]), theme.tint, [0, 0, 0.34], cloth);
    [-0.44, 0.44].forEach((x) => {
      [-1, 1].forEach((side) => put(box(0.085, 0.03, rim - 0.082, 0.01, 0.006), IRON, [x, side * (d / 2 - 0.004), 0.04 + rim / 2], metal));
      [-0.036, 0, 0.036].forEach((along) => put(drum(0.021, 0.021, 0.033, 18, 0.004), along ? IRON : BRASS, [x + along, d / 2 + 0.012, rim], { turn: [0, HALF, 0], ...metal }));
      [0.14, 0.28, 0.42].forEach((z) => stud(put, [x, -d / 2 - 0.014, z], 0.013, { turn: FRONT }));
    });
    [[-1, -1], [1, -1]].forEach(([x, y]) => put(box(0.06, 0.06, rim - 0.084, 0.012, 0.006), BRASS, [x * (w / 2 - 0.018), y * (d / 2 - 0.018), 0.04 + rim / 2], brass));
    [-1, 1].forEach((side) => {
      put(hoop(0.075, 0.013, 24), BRASS, [side * (w / 2 + 0.03), 0, 0.3], { turn: [0, HALF, 0], ...brass });
      put(box(0.02, 0.1, 0.05, 0.01, 0.005), BRASS, [side * (w / 2 + 0.008), 0, 0.37], brass);
    });
  });
  const hinge = kit.group(root, { at: [0, d / 2, rim] });
  const lid = web(`chest lid ${w}`, [1, 18], (u, v) => {
    const angle = v * Math.PI;
    return [(u - 0.5) * w, -Math.cos(angle) * (d / 2), Math.sin(angle) ** 0.8 * 0.27];
  });
  kit.part(hinge, (put) => {
    put(lid, theme.wood, [0, -d / 2, 0], { ...wood, map: [w, 1] });
    put(lid, tint(theme.wood, 0.35), [0, -d / 2, -0.004], { size: [0.98, 0.95, 0.93], ...wood });
    const half = new THREE.Shape();
    for (let i = 0; i <= 18; i += 1) half.lineTo(-Math.cos((i / 18) * Math.PI) * (d / 2), Math.sin((i / 18) * Math.PI) ** 0.8 * 0.27);
    [-1, 1].forEach((side) => put(slab(half, 0.03, 0.004, { segments: 1, curve: 4 }), tint(theme.wood, 0.1), [side * (w / 2 - 0.015), -d / 2, 0], { turn: [HALF, 0, HALF, 'ZYX'], ...wood }));
    [-0.44, 0.44].forEach((x) => {
      put(lid, IRON, [x, -d / 2, 0.003], { size: [0.085 / w, 1.012, 1.014], ...metal });
      [0.25, 0.5, 0.75].forEach((part) => stud(put, [x, -d / 2 - Math.cos(part * Math.PI) * (d / 2) * 1.02, Math.sin(part * Math.PI) ** 0.8 * 0.28 + 0.008], 0.013));
    });
    put(box(w, 0.03, 0.04, 0.01, 0.006), tint(theme.wood, 0.2), [0, -d + 0.008, 0.02], wood);
  });
  medal(ctx, hinge, [0, -d - 0.005, 0.13], { turn: [HALF - 0.42, 0, 0], size: 0.18 });

  const plate = kit.group(root, { at: [0, -d / 2 - 0.035, 0.3] });
  kit.part(plate, (put) => {
    put(box(0.68, 0.07, 0.36, 0.05, 0.016), BRASS, [0, 0.005, 0], brass);
    put(box(0.6, 0.03, 0.2, 0.02, 0.006), '#3a1a2e', [0, -0.026, -0.03], { bin: 'gloss' });
    [[-0.3, 0.14], [0.3, 0.14], [-0.3, -0.14], [0.3, -0.14]].forEach(([x, z]) => stud(put, [x, -0.032, z], 0.014, { turn: FRONT, bin: 'metal' }));
    if (colors) colors.forEach((color, i) => {
      put(orb(0.026, 18), HUES[color], [(i - 1.5) * 0.137, -0.036, 0.118], { size: [1, 0.6, 1], ...shiny });
      put(hoop(0.027, 0.006, 22), pale(BRASS, 0.35), [(i - 1.5) * 0.137, -0.034, 0.118], { turn: FRONT, ...brass });
    });
    else {
      put(hoop(0.036, 0.007, 26), '#fff6e8', [0, -0.034, 0.118], { turn: FRONT, ...shiny });
      put(box(0.006, 0.008, 0.026, 0.002, 0.001), '#fff6e8', [0, -0.036, 0.128], shiny);
      put(box(0.02, 0.008, 0.006, 0.002, 0.001), '#fff6e8', [0.008, -0.036, 0.117], shiny);
      [-0.066, 0.066].forEach((z) => put(orb(0.011, 9), '#fff6e8', [0, -0.05, -0.03 + z * 0.5], shiny));
    }
  });
  const strip = kit.print(stage.painting('room digits', paintDigits));
  let isOpen = false;
  const tried = new Set();
  const trial = judge(ctx, {
    isRight: () => wheels.every((own, i) => own.value === digits[i]),
    isTried: () => tried.size > 2,
    shake(by) { hinge.rotation.x = Math.min(0, by) * 0.05; },
  });
  const check = (id) => {
    tried.add(id);
    trial.ask();
  };
  const wheels = digits.map((_, i) => wheel(ctx, plate, {
    at: [(i - 1.5) * 0.137, -0.012, -0.03], radius: 0.088, wide: 0.116, count: 10, tip: 0.3, material: strip, id: `w${i}`, label: `Rueda ${i + 1}${colors ? `, ${hueName[colors[i]]}` : ''}`, onHold: trial.hold, onRest: check,
  }));
  reader(ctx, plate, { at: [0, -0.012, -0.03], radius: 0.088, wide: 0.116, count: 10, places: digits.map((_, i) => (i - 1.5) * 0.137), thick: 0.0036, tip: 0.3 });
  return {
    focus: { at: [0, -d / 2, 0.36], size: [1.02, 0.72], tilt: 1.16 },
    grips: () => (isOpen ? [] : wheels.map(({ grip }) => ({ ...grip, within: plate }))),
    nook: nookOf(root, [0, 0.02, 0.44]),
    async open(isQuick) {
      isOpen = true;
      trial.isDone = true;
      wheels.forEach((own, i) => own.set(digits[i], true));
      if (!isQuick) {
        hear('latch', 0.9);
        await stage.tween(200, (part) => { plate.rotation.x = -part * 0.5; plate.position.z = 0.3 - part * 0.05; });
        hear('wood-creak', 0.5, 0.9);
      }
      plate.rotation.x = -0.5;
      plate.position.z = 0.25;
      await openWith(ctx, hinge, 'x', -1.9, { isQuick, long: 900 });
    },
  };
}

export function drawDial(put) {
  put(drum(0.13, 0.12, 0.06, 40, 0.012), '#3a2438', [0, -0.03, 0], { turn: FRONT, ...shiny });
  for (let i = 0; i < 20; i += 1) put(drum(0.013, 0.013, 0.05, 8, 0.004), '#55364f', [Math.sin((i / 20) * TAU) * 0.127, -0.03, Math.cos((i / 20) * TAU) * 0.127], { turn: FRONT, ...shiny });
  put(drum(0.082, 0.078, 0.02, 34, 0.006), BRASS, [0, -0.068, 0], { turn: FRONT, ...brass });
  put(box(0.02, 0.012, 0.056, 0.006, 0.004), '#ff5c93', [0, -0.066, 0.1], shiny);
}
function safe(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { turns } = lock.answer;
  const [w, d, h, up] = [0.98, 0.72, 0.92, 0.22];
  const coat = theme.tint;
  kit.part(root, (put) => {
    put(box(w + 0.12, d + 0.1, 0.06, 0.03, 0.014), theme.wood, [0, 0, up - 0.03], wood);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => put(spun('safe foot', [[0, 0], [0.06, 0], [0.07, 0.03], [0.045, 0.08], [0.065, 0.13], [0.065, 0.165], [0, 0.165]], 18), tint(theme.wood, 0.2), [x * (w / 2 - 0.05), y * (d / 2 - 0.05), 0], wood));
    const thick = 0.07;
    put(box(w, d, thick, 0.04, 0.02), coat, [0, 0, up + thick / 2], { bin: 'gloss' });
    put(box(w, d, thick, 0.04, 0.02), coat, [0, 0, up + h - thick / 2], { bin: 'gloss' });
    [-1, 1].forEach((side) => put(box(thick, d, h - 0.04, 0.02, 0.016), coat, [side * (w / 2 - thick / 2), 0, up + h / 2], { bin: 'gloss' }));
    put(box(w - 0.04, 0.05, h - 0.04, 0.01, 0.006), tint(coat, 0.2), [0, d / 2 - 0.03, up + h / 2], { bin: 'gloss' });
    put(box(w - 0.16, d - 0.14, 0.03, 0.01, 0.004), '#5b2448', [0, 0.02, up + 0.09], cloth);
    put(box(w - 0.16, d - 0.2, 0.024, 0.006, 0.004), tint(coat, 0.35), [0, 0.04, up + 0.62], { bin: 'gloss' });
    [[-0.24, 0, 0.19, 0.1], [0.02, 0.03, 0.14, 0.16], [0.25, -0.01, 0.17, 0.12]].forEach(([x, y, across, tall], i) => {
      const z = up + 0.632 + tall / 2;
      const [paper, ribbon] = [['#f2d9a4', '#c4508a'], ['#b9d8c2', '#d98b3c'], ['#f0c3d6', '#5b3a8c']][i];
      put(box(across, 0.17, tall - 0.03, 0.012, 0.008), paper, [x, y, z - 0.015], shiny);
      put(box(across + 0.014, 0.184, 0.034, 0.012, 0.007), tint(paper, 0.1), [x, y, z + tall / 2 - 0.016], shiny);
      put(box(0.026, 0.188, tall + 0.004, 0.005, 0.004), ribbon, [x, y, z + 0.001], cloth);
      [-1, 1].forEach((side) => put(orb(0.017, 12), ribbon, [x + side * 0.018, y, z + tall / 2 + 0.012], { size: [1.3, 0.8, 0.8], turn: [0, side * 0.4, 0], ...cloth }));
    });
    [-1, 1].forEach((side) => put(box(0.03, 0.02, h - 0.1, 0.006, 0.005), BRASS, [side * (w / 2 - 0.03), -d / 2 - 0.004, up + h / 2], brass));
  });
  medal(ctx, root, [0, 0, up + h + 0.13], { size: 0.2, isStanding: true });
  kit.part(root, (put) => {
    put(box(0.1, 0.05, 0.04, 0.01, 0.008), BRASS, [0, 0.01, up + h + 0.02], brass);
  });
  const hinge = kit.group(root, { at: [-w / 2 + 0.05, -d / 2 + 0.01, up + h / 2] });
  const door = kit.group(hinge, { at: [w / 2 - 0.05, -0.02, 0] });
  const [dw, dh] = [w - 0.13, h - 0.13];
  kit.part(door, (put) => {
    put(box(dw, 0.07, dh, 0.04, 0.018), pale(coat, 0.07), [0, 0, 0], { bin: 'gloss' });
    put(box(dw - 0.1, 0.02, dh - 0.1, 0.03, 0.008), coat, [0, -0.034, 0], { bin: 'gloss' });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, z]) => stud(put, [x * (dw / 2 - 0.035), -0.04, z * (dh / 2 - 0.035)], 0.014, { turn: FRONT }));
    [0.26, -0.26].forEach((z) => put(drum(0.026, 0.026, 0.13, 12, 0.006), BRASS, [-dw / 2 - 0.018, -0.02, z], brass));
    put(drum(0.185, 0.185, 0.02, 44, 0.006), STEEL, [0, -0.046, -0.1], { turn: FRONT, bin: 'metal' });
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * TAU;
      put(box(i % 5 ? 0.006 : 0.011, 0.006, i % 5 ? 0.02 : 0.03, 0.001, 0.001), i ? '#3a2438' : '#d8245c', [Math.sin(angle) * 0.162, -0.057, -0.1 + Math.cos(angle) * 0.162], { turn: [0, angle, 0] });
    }
    put(box(0.6, 0.03, 0.19, 0.03, 0.01), BRASS, [0, -0.04, 0.23], brass);
    put(box(dw - 0.14, 0.016, dh - 0.14, 0.03, 0.006), tint(coat, 0.16), [0, 0.038, 0], { bin: 'gloss' });
    put(box(0.05, 0.018, 0.56, 0.01, 0.006), pale(STEEL, 0.1), [dw / 2 - 0.15, 0.054, 0], metal);
    [0.2, 0, -0.2].forEach((z) => {
      put(drum(0.019, 0.019, 0.12, 18, 0.005), STEEL, [dw / 2 - 0.095, 0.06, z], { turn: [0, HALF, 0], ...metal });
      put(box(0.045, 0.034, 0.055, 0.008, 0.006), BRASS, [dw / 2 - 0.085, 0.056, z], brass);
    });
  });
  const shown = blank(768, 224, () => {});
  const screen = stage.picture(shown);
  kit.decal(door, kit.print(screen, { isLit: false }), [0.56, 0.163], { at: [0, -0.0565, 0.23], turn: UPRIGHT });
  const dial = kit.group(door, { at: [0, -0.058, -0.1] });
  kit.part(dial, drawDial);
  const axle = kit.part(door, (put) => {
    put(drum(0.03, 0.03, 0.07, 18, 0.006), STEEL, [0, -0.085, -0.1], { turn: FRONT, ...metal });
    put(box(0.026, 0.02, 0.026, 0.002, 0.003), STEEL, [0, -0.128, -0.1], metal);
  }, { at: [0, 0, 0] });
  const lever = kit.group(door, { at: [0.3, -0.06, -0.1] });
  kit.part(lever, (put) => {
    put(drum(0.042, 0.042, 0.036, 24, 0.008), BRASS, [0, -0.01, 0], { turn: FRONT, ...brass });
    put(box(0.036, 0.034, 0.21, 0.014, 0.012), BRASS, [0, -0.036, -0.08], brass);
    put(orb(0.032, 16), '#3a2438', [0, -0.036, -0.195], shiny);
  });
  let windows = [];
  let isOpen = false;
  let isNew = true;
  const draw = () => repaint(ctx, screen, (brush, width, height) => {
    brush.fillStyle = '#2c1230';
    brush.fillRect(0, 0, width, height);
    [0, 1, 2].forEach((i) => {
      const x = (i + 0.5) * (width / 3);
      brush.fillStyle = '#fff4e2';
      brush.beginPath();
      brush.roundRect(x - 116, 22, 232, height - 44, 26);
      brush.fill();
      const own = windows[i];
      brush.fillStyle = own ? '#4a1238' : 'rgba(74, 18, 56, .22)';
      brush.textAlign = 'center';
      brush.textBaseline = 'middle';
      brush.font = face(118, 800);
      if (!own) {
        brush.fillText('–', x, height / 2);
        return;
      }
      brush.fillText(String(Math.abs(own.signed)), x + (own.signed < 0 ? 42 : -42), height / 2 + 8);
      const way = Math.sign(own.signed);
      if (!way) return;
      brush.strokeStyle = '#e0245e';
      brush.fillStyle = '#e0245e';
      brush.lineWidth = 14;
      const [from, to] = [x + way * 18, x + way * 74];
      brush.beginPath();
      brush.moveTo(from, height / 2);
      brush.lineTo(to, height / 2);
      brush.stroke();
      brush.beginPath();
      brush.moveTo(to + way * 26, height / 2);
      brush.lineTo(to - way * 6, height / 2 - 30);
      brush.lineTo(to - way * 6, height / 2 + 30);
      brush.fill();
    });
  });
  const trial = judge(ctx, {
    isRight: () => windows.length === turns.length && windows.every(({ signed }, i) => signed === turns[i].way * turns[i].steps),
    isTried: () => !isHeld && windows.length === turns.length,
    shake(by) { lever.rotation.y = by * 0.16; },
  });
  let spare = 0;
  let isHeld = false;
  const count = (way) => {
    const last = windows.at(-1);
    if (isNew) {
      isNew = false;
      if (!last || (last.signed && Math.sign(last.signed) !== way)) {
        if (windows.length === 3) windows = [];
        windows.push({ signed: 0 });
      }
    }
    windows.at(-1).signed += way;
    hear('button', 0.42, way > 0 ? 1.34 : 1.18);
    draw();
    trial.ask();
  };
  const rest = () => {
    const to = Math.round(dial.rotation.y / (TAU / 20)) * (TAU / 20);
    const from = dial.rotation.y;
    spare = 0;
    isHeld = false;
    if (windows.length === turns.length) trial.ask();
    stage.tween(120, (part) => { dial.rotation.y = mix(from, to, part); });
  };
  const turnBy = (by) => {
    dial.rotation.y += by;
    spare += by;
    const step = TAU / 20;
    while (Math.abs(spare) >= step * 0.62) {
      const way = Math.sign(spare);
      spare -= way * step;
      count(way);
    }
    stage.stir();
  };
  const reset = async () => {
    windows = [];
    isNew = true;
    trial.hold();
    draw();
    hear('latch', 0.6, 0.86);
    await stage.tween(260, (part) => { lever.rotation.y = Math.sin(part * Math.PI) * 0.7; });
  };
  draw();
  const fit = (isQuick) => {
    dial.visible = true;
    axle.visible = false;
    if (isQuick) return Promise.resolve();
    return stage.tween(420, (part) => { dial.position.y = mix(-0.4, -0.058, part); dial.rotation.y = (1 - part) * -2; });
  };
  dial.visible = !ctx.needsHere;
  axle.visible = ctx.needsHere;
  return {
    focus: { at: [0, -d / 2 - 0.03, up + h / 2 + 0.03], size: [1.02, 0.98], tilt: 1.2 },
    fit,
    fitAt: { group: door, at: [0, -0.1, -0.1] },
    grips: () => (isOpen || !dial.visible ? [] : [
      {
        id: 'dial', at: [0, -0.1, -0.1], within: door, r: 0.17, label: () => `Perilla: ${windows.map(({ signed }) => `${Math.abs(signed)} a la ${signed > 0 ? 'derecha' : 'izquierda'}`).join(', ') || 'sin mover'}`, take() { isNew = true; isHeld = true; spare = 0; }, spin: turnBy, end: rest,
        key([x]) {
          if (!x) return;
          if (windows.length && windows.at(-1).signed && Math.sign(windows.at(-1).signed) !== x) isNew = true;
          dial.rotation.y += (x * TAU) / 20;
          count(x);
        },
      },
      { id: 'lever', at: [0.3, -0.08, -0.18], within: door, r: 0.09, label: () => 'Palanca: empezar de nuevo', tap: reset },
    ]),
    nook: nookOf(root, [0, -0.02, up + 0.22]),
    async open(isQuick) {
      isOpen = true;
      trial.isDone = true;
      windows = turns.map(({ way, steps }) => ({ signed: way * steps }));
      draw();
      if (!isQuick) {
        hear('latch', 1);
        await stage.tween(300, (part) => { lever.rotation.y = -part * 1.2; });
        hear('wood-low', 0.5, 0.8);
      } else lever.rotation.y = -1.2;
      await openWith(ctx, hinge, 'z', -2, { isQuick, long: 1000 });
    },
  };
}

function drums(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { set, symbols, start } = lock.answer;
  const [w, z] = [1.44, 1.5];
  kit.part(root, (put) => {
    put(box(w, 0.2, 0.74, 0.05, 0.02), theme.wood, [0, -0.1, z], wood);
    put(box(w - 0.12, 0.05, 0.62, 0.04, 0.014), tint(theme.wood, 0.25), [0, -0.19, z], wood);
    put(box(w + 0.1, 0.27, 0.07, 0.03, 0.018), fair(theme.wood, 0.08), [0, -0.125, z + 0.39], wood);
    put(box(w + 0.04, 0.24, 0.05, 0.03, 0.014), fair(theme.wood, 0.08), [0, -0.115, z - 0.38], wood);
    [-1, 0, 1].forEach((i) => put(box(0.04, 0.14, 0.52, 0.01, 0.008), BRASS, [i * 0.31, -0.19, z - 0.02], brass));
    [-0.63, 0.63].forEach((x) => put(box(0.05, 0.14, 0.52, 0.012, 0.01), BRASS, [x, -0.19, z - 0.02], brass));
    [-1, 1].forEach((side) => {
      put(orb(0.05, 20), BRASS, [side * (w / 2 - 0.04), -0.12, z + 0.47], brass);
      put(drum(0.03, 0.04, 0.04, 18), BRASS, [side * (w / 2 - 0.04), -0.12, z + 0.43], brass);
    });
    put(box(0.78, 0.3, 0.34, 0.03, 0.014), theme.wood, [0, -0.15, z - 0.6], wood);
    put(box(0.86, 0.36, 0.04, 0.03, 0.014), fair(theme.wood, 0.08), [0, -0.17, z - 0.79], wood);
    put(box(0.62, 0.02, 0.24, 0.02, 0.006), '#3a1a2e', [0, -0.298, z - 0.6], cloth);
  });
  medal(ctx, root, [0, -0.255, z + 0.51], { size: 0.21 });
  kit.part(root, (put) => put(box(0.28, 0.1, 0.16, 0.05, 0.02), theme.wood, [0, -0.17, z + 0.49], wood));
  const hinge = kit.group(root, { at: [0, -0.31, z - 0.72] });
  kit.part(hinge, (put) => {
    put(box(0.64, 0.03, 0.25, 0.02, 0.008), fair(theme.wood, 0.12), [0, 0, 0.125], wood);
    put(box(0.5, 0.016, 0.14, 0.02, 0.006), theme.tint, [0, -0.018, 0.115], shiny);
    put(box(0.46, 0.012, 0.1, 0.014, 0.004), fair(theme.tint, 0.05), [0, -0.024, 0.115], shiny);
    put(heartOf(0.07, 0.008), '#fff6e8', [0, -0.032, 0.115], { turn: UPRIGHT, ...shiny });
    knob(put, [0, -0.02, 0.215], 0.018);
  });
  const strip = kit.print(blank(set.length * 200, 200, (brush) => set.forEach((name, i) => {
    const coat = brush.createLinearGradient(i * 200, 0, (i + 1) * 200, 0);
    [[0, '#d9c4a8'], [0.1, i % 2 ? '#fff3df' : '#ffe6ee'], [0.9, i % 2 ? '#fff3df' : '#ffe6ee'], [1, '#cfb798']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(i * 200, 0, 200, 200);
    brush.save();
    brush.translate(i * 200 + 100, 100);
    brush.rotate(-HALF);
    drawIcon(brush, name, 0, 0, 142, '#4a1238');
    brush.restore();
  })));
  let isOpen = false;
  const tried = new Set();
  const trial = judge(ctx, {
    isRight: () => wheels.every((own, i) => own.value === symbols[i]),
    isTried: () => tried.size > 2,
    shake(by) { hinge.rotation.x = Math.max(0, by) * 0.09; },
  });
  const check = (id) => {
    tried.add(id);
    trial.ask();
  };
  const wheels = symbols.map((_, i) => wheel(ctx, root, {
    at: [(i - 1.5) * 0.31, -0.15, z - 0.02], radius: 0.2, wide: 0.25, count: set.length, material: strip, start: start[i], id: `d${i}`, label: `Tambor ${i + 1}`, name: (value) => GLYPH_NAMES[set[value]], onHold: trial.hold, onRest: check, tooth: 'wood-clack',
  }));
  reader(ctx, root, { at: [0, -0.15, z - 0.02], radius: 0.2, wide: 0.25, count: set.length, places: symbols.map((_, i) => (i - 1.5) * 0.31), thick: 0.0065 });
  return {
    focus: { at: [0, -0.2, z - 0.1], size: [1.56, 1.32], tilt: 1.32 },
    grips: () => (isOpen ? [] : wheels.map(({ grip }) => grip)),
    nook: nookOf(root, [0, -0.36, z - 0.58]),
    async open(isQuick) {
      isOpen = true;
      trial.isDone = true;
      wheels.forEach((own, i) => own.set(symbols[i], true));
      if (!isQuick) hear('latch', 0.9);
      await openWith(ctx, hinge, 'x', 1.75, { isQuick, long: 760 });
    },
  };
}

export function drawTome(put, color, { tall, deep, thick }) {
  const cover = HUES[color];
  const dark = DARKS[color];
  put(box(thick, 0.03, tall, 0.03, 0.012), cover, [0, 0.016, tall / 2], { grain: 'hide' });
  [-1, 1].forEach((side) => put(box(0.012, deep, tall, 0.004, 0.004), cover, [side * (thick / 2 - 0.006), deep / 2 + 0.01, tall / 2], { grain: 'hide' }));
  put(box(thick - 0.02, deep - 0.02, tall - 0.03, 0.004, 0.003), '#fbf1dc', [0, deep / 2 + 0.012, tall / 2], straw);
  [0.09, 0.16, 0.84, 0.91].forEach((part) => put(box(thick + 0.004, 0.012, 0.014, 0.004, 0.003), BRASS, [0, 0.003, tall * part], brass));
  put(box(thick - 0.045, 0.012, 0.13, 0.014, 0.004), dark, [0, 0.002, tall * 0.5], { grain: 'hide' });
  put(orb(0.024, 14), BRASS, [0, -0.002, tall * 0.5], { size: [1, 0.4, 1], ...brass });
}
function books(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { shelf, order, missing } = lock.answer;
  const [w, d, h] = [1.56, 0.38, 2.2];
  const level = 1.12;
  const some = (i, k) => ((i * 37 + k * 71 + lock.id * 13) % 29) / 29;
  kit.part(root, (put) => {
    put(box(w - 0.04, 0.074, h - 0.1, 0.006, 0.004), tint(theme.wood, 0.28), [0, -0.04, h / 2], wood);
    [-1, 1].forEach((side) => {
      put(box(0.06, d, h, 0.01, 0.01), theme.wood, [side * (w / 2 - 0.03), -d / 2, h / 2], wood);
      put(box(0.075, 0.03, h - 0.1, 0.01, 0.008), fair(theme.wood, 0.1), [side * (w / 2 - 0.03), -d - 0.004, h / 2], wood);
    });
    put(box(w + 0.12, d + 0.09, 0.08, 0.02, 0.02), fair(theme.wood, 0.08), [0, -d / 2 - 0.02, h + 0.02], wood);
    put(box(w + 0.04, d + 0.04, 0.12, 0.02, 0.014), tint(theme.wood, 0.12), [0, -d / 2 - 0.01, 0.06], wood);
    [0.62, level, 1.72].forEach((z) => put(box(w - 0.1, d - 0.03, 0.045, 0.006, 0.008), fair(theme.wood, 0.04), [0, -d / 2 - 0.005, z - 0.0225], wood));
    put(box(w - 0.1, 0.018, 0.05, 0.006, 0.006), BRASS, [0, -d + 0.004, level - 0.026], brass);
    [[1.72, 0.4], [0.0, 0]].forEach(([z, high], row) => {
      if (row) return;
      let x = -w / 2 + 0.11;
      for (let i = 0; x < w / 2 - 0.16; i += 1) {
        const thick = 0.05 + some(i, 1) * 0.05;
        if (i % 7 === 4) {
          put(orb(0.075, 22), theme.tint, [x + 0.09, -0.18, z + 0.1], shiny);
          put(drum(0.05, 0.06, 0.03, 20), BRASS, [x + 0.09, -0.18, z + 0.016], brass);
          x += 0.21;
          continue;
        }
        book(put, [x + thick / 2, -0.2, z], ['#8f5a72', '#5f7f86', '#a9794d', '#6c6690', '#7d8f62', '#a3685c'][(i * 5 + lock.id) % 6], { tall: 0.27 + some(i, 2) * (high - 0.29), deep: 0.22, thick });
        x += thick + 0.006;
      }
    });
    const covers = ['#8f5a72', '#5f7f86', '#a9794d', '#6c6690'];
    let lift = 0.62;
    [[0.42, 0.26, 0.055, 0.06], [0.37, 0.23, 0.045, -0.09], [0.33, 0.21, 0.05, 0.13]].forEach(([across, deep, thick, lean], i) => {
      const cover = covers[(i + lock.id) % 4];
      const own = { turn: [0, 0, lean] };
      [0.006, thick - 0.006].forEach((up) => put(box(across, deep, 0.012, 0.008, 0.004), cover, [-0.4, -0.21, lift + up], { ...own, grain: 'hide' }));
      put(box(across - 0.02, deep - 0.02, thick - 0.02, 0.004, 0.002), '#fbf1dc', [-0.4, -0.21, lift + thick / 2], { ...own, ...straw });
      put(box(across, 0.014, thick, 0.006, 0.004), cover, [-0.4 + Math.sin(lean) * (deep / 2 - 0.006), -0.21 - Math.cos(lean) * (deep / 2 - 0.006), lift + thick / 2], { ...own, grain: 'hide' });
      lift += thick;
    });
    put(orb(0.05, 20), theme.tint, [-0.4, -0.21, lift + 0.046], shiny);
    put(heartOf(0.045, 0.006), '#fff6e8', [-0.4, -0.262, lift + 0.046], { turn: UPRIGHT, ...shiny });
    put(spun('shelf basket', [[0, 0], [0.12, 0], [0.13, 0.01], [0.165, 0.15], [0.172, 0.165], [0.16, 0.172], [0.15, 0.15], [0, 0.12]], 34, 0.004), '#d9a766', [0.36, -0.2, 0.62], straw);
    [0.045, 0.085, 0.125].forEach((z, i) => put(hoop(0.139 + i * 0.0095, 0.006, 40), '#b98343', [0.36, -0.2, 0.62 + z], straw));
    [['#ff8fb1', -0.06, 0.02, 0.066], ['#8fc9e8', 0.055, 0.035, 0.06], ['#ffe08a', 0.005, -0.055, 0.062], ['#b99be8', 0.075, -0.045, 0.05]].forEach(([color, x, y, radius], i) => {
      const at = [0.36 + x, -0.2 + y, 0.62 + 0.165];
      put(orb(radius, 20), color, at, { grain: 'moss' });
      [0, 1, 2].forEach((k) => put(hoop(radius * 0.98, 0.0045, 28), fair(color, -0.07), at, { turn: [k * 1.05 + i, k * 0.7 + 0.4, 0], ...cloth }));
    });
    [-1, 1].forEach((side) => {
      put(spun('shelf urn', [[0, 0], [0.05, 0], [0.056, 0.012], [0.03, 0.03], [0.07, 0.09], [0.075, 0.13], [0.05, 0.17], [0.03, 0.185], [0.045, 0.205], [0, 0.205]], 26), theme.tint, [side * 0.6, -0.2, h + 0.06], shiny);
    });
    put(box(w - 0.16, 0.02, 0.44, 0.004, 0.004), '#3a1a2e', [0, -0.08, 0.36], cloth);
  });
  medal(ctx, root, [0, -d - 0.075, h + 0.02], { size: 0.2 });
  const hinges = [-1, 1].map((side) => {
    const hinge = kit.group(root, { at: [side * (w / 2 - 0.07), -d + 0.012, 0.36] });
    const across = w / 2 - 0.073;
    kit.part(hinge, (put) => {
      put(box(across, 0.032, 0.45, 0.012, 0.008), theme.wood, [(-side * across) / 2, 0, 0], wood);
      put(box(across - 0.14, 0.016, 0.31, 0.02, 0.006), fair(theme.wood, 0.1), [(-side * across) / 2, -0.018, 0], wood);
      knob(put, [-side * (across - 0.05), -0.02, 0.03], 0.019);
    });
    return { hinge, side };
  });
  const [tall, deep, thick] = [0.48, 0.27, 0.145];
  const step = 0.222;
  const list = shelf.map((color, i) => {
    const at = [(i - 2.5) * step, -d + 0.01, level];
    const own = kit.group(root, { at });
    kit.part(own, (put) => drawTome(put, color, { tall, deep, thick }));
    return { color, own, isOut: false };
  });
  let pulled = [];
  let isOpen = false;
  let isBusy = false;
  let hasAll = !ctx.needsHere;
  if (!hasAll) list[missing].own.visible = false;
  const lean = (item, isOut, isQuick) => {
    item.isOut = isOut;
    const from = item.own.rotation.x;
    const to = isOut ? 0.42 : 0;
    if (isQuick) item.own.rotation.x = to;
    else stage.tween(isOut ? 260 : 200, (part) => { item.own.rotation.x = mix(from, to, part); }, { ease: (part) => 1 - (1 - part) ** 3 });
  };
  const pull = async (item) => {
    if (isBusy) return;
    if (item.isOut) {
      pulled = pulled.filter((some) => some !== item);
      lean(item, false);
      hear('wood-place', 0.5);
      return;
    }
    pulled.push(item);
    lean(item, true);
    hear('scrape', 0.36, 1.2);
    hear('wood-knock', 0.3, 1, 0.12);
    if (pulled.length < order.length) return;
    isBusy = true;
    await stage.wait(420);
    if (hasAll && pulled.every(({ color }, i) => color === order[i])) {
      isBusy = false;
      ctx.solve();
      return;
    }
    hear('wood-low', 0.7);
    ctx.miss();
    pulled.forEach((some) => lean(some, false));
    pulled = [];
    await stage.wait(260);
    isBusy = false;
  };
  return {
    focus: { at: [0, -d, 1.17], size: [1.5, 1.74], tilt: 1.3 },
    fitAt: { group: list[missing].own, at: [0, 0, tall / 2] },
    fit(isQuick) {
      hasAll = true;
      const { own } = list[missing];
      own.visible = true;
      if (isQuick) return Promise.resolve();
      const { y } = own.position;
      return stage.tween(460, (part) => { own.position.y = y - 0.5 * (1 - part); });
    },
    grips: () => (isOpen ? [] : list.filter(({ own }) => own.visible).map((item) => ({
      id: `b${item.color}`, at: [item.own.position.x, -d - 0.02, level + tall / 2], r: 0.13, tall: 0.12, label: () => `Libro ${hueName[item.color]}${item.isOut ? ', sacado' : ''}`, tap: () => pull(item),
    }))),
    nook: nookOf(root, [0, -0.24, 0.28]),
    async open(isQuick) {
      isOpen = true;
      list.forEach((item) => {
        item.own.visible = true;
        lean(item, false, isQuick);
      });
      if (!isQuick) {
        hear('latch', 0.8);
        hear('wood-creak', 0.6, 1, 0.1);
      }
      await Promise.all(hinges.map(({ hinge, side }) => openWith(ctx, hinge, 'z', side * 1.9, { isQuick, long: 900 })));
    },
  };
}

export function drawFuse(put) {
  put(drum(0.034, 0.034, 0.2, 20, 0.006), '#c9e9f5', [0, 0, 0], shiny);
  [-1, 1].forEach((side) => put(drum(0.04, 0.04, 0.06, 20, 0.008), BRASS, [0, 0, side * 0.11], brass));
  put(drum(0.006, 0.006, 0.16, 6, 0), '#ff8a3c', [0, -0.031, 0], shiny);
}
function levers(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { on } = lock.answer;
  const [w, h, z] = [1.42, 0.98, 1.52];
  kit.part(root, (put) => {
    put(box(w, 0.13, h, 0.05, 0.02), '#5d5470', [0, -0.065, z], { bin: 'gloss' });
    put(box(w - 0.1, 0.03, h - 0.1, 0.04, 0.01), '#7a7090', [0, -0.13, z], { bin: 'gloss' });
    put(box(w - 0.42, 0.02, h - 0.2, 0.03, 0.008), '#f3ead9', [-0.13, -0.142, z], shiny);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, dz]) => stud(put, [x * (w / 2 - 0.05), -0.148, z + dz * (h / 2 - 0.05)], 0.02, { turn: FRONT }));
    put(box(w - 0.5, 0.012, 0.012, 0.004, 0.003), '#b9a98f', [-0.13, -0.154, z], shiny);
    put(box(0.24, 0.05, 0.4, 0.03, 0.012), '#463c5a', [w / 2 - 0.19, -0.15, z + 0.12], shiny);
    [-1, 1].forEach((side) => put(box(0.09, 0.05, 0.04, 0.01, 0.008), BRASS, [w / 2 - 0.19, -0.185, z + 0.12 + side * 0.13], brass));
    const roof = z + h / 2;
    [0, 1, 2].forEach((i) => {
      const x = -0.46 + i * 0.09;
      put(tubeOf([[x, -0.055, roof], [x, -0.055, roof + 0.09], [mix(x, -0.37, 0.25), -0.055, roof + 0.15], [mix(x, -0.37, 0.52), -0.05, roof + 0.25]], 0.017, { sides: 10, steps: 18 }), ['#e23b4e', '#ffc62e', '#3a78dc'][i], [0, 0, 0], shiny);
      put(drum(0.026, 0.026, 0.03, 18, 0.005), pale(BRASS, 0.2), [x, -0.055, roof + 0.05], brass);
    });
    put(box(0.32, 0.1, 0.04, 0.02, 0.01), BRASS, [-0.37, -0.055, roof + 0.018], brass);
    put(drum(0.098, 0.098, 0.082, 34, 0.012), '#5d5470', [-0.37, -0.041, roof + 0.28], { turn: FRONT, ...shiny });
    put(drum(0.074, 0.074, 0.014, 30, 0.005), '#7a7090', [-0.37, -0.086, roof + 0.28], { turn: FRONT, ...shiny });
    [-1, 1].forEach((side) => stud(put, [-0.37 + side * 0.05, -0.094, roof + 0.28], 0.009, { turn: FRONT }));
    put(box(0.6, 0.3, 0.34, 0.03, 0.014), theme.wood, [0, -0.15, z - 0.76], wood);
    put(box(0.68, 0.36, 0.04, 0.03, 0.014), fair(theme.wood, 0.08), [0, -0.17, z - 0.94], wood);
    put(box(0.68, 0.36, 0.04, 0.03, 0.014), fair(theme.wood, 0.08), [0, -0.17, z - 0.58], wood);
    put(box(0.46, 0.02, 0.24, 0.02, 0.006), '#3a1a2e', [0, -0.298, z - 0.76], cloth);
  });
  medal(ctx, root, [w / 2 - 0.19, -0.152, z - 0.26], { size: 0.19 });
  const hinge = kit.group(root, { at: [-0.25, -0.31, z - 0.76] });
  kit.part(hinge, (put) => {
    put(box(0.5, 0.03, 0.28, 0.02, 0.008), fair(theme.wood, 0.12), [0.25, 0, 0], wood);
    put(box(0.36, 0.016, 0.18, 0.02, 0.006), theme.tint, [0.235, -0.018, 0], shiny);
    put(box(0.32, 0.012, 0.14, 0.014, 0.004), fair(theme.tint, 0.05), [0.235, -0.024, 0], shiny);
    put(heartOf(0.08, 0.008), '#fff6e8', [0.235, -0.032, 0], { turn: UPRIGHT, ...shiny });
    knob(put, [0.44, -0.02, 0], 0.018);
  });
  const fuse = kit.group(root, { at: [w / 2 - 0.19, -0.2, z + 0.12] });
  kit.part(fuse, drawFuse);
  let isLive = !ctx.needsHere;
  fuse.visible = isLive;
  let isOpen = false;
  const list = on.map((_, i) => {
    const [x, y] = [-0.13 + ((i % 4) - 1.5) * 0.25, z + (i < 4 ? 0.2 : -0.24)];
    kit.part(root, (put) => {
      put(box(0.12, 0.024, 0.17, 0.03, 0.008), '#463c5a', [x, -0.156, y], shiny);
      put(box(0.03, 0.01, 0.11, 0.006, 0.003), '#1f1830', [x, -0.169, y]);
    });
    const stick = kit.group(root, { at: [x, -0.16, y] });
    kit.part(stick, (put) => {
      put(drum(0.017, 0.013, 0.12, 14, 0.004), STEEL, [0, -0.06, 0], { turn: FRONT, ...metal });
      put(orb(0.03, 18), '#ff5c93', [0, -0.125, 0], shiny);
    });
    stick.rotation.x = 0.62;
    const light = lamp(ctx, root, [x, -0.16, y + 0.145], { radius: 0.026 });
    return { i, x, y, stick, light, isUp: false };
  });
  const trial = judge(ctx, {
    isRight: () => isLive && list.every(({ isUp }, i) => isUp === on[i]),
    isTried: () => isLive && list.filter(({ isUp }) => isUp).length > 2,
    shake(by) { hinge.rotation.z = Math.min(0, by) * 0.08; },
  });
  const flip = (item, isUp = !item.isUp, isQuick = false) => {
    item.isUp = isUp;
    const from = item.stick.rotation.x;
    const to = isUp ? -0.62 : 0.62;
    if (isQuick) item.stick.rotation.x = to;
    else stage.tween(110, (part) => { item.stick.rotation.x = mix(from, to, part); });
    item.light.set(isLive && isUp, isQuick);
  };
  const press = (item) => {
    flip(item);
    hear('button', 0.7, item.isUp ? 1.14 : 0.94);
    trial.ask();
  };
  return {
    focus: { at: [0, -0.14, z - 0.1], size: [1.56, 1.34], tilt: 1.32 },
    fitAt: { group: root, at: [w / 2 - 0.19, -0.2, z + 0.12] },
    async fit(isQuick) {
      isLive = true;
      fuse.visible = true;
      if (!isQuick) {
        const { y } = fuse.position;
        await stage.tween(320, (part) => { fuse.position.y = y - 0.3 * (1 - part); });
        hear('spark', 0.5);
      }
      list.forEach(({ light, isUp }) => light.set(isUp, isQuick));
    },
    grips: () => (isOpen ? [] : list.map((item) => ({
      id: `l${item.i}`, at: [item.x, -0.2, item.y], r: 0.105, label: () => `Palanca ${(item.i % 4) + 1} de ${item.i < 4 ? 'arriba' : 'abajo'}: ${item.isUp ? 'encendida' : 'apagada'}`, tap: () => press(item),
    }))),
    nook: nookOf(root, [0, -0.36, z - 0.74]),
    async open(isQuick) {
      isOpen = true;
      trial.isDone = true;
      list.forEach((item, i) => flip(item, on[i], isQuick));
      if (!isQuick) hear('latch', 0.9);
      await openWith(ctx, hinge, 'z', -2, { isQuick, long: 800 });
    },
  };
}

function keys(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { keys: list, right } = lock.answer;
  const [w, z] = [1.24, 1.5];
  const x0 = -0.3;
  kit.part(root, (put) => {
    put(box(w, 0.05, 1.12, 0.05, 0.016), theme.wood, [x0, -0.025, z], wood);
    put(box(w - 0.1, 0.02, 1.02, 0.04, 0.008), theme.tint, [x0, -0.052, z], cloth);
    put(box(w + 0.06, 0.09, 0.06, 0.02, 0.014), fair(theme.wood, 0.08), [x0, -0.045, z + 0.575], wood);
    put(box(0.62, 0.32, 0.72, 0.03, 0.016), theme.wood, [0.68, -0.16, z], wood);
    put(box(0.7, 0.38, 0.05, 0.03, 0.016), fair(theme.wood, 0.08), [0.68, -0.18, z + 0.385], wood);
    put(box(0.7, 0.38, 0.05, 0.03, 0.016), fair(theme.wood, 0.08), [0.68, -0.18, z - 0.385], wood);
    put(box(0.5, 0.02, 0.6, 0.02, 0.006), '#3a1a2e', [0.68, -0.316, z], cloth);
  });
  medal(ctx, root, [0.68, -0.335, z + 0.47], { size: 0.19 });
  kit.part(root, (put) => put(box(0.24, 0.12, 0.13, 0.05, 0.016), theme.wood, [0.68, -0.27, z + 0.46], wood));
  const hinge = kit.group(root, { at: [0.94, -0.33, z] });
  kit.part(hinge, (put) => {
    put(box(0.52, 0.034, 0.64, 0.02, 0.01), fair(theme.wood, 0.1), [-0.26, 0, 0], wood);
    put(box(0.38, 0.016, 0.5, 0.02, 0.006), theme.wood, [-0.26, -0.02, 0], wood);
    put(drum(0.062, 0.062, 0.02, 30, 0.006), BRASS, [-0.42, -0.028, 0], { turn: FRONT, ...brass });
    put(drum(0.014, 0.014, 0.012, 14, 0.002), '#1f1020', [-0.42, -0.036, 0.012], { turn: FRONT });
    put(box(0.013, 0.012, 0.036, 0.002, 0.002), '#1f1020', [-0.42, -0.036, -0.01]);
  });
  const homes = list.map((_, i) => [x0 + ((i % 6) - 2.5) * 0.186, -0.1, z + (i < 6 ? 0.46 : -0.04)]);
  const all = list.map((key, i) => {
    kit.part(root, (put) => {
      put(drum(0.011, 0.011, 0.07, 10, 0.003), BRASS, [homes[i][0], -0.09, homes[i][2] + 0.012], { turn: FRONT, ...brass });
      put(orb(0.017, 12), BRASS, [homes[i][0], -0.127, homes[i][2] + 0.012], brass);
    });
    const own = kit.group(root, { at: homes[i] });
    kit.part(own, (put) => drawKey(put, key, [0, 0, 0.03], 0.92));
    return own;
  });
  const bows = { heart: 'de corazón', clover: 'de trébol', ring: 'redonda', diamond: 'de rombo' };
  let isOpen = false;
  let isBusy = false;
  const [gx, gy, gz] = [0.94 - 0.42, -0.46, z];
  const go = (key, from, to, long, spin) => stage.tween(long, (part) => {
    key.position.set(...from.map((value, k) => mix(value, to[k], part)));
    key.position.y -= Math.sin(part * Math.PI) * 0.16;
    key.rotation.x = mix(spin[0], spin[1], part);
  });
  const attempt = async (i) => {
    if (isBusy) return;
    isBusy = true;
    const key = all[i];
    hear('beads', 0.35, 1.2);
    await go(key, homes[i], [gx, gy - 0.28, gz], 420, [0, HALF]);
    hear('fit', 0.6);
    await stage.tween(170, (part) => { key.position.y = gy - 0.28 + part * 0.16; });
    if (i === right) {
      hear('latch', 0.9);
      await stage.tween(260, (part) => { key.rotation.y = part * HALF; });
      isBusy = false;
      ctx.solve();
      return;
    }
    hear('rattle', 0.5);
    ctx.miss();
    await stage.tween(300, (part) => { key.rotation.y = Math.sin(part * Math.PI * 4) * 0.16 * (1 - part); });
    await go(key, key.position.toArray(), homes[i], 380, [HALF, 0]);
    key.rotation.set(0, 0, 0);
    key.position.set(...homes[i]);
    hear('beads', 0.3, 1.1);
    isBusy = false;
  };
  return {
    focus: { at: [0.06, -0.1, z], size: [2.1, 1.24], tilt: 1.34 },
    grips: () => (isOpen ? [] : list.map((key, i) => ({
      id: `k${i}`, at: [homes[i][0], homes[i][1], homes[i][2] - 0.19], r: 0.095, tall: 0.16, label: () => `Llave ${bows[key.bow]}, ${key.teeth} ${key.teeth === 1 ? 'diente' : 'dientes'}, ${key.rings} ${key.rings === 1 ? 'anillo' : 'anillos'}`, tap: () => attempt(i),
    }))),
    nook: nookOf(root, [0.68, -0.4, z]),
    async open(isQuick) {
      isOpen = true;
      const key = all[right];
      hinge.attach(key);
      if (isQuick) key.visible = false;
      await openWith(ctx, hinge, 'z', 2.1, { isQuick, long: 900 });
      key.visible = false;
    },
  };
}

export function drawMallet(put, color, long = 0.5) {
  put(drum(0.011, 0.014, long, 12, 0.003), color, [0, -long / 2, 0], { turn: FRONT, ...wood });
  put(orb(0.045, 20), '#ff5c93', [0, 0, 0], { size: [1, 1.1, 1], ...shiny });
}
function chimes(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { notes, colors } = lock.answer;
  const [w, d, h] = [1.24, 0.74, 0.62];
  kit.part(root, (put) => {
    desk(put, { wide: w, deep: d, tall: h, color: theme.wood });
    put(box(0.62, 0.02, 0.09, 0.01, 0.004), '#3a1a2e', [0, -d / 2 + 0.03, h - 0.1]);
    [-1, 1].forEach((side) => {
      put(box(1.02, 0.05, 0.07, 0.014, 0.01), fair(theme.wood, 0.12), [0, 0.02 + side * 0.15, h + 0.035], { turn: [0, 0, side * 0.09], ...wood });
      put(box(1.0, 0.02, 0.016, 0.006, 0.004), '#d8245c', [0, 0.02 + side * 0.15, h + 0.077], { turn: [0, 0, side * 0.09], grain: 'felt' });
    });
    put(drum(0.013, 0.02, 0.06, 16, 0.004), BRASS, [0.47, -d / 2 - 0.02, h - 0.1], { turn: [HALF - 0.3, 0, 0], ...brass });
  });
  medal(ctx, root, [0.47, -d / 2 - 0.05, h - 0.09], { size: 0.15, turn: [HALF - 0.62, 0, 0] });
  const tray = drawer(ctx, root, { at: [0, -d / 2 + 0.018, h - 0.1], wide: 0.6, deep: 0.4, tall: 0.115, color: fair(theme.wood, 0.1) });
  const bars = colors.map((color, i) => {
    const long = 0.54 - i * 0.045;
    const own = kit.group(root, { at: [(i - 2.5) * 0.165, 0.02, h + 0.1] });
    kit.part(own, (put) => {
      put(box(0.13, long, 0.032, 0.022, 0.01), HUES[color], [0, 0, 0], shiny);
      [-1, 1].forEach((side) => put(orb(0.013, 12), STEEL, [0, side * (long / 2 - 0.075), 0.017], { size: [1, 1, 0.6], ...metal }));
    });
    return { own, color };
  });
  const mallet = kit.group(root, { at: [0.52, -0.1, h + 0.06], order: 'ZXY' });
  const REST = [[0.5, -0.31, h + 0.048], [0.074, 0, -HALF]];
  kit.part(mallet, (put) => drawMallet(put, fair(theme.wood, 0.3)));
  const settle = () => {
    mallet.position.set(...REST[0]);
    mallet.rotation.set(...REST[1]);
  };
  settle();
  let hasMallet = !ctx.needsHere;
  mallet.visible = hasMallet;
  let isOpen = false;
  let heard = [];
  let turn = 0;
  let calls = 0;
  const hit = async (i) => {
    const now = turn += 1;
    const { own } = bars[i];
    const from = mallet.position.clone();
    const [x, y, z] = [own.position.x, own.position.y, own.position.z + 0.055];
    const lean = mallet.rotation.z;
    await stage.tween(90, (part) => {
      if (now !== turn) return;
      mallet.position.set(mix(from.x, x, part), mix(from.y, y, part), mix(from.z, z, part) + Math.sin(part * Math.PI) * 0.1);
      mallet.rotation.z = lean * (1 - part);
      mallet.rotation.x = 0.4 * (1 - part);
    }, { isKept: true });
    hear('tine', 0.9, pitchOf(i));
    hear('glass-tap', 0.2, pitchOf(i));
    stage.tween(260, (part) => { own.position.z = h + 0.1 - Math.sin(part * Math.PI * 3) * 0.012 * (1 - part); });
    heard = [...heard, i].slice(-notes.length);
    const call = calls += 1;
    if (heard.length === notes.length && heard.every((note, k) => note === notes[k])) {
      await stage.wait(480);
      if (!isOpen && call === calls) ctx.solve();
      return;
    }
    if (calls % (notes.length * 2) === 0) ctx.miss();
    await stage.tween(200, (part) => { if (now === turn) mallet.position.z = z + part * 0.14; });
    await stage.wait(1400);
    if (now !== turn) return;
    const [a, b] = [mallet.position.clone(), mallet.rotation.clone()];
    stage.tween(320, (part) => {
      if (now !== turn) return;
      mallet.position.set(mix(a.x, REST[0][0], part), mix(a.y, REST[0][1], part), mix(a.z, REST[0][2], part));
      mallet.rotation.set(mix(b.x, REST[1][0], part), 0, mix(b.z, REST[1][2], part));
    });
  };
  const tapWithout = (i) => {
    hear('wood-place', 0.3, pitchOf(i));
    const { own } = bars[i];
    stage.tween(200, (part) => { own.position.z = h + 0.1 - Math.sin(part * Math.PI) * 0.01; });
  };
  return {
    focus: { at: [0, -0.06, h - 0.02], size: [1.34, 0.92], tilt: 0.78 },
    fitAt: { group: root, at: REST[0] },
    fit(isQuick) {
      hasMallet = true;
      mallet.visible = true;
      if (isQuick) return Promise.resolve();
      return stage.tween(420, (part) => { mallet.position.z = REST[0][2] + 0.5 * (1 - part); });
    },
    grips: () => (isOpen ? [] : bars.map(({ color }, i) => ({
      id: `n${i}`, at: [(i - 2.5) * 0.165, -0.08, h + 0.11], r: 0.085, tall: 0.02, lean: 0.24, label: () => `Lámina ${hueName[color]}`, press: () => (hasMallet ? hit(i) : tapWithout(i)),
    }))),
    nook: nookOf(tray, [0, 0.18, 0.02]),
    async open(isQuick) {
      isOpen = true;
      if (!isQuick) {
        [0, 2, 4, 5].forEach((note, i) => hear('tine', 0.5, pitchOf(note), i * 0.08));
        hear('scrape', 0.5, 0.9, 0.24);
        await stage.wait(240);
      }
      await slideOut(ctx, tray, 'y', -0.36, { isQuick });
    },
  };
}

function maze(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { open: ways, from: start, to: goal, studs } = lock.answer;
  const [w, h] = [1.12, 0.62];
  const cell = 0.186;
  const top = h + 0.035;
  const placeOf = (at) => [((at % SIZE) - (SIZE - 1) / 2) * cell, ((SIZE - 1) / 2 - Math.floor(at / SIZE)) * cell];
  const onStud = new Set(studs.map(({ at }) => at));
  kit.part(root, (put) => {
    desk(put, { wide: w, deep: 1.06, tall: h, color: theme.wood });
    put(box(0.6, 0.02, 0.09, 0.01, 0.004), '#3a1a2e', [0, -0.5, h - 0.1]);
    put(box(1.02, 1.02, 0.03, 0.04, 0.01), fair(theme.wood, 0.16), [0, 0, h + 0.01], wood);
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([x, y]) => put(box(x ? 0.05 : 1.06, x ? 1.06 : 0.05, 0.1, 0.014, 0.014), theme.wood, [x * 0.505, y * 0.505, h + 0.05], wood));
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => stud(put, [x * 0.505, y * 0.505, h + 0.1], 0.02));
    ways.forEach((_, at) => {
      if (onStud.has(at)) return;
      const [x, y] = placeOf(at);
      put(drum(0.034, 0.034, 0.006, 20, 0.002), tint(theme.wood, 0.4), [x, y, top - 0.008], wood);
      put(hoop(0.036, 0.004, 22), BRASS, [x, y, top - 0.005], brass);
    });
    studs.forEach(({ at, color }) => {
      const [x, y] = placeOf(at);
      put(spun('maze stud', [[0, 0], [0.052, 0], [0.052, 0.006], [0.044, 0.0125], [0.03, 0.0165], [0.014, 0.0185], [0, 0.019]], 40, 0.0015), HUES[color], [x, y, top - 0.01], shiny);
      put(hoop(0.054, 0.0055, 40), BRASS, [x, y, top - 0.006], brass);
    });
    put(drum(0.013, 0.02, 0.07, 16, 0.004), BRASS, [0.43, -0.548, h - 0.1], { turn: [HALF - 0.34, 0, 0], ...brass });
    const [gx, gy] = placeOf(goal);
    put(hoop(0.062, 0.011, 34), '#ff5c93', [gx, gy, top - 0.002], shiny);
    const [sx, sy] = placeOf(start);
    put(hoop(0.058, 0.006, 34), '#fff6e8', [sx, sy, top - 0.004], shiny);
  });
  medal(ctx, root, [0.43, -0.582, h - 0.086], { size: 0.15, turn: [HALF - 0.82, 0, 0] });
  const tray = drawer(ctx, root, { at: [0, -0.512, h - 0.1], wide: 0.58, deep: 0.44, tall: 0.115, color: fair(theme.wood, 0.1) });
  const flag = kit.part(root, (put) => {
    put(drum(0.005, 0.005, 0.15, 8, 0), BRASS, [0, 0, 0.075], brass);
    put(web('maze flag', [6, 3], (u, v) => [u * 0.09, Math.sin(u * 5) * 0.008, (v - 0.5) * 0.06 * (1 - u * 0.75)]), '#ff5c93', [0.004, 0, 0.118], cloth);
  }, { at: [placeOf(goal)[0] + 0.05, placeOf(goal)[1] + 0.05, top - 0.004] });
  const RADIUS = 0.046;
  const restOn = (place) => top + RADIUS + (onStud.has(place) ? 0.009 : -0.012);
  const marble = stage.add(new THREE.SphereGeometry(RADIUS, 30, 20), stage.kit.shiny({ color: '#7fd4ff', envMap: stage.coats.gold.envMap, roughness: 0.06, clearcoat: 1, envMapIntensity: 0.9 }), { parent: root, at: [...placeOf(start), top + RADIUS - 0.012] });
  stage.keep(marble.material);
  let hasMarble = !ctx.needsHere;
  marble.visible = hasMarble;
  let at = start;
  let isOpen = false;
  let isBusy = false;
  let isLost = false;
  let trail = [];
  const rollTo = (next, long = 130, ease) => {
    const [x, y] = placeOf(next);
    const from = marble.position.clone();
    return stage.tween(long, (part) => marble.position.set(mix(from.x, x, part), mix(from.y, y, part), mix(from.z, restOn(next), part)), { ease });
  };
  const bump = async (way) => {
    isBusy = true;
    isLost = true;
    trail = [];
    const [dx, dy] = WAYS[way];
    const from = marble.position.clone();
    hear('wood-knock', 0.9, 0.9);
    ctx.miss();
    await stage.tween(150, (part) => {
      const out = Math.sin(part * Math.PI) * 0.06;
      marble.position.x = from.x + dx * out;
      marble.position.y = from.y - dy * out;
    });
    hear('rodar', 0.5, 1.1);
    await stage.tween(260, (part) => { marble.position.z = top + RADIUS - 0.012 - part * 0.09; });
    marble.position.set(...placeOf(start), top + 0.5);
    at = start;
    await stage.tween(300, (part) => { marble.position.z = mix(top + 0.5, top + RADIUS - 0.012, part); }, { ease: (part) => part * part });
    hear('glass-tap', 0.6, 0.8);
    isBusy = false;
  };
  const step = async (way) => {
    if (isBusy || isLost) return;
    if (!ways[at][way]) {
      await bump(way);
      return;
    }
    isBusy = true;
    at += WAYS[way][0] + WAYS[way][1] * SIZE;
    hear('bead', 0.4, 0.9);
    await rollTo(at, trail.length > 1 ? 85 : 130);
    isBusy = false;
    if (at === goal && !isOpen) {
      trail = [];
      ctx.solve();
    }
  };
  const chase = async () => {
    while (trail.length && !isBusy && !isLost && !isOpen) {
      const by = trail.shift() - at;
      await step(WAYS.findIndex(([x, y]) => x + y * SIZE === by));
    }
  };
  const lead = ([x, y]) => {
    for (;;) {
      const last = trail.at(-1) ?? at;
      const [cx, cy] = placeOf(last);
      const [dx, dy] = [x - cx, cy - y];
      const [column, row] = [last % SIZE, Math.floor(last / SIZE)];
      const across = Math.abs(dx) > cell * 0.62 && column + Math.sign(dx) >= 0 && column + Math.sign(dx) < SIZE ? Math.abs(dx) : 0;
      const down = Math.abs(dy) > cell * 0.62 && row + Math.sign(dy) >= 0 && row + Math.sign(dy) < SIZE ? Math.abs(dy) : 0;
      if (!across && !down) return;
      trail.push(last + (across > down ? Math.sign(dx) : Math.sign(dy) * SIZE));
    }
  };
  return {
    focus: { at: [0, -0.04, h], size: [1.2, 1.12], tilt: 0.52 },
    fitAt: { group: root, at: [...placeOf(start), top + RADIUS] },
    async fit(isQuick) {
      hasMarble = true;
      marble.visible = true;
      if (isQuick) return;
      await stage.tween(380, (part) => { marble.position.z = mix(top + 0.6, top + RADIUS - 0.012, part); }, { ease: (part) => part * part });
      hear('glass-tap', 0.6, 0.8);
    },
    grips: () => (isOpen || !hasMarble ? [] : [{
      id: 'marble', at: marble.position.toArray(), r: 0.13, isEverywhere: true, plane: ['z', top + RADIUS], label: () => `Canica en la fila ${Math.floor(at / SIZE) + 1}, columna ${(at % SIZE) + 1}`,
      take() {
        isLost = false;
        trail = [];
      },
      move([x, y]) {
        if (isLost) return;
        lead([x, y]);
        chase();
      },
      key(way) {
        isLost = false;
        step(WAYS.findIndex(([x, y]) => x === way[0] && y === way[1]));
      },
    }]),
    nook: nookOf(tray, [0, 0.2, 0.02]),
    async open(isQuick) {
      isOpen = true;
      hasMarble = true;
      marble.visible = true;
      marble.position.set(...placeOf(goal), top + RADIUS - 0.012);
      if (!isQuick) {
        hear('campana', 0.4, 1.4);
        stage.tween(600, (part) => { flag.rotation.z = Math.sin(part * 18) * 0.4 * (1 - part); });
        hear('scrape', 0.5, 0.9, 0.2);
        await stage.wait(220);
      }
      await slideOut(ctx, tray, 'y', -0.4, { isQuick });
    },
  };
}

export const LOCKS = { chest, safe, drums, books, levers, keys, chimes, maze };
export { METAL, shadeOf };
