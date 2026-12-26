import {
  CORNER, deedPlace, notePlace, NOTES, paintBoard, paintDeck, paintDeeds, paintNotes, PAWNED, PLAIN_DEED, PLAIN_NOTE, SIDE,
} from './monopoly-paint.js';
import { HOTEL } from './rules-monopoly.js';
import {
  ball, joined, lathe, rounded, sheet, slab, TAU, THREE, tray, trayPieces,
} from './table-set.js';

export const RIM = 0.55;
export const THICK = 0.5;
export const WIDE = SIDE + RIM * 2;
const TRAY = { wide: SIDE, tall: SIDE, thick: THICK, rim: RIM, radius: 0.4 };
const NOTE = [0.92, 0.46];
const SHEETS = 0.016;
export const DEED = [0.7, 0.9];
export const DECKS = { luck: { at: [2.9, 2.6], name: 'Suerte' }, mail: { at: [-2.9, -2.6], name: 'Buzón' } };
const CARD = [2.1, 1.4];

const turned = ([x, y], side) => [[x, y], [y, -x], [-x, -y], [-y, x]][side];
export function placeOf(cell, [across = 0, up = 0] = []) {
  const [side, step] = [Math.floor(cell / 10), cell % 10];
  const reach = SIDE / 2;
  const [x, y] = step ? [reach - CORNER - (step - 0.5), CORNER / 2 - reach] : [reach - CORNER / 2, CORNER / 2 - reach];
  if (step) return turned([x + across, y + up], side);
  const [cornerX, cornerY] = turned([x, y], side);
  return [cornerX + across, cornerY + up];
}
export const angleOf = (cell) => -Math.floor(cell / 10) * (Math.PI / 2);

const SPREAD = [[[0, -0.26]], [[-0.2, 0], [0.2, -0.46]], [[-0.22, 0.08], [0.23, -0.2], [-0.2, -0.54]]];
const VISIT = [[-0.56, 0.36], [-0.56, -0.2], [0.02, -0.57]];
const LOCKED = [[0.22, 0.22], [0.02, 0.4], [0.42, 0.04]];
export function spotOf(side, { cell, isHeld, order, count }) {
  if (cell === 10) return [...placeOf(cell, isHeld ? LOCKED[count > 1 ? side : 0] : VISIT[side]), isHeld ? 0.05 : 0.01];
  if (cell % 10 === 0) return [...placeOf(cell, count === 1 ? [0, 0] : [[-0.34, 0.2], [0.34, -0.1], [-0.16, -0.42]][order]), 0.01];
  return [...placeOf(cell, SPREAD[count - 1][order]), 0.01];
}

const tube = (points, radius, { segments = 36, sides = 12, taper = 0 } = {}) => {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(curve, segments, radius, sides);
  if (!taper) return geometry;
  const { position } = geometry.attributes;
  const [middle, spot] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let ring = 0; ring <= segments; ring += 1) {
    curve.getPointAt(ring / segments, middle);
    const size = 1 - taper * (ring / segments) ** 1.3;
    for (let i = 0; i <= sides; i += 1) {
      const k = ring * (sides + 1) + i;
      spot.fromBufferAttribute(position, k).sub(middle).multiplyScalar(size).add(middle);
      position.setXYZ(k, spot.x, spot.y, spot.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
};
const upright = (geometry) => geometry.rotateX(Math.PI / 2);

const TOKENS = {
  octopus() {
    const head = lathe([[0, 0.12], [0.13, 0.13], [0.165, 0.19], [0.17, 0.26], [0.21, 0.36], [0.215, 0.45], [0.19, 0.55], [0.13, 0.625], [0.06, 0.655], [0, 0.66]], { segments: 48, bevel: 0.03 });
    const arms = Array.from({ length: 8 }, (_, i) => {
      const angle = ((i + 0.5) / 8) * TAU;
      const out = (radius, high, lean = 0) => [Math.cos(angle + lean) * radius, Math.sin(angle + lean) * radius, high];
      const way = i % 2 ? 1 : -1;
      return [tube([out(0.07, 0.2), out(0.17, 0.13), out(0.27, 0.052, way * 0.12), out(0.35, 0.05, way * 0.3), out(0.385, 0.1, way * 0.46), out(0.35, 0.145, way * 0.5), out(0.32, 0.12, way * 0.42)], 0.052, { taper: 0.62 })];
    });
    const tips = arms.map((_, i) => {
      const angle = ((i + 0.5) / 8) * TAU + (i % 2 ? 1 : -1) * 0.42;
      return [ball(0.02, [Math.cos(angle) * 0.32, Math.sin(angle) * 0.32, 0.12], 10)];
    });
    const face = (x, y, z, out) => {
      const size = out / Math.hypot(x, y, z);
      return [x * size, y * size, 0.44 + z * size];
    };
    const eyes = [-1, 1];
    return [
      [[[head], ...arms, ...tips], 'body'],
      [eyes.map((way) => [ball(0.064, face(way * 0.42, -0.72, 0.42, 0.185), 20)]), 'ivory'],
      [eyes.map((way) => [ball(0.038, face(way * 0.4, -0.76, 0.46, 0.224), 16)]), 'deep'],
      [[[tube([face(-0.24, -0.98, 0.02, 0.216), face(0, -1, -0.12, 0.222), face(0.24, -0.98, 0.02, 0.216)], 0.013, { segments: 14, sides: 8 })]], 'deep'],
    ];
  },
  car() {
    const side = new THREE.Shape();
    side.moveTo(-0.4, 0.1);
    side.bezierCurveTo(-0.43, 0.2, -0.4, 0.25, -0.31, 0.262);
    side.bezierCurveTo(-0.24, 0.272, -0.21, 0.28, -0.18, 0.32);
    side.bezierCurveTo(-0.13, 0.4, -0.07, 0.43, 0.03, 0.43);
    side.bezierCurveTo(0.15, 0.43, 0.2, 0.36, 0.24, 0.29);
    side.bezierCurveTo(0.33, 0.28, 0.42, 0.25, 0.41, 0.1);
    side.closePath();
    const glass = new THREE.Shape();
    glass.moveTo(-0.15, 0.29);
    glass.bezierCurveTo(-0.11, 0.37, -0.06, 0.395, 0.03, 0.395);
    glass.bezierCurveTo(0.12, 0.395, 0.16, 0.35, 0.19, 0.29);
    glass.closePath();
    const pane = slab(rounded(0.15, 0.25, 0.03), 0.02, 0.005, { segments: 2 });
    const wheels = [-0.24, 0.25].flatMap((x) => [-1, 1].map((way) => [x, way * 0.165, 0.09]));
    const wheel = lathe([[0, 0], [0.095, 0], [0.095, 0.075], [0, 0.075]], { segments: 32, bevel: 0.014 }).translate(0, 0, -0.0375).rotateX(Math.PI / 2);
    const hub = lathe([[0, 0], [0.05, 0], [0.045, 0.085], [0, 0.085]], { segments: 24, bevel: 0.006 }).translate(0, 0, -0.0425).rotateX(Math.PI / 2);
    return [
      [[[upright(slab(side, 0.3, 0.035, { segments: 5, curve: 18 }))]], 'body'],
      [[[upright(slab(glass, 0.352, 0.008, { segments: 2, curve: 16 }))], [pane.clone().rotateY(-0.86), [-0.128, 0, 0.373]], [pane.clone().rotateY(0.92), [0.183, 0, 0.363]]], 'deep'],
      [wheels.map((at) => [wheel, at]), 'deep'],
      [[...wheels.map((at) => [hub, at]), ...[-0.1, 0.1].map((y) => [ball(0.034, [-0.405, y, 0.19], 14)])], 'gold'],
      [[-0.1, 0.1].map((y) => [ball(0.024, [0.408, y, 0.19], 12)]), 'rose'],
    ];
  },
  hat() {
    const crown = lathe([[0, 0.035], [0.215, 0.035], [0.205, 0.2], [0.235, 0.42], [0.21, 0.445], [0, 0.43]], { segments: 56, bevel: 0.02 });
    const brim = lathe([[0, 0], [0.36, 0.028], [0.385, 0.062], [0.36, 0.062], [0.2, 0.05]], { segments: 64, bevel: 0.01 });
    const band = lathe([[0.214, 0.055], [0.224, 0.06], [0.216, 0.14], [0.206, 0.145]], { segments: 56, bevel: 0.004 });
    return [[[[crown], [brim]], 'body'], [[[band]], 'rose']];
  },
};
const FIGURES = { rose: 'octopus', chrome: 'car', gold: 'hat' };

function house() {
  const front = new THREE.Shape();
  front.moveTo(-0.095, 0);
  front.lineTo(0.095, 0);
  front.lineTo(0.095, 0.13);
  front.lineTo(0, 0.225);
  front.lineTo(-0.095, 0.13);
  front.closePath();
  return joined([[upright(slab(front, 0.2, 0.012, { segments: 3 })), [0, 0, 0.004]], [new THREE.BoxGeometry(0.045, 0.05, 0.09), [0.045, 0.04, 0.21]]]);
}
function hotel() {
  const front = new THREE.Shape();
  front.moveTo(-0.24, 0);
  front.lineTo(0.24, 0);
  front.lineTo(0.24, 0.2);
  front.lineTo(0.13, 0.31);
  front.lineTo(-0.13, 0.31);
  front.lineTo(-0.24, 0.2);
  front.closePath();
  return joined([[upright(slab(front, 0.23, 0.014, { segments: 3 })), [0, 0, 0.004]], [new THREE.BoxGeometry(0.07, 0.07, 0.12), [0.1, 0.03, 0.34]], [new THREE.BoxGeometry(0.07, 0.07, 0.12), [-0.1, 0.03, 0.34]]]);
}

const cage = () => {
  const [half, high] = [0.5, 0.44];
  const steps = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((part) => part * half);
  const places = steps.flatMap((x) => [[x, -half], [x, half]]).concat(steps.slice(1, -1).flatMap((y) => [[-half, y], [half, y]]));
  const ring = rounded(half * 2 + 0.07, half * 2 + 0.07, 0.05);
  ring.holes.push(rounded(half * 2 - 0.05, half * 2 - 0.05, 0.03, THREE.Path));
  const frame = slab(ring, 0.05, 0.014, { segments: 3 });
  const bar = new THREE.CylinderGeometry(0.017, 0.017, high, 12).rotateX(Math.PI / 2);
  return joined([[frame, [0, 0, 0.03]], [frame, [0, 0, high]], ...places.map(([x, y]) => [bar, [x, y, high / 2 + 0.02]])]);
};

const part = (geometry, [x, y, wide, tall]) => {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, x + uv.getX(i) * wide, y + uv.getY(i) * tall);
  return geometry;
};
const wrapped = (size, [plain, front, back = plain]) => {
  const geometry = new THREE.BoxGeometry(...size);
  const { uv } = geometry.attributes;
  [plain, plain, plain, plain, front, back].forEach((place, side) => {
    const [x, y, wide, tall] = inset(place, place === plain ? 0.3 : 0.004);
    for (let i = side * 4; i < side * 4 + 4; i += 1) uv.setXY(i, x + uv.getX(i) * wide, y + uv.getY(i) * tall);
  });
  geometry.clearGroups();
  return geometry;
};
const inset = ([x, y, wide, tall], edge) => [x + wide * edge, y + tall * edge, wide * (1 - edge * 2), tall * (1 - edge * 2)];

const faced = (size) => {
  const geometry = new THREE.BoxGeometry(...size);
  geometry.clearGroups();
  [[0, 24, 0], [24, 6, 1], [30, 6, 0]].forEach((group) => geometry.addGroup(...group));
  return geometry;
};

const tokenOf = (stage, name) => stage.model(`monopoly-${name}`, () => TOKENS[name]().map(([pieces, coat]) => [joined(pieces), coat]));
const MODELS = {
  house, hotel, cage,
  tab: () => slab(rounded(0.78, 0.24, 0.09), 0.05, 0.018, { segments: 4, curve: 8 }),
};
const modelOf = (stage, name) => stage.model(`monopoly-${name}`, MODELS[name]).clone();
export const pieces = (stage) => [...trayPieces(TRAY), ...Object.keys(TOKENS).map((name) => () => tokenOf(stage, name)), ...Object.keys(MODELS).map((name) => () => modelOf(stage, name))];

export function handy(amount) {
  let rest = Math.max(0, Math.round(amount));
  const counts = NOTES.map(() => 0);
  const put = (value, many) => {
    const count = Math.max(0, Math.min(many, Math.floor(rest / value)));
    counts[NOTES.indexOf(value)] += count;
    rest -= count * value;
  };
  put(1, (rest % 5) + (rest > 60 ? 5 : 0));
  put(5, ((rest / 5) % 2) + (rest > 120 ? 2 : 0));
  put(10, ((rest / 10) % 10) % 5 % 2 + (rest > 200 ? 2 : 0));
  [50, 20, 10].forEach((value) => put(value, Math.floor((rest % 100) / value)));
  put(100, ((rest / 100) % 5) + (rest >= 1000 ? 5 : 0));
  put(500, 30);
  put(100, 99);
  put(10, 99);
  return counts;
}
export function fewest(amount, most = 7) {
  let rest = amount;
  const list = NOTES.flatMap((value, kind) => {
    const count = Math.floor(rest / value);
    rest -= count * value;
    return Array(count).fill(kind);
  });
  return list.slice(0, most);
}

export function buildBoard(stage, names) {
  const { coats, kit } = stage;
  tray(stage, { ...TRAY, trim: 'gold' });
  sheet(stage, stage.painting('monopoly-board', () => paintBoard(names, Object.values(DECKS))), SIDE, SIDE, { z: 0.006, roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.3 });
  const [jailX, jailY] = placeOf(10, [0.22, 0.22]);
  stage.add(modelOf(stage, 'cage'), coats.chrome, { at: [jailX, jailY, 0] });
  const print = (map, options) => stage.keep(kit.shiny({
    map, color: '#fbf6f8', roughness: 0.55, envMapIntensity: 0.1, clearcoat: 0.12, specularIntensity: 0.4, ...options,
  }));
  const paper = stage.keep(kit.shiny({ color: '#fff4ee', roughness: 0.7, envMapIntensity: 0.1, clearcoat: 0, specularIntensity: 0.3 }));
  const notes = print(stage.painting('monopoly-notes', paintNotes), { side: THREE.DoubleSide });
  const deeds = print(stage.painting('monopoly-deeds', () => paintDeeds(names)));
  const green = stage.keep(kit.shiny({ color: '#18a566', roughness: 0.32, envMapIntensity: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.12 }));
  const red = stage.keep(kit.shiny({ color: '#e01f3d', roughness: 0.32, envMapIntensity: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.12 }));

  const decks = Object.fromEntries(Object.entries(DECKS).map(([name, { at }]) => {
    const face = print(stage.painting(`monopoly-${name}`, () => paintDeck(name)));
    const high = 0.26;
    const group = new THREE.Group();
    group.position.set(...at, 0);
    stage.world.add(group);
    stage.add(faced([...CARD, high]).translate(0, 0, high / 2), [paper, face], { parent: group, at: [0, 0, 0.01] });
    const top = stage.add(faced([...CARD, 0.018]), [paper, face], { parent: group, at: [0, 0, high + 0.02] });
    return [name, { group, top, rest: [0, 0, high + 0.02] }];
  }));

  function token(coat) {
    const root = new THREE.Group();
    tokenOf(stage, FIGURES[coat]).forEach(([geometry, name]) => stage.add(geometry.clone(), name === 'body' ? coats[coat] : coats[name], { parent: root }));
    root.scale.setScalar(FIGURES[coat] === 'octopus' ? 1.1 : 1.14);
    stage.world.add(root);
    return root;
  }
  function deed(cell, big = 1) {
    const root = new THREE.Group();
    root.scale.set(big, big, 1);
    stage.add(wrapped([...DEED, 0.022], [PLAIN_DEED, deedPlace(cell), PAWNED]), deeds, { parent: root });
    stage.world.add(root);
    return root;
  }
  const bill = (kind) => stage.add(part(new THREE.PlaneGeometry(...NOTE), inset(notePlace(kind), 0.012)), notes);
  function pile(kind, [x, y], floor, big = 1) {
    const root = new THREE.Group();
    root.position.set(x, y, floor);
    root.scale.set(big, big, 1);
    root.rotation.z = Math.sin(kind * 5 + x) * 0.05;
    const body = stage.add(wrapped([...NOTE, 1], [PLAIN_NOTE, notePlace(kind)]).translate(0, 0, 0.5), notes, { parent: root });
    stage.world.add(root);
    return {
      root,
      set(count) {
        root.visible = count > 0;
        body.scale.z = Math.max(1, count) * SHEETS;
      },
    };
  }
  function building(isHotel) {
    return stage.add(modelOf(stage, isHotel ? 'hotel' : 'house'), isHotel ? red : green);
  }
  const homeOf = (cell, i) => [...placeOf(cell, [i === HOTEL ? 0 : (i - 1.5) * 0.236, 0.62]), 0.008];
  function tab(cell, coat) {
    const mesh = stage.add(modelOf(stage, 'tab'), coats[coat], { at: [...placeOf(cell, [0, -CORNER / 2 - RIM / 2]), 0.03] });
    mesh.rotation.z = angleOf(cell);
    return mesh;
  }
  return {
    decks, token, deed, bill, pile, building, homeOf, tab, dim: stage.coats.felt,
  };
}
