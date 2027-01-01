import { SIZE, WAYS } from './rules-room.js';
import { drawHeart } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import {
  chaos, cone, dome, tubeOf,
} from '../base/model-parts.js';
import { flower, GREENS, leaf, linen, stone } from '../base/model-trinkets.js';
import { drawIcon } from './room-icons.js';
import { DARKS, face, shadeOf } from './room-paint.js';
import { pitchOf } from './room-locks.js';
import {
  BRASS, brass, box, clamp, cloth, desk, drum, fair, FRONT, HALF, heartOf, hoop, hueName, HUES, lamp, medal, metal, METAL, mix, orb, pale, repaint, shiny, spun, STEEL, TAU, THREE, tint, tube, UPRIGHT, web, wood,
} from './room-parts.js';

const PAPER = '#fdf3df';
const INK = '#3f251d';

function framed(put, { wide, tall, z, color, thick = 0.07 }) {
  put(box(wide + thick * 1.2, 0.045, tall + thick * 1.2, 0.012, 0.012), color, [0, -0.0225, z], wood);
  [-1, 1].forEach((side) => {
    put(box(thick, 0.075, tall + thick * 2, 0.012, 0.018), fair(color, 0.06), [side * (wide / 2 + thick / 2), -0.0375, z], wood);
    put(box(wide + thick * 2, 0.077, thick, 0.012, 0.018), fair(color, 0.06), [0, -0.0385, z + side * (tall / 2 + thick / 2)], wood);
    put(box(0.014, 0.012, tall, 0.004, 0.004), BRASS, [side * (wide / 2 - 0.004), -0.052, z], brass);
    put(box(wide, 0.012, 0.014, 0.004, 0.004), BRASS, [0, -0.052, z + side * (tall / 2 - 0.004)], brass);
  });
}
const grainy = (brush, wide, tall, seed, light = 0.05) => {
  const some = chaos(seed);
  for (let i = 0; i < 1400; i += 1) {
    brush.fillStyle = i % 2 ? `rgba(255, 255, 255, ${light})` : `rgba(90, 40, 20, ${light * 0.8})`;
    brush.fillRect(some(0, wide), some(0, tall), some(1, 3), some(1, 7));
  }
};

const POSIES = [
  [], [[0, 0, 0.31]], [[-0.075, 0, 0.27], [0.075, 0, 0.32]], [[-0.1, 0, 0.25], [0.1, 0, 0.27], [0, 0.02, 0.37]], [[-0.1, 0, 0.23], [0.09, 0, 0.24], [-0.05, 0.03, 0.35], [0.1, 0.03, 0.37]],
  [[-0.115, 0, 0.23], [0.115, 0, 0.23], [0, -0.03, 0.27], [-0.075, 0.03, 0.37], [0.08, 0.03, 0.38]], [[-0.12, 0, 0.22], [0.12, 0, 0.22], [0, -0.04, 0.24], [-0.09, 0.03, 0.34], [0.09, 0.03, 0.34], [0, 0.05, 0.43]],
  [[-0.125, 0, 0.21], [0.125, 0, 0.21], [0, -0.04, 0.22], [-0.11, 0.03, 0.33], [0.01, 0.02, 0.35], [0.12, 0.03, 0.33], [0, 0.06, 0.46]],
];
function vases(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { digits, colors, shown } = lock.answer;
  const [w, d, h] = [1.62, 0.5, 0.46];
  const gap = 0.325;
  kit.part(root, (put) => {
    desk(put, { wide: w, deep: d, tall: h, color: theme.wood });
    put(box(w - 0.2, d - 0.16, 0.03, 0.02, 0.008), tint(theme.wood, 0.12), [0, 0, 0.15], wood);
    put(box(w - 0.12, 0.3, 0.006, 0.02, 0.002), '#ecd3ab', [0, 0, h + 0.003], linen);
    [-1, 1].forEach((side) => {
      put(box(w - 0.17, 0.014, 0.003, 0.004, 0.001), theme.tint, [0, side * 0.122, h + 0.007], cloth);
      for (let i = 0; i < 15; i += 1) put(box(0.011, 0.026, 0.004, 0.003, 0.001), '#ecd3ab', [side * (w / 2 - 0.05), (i / 14 - 0.5) * 0.27, h + 0.003], { turn: [0, 0, HALF], ...cloth });
    });
  });
  medal(ctx, root, [0, -d / 2 - 0.012, h - 0.1], { size: 0.15 });
  const pots = shown.map((which, place) => {
    const color = colors[which];
    const many = digits[which];
    const at = [(place - 1.5) * gap - 0.19, 0.03, h + 0.006];
    const base = kit.group(root, { at });
    kit.part(base, (put) => {
      put(spun('room pot', [[0, 0], [0.078, 0], [0.085, 0.012], [0.108, 0.13], [0.122, 0.132], [0.125, 0.17], [0.11, 0.17], [0.104, 0.142], [0, 0.142]], 30, 0.005), HUES[color], [0, 0, 0], shiny);
      put(hoop(0.099, 0.005, 34), pale2(color), [0, 0, 0.074]);
      put(drum(0.104, 0.104, 0.012, 26, 0.004), '#5b3a2a', [0, 0, 0.143], { grain: 'crumb' });
      put(drum(0.112, 0.104, 0.012, 28, 0.004), DARKS[color], [0, 0, 0.006], shiny);
    });
    const buds = POSIES[many].map(([x, y, z], i) => {
      const own = kit.group(base, { at: [x * 0.3, y * 0.3 - 0.01, 0.142] });
      kit.part(own, (put) => {
        const top = [x * 0.7, y * 0.7, z - 0.142];
        put(tubeOf([[0, 0, 0], [x * 0.2, y * 0.2, top[2] * 0.5], top], 0.0056, { sides: 5, steps: 6 }), '#4f9a4a');
        leaf(put, [x * 0.12, y * 0.12, top[2] * 0.3], [0, -0.6, i * 2.2 + (x < 0 ? Math.PI : 0)], 0.085, GREENS[i % 4]);
        flower(put, [top[0], top[1] - 0.012, top[2]], color === 'white' ? '#ffffff' : HUES[color], 0.057, { petals: 7, lean: [0.85, 0], heart: color === 'yellow' ? '#a8561c' : '#ffd24a' });
      });
      own.scale.setScalar(0.001);
      own.visible = false;
      return own;
    });
    const sprout = kit.part(base, (put) => {
      [0.5, 2.4, 4.4].forEach((angle) => leaf(put, [0, 0, 0.146], [0, -1.05, angle], 0.045, '#8cae5a'));
    });
    return { color, many, at, base, buds, sprout, isWet: false };
  });
  const can = kit.group(root, { at: [0.685, 0, h + 0.007] });
  kit.part(can, (put) => drawCan(put, theme.tint));
  const SHELF = can.position.clone();
  const drops = kit.group(root);
  const beads = Array.from({ length: 7 }, () => stage.add(new THREE.SphereGeometry(0.009, 8, 6), dropOf(ctx), { parent: drops, casts: false }));
  drops.visible = false;
  let hasCan = !ctx.needsHere;
  can.visible = hasCan;
  let isBusy = false;
  let asked;
  const bloom = (pot, isQuick) => {
    pot.isWet = true;
    return Promise.all(pot.buds.map((own, i) => {
      own.visible = true;
      if (isQuick) {
        own.scale.setScalar(1);
        return undefined;
      }
      return stage.tween(420, (part) => own.scale.setScalar(Math.max(0.001, part)), { delay: 90 * i, ease: (part) => 1 + 2.4 * (part - 1) ** 3 + 1.4 * (part - 1) ** 2 }).then(() => hear('cork-pop', 0.16, 1.3 + i * 0.06));
    }));
  };
  const pour = async (pot) => {
    if (!hasCan) return;
    if (isBusy) {
      if (!pot.isWet) asked = pot;
      return;
    }
    isBusy = true;
    const over = [pot.at[0] + 0.32, pot.at[1] - 0.02, h + 0.44];
    const from = can.position.clone();
    await stage.tween(340, (part) => {
      can.position.set(mix(from.x, over[0], part), mix(from.y, over[1], part), mix(from.z, over[2], part));
    });
    stage.tween(220, (part) => { can.rotation.y = -part * 0.62; });
    drops.visible = true;
    hear('arroyo', 0.5, 1.25);
    hear('drop', 0.5, 1.1, 0.18);
    hear('drop', 0.4, 1.3, 0.4);
    stage.wait(380).then(() => { if (!pot.isWet) bloom(pot); });
    await stage.tween(820, (part) => beads.forEach((bead, i) => {
      const own = (part * 3 + i / beads.length) % 1;
      bead.position.set(pot.at[0] + 0.05 + ((i * 37) % 9 - 4) * 0.008 - own * 0.03, over[1] + ((i * 17) % 7 - 3) * 0.008, mix(h + 0.42, h + 0.16, own * own));
      bead.scale.set(1, 1, 1.4 + own);
    }), { ease: (part) => part });
    drops.visible = false;
    await stage.tween(200, (part) => { can.rotation.y = -(1 - part) * 0.62; });
    const now = can.position.clone();
    await stage.tween(360, (part) => can.position.set(mix(now.x, SHELF.x, part), mix(now.y, SHELF.y, part), mix(now.z, SHELF.z, part) + Math.sin(part * Math.PI) * 0.12));
    hear('glass-set', 0.3, 0.8);
    isBusy = false;
    const next = asked;
    asked = undefined;
    if (next && !next.isWet) await pour(next);
  };
  return {
    focus: { at: [0, 0, h + 0.12], size: [1.72, 1.0], tilt: 1.12 },
    fitAt: { group: root, at: SHELF.toArray() },
    fit(isQuick) {
      hasCan = true;
      can.visible = true;
      if (isQuick) return Promise.resolve();
      return stage.tween(420, (part) => { can.position.y = SHELF.y - 0.5 * (1 - part); });
    },
    grips: () => (hasCan ? pots.map((pot) => ({
      id: `v${pot.color}`, at: [pot.at[0], pot.at[1] - 0.1, h + 0.13], r: 0.17, tall: 0.14, label: () => `Maceta ${hueName[pot.color].replace(/o$/, 'a')}${pot.isWet ? `, ${pot.many} ${pot.many === 1 ? 'flor' : 'flores'}` : ''}`, tap: () => pour(pot),
    })) : []),
    finish: () => pots.forEach((pot) => bloom(pot, true)),
    isRead: () => pots.every(({ isWet }) => isWet),
    view: () => pots.filter(({ isWet }) => isWet).length,
  };
}
const pale2 = (color) => (color === 'white' ? '#f2c94c' : '#fff6e8');
const waters = new WeakMap();
function dropOf({ stage }) {
  if (!waters.has(stage)) waters.set(stage, stage.keep(new THREE.MeshPhongMaterial({ color: '#8fd8ff', shininess: 120, specular: '#ffffff', transparent: true, opacity: 0.9 })));
  return waters.get(stage);
}
export function drawCan(put, color) {
  put(spun('can body', [[0, 0], [0.09, 0], [0.095, 0.01], [0.085, 0.15], [0.078, 0.158], [0, 0.158]], 28, 0.005), color, [0, 0, 0], shiny);
  [0.025, 0.128].forEach((z, i) => put(hoop(0.094 - i * 0.007, 0.005, 30), BRASS, [0, 0, z], brass));
  put(tubeOf([[-0.07, 0, 0.045], [-0.15, 0, 0.085], [-0.215, 0, 0.17]], (part) => 0.021 - part * 0.007, { sides: 10, steps: 12 }), color, [0, 0, 0], shiny);
  put(spun('can rose', [[0, 0], [0.014, 0], [0.036, 0.03], [0.036, 0.037], [0, 0.043]], 20, 0.003), BRASS, [-0.21, 0, 0.162], { turn: [0, -0.72, 0], ...brass });
  put(tubeOf([[0.075, 0, 0.13], [0.15, 0, 0.15], [0.155, 0, 0.07], [0.09, 0, 0.03]], 0.011, { sides: 8, steps: 16 }), color, [0, 0, 0], shiny);
  put(tubeOf([[-0.05, 0, 0.155], [-0.03, 0, 0.215], [0.04, 0, 0.215], [0.06, 0, 0.155]], 0.009, { sides: 8, steps: 14 }), color, [0, 0, 0], shiny);
  put(heartOf(0.075, 0.008), '#fff6e8', [0, -0.092, 0.08], { turn: UPRIGHT, ...shiny });
}

export function drawHand(put, at = [0, 0, 0], long = 0.21, color = '#3f251d') {
  put(box(0.017, 0.01, long, 0.004, 0.003), color, [at[0], at[1], at[2] + long / 2], shiny);
  put(heartOf(0.052, 0.01, 0.002), color, [at[0], at[1], at[2] + long + 0.012], { turn: [-HALF, Math.PI, 0], ...shiny });
  put(drum(0.024, 0.024, 0.012, 18, 0.003), color, [at[0], at[1], at[2]], { turn: FRONT, ...shiny });
  put(box(0.022, 0.01, 0.05, 0.004, 0.003), color, [at[0], at[1], at[2] - 0.04], shiny);
}
function clock(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { hour, minute } = lock.answer;
  const [w, d, h] = [0.62, 0.32, 2.3];
  const z = 1.82;
  kit.part(root, (put) => {
    put(box(w + 0.1, d + 0.06, 0.12, 0.02, 0.014), tint(theme.wood, 0.14), [0, -d / 2 - 0.01, 0.06], wood);
    put(box(w + 0.02, d, 0.34, 0.014, 0.012), theme.wood, [0, -d / 2, 0.29], wood);
    put(box(w - 0.14, 0.02, 0.22, 0.014, 0.008), fair(theme.wood, 0.07), [0, -d - 0.004, 0.29], wood);
    [-1, 1].forEach((side) => put(box(0.05, d - 0.04, 0.96, 0.01, 0.01), theme.wood, [side * (w / 2 - 0.075), -d / 2, 0.94], wood));
    put(box(w - 0.1, 0.02, 0.96, 0.004, 0.004), tint(theme.wood, 0.42), [0, -0.02, 0.94], wood);
    put(box(w - 0.02, d - 0.02, 0.05, 0.01, 0.012), fair(theme.wood, 0.05), [0, -d / 2, 0.475], wood);
    put(box(w - 0.02, d - 0.02, 0.06, 0.01, 0.014), fair(theme.wood, 0.05), [0, -d / 2, 1.43], wood);
    put(box(w + 0.02, d, 0.68, 0.014, 0.014), theme.wood, [0, -d / 2, z], wood);
    put(box(w + 0.12, d + 0.06, 0.06, 0.016, 0.018), fair(theme.wood, 0.05), [0, -d / 2 - 0.01, h - 0.1], wood);
    const crest = new THREE.Shape();
    crest.moveTo(-0.33, 0);
    crest.quadraticCurveTo(-0.3, 0.1, -0.16, 0.1);
    crest.quadraticCurveTo(-0.08, 0.2, 0, 0.2);
    crest.quadraticCurveTo(0.08, 0.2, 0.16, 0.1);
    crest.quadraticCurveTo(0.3, 0.1, 0.33, 0);
    put(new THREE.ExtrudeGeometry(crest, { depth: 0.05, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 }), theme.wood, [0, -d + 0.06, h - 0.07], { turn: FRONT, ...wood });
    [-0.31, 0.31].forEach((x) => put(spun('clock finial', [[0, 0], [0.02, 0], [0.012, 0.02], [0.03, 0.05], [0.026, 0.07], [0.006, 0.1], [0, 0.11]], 16, 0.003), BRASS, [x, -d + 0.05, h - 0.07], brass));
    put(hoop(0.262, 0.022, 60), BRASS, [0, -d - 0.012, z], { turn: FRONT, ...brass });
    put(hoop(0.238, 0.007, 60), tint(BRASS, 0.2), [0, -d - 0.022, z], { turn: FRONT, ...brass });
    [-1, 1].forEach((side) => [-1, 1].forEach((up) => put(heartOf(0.06, 0.008), BRASS, [side * 0.26, -d - 0.006, z + up * 0.285], { turn: UPRIGHT, ...brass })));
  });
  medal(ctx, root, [0, -d - 0.062, h + 0.02], { size: 0.17 });
  const dial = blank(768, 768, (brush) => {
    brush.translate(384, 384);
    const coat = brush.createRadialGradient(-60, -90, 30, 0, 0, 384);
    coat.addColorStop(0, '#fffdf4');
    coat.addColorStop(1, '#f1dfc0');
    brush.fillStyle = coat;
    brush.beginPath();
    brush.arc(0, 0, 384, 0, TAU);
    brush.fill();
    drawHeart(brush, 0, 128, 74, '#ecc9ab');
    brush.fillStyle = INK;
    brush.strokeStyle = INK;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    for (let i = 0; i < 60; i += 1) {
      brush.save();
      brush.rotate((i / 60) * TAU);
      brush.fillRect(i % 5 ? -2 : -4.5, -366, i % 5 ? 4 : 9, i % 5 ? 18 : 30);
      brush.restore();
    }
    for (let i = 1; i <= 12; i += 1) {
      const angle = (i / 12) * TAU;
      brush.font = face(82, 700);
      brush.fillText(String(i), Math.sin(angle) * 278, -Math.cos(angle) * 278 + 5);
    }
  });
  kit.decal(root, kit.print(dial), [0.5, 0.5], { at: [0, -d - 0.0125, z], turn: UPRIGHT, isRound: true });
  const angleOf = { hour: ((hour % 12) + minute / 60) / 12 * TAU, minute: (minute / 60) * TAU };
  const short = kit.group(root, { at: [0, -d - 0.022, z], turn: [0, angleOf.hour, 0] });
  kit.part(short, (put) => drawHand(put, [0, 0, 0], 0.115, '#be343f'));
  const long = kit.group(root, { at: [0, -d - 0.036, z], turn: [0, angleOf.minute, 0] });
  kit.part(long, (put) => {
    drawHand(put, [0, 0, 0], 0.185);
    put(orb(0.015, 12), BRASS, [0, -0.01, 0], brass);
  });
  const pendulum = kit.group(root, { at: [0, -0.17, 1.36] });
  kit.part(pendulum, (put) => {
    put(box(0.012, 0.008, 0.62, 0.003, 0.002), BRASS, [0, 0, -0.31], brass);
    put(drum(0.085, 0.085, 0.022, 34, 0.008), BRASS, [0, 0, -0.66], { turn: FRONT, ...brass });
    put(heartOf(0.085, 0.01), '#f47c67', [0, -0.016, -0.655], { turn: UPRIGHT, ...shiny });
  });
  kit.part(root, (put) => [-0.13, 0.13].forEach((x, i) => {
    put(drum(0.004, 0.004, 0.36 + i * 0.12, 6, 0), BRASS, [x, -0.12, 1.36 - (0.18 + i * 0.06)], brass);
    put(drum(0.028, 0.028, 0.13, 18, 0.006), BRASS, [x, -0.12, 1.36 - (0.4 + i * 0.12)], brass);
  }));
  const glass = stage.keep(new THREE.MeshPhongMaterial({ color: '#dff3ff', transparent: true, opacity: 0.16, shininess: 140, specular: '#ffffff', depthWrite: false }));
  stage.add(new THREE.PlaneGeometry(w - 0.2, 0.9), glass, { at: [0, -d + 0.03, 0.94], turn: UPRIGHT, parent: root, casts: false });
  let hasHand = !ctx.needsHere;
  long.visible = hasHand;
  let swing = 0;
  const swinging = (seconds) => {
    const now = swing += 1;
    let ticks = 0;
    return stage.tween(seconds * 1000, (part) => {
      if (now !== swing) return;
      const time = part * seconds;
      pendulum.rotation.y = Math.sin(time * Math.PI) * 0.2 * (1 - part) ** 0.6 * Math.min(1, time * 2);
      if (Math.floor(time) > ticks) {
        ticks = Math.floor(time);
        hear('wood-clack', 0.24 * (1 - part), ticks % 2 ? 1.5 : 1.28);
      }
    }, { ease: (part) => part });
  };
  return {
    focus: { at: [0, -d, z - 0.02], size: [0.86, 0.96], tilt: 1.32 },
    fitAt: { group: root, at: [0, -d - 0.05, z] },
    async fit(isQuick) {
      hasHand = true;
      long.visible = true;
      if (isQuick) return;
      hear('fit', 0.6);
      await stage.tween(900, (part) => { long.rotation.y = angleOf.minute - TAU * (1 - part); });
      hear('campana', 0.4, 0.8);
      swinging(8);
    },
    grips: () => [{ id: 'pendulum', at: [0, -d - 0.02, z], r: 0.3, tall: 0.5, label: () => (hasHand ? 'Reloj parado: tocar el péndulo' : 'Reloj sin minutero'), tap: () => { hear('wood-knock', 0.4, 1.2); swinging(6); } }],
    isRead: () => hasHand,
    view: () => Number(hasHand),
  };
}

export function drawTorch(put, color, at = [0, 0, 0]) {
  const own = (geometry, tone, y, options) => put(geometry, tone, [at[0], at[1] + y, at[2]], { turn: FRONT, ...options });
  own(drum(0.03, 0.03, 0.2, 20, 0.006), color, -0.04, shiny);
  own(drum(0.05, 0.032, 0.05, 24, 0.004), BRASS, 0.08, brass);
  own(drum(0.052, 0.052, 0.028, 26, 0.006), BRASS, 0.116, brass);
  own(drum(0.043, 0.043, 0.006, 22, 0.001), '#fff6c9', 0.13, shiny);
  [-0.09, 0.02].forEach((y) => own(hoop(0.0305, 0.004, 22), '#fff6e8', y));
  put(box(0.016, 0.034, 0.014, 0.005, 0.004), '#f47c67', [at[0], at[1] - 0.01, at[2] + 0.032], shiny);
}
function board(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { digits, colors, shown } = lock.answer;
  const [w, h, z] = [1.6, 0.94, 1.58];
  kit.part(root, (put) => {
    framed(put, { wide: w, tall: h, z, color: theme.wood, thick: 0.075 });
    put(box(w + 0.06, 0.13, 0.03, 0.012, 0.01), fair(theme.wood, 0.06), [0, -0.08, z - h / 2 - 0.09], wood);
    put(box(0.2, 0.075, 0.05, 0.012, 0.012), '#d8a26a', [-0.55, -0.09, z - h / 2 - 0.05], wood);
    put(box(0.2, 0.075, 0.018, 0.008, 0.006), '#4a4456', [-0.55, -0.09, z - h / 2 - 0.066], cloth);
    [['#ffffff', 0.1, 0.2], ['#fce7d4', 0.24, -0.3], ['#fff2a8', 0.36, 0.1]].forEach(([color, x, turn]) => put(drum(0.011, 0.011, 0.09, 10, 0.003), color, [x, -0.09, z - h / 2 - 0.063], { turn: [0, HALF, turn] }));
  });
  medal(ctx, root, [0, -0.09, z + h / 2 + 0.06], { size: 0.18 });
  const some = chaos(lock.id * 7 + 3);
  const [W, H] = [1280, 752];
  const spots = shown.map((_, place) => [220 + place * 280, H / 2 + [-46, 40, -24, 52][place]]);
  const slate = blank(W, H, (brush) => {
    brush.fillStyle = '#1f3d3a';
    brush.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i += 1) {
      const glow = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
      glow.addColorStop(0, `rgba(220, 240, 230, ${some(0.02, 0.06).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(220, 240, 230, 0)');
      brush.save();
      brush.translate(some(0, W), some(0, H));
      brush.rotate(some(-0.6, 0.6));
      brush.scale(some(120, 330), some(30, 80));
      brush.fillStyle = glow;
      brush.fillRect(-1, -1, 2, 2);
      brush.restore();
    }
    Object.assign(brush, { strokeStyle: 'rgba(240, 250, 244, .34)', lineWidth: 4, lineCap: 'round' });
    const doodle = (x, y, name, size) => {
      brush.globalAlpha = 0.3;
      drawIcon(brush, name, x, y, size, '#e9f5ef');
      brush.globalAlpha = 1;
    };
    doodle(110, 100, 'sun', 100);
    doodle(W - 120, 110, 'cloud', 120);
    doodle(W - 110, H - 96, 'flower', 92);
    doodle(120, H - 100, 'boat', 104);
    brush.beginPath();
    for (let x = 250; x < W - 250; x += 8) brush.lineTo(x, H - 60 + Math.sin(x / 34) * 9);
    brush.stroke();
  });
  const ink = blank(W, H, (brush) => {
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    shown.forEach((which, place) => {
      const [x, y] = spots[place];
      const hue = HUES[colors[which]];
      brush.shadowColor = hue;
      brush.shadowBlur = 34;
      brush.strokeStyle = hue;
      brush.lineWidth = 13;
      brush.beginPath();
      brush.ellipse(x, y, 112, 122, 0.1, 0.2, TAU + 0.05);
      brush.stroke();
      brush.fillStyle = shadeOf(hue, 0.25);
      brush.font = face(172, 800);
      brush.fillText(String(digits[which]), x, y + 8);
    });
  });
  const screen = stage.picture(blank(W, H, (brush) => brush.drawImage(slate, 0, 0)));
  kit.decal(root, kit.print(screen), [w, h], { at: [0, -0.0475, z], turn: UPRIGHT });
  const torch = kit.group(root, { at: [0.6, -0.14, z - h / 2 - 0.06], order: 'ZXY' });
  kit.part(torch, (put) => drawTorch(put, theme.tint));
  torch.rotation.z = HALF * 0.9;
  let hasTorch = !ctx.needsHere;
  torch.visible = hasTorch;
  const light = document.createElement('canvas');
  [light.width, light.height] = [W, H];
  const veil = light.getContext('2d');
  let isOn = false;
  const seen = new Set();
  let spot = [0.3, -0.1];
  const shine = ([x, up]) => {
    spot = [clamp(x, -w / 2 + 0.04, w / 2 - 0.04), clamp(up - z, -h / 2 + 0.04, h / 2 - 0.04)];
    const [px, py] = [(spot[0] / w + 0.5) * W, (0.5 - spot[1] / h) * H];
    const reach = (0.3 / w) * W;
    spots.forEach(([x3, y3], place) => { if (Math.hypot(px - x3, py - y3) < reach * 0.6) seen.add(place); });
    veil.globalCompositeOperation = 'source-over';
    veil.clearRect(0, 0, W, H);
    const glow = veil.createRadialGradient(px, py, reach * 0.35, px, py, reach);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    veil.fillStyle = glow;
    veil.fillRect(px - reach, py - reach, reach * 2, reach * 2);
    veil.globalCompositeOperation = 'source-in';
    veil.drawImage(ink, 0, 0);
    repaint(ctx, screen, (brush) => {
      brush.drawImage(slate, 0, 0);
      brush.globalAlpha = 0.5;
      seen.forEach((place) => brush.drawImage(ink, 80 + place * 280, 0, 280, H, 80 + place * 280, 0, 280, H));
      brush.globalAlpha = 1;
      const warm = brush.createRadialGradient(px, py, 0, px, py, reach * 1.1);
      [[0, 0.42], [0.72, 0.3], [0.84, 0.12], [1, 0]].forEach(([stop, level]) => warm.addColorStop(stop, `rgba(255, 240, 180, ${level})`));
      brush.fillStyle = warm;
      brush.fillRect(px - reach * 1.1, py - reach * 1.1, reach * 2.2, reach * 2.2);
      brush.drawImage(light, 0, 0);
    });
    isOn = true;
    torch.position.set(spot[0] * 0.8 + 0.1, -0.52, z + spot[1] * 0.8 - 0.2);
    torch.rotation.set(0.36, 0, 0.14);
  };
  return {
    focus: { at: [0, -0.05, z - 0.02], size: [1.82, 1.2], tilt: 1.32 },
    fitAt: { group: root, at: [0.4, -0.3, z - 0.3] },
    fit(isQuick) {
      hasTorch = true;
      torch.visible = true;
      if (!isQuick) {
        hear('button', 0.7);
        shine([0.62, z - 0.3]);
      }
      return Promise.resolve();
    },
    grips: () => (hasTorch ? [{
      id: 'torch', at: [spot[0], -0.05, z + spot[1]], r: 0.3, isEverywhere: true, plane: ['y', -0.05], label: () => 'Linterna: mover la luz',
      take(where) {
        if (!isOn) hear('button', 0.7);
        shine(where);
      },
      move: shine,
      key([x, y]) { shine([spot[0] + x * 0.12, z + spot[1] - y * 0.12]); },
    }] : []),
    isRead: () => seen.size === 4,
    view: () => seen.size,
    finish() {
      shown.forEach((_, i) => seen.add(i));
      if (hasTorch) shine([spot[0], z + spot[1]]);
    },
  };
}

function sole(brush, x, y, size, turn, isLeft, color) {
  brush.save();
  brush.translate(x, y);
  brush.rotate(turn);
  brush.scale(size * (isLeft ? -1 : 1), size);
  brush.fillStyle = color;
  brush.beginPath();
  brush.moveTo(-0.02, -0.5);
  brush.bezierCurveTo(0.2, -0.52, 0.24, -0.24, 0.2, -0.04);
  brush.bezierCurveTo(0.18, 0.06, 0.13, 0.1, 0.12, 0.14);
  brush.lineTo(-0.13, 0.14);
  brush.bezierCurveTo(-0.13, 0, -0.2, -0.1, -0.2, -0.24);
  brush.bezierCurveTo(-0.2, -0.42, -0.14, -0.5, -0.02, -0.5);
  brush.fill();
  brush.beginPath();
  brush.moveTo(-0.13, 0.2);
  brush.lineTo(0.12, 0.2);
  brush.bezierCurveTo(0.17, 0.5, -0.17, 0.5, -0.13, 0.2);
  brush.fill();
  brush.restore();
}
function dance(ctx) {
  const { kit, root, lock, theme, hear, stage } = ctx;
  const { turns } = lock.answer;
  const [w, h, z] = [1.0, 1.36, 1.68];
  kit.part(root, (put) => framed(put, { wide: w, tall: h, z, color: theme.wood }));
  medal(ctx, root, [0, -0.085, z + h / 2 + 0.05], { size: 0.17 });
  const art = blank(900, 1224, (brush, W, H) => {
    const coat = brush.createLinearGradient(0, 0, 0, H);
    coat.addColorStop(0, '#fff3dc');
    coat.addColorStop(1, '#ffe0d2');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, W, H);
    brush.strokeStyle = '#be343f';
    brush.lineWidth = 8;
    brush.strokeRect(34, 34, W - 68, H - 68);
    brush.lineWidth = 3;
    brush.strokeRect(50, 50, W - 100, H - 100);
    brush.fillStyle = INK;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = face(86, 800);
    brush.fillText('El baile de la caja', W / 2, 140);
    brush.font = face(44, 500);
    brush.fillStyle = '#7c282f';
    brush.fillText('tres vueltas, contando los pasos', W / 2, 226);
    turns.forEach(({ way, steps }, i) => {
      const y = 416 + i * 286;
      brush.fillStyle = i % 2 ? 'rgba(255, 255, 255, .55)' : 'rgba(255, 158, 178, .3)';
      brush.beginPath();
      brush.roundRect(78, y - 126, W - 156, 252, 38);
      brush.fill();
      const cx = way > 0 ? W - 178 : 178;
      brush.save();
      brush.translate(cx, y);
      brush.scale(way, 1);
      brush.strokeStyle = '#be343f';
      brush.fillStyle = '#be343f';
      brush.lineWidth = 19;
      brush.lineCap = 'round';
      brush.beginPath();
      brush.arc(0, 0, 60, Math.PI * 0.82, Math.PI * 2.02);
      brush.stroke();
      brush.beginPath();
      brush.moveTo(22, 2);
      brush.lineTo(98, 2);
      brush.lineTo(60, 50);
      brush.fill();
      brush.restore();
      brush.fillStyle = INK;
      brush.font = face(56, 800);
      brush.fillText(String(i + 1), cx, y + 5);
      const step = Math.min(66, 440 / steps);
      const middle = way > 0 ? 346 : W - 346;
      for (let k = 0; k < steps; k += 1) {
        const x = middle + (k - (steps - 1) / 2) * step * way;
        sole(brush, x, y + (k % 2 ? 40 : -40), 92, HALF * way, (k % 2 === 0) === (way > 0), k % 2 ? '#7c282f' : INK);
      }
    });
    grainy(brush, W, H, 5);
  });
  kit.decal(root, kit.print(art), [w, h], { at: [0, -0.0475, z], turn: UPRIGHT });
  return {
    focus: { at: [0, -0.05, z + 0.02], size: [1.22, 1.62], tilt: 1.34 },
    grips: () => turns.map(({ way, steps }, i) => ({
      id: `t${i}`, at: [0, -0.05, z + h / 2 - ((416 + i * 286) / 1224) * h], r: 0.15, label: () => `Vuelta ${i + 1}: ${steps} pasos a la ${way > 0 ? 'derecha' : 'izquierda'}`,
      async tap() {
        for (let k = 0; k < steps; k += 1) hear('wood-knock', 0.32, k % 2 ? 1.1 : 1.24, k * 0.2);
        await stage.wait(steps * 200);
      },
    })),
    isRead: () => true,
  };
}

function drawBird(put, color) {
  const hue = HUES[color];
  put(orb(0.052, 20), hue, [0, 0, 0.055], { size: [0.94, 1.18, 1], ...shiny });
  put(orb(0.036, 18), hue, [0, -0.034, 0.108], shiny);
  put(cone(0.013, 0.034, 10), '#ff9a2e', [0, -0.077, 0.106], { turn: [HALF, 0, 0], ...shiny });
  [-1, 1].forEach((side) => {
    put(orb(0.0085, 10), '#251915', [side * 0.019, -0.062, 0.117], shiny);
    put(orb(0.0028, 6), '#ffffff', [side * 0.017, -0.069, 0.12], shiny);
    put(web('bird wing', [6, 6], (u, v) => [0.004 + 0.012 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), (u - 0.35) * 0.09, (v - 0.5) * 0.062 * Math.sin((0.12 + u * 0.88) * Math.PI) ** 0.6]), DARKS[color], [side * 0.047, 0.008, 0.062], { size: [side, 1, 1], ...shiny });
  });
  put(box(0.03, 0.03, 0.009, 0.006, 0.004), DARKS[color], [0, 0.056, 0.075], { turn: [0.9, 0, 0], ...shiny });
  put(orb(0.03, 14), '#fff6e8', [0, -0.034, 0.05], { size: [1, 1, 1.05] });
}
export function drawCrank(put, at = [0, 0, 0]) {
  put(drum(0.012, 0.012, 0.09, 12, 0.003), STEEL, [at[0] + 0.04, at[1], at[2]], { turn: [0, HALF, 0], ...metal });
  put(box(0.014, 0.022, 0.13, 0.006, 0.004), BRASS, [at[0] + 0.085, at[1], at[2] - 0.055], brass);
  put(drum(0.018, 0.018, 0.07, 16, 0.006), '#f47c67', [at[0] + 0.12, at[1], at[2] - 0.11], { turn: [0, HALF, 0], ...shiny });
  put(orb(0.018, 12), BRASS, [at[0] + 0.085, at[1], at[2]], brass);
}
function musicbox(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { notes, colors } = lock.answer;
  const [w, d, h] = [1.16, 0.56, 0.52];
  kit.part(root, (put) => {
    desk(put, { wide: w + 0.16, deep: d + 0.1, tall: h, color: theme.wood });
    put(box(w, 0.42, 0.24, 0.03, 0.018), theme.tint, [0, 0.03, h + 0.12], shiny);
    put(box(w + 0.05, 0.47, 0.035, 0.03, 0.014), BRASS, [0, 0.03, h + 0.018], brass);
    put(box(w + 0.03, 0.45, 0.03, 0.03, 0.012), fair(theme.wood, 0.06), [0, 0.03, h + 0.25], wood);
    [-1, 1].forEach((side) => put(heartOf(0.09, 0.01), BRASS, [side * (w / 2 - 0.09), -0.184, h + 0.13], { turn: UPRIGHT, ...brass }));
    colors.forEach((_, i) => {
      const x = (i - 2.5) * 0.175;
      put(drum(0.074, 0.074, 0.008, 28, 0.002), '#251915', [x, 0.03, h + 0.264]);
      put(hoop(0.076, 0.008, 30), BRASS, [x, 0.03, h + 0.266], brass);
    });
    put(hoop(0.026, 0.008, 20), BRASS, [w / 2 + 0.006, 0.03, h + 0.13], { turn: [0, HALF, 0], ...brass });
  });
  medal(ctx, root, [0, -(d + 0.1) / 2 - 0.012, h - 0.1], { size: 0.15 });
  const lamps = notes.map((_, i) => lamp(ctx, root, [(i - 2) * 0.125, -0.186, h + 0.13], { radius: 0.03 }));
  notes.forEach((note, i) => lamps[i].dye(HUES[colors[note]]));
  const birds = colors.map((color, i) => {
    const own = kit.group(root, { at: [(i - 2.5) * 0.175, 0.03, h + 0.262 - 0.075] });
    kit.part(own, (put) => {
      drawBird(put, color);
      put(drum(0.01, 0.01, 0.16, 8, 0), BRASS, [0, 0, -0.07], brass);
    });
    return { own, color, low: h + 0.262 - 0.075, high: h + 0.262 + 0.035 };
  });
  const crank = kit.group(root, { at: [w / 2 + 0.01, 0.03, h + 0.13] });
  kit.part(crank, (put) => drawCrank(put));
  let hasCrank = !ctx.needsHere;
  crank.visible = hasCrank;
  let at = -1;
  let spare = 0;
  let isPlaying = false;
  let heard = 0;
  const sing = async (i) => {
    const bird = birds[notes[i]];
    lamps.forEach((light, k) => { if (k >= i) light.set(k === i); });
    hear('tine', 0.95, pitchOf(notes[i]));
    const now = (bird.turn = (bird.turn ?? 0) + 1);
    const from = bird.own.position.z;
    await stage.tween(170, (part) => { if (now === bird.turn) bird.own.position.z = mix(from, bird.high, part); }, { ease: (part) => 1 + 2.4 * (part - 1) ** 3 + 1.4 * (part - 1) ** 2 });
    await stage.wait(420);
    if (now !== bird.turn) return;
    const top = bird.own.position.z;
    await stage.tween(200, (part) => { if (now === bird.turn) bird.own.position.z = mix(top, bird.low, part); });
  };
  const next = () => {
    at += 1;
    if (at >= notes.length) {
      at = -1;
      hear('latch', 0.3, 1.3);
      return;
    }
    heard = Math.max(heard, at + 1);
    sing(at);
  };
  const playAll = async () => {
    if (isPlaying || !hasCrank) return;
    isPlaying = true;
    at = -1;
    spare = 0;
    for (let i = 0; i < notes.length; i += 1) {
      const from = crank.rotation.x;
      next();
      await stage.tween(640, (part) => { crank.rotation.x = from + part * Math.PI; }, { ease: (part) => part });
    }
    await stage.wait(300);
    at = -1;
    isPlaying = false;
    ctx.changed();
  };
  return {
    focus: { at: [0.04, 0, h + 0.2], size: [1.56, 0.9], tilt: 1.14 },
    fitAt: { group: root, at: [w / 2 + 0.06, 0.03, h + 0.13] },
    fit(isQuick) {
      hasCrank = true;
      crank.visible = true;
      if (isQuick) return Promise.resolve();
      return stage.tween(420, (part) => { crank.position.x = w / 2 + 0.01 + 0.4 * (1 - part); });
    },
    grips: () => (hasCrank ? [
      {
        id: 'crank', at: [w / 2 + 0.12, 0.03, h + 0.12], r: 0.2, reach: 0.09, label: () => 'Manivela: tocar la melodía',
        take() { spare = 0; },
        roll(by) {
          if (isPlaying) return;
          crank.rotation.x += by;
          spare += Math.abs(by);
          if (spare >= Math.PI) {
            spare -= Math.PI;
            next();
          }
          stage.stir();
        },
        end(isTap) { if (isTap) playAll(); },
        key: playAll,
      },
      { id: 'box', at: [-0.1, -0.1, h + 0.2], r: 0.4, label: () => 'Caja de música: escucharla entera', tap: playAll },
    ] : []),
    isRead: () => heard >= notes.length,
    view: () => lamps.filter(({ level }) => level).length,
    finish() {
      heard = notes.length;
      lamps.forEach((light) => light.set(true, true));
    },
  };
}

export function drawPlan(brush, size, { open, from, to, studs }) {
  const cell = size * 0.162;
  const [left, top] = [(size - cell * SIZE) / 2, (size - cell * SIZE) / 2 + size * 0.035];
  const middle = (at) => [left + (at % SIZE + 0.5) * cell, top + (Math.floor(at / SIZE) + 0.5) * cell];
  brush.strokeStyle = 'rgba(255, 255, 255, .28)';
  brush.lineWidth = size * 0.0016;
  for (let i = 0; i <= 40; i += 1) {
    brush.beginPath();
    brush.moveTo((i / 40) * size, 0);
    brush.lineTo((i / 40) * size, size);
    brush.moveTo(0, (i / 40) * size);
    brush.lineTo(size, (i / 40) * size);
    brush.stroke();
  }
  open.forEach((_, at) => {
    const [x, y] = middle(at);
    brush.fillStyle = 'rgba(255, 255, 255, .7)';
    brush.beginPath();
    brush.arc(x, y, size * 0.009, 0, TAU);
    brush.fill();
  });
  studs.forEach(({ at, color }) => {
    const [x, y] = middle(at);
    brush.fillStyle = HUES[color];
    brush.strokeStyle = '#ffffff';
    brush.lineWidth = size * 0.006;
    brush.beginPath();
    brush.arc(x, y, cell * 0.27, 0, TAU);
    brush.fill();
    brush.stroke();
  });
  const [sx, sy] = middle(from);
  brush.strokeStyle = '#ffffff';
  brush.lineWidth = size * 0.009;
  brush.beginPath();
  brush.arc(sx, sy, cell * 0.27, 0, TAU);
  brush.stroke();
  drawHeart(brush, ...middle(to), cell * 0.62, '#f5bb89');
  Object.assign(brush, { strokeStyle: '#ffffff', lineWidth: size * 0.017, lineCap: 'round' });
  brush.beginPath();
  open.forEach((ways, at) => {
    const [x, y] = [left + (at % SIZE) * cell, top + Math.floor(at / SIZE) * cell];
    WAYS.forEach((_, way) => {
      if (ways[way]) return;
      const [[ax, ay], [bx, by]] = [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [0, 1]]][way];
      brush.moveTo(x + ax * cell, y + ay * cell);
      brush.lineTo(x + bx * cell, y + by * cell);
    });
  });
  brush.stroke();
}
function plan(ctx) {
  const { kit, root, lock, theme } = ctx;
  const [w, z] = [1.24, 1.62];
  kit.part(root, (put) => {
    framed(put, { wide: w, tall: w, z, color: theme.wood });
    [-1, 1].forEach((side) => put(drum(0.016, 0.016, 0.012, 16, 0.003), BRASS, [side * (w / 2 - 0.05), -0.056, z + w / 2 - 0.05], { turn: FRONT, ...brass }));
  });
  medal(ctx, root, [0, -0.085, z + w / 2 + 0.05], { size: 0.17 });
  const art = blank(1024, 1024, (brush, size) => {
    const coat = brush.createLinearGradient(0, 0, size, size);
    coat.addColorStop(0, '#2f63b8');
    coat.addColorStop(1, '#234b94');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, size, size);
    drawPlan(brush, size, lock.answer);
    brush.fillStyle = '#ffffff';
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.font = face(50, 700);
    brush.fillText('Paredes que no se ven', size / 2, 66);
    grainy(brush, size, size, 8, 0.03);
  });
  kit.decal(root, kit.print(art), [w, w], { at: [0, -0.0475, z], turn: UPRIGHT });
  return { focus: { at: [0, -0.05, z + 0.02], size: [1.46, 1.5], tilt: 1.36 }, grips: () => [{ id: 'plan', at: [0, -0.05, z], r: 0.5, label: () => 'Plano del laberinto', tap: () => ctx.hear('paper-tick', 0.5) }], isRead: () => true };
}

function lantern(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { set, symbols } = lock.answer;
  const screen = { y: 0.42, z: 1.14, wide: 0.98, tall: 0.94 };
  kit.part(root, (put) => {
    [-1, 1].forEach((side) => {
      put(drum(0.022, 0.022, 1.66, 14, 0.006), theme.wood, [side * (screen.wide / 2 + 0.05), screen.y, 0.86], wood);
      put(box(0.05, 0.42, 0.04, 0.012, 0.01), theme.wood, [side * (screen.wide / 2 + 0.05), screen.y, 0.02], wood);
      put(orb(0.034, 16), BRASS, [side * (screen.wide / 2 + 0.05), screen.y, 1.71], brass);
    });
    [screen.z + screen.tall / 2 + 0.03, screen.z - screen.tall / 2 - 0.03].forEach((z) => put(drum(0.02, 0.02, screen.wide + 0.16, 14, 0.006), fair(theme.wood, 0.06), [0, screen.y, z], { turn: [0, HALF, 0], ...wood }));
    put(box(screen.wide, 0.012, screen.tall, 0.004, 0.004), '#fbf3e6', [0, screen.y, screen.z], linen);
    for (let i = 0; i < 9; i += 1) [-1, 1].forEach((side) => put(hoop(0.016, 0.004, 12), BRASS, [(i / 8 - 0.5) * (screen.wide - 0.06), screen.y, screen.z + side * (screen.tall / 2 + 0.014)], { turn: FRONT, ...brass }));
    desk(put, { wide: 0.62, deep: 0.46, tall: 0.32, color: theme.wood });
  });
  medal(ctx, root, [0, screen.y - 0.03, 1.74], { size: 0.18 });
  const box3 = kit.group(root, { at: [0, -0.02, 0.32] });
  kit.part(box3, (put) => {
    put(box(0.3, 0.3, 0.27, 0.03, 0.02), theme.tint, [0, -0.03, 0.155], shiny);
    put(box(0.34, 0.34, 0.03, 0.03, 0.01), BRASS, [0, -0.03, 0.02], brass);
    put(spun('lantern roof', [[0, 0], [0.19, 0], [0.17, 0.03], [0.08, 0.07], [0.07, 0.12], [0.1, 0.14], [0.085, 0.17], [0, 0.2]], 28, 0.006), BRASS, [0, -0.03, 0.29], brass);
    put(drum(0.075, 0.062, 0.16, 26, 0.008), BRASS, [0, 0.19, 0.17], { turn: FRONT, ...brass });
    put(hoop(0.075, 0.012, 30), fair(BRASS, 0.05), [0, 0.27, 0.17], { turn: FRONT, ...brass });
    put(box(0.38, 0.034, 0.19, 0.016, 0.008), BRASS, [0, 0.128, 0.17], brass);
    put(box(0.15, 0.016, 0.15, 0.02, 0.006), '#251915', [0, -0.182, 0.17], shiny);
  });
  const STEP = 0.15;
  const slide = kit.group(box3, { at: [0, 0.128, 0.17] });
  kit.part(slide, (put) => {
    put(box(STEP * 4 + 0.06, 0.016, 0.15, 0.03, 0.005), '#f3e2c2', [0, 0, 0], shiny);
    [-1, 1].forEach((side) => put(box(STEP * 4 + 0.02, 0.022, 0.012, 0.004, 0.004), theme.tint, [0, 0, side * 0.066], shiny));
    [0, 1, 2, 3].forEach((i) => {
      put(drum(0.05, 0.05, 0.02, 30, 0.003), '#3f2a63', [(i - 1.5) * STEP, 0, 0], { turn: FRONT, ...shiny });
      [-1, 1].forEach((side) => put(hoop(0.05, 0.006, 30), BRASS, [(i - 1.5) * STEP, side * 0.009, 0], { turn: FRONT, ...brass }));
    });
  });
  const bulb = kit.group(box3, { at: [0, -0.2, 0.17] });
  kit.part(bulb, (put) => drawBulb(put, [0, 0, -0.05], 0.75));
  const glow = blank(768, 768, () => {});
  const picture = stage.picture(glow);
  const light = stage.add(new THREE.PlaneGeometry(0.9, 0.9), stage.keep(new THREE.MeshBasicMaterial({ map: picture, transparent: true, depthWrite: false })), { at: [0, screen.y - 0.012, screen.z], turn: UPRIGHT, parent: root, casts: false });
  const ray = stage.add(new THREE.ConeGeometry(0.4, 0.42, 40, 1, true).rotateX(Math.PI), stage.keep(new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), { parent: root, casts: false });
  const [lens, wall] = [new THREE.Vector3(0, 0.25, 0.49), new THREE.Vector3(0, screen.y, screen.z)];
  ray.position.copy(lens).lerp(wall, 0.5);
  ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wall.clone().sub(lens).normalize());
  ray.scale.y = wall.distanceTo(lens) / 0.42;
  let isLit = false;
  let hasBulb = !ctx.needsHere;
  let at = 0;
  let isBusy = false;
  const seen = new Set();
  const draw = (fade = 1) => repaint(ctx, picture, (brush, size) => {
    const middle = size / 2;
    const disc = brush.createRadialGradient(middle, middle, 40, middle, middle, middle * 0.98);
    [[0, 'rgba(255, 250, 214, 1)'], [0.86, 'rgba(255, 233, 158, .96)'], [0.94, 'rgba(255, 214, 120, .6)'], [1, 'rgba(255, 214, 120, 0)']].forEach(([stop, color]) => disc.addColorStop(stop, color));
    brush.fillStyle = disc;
    brush.fillRect(0, 0, size, size);
    brush.globalAlpha = fade;
    drawIcon(brush, set[symbols[at]], middle, middle - 74, size * 0.46, '#4e3027');
    symbols.forEach((symbol, i) => {
      const x = middle + (i - 1.5) * 122;
      if (i === at) {
        brush.fillStyle = 'rgba(216, 36, 92, .2)';
        brush.beginPath();
        brush.arc(x, size * 0.78, 58, 0, TAU);
        brush.fill();
      }
      if (seen.has(i)) {
        drawIcon(brush, set[symbol], x, size * 0.78, 86, i === at ? '#be343f' : '#4e3027');
        return;
      }
      brush.fillStyle = 'rgba(39, 65, 78, .4)';
      brush.beginPath();
      brush.arc(x, size * 0.78, 13, 0, TAU);
      brush.fill();
    });
    brush.globalAlpha = 1;
  });
  const light2 = (isOn) => {
    isLit = isOn;
    light.visible = isOn;
    ray.visible = isOn;
    if (isOn) {
      seen.add(at);
      draw();
    }
    stage.stir();
  };
  const goTo = async (next) => {
    if (isBusy || !isLit) return;
    isBusy = true;
    hear('scrape', 0.4, 1.3);
    const from = slide.position.x;
    at = next;
    seen.add(at);
    let isSwapped = false;
    await stage.tween(300, (part) => {
      slide.position.x = mix(from, (1.5 - at) * STEP, part);
      if (part > 0.5 && !isSwapped) {
        isSwapped = true;
        draw();
      }
    });
    hear('wood-clack', 0.4, 1.2);
    isBusy = false;
  };
  slide.position.x = (1.5 - at) * STEP;
  bulb.visible = false;
  light2(hasBulb);
  return {
    focus: { at: [0, 0.1, 0.98], size: [1.36, 1.56], tilt: 1.18 },
    fitAt: { group: box3, at: [0, -0.25, 0.17] },
    async fit(isQuick) {
      hasBulb = true;
      if (!isQuick) {
        bulb.visible = true;
        await stage.tween(420, (part) => { bulb.position.y = -0.5 + part * 0.34; });
        bulb.visible = false;
        hear('button', 0.8);
        hear('spark', 0.4, 1, 0.05);
      }
      light2(true);
    },
    grips: () => (hasBulb ? [{ id: 'slide', at: [0, -0.1, 0.72], r: 0.6, tall: 0.3, isEverywhere: true, label: () => `Linterna mágica: lámina ${at + 1} de 4`, tap: () => goTo((at + 1) % 4), key: ([x]) => goTo((at + (x || 1) + 4) % 4) }] : []),
    isRead: () => seen.size === 4,
    view: () => seen.size,
    finish() {
      symbols.forEach((_, i) => seen.add(i));
      if (isLit) draw();
    },
  };
}
const BULB = [[0, 0.055], [0.024, 0.056], [0.026, 0.068], [0.034, 0.085], [0.045, 0.102], ...Array.from({ length: 11 }, (_, i) => [Math.cos(-0.42 + i * 0.1991) * 0.0585, 0.14 + Math.sin(-0.42 + i * 0.1991) * 0.0585])];
export function drawBulb(put, [x, y, z], size = 1) {
  put(spun('room bulb', BULB, 32, 0), '#fff3b8', [x, y, z], { size, ...shiny });
  put(drum(0.026, 0.026, 0.05, 18, 0.004), BRASS, [x, y, z + 0.034 * size], { size, ...brass });
  [0.018, 0.034, 0.05].forEach((up) => put(hoop(0.026, 0.004, 18), tint(BRASS, 0.2), [x, y, z + up * size], { size, ...brass }));
  put(orb(0.014, 10), '#3a2438', [x, y, z + 0.006 * size], { size, ...shiny });
}

export function drawLens(put, at = [0, 0, 0], size = 1) {
  put(hoop(0.115, 0.014, 44), BRASS, at, { size, ...brass });
  put(hoop(0.104, 0.005, 44), fair(BRASS, 0.05), [at[0], at[1], at[2] + 0.008 * size], { size, ...brass });
}
function stars(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { set, symbols } = lock.answer;
  const lean = 0.62;
  const R = 0.62;
  kit.part(root, (put) => {
    put(spun('star foot', [[0, 0], [0.36, 0], [0.36, 0.03], [0.3, 0.06], [0.1, 0.1], [0.06, 0.2], [0.075, 0.3], [0.05, 0.4], [0.06, 0.52], [0, 0.52]], 34, 0.01), theme.wood, [0, 0.04, 0], wood);
    [0.105, 0.31].forEach((z, i) => put(hoop(0.09 - i * 0.012, 0.012, 28), BRASS, [0, 0.04, z], brass));
  });
  const table = kit.group(root, { at: [0, 0, 0.7], turn: [lean, 0, 0] });
  kit.part(table, (put) => {
    put(drum(R + 0.05, R + 0.03, 0.07, 60, 0.02), theme.wood, [0, 0, -0.045], wood);
    put(hoop(R + 0.022, 0.024, 72), BRASS, [0, 0, 0], brass);
    put(drum(0.12, 0.1, 0.09, 24, 0.012), fair(theme.wood, 0.05), [0, 0, -0.12], wood);
    put(drum(0.05, 0.05, 0.05, 26, 0.01), BRASS, [0, 0, 0.02], brass);
    put(heartOf(0.06, 0.01), '#f47c67', [0, 0, 0.047], shiny);
  });
  medal(ctx, table, [0, -R - 0.075, 0.008], { turn: [0.25, 0, 0], size: 0.16 });
  const places = [0, 1, 2, 3].map((i) => HALF * i + Math.PI / 4);
  const at = (angle, reach) => [Math.sin(angle) * reach, Math.cos(angle) * reach];
  const some = chaos(lock.id * 11 + 5);
  const sky = Array.from({ length: 190 }, () => {
    const [angle, reach] = [some(0, TAU), Math.sqrt(some(0.03, 1)) * 0.95];
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, some(0.0025, 0.0085), some(0.45, 1)];
  });
  const art = blank(1024, 1024, (brush, size) => {
    const middle = size / 2;
    const coat = brush.createRadialGradient(middle, middle, 60, middle, middle, middle);
    [[0, '#3a4a9c'], [0.7, '#23296b'], [1, '#171a4a']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(0, 0, size, size);
    brush.strokeStyle = 'rgba(255, 226, 150, .5)';
    brush.lineWidth = 3;
    [0.34, 0.84].forEach((reach) => {
      brush.beginPath();
      brush.arc(middle, middle, middle * reach, 0, TAU);
      brush.stroke();
    });
    for (let i = 0; i < 48; i += 1) {
      brush.save();
      brush.translate(middle, middle);
      brush.rotate((i / 48) * TAU);
      brush.beginPath();
      brush.moveTo(0, -middle * 0.84);
      brush.lineTo(0, -middle * (i % 6 ? 0.87 : 0.9));
      brush.stroke();
      brush.restore();
    }
    sky.forEach(([x, y, radius, shine]) => {
      brush.fillStyle = `rgba(255, 246, 214, ${shine})`;
      brush.beginPath();
      brush.arc(middle + x * middle, middle + y * middle, radius * middle, 0, TAU);
      brush.fill();
    });
    places.forEach((angle, i) => {
      const [x, y] = at(angle, 0.93 * middle);
      for (let k = 0; k <= i; k += 1) {
        const turn = angle + (k - i / 2) * 0.055;
        const [px, py] = at(turn, 0.93 * middle);
        brush.fillStyle = '#ffd36b';
        brush.beginPath();
        brush.arc(middle + px, middle - py, 11, 0, TAU);
        brush.fill();
      }
      brush.strokeStyle = 'rgba(255, 211, 107, .55)';
      brush.beginPath();
      brush.arc(middle + x * 0.645, middle - y * 0.645, middle * 0.215, 0, TAU);
      brush.stroke();
    });
  });
  const chart = stage.picture(blank(1024, 1024, (brush) => brush.drawImage(art, 0, 0)));
  kit.decal(table, kit.print(chart), [R * 2, R * 2], { at: [0, 0, -0.0085], isRound: true });
  const seen = new Set();
  const mark = () => repaint(ctx, chart, (brush, size) => {
    brush.drawImage(art, 0, 0);
    seen.forEach((i) => {
      const [x, y] = at(places[i], 0.93 * 0.645 * (size / 2));
      brush.shadowColor = '#ffe79a';
      brush.shadowBlur = 12;
      drawIcon(brush, set[symbols[i]], size / 2 + x, size / 2 - y, size * 0.13, '#fff0b4');
      brush.shadowBlur = 0;
    });
  });
  const arm = kit.group(table, { at: [0, 0, 0.05] });
  const reach = 0.93 * 0.645 * R;
  const wideLens = 0.166;
  kit.part(arm, (put) => {
    put(box(0.026, reach - wideLens + 0.02, 0.014, 0.006, 0.004), BRASS, [0, (reach - wideLens) / 2, 0], brass);
    put(hoop(wideLens, 0.016, 48), BRASS, [0, reach, 0], brass);
    put(orb(0.03, 16), '#f47c67', [0, reach + wideLens + 0.03, 0], shiny);
  });
  const glass = stage.picture(blank(512, 512, () => {}));
  const eye = stage.add(new THREE.CircleGeometry(wideLens, 48), stage.keep(new THREE.MeshBasicMaterial({ map: glass })), { at: [0, reach, 0.004], parent: arm, casts: false });
  let angle = 0;
  let hasLens = !ctx.needsHere;
  arm.visible = hasLens;
  const near = () => places.reduce((best, place, i) => {
    const off = Math.abs(Math.atan2(Math.sin(angle - place), Math.cos(angle - place)));
    return off < best.off ? { i, off } : best;
  }, { i: 0, off: 9 });
  const look = () => {
    const { i, off } = near();
    const clear = clamp(1 - off / 0.24);
    if (hasLens && clear > 0.8 && !seen.has(i)) {
      seen.add(i);
      mark();
    }
    eye.rotation.z = angle;
    repaint(ctx, glass, (brush, size) => {
      const middle = size / 2;
      const coat = brush.createRadialGradient(middle, middle, 20, middle, middle, middle);
      coat.addColorStop(0, '#46589f');
      coat.addColorStop(0.82, '#2b3278');
      coat.addColorStop(1, '#5a67ad');
      brush.fillStyle = coat;
      brush.fillRect(0, 0, size, size);
      const [cx, cy] = at(angle, 0.93 * 0.645);
      const zoom = (R / wideLens) * middle * 1.55;
      brush.fillStyle = '#fff6d6';
      sky.forEach(([x, y, radius, shine]) => {
        const [px, py] = [middle + (x - cx) * zoom, middle + (y + cy) * zoom];
        if (px < -20 || py < -20 || px > size + 20 || py > size + 20) return;
        brush.globalAlpha = shine * (1 - clear * 0.65);
        brush.beginPath();
        brush.arc(px, py, radius * zoom * 0.8, 0, TAU);
        brush.fill();
      });
      brush.globalAlpha = clear;
      if (clear) {
        brush.shadowColor = '#ffe79a';
        brush.shadowBlur = 26;
        drawIcon(brush, set[symbols[i]], middle, middle, size * 0.56, '#fff0b4');
        brush.shadowBlur = 0;
      }
      brush.globalAlpha = 0.16;
      brush.fillStyle = '#ffffff';
      brush.beginPath();
      brush.ellipse(middle * 0.66, middle * 0.46, 110, 52, -0.6, 0, TAU);
      brush.fill();
      brush.globalAlpha = 1;
    });
  };
  const turnTo = (next) => {
    const from = angle;
    const by = Math.atan2(Math.sin(next - from), Math.cos(next - from));
    return stage.tween(320, (part) => {
      angle = from + by * part;
      arm.rotation.z = -angle;
      look();
    });
  };
  arm.rotation.z = -angle;
  look();
  return {
    focus: { at: [0, -0.03, 0.72], size: [1.5, 1.3], tilt: 0.86 },
    fitAt: { group: table, at: [0, reach, 0.08] },
    fit(isQuick) {
      hasLens = true;
      arm.visible = true;
      if (isQuick) return Promise.resolve();
      return stage.tween(440, (part) => { arm.position.z = 0.05 + 0.5 * (1 - part); }).then(() => hear('fit', 0.6));
    },
    grips: () => (hasLens ? [{
      id: 'lens', at: [0, 0, 0.05], within: table, r: R + 0.1, isEverywhere: true, label: () => `Lupa: ${near().off < 0.1 ? `dibujo ${near().i + 1} de 4` : 'girarla'}`, take() {},
      spin(by) {
        const before = near().i;
        angle += by;
        arm.rotation.z = -angle;
        look();
        if (near().i !== before) hear('button', 0.3, 1.3);
      },
      async end(isTap) {
        const { i, off } = near();
        if (isTap) await turnTo(places[(off < 0.1 ? i + 1 : i) % 4]);
        else if (off < 0.34) await turnTo(places[i]);
        if (near().off < 0.1) hear('glass-tap', 0.4, 1.1);
      },
      key: ([x]) => turnTo(places[(near().i + (x || 1) + 4) % 4]),
    }] : []),
    isRead: () => seen.size === 4,
    view: () => seen.size,
    finish() {
      symbols.forEach((_, i) => seen.add(i));
      mark();
    },
  };
}

function pennants(ctx) {
  const { kit, root, lock, stage, hear, theme } = ctx;
  const { order } = lock.answer;
  const [half, top] = [1.36, 2.8];
  const sag = (x) => top - 0.2 * (1 - (x / half) ** 2);
  kit.part(root, (put) => {
    put(tubeOf(Array.from({ length: 13 }, (_, i) => {
      const x = (i / 6 - 1) * half;
      return [x, -0.1, sag(x)];
    }), 0.012, { sides: 7, steps: 40 }), '#fff6e8', [0, 0, 0], cloth);
    [-1, 1].forEach((side) => {
      put(orb(0.032, 14), BRASS, [side * half, -0.085, top], brass);
      put(drum(0.012, 0.012, 0.08, 10, 0.002), BRASS, [side * half, -0.04, top], { turn: FRONT, ...brass });
      put(tubeOf([[side * half, -0.1, top], [side * (half + 0.03), -0.1, top - 0.12], [side * (half + 0.01), -0.1, top - 0.26]], 0.011, { sides: 7, steps: 8 }), '#fff6e8', [0, 0, 0], cloth);
      put(cone(0.03, 0.09, 12), theme.tint, [side * (half + 0.01), -0.1, top - 0.3], cloth);
    });
  });
  const flags = order.map((color, i) => {
    const x = (i - 2) * 0.46;
    const own = kit.group(root, { at: [x, -0.1, sag(x)], turn: [0, -Math.atan(0.4 * x / half ** 2), 0] });
    kit.part(own, (put) => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.17, 0);
      shape.lineTo(0.17, 0);
      shape.lineTo(0.17, -0.24);
      shape.lineTo(0, -0.36);
      shape.lineTo(-0.17, -0.24);
      shape.closePath();
      put(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 2 }), HUES[color], [0, 0, 0], { turn: FRONT, ...cloth });
      put(box(0.36, 0.034, 0.045, 0.012, 0.012), pale2(color), [0, -0.006, 0.002], cloth);
      for (let k = 0; k <= i; k += 1) put(orb(0.017, 12), pale2(color), [(k - i / 2) * 0.054, -0.019, -0.15], { size: [1, 0.5, 1], ...shiny });
    });
    return { own, color, x };
  });
  medal(ctx, root, [-half, -0.12, top - 0.04], { size: 0.17 });
  return {
    focus: { at: [0, -0.1, top - 0.24], size: [3.06, 0.9], tilt: 1.4 },
    grips: () => flags.map(({ own, color, x }, i) => ({
      id: `f${i}`, at: [x, -0.13, sag(x) - 0.17], r: 0.2, label: () => `Banderín ${i + 1}: ${hueName[color]}`,
      async tap() {
        hear('cloth', 0.5, 1.1);
        await stage.tween(900, (part) => { own.rotation.x = Math.sin(part * Math.PI * 4) * 0.34 * (1 - part); }, { ease: (part) => part });
        own.rotation.x = 0;
      },
    })),
    isRead: () => true,
  };
}

function sketchKey(brush, { bow, teeth, rings }, size) {
  const line = size * 0.018;
  Object.assign(brush, { strokeStyle: '#4a3a5c', fillStyle: 'rgba(65, 78, 85, .13)', lineWidth: line, lineJoin: 'round', lineCap: 'round' });
  const unit = size / 0.5;
  const spot = (x, z) => [x * unit, -z * unit];
  const stroke = (draw) => {
    brush.beginPath();
    draw();
    brush.fill('evenodd');
    brush.stroke();
  };
  const top = -0.075;
  if (bow === 'ring') stroke(() => {
    brush.arc(...spot(0, top), 0.077 * unit, 0, TAU);
    brush.moveTo(...spot(0.047, top));
    brush.arc(...spot(0, top), 0.047 * unit, 0, TAU);
  });
  else if (bow === 'heart') {
    const heart = (wide) => {
      const k = (wide / 80) * unit;
      const [x, y] = spot(0, top);
      brush.moveTo(x, y + 34 * k);
      brush.bezierCurveTo(x - 28 * k, y + 13 * k, x - 40 * k, y - k, x - 40 * k, y - 16 * k);
      brush.bezierCurveTo(x - 40 * k, y - 29 * k, x - 31 * k, y - 37 * k, x - 20 * k, y - 37 * k);
      brush.bezierCurveTo(x - 11 * k, y - 37 * k, x - 4 * k, y - 32 * k, x, y - 24 * k);
      brush.bezierCurveTo(x + 4 * k, y - 32 * k, x + 11 * k, y - 37 * k, x + 20 * k, y - 37 * k);
      brush.bezierCurveTo(x + 31 * k, y - 37 * k, x + 40 * k, y - 29 * k, x + 40 * k, y - 16 * k);
      brush.bezierCurveTo(x + 40 * k, y - k, x + 28 * k, y + 13 * k, x, y + 34 * k);
    };
    stroke(() => {
      heart(0.17);
      heart(0.075);
    });
  } else if (bow === 'clover') [[0, 0.045], [-0.05, -0.028], [0.05, -0.028]].forEach(([x, z]) => stroke(() => {
    brush.arc(...spot(x, top + z), 0.049 * unit, 0, TAU);
    brush.moveTo(...spot(x + 0.022, top + z));
    brush.arc(...spot(x, top + z), 0.022 * unit, 0, TAU);
  }));
  else stroke(() => {
    [0.09, 0.054].forEach((reach) => {
      [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([x, z], i) => brush[i ? 'lineTo' : 'moveTo'](...spot(x * reach, top + z * reach)));
      brush.closePath();
    });
  });
  const bar = (x, z, wide, tall) => stroke(() => brush.roundRect(...spot(x - wide / 2, z + tall / 2), wide * unit, tall * unit, 0.006 * unit));
  bar(0, -0.275, 0.034, 0.25);
  for (let i = 0; i < rings; i += 1) bar(0, -0.163 - i * 0.034, 0.066, 0.018);
  for (let i = 0; i < teeth; i += 1) bar(0.042, -0.383 + i * 0.042, 0.052, 0.025);
}
export function drawDuster(put, color, at = [0, 0, 0]) {
  put(drum(0.011, 0.014, 0.2, 12, 0.004), '#c08a55', [at[0], at[1], at[2] - 0.14], wood);
  put(orb(0.018, 12), BRASS, [at[0], at[1], at[2] - 0.245], brass);
  put(drum(0.022, 0.022, 0.03, 16, 0.006), BRASS, [at[0], at[1], at[2] - 0.035], brass);
  put(web('duster plume', [30, 22], (u, v) => {
    const angle = u * TAU;
    const tuft = 1 + 0.16 * Math.sin(angle * 7 + v * 13) * Math.sin(v * 30) + 0.07 * Math.sin(angle * 11 - v * 21);
    const reach = 0.082 * Math.sin(Math.PI * (0.04 + v * 0.96) ** 0.8) ** 0.62 * tuft;
    return [Math.cos(angle) * reach, Math.sin(angle) * reach, -0.03 + v * 0.25];
  }, { isRound: true, tone: (u, v) => { const light = 1 + 0.2 * Math.sin(u * TAU * 7 + v * 13) * Math.sin(v * 30); return [light, light, light]; } }), color, at, { grain: 'moss' });
}
function sketch(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { keys, right } = lock.answer;
  const [w, h, z] = [0.92, 1.2, 1.62];
  kit.part(root, (put) => framed(put, { wide: w, tall: h, z, color: theme.wood }));
  medal(ctx, root, [0, -0.085, z + h / 2 + 0.05], { size: 0.17 });
  const [W, H] = [768, 1002];
  const drawn = blank(W, H, (brush) => {
    brush.fillStyle = PAPER;
    brush.fillRect(0, 0, W, H);
    brush.strokeStyle = 'rgba(65, 78, 85, .15)';
    brush.lineWidth = 2;
    for (let y = 60; y < H; y += 44) {
      brush.beginPath();
      brush.moveTo(30, y);
      brush.lineTo(W - 30, y);
      brush.stroke();
    }
    brush.save();
    brush.translate(W / 2 - 14, 134);
    brush.rotate(0.03);
    sketchKey(brush, keys[right], 860);
    brush.restore();
    brush.strokeStyle = '#be343f';
    brush.lineWidth = 6;
    brush.lineCap = 'round';
    brush.beginPath();
    brush.ellipse(W / 2 - 16, 512, 236, 430, 0.02, 0.3, TAU + 0.12);
    brush.stroke();
    grainy(brush, W, H, 12);
  });
  const some = chaos(lock.id * 5 + 9);
  const dust = blank(W / 2, H / 2, (brush, wide, tall) => {
    brush.fillStyle = '#b7a9b2';
    brush.fillRect(0, 0, wide, tall);
    for (let i = 0; i < 2600; i += 1) {
      brush.fillStyle = `rgba(${i % 2 ? '255, 250, 252' : '90, 72, 92'}, ${some(0.04, 0.16).toFixed(3)})`;
      brush.beginPath();
      brush.arc(some(0, wide), some(0, tall), some(0.8, 5), 0, TAU);
      brush.fill();
    }
    Object.assign(brush, { strokeStyle: 'rgba(120, 100, 120, .4)', lineWidth: 1.6 });
    [[0, 0, 1, 1], [wide, 0, -1, 1]].forEach(([x, y, dx, dy]) => {
      for (let i = 1; i < 6; i += 1) {
        brush.beginPath();
        brush.moveTo(x + dx * i * 18, y);
        brush.quadraticCurveTo(x + dx * i * 7, y + dy * i * 7, x, y + dy * i * 18);
        brush.stroke();
      }
    });
  });
  const veil = dust.getContext('2d');
  const screen = stage.picture(blank(W, H, () => {}));
  const show = () => repaint(ctx, screen, (brush) => {
    brush.drawImage(drawn, 0, 0);
    brush.drawImage(dust, 0, 0, W, H);
  });
  show();
  kit.decal(root, kit.print(screen), [w, h], { at: [0, -0.0475, z], turn: UPRIGHT });
  const duster = kit.group(root, { at: [w / 2 + 0.16, -0.12, z - 0.1] });
  kit.part(duster, (put) => drawDuster(put, theme.tint));
  kit.part(root, (put) => {
    put(drum(0.012, 0.012, 0.09, 10, 0.003), BRASS, [w / 2 + 0.16, -0.045, z - 0.02], { turn: FRONT, ...brass });
    put(orb(0.018, 12), BRASS, [w / 2 + 0.16, -0.09, z - 0.02], brass);
  });
  const REST = duster.position.clone();
  let hasDuster = !ctx.needsHere;
  duster.visible = hasDuster;
  const [cols, rows] = [6, 8];
  const clean = new Set();
  let last;
  let isClear = false;
  let moved = 0;
  const wipeAll = async (isQuick) => {
    if (isClear) return;
    isClear = true;
    if (isQuick) veil.clearRect(0, 0, dust.width, dust.height);
    else {
      hear('puff', 0.7);
      await stage.tween(420, (part) => {
        veil.globalCompositeOperation = 'destination-out';
        veil.globalAlpha = part * 0.4;
        veil.fillRect(0, 0, dust.width, dust.height);
        show();
      });
      veil.clearRect(0, 0, dust.width, dust.height);
    }
    show();
  };
  const wipe = ([x, up]) => {
    const [px, py] = [(clamp(x / w + 0.5)) * dust.width, clamp(0.5 - (up - z) / h) * dust.height];
    duster.position.set(clamp(x, -w / 2, w / 2), -0.17, clamp(up, z - h / 2, z + h / 2) - 0.03);
    duster.rotation.set(-0.5, 0.3 + (last ? clamp((px - last[0]) / 60, -0.5, 0.5) : 0), 0);
    if (!isClear) {
      veil.globalCompositeOperation = 'destination-out';
      Object.assign(veil, { lineCap: 'round', lineWidth: 74, strokeStyle: '#000', globalAlpha: 0.92 });
      veil.beginPath();
      veil.moveTo(...(last ?? [px, py]));
      veil.lineTo(px + 0.1, py);
      veil.stroke();
      const from = last ?? [px, py];
      for (let i = 0; i <= 6; i += 1) {
        const [cx, cy] = [mix(from[0], px, i / 6) / dust.width, mix(from[1], py, i / 6) / dust.height];
        [-0.07, 0, 0.07].forEach((dx) => [-0.05, 0, 0.05].forEach((dy) => clean.add(`${Math.floor(clamp(cx + dx, 0, 0.999) * cols)} ${Math.floor(clamp(cy + dy, 0, 0.999) * rows)}`)));
      }
      show();
      if (clean.size >= cols * rows * 0.86) wipeAll();
    }
    if (last) moved += Math.hypot(px - last[0], py - last[1]);
    if (moved > 90) {
      moved = 0;
      hear('cloth', 0.3, some(1.1, 1.4));
    }
    last = [px, py];
  };
  const rest = () => {
    last = undefined;
    const from = duster.position.clone();
    const lean = duster.rotation.clone();
    stage.tween(260, (part) => {
      duster.position.lerpVectors(from, REST, part);
      duster.rotation.set(lean.x * (1 - part), lean.y * (1 - part), 0);
    });
  };
  return {
    focus: { at: [0.06, -0.05, z + 0.02], size: [1.42, 1.44], tilt: 1.34 },
    fitAt: { group: root, at: REST.toArray() },
    fit(isQuick) {
      hasDuster = true;
      duster.visible = true;
      if (isQuick) return Promise.resolve();
      return stage.tween(360, (part) => { duster.position.y = REST.y - 0.4 * (1 - part); });
    },
    grips: () => (hasDuster ? [{
      id: 'duster', at: [0, -0.05, z], r: 0.5, isEverywhere: true, plane: ['y', -0.05], label: () => (isClear ? 'Dibujo de una llave, ya limpio' : 'Plumero: limpiar el polvo'), take(where) { last = undefined; wipe(where); }, move: wipe, end: rest, key: () => wipeAll(),
    }] : []),
    isRead: () => isClear,
    view: () => Number(isClear),
    finish: () => wipeAll(true),
  };
}

function facade(brush, W, H, on, isLit, tone) {
  const night = brush.createLinearGradient(0, 0, 0, H);
  night.addColorStop(0, '#1c2458');
  night.addColorStop(1, '#6a4a8f');
  brush.fillStyle = night;
  brush.fillRect(0, 0, W, H);
  const some = chaos(41);
  brush.fillStyle = '#fff3cf';
  for (let i = 0; i < 60; i += 1) {
    brush.globalAlpha = some(0.4, 1);
    brush.beginPath();
    brush.arc(some(0, W), some(0, H * 0.42), some(1.2, 3.4), 0, TAU);
    brush.fill();
  }
  brush.globalAlpha = 1;
  drawIcon(brush, 'moon', W * 0.88, H * 0.14, H * 0.16, '#fff0bf');
  brush.fillStyle = '#2e2a5e';
  brush.beginPath();
  brush.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) brush.lineTo(x, H * 0.84 - Math.sin(x / 150) * 22);
  brush.lineTo(W, H);
  brush.fill();
  const [left, top, wide, tall] = [W * 0.13, H * 0.33, W * 0.74, H * 0.56];
  brush.fillStyle = tone;
  brush.fillRect(left, top, wide, tall);
  brush.fillStyle = 'rgba(255, 255, 255, .1)';
  for (let y = top + 16; y < top + tall; y += 22) brush.fillRect(left, y, wide, 3);
  brush.fillStyle = '#50372f';
  brush.beginPath();
  brush.moveTo(left - 40, top + 4);
  brush.lineTo(left + wide * 0.17, H * 0.12);
  brush.lineTo(left + wide * 0.83, H * 0.12);
  brush.lineTo(left + wide + 40, top + 4);
  brush.fill();
  brush.fillStyle = 'rgba(255, 255, 255, .09)';
  for (let row = 0; row < 5; row += 1) brush.fillRect(left - 30 + row * 26, top - 26 - row * 30, wide + 60 - row * 52, 5);
  brush.fillStyle = '#703e42';
  brush.fillRect(left + wide * 0.68, H * 0.04, 54, H * 0.13);
  on.forEach((isOn, i) => {
    const [x, y] = [left + wide * (0.145 + (i % 4) * 0.237), top + tall * (i < 4 ? 0.27 : 0.7)];
    const [w, h] = [wide * 0.145, tall * 0.29];
    const isBright = isOn && isLit;
    if (isBright) {
      const glow = brush.createRadialGradient(x, y, 10, x, y, w * 1.15);
      glow.addColorStop(0, 'rgba(255, 220, 110, .75)');
      glow.addColorStop(1, 'rgba(255, 220, 110, 0)');
      brush.fillStyle = glow;
      brush.fillRect(x - w * 1.2, y - w * 1.2, w * 2.4, w * 2.4);
    }
    brush.fillStyle = '#fff6e8';
    brush.fillRect(x - w / 2 - 9, y - h / 2 - 9, w + 18, h + 18);
    brush.fillStyle = isBright ? '#ffdc6e' : '#2a2f5c';
    brush.fillRect(x - w / 2, y - h / 2, w, h);
    brush.fillStyle = isBright ? 'rgba(255, 255, 255, .45)' : 'rgba(160, 180, 255, .16)';
    brush.fillRect(x - w / 2, y - h / 2, w, h * 0.34);
    brush.fillStyle = '#fff6e8';
    brush.fillRect(x - 4, y - h / 2, 8, h);
    brush.fillRect(x - w / 2, y - 4, w, 8);
    brush.fillRect(x - w / 2 - 16, y + h / 2 + 7, w + 32, 11);
  });
}
function painting(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { on } = lock.answer;
  const [w, h, z] = [1.52, 1.1, 1.58];
  kit.part(root, (put) => {
    framed(put, { wide: w, tall: h, z, color: theme.wood, thick: 0.1 });
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, up]) => put(heartOf(0.1, 0.014), BRASS, [x * (w / 2 + 0.05), -0.08, z + up * (h / 2 + 0.05)], { turn: UPRIGHT, ...brass }));
  });
  kit.part(root, (put) => {
    put(drum(0.044, 0.044, 0.024, 30, 0.008), pale(BRASS, 0.3), [0, -0.09, -0.004], { turn: FRONT, ...brass });
    put(tubeOf([[0, -0.09, 0], [0, -0.13, 0.1], [0, -0.2, 0.13], [0, -0.262, 0.1]], 0.013, { sides: 10, steps: 18 }), BRASS, [0, 0, 0], brass);
    put(drum(0.036, 0.036, 0.54, 26, 0.012), BRASS, [0, -0.27, 0.08], { turn: [0, HALF, 0], ...brass });
    [-1, 1].forEach((side) => put(hoop(0.036, 0.005, 26), pale(BRASS, 0.25), [side * 0.24, -0.27, 0.08], { turn: [0, HALF, 0], ...brass }));
  }, { at: [0, 0, z + h / 2 + 0.09], casts: false });
  medal(ctx, root, [-w / 2 + 0.16, -0.104, z + h / 2 + 0.05], { size: 0.17 });
  const [W, H] = [1240, 896];
  const tone = '#c47c6f';
  const looks = [false, true].map((isLit) => blank(W, H, (brush) => facade(brush, W, H, on, isLit, tone)));
  const screen = stage.picture(blank(W, H, (brush) => brush.drawImage(looks[0], 0, 0)));
  kit.decal(root, kit.print(screen), [w, h], { at: [0, -0.0475, z], turn: UPRIGHT });
  const cord = kit.group(root, { at: [0.2, -0.27, z + h / 2 + 0.14] });
  kit.part(cord, (put) => {
    put(drum(0.004, 0.004, 0.2, 6, 0), '#fff6e8', [0, 0, -0.1]);
    put(orb(0.026, 14), '#f47c67', [0, 0, -0.22], shiny);
  });
  const tube3 = stage.add(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 14).rotateZ(HALF), stage.keep(new THREE.MeshBasicMaterial({ color: '#8a7a6a' })), { at: [0, -0.262, z + h / 2 + 0.143], parent: root, casts: false });
  let isLit = false;
  const light = async (next, isQuick) => {
    isLit = next;
    tube3.material.color.set(isLit ? '#fff0b0' : '#8a7a6a');
    const draw = (part) => repaint(ctx, screen, (brush) => {
      brush.drawImage(looks[isLit ? 0 : 1], 0, 0);
      brush.globalAlpha = part;
      brush.drawImage(looks[isLit ? 1 : 0], 0, 0);
      brush.globalAlpha = 1;
    });
    if (isQuick) draw(1);
    else await stage.tween(260, draw);
  };
  return {
    focus: { at: [0, -0.06, z + 0.05], size: [1.88, 1.5], tilt: 1.35 },
    grips: () => [{
      id: 'cord', at: [0.2, -0.3, z + h / 2 - 0.04], r: 0.16, isEverywhere: true, label: () => `Cordón de la lámpara: ${isLit ? 'encendida' : 'apagada'}`,
      async tap() {
        hear('button', 0.8, isLit ? 0.9 : 1.1);
        stage.tween(240, (part) => { cord.position.z = z + h / 2 + 0.14 - Math.sin(part * Math.PI) * 0.05; });
        await light(!isLit);
      },
    }],
    isRead: () => isLit,
    view: () => Number(isLit),
    finish: () => light(true, true),
  };
}

function dollhouse(ctx) {
  const { kit, root, lock, theme, stage, hear } = ctx;
  const { on } = lock.answer;
  const [w, d, h, up] = [1.24, 0.5, 0.8, 0.36];
  const coat = theme.tint;
  kit.part(root, (put) => {
    desk(put, { wide: w + 0.24, deep: d + 0.2, tall: up, color: theme.wood });
    put(box(w + 0.18, d + 0.14, 0.02, 0.03, 0.008), '#7cc26a', [0, 0, up + 0.01], { grain: 'felt' });
    put(box(w, d, h, 0.012, 0.012), coat, [0, 0.03, up + 0.02 + h / 2], { grain: 'wood' });
    for (let i = 0; i < 11; i += 1) put(box(w + 0.006, 0.008, 0.008, 0.002, 0.002), tint(coat, 0.14), [0, 0.03 - d / 2 - 0.001, up + 0.07 + i * 0.068]);
    put(box(w + 0.05, d + 0.05, 0.035, 0.012, 0.01), '#fff6e8', [0, 0.03, up + 0.02 + h], wood);
    put(box(w + 0.03, 0.03, 0.03, 0.008, 0.008), '#fff6e8', [0, 0.03 - d / 2 - 0.008, up + 0.02 + h / 2], wood);
    [-1, 1].forEach((side) => put(box(0.045, 0.03, h, 0.008, 0.008), '#fff6e8', [side * (w / 2 - 0.018), 0.03 - d / 2 - 0.006, up + 0.02 + h / 2], wood));
    const gable = new THREE.Shape();
    gable.moveTo(-(d / 2 + 0.07), 0);
    gable.lineTo(d / 2 + 0.07, 0);
    gable.lineTo(0, 0.34);
    gable.closePath();
    put(new THREE.ExtrudeGeometry(gable, { depth: w + 0.04, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -(w + 0.04) / 2), '#7f393f', [0, 0.03, up + 0.02 + h + 0.024], { turn: [HALF, 0, HALF, 'ZYX'], grain: 'wood' });
    const slope = Math.atan2(0.34, d / 2 + 0.07);
    for (let row = 0; row < 6; row += 1) {
      const part = (row + 0.5) / 6;
      put(box(w + 0.1, 0.075, 0.012, 0.01, 0.005), row % 2 ? '#97464d' : '#863d43', [0, 0.03 - (d / 2 + 0.08) * (1 - part), up + 0.02 + h + 0.032 + 0.345 * part], { turn: [slope, 0, 0], ...wood });
    }
    put(box(0.13, 0.12, 0.34, 0.012, 0.01), '#d98b63', [0.38, 0.08, up + h + 0.32], stone);
    put(box(0.17, 0.16, 0.04, 0.012, 0.01), '#fff6e8', [0.38, 0.08, up + h + 0.5], wood);
    [-0.68, 0.68].forEach((x) => {
      put(orb(0.075, 18), '#4f9a4a', [x, -d / 2 + 0.02, up + 0.08], { grain: 'moss' });
      flower(put, [x, -d / 2 - 0.05, up + 0.1], '#ff9ecb', 0.022, { lean: [1, 0] });
    });
  });
  medal(ctx, root, [0, 0.03 - d / 2 - 0.06, up + h + 0.17], { turn: [HALF - 0.4, 0, 0], size: 0.18 });
  const front = 0.03 - d / 2;
  const lit = stage.keep(new THREE.MeshBasicMaterial({ color: '#2b2f58' }));
  const dark = stage.keep(new THREE.MeshPhongMaterial({ color: '#2b2f58', shininess: 90, specular: '#8fa0ff' }));
  const halo = stage.picture(blank(256, 256, (brush) => {
    const glow = brush.createRadialGradient(128, 128, 20, 128, 128, 128);
    glow.addColorStop(0, 'rgba(255, 220, 110, .9)');
    glow.addColorStop(1, 'rgba(255, 220, 110, 0)');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 256, 256);
  }));
  const shine = stage.keep(new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  const [ww, wh] = [0.17, 0.2];
  on.forEach((isOn, i) => {
    const [x, z] = [((i % 4) - 1.5) * 0.285, up + 0.02 + (i < 4 ? h * 0.755 : h * 0.255)];
    stage.add(new THREE.PlaneGeometry(ww, wh), isOn ? lit : dark, { at: [x, front - 0.012, z], turn: UPRIGHT, parent: root, casts: false });
    if (isOn) stage.add(new THREE.PlaneGeometry(ww * 2.2, wh * 2), shine, { at: [x, front - 0.034, z], turn: UPRIGHT, parent: root, casts: false });
    kit.part(root, (put) => {
      const y = front - 0.016;
      [-1, 1].forEach((side) => {
        put(box(0.022, 0.026, wh + 0.044, 0.005, 0.005), '#fff6e8', [x + side * (ww / 2 + 0.008), y, z], wood);
        put(box(ww + 0.044, 0.026, 0.022, 0.005, 0.005), '#fff6e8', [x, y, z + side * (wh / 2 + 0.008)], wood);
      });
      put(box(0.01, 0.014, wh, 0.002, 0.002), '#fff6e8', [x, y - 0.002, z]);
      put(box(ww, 0.014, 0.01, 0.002, 0.002), '#fff6e8', [x, y - 0.002, z]);
      put(box(ww + 0.07, 0.05, 0.018, 0.006, 0.005), '#fff6e8', [x, y - 0.012, z - wh / 2 - 0.026], wood);
    });
  });
  const key = kit.group(root, { at: [w / 2 + 0.005, 0.03, up + 0.4] });
  kit.part(key, (put) => {
    put(drum(0.014, 0.014, 0.1, 12, 0.003), BRASS, [0.04, 0, 0], { turn: [0, HALF, 0], ...brass });
    [-1, 1].forEach((side) => put(hoop(0.042, 0.012, 24), BRASS, [0.095, side * 0.045, 0], { turn: [0, HALF, 0], ...brass }));
  });
  let isLit = false;
  const colors = [new THREE.Color('#2b2f58'), new THREE.Color('#ffdc6e')];
  const light = (next, isQuick) => {
    isLit = next;
    const draw = (part) => {
      const level = isLit ? part : 1 - part;
      lit.color.lerpColors(colors[0], colors[1], level);
      shine.opacity = level * 0.6;
      stage.stir();
    };
    if (isQuick) {
      draw(1);
      return Promise.resolve();
    }
    return stage.tween(420, draw);
  };
  return {
    focus: { at: [0.03, front, up + h / 2 + 0.08], size: [1.62, 1.16], tilt: 1.24 },
    grips: () => [{
      id: 'key', at: [w / 2 + 0.08, 0, up + 0.4], r: 0.2, isEverywhere: true, label: () => `Cuerda de la casita: ventanas ${isLit ? 'encendidas' : 'apagadas'}`,
      async tap() {
        hear('snap', 0.5, 1.1);
        hear('snap', 0.5, 1.2, 0.12);
        stage.tween(380, (part) => { key.rotation.x = part * Math.PI; }).then(() => { key.rotation.x = 0; });
        await light(!isLit);
        if (isLit) hear('tine', 0.5, 1.5);
      },
    }],
    isRead: () => isLit,
    view: () => Number(isLit),
    finish: () => light(true, true),
  };
}

export const CLUES = {
  vases, clock, board, dance, musicbox, plan, lantern, stars, pennants, sketch, painting, dollhouse,
};
export { dome, METAL, tube };
