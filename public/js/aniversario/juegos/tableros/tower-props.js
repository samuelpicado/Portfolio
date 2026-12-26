import { HALF, LONG } from './rules-tower.js';
import { FINE } from '../../comun/sharpness.js';
import { drawHeart, TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';

const [ACROSS, DOWN] = [9, 5.6];
const [SIDES, TOPS, ENDS] = [15, 6, 9];
const ROUND = 0.055;
const INK = '#cf0080';
export const TABLE = 10;

const cellOf = {
  side: (i) => [(i % 3) * 3, Math.floor(i / 3) * 0.6, 3, 0.6],
  top: (i) => [(i % 3) * 3, 3 + Math.floor(i / 3), 3, 1],
  end: (i) => [i, 5, 1, 0.6],
};

function plank(steps = 5) {
  const geometry = new THREE.BoxGeometry(2, 2, 2, steps, steps, steps);
  const { position, normal } = geometry.attributes;
  const [spot, core] = [new THREE.Vector3(), new THREE.Vector3()];
  const place = (value, half) => {
    const step = Math.round(((value + 1) / 2) * steps);
    return [-half, -half + ROUND * 0.42, -half + ROUND, half - ROUND, half - ROUND * 0.42, half][step];
  };
  const limit = (value, half) => Math.min(half - ROUND, Math.max(ROUND - half, value));
  for (let i = 0; i < position.count; i += 1) {
    spot.set(place(position.getX(i), HALF[0]), place(position.getY(i), HALF[1]), place(position.getZ(i), HALF[2]));
    core.set(limit(spot.x, HALF[0]), limit(spot.y, HALF[1]), limit(spot.z, HALF[2]));
    spot.sub(core).normalize();
    normal.setXYZ(i, spot.x, spot.y, spot.z);
    core.addScaledVector(spot, ROUND);
    position.setXYZ(i, core.x, core.y, core.z);
  }
  return geometry;
}

export const hidesDare = (face) => face % 5 === 2;

const VIEWS = [
  ['end', (x, y, z) => [y, z]], ['end', (x, y, z) => [-y, z]], ['side', (x, y, z) => [-x, z]], ['side', (x, y, z) => [x, z]], ['top', (x, y) => [x, y]], ['top', (x, y) => [-x, y]],
];
export const blockOf = (stage, i, isDare) => stage.model(`block-${i}-${Number(isDare)}`, () => {
  const geometry = plank();
  const { position, uv } = geometry.attributes;
  const each = position.count / 6;
  const pick = { end: [i % ENDS, (i * 4 + 2) % ENDS], side: [(i * 7) % SIDES, (i * 7 + 4) % SIDES], top: isDare ? [5, 5] : [i % 5, (i + 2) % 5] };
  for (let k = 0; k < position.count; k += 1) {
    const face = Math.floor(k / each);
    const [kind, look] = VIEWS[face];
    const [x, y, wide, tall] = cellOf[kind](pick[kind][face % 2]);
    const [u, v] = look(position.getX(k), position.getY(k), position.getZ(k));
    const halves = { end: [HALF[1], HALF[2]], side: [HALF[0], HALF[2]], top: [HALF[0], HALF[1]] }[kind];
    const [left, up] = [(u / halves[0] + 1) / 2, (1 - v / halves[1]) / 2];
    uv.setXY(k, (x + 0.02 + left * (wide - 0.04)) / ACROSS, 1 - (y + 0.015 + up * (tall - 0.03)) / DOWN);
  }
  return geometry;
});

export function paintTimber() {
  const unit = Math.floor(FINE / ACROSS);
  return blank(unit * ACROSS, Math.ceil(unit * DOWN), (brush) => {
    brush.scale(unit, unit);
    const wood = (x, y, wide, tall, seed) => {
      const tone = Math.sin(seed * 12.9) * 0.5 + 0.5;
      const coat = brush.createLinearGradient(x, y, x + wide * 0.3, y + tall);
      coat.addColorStop(0, `hsl(${33 + tone * 3}, ${70 + tone * 8}%, ${84 - tone * 5}%)`);
      coat.addColorStop(1, `hsl(${30 + tone * 3}, ${62 + tone * 8}%, ${76 - tone * 6}%)`);
      brush.fillStyle = coat;
      brush.fillRect(x, y, wide, tall);
    };
    const grain = (x, y, wide, tall, seed) => {
      brush.save();
      brush.beginPath();
      brush.rect(x, y, wide, tall);
      brush.clip();
      wood(x, y, wide, tall, seed);
      const lines = Math.round(tall * 34);
      for (let i = 0; i < lines; i += 1) {
        const level = y + (tall * (i + 0.5)) / lines;
        const bend = Math.sin(seed * 3.7 + i * 0.35) * 0.05 + Math.sin(seed + i * 0.11) * 0.06;
        brush.lineWidth = 0.004 + ((i * 7 + seed * 5) % 5) * 0.0022;
        brush.strokeStyle = i % 3 ? `rgba(150, 92, 40, ${0.07 + ((i * 11 + seed) % 6) * 0.018})` : 'rgba(255, 246, 226, .3)';
        brush.beginPath();
        brush.moveTo(x, level);
        brush.bezierCurveTo(x + wide * 0.3, level + bend, x + wide * 0.62, level - bend * 1.4, x + wide, level + bend * 0.5);
        brush.stroke();
      }
      brush.restore();
    };
    for (let i = 0; i < SIDES; i += 1) {
      const [x, y, wide, tall] = cellOf.side(i);
      grain(x, y, wide, tall, i + 1);
    }
    for (let i = 0; i < TOPS; i += 1) {
      const [x, y, wide, tall] = cellOf.top(i);
      grain(x, y, wide, tall, i + 31);
      if (i < 5) continue;
      drawHeart(brush, x + wide / 2, y + tall / 2 + 0.03, 0.74, INK);
      brush.fillStyle = '#fff6ec';
      brush.font = '400 .38px "Archivo Black", sans-serif';
      brush.textAlign = 'center';
      brush.textBaseline = 'middle';
      brush.fillText('?', x + wide / 2, y + tall / 2 - 0.02);
    }
    for (let i = 0; i < ENDS; i += 1) {
      const [x, y, wide, tall] = cellOf.end(i);
      brush.save();
      brush.beginPath();
      brush.rect(x, y, wide, tall);
      brush.clip();
      wood(x, y, wide, tall, i + 51);
      const [left, low] = [x + wide * (0.2 + ((i * 5) % 7) * 0.1), y + tall * (i % 2 ? 1.5 : -0.4)];
      for (let ring = 1; ring < 26; ring += 1) {
        brush.lineWidth = 0.006 + (ring % 3) * 0.004;
        brush.strokeStyle = `rgba(146, 84, 34, ${0.13 + (ring % 4) * 0.035})`;
        brush.beginPath();
        brush.ellipse(left, low, ring * 0.052, ring * 0.045, 0.2, 0, TAU);
        brush.stroke();
      }
      brush.restore();
    }
  });
}

function paintGingham() {
  return blank(512, 512, (brush, size) => {
    brush.fillStyle = '#ffc9e0';
    brush.fillRect(0, 0, size, size);
    brush.fillStyle = 'rgba(255, 255, 255, .44)';
    brush.fillRect(0, 0, size / 2, size);
    brush.fillRect(0, 0, size, size / 2);
    for (let i = 0; i < size; i += 4) {
      brush.fillStyle = 'rgba(206, 92, 146, .05)';
      brush.fillRect(i, 0, 1.4, size);
      brush.fillStyle = 'rgba(255, 255, 255, .12)';
      brush.fillRect(0, i, size, 1.4);
    }
  });
}

function paintDoily() {
  const size = Math.round(FINE / 2);
  return blank(size, size, (brush) => {
    brush.translate(size / 2, size / 2);
    brush.scale(size / 2, size / 2);
    const petals = 20;
    brush.fillStyle = '#fffafc';
    brush.beginPath();
    brush.arc(0, 0, 0.86, 0, TAU);
    for (let i = 0; i < petals; i += 1) {
      const angle = (i * TAU) / petals;
      brush.moveTo(Math.cos(angle) * 0.85 + 0.135, Math.sin(angle) * 0.85);
      brush.arc(Math.cos(angle) * 0.85, Math.sin(angle) * 0.85, 0.135, 0, TAU);
    }
    brush.fill();
    brush.globalCompositeOperation = 'destination-out';
    const hole = (x, y, radius) => {
      brush.beginPath();
      brush.arc(x, y, radius, 0, TAU);
      brush.fill();
    };
    for (let i = 0; i < petals; i += 1) {
      const angle = (i * TAU) / petals;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      drawHeart(brush, cos * 0.875, sin * 0.875, 0.1, '#000', angle + Math.PI / 2);
      for (let k = 0; k < 5; k += 1) hole(cos * 0.875 + Math.cos(angle + (k - 2) * 0.62) * 0.1, sin * 0.875 + Math.sin(angle + (k - 2) * 0.62) * 0.1, 0.011);
      const half = angle + TAU / petals / 2;
      hole(Math.cos(half) * 0.72, Math.sin(half) * 0.72, 0.028);
      hole(cos * 0.665, sin * 0.665, 0.02);
      hole(Math.cos(half) * 0.62, Math.sin(half) * 0.62, 0.014);
    }
    brush.globalCompositeOperation = 'source-over';
    brush.lineWidth = 0.006;
    brush.strokeStyle = 'rgba(214, 120, 168, .4)';
    [0.775, 0.57, 0.55].forEach((radius) => {
      brush.beginPath();
      brush.arc(0, 0, radius, 0, TAU);
      brush.stroke();
    });
  });
}

const tableOf = (stage) => stage.model('round-table', () => {
  const [around, down] = [160, 9];
  const [points, uvs, order] = [[], [], []];
  const patch = 2.6;
  const add = (x, y, z, u, v) => {
    points.push(x, y, z);
    uvs.push(u / patch, v / patch);
  };
  add(0, 0, 0, 0, 0);
  for (let i = 0; i <= around; i += 1) {
    const angle = (i * TAU) / around;
    add(Math.cos(angle) * TABLE, Math.sin(angle) * TABLE, 0, Math.cos(angle) * TABLE, Math.sin(angle) * TABLE);
    if (i) order.push(0, i, i + 1);
  }
  const start = points.length / 3;
  for (let level = 0; level <= down; level += 1) {
    const part = level / down;
    for (let i = 0; i <= around; i += 1) {
      const angle = (i * TAU) / around;
      const wave = Math.sin(angle * 20) * 0.34 * part ** 0.8 + Math.sin(angle * 7 + 1) * 0.16 * part;
      const bend = Math.min(1, level / 2);
      const radius = TABLE + Math.sin((bend * Math.PI) / 2) * 0.14 + wave;
      const drop = level < 2 ? -0.14 * (1 - Math.cos((bend * Math.PI) / 2)) : -0.14 - ((level - 2) / (down - 2)) * 3.6;
      add(Math.cos(angle) * radius, Math.sin(angle) * radius, drop, angle * TABLE, drop + TABLE);
      if (level && i) {
        const [a, b] = [start + (level - 1) * (around + 1) + i - 1, start + level * (around + 1) + i - 1];
        order.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(order);
  geometry.computeVertexNormals();
  return geometry;
});

export const towerPieces = (stage) => [() => tableOf(stage), ...Array.from({ length: 54 }, (_, i) => () => blockOf(stage, i, false)), ...Array.from({ length: 11 }, (_, i) => () => blockOf(stage, i * 5 + 2, true))];

export function setTable(stage, pictures) {
  const cloth = stage.painting('gingham', paintGingham);
  cloth.wrapS = THREE.RepeatWrapping;
  cloth.wrapT = THREE.RepeatWrapping;
  stage.add(tableOf(stage), stage.keep(new THREE.MeshLambertMaterial({ map: cloth })), { casts: false });
  const flat = { transparent: true, depthWrite: false, polygonOffset: true };
  const doily = stage.keep(new THREE.MeshLambertMaterial({ map: stage.painting('doily', paintDoily), ...flat, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  stage.add(new THREE.PlaneGeometry(LONG * 1.9, LONG * 1.9), doily, { at: [0, 0, 0.006], casts: false, order: 1 });
  const places = [[-4.7, 3.4, 0.35], [4.6, 3.9, -0.3], [4.9, -3.2, 0.25], [-4.5, -3.7, -0.4]];
  places.forEach(([x, y, lean], i) => {
    const picture = pictures[i];
    if (!picture) return;
    const ratio = Math.min(1.45, Math.max(0.69, picture.naturalWidth / picture.naturalHeight));
    const [wide, tall] = ratio > 1 ? [3, 3 / ratio] : [3 * ratio, 3];
    const detail = Math.round(FINE / 4);
    const edge = 0.16;
    const print = blank(detail, Math.round((detail * (tall + edge * 2)) / (wide + edge * 2)), (brush, width, height) => {
      brush.fillStyle = '#fffaf5';
      brush.fillRect(0, 0, width, height);
      const border = (edge / (wide + edge * 2)) * width;
      const room = [width - border * 2, height - border * 2];
      const zoom = Math.max(room[0] / picture.naturalWidth, room[1] / picture.naturalHeight);
      const cut = room.map((some) => some / zoom);
      brush.drawImage(picture, (picture.naturalWidth - cut[0]) / 2, (picture.naturalHeight - cut[1]) / 2, ...cut, border, border, ...room);
    });
    stage.add(new THREE.PlaneGeometry(wide + edge * 2, tall + edge * 2), stage.keep(new THREE.MeshLambertMaterial({ map: stage.picture(print), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), { at: [x, y, 0.012], turn: [0, 0, lean], casts: false });
  });
}
