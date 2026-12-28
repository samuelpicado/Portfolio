import * as THREE from '../../../assets/librerias/three.module.min.js';
import { cord, joined, turned } from '../lobby/lobby-kit.js';
import { board } from '../lobby/lobby-paint.js';
import { HOLE, loopOf, TURN } from './aventura/pair-sewing.js';
import { assemble } from './map-land.js';
import { paintStrand } from './map-paint.js';

const THICK = 0.032;
const RISE = 0.075;
const TAIL = 22;
const SIDES = 6;
const LONG = 1.12;
const GONE = 0.0001;
const TAU = Math.PI * 2;
const mix = (from, to, t) => from + (to - from) * t;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);

function createNeedle(kit) {
  const eye = new THREE.TorusGeometry(0.046, 0.017, 10, 24).scale(0.8, 2.1, 1);
  const body = turned([[0.0005, 0], [0.013, 0.12], [0.026, 0.4], [0.032, 0.78], [0.028, 0.95], [0.016, 1.01]], 16, true);
  const holder = new THREE.Object3D();
  const mesh = new THREE.Mesh(joined([[body], [eye, [0, LONG - 0.02]]]), kit.gold);
  mesh.castShadow = true;
  holder.add(mesh);
  return holder;
}

function createSpool(strand) {
  const wound = new THREE.CylinderGeometry(0.29, 0.29, 0.5, 28, 1, true);
  const map = strand.clone();
  map.repeat.set(1, 9);
  map.rotation = Math.PI / 2;
  map.needsUpdate = true;
  const root = new THREE.Group();
  const wood = new THREE.Mesh(assemble([
    [new THREE.CylinderGeometry(0.4, 0.42, 0.1, 30), '#e2a06a', [0, 0.05, 0]],
    [new THREE.CylinderGeometry(0.42, 0.4, 0.1, 30), '#e2a06a', [0, 0.65, 0]],
    [new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), '#a86c38', [0, 0.71, 0]],
  ]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const coil = new THREE.Mesh(wound, new THREE.MeshLambertMaterial({ map }));
  coil.position.y = 0.35;
  root.add(wood, coil);
  root.traverse((child) => {
    child.castShadow = true;
    child.receiveShadow = true;
  });
  return root;
}

function paintPucker() {
  const [canvas, context] = board(192, 256, '#ffffff');
  const [middle, holes] = [96, [66, 190]];
  const shade = context.createRadialGradient(middle, 128, 10, middle, 128, 92);
  shade.addColorStop(0, 'rgba(220, 158, 176, .4)');
  shade.addColorStop(0.55, 'rgba(234, 186, 200, .2)');
  shade.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 192, 256);
  context.lineCap = 'round';
  holes.forEach((y, side) => {
    for (let i = 0; i < 13; i += 1) {
      const turn = (i / 13) * TAU + 0.2 + side;
      const long = 26 + ((i * 37) % 23) * (Math.abs(Math.cos(turn)) * 0.9 + 0.35);
      const [x, end] = [middle + Math.cos(turn) * long, y + Math.sin(turn) * long * 0.8];
      const line = context.createLinearGradient(middle, y, x, end);
      line.addColorStop(0, 'rgba(150, 72, 104, .62)');
      line.addColorStop(1, 'rgba(196, 122, 150, 0)');
      context.strokeStyle = line;
      context.lineWidth = 5 - (i % 3);
      context.beginPath();
      context.moveTo(middle + Math.cos(turn) * 9, y + Math.sin(turn) * 7);
      context.quadraticCurveTo(middle + Math.cos(turn + 0.22) * long * 0.6, y + Math.sin(turn + 0.22) * long * 0.5, x, end);
      context.stroke();
    }
    const hole = context.createRadialGradient(middle, y, 2, middle, y, 15);
    hole.addColorStop(0, 'rgba(92, 28, 58, .95)');
    hole.addColorStop(0.6, 'rgba(120, 48, 80, .8)');
    hole.addColorStop(1, 'rgba(160, 90, 120, 0)');
    context.fillStyle = hole;
    context.beginPath();
    context.ellipse(middle, y, 15, 12, 0, 0, TAU);
    context.fill();
  });
  return canvas;
}

function paintBulge() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  [[50, 46, 48, '255, 255, 255', 0.72], [82, 84, 46, '112, 40, 78', 0.42]].forEach(([x, y, reach, tone, level]) => {
    const glow = context.createRadialGradient(x, y, 2, x, y, reach);
    glow.addColorStop(0, `rgba(${tone}, ${level})`);
    glow.addColorStop(1, `rgba(${tone}, 0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, 128, 128);
  });
  return canvas;
}

export function createThread(kit, plan) {
  const root = new THREE.Group();
  const strand = kit.toTexture(paintStrand());
  strand.wrapS = THREE.RepeatWrapping;
  strand.wrapT = THREE.RepeatWrapping;
  const twisted = strand.clone();
  twisted.repeat.set(3, 1);
  twisted.needsUpdate = true;

  const loop = cord([[0, -0.03, -0.5], [0, RISE * 0.55, -0.42], [0, RISE * 0.9, -0.22], [0, RISE, 0], [0, RISE * 0.9, 0.22], [0, RISE * 0.55, 0.42], [0, -0.03, 0.5]], THICK, { segments: 16, sides: SIDES });
  const sewn = new THREE.InstancedMesh(loop, new THREE.MeshLambertMaterial({ map: twisted }), plan.stitches.length);
  sewn.castShadow = true;
  sewn.frustumCulled = false;
  root.add(sewn);

  const dash = new THREE.PlaneGeometry(0.055, 1, 1, 1).rotateX(-Math.PI / 2);
  const ahead = plan.stitches.filter(({ leg }) => leg < plan.legs - 1 || plan.legs === 1);
  const drawn = new THREE.InstancedMesh(dash, new THREE.MeshBasicMaterial({ color: '#e58fb1', depthTest: false, depthWrite: false }), Math.max(1, ahead.length));
  drawn.count = ahead.length;
  drawn.renderOrder = -10;
  drawn.frustumCulled = false;
  root.add(drawn);

  const place = new THREE.Object3D();
  place.rotation.order = 'YXZ';
  const lay = ({ from, to }, lift) => {
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const long = Math.hypot(dx, dy, dz);
    place.position.set((from.x + to.x) / 2, (from.y + to.y) / 2 + lift, (from.z + to.z) / 2);
    place.rotation.set(-Math.asin(dy / long), Math.atan2(dx, dz), 0);
    return long;
  };
  ahead.forEach((stitch, i) => {
    place.scale.set(1, 1, lay({ from: { ...stitch.from, y: plan.landAt(stitch.from.x) }, to: { ...stitch.to, y: plan.landAt(stitch.to.x) } }, 0.004) * 0.66);
    place.updateMatrix();
    drawn.setMatrixAt(i, place.matrix);
  });

  const total = plan.stitches.length;
  const flat = (wide, long) => new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2);
  const puckers = new THREE.InstancedMesh(flat(0.27, 0.36), new THREE.MeshBasicMaterial({
    map: kit.toTexture(paintPucker()), blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), total);
  const bulges = new THREE.InstancedMesh(flat(0.2, 0.24), new THREE.MeshBasicMaterial({
    map: kit.toTexture(paintBulge()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }), TURN);
  [puckers, bulges].forEach((mesh, i) => {
    mesh.frustumCulled = false;
    mesh.renderOrder = 1 + i;
    root.add(mesh);
  });
  const gaps = Array.from({ length: total }, (_, i) => {
    const { x, y, z, turn } = plan.seamAt(i);
    return { x, y: y + 0.006, z, turn };
  });

  const needle = createNeedle(kit);
  needle.rotation.order = 'YXZ';
  root.add(needle);
  const spool = createSpool(strand);
  const [first] = plan.places;
  spool.position.set(first.x - 0.95, plan.landAt(first.x - 0.95), first.z - 0.3);
  root.add(spool);

  const tail = new THREE.BufferGeometry();
  const [spots, shades, bends, tubes] = [new Float32Array((TAIL + 1) * (SIDES + 1) * 3), new Float32Array((TAIL + 1) * (SIDES + 1) * 3), [], []];
  for (let i = 0; i <= TAIL; i += 1) {
    for (let k = 0; k <= SIDES; k += 1) {
      bends.push((i / TAIL) * 5, k / SIDES);
      if (i && k) {
        const d = i * (SIDES + 1) + k;
        const b = d - SIDES - 1;
        tubes.push(b - 1, d - 1, b, b, d - 1, d);
      }
    }
  }
  tail.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  tail.setAttribute('normal', new THREE.BufferAttribute(shades, 3));
  tail.setAttribute('uv', new THREE.Float32BufferAttribute(bends, 2));
  tail.setIndex(tubes);
  const loose = new THREE.Mesh(tail, new THREE.MeshLambertMaterial({ map: strand, side: THREE.DoubleSide }));
  loose.castShadow = true;
  loose.frustumCulled = false;
  root.add(loose);

  const [from, to, one, two, now, way, side, up] = Array.from({ length: 8 }, () => new THREE.Vector3());
  function drape() {
    for (let i = 0; i <= TAIL; i += 1) {
      const t = i / TAIL;
      const left = 1 - t;
      now.set(0, 0, 0).addScaledVector(from, left ** 3).addScaledVector(one, 3 * left * left * t).addScaledVector(two, 3 * left * t * t).addScaledVector(to, t ** 3);
      way.set(0, 0, 0).addScaledVector(from, -left * left).addScaledVector(one, left * left - 2 * left * t).addScaledVector(two, 2 * left * t - t * t).addScaledVector(to, t * t).normalize();
      side.set(way.z, 0, -way.x);
      if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(way, side);
      for (let k = 0; k <= SIDES; k += 1) {
        const turn = (k / SIDES) * Math.PI * 2;
        const [a, b] = [Math.cos(turn), Math.sin(turn)];
        const at = (i * (SIDES + 1) + k) * 3;
        for (let axis = 0; axis < 3; axis += 1) {
          const out = side.getComponent(axis) * a + up.getComponent(axis) * b;
          shades[at + axis] = out;
          spots[at + axis] = now.getComponent(axis) + out * THICK * 0.86;
        }
      }
    }
    tail.attributes.position.needsUpdate = true;
    tail.attributes.normal.needsUpdate = true;
  }

  const dress = (mesh, i, wide, tall = 1, long = wide) => {
    place.scale.set(Math.max(GONE, wide), Math.max(GONE, tall), Math.max(GONE, long));
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
  };
  let shown;

  function stitchUp(own, loopAt) {
    const near = [own.base - TURN - 1, own.base + TURN + 1];
    const [low, high] = shown === undefined ? [0, total - 1] : [Math.max(0, Math.min(near[0], shown - TURN - 1)), Math.min(total - 1, Math.max(near[1], shown + TURN + 1))];
    shown = own.base;
    for (let i = low; i <= high; i += 1) {
      const { from: start, to: end } = plan.stitches[i];
      const isWhole = own.drawn >= i + 1 - HOLE - 1e-4;
      const long = lay({ from: start, to: isWhole ? end : plan.seamAt(Math.max(i + HOLE, own.drawn)) }, 0);
      const isOut = own.drawn > i + HOLE + 0.01 && long > 0.004;
      dress(sewn, i, isOut ? 1 : 0, isOut ? loopAt(i) * Math.min(1, long * 5) : 0, isOut ? long : 0);
      const { x, y, z, turn } = gaps[i];
      const pierced = smooth(clamp((own.pierced - i + HOLE) / (HOLE * 2)));
      const pinch = 1 + 0.32 * Math.max(0, loopAt(i) - 1) / 0.95 * Number(own.drawn > i);
      place.position.set(x, y, z);
      place.rotation.set(0, turn, 0);
      dress(puckers, i, pierced * pinch, 1, pierced);
    }
    for (let k = 0; k < TURN; k += 1) {
      const gap = gaps[own.base + k];
      const level = gap ? smooth(clamp((own.pierced - own.base - k + HOLE) / HOLE)) * (1 - smooth(clamp((own.back - 0.03 - k * 0.03) / 0.14))) : 0;
      if (gap) {
        place.position.set(gap.x, gap.y + 0.004, gap.z);
        place.rotation.set(0, gap.turn, 0);
      }
      dress(bulges, k, level);
    }
    [sewn, puckers, bulges].forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
  }

  return {
    root,

    move({ progress, hold, time }) {
      const { free } = hold;
      const own = { ...hold.seam };
      const steady = clamp(own.spot - 0.6, 0, total - HOLE);
      own.drawn = mix(own.drawn, steady, free);
      own.pierced = mix(own.pierced, steady, free);
      stitchUp(own, (i) => mix(loopOf(hold.seam, i), 1, free));
      loose.visible = progress < plan.legs - 0.004;
      needle.position.set(hold.x, hold.y, hold.z);
      needle.rotation.set(hold.lean - Math.PI, hold.turn, 0);
      needle.updateMatrixWorld(true);
      to.set(0, LONG, 0).applyMatrix4(needle.matrixWorld);
      if (own.drawn > HOLE) {
        const { x, y, z } = plan.seamAt(own.drawn);
        const part = own.drawn - Math.floor(own.drawn);
        const isUnder = part < HOLE || part > 1 - HOLE;
        from.set(x, y + (isUnder ? -0.02 : 0.02), z);
      } else from.set(spool.position.x + 0.27, spool.position.y + 0.42, spool.position.z + 0.12);
      const gap = from.distanceTo(to);
      const slack = hold.slack * gap;
      const floor = from.y + 0.05;
      const sway = Math.sin(time * 2.1) * 0.05 * slack;
      one.copy(from).lerp(to, 0.3);
      two.copy(from).lerp(to, 0.68);
      one.y = Math.max(floor, one.y - slack * 0.34);
      two.y = Math.max(floor, two.y - slack * 0.46);
      one.x += sway;
      two.z += sway;
      one.y = mix(one.y, from.y + (to.y - from.y) * 0.04 + 0.03, hold.level);
      two.y = mix(two.y, from.y * 0.7 + to.y * 0.3, hold.level);
      drape();
    },
  };
}
