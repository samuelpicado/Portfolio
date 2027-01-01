import { orb, tubeOf } from '../../base/model-parts.js';
import { pick } from '../../base/model-trinkets.js';
import { TAU, THREE } from '../../base/table-set.js';
import { blank } from '../../base/table-stage.js';

export function bulb(put, glow, [x, y, z], color, { size = 0.022, halo = 0.16, force = 0.5 } = {}) {
  put(orb(size, 9), color, [x, y, z], { bin: 'glow' });
  glow(x, y, z + size * 0.6, halo, color, force);
}
export function garland(put, glow, from, to, {
  sag = 0.12, colors, count = 8, size = 0.02, halo = 0.13, force = 0.42, wire = '#24304a',
}) {
  const at = (part) => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * part - (k === 2 ? sag * 4 * part * (1 - part) : 0));
  put(tubeOf([0, 0.25, 0.5, 0.75, 1].map(at), 0.005, { sides: 4, steps: 12 }), wire, [0, 0, 0]);
  for (let i = 0; i < count; i += 1) {
    const [x, y, z] = at((i + 0.5) / count);
    bulb(put, glow, [x, y, z - size * 0.9], pick(colors, i), { size, halo, force });
  }
}
export function striped(put, line, radius, colors, bands, options) {
  const curve = new THREE.CatmullRomCurve3(line.map((spot) => new THREE.Vector3(...spot)));
  const many = 4;
  for (let i = 0; i < bands; i += 1) {
    const spots = Array.from({ length: many + 1 }, (_, k) => curve.getPointAt((i + k / many) / bands).toArray());
    put(tubeOf(spots, radius, { sides: 10, steps: 4 }), colors[i % colors.length], [0, 0, 0], options);
  }
}

const TURNING = 0.5;
export function shuttled({ kit, root, updates }, mover, draw, { act = () => {}, turns = false, hop = 0.16 } = {}) {
  const group = kit.group(root);
  const body = kit.group(group);
  const lean = Math.atan2(mover.way[1], mover.way[0]);
  const parts = draw(kit, body) ?? {};
  let [isBack, since] = [undefined, -9];
  updates.push((time) => {
    const place = mover.placeAt(time);
    group.position.set(place.x, place.y, 0);
    group.rotation.z = lean;
    if (turns) {
      if (place.isBack !== isBack) [isBack, since] = [place.isBack, isBack === undefined ? -9 : time];
      const part = Math.min(1, Math.max(0, (time - since) / TURNING));
      const soft = part * part * (3 - 2 * part);
      body.rotation.z = (isBack ? 0 : -Math.PI) + soft * Math.PI;
      group.position.z = Math.sin(part * Math.PI) * hop;
    }
    act({ group, body, time, place, parts });
  });
  return { group, body };
}

function paintFlake(isSquare) {
  return blank(64, 64, (brush) => {
    brush.clearRect(0, 0, 64, 64);
    brush.fillStyle = '#ffffff';
    if (isSquare) {
      brush.fillRect(10, 18, 44, 28);
      return;
    }
    const soft = brush.createRadialGradient(32, 32, 0, 32, 32, 30);
    [[0, 'rgba(255, 255, 255, 1)'], [0.55, 'rgba(255, 255, 255, .9)'], [1, 'rgba(255, 255, 255, 0)']].forEach(([stop, color]) => soft.addColorStop(stop, color));
    brush.fillStyle = soft;
    brush.fillRect(0, 0, 64, 64);
  });
}
export function flakes({
  stage, kit, root, calm, middle, turn, isUpright,
}, {
  count = 110, colors = ['#ffffff'], size = 0.045, fall = 0.28, sway = 0.16, high = 2.1, isSquare = false, opacity = 0.9,
}) {
  const [wide, deep] = isUpright ? [4.8, 8.6] : [11, 6.6];
  const many = isUpright ? Math.round(count * 0.6) : count;
  const sky = kit.group(root, { at: [...middle, 0], turn: [0, 0, turn] });
  const seeds = Array.from({ length: many }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const [spots, tones] = [new Float32Array(many * 3), new Float32Array(many * 3)];
  const color = new THREE.Color();
  seeds.forEach((_, i) => color.set(pick(colors, i)).toArray(tones, i * 3));
  const sheet = new THREE.BufferGeometry();
  const place = new THREE.BufferAttribute(spots, 3);
  sheet.setAttribute('position', place);
  sheet.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  const cloud = new THREE.Points(sheet, stage.keep(new THREE.PointsMaterial({
    map: stage.painting(`golf flake ${isSquare}`, () => paintFlake(isSquare)), size, vertexColors: true, transparent: true, opacity, depthWrite: false,
  })));
  cloud.frustumCulled = false;
  cloud.renderOrder = 8;
  sky.add(cloud);
  calm.push((_, time) => {
    seeds.forEach(([a, b, c, d], i) => {
      const part = (time * fall * (0.7 + d * 0.6) / high + c) % 1;
      spots[i * 3] = (a - 0.5) * wide + Math.sin(time * (0.5 + d) + a * TAU) * sway;
      spots[i * 3 + 1] = (b - 0.5) * deep + Math.cos(time * (0.4 + c) + b * TAU) * sway;
      spots[i * 3 + 2] = (1 - part) * high;
    });
    place.needsUpdate = true;
  });
}
