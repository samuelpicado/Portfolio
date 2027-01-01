import {
  ball, joined, lathe, rounded, slab, THREE,
} from '../base/table-set.js';

const box = (wide, deep, tall, [x, y, z]) => [new THREE.BoxGeometry(wide, deep, tall), [x, y, z + tall / 2]];

function half(way) {
  const shape = new THREE.Shape();
  const zig = [[0, 0.24], [0.09, 0.12], [-0.07, 0.02], [0.08, -0.1], [-0.05, -0.2], [0, -0.34]];
  shape.moveTo(...zig[0]);
  if (way < 0) {
    shape.bezierCurveTo(-0.04, 0.32, -0.11, 0.37, -0.2, 0.37);
    shape.bezierCurveTo(-0.31, 0.37, -0.4, 0.29, -0.4, 0.16);
    shape.bezierCurveTo(-0.4, 0.01, -0.28, -0.13, 0, -0.34);
  } else {
    shape.bezierCurveTo(0.04, 0.32, 0.11, 0.37, 0.2, 0.37);
    shape.bezierCurveTo(0.31, 0.37, 0.4, 0.29, 0.4, 0.16);
    shape.bezierCurveTo(0.4, 0.01, 0.28, -0.13, 0, -0.34);
  }
  zig.slice(1, -1).reverse().forEach((point) => shape.lineTo(...point));
  shape.closePath();
  return slab(shape, 0.08, 0.03, { segments: 4, curve: 16 });
}

const posts = (places, radius, tall, z = 0) => places.map(([x, y]) => [lathe([[0, 0], [radius, 0], [radius, tall], [0, tall]], { segments: 24, bevel: 0.006 }), [x, y, z]]);

const MODELS = {
  heart(kit) {
    return [[[[kit.heartShape(0.44, 0.75), [0, 0, 0.05]]], 'rose']];
  },
  bridge() {
    const arch = new THREE.Shape();
    arch.moveTo(-0.4, 0);
    arch.quadraticCurveTo(0, 0.42, 0.4, 0);
    arch.lineTo(0.28, 0);
    arch.quadraticCurveTo(0, 0.24, -0.28, 0);
    arch.closePath();
    const deck = slab(arch, 0.2, 0.015, { segments: 3, curve: 28 }).rotateX(Math.PI / 2);
    const rail = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.4, 0, 0.16), new THREE.Vector3(0, 0, 0.58), new THREE.Vector3(0.4, 0, 0.16));
    const rails = [-0.11, 0.11].map((y) => [new THREE.TubeGeometry(rail, 36, 0.018, 12), [0, y, 0]]);
    const legs = [-0.36, -0.18, 0, 0.18, 0.36].flatMap((x) => [-0.11, 0.11].flatMap((y) => posts([[x, y]], 0.013, 0.17, 0.2 - 1.3 * x * x)));
    const stream = slab(rounded(0.3, 0.44, 0.1), 0.012, 0.004, { segments: 1 });
    return [[[[deck, undefined]], 'ivory'], [[...rails, ...legs], 'gold'], [[[stream, [0, 0, 0.01]]], 'water']];
  },
  inn() {
    const roof = new THREE.Shape();
    roof.moveTo(-0.3, 0);
    roof.lineTo(0, 0.24);
    roof.lineTo(0.3, 0);
    roof.closePath();
    const top = slab(roof, 0.4, 0.015, { segments: 2 }).rotateX(Math.PI / 2);
    const windows = [[-0.13, 0.11], [0.13, 0.11], [-0.13, 0.27], [0.13, 0.27], [0, 0.27]].map(([x, z]) => box(0.075, 0.012, 0.085, [x, -0.182, z]));
    return [
      [[box(0.48, 0.36, 0.4, [0, 0, 0])], 'cream'],
      [[[top, [0, 0, 0.41]], box(0.07, 0.07, 0.2, [0.15, 0.06, 0.46])], 'rose'],
      [[...windows], 'glow'],
      [[box(0.1, 0.014, 0.16, [0, -0.182, 0.005]), box(0.56, 0.44, 0.02, [0, 0, 0])], 'walnut'],
    ];
  },
  well() {
    const wall = lathe([[0.2, 0.05], [0.2, 0.2], [0.27, 0.2], [0.28, 0], [0.2, 0]], { segments: 48, bevel: 0.01 });
    const stones = Array.from({ length: 11 }, (_, i) => [ball(0.045, [0, 0, 0], 16), [Math.cos(i * 0.571) * 0.272, Math.sin(i * 0.571) * 0.272, 0.055 + (i % 2) * 0.085]]);
    const roof = lathe([[0.25, 0], [0.24, 0.02], [0.02, 0.15], [0, 0.15]], { segments: 6, bevel: 0 });
    const bucket = lathe([[0, 0], [0.04, 0], [0.055, 0.08], [0.045, 0.08], [0, 0.02]], { segments: 28, bevel: 0 });
    return [
      [[[wall, undefined], ...stones], 'chrome'],
      [[[new THREE.CircleGeometry(0.2, 48), [0, 0, 0.08]]], 'water'],
      [[...posts([[-0.23, 0], [0.23, 0]], 0.022, 0.5), [new THREE.CylinderGeometry(0.015, 0.015, 0.46, 16).rotateZ(Math.PI / 2), [0, 0, 0.4]]], 'gold'],
      [[[roof, [0, 0.05, 0.48]]], 'rose'],
      [[[bucket, [0.03, 0, 0.24]], ...posts([[0.03, 0]], 0.006, 0.1, 0.3)], 'walnut'],
    ];
  },
  maze() {
    const lines = ['#########', '#   #   #', '# # # # #', '# #   # #', '# ##### #', '# #     #', '# # #####', '#       #', '##### ###'];
    const unit = 0.082;
    const walls = lines.flatMap((line, row) => [...line].flatMap((sign, column) => (sign === '#' ? [box(unit, unit, 0.13, [(column - 4) * unit, (4 - row) * unit, 0])] : [])));
    return [[walls, 'violet'], [[box(0.76, 0.76, 0.012, [0, 0, 0])], 'ivory']];
  },
  jail(kit) {
    const edge = [-0.24, -0.12, 0, 0.12, 0.24];
    const bars = edge.flatMap((x) => [[x, -0.24], [x, 0.24], [-0.24, x], [0.24, x]]);
    const plate = slab(rounded(0.6, 0.6, 0.05), 0.04, 0.012, { segments: 2 });
    const ring = rounded(0.6, 0.6, 0.05);
    ring.holes.push(rounded(0.46, 0.46, 0.02, THREE.Path));
    const frame = slab(ring, 0.04, 0.012, { segments: 2 });
    const lock = [[slab(rounded(0.13, 0.12, 0.02), 0.03, 0.01, { segments: 2 }).rotateX(Math.PI / 2), [0, -0.275, 0.2]], [new THREE.TorusGeometry(0.042, 0.012, 12, 28, Math.PI).rotateX(Math.PI / 2), [0, -0.275, 0.26]]];
    return [[[...posts(bars, 0.016, 0.42, 0.03)], 'chrome'], [[[plate, [0, 0, 0.03]], [frame, [0, 0, 0.47]]], 'walnut'], [[[kit.heartShape(0.3, 0.9), [0, 0, 0.13]]], 'rose'], [lock, 'gold']];
  },
  goal: () => [[[[lathe([[0, 0], [0.42, 0], [0.42, 0.05], [0.33, 0.09], [0.33, 0.14], [0.1, 0.2], [0.07, 0.3], [0, 0.3]], { segments: 72 }), undefined]], 'gold']],
  token: (kit) => [
    [[[lathe([[0, 0], [0.2, 0], [0.2, 0.035], [0.17, 0.06], [0.06, 0.1], [0.04, 0.17], [0, 0.17]], { segments: 56, bevel: 0.01 }), undefined]], 'foot'],
    [[[kit.heartShape(0.5, 0.95).rotateX(Math.PI / 2 - 0.62), [0, 0.02, 0.36]]], 'body'],
  ],
};

const modelOf = (stage, kind) => stage.model(`path-${kind}`, () => MODELS[kind](stage.kit).map(([pieces, coat]) => [joined(pieces), coat]));
const halfOf = (stage, way) => stage.model(`path-half-${way}`, () => half(way));
export const propPieces = (stage) => [...Object.keys(MODELS).map((kind) => () => modelOf(stage, kind)), ...[-1, 1].map((way) => () => halfOf(stage, way))];

export function buildProps(stage) {
  const { coats, kit } = stage;
  const glow = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffe08a' }));
  const water = stage.keep(kit.shiny({ color: '#6fb7ff', roughness: 0.1, envMapIntensity: 0.9 }));
  const build = (kind, skins) => {
    const root = new THREE.Group();
    modelOf(stage, kind).forEach(([geometry, coat]) => stage.add(geometry, { ...coats, glow, water, ...skins }[coat], { parent: root }));
    return root;
  };

  return {
    ...Object.fromEntries(['heart', 'bridge', 'inn', 'well', 'maze', 'jail'].map((kind) => [kind, () => build(kind)])),
    broken() {
      const root = new THREE.Group();
      [-1, 1].forEach((way) => {
        const part = stage.add(halfOf(stage, way), coats.rose, { parent: root, at: [way * 0.055, -0.01, 0.1] });
        part.rotation.set(0, way * 0.22, -way * 0.16);
        part.scale.setScalar(0.92);
      });
      return root;
    },
    goal() {
      const root = build('goal');
      root.userData.heart = stage.add(kit.heartShape(0.66, 0.9).rotateX(Math.PI / 2), coats.rose, { parent: root, at: [0, 0, 0.6], turn: [-0.35, 0, 0] });
      return root;
    },
    token(coat) {
      const root = build('token', { foot: coat === 'gold' ? coats.walnut : coats.gold, body: coats[coat] });
      root.scale.setScalar(1.34);
      return root;
    },
  };
}
