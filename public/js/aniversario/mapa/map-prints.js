import * as THREE from '../../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from '../acceso/heart-lock.js';
import { EDGE, loadPicture, printRatio } from '../comun/photos.js';
import { joined, rounded, slab, turned } from '../lobby/lobby-kit.js';
import { LETTER, paintGarland, paintLeaf, paintPlace } from './map-paint.js';

const TALL = 2.5;
const WIDE = 3.1;
export const LOOSE = 1.02;
const LEAN = 0.17;
export const RISEN = Math.PI / 2 - LEAN;
const LEAF = { width: 720, height: 900 };
const TAPES = ['#ffd36b', '#8fdccb', '#ff9fc9', '#b9a7ff', '#ffb08a'];
const LAYER = 0.036;
export const BEHIND = 0.84;
export const GARLAND = { back: 1.9, half: 2.15 };
const FANNED = [[0, 0, 0, 1], [1.12, -0.36, -0.13, 0.72], [-1.14, -0.42, 0.14, 0.7]];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;

export function sizeOf(photo, most = TALL, wide = WIDE) {
  const ratio = printRatio(photo);
  const tall = Math.min(most, wide / ratio);
  return [tall * ratio, tall];
}

export const raiseOf = (progress, i, k, whole = 0) => smooth(clamp((1 - smooth(clamp((Math.abs(progress - i) - 0.1) / 0.46))) * (1 - whole) * 1.3 - k * 0.15));

export function fanOf({ photos }) {
  const list = photos.length ? photos.slice(0, FANNED.length) : [undefined];
  return list.map((photo, k) => {
    const [aside, back, turn, scale] = FANNED[k];
    const size = photo ? sizeOf(photo, TALL * scale, WIDE * scale) : sizeOf(LEAF, TALL * 0.82);
    const half = k ? sizeOf(list[0])[0] / 2 : 0;
    return { photo, size, turn, x: Math.sign(aside) * (half * 0.62 + Math.abs(aside) * 0.6), z: back - BEHIND, rise: 0.022 + (list.length - 1 - k) * LAYER };
  });
}

export function createPrints(kit, plan, stops, { sharp }) {
  const root = new THREE.Group();
  const paper = new THREE.MeshLambertMaterial({ color: '#fffaf5', emissive: '#ffffff', emissiveIntensity: 0.06 });
  const shapes = new Map();
  const cardOf = (wide, tall) => {
    const name = `${wide.toFixed(3)} ${tall.toFixed(3)}`;
    if (!shapes.has(name)) shapes.set(name, slab(rounded(wide, tall, 0.035), 0.022, 0.006, { segments: 2, curve: 4 }));
    return shapes.get(name);
  };
  const plane = new THREE.PlaneGeometry(1, 1);

  function createPrint(photo, [wide, tall], picture) {
    const holder = new THREE.Group();
    const hinge = new THREE.Group();
    holder.add(hinge);
    const card = new THREE.Mesh(cardOf(wide, tall), paper);
    card.position.y = tall / 2;
    card.castShadow = true;
    card.receiveShadow = true;
    hinge.add(card);
    const edge = tall * EDGE;
    const face = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: '#f3bdd2' }));
    face.scale.set(wide - edge * 2, tall - edge * 2, 1);
    face.position.set(0, tall / 2, 0.0185);
    hinge.add(face);
    root.add(holder);
    const own = { holder, hinge, card, face, photo, size: [wide, tall], level: 0, wanted: 0, picture };
    if (picture) {
      face.material.map = kit.toTexture(picture);
      face.material.color.set('#ffffff');
      own.level = 3;
    }
    return own;
  }

  const placeCard = (own, x, z, turn) => {
    own.holder.position.set(x, plan.landAt(x) + 0.02, z);
    own.holder.rotation.y = turn;
  };

  const sets = stops.map((stop, i) => {
    if (stop.kind !== 'moment') return undefined;
    const { x, z } = plan.places[i];
    return plan.fans[i].map(({ photo, size, turn, rise, ...spot }) => {
      const own = createPrint(photo, size, photo ? undefined : paintLeaf(stop.day, stop.loose, stop.isSealed));
      placeCard(own, x + spot.x, z + spot.z, turn);
      own.holder.rotation.order = 'ZYX';
      return Object.assign(own, { turn, rise, base: x });
    });
  });

  const slopeAt = (x, half) => (plan.landAt(x + half) - plan.landAt(x - half)) / (half * 2);
  const slopes = plan.places.map(({ x }) => slopeAt(x, 1.1));

  const lying = plan.prints.map(({ photo, x, z, lean, leg }) => {
    const size = sizeOf(photo, LOOSE, LOOSE * 1.2);
    const own = createPrint(photo, size);
    placeCard(own, x, z, lean);
    own.hinge.rotation.x = -Math.PI / 2;
    own.hinge.position.z = size[1] / 2;
    own.holder.position.y += 0.012;
    own.holder.rotation.order = 'ZYX';
    own.holder.rotation.z = Math.atan(slopeAt(x, size[0] * 0.42));
    own.leg = leg;
    own.card.castShadow = false;
    return own;
  });

  if (lying.length) {
    const strip = new THREE.Shape();
    const teeth = Array.from({ length: 7 }, (_, k) => [k % 2 ? 0.012 : 0, (k / 6 - 0.5) * 0.1]);
    [...teeth.map(([x, y]) => [0.16 + x, y]), ...teeth.toReversed().map(([x, y]) => [-0.16 - x, y])].forEach(([x, y], k) => strip[k ? 'lineTo' : 'moveTo'](x, y));
    const tape = new THREE.InstancedMesh(new THREE.ShapeGeometry(strip).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.86 }), lying.length);
    const seat = new THREE.Object3D();
    lying.forEach(({ holder, size }, k) => {
      const lean = holder.rotation.y;
      const [aside, back] = [((k * 0.37) % 1 - 0.5) * size[0] * 0.3, -size[1] / 2 + 0.01];
      seat.position.set(holder.position.x + Math.cos(lean) * aside + Math.sin(lean) * back, holder.position.y + 0.034 + Math.tan(holder.rotation.z) * (Math.cos(lean) * aside + Math.sin(lean) * back), holder.position.z - Math.sin(lean) * aside + Math.cos(lean) * back);
      seat.rotation.set(0, lean + ((k * 0.61) % 1 - 0.5) * 0.5, holder.rotation.z, 'ZYX');
      seat.updateMatrix();
      tape.setMatrixAt(k, seat.matrix);
      tape.setColorAt(k, new THREE.Color(TAPES[k % TAPES.length]));
    });
    tape.receiveShadow = true;
    tape.frustumCulled = false;
    root.add(tape);
  }

  stops.forEach((stop, i) => {
    if (stop.kind !== 'moment' || !stop.place) return;
    const { x, z } = plan.labels[i];
    const strip = new THREE.PlaneGeometry(1, 1, 16, 1);
    const spot = strip.attributes.position;
    for (let k = 0; k < spot.count; k += 1) spot.setZ(k, plan.landAt(x + spot.getX(k) * 3.4) - plan.landAt(x));
    const label = new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ map: kit.toTexture(paintPlace(stop.place)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    label.rotation.x = -Math.PI / 2;
    label.scale.set(3.4, 0.86, 1);
    label.position.set(x, plan.landAt(x) + 0.05, z);
    label.renderOrder = 2;
    root.add(label);
  });

  const spots = plan.pins;
  const needle = joined([
    [new THREE.CylinderGeometry(0.014, 0.003, 0.4, 10), [0, 0.2]],
    [turned([[0, 0], [0.022, 0], [0.03, 0.014], [0.042, 0.03], [0.036, 0.046], [0, 0.05]], 14, true), [0, 0.3]],
  ]);
  const needles = new THREE.InstancedMesh(needle, kit.gold.clone(), spots.length);
  needles.castShadow = true;
  needles.frustumCulled = false;
  const lacquer = createLacquer(kit.heartMap);
  lacquer.vertexShader = lacquer.vertexShader
    .replace('vNow = normalMatrix * normal;', 'vNow = normalMatrix * mat3(instanceMatrix) * normal;')
    .replace('modelViewMatrix * vec4(position, 1.0)', 'modelViewMatrix * instanceMatrix * vec4(position, 1.0)');
  const hearts = new THREE.InstancedMesh(heartModel().small, lacquer, spots.length);
  hearts.castShadow = true;
  hearts.frustumCulled = false;
  root.add(needles, hearts);
  const pin = new THREE.Object3D();
  const charm = new THREE.Object3D();
  pin.rotation.order = 'YXZ';

  const garlands = stops.map((stop, i) => {
    if (stop.kind !== 'chapter') return undefined;
    const { x, z } = plan.places[i];
    const holder = new THREE.Group();
    const { half } = GARLAND;
    holder.position.set(x, 0, z - GARLAND.back);
    const isOver = plan.school?.at === i;
    const [high, drop] = isOver ? [2.92, 0.46] : [2.35, 0.62];
    const pole = joined([
      [new THREE.CylinderGeometry(0.045, 0.055, high, 12), [0, high / 2]],
      [new THREE.SphereGeometry(0.085, 14, 10), [0, high + 0.05]],
      [new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), [0, high - 0.03]],
      [turned([[0, 0], [0.17, 0], [0.18, 0.02], [0.15, 0.045], [0.08, 0.06], [0.06, 0.11], [0, 0.12]], 20, true), [0, 0]],
    ]);
    [-1, 1].forEach((side) => {
      const mesh = new THREE.Mesh(pole, kit.gold);
      mesh.position.set(side * half, plan.landAt(x + side * half), 0);
      mesh.castShadow = true;
      holder.add(mesh);
    });
    const letters = [...stop.name];
    const sag = (part) => high - 0.06 - drop * (1 - (part * 2 - 1) ** 2);
    const wide = Math.min(0.42, (half * 2 - 0.5) / letters.length);
    const tall = (wide * LETTER[1]) / LETTER[0];
    const map = kit.toTexture(paintGarland(stop.name));
    const material = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, alphaToCoverage: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16 });
    const flags = letters.map((letter, k) => {
      if (letter === ' ') return undefined;
      const part = 0.5 + ((k - (letters.length - 1) / 2) * wide * 1.03) / (half * 2);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall).translate(0, -tall / 2, 0), material);
      const { uv } = flag.geometry.attributes;
      for (let n = 0; n < uv.count; n += 1) uv.setX(n, (k + uv.getX(n)) / letters.length);
      flag.position.set((part * 2 - 1) * half, sag(part) + 0.01, 0.012);
      flag.rotation.z = Math.atan2(sag(part + 0.01) - sag(part - 0.01), 0.04 * half);
      flag.castShadow = true;
      holder.add(flag);
      return flag;
    }).filter(Boolean);
    const line = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, k) => new THREE.Vector3(((k / 16) * 2 - 1) * half, sag(k / 16), 0)));
    holder.add(new THREE.Mesh(new THREE.TubeGeometry(line, 48, 0.014, 5), new THREE.MeshLambertMaterial({ color: '#d5156c' })));
    root.add(holder);
    return { holder, flags, lean: isOver ? 0.9 : 1.35 };
  });

  const { heart } = plan;
  const crown = kit.heart(1.9, 0.9);
  crown.position.set(heart.x, 0.2, heart.z);
  crown.scale.setScalar(0.001);
  crown.children[0].castShadow = true;
  root.add(crown);

  const waiting = [];
  function hang(more = true) {
    const next = waiting.shift();
    if (!next) return;
    const { own, level, picture } = next;
    if (own.level > level || own.wanted > level) return;
    const old = own.face.material.map;
    own.face.material.map = kit.toTexture(picture);
    own.face.material.color.set('#ffffff');
    own.face.material.needsUpdate = !old;
    old?.dispose();
    own.level = level;
    kit.renderer.initTexture(own.face.material.map);
    if (more && level === 1 && waiting[0]?.level === 1) hang(false);
  }
  function dress(own, level) {
    if (!own.photo || own.wanted >= level) return;
    own.wanted = level;
    const { small, medium, source } = own.photo;
    loadPicture([small, medium, source][level - 1]).then((picture) => waiting.push({ own, level, picture }), () => { own.wanted = own.level; });
  }
  function undress(own) {
    if (!own.photo || own.level < 2 || own.wanted !== own.level) return;
    own.wanted = 0;
    own.level = 0;
    dress(own, 1);
  }

  return {
    root,
    sets,
    lying,

    dress(progress, isWhole) {
      const now = Math.round(progress);
      sets.forEach((set, i) => {
        const far = Math.abs(i - progress);
        set?.forEach((own, k) => {
          if (far < 1.6 && !isWhole) dress(own, i === now && !k && sharp ? 3 : 2);
          else if (isWhole || far < 5) {
            if (far > 3) undress(own);
            dress(own, 1);
          } else undress(own);
        });
      });
      lying.forEach((own) => { if (isWhole || Math.abs(own.leg - progress) < 3.4) dress(own, 1); });
    },

    move({ progress, whole, time, still, speed, raised, camera, fog }) {
      hang();
      sets.forEach((set, i) => {
        if (!set) return;
        set.forEach((own, k) => {
          const mine = raiseOf(progress, i, k, whole);
          own.hinge.rotation.x = -Math.PI / 2 + mine * RISEN;
          const tilt = slopes[i];
          own.holder.rotation.set(0, own.turn * (0.4 + 0.6 * mine), Math.atan(tilt) * (1 - mine));
          own.holder.position.y = mix(plan.landAt(own.base) + tilt * (own.holder.position.x - own.base), plan.landAt(own.holder.position.x), mine) + own.rise;
          own.face.material.color.setScalar(own.level ? 0.93 + 0.07 * mine : 1);
          if (!own.level) own.face.material.color.set('#f3bdd2');
        });
      });
      spots.forEach(({ x, z, kind, at }, i) => {
        const reached = smooth(clamp((progress - at + 0.28) / 0.28));
        const standing = kind === 'moment' ? (1 - smooth(clamp((Math.abs(progress - at) - 0.1) / 0.4))) * (1 - whole) : 0;
        const hop = Math.sin(reached * Math.PI) * 0.5;
        const mist = clamp((fog.far - Math.hypot(x - camera.x, z - camera.z) - 5) / 4);
        const size = Math.max(0.0001, (0.74 + reached * (0.36 - standing * 0.5) + whole * 0.5) * mist);
        pin.position.set(x, plan.landAt(x) + hop, z);
        pin.rotation.set(0.12 - whole * 0.5, reached * Math.PI * 2, -0.1);
        pin.scale.setScalar(size);
        pin.updateMatrix();
        needles.setMatrixAt(i, pin.matrix);
        charm.position.set(0, 0.44, 0);
        const scale = 0.34 / 3.79;
        charm.scale.setScalar(scale);
        charm.updateMatrix();
        charm.matrix.premultiply(pin.matrix);
        hearts.setMatrixAt(i, charm.matrix);
      });
      needles.instanceMatrix.needsUpdate = true;
      hearts.instanceMatrix.needsUpdate = true;
      garlands.forEach((garland, i) => {
        if (!garland) return;
        const up = Math.max(whole, 1 - smooth(clamp((Math.abs(progress - i) - 0.3) / 0.6)));
        garland.holder.visible = up > 0.01;
        garland.holder.scale.set(1, Math.max(0.001, up), 1);
        garland.holder.rotation.x = -garland.lean * (1 - up);
        garland.flags.forEach((flag, k) => {
          flag.rotation.x = still ? 0 : Math.sin(time * 1.7 + k * 0.6) * 0.05 + clamp(speed, -1, 1) * 0.6 * Math.sin(k * 1.3 + 1);
        });
      });
      const risen = smooth(raised);
      crown.visible = raised > 0.01;
      crown.scale.setScalar(Math.max(0.001, risen));
      crown.position.y = plan.landAt(heart.x) + 0.3 + risen * 1.05 + (still ? 0 : Math.sin(time * 1.2) * 0.05);
      crown.rotation.y = still ? 0 : (1 - risen) * 5 + Math.sin(time * 0.6) * 0.3;
    },

    unseal(i) {
      const own = sets[i]?.[0];
      if (!own || own.photo) return;
      own.face.material.map.dispose();
      own.face.material.map = kit.toTexture(paintLeaf(stops[i].day, stops[i].loose));
    },

    faces: () => [...lying, ...sets.flat().filter(Boolean)].filter(({ photo }) => photo),
  };
}
