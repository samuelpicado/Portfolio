import { heartOf } from '../base/model-trinkets.js';
import { chaos } from '../base/model-parts.js';
import { ringPart, TAU, THREE } from '../base/table-set.js';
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
const PROFILE = [[0, 0.092], [0.006, 0.112], [0.022, 0.128], [0.05, 0.138], [0.11, 0.148], [DEEP, 0.154]];

const paintWeave = () => blank(512, 512, (brush, size) => {
  brush.fillStyle = '#f1f1f1';
  brush.fillRect(0, 0, size, size);
  const some = chaos(17);
  const step = 8;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const isOver = ((x + y) / step) % 2 < 1;
      const tone = some(-0.5, 0.5);
      brush.fillStyle = isOver ? `rgba(255, 255, 255, ${(0.42 + tone * 0.3).toFixed(3)})` : `rgba(60, 20, 45, ${(0.11 + tone * 0.07).toFixed(3)})`;
      brush.fillRect(x + (isOver ? 0 : 1), y + (isOver ? 1 : 0), step - 1, step - 1);
    }
  }
  for (let i = 0; i < 900; i += 1) {
    const [x, y, lean, long] = [some(0, size), some(0, size), some(0, TAU), some(5, 17)];
    brush.strokeStyle = i % 2 ? 'rgba(255, 255, 255, .2)' : 'rgba(60, 20, 45, .1)';
    brush.lineWidth = 1;
    [[0, 0], [size, 0], [0, size], [-size, 0], [0, -size]].forEach(([ox, oy]) => {
      brush.beginPath();
      brush.moveTo(x + ox, y + oy);
      brush.lineTo(x + ox + Math.cos(lean) * long, y + oy + Math.sin(lean) * long);
      brush.stroke();
    });
  }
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

function cushionOf([backA, noseA, noseB, backB]) {
  const spots = [];
  const index = [];
  const at = (one, other, part) => [one[0] + (other[0] - one[0]) * part, one[1] + (other[1] - one[1]) * part];
  const rows = [[0.03, 0], ...PROFILE];
  rows.forEach(([deep, high]) => {
    [[noseA, backA], [noseB, backB]].forEach(([nose, back]) => spots.push(...at(nose, back, deep / DEEP), high));
  });
  const isTurned = (noseB[0] - noseA[0]) * (backA[1] - noseA[1]) - (noseB[1] - noseA[1]) * (backA[0] - noseA[0]) < 0;
  const face = (a, b, c) => index.push(...(isTurned ? [a, c, b] : [a, b, c]));
  for (let k = 0; k < rows.length - 1; k += 1) {
    const [a, b, c, d] = [k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 3];
    face(a, b, d);
    face(a, d, c);
  }
  [[noseA, backA, 0], [noseB, backB, 1]].forEach(([nose, back, side]) => {
    const start = spots.length / 3;
    PROFILE.forEach(([deep, high]) => spots.push(...at(nose, back, deep / DEEP), high, ...at(nose, back, deep / DEEP), 0));
    for (let k = 0; k < PROFILE.length - 1; k += 1) {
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
function strip(spots, half, high, isLoop = true) {
  const count = spots.length;
  const points = [];
  const index = [];
  spots.forEach(([x, y], i) => {
    const [before, after] = isLoop ? [spots[(i + count - 1) % count], spots[(i + 1) % count]] : [spots[Math.max(0, i - 1)], spots[Math.min(count - 1, i + 1)]];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dy) || 1;
    points.push(x - (dy / long) * half, y + (dx / long) * half, high, x + (dy / long) * half, y - (dx / long) * half, high);
    if (i === count - 1 && !isLoop) return;
    const [a, b] = [i * 2, ((i + 1) % count) * 2];
    index.push(a, a + 1, b + 1, a, b + 1, b);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(points.map((_, i) => Number(i % 3 === 2)), 3));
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
    const weave = stage.painting('pool weave', paintWeave);
    [weave.wrapS, weave.wrapT] = [THREE.RepeatWrapping, THREE.RepeatWrapping];
    weave.repeat.set(1.5, 1.5);
    sheets.cloth = stage.keep(lamped(new THREE.MeshLambertMaterial({ map: weave, color: base })));
    sheets.cushion = stage.keep(lamped(new THREE.MeshLambertMaterial({ map: weave, color: high })));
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
    add(strip(roundLine(GOLD), 0.0075, TOP + 0.0012), gold, { casts: false, gets: false });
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
    const lining = stage.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    const floor = stage.keep(new THREE.MeshBasicMaterial({ color: '#12030f' }));
    const lip = stage.keep(stage.kit.shiny({ color: '#2a0a24', roughness: 0.6, clearcoat: 0.2, envMap: stage.coats.rose.envMap, envMapIntensity: 0.2 }));
    const { gold } = stage.coats;
    POCKETS.forEach(({ x, y, r, isSide }) => {
      const wall = new THREE.CylinderGeometry(r, r * 0.9, THICK + TOP - 0.02, 48, 6, true).rotateX(Math.PI / 2).translate(0, 0, (TOP - THICK) / 2);
      const { position } = wall.attributes;
      const tones = [];
      const [light, dark] = [new THREE.Color('#5b2450'), new THREE.Color('#12030f')];
      const tone = new THREE.Color();
      for (let i = 0; i < position.count; i += 1) {
        tone.copy(dark).lerp(light, Math.max(0, (position.getZ(i) + 0.18) / (TOP + 0.18)) ** 1.4);
        tones.push(tone.r, tone.g, tone.b);
      }
      wall.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
      const isMouth = (angle) => {
        const [px, py] = [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
        return Math.abs(px) < LONG + DEEP - 0.004 && Math.abs(py) < WIDE + DEEP - 0.004;
      };
      const kept = [];
      const { index } = wall;
      for (let i = 0; i < index.count; i += 3) {
        const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
        const [mx, my, mz] = [0, 1, 2].map((k) => (position.array[a * 3 + k] + position.array[b * 3 + k] + position.array[c * 3 + k]) / 3);
        if (mz < 0 || !isMouth(Math.atan2(my, mx))) kept.push(a, b, c);
      }
      wall.setIndex(kept);
      add(wall, lining, { at: [x, y, 0], casts: false });
      add(new THREE.CircleGeometry(r, 40), floor, { at: [x, y, 0.02 - THICK], casts: false, gets: false });
      const facing = Math.atan2(y, isSide ? 0 : x);
      const spread = isSide ? Math.PI / 2 - Math.asin((WIDE + DEEP - Math.abs(y)) / r) - 0.03 : Math.PI / 4 + Math.acos((LONG + DEEP - Math.abs(x)) / r) - 0.03;
      const middle = isSide ? facing : Math.atan2(Math.sign(y), Math.sign(x));
      const collar = add(ringPart(r - 0.002, r + 0.056, middle - spread, middle + spread, 0.03), gold.clone(), { at: [x, y, TOP + 0.013] });
      stage.keep(collar.material);
      collars.push(collar);
      add(ringPart(r - 0.024, r + 0.006, middle - spread, middle + spread, 0.05), lip, { at: [x, y, TOP + 0.004] });
      [-0.72, 0, 0.72].forEach((part) => {
        const angle = middle + spread * part;
        add(heartOf(0.034, 0.008, 0.003), stage.coats.rose, { at: [x + Math.cos(angle) * (r + 0.03), y + Math.sin(angle) * (r + 0.03), TOP + 0.031], turn: [0, 0, angle - Math.PI / 2], casts: false });
      });
    });
  });
  const warm = new THREE.Color('#ff2f9a');
  return {
    root,
    jobs,
    glow(pocket, part) {
      const { material } = collars[pocket];
      material.emissive.copy(warm);
      material.emissiveIntensity = part * 0.9;
      stage.stir();
    },
  };
}
