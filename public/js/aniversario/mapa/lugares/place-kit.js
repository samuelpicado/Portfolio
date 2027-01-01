import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { rounded, slab } from '../../lobby/lobby-kit.js';
import { board } from '../../lobby/lobby-paint.js';
import { ball, box, rod } from '../aventura/shapes.js';
import { createWorldInk } from '../aventura/world-things.js';
import { PLACE } from './places.js';

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const smooth = (t) => t * t * (3 - 2 * t);
export const span = (value, from, to) => smooth(clamp((value - from) / (to - from)));
export const mix = (from, to, t) => from + (to - from) * t;
export const many = (count, make) => Array.from({ length: count }, (_, i) => make(i, count)).flat();
export const between = (from, to, step) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => from + ((i + 0.5) / Math.round((to - from) / step)) * (to - from));
export const pad = (x, y, z, soft = 0.015) => {
  const edge = Math.min(0.016, z * 0.3, soft);
  return slab(rounded(x, y, Math.min(soft, x * 0.48, y * 0.48)), z - edge * 2, edge, { segments: 1, curve: soft > 0.025 ? 3 : 2 });
};
export const luck = (seed) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
export const tinted = (color, level) => {
  const tone = new THREE.Color(color);
  const other = new THREE.Color(level > 0 ? '#ffffff' : '#2a1420');
  return `#${tone.lerp(other, Math.abs(level)).getHexString()}`;
};

const [turnY, own, spot] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3()];
const lean = new THREE.Euler();
export function placed(pieces, [x, y, z], turn = 0, size = 1) {
  turnY.setFromEuler(lean.set(0, turn, 0));
  return pieces.map(([shape, color, at = [], tilt = [], scale = 1, more]) => {
    spot.set(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0).multiplyScalar(size).applyQuaternion(turnY);
    own.setFromEuler(lean.set(tilt[0] ?? 0, tilt[1] ?? 0, tilt[2] ?? 0)).premultiply(turnY);
    lean.setFromQuaternion(own);
    return [shape, color, [spot.x + x, spot.y + y, spot.z + z], [lean.x, lean.y, lean.z], Array.isArray(scale) ? scale.map((value) => value * size) : scale * size, more];
  });
}

export function slope([left, right], [z, y], [far, top], thick, color, lift = 0, more) {
  const tilt = -Math.atan2(top - y, far - z);
  const long = Math.hypot(top - y, far - z);
  return [box(right - left, thick, long), color, [(left + right) / 2, (y + top) / 2 + Math.cos(tilt) * lift, (z + far) / 2 + Math.sin(tilt) * lift], [tilt, 0, 0], 1, more];
}
export function wing([front, back], [x, y], [far, top], thick, color, lift = 0, more) {
  const tilt = Math.atan2(top - y, far - x);
  const long = Math.hypot(top - y, far - x);
  return [box(long, thick, front - back), color, [(x + far) / 2 - Math.sin(tilt) * lift, (y + top) / 2 + Math.cos(tilt) * lift, (front + back) / 2], [0, 0, tilt], 1, more];
}
export function along(from, to, radius, color, { sides = 7, thin = radius, more } = {}) {
  const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  return [rod(radius, way.length(), sides, thin), color, from.map((value, i) => (value + to[i]) / 2), [turn.x, turn.y, turn.z], 1, more];
}
export function beam(from, to, wide, thick, color, more) {
  const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const flat = Math.hypot(way.x, way.z);
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(way.y, flat), Math.atan2(way.x, way.z), 0, 'YXZ')));
  return [box(wide, thick, way.length()), color, from.map((value, i) => (value + to[i]) / 2), [turn.x, turn.y, turn.z], 1, more];
}

export function tube(points, radius, { segments = points.length * 5, sides = 6, thin = 1 } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const shape = new THREE.TubeGeometry(path, segments, radius, sides, false);
  if (thin === 1) return shape;
  const { position } = shape.attributes;
  const middle = new THREE.Vector3();
  for (let i = 0; i <= segments; i += 1) {
    path.getPointAt(i / segments, middle);
    const size = mix(1, thin, i / segments);
    for (let k = 0; k <= sides; k += 1) {
      const at = i * (sides + 1) + k;
      position.setXYZ(at, middle.x + (position.getX(at) - middle.x) * size, middle.y + (position.getY(at) - middle.y) * size, middle.z + (position.getZ(at) - middle.z) * size);
    }
  }
  return shape;
}

export function flat(points, depth, soft = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: soft > 0, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -depth / 2);
}
export function archShape(wide, tall, rise = wide / 2, steps = 14) {
  const from = tall - rise;
  return [[-wide / 2, 0], [wide / 2, 0], ...Array.from({ length: steps + 1 }, (_, i) => {
    const turn = (i / steps) * Math.PI;
    return [(Math.cos(turn) * wide) / 2, from + Math.sin(turn) * rise];
  })];
}

export function terrain(heightAt, colorAt, { half = PLACE.half, front = PLACE.front, rear = PLACE.rear, soft = PLACE.soft, foot = PLACE.foot, wide = 72, deep = 40, lip = '#7fb86f', side = '#c69a72' } = {}) {
  const [middle, reach] = [(front - rear) / 2, (front + rear) / 2];
  const at = (u, v) => {
    const over = Math.max(0, Math.abs(v) * reach - (reach - soft));
    return [u * (half - soft + Math.sqrt(Math.max(0, soft * soft - over * over))), middle + v * reach];
  };
  const ease = (t) => mix(t, Math.sin((t * Math.PI) / 2), 0.62);
  const [spots, sides, tones, index] = [[], [], [], []];
  const ink = new THREE.Color();
  const near = 0.012;
  const add = (x, y, z, normal, color) => {
    spots.push(x, y, z);
    sides.push(...normal);
    ink.set(color);
    tones.push(ink.r, ink.g, ink.b);
    return spots.length / 3 - 1;
  };
  for (let row = 0; row <= deep; row += 1) {
    for (let k = 0; k <= wide; k += 1) {
      const [x, z] = at(ease((k / wide) * 2 - 1), ease((row / deep) * 2 - 1));
      const [dx, dz] = [(heightAt(x + near, z) - heightAt(x - near, z)) / (near * 2), (heightAt(x, z + near) - heightAt(x, z - near)) / (near * 2)];
      const long = Math.hypot(dx, 1, dz);
      add(x, heightAt(x, z), z, [-dx / long, 1 / long, -dz / long], colorAt(x, z, 1 / long));
    }
  }
  for (let row = 0; row < deep; row += 1) {
    for (let k = 0; k < wide; k += 1) {
      const [a, b] = [row * (wide + 1) + k, (row + 1) * (wide + 1) + k];
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const rim = [
    ...Array.from({ length: wide }, (_, k) => at(ease((k / wide) * 2 - 1), 1)), ...Array.from({ length: deep }, (_, k) => at(1, ease(1 - (k / deep) * 2))),
    ...Array.from({ length: wide }, (_, k) => at(ease(1 - (k / wide) * 2), -1)), ...Array.from({ length: deep }, (_, k) => at(-1, ease((k / deep) * 2 - 1))),
  ];
  const bands = [[0, lip], [0.05, lip], [0.05, side], [1, side]];
  const from = spots.length / 3;
  rim.forEach(([x, z], i) => {
    const [[a, b], [c, d]] = [rim[(i + rim.length - 1) % rim.length], rim[(i + 1) % rim.length]];
    const long = Math.hypot(c - a, d - b) || 1;
    const normal = [-(d - b) / long, 0, (c - a) / long];
    const top = heightAt(x, z);
    bands.forEach(([drop, color]) => add(x, drop === 1 ? foot : top - drop, z, normal, typeof color === 'function' ? color(x, z) : color));
  });
  rim.forEach((_, i) => {
    const [a, b] = [from + i * 4, from + ((i + 1) % rim.length) * 4];
    [0, 2].forEach((band) => index.push(a + band, a + band + 1, b + band + 1, a + band, b + band + 1, b + band));
  });
  const geometry = new THREE.BufferGeometry();
  Object.entries({ position: spots, normal: sides, color: tones }).forEach(([name, list]) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)));
  geometry.setIndex(index);
  return geometry;
}

function tileShape(size, long) {
  const [spots, steps] = [[], 6];
  const at = (i, z) => {
    const turn = (i / steps) * Math.PI;
    const wide = size * (z > 0 ? 0.56 : 0.48);
    return [-Math.cos(turn) * wide, Math.sin(turn) * size * 0.42, z * long];
  };
  for (let i = 0; i < steps; i += 1) {
    const [a, b, c, d] = [at(i, 0.5), at(i + 1, 0.5), at(i, -0.5), at(i + 1, -0.5)];
    spots.push(...a, ...b, ...d, ...a, ...d, ...c, 0, 0, long / 2, ...b, ...a);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.computeVertexNormals();
  const { position, normal } = shape.attributes;
  for (let i = 0; i < position.count; i += 1) {
    if (i % 9 > 5) continue;
    const [x, y] = [position.getX(i) / size, position.getY(i) / (size * 0.42)];
    const reach = Math.hypot(x, y) || 1;
    normal.setXYZ(i, x / reach, y / reach, 0);
  }
  return shape;
}
export function tiles([left, right], [z, y], [far, top], colors, { step = 0.1, row = 0.12 } = {}) {
  const long = Math.hypot(far - z, top - y);
  const rows = Math.max(1, Math.round(long / row));
  const across = Math.max(1, Math.round((right - left) / step));
  const tilt = Math.atan2(top - y, z - far);
  const size = (right - left) / across;
  const shape = tileShape(size, long / rows + 0.03);
  return many(rows, (i) => many(across, (k) => {
    const part = (i + 0.5) / rows;
    const lift = 0.012;
    return [[shape, colors[Math.floor(luck(i * 31 + k * 7 + left * 13) * colors.length)], [left + (k + 0.5) * size, mix(y, top, part) + lift * Math.cos(tilt), mix(z, far, part) + lift * Math.sin(tilt)], [tilt + 0.05, 0, 0]]];
  }));
}

export function strung(from, to, drop, count) {
  return Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 0.5;
    return [mix(from[0], to[0], t), mix(from[1], to[1], t) - 4 * drop * t * (1 - t), mix(from[2], to[2], t)];
  });
}

export const LIGHTS = ['#ff5a5f', '#ffc94d', '#53d08a', '#4aa8ff', '#c579ff', '#ff8fc8'];
export function garland(from, to, drop, count, colors = LIGHTS, { size = 0.026, wire = '#2f5b46', shift = 0 } = {}) {
  const spots = strung(from, to, drop, count);
  return {
    line: [tube(strung(from, to, drop, 9), size * 0.24, { sides: 4, segments: 22 }), wire],
    bulbs: spots.map(([x, y, z], i) => ({ x, y: y - size * 1.1, z, size, color: colors[(i + shift) % colors.length], seed: i + shift })),
    caps: spots.map(([x, y, z]) => [rod(size * 0.4, size * 0.8, 6), wire, [x, y - size * 0.24, z]]),
  };
}

export function createBulbs(bulbs, { shape = ball(1, 8, 6), beat = 2.2, calm = 0.34 } = {}) {
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(shape, material, bulbs.length);
  mesh.userData.isSpark = true;
  const seat = new THREE.Object3D();
  const tones = bulbs.map(({ color }) => [new THREE.Color(color).lerp(new THREE.Color('#5b4a58'), 0.34), new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3)]);
  const ink = new THREE.Color();
  bulbs.forEach(({ x, y, z, size, tall = 1.2, turn = [0, 0, 0] }, i) => {
    seat.position.set(x, y, z);
    seat.rotation.set(...turn);
    seat.scale.set(size, size * tall, size);
    seat.updateMatrix();
    mesh.setMatrixAt(i, seat.matrix);
    mesh.setColorAt(i, tones[i][0]);
  });
  mesh.frustumCulled = false;
  return { mesh, shine(level, time, still) {
    bulbs.forEach(({ seed, from = 0 }, i) => {
      const lit = clamp((level * 1.6 - from) / 0.6) * (still ? 1 : 1 - calm * (0.5 + 0.5 * Math.sin(time * beat + (seed ?? i) * 2.1)));
      mesh.setColorAt(i, ink.lerpColors(tones[i][0], tones[i][1], lit));
    });
    mesh.instanceColor.needsUpdate = true;
  } };
}

let blur;
const glowPicture = () => {
  if (blur) return blur;
  const [canvas, context] = board(128, 128, '#000000');
  const shade = context.createRadialGradient(64, 64, 1, 64, 64, 63);
  [[0, '#ffffff'], [0.12, '#b8b8b8'], [0.32, '#565656'], [0.62, '#181818'], [1, '#000000']].forEach(([at, color]) => shade.addColorStop(at, color));
  context.fillStyle = shade;
  context.fillRect(0, 0, 128, 128);
  blur = canvas;
  return blur;
};
export function createHalos(kit, spots) {
  const material = new THREE.MeshBasicMaterial({ map: kit.toTexture(glowPicture()), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, spots.length);
  const seat = new THREE.Object3D();
  spots.forEach(({ x, y, z, reach, color, turn = [-0.18, 0, 0] }, i) => {
    seat.position.set(x, y, z);
    seat.rotation.set(...turn);
    seat.scale.set(reach, reach, 1);
    seat.updateMatrix();
    mesh.setMatrixAt(i, seat.matrix);
    mesh.setColorAt(i, new THREE.Color(color));
  });
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.userData.isGlow = true;
  return { mesh, shine(level) {
    material.opacity = level;
    mesh.visible = level > 0.01;
  } };
}

export function createLamp() {
  const { material, uniforms } = createWorldInk();
  return { ink: material, uniforms, set(glow, clock) {
    uniforms.glow.value = glow;
    uniforms.clock.value = clock;
  } };
}

export const eased = (seconds, pace) => 1 - Math.exp(-seconds * pace);
export function createWaker(pace = 1.5) {
  let [level, last] = [0, undefined];
  return ({ time, near = 1, still }) => {
    const seconds = last === undefined ? 0 : clamp(time - last, 0, 0.1);
    last = time;
    level = still ? near : level + (near - level) * eased(seconds, pace);
    return level;
  };
}
export const bounce = (t, last = 1.4, beat = 15) => (t > 0 && t < last ? Math.sin(t * beat) * Math.exp(-t * (3.2 / last)) * clamp((last - t) / 0.3) : 0);
