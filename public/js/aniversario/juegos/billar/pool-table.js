import { heartOf } from '../base/model-trinkets.js';
import { chaos } from '../base/model-parts.js';
import { TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import {
  CUSHIONS, DEEP, FOOT, FRAME, HEAD, LONG, POCKETS, WIDE,
} from './pool-bed.js';

export const CLOTHS = {
  rose: { base: '#d95d92', high: '#e87aa8', line: '#fff0f6' },
  green: { base: '#17906f', high: '#25a883', line: '#eafff7' },
  night: { base: '#3b5fc4', high: '#5578dc', line: '#eef3ff' },
};
export const [OUTER_LONG, OUTER_WIDE] = [LONG + DEEP + FRAME, WIDE + DEEP + FRAME];
export const TOP = 0.19;
const THICK = 0.4;
const ROUND = 0.34;
const EDGE = 0.032;
const GOLD = 0.058;
export const HOLE = 0.5;
export const BOTTOM = -0.372;
const PROFILE = [[0, 0.092], [0.006, 0.112], [0.022, 0.128], [0.05, 0.138], [0.11, 0.148], [DEEP, 0.154]];

const PILE = 1024;
const paintFelt = () => blank(PILE, PILE, (brush) => {
  brush.fillStyle = '#efefef';
  brush.fillRect(0, 0, PILE, PILE);
  const some = chaos(17);
  const everywhere = (x, y, far, draw) => [-PILE, 0, PILE].forEach((ox) => [-PILE, 0, PILE].forEach((oy) => {
    const [px, py] = [x + ox, y + oy];
    if (px > -far && px < PILE + far && py > -far && py < PILE + far) draw(px, py);
  }));
  for (let i = 0; i < 70; i += 1) {
    const [x, y, far] = [some(0, PILE), some(0, PILE), some(70, 190)];
    everywhere(x, y, far, (px, py) => {
      const cloud = brush.createRadialGradient(px, py, 0, px, py, far);
      const tone = i % 2 ? '255, 255, 255' : '70, 20, 50';
      cloud.addColorStop(0, `rgba(${tone}, ${i % 2 ? 0.1 : 0.022})`);
      cloud.addColorStop(1, `rgba(${tone}, 0)`);
      brush.fillStyle = cloud;
      brush.fillRect(px - far, py - far, far * 2, far * 2);
    });
  }
  brush.lineCap = 'round';
  for (let i = 0; i < 11000; i += 1) {
    const [x, y, lean, long] = [some(0, PILE), some(0, PILE), some(-0.5, 0.5) + (i % 3 ? 0 : 1.4), some(7, 26)];
    brush.strokeStyle = i % 2 ? 'rgba(255, 255, 255, .15)' : 'rgba(70, 16, 48, .034)';
    brush.lineWidth = some(1.4, 3);
    everywhere(x, y, 28, (px, py) => {
      brush.beginPath();
      brush.moveTo(px, py);
      brush.lineTo(px + Math.cos(lean) * long, py + Math.sin(lean) * long);
      brush.stroke();
    });
  }
});
const paintNet = () => blank(256, 256, (brush, size) => {
  brush.fillStyle = '#3a1532';
  brush.fillRect(0, 0, size, size);
  const rope = (wide, color) => {
    brush.strokeStyle = color;
    brush.lineWidth = wide;
    [1, -1].forEach((way) => [-1, 0, 1, 2].forEach((i) => {
      brush.beginPath();
      brush.moveTo(way > 0 ? i * 128 - 128 : size - i * 128 + 128, -128);
      brush.lineTo(way > 0 ? i * 128 + 256 : size - i * 128 - 256, 256);
      brush.stroke();
    }));
  };
  [[34, 'rgba(14, 2, 12, .55)'], [22, '#a8527f'], [13, '#d98fb4'], [5, '#f7cfe1']].forEach(([wide, color]) => rope(wide, color));
  [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]].forEach(([x, y]) => {
    [[21, '#8c3c68'], [15, '#e8a3c4'], [7, '#ffe3ef']].forEach(([r, color]) => {
      brush.fillStyle = color;
      brush.beginPath();
      brush.arc(x, y, r, 0, TAU);
      brush.fill();
    });
  });
});
const paintGrain = () => blank(1024, 512, (brush, wide, tall) => {
  brush.fillStyle = '#5a1a46';
  brush.fillRect(0, 0, wide, tall);
  const some = chaos(41);
  for (let i = 0; i < 260; i += 1) {
    const y = some(0, tall);
    const [thick, wave, shift] = [some(0.6, 4.4), some(2, 9), some(0, TAU)];
    brush.strokeStyle = ['rgba(30, 4, 26, .3)', 'rgba(150, 58, 112, .2)', 'rgba(210, 110, 150, .1)', 'rgba(20, 2, 18, .2)'][i % 4];
    brush.lineWidth = thick;
    [-tall, 0, tall].forEach((up) => {
      brush.beginPath();
      for (let x = 0; x <= wide; x += 32) brush.lineTo(x, y + up + Math.sin((x / wide) * TAU + shift) * wave + Math.sin((x / wide) * TAU * 3 + shift * 2) * wave * 0.3);
      brush.stroke();
    });
  }
  for (let i = 0; i < 1500; i += 1) {
    brush.fillStyle = i % 2 ? 'rgba(20, 2, 18, .22)' : 'rgba(230, 140, 180, .09)';
    brush.fillRect(some(0, wide), some(0, tall), some(8, 34), 1.2);
  }
});

function lamped(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float away = length(vec2(vPlace.x / ${LONG.toFixed(2)}, vPlace.y / ${WIDE.toFixed(2)}));
        diffuseColor.rgb *= mix(1.1, 0.7, smoothstep(0.1, 1.42, away));`);
  };
  material.customProgramCacheKey = () => 'lamped';
  return material;
}

function heartRing(wide, steps) {
  const bends = [[0, 34, -28, 13, -40, -1, -40, -16], [-40, -16, -40, -29, -31, -37, -20, -37], [-20, -37, -11, -37, -4, -32, 0, -24], [0, -24, 4, -32, 11, -37, 20, -37], [20, -37, 31, -37, 40, -29, 40, -16], [40, -16, 40, -1, 28, 13, 0, 34]];
  return bends.flatMap(([ax, ay, bx, by, cx, cy, dx, dy]) => Array.from({ length: steps }, (_, i) => {
    const part = i / steps;
    const left = 1 - part;
    const at = (a, b, c, d) => a * left ** 3 + 3 * b * left * left * part + 3 * c * left * part * part + d * part ** 3;
    return [(-at(ax, bx, cx, dx) * wide) / 80, (-at(ay, by, cy, dy) * wide) / 80];
  }));
}

const SLOPE = Array.from({ length: 15 }, (_, i) => {
  const deep = (i / 14) ** 1.6 * DEEP;
  const k = Math.max(1, PROFILE.findIndex(([far]) => far >= deep - 1e-9));
  const [[from, low], [to, high]] = [PROFILE[k - 1], PROFILE[k]];
  return [deep, low + (high - low) * ((deep - from) / (to - from))];
});
function cushionOf([backA, noseA, noseB, backB]) {
  const spots = [];
  const index = [];
  const long = Math.hypot(noseB[0] - noseA[0], noseB[1] - noseA[1]);
  const along = [(noseB[0] - noseA[0]) / long, (noseB[1] - noseA[1]) / long];
  const trim = ([x, y], way) => {
    const [ux, uy] = [along[0] * way, along[1] * way];
    let most = 0;
    POCKETS.forEach((pocket) => {
      const r = pocket.r + 0.006;
      const [px, py] = [x - pocket.x, y - pocket.y];
      if (px * px + py * py >= r * r) return;
      const ahead = px * ux + py * uy;
      most = Math.max(most, -ahead + Math.sqrt(ahead * ahead - (px * px + py * py) + r * r));
    });
    return [x + ux * most, y + uy * most];
  };
  const at = (one, other, part, way) => trim([one[0] + (other[0] - one[0]) * part, one[1] + (other[1] - one[1]) * part], way);
  const rows = [[0.03, 0], ...SLOPE];
  rows.forEach(([deep, high]) => {
    [[noseA, backA, 1], [noseB, backB, -1]].forEach(([nose, back, way]) => spots.push(...at(nose, back, deep / DEEP, way), high));
  });
  const isTurned = (noseB[0] - noseA[0]) * (backA[1] - noseA[1]) - (noseB[1] - noseA[1]) * (backA[0] - noseA[0]) < 0;
  const face = (a, b, c) => index.push(...(isTurned ? [a, c, b] : [a, b, c]));
  for (let k = 0; k < rows.length - 1; k += 1) {
    const [a, b, c, d] = [k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 3];
    face(a, b, d);
    face(a, d, c);
  }
  [[noseA, backA, 0, 1], [noseB, backB, 1, -1]].forEach(([nose, back, side, way]) => {
    const start = spots.length / 3;
    SLOPE.forEach(([deep, high]) => {
      const spot = at(nose, back, deep / DEEP, way);
      spots.push(...spot, high, ...spot, -0.03);
    });
    for (let k = 0; k < SLOPE.length - 1; k += 1) {
      const [a, b, c, d] = [0, 1, 2, 3].map((i) => start + k * 2 + i);
      if (side) index.push(...(isTurned ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      else index.push(...(isTurned ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(spots.flatMap((value, i) => (i % 3 === 2 ? [] : [value])), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function bead(spots, from, to, steps = 56) {
  return new THREE.LatheGeometry(spots.map(([x, y]) => new THREE.Vector2(x, y)), steps, from + Math.PI / 2, to - from).rotateX(Math.PI / 2);
}
const arch = (inner, outer, low, high, steps = 9) => Array.from({ length: steps + 1 }, (_, i) => {
  const angle = (i / steps) * Math.PI;
  return [(inner + outer) / 2 + (Math.cos(angle) * (outer - inner)) / 2, low + Math.sin(angle) ** 0.8 * (high - low)];
});

function arcOf({ x, y }, r, from, to, steps = 26) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
}
function railShapes() {
  const [backX, backY] = [LONG + DEEP, WIDE + DEEP];
  const [corner, side] = [POCKETS[2], POCKETS[1]];
  const quarter = Math.PI / 4;
  const outer = { x: OUTER_LONG - ROUND, y: OUTER_WIDE - ROUND };
  const [down, right] = [Math.acos((backY - corner.y) / corner.r), Math.acos((backX - corner.x) / corner.r)];
  const rise = Math.asin((backY - side.y) / side.r);
  const flip = (spots) => spots.map(([x, y]) => [-x, y]).reverse();
  const top = [
    ...arcOf(outer, ROUND, quarter, Math.PI / 2, 12),
    ...flip(arcOf(outer, ROUND, quarter, Math.PI / 2, 12)),
    ...flip(arcOf(corner, corner.r, quarter, Math.PI / 2 + down, 16)).reverse(),
    ...arcOf(side, side.r, Math.PI - rise, rise, 30),
    ...arcOf(corner, corner.r, Math.PI / 2 + down, quarter, 16),
  ];
  const end = [
    ...arcOf({ x: outer.x, y: -outer.y }, ROUND, -quarter, 0, 12),
    ...arcOf(outer, ROUND, 0, quarter, 12),
    ...arcOf(corner, corner.r, quarter, -right, 16),
    ...arcOf({ x: corner.x, y: -corner.y }, corner.r, right, -quarter, 16),
  ];
  return [
    { spots: top }, { spots: top.map(([x, y]) => [-x, -y]) }, { spots: end, isEnd: true }, { spots: end.map(([x, y]) => [-x, -y]), isEnd: true },
  ];
}
function railOf({ spots, isEnd }) {
  const shape = new THREE.Shape(spots.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: TOP + THICK - EDGE * 2, bevelThickness: EDGE, bevelSize: EDGE, bevelOffset: -EDGE, bevelSegments: 5, curveSegments: 1,
  }).translate(0, 0, EDGE - THICK);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [along, across] = isEnd ? [y, x] : [x, y];
    uv.setXY(i, along / 3.1 + (isEnd ? 0.37 : 0), (across + (TOP - z)) / 1.5);
  }
  return geometry;
}
function strip(spots, half, high, rise = 0) {
  const count = spots.length;
  const [points, normals, index] = [[], [], []];
  spots.forEach(([x, y], i) => {
    const [before, after] = [spots[(i + count - 1) % count], spots[(i + 1) % count]];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [-dy / long, dx / long];
    const lean = rise ? 0.72 : 0;
    points.push(x + nx * half, y + ny * half, high, x, y, high + rise, x - nx * half, y - ny * half, high);
    normals.push(nx * lean, ny * lean, 1 - lean * 0.3, 0, 0, 1, -nx * lean, -ny * lean, 1 - lean * 0.3);
    const [a, b] = [i * 3, ((i + 1) % count) * 3];
    [0, 1].forEach((k) => index.push(a + k, a + k + 1, b + k + 1, a + k, b + k + 1, b + k));
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.normalizeNormals();
  geometry.setIndex(index);
  return geometry;
}
const roundLine = (inset) => {
  const spots = [];
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([right, up, turn]) => spots.push(...arcOf({ x: right * (OUTER_LONG - ROUND), y: up * (OUTER_WIDE - ROUND) }, ROUND - inset, (turn * Math.PI) / 2, ((turn + 1) * Math.PI) / 2, 14)));
  return spots;
};

export function createBed(stage, coat) {
  const { base, high, line } = CLOTHS[coat] ?? CLOTHS.rose;
  const root = new THREE.Group();
  stage.world.add(root);
  const add = (geometry, material, options) => stage.add(geometry, material, { parent: root, ...options });
  const jobs = [];
  const sheets = {};
  jobs.push(() => {
    const felt = stage.painting('pool felt', paintFelt);
    [felt.wrapS, felt.wrapT] = [THREE.RepeatWrapping, THREE.RepeatWrapping];
    felt.repeat.set(0.75, 0.75);
    sheets.cloth = stage.keep(lamped(new THREE.MeshLambertMaterial({ map: felt, color: base })));
    sheets.cushion = stage.keep(lamped(new THREE.MeshLambertMaterial({ map: felt, color: high })));
    const shape = new THREE.Shape([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => new THREE.Vector2(x * (LONG + DEEP), y * (WIDE + DEEP))));
    const cut = [...shape.getPoints()];
    const { corner, side } = { corner: POCKETS[2], side: POCKETS[1] };
    const [backX, backY] = [LONG + DEEP, WIDE + DEEP];
    const [reachX, reachY] = [Math.acos((backX - corner.x) / corner.r), Math.acos((backY - corner.y) / corner.r)];
    const rise = Math.asin((backY - side.y) / side.r);
    const quarter = [
      ...arcOf(corner, corner.r, -reachX, -Math.PI - (Math.PI / 2 - reachY), 26),
      ...arcOf(side, side.r, rise, -Math.PI - rise, 34),
    ];
    const other = arcOf(corner, corner.r, -reachX, -Math.PI - (Math.PI / 2 - reachY), 26).map(([x, y]) => [-x, y]).reverse();
    const half = [...quarter, ...other];
    cut.length = 0;
    cut.push(...half, ...half.map(([x, y]) => [-x, -y]));
    add(new THREE.ShapeGeometry(new THREE.Shape(cut.map(([x, y]) => new THREE.Vector2(x, y)))), sheets.cloth, { casts: false });
  });
  jobs.push(() => {
    const ink = stage.keep(new THREE.MeshBasicMaterial({ color: line, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const faint = stage.keep(new THREE.MeshBasicMaterial({ color: line, transparent: true, opacity: 0.085, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const flat = { casts: false, gets: false, order: 1 };
    add(new THREE.PlaneGeometry(0.014, WIDE * 2), ink, { at: [HEAD, 0, 0.001], ...flat });
    [HEAD, FOOT].forEach((x) => add(new THREE.CircleGeometry(0.032, 28), ink, { at: [x, 0, 0.0014], ...flat }));
    add(new THREE.ShapeGeometry(new THREE.Shape(heartRing(1.5, 20).map(([x, y]) => new THREE.Vector2(x, y)))), faint, { at: [0, -0.05, 0.001], ...flat });
    add(strip(heartRing(1.78, 24), 0.009, 0), faint, { at: [0, -0.05, 0.0012], ...flat });
  });
  jobs.push(() => CUSHIONS.forEach((spots) => add(cushionOf(spots), sheets.cushion)));
  jobs.push(() => {
    const grain = stage.painting('pool grain', paintGrain);
    [grain.wrapS, grain.wrapT] = [THREE.RepeatWrapping, THREE.RepeatWrapping];
    sheets.wood = stage.keep(stage.kit.shiny({
      map: grain, color: '#ffffff', envMap: stage.coats.rose.envMap, envMapIntensity: 0.34, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.14, specularIntensity: 0.6, specularColor: '#ffb8dc',
    }));
  });
  railShapes().forEach((rail) => jobs.push(() => add(railOf(rail), sheets.wood)));
  jobs.push(() => {
    const { gold } = stage.coats;
    add(strip(roundLine(GOLD), 0.0105, TOP + 0.0006, 0.006), gold, { casts: false, gets: false });
    const pearl = stage.keep(stage.kit.shiny({ color: '#fff3ea', envMap: stage.coats.rose.envMap, envMapIntensity: 0.5, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }));
    const middle = DEEP + FRAME / 2 + 0.012;
    const spots = [1, -1].flatMap((up) => [-2.4, -1.6, -0.8, 0.8, 1.6, 2.4].map((x) => [x, up * (WIDE + middle)])).concat([1, -1].flatMap((way) => [-0.8, 0, 0.8].map((y) => [way * (LONG + middle), y])));
    const [frame, face] = [new THREE.InstancedMesh(heartOf(0.104, 0.012, 0.004), gold, spots.length), new THREE.InstancedMesh(heartOf(0.08, 0.014, 0.004), pearl, spots.length)];
    const place = new THREE.Object3D();
    spots.forEach(([x, y], i) => {
      place.rotation.z = Math.abs(y) > WIDE ? (y > 0 ? 0 : Math.PI) : x > 0 ? -Math.PI / 2 : Math.PI / 2;
      [[frame, 0.0015], [face, 0.0065]].forEach(([mesh, high_]) => {
        place.position.set(x, y, TOP + high_);
        place.updateMatrix();
        mesh.setMatrixAt(i, place.matrix);
      });
    });
    root.add(frame, face);
  });
  const collars = [];
  jobs.push(() => {
    const net = stage.painting('pool net', paintNet);
    [net.wrapS, net.wrapT] = [THREE.RepeatWrapping, THREE.RepeatWrapping];
    const bag = stage.keep(new THREE.MeshBasicMaterial({ map: net, vertexColors: true, side: THREE.DoubleSide }));
    const hole = stage.keep(new THREE.MeshBasicMaterial({ color: '#0c0209' }));
    const hide = stage.keep(stage.kit.shiny({ color: '#3d1034', roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.3, envMap: stage.coats.rose.envMap, envMapIntensity: 0.3 }));
    const { gold, rose } = stage.coats;
    POCKETS.forEach(({ x, y, r, isSide }) => {
      const isMouth = (angle) => Math.abs(x + Math.cos(angle) * r) < LONG + DEEP - 0.004 && Math.abs(y + Math.sin(angle) * r) < WIDE + DEEP - 0.004;
      const sides = [[1, TOP - 0.02], [1, 0.08], [0.995, -0.004], [0.98, -0.08], [0.95, -0.16], [0.89, -0.235], [0.79, -0.3], [0.66, -0.345], [HOLE, BOTTOM]];
      const pouch = bead(sides.map(([part, high]) => [r * part, high]), 0, TAU, 72);
      const { index, attributes: { position, uv } } = pouch;
      const tones = [];
      const kept = [];
      const spun = isSide ? 9 : 11;
      for (let i = 0; i < position.count; i += 1) {
        const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
        const angle = Math.atan2(py, px);
        const lit = 0.62 + 0.38 * Math.cos(angle + 1.9);
        const tone = lit * (0.1 + 0.62 * Math.max(0, Math.min(1, (pz - BOTTOM) / (TOP - BOTTOM))) ** 0.8);
        tones.push(tone, tone, tone);
        uv.setXY(i, uv.getX(i) * spun, (Math.hypot(px, py) * 1.4 + pz * 1.5) / r);
      }
      pouch.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
      for (let i = 0; i < index.count; i += 3) {
        const spots = [0, 1, 2].map((k) => index.getX(i + k));
        const [mx, my, mz] = [position.getX, position.getY, position.getZ].map((get) => spots.reduce((sum, spot) => sum + get.call(position, spot), 0) / 3);
        if (mz < 0 || !isMouth(Math.atan2(my, mx))) kept.push(...spots);
      }
      pouch.setIndex(kept);
      add(pouch, bag, { at: [x, y, 0], casts: false, gets: false });
      add(new THREE.CircleGeometry(r * (HOLE + 0.03), 40), hole, { at: [x, y, BOTTOM - 0.004], casts: false, gets: false });
      const spread = isSide ? Math.PI / 2 - Math.asin((WIDE + DEEP - Math.abs(y)) / r) - 0.03 : Math.PI / 4 + Math.acos((LONG + DEEP - Math.abs(x)) / r) - 0.03;
      const middle = isSide ? Math.atan2(y, 0) : Math.atan2(Math.sign(y), Math.sign(x));
      const [from, to] = [middle - spread, middle + spread];
      const shine = stage.keep(gold.clone());
      add(bead(arch(r + 0.012, r + 0.07, TOP - 0.002, TOP + 0.03), from, to), shine, { at: [x, y, 0] });
      collars.push(shine);
      add(bead([...arch(r - 0.022, r + 0.016, TOP - 0.004, TOP + 0.022), [r - 0.022, TOP - 0.07], [r, TOP - 0.1]], from, to), hide, { at: [x, y, 0] });
      const knob = new THREE.SphereGeometry(1, 24, 16);
      [from, to].forEach((angle) => {
        const end = add(knob, shine, { at: [x + Math.cos(angle) * (r + 0.041), y + Math.sin(angle) * (r + 0.041), TOP + 0.004] });
        end.scale.set(0.04, 0.04, 0.036);
      });
      [-0.6, 0, 0.6].forEach((part) => {
        const angle = middle + spread * part;
        add(heartOf(0.046, 0.012, 0.005), rose, { at: [x + Math.cos(angle) * (r + 0.041), y + Math.sin(angle) * (r + 0.041), TOP + 0.031], turn: [0, 0, angle - Math.PI / 2], casts: false });
      });
    });
  });
  const warm = new THREE.Color('#ff2f9a');
  return {
    root,
    jobs,
    glow(pocket, part) {
      const material = collars[pocket];
      material.emissive.copy(warm);
      material.emissiveIntensity = part * 0.9;
      stage.stir();
    },
  };
}
