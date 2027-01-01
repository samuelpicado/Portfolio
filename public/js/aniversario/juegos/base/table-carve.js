import { dice } from '../../comun/dice.js';
import {
  rounded, slab, TAU, THREE,
} from './table-set.js';
import { blank } from './table-stage.js';

export function trough(profile, long, segments = 64) {
  const half = segments / 2;
  const loop = [];
  [[0, 1], [half, -1]].forEach(([from, side]) => {
    for (let i = 0; i <= half; i += 1) {
      const angle = ((from + i) / segments) * TAU;
      loop.push([Math.cos(angle), Math.sin(angle), side * long, (from + i) / segments]);
    }
  });
  loop.push([1, 0, long, 1]);
  const [places, normals, uvs, faces] = [[], [], [], []];
  profile.forEach(([radius, height], i) => {
    const [before, after] = [profile[Math.max(0, i - 1)], profile[Math.min(profile.length - 1, i + 1)]];
    const [x, z] = [before[1] - after[1], after[0] - before[0]];
    const size = Math.hypot(x, z) || 1;
    loop.forEach(([cos, sin, shift, turn]) => {
      places.push(radius * cos, radius * sin + shift, height);
      normals.push((x / size) * cos, (x / size) * sin, z / size);
      uvs.push(turn, i / (profile.length - 1));
    });
  });
  for (let i = 0; i < profile.length - 1; i += 1) {
    for (let k = 0; k < loop.length - 1; k += 1) {
      const [a, b] = [i * loop.length + k, (i + 1) * loop.length + k];
      faces.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  return geometry;
}

export const lipOf = (radius, thick = 0.07) => Array.from({ length: 15 }, (_, i) => {
  const angle = Math.PI * (1 - i / 14);
  return [radius + thick * 0.46 + Math.cos(angle) * thick, Math.sin(angle) * thick * 0.78 - 0.004];
});

export function stadium(x, y, radius, long) {
  const hole = new THREE.Path();
  if (long) {
    hole.absarc(x, y + long, radius, 0, Math.PI, false);
    hole.absarc(x, y - long, radius, Math.PI, TAU, false);
  } else hole.absarc(x, y, radius, 0, TAU, false);
  return hole;
}

export function band(wide, tall, radius, width, depth) {
  const shape = rounded(wide, tall, radius);
  shape.holes.push(rounded(wide - width * 2, tall - width * 2, radius - width, THREE.Path));
  return slab(shape, depth, 0.012, { segments: 3, curve: 40 });
}

export function paintWood(brush, { wide, tall, knots = [], seed = 23 }) {
  const { width, height } = brush.canvas;
  const unit = width / wide;
  const random = dice(seed);
  const coat = brush.createLinearGradient(0, 0, width * 0.1, height);
  [[0, '#6f2c66'], [0.5, '#5f2157'], [1, '#521a4b']].forEach(([at, color]) => coat.addColorStop(at, color));
  brush.fillStyle = coat;
  brush.fillRect(0, 0, width, height);
  const edge = wide / 2 + 0.25;
  const many = Math.round(tall * 32);
  const bend = (x, y) => {
    let now = y + Math.sin(x * 0.42 + 1) * 0.16 + Math.sin(x * 1.1 + y * 0.6) * 0.045;
    knots.forEach(([kx, ky, size]) => {
      const near = Math.exp(-(((x - kx) / (size * 2.2)) ** 2) - ((y - ky) / (size * 1.3)) ** 2);
      now += Math.sign(y - ky || 1) * near * size * 0.42;
    });
    return now;
  };
  for (let i = 0; i < many; i += 1) {
    const y = ((i + random()) / many - 0.5) * (tall + 0.5);
    const [from, to] = random() < 0.45 ? [random(-edge, edge * 0.25), random(-edge * 0.25, edge)] : [-edge, edge];
    if (to - from < 1) continue;
    brush.strokeStyle = i % 3 ? `rgba(30, 2, 28, ${random(0.07, 0.24).toFixed(3)})` : `rgba(255, 168, 226, ${random(0.03, 0.1).toFixed(3)})`;
    brush.lineWidth = unit * random(0.008, 0.034);
    brush.lineCap = 'round';
    brush.beginPath();
    for (let x = from; x <= to; x += 0.16) brush.lineTo((x + wide / 2) * unit, (bend(x, y) + tall / 2) * unit);
    brush.stroke();
  }
  for (let i = 0; i < tall * 250; i += 1) {
    const [x, y] = [random(-edge, edge), random(-tall / 2, tall / 2)];
    brush.strokeStyle = `rgba(26, 0, 24, ${random(0.08, 0.26).toFixed(3)})`;
    brush.lineWidth = unit * 0.008;
    brush.beginPath();
    brush.moveTo((x + wide / 2) * unit, (bend(x, y) + tall / 2) * unit);
    brush.lineTo((x + random(0.05, 0.2) + wide / 2) * unit, (bend(x + 0.12, y) + tall / 2) * unit);
    brush.stroke();
  }
}

export function paintSeats(brush, { wide, tall }, seats) {
  const unit = brush.canvas.width / wide;
  brush.save();
  brush.strokeStyle = 'rgba(24, 0, 24, .5)';
  brush.shadowColor = 'rgba(20, 0, 22, .8)';
  brush.shadowBlur = unit * 0.13;
  brush.lineWidth = unit * 0.16;
  seats.forEach(([x, y, radius, long]) => {
    brush.beginPath();
    brush.arc((x + wide / 2) * unit, (tall / 2 - y - long) * unit, radius * unit, Math.PI, TAU);
    brush.arc((x + wide / 2) * unit, (tall / 2 - y + long) * unit, radius * unit, 0, Math.PI);
    brush.closePath();
    brush.stroke();
  });
  brush.restore();
}

export function paintFuzz(side) {
  return blank(side, side, (brush) => {
    for (let i = 0; i < 5200; i += 1) {
      const [x, y, lean, long] = [Math.random() * side, Math.random() * side, Math.random() * 0.9 - 0.45, 2 + Math.random() * 4];
      brush.strokeStyle = i % 2 ? 'rgba(255, 194, 236, .06)' : 'rgba(36, 0, 32, .075)';
      brush.lineWidth = 1.1;
      [0, x + long > side ? -side : 0].forEach((shift) => {
        brush.beginPath();
        brush.moveTo(x + shift, y);
        brush.lineTo(x + shift + long * Math.cos(lean), y + long * Math.sin(lean));
        brush.stroke();
      });
    }
  });
}
