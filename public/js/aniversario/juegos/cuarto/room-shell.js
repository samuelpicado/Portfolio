import { rounded, slab, TAU, THREE } from '../base/table-set.js';
import {
  box, drum, HALF, hoop, orb, pale, spun, tint, tubeOf,
} from '../base/model-parts.js';
import {
  BRASS, brass, cloth, heartOf, knob, linen, shiny, stud, wood,
} from '../base/model-trinkets.js';
import { DOOR, HATCH, originOf, RAIL, sideOf, SIZES } from './room-themes.js';
import { clamp, UPRIGHT } from '../base/model-kit.js';
import { fair } from './room-parts.js';
import { paintFloor, paintPaper, paintRug } from './room-paint.js';

const { wide, deep, tall, wall } = SIZES;
const PAPER = 1.3;
const FLOOR = 1.7;
const BASE = 0.13;

function repeated(kit, name, paint, unit) {
  const map = kit.stage.painting(name, paint);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / unit, 1 / unit);
  return kit.stage.keep(new THREE.MeshLambertMaterial({ map }));
}

function sheetOf(outline, holes = []) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes = holes.map((hole) => new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ShapeGeometry(shape);
}
const square = (left, low, right, high) => [[left, low], [right, low], [right, high], [left, high]];

export const doorOf = (side) => [side * (wide / 2), DOOR.at, 0];
export const outOf = (side) => -HALF * side;

const PANELS = {
  boards(put, along, theme) {
    const count = Math.round(along / 0.3);
    const step = along / count;
    const high = RAIL - BASE;
    put(box(along, 0.018, high, 0.002, 0.002), tint(theme.panel, 0.42), [0, -0.009, BASE + high / 2], wood);
    for (let i = 0; i < count; i += 1) put(box(step - 0.01, 0.034, high - 0.03, 0.004, 0.007), theme.panel, [-along / 2 + (i + 0.5) * step, -0.019, BASE + high / 2 - 0.015], wood);
  },
  frames(put, along, theme) {
    const count = Math.max(1, Math.round(along / 0.86));
    const step = along / count;
    const high = RAIL - BASE - 0.05;
    put(box(along, 0.024, high, 0.002, 0.004), theme.panel, [0, -0.012, BASE + high / 2], wood);
    for (let i = 0; i < count; i += 1) {
      const x = -along / 2 + (i + 0.5) * step;
      const [across, up] = [step - 0.17, high - 0.17];
      put(box(across, 0.02, up, 0.02, 0.009), tint(theme.panel, 0.1), [x, -0.028, BASE + high / 2], wood);
      put(box(across - 0.12, 0.016, up - 0.12, 0.014, 0.007), fair(theme.panel, 0.05), [x, -0.042, BASE + high / 2], wood);
    }
  },
};
const PANEL = { theatre: 'frames', greenhouse: 'frames', attic: 'boards', clockwork: 'boards', library: 'frames', music: 'boards' };

function trims(put, from, to, theme, id) {
  const along = to - from;
  const middle = (from + to) / 2;
  if (along <= 0.05) return;
  const local = (geometry, color, [x, y, z], options) => put(geometry, color, [x + middle, y, z], options);
  PANELS[PANEL[id]](local, along, theme);
  local(box(along, 0.045, BASE, 0.004, 0.012), tint(theme.panel, 0.18), [0, -0.0225, BASE / 2], wood);
  local(box(along, 0.06, 0.05, 0.004, 0.016), theme.trim, [0, -0.03, RAIL - 0.02], wood);
  local(box(along, 0.034, 0.028, 0.004, 0.01), tint(theme.trim, 0.14), [0, -0.017, RAIL + 0.02], wood);
}
function crown(put, from, to, theme) {
  const along = to - from;
  const middle = (from + to) / 2;
  put(box(along, 0.05, 0.11, 0.004, 0.02), theme.trim, [middle, -0.025, tall - 0.055], wood);
  put(box(along, 0.085, 0.045, 0.004, 0.016), pale(theme.trim, 0.12), [middle, -0.0425, tall - 0.024], wood);
  put(box(along, 0.022, 0.024, 0.004, 0.008), tint(theme.trim, 0.12), [middle, -0.011, tall - 0.14], wood);
}

function stopDoor(put, theme) {
  const [half, high] = [DOOR.wide / 2, DOOR.tall];
  const color = tint(theme.panel, 0.18);
  [-1, 1].forEach((side) => put(box(0.06, 0.026, high, 0.004, 0.005), color, [side * (half - 0.018), wall - 0.02, high / 2], wood));
  put(box(DOOR.wide, 0.026, 0.06, 0.004, 0.005), color, [0, wall - 0.02, high - 0.022], wood);
}
function frameDoor(put, theme) {
  const [half, high] = [DOOR.wide / 2, DOOR.tall];
  [-1, 1].forEach((side) => {
    put(box(0.13, 0.075, high + 0.04, 0.008, 0.016), theme.trim, [side * (half + 0.055), -0.03, high / 2], wood);
    put(box(0.05, 0.095, high + 0.02, 0.006, 0.014), pale(theme.trim, 0.12), [side * (half + 0.055), -0.032, high / 2], wood);
    put(box(0.17, 0.1, 0.17, 0.01, 0.016), theme.trim, [side * (half + 0.055), -0.034, 0.085], wood);
    put(box(0.02, wall, high, 0.004, 0.004), tint(theme.panel, 0.1), [side * (half + 0.004), wall / 2, high / 2], wood);
  });
  put(box(DOOR.wide + 0.32, 0.1, 0.16, 0.012, 0.02), theme.trim, [0, -0.035, high + 0.09], wood);
  put(box(DOOR.wide + 0.42, 0.14, 0.05, 0.012, 0.016), pale(theme.trim, 0.14), [0, -0.045, high + 0.19], wood);
  put(box(DOOR.wide, wall, 0.02, 0.004, 0.004), tint(theme.panel, 0.1), [0, wall / 2, high + 0.004], wood);
  put(box(DOOR.wide + 0.02, wall + 0.1, 0.018, 0.004, 0.006), tint(theme.trim, 0.25), [0, wall / 2 - 0.04, 0.009], wood);
}

export function buildShell(kit, room, theme, id) {
  const { stage } = kit;
  const side = sideOf(room);
  const root = kit.group(stage.world, { at: [originOf(room), 0, 0] });
  const paper = repeated(kit, `paper ${id}`, () => paintPaper(theme), PAPER);
  const boards = repeated(kit, `floor ${id}`, () => paintFloor(theme), FLOOR);
  const [half, far] = [wide / 2, deep / 2];

  stage.add(sheetOf(square(-half, -far, half, far)), boards, { at: [0, 0, 0], parent: root, casts: false });
  stage.add(sheetOf(square(-half, 0, half, tall)), paper, { at: [0, far, 0], turn: UPRIGHT, parent: root, casts: false });
  const place = { at: [side * half, 0, 0], turn: [0, 0, outOf(side)] };
  const doorWall = kit.group(root, place);
  const along = (y) => -y * side;
  const [doorAt, hatchAt] = [along(DOOR.at), along(HATCH.at)];
  stage.add(sheetOf(square(-far, 0, far, tall), [
    square(doorAt - DOOR.wide / 2, 0.001, doorAt + DOOR.wide / 2, DOOR.tall), square(hatchAt - HATCH.wide / 2, HATCH.low, hatchAt + HATCH.wide / 2, HATCH.low + HATCH.tall),
  ]), paper, { turn: UPRIGHT, parent: doorWall, casts: false });

  kit.part(root, (put, heap) => {
    put(box(wide + wall * 2, deep + wall * 2, 0.3, 0.12, 0.05), tint(theme.panel, 0.32), [0, 0, -0.156], wood);
    put(box(wide + wall * 2 + 0.12, deep + wall * 2 + 0.12, 0.1, 0.14, 0.04), theme.trim, [0, 0, -0.29], wood);
    put(box(wide + wall * 2, wall, tall + 0.02, 0.01, 0.01), theme.wall, [0, far + wall / 2 + 0.004, tall / 2]);
    put(box(wide + wall * 2 + 0.04, wall + 0.06, 0.07, 0.02, 0.02), theme.trim, [0, far + wall / 2, tall + 0.03], wood);
    put(box(wall + 0.06, wall + 0.06, tall + 0.09, 0.02, 0.02), theme.trim, [-side * (half + wall / 2), far + wall / 2, tall / 2], wood);
    heap.at([0, far, 0], 0, (own) => {
      trims(own, -half, half, theme, id);
      crown(own, -half, half, theme);
    });
    heap.at([side * half, 0, 0], outOf(side), (own) => {
      const cut = [[doorAt - DOOR.wide / 2 - 0.12, doorAt + DOOR.wide / 2 + 0.12]];
      trims(own, -far, cut[0][0], theme, id);
      trims(own, cut[0][1], far, theme, id);
      crown(own, -far, far, theme);
      const pieces = [
        [-far, 0, doorAt - DOOR.wide / 2, tall], [doorAt + DOOR.wide / 2, 0, far, tall], [doorAt - DOOR.wide / 2, DOOR.tall, doorAt + DOOR.wide / 2, tall],
      ].flatMap(([left, low, right, high]) => {
        const [one, other] = [hatchAt - HATCH.wide / 2, hatchAt + HATCH.wide / 2];
        if (left > one || right < other) return [[left, low, right, high]];
        return [[left, low, one, high], [other, low, right, high], [one, low, other, HATCH.low], [one, HATCH.low + HATCH.tall, other, high]];
      });
      pieces.forEach(([left, low, right, high]) => own(box(right - left, wall / 2, high - low, 0.002, 0.002), theme.wall, [(left + right) / 2, wall / 4 + 0.004, (low + high) / 2]));
      own(box(deep + wall, wall / 2 + 0.05, 0.07, 0.02, 0.02), theme.trim, [-side * (wall / 2), wall / 4, tall + 0.03], wood);
      own(box(wall / 2 + 0.05, wall / 2 + 0.05, tall + 0.09, 0.016, 0.016), theme.trim, [side * (far + 0.01), wall / 4, tall / 2], wood);
    });
    heap.at([side * half, DOOR.at, 0], outOf(side), (own) => frameDoor(own, theme));
    heap.at([side * half, HATCH.at, HATCH.low + HATCH.tall / 2], outOf(side), (own) => {
      const [w, h] = [HATCH.wide, HATCH.tall];
      [-1, 1].forEach((way) => {
        own(box(0.07, 0.07, h + 0.14, 0.01, 0.014), theme.trim, [way * (w / 2 + 0.03), -0.02, 0], wood);
        own(box(w + 0.2, 0.07, 0.07, 0.01, 0.014), theme.trim, [0, -0.02, way * (h / 2 + 0.03)], wood);
        own(box(0.012, wall, h, 0.002, 0.002), tint(theme.panel, 0.2), [way * (w / 2), wall / 2, 0], wood);
        own(box(w, wall, 0.012, 0.002, 0.002), tint(theme.panel, 0.2), [0, wall / 2, way * (h / 2)], wood);
      });
      own(box(w + 0.3, 0.2, 0.045, 0.02, 0.012), pale(theme.trim, 0.1), [0, -0.09, -h / 2 - 0.05], wood);
      [-1, 1].forEach((way) => own(tubeOf([[0, -0.14, 0], [0, -0.09, -0.12], [0, -0.01, -0.17]], 0.018, { sides: 6, steps: 6 }), BRASS, [way * w * 0.42, -0.02, -h / 2 - 0.07], brass));
    });
  });

  const stops = kit.part(root, (put) => stopDoor(put, theme), { at: [side * half, DOOR.at, 0], turn: [0, 0, outOf(side)] });

  const rug = stage.painting(`rug ${id}`, () => paintRug(theme.rug));
  const mat = stage.add(new THREE.CircleGeometry(1.06, 72), stage.keep(new THREE.MeshLambertMaterial({ map: rug, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), { at: [side * 1.96, -0.7, 0.014], parent: root, casts: false });
  kit.part(root, (put) => {
    put(hoop(1.06, 0.014, 40), theme.rug[1], [side * 1.96, -0.7, 0.012], cloth);
    for (let i = 0; i < 64; i += 1) {
      const angle = (i / 64) * TAU;
      put(box(0.075, 0.016, 0.008, 0.004, 0.002), theme.rug[1], [side * 1.96 + Math.cos(angle) * 1.1, -0.7 + Math.sin(angle) * 1.1, 0.008], { turn: [0, 0, angle], ...linen });
    }
  });

  return {
    root, side, mat, theme, stops,
  };
}

export function buildDoor(kit, shell, theme) {
  const { side } = shell;
  const hinge = kit.group(kit.stage.world, { at: [side * (wide / 2 + wall / 2), DOOR.at + DOOR.wide / 2 - 0.015, 0], turn: [0, 0, outOf(side)] });
  const w = DOOR.wide - 0.03;
  const h = DOOR.tall - 0.03;
  const reach = side * (w / 2);
  const leaf = kit.group(hinge, { at: [reach, 0, 0] });
  const color = theme.wood;
  kit.part(leaf, (put) => {
    put(box(w, 0.07, h, 0.01, 0.01), color, [0, 0, h / 2 + 0.018], wood);
    [-1, 1].forEach((face) => {
      [[0, 0.42, w - 0.3, 0.5], [0, h - 0.42, w - 0.3, 0.5]].forEach(([x, z, across, up]) => {
        put(box(across, 0.018, up, 0.03, 0.008), tint(color, 0.2), [x, face * 0.035, z], wood);
        put(box(across - 0.12, 0.022, up - 0.12, 0.024, 0.01), fair(color, 0.07), [x, face * 0.042, z], wood);
      });
      put(box(w - 0.06, 0.014, 0.09, 0.02, 0.006), BRASS, [0, face * 0.038, 0.075], brass);
      [-1, 1].forEach((way) => [0.05, 0.1].forEach((z) => stud(put, [way * (w / 2 - 0.07), face * 0.046, z], 0.008, { turn: [HALF, 0, 0] })));
    });
    [0.24, h / 2, h - 0.2].forEach((z) => put(drum(0.024, 0.024, 0.13, 10, 0.006), BRASS, [-reach, -0.03, z], brass));
  });
  return { hinge, leaf, turn: outOf(side), side };
}

const RINGS = 40;
const SIDES = 8;
function halfRing(way) {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => {
    const angle = 0.1 + (i / 12) * (Math.PI - 0.2);
    return new THREE.Vector3(way * Math.sin(angle) * 0.166, 0, -Math.cos(angle) * 0.166);
  }));
  return new THREE.TubeGeometry(curve, RINGS, 0.0085, SIDES);
}
export function buildHeart(kit, leaf, room) {
  const { stage } = kit;
  const face = kit.group(leaf, { turn: [0, 0, room ? Math.PI : 0] });
  const root = kit.group(face, { at: [0, -0.046, 1.06] });
  kit.part(root, (put) => {
    put(drum(0.235, 0.235, 0.03, 44, 0.008), BRASS, [0, -0.005, 0], { turn: [HALF, 0, 0], ...brass });
    put(hoop(0.222, 0.013, 44), pale(BRASS, 0.3), [0, -0.022, 0], { turn: [HALF, 0, 0], ...brass });
    for (let i = 0; i < 10; i += 1) stud(put, [Math.cos((i / 10) * TAU) * 0.2, -0.022, Math.sin((i / 10) * TAU) * 0.2], 0.009, { turn: [HALF, 0, 0] });
    [-1, 1].forEach((way) => put(tubeOf(Array.from({ length: 13 }, (_, i) => {
      const angle = 0.1 + (i / 12) * (Math.PI - 0.2);
      return [way * Math.sin(angle) * 0.166, -0.02, -Math.cos(angle) * 0.166];
    }), 0.0105, { sides: 8, steps: 40 }), '#5a2a3c', [0, 0, 0]));
  });
  const dial = kit.group(root, { at: [0, -0.021, 0] });
  kit.part(dial, (put) => {
    put(drum(0.147, 0.147, 0.01, 44, 0.004), pale(BRASS, 0.16), [0, 0, 0], { turn: [HALF, 0, 0], ...brass });
    put(heartOf(0.222, 0.012, 0.004), '#4a1230', [0, -0.004, 0.004], { turn: UPRIGHT });
  });
  const halves = [-1, 1].map((way) => {
    const own = kit.group(dial, { at: [0, -0.012, 0.004] });
    kit.part(own, (put) => {
      put(halfHeart(0.204, way), '#e0245e', [0, 0, 0], { turn: UPRIGHT, ...shiny });
      stud(put, [way * 0.052, -0.022, 0.045], 0.009, { turn: [HALF, 0, 0] });
    });
    own.visible = false;
    return own;
  });
  const glow = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffe27a' }));
  const rings = [-1, 1].map((way) => {
    const ring = stage.add(halfRing(way), glow, { parent: root, at: [0, -0.027, 0], casts: false, gets: false });
    ring.geometry.setDrawRange(0, 0);
    ring.visible = false;
    return ring;
  });
  return {
    root, dial, halves,
    wind(half, value) {
      const rows = Math.round(clamp(value) * RINGS);
      rings[half].visible = rows > 0;
      rings[half].geometry.setDrawRange(0, rows * SIDES * 6);
    },
    fitAt: { group: root, at: [0, -0.05, 0] },
  };
}

export function halfHeart(size, way) {
  const line = new THREE.Shape();
  const unit = size / 80;
  line.moveTo(0, 24 * unit);
  line.bezierCurveTo(way * 4 * unit, 32 * unit, way * 11 * unit, 37 * unit, way * 20 * unit, 37 * unit);
  line.bezierCurveTo(way * 31 * unit, 37 * unit, way * 40 * unit, 29 * unit, way * 40 * unit, 16 * unit);
  line.bezierCurveTo(way * 40 * unit, 1 * unit, way * 28 * unit, -13 * unit, 0, -34 * unit);
  line.lineTo(5 * unit, -22 * unit);
  line.lineTo(-5 * unit, -10 * unit);
  line.lineTo(5 * unit, 3 * unit);
  line.lineTo(-4 * unit, 14 * unit);
  line.closePath();
  return slab(line, 0.03, 0.012, { segments: 3, curve: 9 });
}

export function buildHatch(kit, shell, theme) {
  const { root, side } = shell;
  const frame = kit.group(root, { at: [side * (wide / 2), HATCH.at, HATCH.low + HATCH.tall / 2], turn: [0, 0, outOf(side)] });
  const [w, h] = [HATCH.wide / 2 - 0.012, HATCH.tall - 0.02];
  const leaves = [-1, 1].map((way) => {
    const hinge = kit.group(frame, { at: [way * (HATCH.wide / 2 - 0.006), 0.012, 0] });
    kit.part(hinge, (put) => {
      put(box(w, 0.03, h, 0.01, 0.007), theme.wood, [(-way * w) / 2, 0, 0], wood);
      put(box(w - 0.1, 0.016, h - 0.12, 0.016, 0.006), fair(theme.wood, 0.07), [(-way * w) / 2, -0.016, 0], wood);
      put(heartOf(0.1, 0.008), theme.tint, [(-way * w) / 2, -0.024, 0.02], { turn: UPRIGHT, ...shiny });
      knob(put, [-way * (w - 0.05), -0.018, -0.08], 0.017);
      if (way < 0) put(box(0.044, 0.014, h, 0.006, 0.005), fair(theme.wood, 0.04), [HATCH.wide / 2 - 0.006, -0.02, 0], wood);
    });
    return { hinge, way };
  });
  const bell = kit.part(frame, (put) => {
    put(spun('hatch bell', [[0, 0.09], [0.012, 0.088], [0.03, 0.07], [0.04, 0.03], [0.062, 0.004], [0.066, 0], [0.056, 0.004], [0.034, 0.03], [0, 0.06]], 22, 0.002), BRASS, [0, 0, -0.09], brass);
    put(orb(0.014, 9), BRASS, [0, 0, -0.092], brass);
  }, { at: [0, -0.09, HATCH.tall / 2 + 0.24] });
  kit.part(frame, (put) => put(tubeOf([[0, 0, 0], [0, -0.05, 0.03], [0, -0.09, 0.01]], 0.01, { sides: 6, steps: 6 }), BRASS, [0, 0, HATCH.tall / 2 + 0.24], brass));
  return { frame, leaves, bell };
}

export { rounded };
