import { blank } from '../base/table-stage.js';
import { INDOOR } from '../base/model-indoor.js';
import { tubeOf } from '../base/model-parts.js';
import {
  bow, candle, felt, flower, GREENS, leaf, openBook, stone, vase,
} from '../base/model-trinkets.js';
import { chance } from './rules-room.js';
import {
  BRASS, brass, box, cloth, desk, drum, fair, FRONT, HALF, heartOf, hoop, knob, orb, pale, shiny, spun, TAU, tint, UPRIGHT, web, wood,
} from './room-parts.js';
import { paintView } from './room-paint.js';
import { SIZES, spotOf } from './room-themes.js';

const { wide, deep } = SIZES;
const CLOTHS = { theatre: '#ffd9a8', greenhouse: '#fff6dc', attic: '#ffb98c', clockwork: '#d9584a', library: '#3f8478', music: '#5f82c4' };

function frame(put, [x, z], [w, h], color, thick = 0.055) {
  put(box(w + thick, 0.03, h + thick, 0.01, 0.008), tint(color, 0.2), [x, -0.016, z], wood);
  [-1, 1].forEach((side) => {
    put(box(thick, 0.05, h + thick * 2, 0.014, 0.014), color, [x + side * (w / 2 + thick / 2), -0.027, z], wood);
    put(box(w + thick * 2, 0.052, thick, 0.014, 0.014), color, [x, -0.028, z + side * (h / 2 + thick / 2)], wood);
    put(box(0.01, 0.01, h, 0.003, 0.003), BRASS, [x + side * (w / 2 - 0.002), -0.036, z], brass);
    put(box(w, 0.01, 0.01, 0.003, 0.003), BRASS, [x, -0.036, z + side * (h / 2 - 0.002)], brass);
  });
}
function heartArt(brush, w, h, tone) {
  brush.fillStyle = pale(tone, 0.72).getStyle();
  brush.fillRect(0, 0, w, h);
  [[0.5, 0.5, 0.52], [0.18, 0.24, 0.16], [0.82, 0.76, 0.2]].forEach(([x, y, size], i) => {
    const unit = (Math.min(w, h) * size) / 80;
    brush.save();
    brush.translate(w * x, h * y);
    brush.rotate((i - 1) * 0.24);
    brush.scale(unit, unit);
    brush.fillStyle = i ? pale(tone, 0.4).getStyle() : tone;
    brush.beginPath();
    brush.moveTo(0, -24);
    brush.bezierCurveTo(-7, -38, -40, -40, -40, -14);
    brush.bezierCurveTo(-40, 6, -20, 20, 0, 36);
    brush.bezierCurveTo(20, 20, 40, 6, 40, -14);
    brush.bezierCurveTo(40, -40, 7, -38, 0, -24);
    brush.fill();
    brush.restore();
  });
}
function hang(own, [x, z], [w, h], picture) {
  const art = blank(Math.round(w * 760), Math.round(h * 760), (brush, across, up) => {
    if (!picture) {
      heartArt(brush, across, up, own.theme.tint);
      return;
    }
    const part = Math.max(across / picture.naturalWidth, up / picture.naturalHeight);
    const [pw, ph] = [picture.naturalWidth * part, picture.naturalHeight * part];
    brush.drawImage(picture, (across - pw) / 2, Math.min(0, Math.max(up - ph, up * 0.44 - ph * 0.42)), pw, ph);
  });
  own.kit.decal(own.root, own.kit.print(art), [w, h], { at: [x, -0.034, z], turn: UPRIGHT });
}

const WALL = {
  window(own) {
    const { kit, root, theme, id } = own;
    const [w, h, z] = [1.14, 1.34, 1.72];
    kit.decal(root, kit.print(kit.stage.painting(`view ${theme.view}`, () => paintView(theme.view)), { isLit: false }), [w, h], { at: [0, -0.012, z], turn: UPRIGHT });
    kit.part(root, (put) => {
      const color = pale(theme.panel, 0.55);
      [-1, 1].forEach((side) => {
        put(box(0.08, 0.09, h + 0.16, 0.012, 0.016), color, [side * (w / 2 + 0.04), -0.045, z], wood);
        put(box(w + 0.16, 0.09, 0.08, 0.012, 0.016), color, [0, -0.046, z + side * (h / 2 + 0.04)], wood);
      });
      put(box(0.034, 0.04, h, 0.006, 0.008), color, [0, -0.028, z], wood);
      [-0.16, 0.2].forEach((up) => put(box(w, 0.038, 0.03, 0.006, 0.008), color, [0, -0.027, z + up * h], wood));
      put(box(w + 0.36, 0.2, 0.05, 0.02, 0.016), color, [0, -0.1, z - h / 2 - 0.1], wood);
      knob(put, [0.03, -0.05, z - 0.06], 0.014);
      put(drum(0.016, 0.016, w + 0.86, 0, 0.004), BRASS, [0, -0.15, z + h / 2 + 0.2], { turn: [0, HALF, 0], ...brass });
      [-1, 1].forEach((side) => {
        put(orb(0.036), BRASS, [side * (w / 2 + 0.45), -0.15, z + h / 2 + 0.2], brass);
        put(box(0.02, 0.14, 0.03, 0.005, 0.005), BRASS, [side * (w / 2 + 0.3), -0.08, z + h / 2 + 0.2], brass);
        const drape = web(`drape ${side} ${h}`, [46, 24], (u, v) => {
          const gather = 1 - 0.56 * Math.exp(-(((v - 0.56) / 0.2) ** 2));
          const fold = Math.sin(u * TAU * 5.5);
          const out = side * (w / 2 + 0.36) - side * u * 0.4 * gather;
          return [out, -0.15 - 0.034 * fold * (0.45 + v * 0.55) * (0.5 + gather * 0.5), z + h / 2 + 0.2 - v * (h + 0.5)];
        }, { map: [0.5, 1.6], tone: (u) => { const deepness = 0.86 + 0.16 * Math.sin(u * TAU * 5.5 + 2.6); return [deepness, deepness, deepness]; } });
        put(drape, CLOTHS[id], [0, 0, 0], cloth);
        bow(put, [side * (w / 2 + 0.27), -0.215, z + h / 2 + 0.2 - 0.56 * (h + 0.5)], theme.trim, 0.09, [0, 0, 0]);
        for (let i = 0; i < 6; i += 1) put(hoop(0.026, 0.005), BRASS, [side * (w / 2 + 0.33 - i * 0.06), -0.15, z + h / 2 + 0.196], { turn: [0, HALF, 0], ...brass });
      });
      vase(put, [0.34, -0.1, z - h / 2 - 0.075], own.seed, 1.5);
    });
  },
  photos(own) {
    const { kit, root, theme } = own;
    const spots = [[[-0.42, 1.78], [0.62, 0.82]], [[0.36, 1.98], [0.7, 0.5]], [[0.28, 1.38], [0.52, 0.46]]];
    kit.part(root, (put) => {
      spots.forEach(([at, size], i) => frame(put, at, size, i === 1 ? theme.trim : fair(theme.wood, 0.05 * i)));
      put(heartOf(0.1, 0.012), theme.tint, [0.66, -0.012, 1.4], { turn: UPRIGHT, ...shiny });
      put(heartOf(0.07, 0.012), theme.tint, [0.7, -0.012, 1.25], { turn: [HALF, 0.3, 0], ...shiny });
    });
    spots.forEach(([at, size]) => hang(own, at, size, own.nextPicture()));
  },
  console(own) {
    const { kit, root, theme } = own;
    kit.part(root, (put) => {
      put(web('console rim', [64, 9], (u, v) => {
        const [angle, turn] = [u * TAU, v * TAU];
        const reach = 1 + 0.018 * Math.cos(angle * 22) * Math.max(0, Math.cos(turn));
        return [Math.cos(angle) * (0.36 + 0.045 * Math.cos(turn)) * reach, -0.035 - 0.03 * Math.sin(turn), Math.sin(angle) * (0.5 + 0.045 * Math.cos(turn)) * reach];
      }, { isRound: true }), BRASS, [0, 0, 1.72], brass);
      bow(put, [0, -0.07, 2.25], theme.tint, 0.12, [0, 0, 0]);
      desk(put, { wide: 1.2, deep: 0.36, tall: 0.84, color: theme.wood, legs: 0.045 });
    }, { at: [0, 0, 0] });
    const glass = blank(256, 356, (brush, w, h) => {
      const coat = brush.createLinearGradient(0, 0, w, h);
      [[0, '#dfeaf6'], [0.38, '#f8fbff'], [0.5, '#c9d8ea'], [0.62, '#eef5fc'], [1, '#b9c9de']].forEach(([stop, color]) => coat.addColorStop(stop, color));
      brush.fillStyle = coat;
      brush.fillRect(0, 0, w, h);
    });
    const oval = kit.group(root, { at: [0, -0.03, 1.72] });
    oval.scale.set(1, 1, 1.4);
    kit.decal(oval, kit.print(glass), [0.72, 0.72], { turn: UPRIGHT, isRound: true });
  },
  cabinet(own) {
    const { kit, root, theme, seed } = own;
    kit.part(root, (put, heap) => heap.at([0, -0.6, 0], 0, () => INDOOR.shelf(put, { seed }), 1.5));
    kit.part(root, (put) => frame(put, [0, 1.92], [0.78, 0.56], theme.trim));
    hang(own, [0, 1.92], [0.78, 0.56], own.nextPicture());
  },
};
const EXTRA = {
  console(own) {
    own.kit.part(own.root, (put) => {
      vase(put, [-0.4, -0.17, 0.84], own.seed + 2, 1.7);
      candle(put, [0.32, -0.16, 0.84], 0.2, 0.03);
      candle(put, [0.43, -0.2, 0.84], 0.14, 0.03, '#fdf0e5');
      openBook(put, [0.02, -0.17, 0.846], 0.2, 1.1);
    }, { at: [0, -0.02, 0] });
  },
};

const FLOOR = {
  sofa({ kit, root, theme, seed }) {
    kit.part(root, (put, heap) => heap.at([0, 0, 0], 0, () => INDOOR.sofa(put, { tint: theme.tint, seed }), 0.95));
  },
  corner({ kit, root, theme, seed }) {
    kit.part(root, (put, heap) => {
      heap.at([-0.2, 0.05, 0], 0.32, () => INDOOR.chair(put, { tint: theme.tint, floor: 'velvet' }), 1.62);
      heap.at([0.52, 0.22, 0], 0, () => INDOOR.lamp(put, { seed }), 1.42);
      heap.at([0.42, -0.36, 0], -0.4, (own) => {
        [['#e8a24a', 0.34], ['#5a8f86', 0.3], ['#b5545d', 0.26]].forEach(([color, w], i) => own(box(w, w * 0.72, 0.05, 0.012, 0.008), color, [0.01 * i, 0, 0.026 + i * 0.051], { turn: [0, 0, i * 0.2], grain: 'hide' }));
      });
    });
  },
  plants({ kit, root, theme, seed }) {
    kit.part(root, (put, heap) => {
      heap.at([-0.32, 0.1, 0], 0.4, () => INDOOR.plant(put, { seed: seed * 3 }), 1.5);
      heap.at([0.44, 0.18, 0.3], 1.2, () => INDOOR.plant(put, { seed: seed * 3 + 1 }), 1.05);
      heap.at([0.34, -0.42, 0], 2, () => INDOOR.plant(put, { seed: seed * 3 + 2 }), 0.86);
      put(drum(0.3, 0.3, 0.04, 0, 0.01), theme.wood, [0.44, 0.18, 0.28], wood);
      [0, 1, 2].forEach((i) => put(drum(0.022, 0.028, 0.27, 0, 0.004), tint(theme.wood, 0.2), [0.44 + Math.cos((i * TAU) / 3) * 0.2, 0.18 + Math.sin((i * TAU) / 3) * 0.2, 0.135], wood));
    });
  },
  tea({ kit, root, theme, seed }) {
    kit.part(root, (put, heap) => {
      heap.at([0, 0, 0], 0, () => INDOOR.table(put, { length: 1, seed: seed * 2, tint: theme.tint }), 1.34);
      heap.at([-0.76, 0.02, 0], HALF - 0.15, () => INDOOR.chair(put, { tint: theme.tint, floor: 'planks' }), 1.36);
      heap.at([0.76, 0.06, 0], -HALF + 0.2, () => INDOOR.chair(put, { tint: theme.tint, floor: 'planks' }), 1.36);
    });
  },
};

const gear = (put, [x, y, z], reach, color, turn, options = brass) => {
  const teeth = Math.round(reach * 56);
  put(drum(reach, reach, 0.05, 0, 0.008), color, [x, y, z], { turn: FRONT, ...options });
  put(drum(reach * 0.72, reach * 0.72, 0.06, 0, 0.008), tint(color, 0.3), [x, y - 0.002, z], { turn: FRONT, ...options });
  put(drum(reach * 0.2, reach * 0.2, 0.08, 0, 0.008), pale(color, 0.3), [x, y, z], { turn: FRONT, ...options });
  for (let i = 0; i < teeth; i += 1) {
    const angle = (i / teeth) * TAU + turn;
    put(box(0.05, 0.046, 0.05, 0.006, 0.006), color, [x + Math.cos(angle) * (reach + 0.016), y, z + Math.sin(angle) * (reach + 0.016)], { turn: [0, -angle, 0], ...options });
  }
  for (let i = 0; i < 4; i += 1) put(box(reach * 1.3, 0.064, 0.035, 0.006, 0.006), pale(color, 0.12), [x, y - 0.004, z], { turn: [0, turn + (i * Math.PI) / 4, 0], ...options });
};
const CORNER = {
  theatre(put, theme) {
    put(spun('rack', [[0, 0], [0.17, 0], [0.17, 0.02], [0.05, 0.05], [0.026, 0.1], [0.022, 1.66], [0.036, 1.7], [0, 1.74]], 26, 0.006), theme.wood, [0, 0, 0], wood);
    [0, 1, 2, 3].forEach((i) => {
      const [x, y] = [Math.cos(i * HALF + 0.6), Math.sin(i * HALF + 0.6)];
      put(tubeOf([[0, 0, 1.5], [x * 0.1, y * 0.1, 1.5], [x * 0.17, y * 0.17, 1.6]], 0.014, { sides: 8, steps: 8 }), theme.wood, [0, 0, 0], wood);
      put(orb(0.024), BRASS, [x * 0.17, y * 0.17, 1.62], brass);
    });
    put(spun('top hat', [[0, 0], [0.19, 0], [0.2, 0.012], [0.19, 0.022], [0.12, 0.024], [0.112, 0.2], [0.125, 0.23], [0, 0.236]], 34, 0.008), '#33203f', [0, 0, 1.7], { grain: 'felt' });
    put(drum(0.119, 0.12, 0.04, 0, 0.004), '#ffcf7a', [0, 0, 1.75], cloth);
    put(web('boa', [90, 12], (u, v) => {
      const [angle, turn] = [u * TAU * 1.6 + 0.6, v * TAU];
      const puff = 0.062 + 0.016 * Math.sin(u * 210) + 0.012 * Math.sin(turn * 4 + u * 90);
      const reach = 0.12 + puff * Math.cos(turn);
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, 1.46 - u * 0.86 + puff * Math.sin(turn)];
    }), '#f7c497', [0, 0, 0], felt);
  },
  greenhouse(put, theme) {
    put(spun('tall pot', [[0, 0], [0.13, 0], [0.19, 0.3], [0.205, 0.31], [0.205, 0.36], [0.18, 0.36], [0.17, 0.3], [0, 0.3]], 34, 0.008), '#d98b63', [0, 0, 0], stone);
    [-1, 0, 1].forEach((i) => put(drum(0.009, 0.009, 1.5, 0, 0), '#c08a55', [i * 0.09, 0.02, 1.02], { turn: [0, i * 0.09, 0], ...wood }));
    [0.7, 1.05, 1.4, 1.7].forEach((z, i) => put(drum(0.008, 0.008, 0.26 + i * 0.06, 0, 0), '#c08a55', [0, 0.02, z], { turn: [0, HALF, 0], ...wood }));
    const vine = Array.from({ length: 13 }, (_, i) => [Math.sin(i * 1.15) * (0.07 + i * 0.008), 0.02 - Math.cos(i * 1.15) * 0.05, 0.3 + i * 0.122]);
    put(tubeOf(vine, 0.011, { sides: 7, steps: 60 }), '#4f8f3f');
    vine.slice(1).forEach(([x, y, z], i) => {
      [0, 1, 2].forEach((k) => leaf(put, [x, y, z], [0, 0.1 - k * 0.2, i * 2.1 + k * 2.2], 0.15, GREENS[(i + k) % 4], { broad: 0.5, droop: 0.4 }));
      if (i % 2) flower(put, [x + Math.cos(i) * 0.07, y - 0.09, z + 0.03], ['#ff8fb8', '#ffd3e6', '#ffb86b'][i % 3], 0.05, { petals: 5, lean: [1.1, 0] });
    });
    put(hoop(0.2, 0.012), theme.trim, [0, 0, 0.335], shiny);
  },
  attic(put, theme) {
    [0, 1, 2].forEach((i) => {
      const angle = i * (TAU / 3) + 0.5;
      put(tubeOf([[Math.cos(angle) * 0.03, Math.sin(angle) * 0.03, 0.96], [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0]], 0.02, { sides: 10, steps: 2 }), theme.wood, [0, 0, 0], wood);
      put(orb(0.026), BRASS, [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.016], brass);
    });
    put(drum(0.05, 0.05, 0.08, 0, 0.012), BRASS, [0, 0, 0.98], brass);
    const [lean, way] = [0.62, -2.4];
    const along = (at) => [Math.cos(way) * Math.cos(lean) * at, Math.sin(way) * Math.cos(lean) * at, 1.08 + Math.sin(lean) * at];
    const turn = [0, HALF - lean, way, 'ZYX'];
    put(drum(0.05, 0.062, 0.34, 0, 0.008), '#33508c', along(-0.02), { turn, ...shiny });
    put(drum(0.076, 0.076, 0.2, 0, 0.008), '#33508c', along(0.2), { turn, ...shiny });
    [[-0.19, 0.056], [0.1, 0.082], [0.3, 0.086]].forEach(([at, reach]) => put(drum(reach, reach, 0.034, 0, 0.008), BRASS, along(at), { turn, ...brass }));
    put(drum(0.03, 0.036, 0.12, 0, 0.006), BRASS, along(-0.25), { turn, ...brass });
    put(drum(0.066, 0.066, 0.004, 0, 0), '#bfe0ff', along(0.319), { turn, ...shiny });
  },
  clockwork(put) {
    gear(put, [0.05, 0.12, 0.27], 0.24, '#d99a3c', 0.1);
    gear(put, [-0.1, 0.03, 0.17], 0.13, '#e58a5e', 0.2);
    gear(put, [0.13, 0.04, 0.68], 0.15, '#eeecf4', 0.05, { bin: 'metal' });
    put(spun('oil can', [[0, 0], [0.09, 0], [0.095, 0.02], [0.07, 0.1], [0.02, 0.15], [0.014, 0.2], [0, 0.2]], 26, 0.005), '#b34a3c', [-0.12, -0.17, 0], shiny);
    put(tubeOf([[0, 0, 0.18], [-0.03, 0, 0.26], [-0.14, 0, 0.3]], (part) => 0.012 - part * 0.007, { sides: 8, steps: 10 }), BRASS, [-0.12, -0.17, 0], brass);
  },
  library(put, theme) {
    [0, 1, 2].forEach((i) => put(tubeOf([[0, 0, 0.44], [Math.cos(i * (TAU / 3)) * 0.1, Math.sin(i * (TAU / 3)) * 0.1, 0.24], [Math.cos(i * (TAU / 3)) * 0.2, Math.sin(i * (TAU / 3)) * 0.2, 0.01]], 0.022, { sides: 9, steps: 12 }), theme.wood, [0, 0, 0], wood));
    put(hoop(0.235, 0.022), theme.wood, [0, 0, 0.78], wood);
    [0, 1, 2, 3].forEach((i) => put(tubeOf([[0, 0, 0.44], [Math.cos(i * HALF) * 0.17, Math.sin(i * HALF) * 0.17, 0.54], [Math.cos(i * HALF) * 0.235, Math.sin(i * HALF) * 0.235, 0.77]], 0.012, { sides: 7, steps: 12 }), BRASS, [0, 0, 0], brass));
    put(web('room globe', [54, 32], (u, v) => [Math.cos(u * TAU) * Math.sin(v * Math.PI) * 0.205, Math.sin(u * TAU) * Math.sin(v * Math.PI) * 0.205, -Math.cos(v * Math.PI) * 0.205], {
      isRound: true, tone: (u, v) => (Math.sin(u * 13 + 1) * Math.sin(v * 9) + Math.sin(u * 25 + v * 14) * 0.5 > 0.32 ? [1.5, 1.24, 0.6] : [0.5, 0.86, 0.9]),
    }), '#a9c9c0', [0, 0, 0.8], { turn: [0, 0.4, 0], ...shiny });
    put(orb(0.018), BRASS, [0.085, 0, 0.995], brass);
  },
  music(put, theme) {
    const body = web('cello', [64, 22], (u, v) => {
      const angle = u * TAU;
      const up = v < 0.16 ? v / 0.16 : v > 0.84 ? (1 - v) / 0.16 : 1;
      const long = Math.sin(angle);
      const waist = 1 - 0.36 * Math.exp(-(((long - 0.06) / 0.24) ** 2));
      const reach = (long > 0 ? 0.165 : 0.2) * waist;
      const lip = 0.86 + 0.14 * Math.min(1, up * 3);
      const flat = v < 0.16 || v > 0.84 ? up : 1;
      return [Math.cos(angle) * reach * lip * flat, (v < 0.16 ? -1 : v > 0.84 ? 1 : (v - 0.5) / 0.34) * 0.055 * (1 + 0.18 * (1 - flat)), long * 0.34 * lip * flat];
    }, { isRound: true, map: [1.6, 0.4] });
    const own = { turn: [-0.16, 0, -0.5], ...wood };
    const tip = (x, y, z) => {
      const [cy, cz] = [y * Math.cos(-0.16) - z * Math.sin(-0.16), y * Math.sin(-0.16) + z * Math.cos(-0.16)];
      return [x * Math.cos(-0.5) - cy * Math.sin(-0.5) + 0.02, x * Math.sin(-0.5) + cy * Math.cos(-0.5) - 0.02, cz + 0.42];
    };
    put(body, '#b5562c', tip(0, 0, 0), { ...own, bin: 'gloss' });
    put(box(0.05, 0.04, 0.62, 0.012, 0.01), '#3a2230', tip(0, -0.066, 0.46), { ...own, bin: 'gloss' });
    put(spun('cello head', [[0, 0], [0.03, 0.01], [0.034, 0.08], [0.02, 0.12], [0, 0.13]], 20, 0.004), '#8a3f22', tip(0, -0.055, 0.76), { ...own, bin: 'gloss' });
    [-1, 1].forEach((side) => [0.79, 0.84].forEach((z) => put(orb(0.018), '#3a2230', tip(side * 0.052, -0.05, z), shiny)));
    put(box(0.12, 0.024, 0.05, 0.008, 0.006), '#e8b77a', tip(0, -0.076, -0.08), own);
    put(box(0.07, 0.02, 0.17, 0.02, 0.006), '#3a2230', tip(0, -0.07, -0.23), { ...own, bin: 'gloss' });
    [-0.0135, -0.0045, 0.0045, 0.0135].forEach((x) => put(box(0.0026, 0.0026, 1.02, 0.001, 0.001), '#fff6e0', tip(x, -0.098, 0.31), own));
    [-1, 1].forEach((side) => put(tubeOf([[side * 0.07, 0, 0.05], [side * 0.052, 0, 0.02], [side * 0.078, 0, -0.04], [side * 0.058, 0, -0.08]], 0.005, { sides: 5, steps: 14 }), '#271c19', tip(0, -0.066, -0.05), own));
    put(drum(0.006, 0.01, 0.1, 0, 0), theme.trim, tip(0, 0, -0.38), { ...own, bin: 'metal' });
  },
};

function garland({ kit, root, theme }) {
  const [half, count] = [wide / 2 - 0.12, 25];
  const sag = (x) => 2.72 - 0.17 * Math.abs(Math.cos((x / half) * Math.PI * 1.5)) ** 0.8;
  kit.part(root, (put) => {
    put(tubeOf(Array.from({ length: 61 }, (_, i) => { const x = (i / 30 - 1) * half; return [x, -0.05, sag(x)]; }), 0.006, { sides: 5, steps: 120 }), '#4a3a4a');
    [-1, -1 / 3, 1 / 3, 1].forEach((part) => put(orb(0.028), BRASS, [part * half, -0.04, 2.72], brass));
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.5) / count) * 2 * half - half;
      put(drum(0.013, 0.013, 0.026, 0, 0.003), '#4a3a4a', [x, -0.05, sag(x) - 0.014]);
      put(orb(0.028), ['#ffe08a', '#f8cca5', '#fff3c9', theme.tint][i % 4], [x, -0.05, sag(x) - 0.048], { size: [1, 1, 1.24], ...shiny });
    }
  }, { at: [0, deep / 2, 0] });
}

export function decorate(kit, shell, { room, id, file, pictures }) {
  const { root, theme, side } = shell;
  const luck = chance(file.decor + room * 101);
  const waiting = luck.shuffled(pictures.map((_, i) => i).filter((i) => i % 2 === room));
  const own = { kit, theme, id, nextPicture: () => pictures[waiting.pop()] };
  const spots = file.spots[room];
  const groups = [];
  const standAt = (place) => {
    groups.push(kit.group(root, { at: place.at, turn: [0, 0, place.turn] }));
    return groups.at(-1);
  };
  const walls = [...(luck.below(3) ? ['window', 'photos'] : ['photos', 'window']), ...luck.shuffled(['console', 'cabinet'])];
  const floors = luck.shuffled(id === 'greenhouse' ? ['plants', 'tea', 'corner', 'sofa'] : ['sofa', 'corner', 'plants', 'tea']);
  spots.wall.forEach((some, i) => {
    if (some) return;
    const [kind] = walls.splice(i === 1 && spots.high[0] && walls[0] === 'window' ? 1 : 0, 1);
    const mine = { ...own, seed: luck.below(90), root: standAt(spotOf(room, 'wall', i)) };
    WALL[kind](mine);
    EXTRA[kind]?.(mine);
  });
  spots.floor.forEach((some, i) => {
    if (some) return;
    FLOOR[floors.shift()]({ ...own, seed: luck.below(90), root: standAt(spotOf(room, 'floor', i)) });
  });
  groups.push(kit.part(root, (put) => CORNER[id](put, theme), { at: [side * (wide / 2 - 0.32), deep / 2 - 0.27, 0], turn: [0, 0, side * -0.35] }));
  if (!spots.high[0]) garland({ kit, root, theme });
  return groups;
}
