import { FINE } from '../../comun/sharpness.js';
import { joined, outlined, rounded, slab } from '../../lobby/lobby-kit.js';
import { drawHeart, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { VALUES } from './rules-twentyone.js';

const RIM = 0.4;
export const CHIP = { radius: 0.3, high: 0.082 };
const CREAM = '#ffeecb';
const INKS = [
  { body: '#fff3ea', deep: '#f3d6cf', spot: '#2f6fb5', ink: '#1f4f86' },
  { body: '#d8402f', deep: '#9c2519', spot: '#fff3e6', ink: '#b02c1f' },
  { body: '#6a2bb0', deep: '#471783', spot: '#fff3e6', ink: '#5a2299' },
  { body: '#24282e', deep: '#101317', spot: '#f0b94e', ink: '#24282e' },
];

export function layoutOf(width, height, many) {
  const isUpright = height > width;
  const row = (x, y, { chips, pitch, tag, spread }) => ({
    x, y, bets: [[x - spread, chips], [x - spread + 0.74, chips]], bank: [x - spread + 1.56, chips], pitch, tag: [x - spread + 1.56 + pitch * 1.5, chips - tag],
  });
  if (isUpright) {
    const isPair = many > 1;
    const top = isPair ? 4.42 : 3.2;
    const seat = (y) => row(0, y, { chips: y - 1.2, pitch: 0.66, tag: 0.48, spread: 1.74 });
    const seats = isPair ? [seat(0.44), seat(-2.2)] : [seat(-0.9)];
    return {
      isUpright, wide: 4.75, tall: top * 2, bow: 1.7, power: 4, corner: 0.42, card: 1.16, room: [4.3, 2.12], apart: 1.09, tray: { at: [-0.64, top - 0.5], size: 0.8, tubes: [0, 1, 2, 2, 3] }, dealer: { x: -0.72, y: top - 1.76, room: 2.9 }, shoe: { at: [1.62, top - 1.86], turn: -0.3, size: 0.84 }, words: { y: top - 2.78, radius: 9, size: 0.262 }, seats, shared: seats.at(-1),
    };
  }
  const seat = (x) => row(x, -0.9, { chips: -2.28, pitch: 0.66, tag: 0.54, spread: 1.58 });
  const wide = many > 1 ? 12 : 10.4;
  return {
    isUpright, wide, tall: 7.4, bow: 4.5, power: 3.2, corner: 0.7, card: 1.2, room: [4.8, 2.5], apart: 1.3, tray: { at: [0, 3.13], size: 1, tubes: [0, 1, 1, 2, 2, 3, 3] }, dealer: { x: 0, y: 1.7, room: 5 }, shoe: { at: [wide / 2 - 1.45, 2.05], turn: -0.5, size: 1.1 }, heap: { at: [1.45 - wide / 2, 2.1], turn: 0.5 }, words: { y: 0.5, radius: 13, size: 0.36 }, seats: many > 1 ? [seat(-2.68), seat(2.68)] : [seat(0)], shared: { bank: [-1.32, -2.98], pitch: 0.66, tag: [1.6, -2.98] },
  };
}

function lineOf({
  wide, tall, bow, power, corner,
}, grow) {
  const [a, b, high, turn] = [wide / 2 + grow, bow + grow, tall / 2 + grow, corner + grow];
  const base = -tall / 2 + bow;
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const angle = (i / 10) * (Math.PI / 2);
    points.push([a - turn + Math.cos(angle) * turn, high - turn + Math.sin(angle) * turn]);
  }
  for (let i = 0; i <= 10; i += 1) {
    const angle = Math.PI / 2 + (i / 10) * (Math.PI / 2);
    points.push([-a + turn + Math.cos(angle) * turn, high - turn + Math.sin(angle) * turn]);
  }
  for (let i = 0; i <= 72; i += 1) {
    const angle = (i / 72) * Math.PI;
    const [across, down] = [Math.cos(angle), Math.sin(angle)];
    points.push([-Math.sign(across) * a * Math.abs(across) ** (2 / power), base - b * down ** (2 / power)]);
  }
  return points;
}
const ringOf = (layout, outer, inner, depth, bevel) => {
  const shape = outlined(lineOf(layout, outer));
  shape.holes.push(new THREE.Path(lineOf(layout, inner).map(([x, y]) => new THREE.Vector2(x, y))));
  return slab(shape, depth, bevel, { segments: 5, curve: 6 });
};

export function feltShape(layout) {
  const geometry = new THREE.ShapeGeometry(outlined(lineOf(layout, 0.04)));
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, position.getX(i) / layout.wide + 0.5, position.getY(i) / layout.tall + 0.5);
  return geometry;
}

export const tablePieces = (layout) => [
  () => slab(outlined(lineOf(layout, RIM - 0.05)), 0.42, 0.06, { segments: 4, curve: 6 }),
  () => ringOf(layout, RIM, 0.02, 0.36, 0.13),
  () => ringOf(layout, 0.05, -0.02, 0.05, 0.012),
];

function writeArc(brush, text, { x, y, radius, size, color }) {
  brush.font = `400 ${size}px "Archivo Black", Bricolage, sans-serif`;
  brush.fillStyle = color;
  brush.textAlign = 'center';
  brush.textBaseline = 'middle';
  const gap = size * 0.05;
  const widths = [...text].map((letter) => brush.measureText(letter).width + gap);
  let along = -widths.reduce((sum, wide) => sum + wide, 0) / 2;
  [...text].forEach((letter, i) => {
    const angle = (along + widths[i] / 2) / radius;
    brush.save();
    brush.translate(x, y - radius);
    brush.rotate(-angle);
    brush.fillText(letter, 0, radius);
    brush.restore();
    along += widths[i];
  });
}

export function paintFelt(layout) {
  const {
    wide, tall, words, seats, isUpright, card,
  } = layout;
  const unit = Math.min(300, FINE / Math.max(wide, tall));
  return blank(Math.round(wide * unit), Math.round(tall * unit), (brush, width, height) => {
    const coat = brush.createRadialGradient(width / 2, height * 0.42, unit * 0.6, width / 2, height / 2, Math.max(width, height) * 0.62);
    coat.addColorStop(0, '#1d8a6c');
    coat.addColorStop(0.6, '#0f6650');
    coat.addColorStop(1, '#08463a');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, width, height);
    for (let i = 0; i < 16000; i += 1) {
      brush.fillStyle = i % 2 ? 'rgba(190, 255, 226, .045)' : 'rgba(0, 28, 22, .07)';
      const isAcross = i % 4 < 2;
      brush.fillRect(Math.random() * width, Math.random() * height, unit * (isAcross ? 0.05 : 0.01), unit * (isAcross ? 0.01 : 0.05));
    }
    brush.save();
    brush.scale(unit, unit);
    brush.translate(wide / 2, tall / 2);
    const trace = (grow, thick, color) => {
      brush.beginPath();
      lineOf(layout, grow).forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](x, -y));
      brush.closePath();
      brush.lineWidth = thick;
      brush.strokeStyle = color;
      brush.stroke();
    };
    trace(-0.1, 0.035, 'rgba(255, 226, 164, .8)');
    trace(-0.17, 0.012, 'rgba(255, 226, 164, .55)');
    const { y, radius, size } = words;
    writeArc(brush, 'El blackjack paga 3 a 2', { x: 0, y: -y, radius, size, color: '#ffdf9c' });
    writeArc(brush, 'La web pide con 16 y se queda con 17', { x: 0, y: -y + size * 1.16, radius: radius + size, size: size * 0.54, color: 'rgba(255, 238, 203, .86)' });
    seats.forEach(({ x, y: at, bets: [[bx, by]] }, side) => {
      const color = seats.length > 1 && side ? '#f1ebf5' : '#f6bf8f';
      brush.strokeStyle = color;
      brush.lineWidth = 0.034;
      brush.beginPath();
      brush.arc(bx, -by, 0.4, 0, Math.PI * 2);
      brush.stroke();
      brush.lineWidth = 0.011;
      brush.beginPath();
      brush.arc(bx, -by, 0.45, 0, Math.PI * 2);
      brush.stroke();
      brush.globalAlpha = 0.5;
      drawHeart(brush, bx, -by + 0.01, 0.36, color);
      brush.globalAlpha = 0.34;
      brush.strokeStyle = CREAM;
      brush.lineWidth = 0.016;
      brush.beginPath();
      const [room, high] = [isUpright ? 1.2 : 1.5, card * 0.76];
      brush.roundRect(x - room, -at - high, room * 2, high * 2, 0.12);
      brush.stroke();
      brush.globalAlpha = 1;
    });
    brush.restore();
  });
}

const [DISC, BAND] = [512, 96];
export const paintChips = () => blank(DISC * 4, DISC + BAND, (brush) => {
  INKS.forEach(({
    body, deep, spot, ink,
  }, i) => {
    const middle = DISC / 2;
    brush.save();
    brush.beginPath();
    brush.rect(i * DISC, 0, DISC, DISC);
    brush.clip();
    brush.translate(i * DISC + middle, middle);
    brush.fillStyle = body;
    brush.fillRect(-middle, -middle, DISC, DISC);
    for (let k = 0; k < 8; k += 1) {
      brush.save();
      brush.rotate((k * Math.PI) / 4);
      brush.fillStyle = spot;
      brush.beginPath();
      brush.arc(0, 0, middle * 1.5, -0.17, 0.17);
      brush.arc(0, 0, middle * 0.735, 0.17, -0.17, true);
      brush.fill();
      brush.rotate(Math.PI / 8);
      drawHeart(brush, middle * 0.86, 0, 34, spot, -Math.PI / 2);
      brush.restore();
    }
    const ring = (radius, width, color) => {
      brush.beginPath();
      brush.arc(0, 0, radius, 0, Math.PI * 2);
      brush.lineWidth = width;
      brush.strokeStyle = color;
      brush.stroke();
    };
    brush.beginPath();
    brush.arc(0, 0, middle * 0.7, 0, Math.PI * 2);
    brush.fillStyle = deep;
    brush.fill();
    const face = brush.createRadialGradient(-40, -50, 20, 0, 0, middle * 0.62);
    face.addColorStop(0, '#fffdf8');
    face.addColorStop(1, '#ffeadb');
    brush.beginPath();
    brush.arc(0, 0, middle * 0.61, 0, Math.PI * 2);
    brush.fillStyle = face;
    brush.fill();
    ring(middle * 0.61, 5, '#e9b757');
    ring(middle * 0.55, 2.5, ink);
    brush.fillStyle = ink;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    const text = String(VALUES[i]);
    brush.font = `400 ${[190, 190, 158, 118][i]}px "Archivo Black", Bricolage, sans-serif`;
    brush.fillText(text, 0, 10);
    brush.restore();
    brush.fillStyle = body;
    brush.fillRect(i * DISC, DISC, DISC, BAND);
    for (let k = 0; k < 9; k += 1) {
      brush.fillStyle = spot;
      const x = i * DISC + (k / 8) * DISC;
      const half = (DISC * 0.17) / (Math.PI * 2);
      const from = Math.max(i * DISC, x - half);
      brush.fillRect(from, DISC, Math.min((i + 1) * DISC, x + half) - from, BAND);
    }
    brush.fillStyle = 'rgba(24, 30, 36, .16)';
    brush.fillRect(i * DISC, DISC + BAND * 0.86, DISC, BAND * 0.14);
    brush.fillStyle = 'rgba(255, 255, 255, .22)';
    brush.fillRect(i * DISC, DISC, DISC, BAND * 0.14);
  });
});

function chipShape(index) {
  const { radius, high } = CHIP;
  const bend = 0.014;
  const total = DISC + BAND;
  const [from, wide] = [index / 4, 1 / 4];
  const onDisc = (geometry) => {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, from + (position.getX(i) / radius / 2 + 0.5) * wide, 1 - ((0.5 - position.getY(i) / radius / 2) * DISC) / total);
    return geometry;
  };
  const cap = onDisc(new THREE.CircleGeometry(radius - bend, 48).translate(0, 0, high / 2));
  const base = onDisc(new THREE.CircleGeometry(radius - bend, 48).rotateY(Math.PI).translate(0, 0, -high / 2));
  const profile = [];
  for (let i = 0; i <= 4; i += 1) {
    const angle = (i / 4) * (Math.PI / 2);
    profile.push(new THREE.Vector2(radius - bend + Math.sin(angle) * bend, -high / 2 + bend - Math.cos(angle) * bend));
  }
  profile.push(...profile.slice(0, 5).reverse().map(({ x, y }) => new THREE.Vector2(x, -y)));
  const band = new THREE.LatheGeometry(profile, 48).rotateX(Math.PI / 2);
  const { uv } = band.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, from + (0.004 + uv.getX(i) * 0.992) * wide, ((0.04 + uv.getY(i) * 0.92) * BAND) / total);
  return joined([[cap], [base], [band]]);
}
const shapeOf = (stage, i) => stage.model(`chip-${i}`, () => chipShape(i));
export const chipPieces = (stage) => VALUES.map((_, i) => () => shapeOf(stage, i));

export function createChips(stage, skin, most = 150) {
  const holder = new THREE.Object3D();
  const pools = VALUES.map((_, i) => {
    const mesh = new THREE.InstancedMesh(shapeOf(stage, i).clone(), skin, most);
    Object.assign(mesh, {
      castShadow: true, receiveShadow: true, frustumCulled: false, count: 0, customDepthMaterial: stage.manyShadowy,
    });
    stage.world.add(mesh);
    return { mesh, chips: [] };
  });
  function draw(chip) {
    const { mesh, chips } = pools[chip.kind];
    holder.position.set(...chip.at);
    holder.rotation.set(chip.tip, 0, chip.lean);
    holder.scale.setScalar(chip.size);
    holder.updateMatrix();
    mesh.setMatrixAt(chips.indexOf(chip), holder.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    make(kind, at, { tip = 0, size = 1 } = {}) {
      const { mesh, chips } = pools[kind];
      const chip = { kind, at: [...at], tip, size, lean: Math.random() * Math.PI * 2, flight: undefined };
      chips.push(chip);
      mesh.count = chips.length;
      draw(chip);
      stage.stir();
      return chip;
    },
    drop(chip) {
      const { mesh, chips } = pools[chip.kind];
      const place = chips.indexOf(chip);
      if (place < 0) return;
      const last = chips.pop();
      if (last !== chip) {
        chips[place] = last;
        draw(last);
      }
      mesh.count = chips.length;
      stage.stir();
    },
    put(chip, at) {
      chip.flight = undefined;
      chip.at = [...at];
      chip.tip = 0;
      draw(chip);
      stage.stir();
    },
    send(chip, to, { duration = 380, delay = 0, arc = 0.7, tip = 0 } = {}) {
      const flight = {};
      chip.flight = flight;
      let from;
      return stage.tween(duration, (part) => {
        if (chip.flight !== flight) return;
        from ??= { at: [...chip.at], tip: chip.tip };
        chip.at = from.at.map((value, axis) => value + (to[axis] - value) * part);
        chip.at[2] += Math.sin(part * Math.PI) * arc;
        chip.tip = from.tip + (tip - from.tip) * part;
        draw(chip);
      }, { delay });
    },
  };
}

const DEEP = 9;
export function createTray(stage, chips, { at: [x, y], size, tubes }) {
  const many = tubes.length;
  const pitch = CHIP.radius * 2 + 0.09;
  const [wide, deep] = [tubes.length * pitch + 0.16, DEEP * CHIP.high + 0.26];
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  group.scale.setScalar(size);
  stage.world.add(group);
  const floor = stage.model(`chip-floor-${many}`, () => slab(rounded(wide, deep, 0.1), 0.05, 0.015, { segments: 3 }));
  const wall = stage.model(`chip-wall-${many}`, () => {
    const shape = rounded(wide + 0.12, deep + 0.12, 0.15);
    shape.holes.push(rounded(wide - 0.04, deep - 0.04, 0.08, THREE.Path));
    return slab(shape, 0.24, 0.03, { segments: 4 });
  });
  const rib = stage.model(`chip-rib-${many}`, () => joined(tubes.slice(1).map((_, i) => [slab(rounded(0.045, deep, 0.02), 0.17, 0.015, { segments: 2, curve: 4 }), [(i + 1 - tubes.length / 2) * pitch, 0]])));
  stage.add(floor.clone(), stage.coats.deep, { at: [0, 0, 0.03], parent: group });
  stage.add(wall.clone(), stage.coats.gold, { at: [0, 0, 0.12], parent: group });
  stage.add(rib.clone(), stage.coats.gold, { at: [0, 0, 0.1], parent: group });
  const spotOf = (tube, k) => [x + (tube - (tubes.length - 1) / 2) * pitch * size, y + (k - (DEEP - 1) / 2) * CHIP.high * 1.02 * size, 0.17 * size];
  tubes.forEach((kind, tube) => { for (let k = 0; k < DEEP - (tube % 3); k += 1) chips.make(kind, spotOf(tube, k), { tip: Math.PI / 2, size }); });
  return { from: (kind) => { const [a, b] = spotOf(tubes.indexOf(kind), 0); return [a, b - 0.05, 0.42]; } };
}

const [SHOE_WIDE, SHOE_DEEP] = [1.24, 1.75];
export function createShoe(stage, back, { at: [x, y], turn, size }) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  group.rotation.z = turn;
  group.scale.setScalar(size);
  stage.world.add(group);
  const side = (grow) => outlined([[-grow, 0], [-grow, 0.12 + grow * 0.6], [0.72, 0.84 + grow], [0.94, 0.88 + grow], [SHOE_DEEP + grow, 0.7 + grow], [SHOE_DEEP + grow, 0]]);
  const stand = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  const body = stage.model('shoe-body', () => slab(side(0), SHOE_WIDE - 0.1, 0.03, { segments: 3 }).applyMatrix4(stand));
  const plate = stage.model('shoe-plate', () => slab(side(0.045), 0.05, 0.02, { segments: 3 }).applyMatrix4(stand));
  stage.add(body.clone(), stage.coats.walnut, { parent: group });
  [-1, 1].forEach((way) => stage.add(plate.clone(), stage.coats.gold, { at: [(way * SHOE_WIDE) / 2, 0, 0], parent: group }));
  const slope = Math.atan2(0.72, 0.72);
  const peek = new THREE.PlaneGeometry(1, 0.86);
  const { uv } = peek.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, uv.getY(i) * (0.86 / 1.4));
  stage.add(peek, back, { at: [0, 0.31, 0.49], turn: [slope, 0, 0], parent: group, casts: false });
  const lip = stage.model('shoe-lip', () => slab(rounded(SHOE_WIDE - 0.06, 0.2, 0.05), 0.05, 0.02, { segments: 3 }));
  stage.add(lip.clone(), stage.coats.gold, { at: [0, 0.68, 0.87], turn: [slope * 0.55, 0, 0], parent: group });
  const heart = stage.kit.heartShape(0.42, 0.5);
  stage.add(heart, stage.coats.rose, { at: [0, 1.32, 0.83], turn: [-0.2, 0, 0], parent: group });
  group.updateMatrixWorld(true);
  const way = [Math.sin(turn), -Math.cos(turn)];
  return { mouth: { at: [x + way[0] * 0.06 * size, y + way[1] * 0.06 * size, 0.34 * size], turn: [slope, 0, turn], way } };
}

export function createHeap(stage, shape, skins, spot) {
  const group = new THREE.Group();
  const stack = stage.add(shape.clone(), skins, { parent: group });
  if (spot) {
    group.position.set(...spot.at, 0);
    group.rotation.z = spot.turn;
    const base = stage.model('heap-base', () => {
      const edge = rounded(1.26, 1.66, 0.12);
      edge.holes.push(rounded(1.08, 1.48, 0.06, THREE.Path));
      return joined([[slab(rounded(1.2, 1.6, 0.1), 0.05, 0.015, { segments: 3 }), [0, 0, 0.03]], [slab(edge, 0.2, 0.03, { segments: 4 }), [0, 0, 0.11]]]);
    });
    stage.add(base.clone(), stage.coats.walnut, { parent: group });
  }
  stage.world.add(group);
  return {
    get at() { return spot ? [...spot.at, 0.06 + stack.scale.z * 0.013] : undefined; },
    turn: spot?.turn ?? 0,
    set(count) {
      const high = Math.max(1, count * 0.32);
      stack.visible = Boolean(spot && count);
      stack.scale.z = high;
      stack.position.z = 0.06 + (high * 0.013) / 2;
      stage.stir();
    },
  };
}

export const paintGlow = () => blank(384, 512, (brush, width, height) => {
  brush.shadowColor = '#fff2c4';
  brush.shadowBlur = 46;
  brush.lineWidth = 9;
  brush.strokeStyle = 'rgba(255, 240, 190, .95)';
  brush.beginPath();
  brush.roundRect(52, 52, width - 104, height - 104, 30);
  brush.stroke();
  brush.stroke();
});
