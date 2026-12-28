import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { tailored } from './pair-tailor.js';

const DOWN = new THREE.Vector3(0, -1, 0);
const ease = (t) => t * t * (3 - 2 * t);
const part = (value, from, until) => ease(Math.min(1, Math.max(0, (value - from) / (until - from))));
const [reach, knee, shin, ahead, aim] = Array.from({ length: 5 }, () => new THREE.Vector3());
const bend = new THREE.Quaternion();

export function createRig(ink) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const bones = [];
  const parts = [];

  const joint = (parent, [x, y, z] = [0, 0, 0]) => {
    const bone = new THREE.Bone();
    bone.rotation.order = 'YXZ';
    bone.position.set(x, y, z);
    parent.add(bone);
    bones.push(bone);
    return bone;
  };

  const dress = (bone, pieces, chain = []) => {
    parts.push({ bone, chain, shape: Array.isArray(pieces) ? tailored(pieces) : pieces });
    return bone;
  };

  function sew() {
    root.updateMatrixWorld(true);
    const many = parts.reduce((sum, { shape }) => sum + shape.attributes.position.count, 0);
    const all = { position: new Float32Array(many * 3), normal: new Float32Array(many * 3), color: new Float32Array(many * 3), weave: new Float32Array(many * 3) };
    const order = [];
    const owners = new Uint8Array(many * 4);
    const shares = new Uint8Array(many * 4);
    let from = 0;
    parts.forEach(({ bone, chain, shape }) => {
      const { count } = shape.attributes.position;
      const heights = Float32Array.from({ length: count }, (_, i) => shape.attributes.position.getY(i));
      shape.applyMatrix4(bone.matrixWorld);
      Object.entries(all).forEach(([name, list]) => list.set(shape.attributes[name].array, from * 3));
      const line = [bone, ...chain.map(([next]) => next)].map((own) => bones.indexOf(own));
      for (let i = 0; i < count; i += 1) {
        const at = (from + i) * 4;
        let left = 255;
        line.forEach((own, k) => {
          const passed = k < chain.length ? Math.round(left * part(heights[i], chain[k][1], chain[k][2])) : 0;
          owners[at + k] = own;
          shares[at + k] = left - passed;
          left = passed;
        });
      }
      shape.index.array.forEach((i) => order.push(from + i));
      from += count;
      shape.dispose();
    });
    const geometry = new THREE.BufferGeometry();
    Object.entries(all).forEach(([name, list]) => geometry.setAttribute(name, new THREE.BufferAttribute(list, 3)));
    geometry.setIndex(order);
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(owners, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(shares, 4, true));
    const skin = new THREE.SkinnedMesh(geometry, ink);
    Object.assign(skin, { castShadow: true, receiveShadow: true, frustumCulled: false });
    root.add(skin);
    skin.bind(new THREE.Skeleton(bones));
    skin.dispose = () => skin.skeleton.dispose();
    return skin;
  }

  return { root, joint, dress, sew };
}

function foldLimb(from, to, [upper, lower], most) {
  reach.copy(to).sub(from);
  const far = Math.max(0.001, reach.length());
  const stretch = Math.min(most, Math.max(1, far / (upper + lower)));
  const [a, b] = [upper * stretch, lower * stretch];
  const near = Math.min(far, (a + b) * 0.9999);
  const along = (a * a - b * b + near * near) / (2 * near);
  reach.divideScalar(far);
  return { near, along, aside: Math.sqrt(Math.max(0, a * a - along * along)), stretch };
}

export function standLeg({ thigh, shin: calf, foot, side }, long, target) {
  if (!calf) {
    reach.copy(target).sub(thigh.position);
    const far = Math.max(0.001, reach.length());
    thigh.quaternion.setFromUnitVectors(DOWN, reach.divideScalar(far));
    thigh.scale.y = Math.min(1.5, Math.max(0.3, far / long[0]));
    foot.position.copy(target);
    return;
  }
  const { along, aside, stretch } = foldLimb(thigh.position, target, long, 1.5);
  ahead.set(side * 0.25, 0, 1).addScaledVector(reach, -(side * 0.25 * reach.x + reach.z)).normalize();
  knee.copy(thigh.position).addScaledVector(reach, along).addScaledVector(ahead, aside);
  thigh.quaternion.setFromUnitVectors(DOWN, shin.copy(knee).sub(thigh.position).normalize());
  thigh.scale.y = stretch;
  calf.position.copy(knee);
  calf.quaternion.setFromUnitVectors(DOWN, shin.copy(target).sub(knee).normalize());
  calf.scale.y = stretch;
  foot.position.copy(target);
}

const hinge = new THREE.Quaternion();
const turnBy = (angle, out, side) => hinge.setFromAxisAngle(aim.set(Math.cos(out), 0, Math.sin(out) * side), angle);

export function holdArm({ arm, elbow, side }, long, target, level, out = 0) {
  if (level <= 0) return;
  const { along, aside, stretch, near } = foldLimb(arm.position, target, long, 1.75);
  const lift = Math.atan2(aside, along);
  const fold = lift + Math.atan2(aside, near - along);
  bend.setFromUnitVectors(DOWN, reach).multiply(turnBy(lift, out, side));
  arm.quaternion.slerp(bend, level);
  elbow.quaternion.slerp(turnBy(-fold, out, side), level);
  arm.scale.y += (stretch - arm.scale.y) * level;
}

const [fore, side1, side2, middle] = Array.from({ length: 4 }, () => new THREE.Vector3());
const [frame, back] = [new THREE.Matrix4(), new THREE.Matrix4()];
const grown = new THREE.Vector3();

export function graspTurn(turn, { side }, from, to, along, inner) {
  fore.copy(to).sub(from).normalize();
  fore.addScaledVector(inner, 1.1 * Math.abs(fore.dot(along)) ** 3.4);
  fore.addScaledVector(along, -fore.dot(along)).normalize();
  side1.copy(fore).negate();
  side2.crossVectors(side1, along);
  turn.setFromRotationMatrix(frame.makeBasis(side2, side1, along));
  return middle.set(-side * 0.012, -0.03, 0.001).applyQuaternion(turn);
}

export function setHand({ side, arm, elbow, wrist, knuckle, tips, thumb }, size, flop, grip, level, curl) {
  arm.updateMatrixWorld(true);
  const { elements } = elbow.matrixWorld;
  side1.set(elements[4], elements[5], elements[6]).normalize();
  fore.set(elements[8], elements[9], elements[10]);
  fore.addScaledVector(side1, -fore.dot(side1)).normalize();
  side2.crossVectors(side1, fore);
  bend.setFromRotationMatrix(frame.makeBasis(side2, side1, fore)).multiply(hinge.setFromEuler(flop));
  if (level > 0) bend.slerp(grip, level);
  middle.setFromMatrixPosition(wrist.matrixWorld);
  frame.compose(middle, bend, grown.setScalar(size));
  wrist.matrixAutoUpdate = false;
  wrist.matrix.multiplyMatrices(back.copy(elbow.matrixWorld).invert(), frame);
  knuckle.rotation.z = -side * curl * 1.28;
  knuckle.scale.y = 1 + level * 0.6;
  tips.rotation.z = -side * curl * 1.42;
  thumb.rotation.set(0, -side * curl * 0.74, 0);
}
