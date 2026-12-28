import * as THREE from '../../../assets/librerias/three.module.min.js';
import { addRoom, clamp, createStudio, smooth } from '../carta/letter-envelope.js';
import { paintShade } from '../carta/letter-paint.js';
import { SHADOW } from '../comun/sharpness.js';
import { createKit } from '../lobby/lobby-kit.js';
import { DISTANCE, layOut } from '../lobby/lobby-plan.js';
import { createSparks } from '../lobby/lobby-sparks.js';
import { GRAIN } from './jar-rest.js';
import { ABOVE } from './jar-heap.js';
import { createHand } from './jar-hand.js';
import { createJar, FOOT, jarUnit, LID, MOST, TIP } from './jar-model.js';
import { SHEET } from './jar-paper.js';

const HAND_Z = 1.15;
const VEIL_Z = 0.98;
const STAND = FOOT + 0.087;
const mix = (from, to, part) => from + (to - from) * part;

function paintGleam() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  [[128, 128, 122, 0.5], [104, 150, 70, 0.55], [160, 104, 46, 0.6]].forEach(([x, y, size, alpha]) => {
    const light = context.createRadialGradient(x, y, 0, x, y, size);
    [[0, alpha], [0.5, alpha * 0.45], [1, 0]].forEach(([at, much]) => light.addColorStop(at, `rgba(255, 250, 246, ${much})`));
    context.fillStyle = light;
    context.fillRect(0, 0, 256, 256);
  });
  return canvas;
}

export async function createJarScene(canvas, breathe) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  const measured = { width: 0, height: 0, ratio: 0 };
  const fit = () => {
    const [width, height, ratio] = [canvas.clientWidth || 1, canvas.clientHeight || 1, Math.min(window.devicePixelRatio || 1, 2)];
    if (measured.width === width && measured.height === height && measured.ratio === ratio) return;
    Object.assign(measured, { width, height, ratio });
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  };
  fit();
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.5, 14);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const sun = addRoom(scene);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  sun.shadow.mapSize.setScalar(Math.min(2048, SHADOW));
  Object.assign(sun.shadow.camera, { left: -1.05, right: 1.05, top: 1.15, bottom: -1, near: 6, far: 14 });
  await breathe();
  const studio = createStudio(renderer);
  await breathe();
  const kit = createKit(renderer, studio, toTexture);

  const stage = new THREE.Group();
  scene.add(stage);
  const jar = createJar(kit);
  const { lid } = jar;
  stage.add(jar.root, lid);
  await breathe();

  const smudge = toTexture(paintShade());
  const flat = (material, order) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.renderOrder = order;
    return mesh;
  };
  const soft = (map = smudge) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const shade = flat(soft(), -4);
  jar.root.add(shade);
  shade.position.set(0.05, -0.12, -0.3);
  shade.scale.set(jar.size[0] * 2.05, jar.size[1] * 2.35, 1);
  const table = new THREE.Group();
  table.position.y = FOOT;
  table.rotation.x = -Math.PI / 2;
  stage.add(table);
  const gloom = new THREE.ShadowMaterial({ color: '#7d2a5c', transparent: true, depthWrite: false });
  gloom.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy * vec2(6.0, 3.4);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;')
      .replace('opacity * ( 1.0', 'opacity * (1.0 - smoothstep(0.42, 0.92, length(vSpot - vec2(0.16, 0.0)))) * ( 1.0');
  };
  const cast = flat(gloom, -3);
  cast.scale.set(6, 3.4, 1);
  cast.receiveShadow = true;
  const [under, beside] = [flat(soft(), -2), flat(soft(), -2)];
  const gleam = flat(soft(toTexture(paintGleam())), -1);
  gleam.position.set(0.2, 0.42, 0.002);
  gleam.rotation.z = -0.5;
  table.add(cast, under, beside, gleam);

  const veil = flat(new THREE.MeshBasicMaterial({ color: '#ffd9e9', transparent: true, depthWrite: false, depthTest: false }), 20);
  veil.position.z = VEIL_Z;
  scene.add(veil);
  const hand = createHand(kit);
  scene.add(hand.root);
  await breathe();
  const sparks = createSparks(kit, 34);
  sparks.mesh.renderOrder = 30;
  sparks.mesh.position.z = 0.7;
  scene.add(sparks.mesh);

  const view = { width: 1, height: 1, unit: 100 };
  const corkSpot = new THREE.Vector3();
  const sheet = { x: 0, y: 0, width: 1, height: 1 };
  const [goal, start] = [new THREE.Object3D(), new THREE.Object3D()];
  const [shut, one, two] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const upright = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const across = new THREE.Vector3(0.25, 0, 1).normalize();
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const inverse = new THREE.Matrix4();
  const [origin, way] = [new THREE.Vector3(), new THREE.Vector3()];
  const plane = new THREE.Plane();
  const spot = new THREE.Vector3();
  const toBowl = (vector) => [vector.x, vector.y, vector.z];

  function aim(x, y) {
    pointer.set((x / view.width) * 2 - 1, 1 - (y / view.height) * 2);
    ray.setFromCamera(pointer, camera);
  }
  function intoJar(object) {
    inverse.copy(object.matrixWorld).invert();
    origin.copy(ray.ray.origin).applyMatrix4(inverse);
    way.copy(ray.ray.direction).transformDirection(inverse);
  }
  function meetsTube(radius, low, high) {
    const a = way.x ** 2 + way.z ** 2;
    const b = origin.x * way.x + origin.z * way.z;
    const inside = b * b - a * (origin.x ** 2 + origin.z ** 2 - radius * radius);
    if (inside < 0) return undefined;
    const t = (-b - Math.sqrt(inside)) / a;
    const [x, y, z] = [origin.x + way.x * t, origin.y + way.y * t, origin.z + way.z * t];
    return y > low && y < high ? { t, y, angle: Math.atan2(x, z) } : undefined;
  }

  const placeSheet = (object) => {
    const near = (camera.position.z - HAND_Z) / camera.position.z;
    object.position.set(((sheet.x - view.width / 2) / view.unit) * near, ((view.height / 2 - sheet.y) / view.unit) * near, HAND_Z);
    object.scale.setScalar((sheet.width / SHEET.width / view.unit) * near);
  };

  return {
    view,
    jar,
    hand,
    sheet,
    kit,

    resize() {
      fit();
      Object.assign(view, { width: measured.width, height: measured.height });
      view.unit = jarUnit(view.width, view.height);
      camera.position.z = clamp((DISTANCE * layOut(view.width, view.height).size) / view.unit, 3.2, 7);
      camera.aspect = view.width / view.height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(view.height / view.unit / 2 / camera.position.z));
      camera.updateProjectionMatrix();
      const [wide, tall] = [view.width / view.unit, view.height / view.unit];
      veil.scale.set(wide * 1.2, tall * 1.2, 1);
      const isNarrow = wide < 2.1;
      corkSpot.set(isNarrow ? 0.4 : 0.7, STAND, isNarrow ? -0.52 : 0.2);
    },

    pose({
      time, lookX, lookY, lift, aside, fit, rooted, cork, tug, tugX, held, still, veiled, air, flip, from,
    }) {
      const seconds = still ? 0 : time / 1000;
      stage.position.set(aside / view.unit, lift / view.unit, 0);
      stage.scale.setScalar(fit);
      stage.rotation.set(TIP + lookY * 0.035 * rooted, lookX * 0.06 * rooted, 0);
      const { root } = jar;
      root.position.set(held.x, held.y + Math.max(0, Math.abs(Math.sin(held.roll)) * 0.34 - 0.004), 0);
      root.rotation.set(held.pitch, held.yaw + lookX * 0.2 * rooted, held.roll);
      root.scale.set(1 + held.squash * 0.02, 1 - held.squash * 0.026, 1 + held.squash * 0.02);
      jar.bow.rotation.z = held.sway;
      root.updateMatrix();

      const off = clamp(cork);
      shut.set(0, LID + tug, 0).applyMatrix4(root.matrix);
      one.set(0, LID + 0.44, 0).applyMatrix4(root.matrix);
      two.set(corkSpot.x * 1.02, LID + 0.34, corkSpot.z);
      const back = 1 - off;
      lid.position.set(0, 0, 0)
        .addScaledVector(shut, back ** 3).addScaledVector(one, 3 * back * back * off)
        .addScaledVector(two, 3 * back * off * off).addScaledVector(corkSpot, off ** 3);
      upright.identity();
      lid.quaternion.copy(root.quaternion).slerp(upright, smooth(off));
      roll.setFromAxisAngle(across, tugX * 0.16 * back - Math.sin(off * Math.PI) * 0.75 - Math.sin(clamp((off - 0.86) / 0.14) * Math.PI * 2) * 0.05);
      lid.quaternion.premultiply(roll);

      const rise = Math.max(0, held.y);
      cast.material.opacity = 0.24 * rooted * (1 - veiled);
      under.position.set(held.x + 0.05, 0.02, 0.001);
      under.scale.set(1.24 + rise * 0.8, 1.12 + rise * 0.8, 1);
      under.material.opacity = rooted * 0.92 * (1 - clamp(rise * 1.6) * 0.7);
      const high = clamp((lid.position.y - STAND) * 1.5);
      beside.position.set(lid.position.x + 0.03, -lid.position.z + 0.015, 0.0012);
      beside.scale.setScalar(0.8 + high * 0.6);
      beside.material.opacity = rooted * off * 0.9 * (1 - high);
      gleam.position.x = 0.2 + held.x;
      gleam.scale.set(0.74, 0.5, 1);
      gleam.material.opacity = rooted * 0.9 * (1 - clamp(rise * 2));
      shade.material.opacity = 0.62 * (1 - rooted);

      veil.visible = veiled > 0.002;
      veil.material.opacity = veiled * 0.84;
      hand.root.visible = Boolean(from);
      if (from) {
        stage.updateMatrixWorld(true);
        const [x, y, z, ...spin] = from;
        start.position.set(x, y, z);
        start.quaternion.set(...spin);
        start.scale.setScalar(GRAIN);
        start.updateMatrix();
        inverse.multiplyMatrices(jar.bowl.matrixWorld, start.matrix).decompose(start.position, start.quaternion, start.scale);
        placeSheet(goal);
        const part = smooth(clamp(air));
        const { root: leaf } = hand;
        leaf.position.lerpVectors(start.position, goal.position, part);
        leaf.position.y += Math.sin(part * Math.PI) * 0.1;
        leaf.position.z += Math.sin(part * Math.PI) * 0.12;
        goal.rotation.set(lookY * 0.1 + Math.sin(seconds * 0.9) * 0.012, lookX * 0.13 + Math.sin(seconds * 0.7) * 0.02, Math.sin(seconds * 0.6) * 0.008);
        leaf.quaternion.slerpQuaternions(start.quaternion, goal.quaternion, part);
        if (flip) leaf.quaternion.multiply(roll.setFromAxisAngle(two.set(0, 1, 0), flip * Math.PI));
        leaf.scale.lerpVectors(start.scale, goal.scale, part);
      }
    },

    pick(x, y, heap) {
      aim(x, y);
      scene.updateMatrixWorld();
      intoJar(lid);
      const cork = meetsTube(0.29, -0.12, 0.2);
      intoJar(jar.root);
      const pane = meetsTube(0.38, FOOT, 0.42);
      const isLabel = pane && Math.abs(pane.angle) < 0.62 && pane.y > -0.265 && pane.y < 0.005;
      let note = { i: -1 };
      if (!isLabel) {
        intoJar(jar.bowl);
        note = heap.reach(toBowl(origin), toBowl(way));
      }
      if (cork && (!pane || cork.t < pane.t || lid.position.y > 0.3)) return { kind: 'cork' };
      if (note.i >= 0) {
        spot.copy(origin).addScaledVector(way, note.near).applyMatrix4(jar.bowl.matrixWorld);
        return { kind: 'note', i: note.i, spot: spot.clone() };
      }
      return pane ? { kind: 'jar' } : { kind: 'none' };
    },
    drag(x, y, from) {
      aim(x, y);
      camera.getWorldDirection(two).negate();
      plane.setFromNormalAndCoplanarPoint(two, from);
      if (!ray.ray.intersectPlane(plane, spot)) return undefined;
      jar.bowl.updateWorldMatrix(true, false);
      return jar.bowl.worldToLocal(spot);
    },
    toJar: (point) => jar.bowl.worldToLocal(spot.copy(point)),
    onSheet(x, y) {
      const along = (x - sheet.x) / sheet.width + 0.5;
      const down = (y - sheet.y) / ((sheet.width * SHEET.height) / SHEET.width) + 0.5;
      return { across: along, down, isOn: along > -0.04 && along < 1.04 && down > -0.04 && down < 1.04 };
    },
    mouth(target = new THREE.Vector3()) {
      jar.bowl.updateWorldMatrix(true, false);
      target.set(0, 0, ABOVE).applyMatrix4(jar.bowl.matrixWorld);
      return target;
    },

    burst({ y = 0, wide = 1.1, x = 0, size = 0.44 } = {}) {
      sparks.mesh.position.x = x + stage.position.x;
      sparks.burst({ y, wide, size, speed: 0.72 });
    },
    moveSparks: sparks.move,

    async compile() {
      for (let i = 0; i < MOST; i += 1) jar.setNone(i);
      hand.root.visible = true;
      hand.heart.visible = true;
      sparks.mesh.visible = true;
      veil.visible = true;
      hand.textures.forEach((texture) => renderer.initTexture(texture));
      await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
      hand.heart.visible = false;
      hand.root.visible = false;
      sparks.mesh.visible = false;
    },
    render: () => renderer.render(scene, camera),
    info: renderer.info,
  };
}
