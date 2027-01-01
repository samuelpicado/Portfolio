import { drawHead, HEAD, SKINS } from './culprit-heads.js';
import { createHeap, HALF, skinsOf, tilted } from '../base/model-parts.js';
import { PEOPLE } from './culprit-people.js';
import { THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { DROP, drawBody, drawLower } from './culprit-wardrobe.js';

const LONGEST = 6000;
const SHOT = [288, 336];
const FINER = 2;
const FAR = 500;
const NECK = [0, 0, 0.45];
const LEAN = -0.4;

export function dollWork(id, done) {
  const look = PEOPLE[id];
  const skin = SKINS[look.skin];
  const heap = createHeap();
  const { put } = heap;
  const parts = {};
  return [
    () => {
      drawLower(put, look, skin, 'stand');
      heap.cut();
    },
    () => drawBody(put, look, skin),
    () => {
      const nod = tilted(put, NECK, [LEAN, 0, 0], [0, -0.03, 0]);
      const head = (geometry, color, [x, y, z] = [0, 0, 0], options) => nod(geometry, color, [x, y, z + HEAD], options);
      drawHead(head, look, { bare: put, tilted });
      heap.cut();
    },
    () => drawLower(put, look, skin, 'sit'),
    ...['matte', 'metal', 'gloss'].map((bin) => () => heap.work(bin, (geometry) => {
      settle(geometry, false);
      parts[bin] = geometry;
    })),
    () => { done(parts); },
  ];
}
function settle(geometry, isSeated) {
  const { userData: { marks: [body, seat] }, index } = geometry;
  geometry.setDrawRange(...(isSeated ? [body, index.count - body] : [0, seat]));
}
export function seat(parts, body, isSeated) {
  Object.values(parts).forEach((geometry) => settle(geometry, isSeated));
  body.position.z = isSeated ? -DROP : 0;
}

export function dress(stage, parts, skins, parent, options) {
  return Object.entries(parts).filter(([, geometry]) => geometry).map(([bin, geometry]) => stage.add(geometry, skins[bin], { parent, ...options }));
}

const BACKS = ['#fbe0c8', '#bfe3ee', '#ffe0a6', '#d8c8f5', '#c9e8c0', '#ffcdb8', '#c4d4f4', '#f2ddca', '#cfcad8'];
let wall;
export async function portray(stage, dolls) {
  const { renderer, scene, world } = stage;
  const canvas = renderer.domElement;
  const [wide, tall] = SHOT;
  const camera = new THREE.PerspectiveCamera(20, wide / tall, 0.1, 20);
  camera.position.set(FAR, 1.44, 2.12);
  camera.lookAt(FAR, 0.545, 0);
  wall ??= new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial());
  wall.position.set(FAR, 0, -1.2);
  wall.rotation.x = -0.4;
  const poses = dolls.map(({ parts, skins }, i) => {
    const holder = new THREE.Group();
    holder.position.set(FAR, 0, 0);
    holder.rotation.set(-HALF, 0, 0);
    const doll = new THREE.Group();
    doll.rotation.z = i % 2 ? -0.3 : 0.3;
    holder.add(doll);
    Object.entries(parts).forEach(([bin, geometry]) => doll.add(new THREE.Mesh(geometry, skins[bin])));
    return holder;
  });
  function posing(some, act) {
    scene.add(wall, ...some);
    world.visible = false;
    const result = act();
    scene.remove(wall, ...some);
    world.visible = true;
    return result;
  }
  await stage.bound(Promise.race([posing(poses, () => renderer.compileAsync(scene, camera)), new Promise((resolve) => { setTimeout(resolve, LONGEST); })]));
  const portraits = [];
  for (const [i, pose] of poses.entries()) {
    await stage.wait(0);
    portraits.push(posing([pose], () => {
      if (canvas.width !== wide * FINER || canvas.height !== tall * FINER) {
        renderer.setPixelRatio(1);
        renderer.setSize(wide * FINER, tall * FINER, false);
      }
      wall.material.color.set(BACKS[i % BACKS.length]);
      renderer.render(scene, camera);
      const portrait = blank(wide, tall, (brush) => {
        brush.imageSmoothingQuality = 'high';
        brush.drawImage(canvas, 0, 0, wide, tall);
      });
      renderer.clear();
      return portrait;
    }));
  }
  stage.resize();
  return portraits;
}
export { skinsOf };
