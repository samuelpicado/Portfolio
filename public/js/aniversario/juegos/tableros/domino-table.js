import { FINE } from '../../comun/sharpness.js';
import { paintFuzz, paintWood } from '../base/table-carve.js';
import { createFrame, framePieces } from '../base/table-frame.js';
import {
  drawHeart, rounded, scatter, sheet, slab, TAU, THREE,
} from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { HALF } from './domino-tiles.js';

export const zonesOf = (width, height) => {
  const isUpright = height > width;
  if (isUpright) return { isUpright, wide: 11.8, tall: Math.min(21, Math.max(16.5, (11.8 * height * 1.02) / width)) };
  const tall = 13.2;
  return { isUpright, wide: Math.min(27, Math.max(20, ((tall * width) / height) * 0.84)), tall };
};

const LIFT = 0.1;
const SLIP = 0.005;
const NEAR = { tip: 0.42, deep: 2.25 };
const farOf = (isUpright) => ({ tip: 0.62, deep: isUpright ? 1.18 : 1.5 });
const ROW = 2.76;
export const lipsOf = ({ isUpright, tall }) => ({
  near: Array.from({ length: isUpright ? 2 : 1 }, (_, row) => -tall / 2 + 0.44 + row * ROW),
  far: tall / 2 - (isUpright ? 1.52 : 1.78),
});
export const topOf = (lip) => lip + NEAR.deep * Math.cos(NEAR.tip) + 0.26;

export function leanOn(lip, { isFar, isUpright }, scale, rise = 0) {
  const { tip } = isFar ? farOf(isUpright) : NEAR;
  const [cos, sin] = [Math.cos(tip), Math.sin(tip)];
  const [along, up] = [scale + rise, (HALF + SLIP) * scale + (rise ? 0.02 : 0)];
  return { tip, y: lip + along * cos - up * sin, z: LIFT + along * sin + up * cos };
}

function rack(long, { tip, deep }) {
  const [cos, sin] = [Math.cos(tip), Math.sin(tip)];
  const on = (along, up) => [along * cos - up * sin, LIFT + along * sin + up * cos];
  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(-0.36, 0.1);
  shape.quadraticCurveTo(-0.35, 0.28, ...on(0, 0.17));
  shape.lineTo(...on(0, 0));
  shape.lineTo(...on(deep - 0.1, 0));
  shape.quadraticCurveTo(...on(deep, 0), ...on(deep + 0.03, -0.1));
  shape.lineTo(deep * cos + 0.24, 0);
  shape.closePath();
  const geometry = slab(shape, long - 0.08, 0.035, { segments: 4, curve: 8 }).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / long + 0.5, (position.getY(i) + position.getZ(i) + 0.4) / 3.7);
  return geometry;
}
const rod = (long) => new THREE.CapsuleGeometry(0.028, long - 0.5, 4, 10).rotateZ(Math.PI / 2);
const racksOf = ({ wide, isUpright }) => [() => rack(wide - 0.5, NEAR), () => rack(wide - 0.5, farOf(isUpright)), () => rod(wide - 0.5)];
const frameOf = ({ wide, tall }) => ({
  wide, tall, radius: 0.85, inner: 0.4,
});
export const pieces = (zones) => [...framePieces(frameOf(zones)), ...racksOf(zones)];

const LEAF = new Path2D('M0 0C.07-.14.24-.18.46-.05C.27.09.09.1 0 0Z');
function paintCloth(zones, middle) {
  const { wide, tall, isUpright } = zones;
  const unit = Math.min(144, FINE / Math.max(wide, tall));
  return blank(Math.round(wide * unit), Math.round(tall * unit), (brush, width, height) => {
    const coat = brush.createRadialGradient(width * 0.42, height * 0.4, unit, width / 2, height / 2, Math.max(width, height) * 0.62);
    coat.addColorStop(0, '#a03d8b');
    coat.addColorStop(1, '#6a1e5e');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, width, height);
    brush.fillStyle = brush.createPattern(paintFuzz(512), 'repeat');
    brush.fillRect(0, 0, width, height);
    brush.setTransform(unit, 0, 0, unit, width / 2, height / 2);
    const sewn = (draw, color, thick, dash) => {
      brush.lineCap = 'round';
      brush.setLineDash(dash ?? []);
      [['rgba(34, 0, 32, .5)', 0.014], [color, 0]].forEach(([ink, drop]) => {
        brush.save();
        brush.translate(drop, drop * 1.4);
        brush.strokeStyle = ink;
        brush.lineWidth = thick;
        brush.beginPath();
        draw();
        brush.stroke();
        brush.restore();
      });
      brush.setLineDash([]);
    };
    const room = (inset, radius) => () => brush.roundRect(inset - wide / 2, inset - tall / 2, wide - inset * 2, tall - inset * 2, radius);
    sewn(room(0.2, 0.34), 'rgba(246, 201, 111, .85)', 0.034);
    sewn(room(0.31, 0.27), 'rgba(255, 205, 232, .7)', 0.03, [0.13, 0.1]);
    const leaves = (x, y, turn, ink, size) => {
      brush.save();
      brush.translate(x, y);
      brush.rotate(turn);
      brush.scale(size, size);
      brush.fillStyle = ink;
      brush.fill(LEAF);
      brush.restore();
    };
    const [x, y] = [middle[0], -middle[1]];
    const wreath = isUpright ? 2.5 : 2.25;
    sewn(() => brush.arc(x, y, wreath, 0, TAU), 'rgba(246, 201, 111, .3)', 0.026);
    for (let i = 0; i < 40; i += 1) {
      const turn = (i / 40) * TAU;
      const isOut = i % 2;
      leaves(x + Math.cos(turn) * wreath, y + Math.sin(turn) * wreath, turn + (isOut ? 0.85 : 2.3), i % 4 < 2 ? 'rgba(246, 201, 111, .34)' : 'rgba(255, 190, 226, .26)', 0.82);
    }
    drawHeart(brush, x + 0.02, y + 0.03, 1.5, 'rgba(34, 0, 32, .25)');
    drawHeart(brush, x, y, 1.5, 'rgba(255, 190, 226, .2)');
    brush.save();
    brush.translate(x, y);
    brush.scale(1.16 / 80, 1.16 / 80);
    brush.setLineDash([7, 6]);
    brush.lineWidth = 2;
    brush.strokeStyle = 'rgba(255, 222, 240, .5)';
    brush.stroke(new Path2D('M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z'));
    brush.restore();
    const { from, size } = pileRoom(zones);
    sewn(() => brush.roundRect(from[0], -from[1], ...size, 0.24), 'rgba(255, 205, 232, .42)', 0.028, [0.12, 0.1]);
  });
}

export const PILE = { upright: { scale: 0.65, step: 0.695 }, flat: { scale: 0.88, step: 0.98 } };
export function pileSpot({ isUpright, wide, tall }, back) {
  const { scale, step } = PILE[isUpright ? 'upright' : 'flat'];
  return isUpright ? { x: -wide / 2 + 0.85 + back * step, y: tall / 2 - 2.74, scale } : { x: wide / 2 - 3.3 + (back % 2) * 1.94, y: tall / 2 - 3.05 - Math.floor(back / 2) * step, scale };
}
function pileRoom({ isUpright, wide, tall }) {
  if (isUpright) return { from: [-wide / 2 + 0.42, tall / 2 - 1.98], size: [14 * PILE.upright.step + 0.1, 1.52] };
  return { from: [wide / 2 - 4.32, tall / 2 - 2.5], size: [3.98, 7 * PILE.flat.step + 0.08] };
}

export function createTable(stage, zones, { middle, pictures }) {
  const { wide, tall, isUpright } = zones;
  const long = wide - 0.5;
  createFrame(stage, { ...frameOf(zones), seed: 83, knots: [[-wide * 0.3, tall / 2 + 0.3, 0.4], [wide * 0.22, -tall / 2 - 0.28, 0.36]] });
  sheet(stage, stage.painting(`cloth-${wide}-${tall}`, () => paintCloth(zones, middle)), wide, tall, { gloss: false });
  scatter(stage, pictures, [wide * (isUpright ? 1 : 0.86), tall]);
  const wood = stage.keep(stage.kit.shiny({
    map: stage.painting(`rack-${wide}`, () => blank(FINE, Math.round((FINE * 3.7) / long), (brush) => paintWood(brush, { wide: long, tall: 3.7, seed: 19, knots: [[-long * 0.32, 0.3, 0.3], [long * 0.27, -0.4, 0.34]] }))),
    color: '#ffffff',
    roughness: 0.7,
    envMapIntensity: 0.06,
    clearcoat: 0.08,
    specularIntensity: 0.2,
  }));
  const [near, far, line] = racksOf(zones).map((make) => make());
  const stand = (geometry, lip) => {
    const group = new THREE.Group();
    stage.add(geometry, wood, { parent: group });
    stage.add(line, stage.coats.gold, { at: [0, -0.285, 0.222], parent: group, casts: false });
    group.position.y = lip;
    stage.world.add(group);
    return group;
  };
  const lips = lipsOf(zones);
  stand(far, lips.far);
  return lips.near.map((lip) => stand(near, lip));
}

const RINGS = { upright: [[4.55, 5.35, 14], [3.35, 4.1, 9], [2.1, 2.85, 5]], flat: [[7.96, 3.57, 14], [5.81, 2.24, 10], [3.17, 0.89, 4]] };
function trackOf([a, b]) {
  const many = 360;
  const spots = Array.from({ length: many + 1 }, (_, i) => [a * Math.cos((i / many) * TAU), b * Math.sin((i / many) * TAU)]);
  const far = [0];
  for (let i = 1; i <= many; i += 1) far.push(far[i - 1] + Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1]));
  return (part) => {
    const goal = (((part % 1) + 1) % 1) * far[many];
    let i = 1;
    while (i < many && far[i] < goal) i += 1;
    const share = (goal - far[i - 1]) / (far[i] - far[i - 1]);
    const [from, to] = [spots[i - 1], spots[i]];
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, Math.atan2(to[1] - from[1], to[0] - from[0])];
  };
}
const TRAVEL = [0.24, -0.36, 0.55];
export function createWash({ isUpright, tall }) {
  const rings = RINGS[isUpright ? 'upright' : 'flat'].map((ring) => ({ many: ring[2], at: trackOf(ring) }));
  const low = topOf(lipsOf({ isUpright, tall }).near[0]);
  const high = lipsOf({ isUpright, tall }).far - 0.36;
  const middle = (low + high) / 2;
  const scale = isUpright ? 0.82 : 0.84;
  return (i, time) => {
    let own = i;
    const k = rings.findIndex(({ many }) => {
      if (own < many) return true;
      own -= many;
      return false;
    });
    const [x, y, turn] = rings[k].at(own / rings[k].many + TRAVEL[k] * time);
    return { at: [x, y + middle, HALF * scale + 0.004], turn: [0, Math.PI, -turn + Math.sin(i * 7.3) * 0.09], scale };
  };
}
