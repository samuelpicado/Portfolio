import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { addRoom } from '../../carta/letter-envelope.js';
import { paintShade } from '../../carta/letter-paint.js';
import { createKit } from '../../lobby/lobby-kit.js';
import { createPad, padPieces, padUnit } from '../../lobby/lobby-pad.js';

const DISTANCE = 4;
const breathe = () => new Promise((resolve) => { setTimeout(resolve, 0); });

export async function createGamePad(canvas) {
  for (const make of padPieces) {
    make();
    await breathe();
  }
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 12);
  camera.position.z = DISTANCE;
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
  Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 6, far: 14 });
  await breathe();
  const kit = createKit(renderer, undefined, toTexture);
  await breathe();
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(paintShade(undefined, '23, 52, 62')), transparent: true, depthWrite: false }),
  );
  shade.renderOrder = -2;
  scene.add(shade);
  const pad = createPad(kit);
  scene.add(pad.root);
  const view = { width: 1, height: 1, unit: 100 };

  return {
    view,

    resize() {
      view.width = canvas.clientWidth || 1;
      view.height = canvas.clientHeight || 1;
      view.unit = padUnit(view.width, view.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(view.width, view.height, false);
      camera.aspect = view.width / view.height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(view.height / view.unit / 2 / DISTANCE));
      camera.updateProjectionMatrix();
    },

    pose({
      time, lookX, lookY, rest, lift, fit, level, still,
    }) {
      const seconds = still ? 0 : time / 1000;
      const scale = 1 + (fit - 1) * rest;
      pad.root.position.set(0, (lift / view.unit) * rest + Math.sin(seconds * 0.9) * 0.006, 0);
      pad.root.scale.setScalar(scale);
      pad.root.rotation.set(
        -0.62 * rest + lookY * 0.16 * rest + Math.sin(seconds * 0.63) * 0.02,
        lookX * 0.24 * rest + Math.sin(seconds * 0.5) * 0.03 * rest,
        Math.sin(seconds * 0.7) * 0.008 * rest,
      );
      pad.live(seconds, level, 0);
      shade.position.set(0.05, pad.root.position.y - 0.12 * scale - 0.05 * rest, -0.3);
      shade.scale.set(pad.size[0] * 2.05 * scale, pad.size[1] * 2.35 * scale * (1 - rest * 0.24), 1);
      shade.material.opacity = 0.62;
    },

    spot(x, y) {
      const { position, scale } = pad.root;
      const across = ((x - view.width / 2) / view.unit - position.x) / scale.x;
      const up = ((view.height / 2 - y) / view.unit - position.y) / scale.x;
      return Math.abs(across) < 0.66 && Math.abs(up) < 0.42;
    },

    async compile() {
      await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
    },
    render: () => renderer.render(scene, camera),
  };
}
