import * as THREE from '../../../assets/librerias/three.module.min.js';
import { cord, joined, turned } from '../lobby/lobby-kit.js';
import { assemble } from './map-land.js';
import { paintStrand } from './map-paint.js';

const THICK = 0.032;
const RISE = 0.075;
const TAIL = 22;
const SIDES = 6;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);

const LONG = 1.12;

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

export function createThread(kit, plan) {
  const root = new THREE.Group();
  const strand = kit.toTexture(paintStrand());
  strand.wrapS = THREE.RepeatWrapping;
  strand.wrapT = THREE.RepeatWrapping;
  const twisted = strand.clone();
  twisted.repeat.set(3, 1);
  twisted.needsUpdate = true;

  const loop = cord([[0, -0.03, -0.5], [0, RISE * 0.75, -0.36], [0, RISE, 0], [0, RISE * 0.75, 0.36], [0, -0.03, 0.5]], THICK, { segments: 10, sides: SIDES });
  const sewn = new THREE.InstancedMesh(loop, new THREE.MeshLambertMaterial({ map: twisted }), plan.stitches.length);
  sewn.castShadow = true;
  sewn.frustumCulled = false;
  root.add(sewn);

  const dash = new THREE.PlaneGeometry(0.055, 1, 1, 1).rotateX(-Math.PI / 2);
  const ahead = plan.stitches.filter(({ at }) => at < plan.legs - 1 || plan.legs === 1);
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

  let shown = -1;
  let dive = 0;

  return {
    root,

    move({ progress, travel, still, time }) {
      const { stitches } = plan;
      let many = 0;
      while (many < stitches.length && stitches[many].at <= progress + 1e-4) many += 1;
      if (many !== shown) {
        const start = shown < 0 ? 0 : Math.min(shown, many);
        const end = shown < 0 ? stitches.length : Math.max(shown, many);
        for (let i = start; i < end; i += 1) {
          const long = lay(stitches[i], 0);
          place.scale.set(1, 1, long);
          if (i >= many) place.scale.setScalar(0.0001);
          place.updateMatrix();
          sewn.setMatrixAt(i, place.matrix);
        }
        sewn.instanceMatrix.needsUpdate = true;
        shown = many;
      }
      const at = plan.pathAt(progress);
      const next = stitches[many];
      const last = stitches[many - 1];
      const since = last?.at ?? 0;
      const part = next ? clamp((progress - since) / (next.at - since)) : 1;
      dive = part;
      const rest = 1 - smooth(clamp(travel * 6));
      const sewing = Math.sin(dive * Math.PI * 2);
      const height = 0.2 + sewing * 0.2;
      const pitch = 1.22 + Math.cos(dive * Math.PI * 2) * 0.42;
      const float = still ? 0 : Math.sin(time * 1.5) * 0.012;
      const isDone = progress > plan.legs - 0.004;
      needle.visible = !isDone;
      loose.visible = !isDone;
      needle.position.set(at.x + Math.sin(at.turn) * 0.2 + rest * 0.3, at.y + height * (1 - rest) + rest * (0.3 + float), at.z + Math.cos(at.turn) * 0.2 + rest * 0.16);
      const lean = pitch * (1 - rest) + rest * 0.62;
      needle.rotation.set(lean - Math.PI, at.turn * (1 - rest) + rest * 0.7, 0);
      needle.updateMatrixWorld(true);
      to.set(0, LONG, 0).applyMatrix4(needle.matrixWorld);
      if (last) from.set(last.to.x, last.to.y, last.to.z);
      else from.set(spool.position.x + 0.27, spool.position.y + 0.42, spool.position.z + 0.12);
      const gap = from.distanceTo(to);
      one.copy(from).lerp(to, 0.25);
      one.y += last ? 0.22 + gap * 0.16 : -0.16;
      two.copy(from).lerp(to, 0.7);
      two.y += 0.16 + gap * 0.24;
      drape();
      return many;
    },
  };
}
