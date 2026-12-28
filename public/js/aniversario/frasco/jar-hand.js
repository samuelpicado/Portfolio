import * as THREE from '../../../assets/librerias/three.module.min.js';
import { worn } from '../carta/letter-envelope.js';
import { glowing } from './jar-model.js';
import { paintPaperHeart } from './jar-paint.js';
import { createFold, createPaperHeart, FOLDED, THIRD } from './jar-paper.js';
import { PAGE, paintOutside, paintSheet } from './jar-sheet.js';

const REST = { half: 0.2, top: 0.2, low: 0.12 };
const FRONT = 24;
const mix = (from, to, part) => from + (to - from) * part;

export function createHand(kit) {
  const root = new THREE.Group();
  root.visible = false;
  const fold = createFold(true);
  const board = (width, height) => {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { width, height });
    return canvas.getContext('2d');
  };
  const inside = board(PAGE.width, PAGE.height);
  const outside = board(PAGE.width / 2, PAGE.height / 2);
  const [inner, outer] = [inside, outside].map(({ canvas }) => kit.toTexture(canvas));
  const face = kit.paper({ ...worn, map: inner, side: THREE.FrontSide });
  face.onBeforeCompile = (shader) => {
    worn.onBeforeCompile(shader);
    glowing(shader);
  };
  const cover = kit.paper({ map: outer, side: THREE.BackSide, transparent: true });
  cover.onBeforeCompile = glowing;
  const petal = kit.paper({ map: kit.toTexture(paintPaperHeart()), transparent: true });
  petal.onBeforeCompile = glowing;

  const body = new THREE.Group();
  const loose = new THREE.Group();
  root.add(body);
  body.add(loose);
  const leaf = (geometry, parent) => [cover, face].map((material, i) => {
    const mesh = new THREE.Mesh(geometry, material);
    Object.assign(mesh, { castShadow: i === 0, receiveShadow: true, renderOrder: FRONT + i, frustumCulled: false });
    parent.add(mesh);
    return mesh;
  });
  leaf(fold.main, body);
  leaf(fold.stub, loose);
  const heart = new THREE.Mesh(createPaperHeart(1), petal);
  Object.assign(heart, { castShadow: true, receiveShadow: true, renderOrder: FRONT + 2, visible: false });
  root.add(heart);
  let last = '';

  return {
    root,
    heart,
    textures: [inner, outer],

    write(note, look) {
      paintSheet(inside, note, look);
      inner.needsUpdate = true;
    },
    dress({ tint, print, hasFlap }) {
      paintOutside(outside, { print, hasFlap, tint });
      outer.needsUpdate = true;
      cover.color.set(tint);
      petal.color.set(tint);
    },
    tint(color) { petal.color.set(color); },

    pose({ half, top, low, tear, fallen, isHeart, isCut }) {
      body.visible = !isHeart;
      heart.visible = isHeart;
      if (isHeart) return;
      const now = [half, top, low, tear].map((value) => value.toFixed(4)).join();
      if (now !== last) {
        last = now;
        fold.fold({
          half: mix(REST.half, FOLDED.half, half),
          top: mix(REST.top, FOLDED.top, top),
          low: mix(REST.low, FOLDED.low, low),
          curl: 0.16 * (1 - half),
        }, tear ? { along: tear } : undefined);
      }
      loose.visible = !isCut || fallen < 1;
      const drop = fallen * fallen;
      loose.position.set(-0.05 * fallen, -0.9 * drop, 0.05 * fallen);
      loose.rotation.set(0.9 * drop, -0.5 * drop, -0.55 * fallen);
    },
    settle() { last = ''; },
    seam: -THIRD / 2,
  };
}
