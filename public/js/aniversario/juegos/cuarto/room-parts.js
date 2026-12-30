import { TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import {
  box, HALF, mix, once, pale, spun, tint, tube, web,
} from '../base/model-parts.js';
import { FINE } from '../../comun/sharpness.js';
import {
  BRASS, brass, cloth, heartOf, knob, shiny, STEEL, stud, turnedLeg, wood,
} from '../base/model-trinkets.js';
import { clamp, smooth, UPRIGHT, wrap } from '../base/model-kit.js';
import { face, HUES } from './room-paint.js';

const part = FINE <= 2048 ? 0.8 : 1;
const sidesFor = (size, steps, most) => Math.round((steps.find(([limit]) => size < limit)?.[1] ?? most) * part);
export const drum = (low, high, tall, sides = 0, bevel = 0.012) => {
  const wide = Math.max(low, high);
  const edge = wide < 0.008 ? 0 : Math.min(bevel, tall / 3, wide / 3);
  return spun(`fine ${low} ${high} ${tall} ${edge}`, [[0, -tall / 2], [low, -tall / 2], [high, tall / 2], [0, tall / 2]], sidesFor(wide, [[0.012, 10], [0.022, 16], [0.045, 24], [0.1, 36]], Math.max(sides, 48)), edge);
};
export const orb = (radius) => once(`fine orb ${radius}`, () => {
  const around = sidesFor(radius, [[0.012, 10], [0.03, 16], [0.06, 24]], 34);
  return new THREE.SphereGeometry(radius, around, Math.round(around * 0.64));
});
export const hoop = (radius, thick) => once(`fine hoop ${radius} ${thick}`, () => new THREE.TorusGeometry(radius, thick, sidesFor(thick, [[0.006, 6], [0.02, 10]], 14), sidesFor(radius, [[0.03, 18], [0.06, 28], [0.12, 44]], 60)));
export const FRONT = [HALF, 0, 0];
export const metal = { bin: 'metal' };
export const METAL = { gold: '#ffcf70', silver: '#eeecf4', copper: '#e58a5e' };
export const fair = (color, by) => `#${new THREE.Color(color).offsetHSL(0.006, 0.02, by).getHexString()}`;
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

export function medal(ctx, parent, at, { size = 0.17, turn = UPRIGHT } = {}) {
  const { kit, emblems, lock } = ctx;
  const root = kit.group(parent, { at, turn });
  kit.part(root, (put) => {
    put(hoop(size / 2, size * 0.055, 40), pale(BRASS, 0.2), [0, 0, 0.004], brass);
    put(drum(size * 0.52, size * 0.5, 0.012, 34, 0.004), BRASS, [0, 0, -0.003], brass);
  });
  kit.decal(root, emblems.material, [size * 0.96, size * 0.96], { at: [0, 0, 0.0045], cell: [emblems.at(lock.emblem), emblems.count], isRound: true });
  return root;
}

export function desk(put, { wide, deep, tall, color, top = color, legs = 0.05 }) {
  CORNERS.forEach(([x, y]) => put(turnedLeg(tall - 0.05, legs), tint(color, 0.18), [x * (wide / 2 - 0.08), y * (deep / 2 - 0.08), 0], wood));
  put(box(wide - 0.08, deep - 0.08, 0.1, 0.01, 0.006), tint(color, 0.08), [0, 0, tall - 0.09], wood);
  put(box(wide, deep, 0.05, 0.05, 0.018), top, [0, 0, tall - 0.025], wood);
  put(box(wide - 0.1, 0.012, 0.014, 0.004, 0.003), BRASS, [0, -deep / 2 + 0.038, tall - 0.128], brass);
}

export function drawer(ctx, parent, { at, wide, deep, tall, color }) {
  const { kit } = ctx;
  const root = kit.group(parent, { at });
  kit.part(root, (put) => {
    put(box(wide, 0.026, tall, 0.012, 0.008), color, [0, 0, 0], wood);
    put(box(wide - 0.05, 0.014, tall - 0.05, 0.01, 0.005), fair(color, 0.07), [0, -0.014, 0], wood);
    knob(put, [0, -0.02, 0], 0.02);
    put(box(wide - 0.04, deep, 0.012, 0.004, 0.003), tint(color, 0.3), [0, deep / 2, -tall / 2 + 0.012], wood);
    [-1, 1].forEach((side) => put(box(0.012, deep, tall - 0.04, 0.003, 0.003), tint(color, 0.2), [side * (wide / 2 - 0.026), deep / 2, -0.01], wood));
    put(box(wide - 0.07, deep - 0.03, 0.008, 0.004, 0.003), ctx.theme.tint, [0, deep / 2, -tall / 2 + 0.024], cloth);
  });
  return root;
}

export const nookOf = (group, at) => ({ group, at });

export function repaint(ctx, texture, draw) {
  const { image } = texture;
  const brush = image.getContext('2d');
  brush.clearRect(0, 0, image.width, image.height);
  draw(brush, image.width, image.height);
  texture.needsUpdate = true;
  ctx.stage.stir();
}

export const paintDigits = () => blank(1600, 240, (brush) => {
  for (let i = 0; i < 10; i += 1) {
    const coat = brush.createLinearGradient(i * 160, 0, (i + 1) * 160, 0);
    [[0, '#d8c7b4'], [0.14, '#fff6e8'], [0.86, '#fff6e8'], [1, '#cdb9a4']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(i * 160, 0, 160, 240);
    brush.fillStyle = 'rgba(94, 40, 50, .55)';
    brush.fillRect(i * 160 - 1.5, 0, 3, 240);
    brush.save();
    brush.translate(i * 160 + 80, 120);
    brush.rotate(-HALF);
    brush.fillStyle = '#4a1238';
    brush.font = face(168, 800);
    brush.textAlign = 'center';
    brush.textBaseline = 'alphabetic';
    brush.fillText(String(i), 0, 60);
    brush.restore();
  }
});

export function wheel(ctx, parent, {
  at, radius, wide, count, material, start = 0, label, id, name = String, onChange = () => {}, onRest = () => {}, tooth = 'snap',
}) {
  const { kit, stage, hear } = ctx;
  const spin = kit.group(parent, { at });
  const geometry = new THREE.CylinderGeometry(radius, radius, wide, 60, 1, true).rotateZ(-HALF);
  stage.add(geometry, material, { parent: spin });
  kit.part(spin, (put) => [-1, 1].forEach((side) => {
    put(drum(radius * 1.045, radius * 1.045, wide * 0.09, 40, 0.005), BRASS, [side * (wide / 2 - wide * 0.02), 0, 0], { turn: [0, HALF, 0], ...brass });
  }));
  const step = TAU / count;
  const angleOf = (value) => HALF - (value + 0.5) * step;
  const valueOf = (angle) => ((Math.round((HALF - angle) / step - 0.5) % count) + count) % count;
  let value = start;
  let turn = 0;
  spin.rotation.x = angleOf(start);
  const own = {
    get value() { return value; },
    spin,
    set(next, isQuick) {
      const now = turn += 1;
      const from = spin.rotation.x;
      const by = wrap(angleOf(next) - from);
      value = next;
      const rest = () => { spin.rotation.x = angleOf(next); };
      if (isQuick) {
        rest();
        stage.stir();
        return Promise.resolve();
      }
      return stage.tween(170, (part) => { if (now === turn) spin.rotation.x = from + by * part; }).then(() => { if (now === turn) rest(); });
    },
    grip: {
      id, at, r: radius * 1.05, label: () => `${label}: ${name(value)}`,
      reach: radius,
      take() { turn += 1; },
      roll(by) {
        spin.rotation.x += by;
        const next = valueOf(spin.rotation.x);
        if (next !== value) {
          value = next;
          hear(tooth, 0.34, 1.12 + (next % 3) * 0.04);
          onChange(value);
        }
        stage.stir();
      },
      async end(isTap, where) {
        if (isTap) {
          hear(tooth, 0.34, 1.12);
          await own.set((value + (where > 0.35 ? count - 1 : 1)) % count);
        } else await own.set(value);
        onChange(value);
        onRest(value);
      },
      async key([, y]) {
        if (!y) return;
        hear(tooth, 0.34, 1.12);
        await own.set((value - y + count) % count);
        onChange(value);
        onRest(value);
      },
    },
  };
  return own;
}

export function lamp(ctx, parent, at, { radius = 0.03, on = '#ffd95c', off = '#5a4a58', turn = FRONT } = {}) {
  const { kit, stage } = ctx;
  kit.part(parent, (put) => put(hoop(radius * 1.18, radius * 0.24, 20), BRASS, at, { turn, ...brass }));
  const material = stage.keep(new THREE.MeshPhongMaterial({ color: off, emissive: on, emissiveIntensity: 0, shininess: 90, specular: '#ffffff' }));
  const [lit, dark] = [new THREE.Color(on), new THREE.Color(off)];
  stage.add(new THREE.SphereGeometry(radius, 18, 12), material, { at, parent, casts: false });
  let level = 0;
  return {
    get level() { return level; },
    set(next, isQuick = false) {
      const from = level;
      level = Number(next);
      const draw = (part) => {
        const now = mix(from, level, part);
        material.emissiveIntensity = now * 0.85;
        material.color.lerpColors(dark, lit, now);
        stage.stir();
      };
      if (isQuick || from === level) draw(1);
      else stage.tween(140, draw);
    },
  };
}

export function drawKey(put, { bow, teeth, rings, metal: kind }, [x, y, z], size = 1) {
  const color = METAL[kind];
  const at = (dx, dz, dy = 0) => [x + dx * size, y + dy * size, z + dz * size];
  const own = { size, ...metal, grain: 'brushed' };
  const flat = { ...own, turn: FRONT };
  if (bow === 'ring') put(hoop(0.062, 0.015, 30), color, at(0, -0.075), flat);
  else if (bow === 'heart') {
    put(heartOf(0.17, 0.02, 0.006), color, at(0, -0.075), flat);
    put(heartOf(0.075, 0.03, 0.002), tint(color, 0.62), at(0, -0.072), flat);
  } else if (bow === 'clover') [[0, 0.045], [-0.05, -0.028], [0.05, -0.028]].forEach(([dx, dz]) => put(hoop(0.036, 0.013, 22), color, at(dx, -0.082 + dz), flat));
  else {
    [0, 1, 2, 3].forEach((i) => {
      const angle = i * HALF + Math.PI / 4;
      put(box(0.022, 0.026, 0.125, 0.008, 0.006), color, at(Math.cos(angle) * 0.055, -0.078 + Math.sin(angle) * 0.055), { ...own, turn: [0, -angle, 0] });
    });
    put(orb(0.02, 10), color, at(0, -0.078), own);
  }
  put(drum(0.017, 0.017, 0.25, 14, 0.004), color, at(0, -0.275), own);
  for (let i = 0; i < rings; i += 1) put(drum(0.03, 0.03, 0.017, 18, 0.005), color, at(0, -0.163 - i * 0.034), own);
  for (let i = 0; i < teeth; i += 1) put(box(0.058, 0.02, 0.025, 0.004, 0.003), color, at(0.036, -0.383 + i * 0.042), own);
  put(orb(0.02, 10), color, at(0, -0.4), own);
}

export function openWith(ctx, hinge, axis, to, { long = 620, isQuick = false, delay = 0 } = {}) {
  const from = hinge.rotation[axis];
  if (isQuick) {
    hinge.rotation[axis] = to;
    ctx.stage.stir();
    return Promise.resolve();
  }
  return ctx.stage.tween(long, (part) => { hinge.rotation[axis] = mix(from, to, part); }, { delay, ease: (part) => 1 - (1 - part) ** 3 * Math.cos(part * 4.4) });
}
export function slideOut(ctx, box3, axis, by, { long = 520, isQuick = false } = {}) {
  const from = box3.position[axis];
  if (isQuick) {
    box3.position[axis] = from + by;
    ctx.stage.stir();
    return Promise.resolve();
  }
  return ctx.stage.tween(long, (part) => { box3.position[axis] = from + by * part; }, { ease: (part) => 1 - (1 - part) ** 3 });
}

export const hueName = { red: 'rojo', yellow: 'amarillo', green: 'verde', blue: 'azul', purple: 'morado', white: 'blanco' };
export {
  BRASS, brass, box, clamp, cloth, HALF, heartOf, HUES, knob, mix, pale, shiny, smooth, spun, STEEL, stud, TAU, THREE, tint, tube, UPRIGHT, web, wood, wrap,
};
