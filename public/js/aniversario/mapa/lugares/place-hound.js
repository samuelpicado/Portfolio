import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { houndCoat } from './place-hound-coat.js';
import { JOINTS, NAMES } from './place-hound-sculpt.js';
import { clamp, mix, smooth, span } from './place-kit.js';

const at = (name) => new THREE.Vector3(...JOINTS[name][1]);
const wayOf = (from, to) => to.clone().sub(from);
const LEGS = ['L', 'R'].flatMap((name) => {
  const way = name === 'L' ? 1 : -1;
  return [
    { isFront: true, way, chain: [`arm${name}`, `fore${name}`, `paw${name}`], holder: 'chest', bend: -1, beat: way > 0 ? 0 : 0.5 },
    { isFront: false, way, chain: [`thigh${name}`, `shin${name}`, `hock${name}`, `foot${name}`], holder: 'hips', bend: 1, beat: way > 0 ? 0.47 : 0.97 },
  ];
}).map((leg) => {
  const spots = leg.chain.map(at);
  const ways = spots.slice(1).map((spot, i) => wayOf(spots[i], spot));
  return { ...leg, offset: wayOf(at(leg.holder), spots[0]), ways, turns: ways.map((own) => own.clone().normalize()), longs: ways.map((own) => own.length()), home: spots.at(-1) };
});
const [SIT, STRIDE, TAU] = [0.8, 0.066, Math.PI * 2];
const [reach, joint, aside, target, aim, lift] = Array.from({ length: 6 }, () => new THREE.Vector3());
const [upper, lower, ankle, flat] = Array.from({ length: 4 }, () => new THREE.Quaternion());
const [frame, held] = [new THREE.Matrix4(), new THREE.Matrix4()];
const ACROSS = new THREE.Vector3(1, 0, 0);
const LIDS = [['lidL', 1], ['lidR', -1]].map(([name, way]) => [name, new THREE.Vector3(0.784, 0, way * -0.62)]);
const pulse = (time, every, last, from = 0) => {
  const t = (time + from) % every;
  return t < last ? Math.sin((t / last) * Math.PI) : 0;
};

export function createHound(own, { size = 1 } = {}) {
  const geometry = new THREE.BufferGeometry();
  const packed = (list) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(list, 4), 3, 0, true);
  geometry.setAttribute('position', new THREE.BufferAttribute(own.position, 3));
  geometry.setAttribute('normal', packed(own.normal));
  geometry.setAttribute('color', packed(own.color));
  geometry.setAttribute('fur', new THREE.BufferAttribute(own.fur, 4));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(own.skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(own.skinWeight, 4, true));
  geometry.setIndex(new THREE.BufferAttribute(own.index, 1));
  if (own.ranges) {
    geometry.setDrawRange(...own.ranges[0]);
    geometry.userData.ranges = own.ranges;
  }

  const root = new THREE.Group();
  const bones = {};
  NAMES.forEach((name) => {
    const [parent, spot] = JOINTS[name];
    const bone = new THREE.Bone();
    bone.position.set(...(own.spots[name] ?? spot));
    if (parent) bone.position.sub(at(parent));
    (parent ? bones[parent] : root).add(bone);
    bones[name] = bone;
  });
  const skin = new THREE.SkinnedMesh(geometry, houndCoat());
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 0.5);
  root.add(skin);
  root.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(Object.values(bones)));
  skin.dispose = () => skin.skeleton.dispose();
  root.scale.setScalar(size);
  root.rotation.order = 'YXZ';
  bones.head.position.multiplyScalar(0.84);
  bones.head.scale.setScalar(0.93);
  const [hipsAt, chestAt] = [at('hips'), at('chest').sub(at('hips'))];

  function stand({ chain, offset, ways, turns, longs, holder, way, bend }, foot, tilt, pitch) {
    const parts = chain.map((name) => bones[name]);
    bones.hips.updateMatrix();
    bones.chest.updateMatrix();
    held.copy(bones.hips.matrix);
    if (holder === 'chest') held.multiply(frame.copy(bones.chest.matrix));
    parts[0].position.copy(offset).applyMatrix4(held);
    aim.copy(foot);
    if (ways.length === 3) {
      ankle.setFromAxisAngle(ACROSS, tilt);
      aim.sub(lift.copy(ways[2]).applyQuaternion(ankle));
    }
    reach.copy(aim).sub(parts[0].position);
    const [a, b] = longs;
    const far = clamp(reach.length(), Math.abs(a - b) + 0.002, (a + b) * 0.9995);
    reach.normalize();
    const along = (a * a - b * b + far * far) / (2 * far);
    const out = Math.sqrt(Math.max(0, a * a - along * along));
    aside.set(way * (bend > 0 ? 0.3 : 0.12), 0, bend);
    aside.addScaledVector(reach, -aside.dot(reach)).normalize();
    joint.copy(reach).multiplyScalar(along).addScaledVector(aside, out);
    upper.setFromUnitVectors(turns[0], lift.copy(joint).normalize());
    lower.setFromUnitVectors(turns[1], lift.copy(reach).multiplyScalar(far).sub(joint).normalize());
    parts[0].quaternion.copy(upper);
    parts[1].quaternion.copy(upper).invert().multiply(lower);
    flat.setFromAxisAngle(ACROSS, pitch);
    if (ways.length === 3) {
      parts[2].quaternion.copy(lower).invert().multiply(ankle);
      parts[3].quaternion.copy(ankle).invert().multiply(flat);
    } else parts[2].quaternion.copy(lower).invert().multiply(flat);
  }

  function perch(ground, x, z, facing) {
    const [across, ahead] = [Math.cos(facing) * size, Math.sin(facing) * size];
    const [a, b, c, d] = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([side, front]) => ground(x + across * side * 0.042 + ahead * front * 0.082, z + across * front * 0.082 - ahead * side * 0.042));
    root.position.set(x, (a + b + c + d) / 4, z);
    root.rotation.set(-Math.atan2((a + b - c - d) / 2, 0.164 * size), facing, Math.atan2((a + c - b - d) / 2, 0.084 * size));
  }

  const last = { hop: 0, x: 0, z: 0 };
  let [turn, drift, dent, pace] = [0, 0, 0, 0];

  return { root, perch, pose({ run = 0, wag = 0.5, look = 0, nod = 0, sit = 0, pant = 0, sniff = 0, time = 0, ...own }) {
    const { hips, chest, neck, head, jaw, tongue, lick, earL, earR, bell } = bones;
    const hop = (own.hop ?? 0) / size;
    const { x, z } = root.position;
    const seconds = clamp(time - (last.time ?? time), 0, 0.1);
    const moved = last.time === undefined ? 0 : Math.hypot(x - last.x, z - last.z) / size;
    if (seconds && moved < 0.4) pace += (moved / seconds - pace) * (1 - Math.exp(-seconds * 12));
    const fast = smooth(clamp((pace - 0.5) / 0.9));
    const stance = mix(0.42, 0.28, fast);
    if (moved < 0.4) turn += (moved * stance) / (STRIDE * 2 * Math.max(run, 0.3));
    const climb = seconds ? (hop - last.hop) / seconds : 0;
    if (hop < 0.02 && climb < -0.2) dent = Math.max(dent, clamp(climb * -0.7));
    dent *= Math.exp(-seconds * 9);
    drift += (clamp(climb * 0.8, -1, 1) - drift) * (1 - Math.exp(-seconds * 15));
    Object.assign(last, { time, hop, x, z });
    const beat = turn * TAU;
    const glad = smooth(clamp((wag - 0.3) / 0.6));
    const swish = Math.sin(time * (9 + glad * 6)) * wag;
    const air = clamp(hop / 0.05);
    const calm = (1 - run) * (1 - air);
    const breath = Math.sin(time * (pant > 0.5 ? 9 : 2.6)) * (0.008 + pant * 0.006);
    const down = smooth(clamp(sit));
    const low = sniff * (1 - down) * calm;

    hips.position.copy(hipsAt);
    hips.position.y += hop + (0.5 - Math.cos(beat * 2 - stance * TAU) * 0.5) * mix(0.014, 0.026, fast) * run - 0.008 * run - low * 0.03 - down * 0.1242 - dent * 0.026 * (1 - down) + breath * 0.1;
    hips.position.z += down * 0.03;
    hips.rotation.set(Math.sin(beat * 2 + 0.6) * 0.05 * run - down * SIT + low * 0.2 - air * 0.16, swish * 0.07 * (1 - down * 0.6), swish * 0.05 + Math.sin(beat) * 0.05 * run);
    chest.position.copy(chestAt);
    chest.rotation.set(down * 0.36 - Math.sin(beat * 2 + 0.6) * 0.04 * run + low * 0.16, -swish * 0.05, -swish * 0.04 - Math.sin(beat) * 0.04 * run);
    chest.scale.set(1 + breath, 1 + breath * 0.7, 1);

    const lean = hips.rotation.x + chest.rotation.x;
    const tilted = calm * (pulse(time, 11.3, 2.4, 3) - pulse(time, 17.1, 2.1, 9)) * 0.3;
    neck.rotation.set(0.1 + nod * 0.35 - lean * 0.45 - down * 0.08 + low * 1.16 + run * 0.16, look * 0.4, 0);
    head.rotation.set(nod * 0.65 - 0.06 - lean * 0.55 + low * 0.12 - run * 0.1 + Math.sin(beat * 2) * 0.04 * run, look * 0.6, clamp(tilted, -0.3, 0.3) + Math.sin(time * 0.7) * 0.03);

    const licked = calm * pulse(time, 8.7, 0.62, 2) * (1 - low);
    const open = smooth(clamp((pant - 0.3) / 0.6));
    jaw.rotation.x = open * (0.3 + Math.sin(time * 13) * 0.05) + licked * 0.3 + low * Math.max(0, Math.sin(time * 9)) * 0.05;
    tongue.scale.set(1, 1, Math.max(0.12, open * 0.92, licked * 1.15));
    tongue.rotation.x = open * 0.12 - licked * 0.62;
    lick.rotation.x = open * 0.62 - licked * 1.5;
    const shut = Math.max(pulse(time, 3.7, 0.16), pulse(time, 5.9, 0.15, 1.3));
    const wide = 1.7 - 0.2 * glad - 0.1 * low + clamp(nod * -1) * 0.2;
    LIDS.forEach(([name, axis]) => bones[name].quaternion.setFromAxisAngle(axis, -mix(wide, 0.42, shut)));

    const flick = (from) => pulse(time, 4.3, 0.2, from) + pulse(time, 7.9, 0.16, from * 2);
    [[earL, 1, 0], [earR, -1, 2.1]].forEach(([ear, way, from]) => {
      const back = run * 0.42 + glad * 0.22 * calm + low * 0.2 + drift * 0.4;
      ear.rotation.set(-back - flick(from) * 0.34 + Math.sin(beat * 2 + from) * 0.1 * run, way * (back * 0.35), way * (-0.1 - back * 0.5 - Math.sin(time * 0.43 + from) * 0.06 - flick(from) * 0.16));
    });

    const high = Math.max(glad, run * 0.55) * (1 - low * 0.5);
    [[-0.74, 0.62], [0.12, 0.34], [0.22, 0.28], [0.3, 0.26], [0.36, 0.26], [0.36, 0.24]].forEach(([limp, proud], i) => {
      const bone = bones[`tail${i}`];
      const sway = Math.sin(time * (9 + glad * 6) - i * 0.44) * wag * (i ? 0.17 : 0.3);
      bone.rotation.set(mix(limp, proud, high) + (i ? 0 : down * 1.02) - Math.cos(beat * 2 - i * 0.5) * 0.05 * run - drift * 0.1, sway, 0);
    });
    bell.rotation.set(Math.sin(beat * 2 - 0.8) * 0.5 * run - drift * 0.7 - lean * 0.4 + Math.sin(time * 15) * 0.05 * glad, 0, Math.sin(beat - 0.5) * 0.3 * run + Math.sin(time * 14 - 0.7) * 0.14 * glad);

    LEGS.forEach((leg) => {
      const { isFront, way, home } = leg;
      const step = (((turn + leg.beat) % 1) + 1) % 1;
      const aloft = clamp((step - stance) / (1 - stance));
      const fly = Math.sin(aloft * Math.PI);
      const stride = aloft ? smooth(aloft) * 2 - 1 : 1 - (step / stance) * 2;
      target.copy(home);
      if (!isFront) target.add(lift.set(way * 0.012, 0.0012, 0.098).multiplyScalar(down));
      target.z += stride * STRIDE * run + (isFront ? 0.022 : -0.03) * air;
      target.y += fly * ((isFront ? 0.03 : 0.026) + fast * 0.012) * run + Math.max(0, hop - 0.018) + (isFront ? 0.022 : 0.017) * air;
      const push = isFront ? 0 : span(step, stance - 0.14, stance) * (1 - span(step, stance, stance + 0.22)) * 0.5 * run;
      target.y += Math.sin(push) * 0.028;
      const folded = fly * (isFront ? 1.15 : 0.5) * run + air * 0.6;
      stand(leg, target, isFront ? 0 : mix(0, -1.02, down) + push + fly * 0.35 * run + air * 0.5, isFront ? folded : folded + push);
    });
  } };
}
