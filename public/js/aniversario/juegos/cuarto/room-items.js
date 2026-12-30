import { userOf } from './rules-room.js';
import { blank } from '../base/table-stage.js';
import { createHeap } from '../base/model-parts.js';
import {
  drawBulb, drawCan, drawCrank, drawDuster, drawHand, drawLens, drawTorch,
} from './room-clues.js';
import {
  drawDial, drawFuse, drawMallet, drawTome,
} from './room-locks.js';
import {
  BRASS, brass, drum, fair, FRONT, HALF, hoop, orb, shiny, stud, THREE,
} from './room-parts.js';
import { halfHeart } from './room-shell.js';

const SHOT = 220;
const FINER = 2;
const FAR = 60;
const LONGEST = 6000;

function drawHalf(way) {
  return (put) => {
    put(halfHeart(0.24, way), '#e0245e', [0, -0.012, 0], { turn: FRONT, ...shiny });
    put(halfHeart(0.252, way), BRASS, [0, 0.012, 0], { turn: FRONT, ...brass });
    stud(put, [way * 0.062, -0.036, 0.055], 0.011, { turn: [HALF, 0, 0] });
  };
}

export const ITEMS = {
  knob: { name: 'la perilla', label: 'Perilla', isShe: true, draw: drawDial, turn: [-0.3, 0, 0.35], size: 1.06 },
  mallet: { name: 'la baqueta', label: 'Baqueta', isShe: true, draw: (put, theme) => drawMallet(put, fair(theme.wood, 0.3), 0.36), at: [0.12, 0, 0.12], turn: [HALF, 0.78, 0, 'YXZ'], size: 1.02 },
  marble: { name: 'la canica', label: 'Canica', isShe: true, draw(put) {
    put(orb(0.085), '#7fd4ff', [0, 0, 0], shiny);
    put(hoop(0.0795, 0.0085), '#ff8fb8', [0, 0, 0], { turn: [1.1, 0.4, 0], ...shiny });
    put(hoop(0.0795, 0.008), '#fff6e8', [0, 0, 0], { turn: [0.5, -0.7, 0], ...shiny });
  }, size: 1.3 },
  book: { name: 'el libro', label: 'Libro', draw: (put, theme, file) => drawTome(put, userOf(file, 'book').answer.shelf[userOf(file, 'book').answer.missing], { tall: 0.34, deep: 0.22, thick: 0.115 }), at: [0.05, -0.07, -0.158], turn: [0.1, 0, 0.62], size: 0.88 },
  fuse: { name: 'el fusible', label: 'Fusible', draw: drawFuse, turn: [0, 0.6, 0], size: 1.16 },
  can: { name: 'la regadera', label: 'Regadera', isShe: true, draw: (put, theme) => drawCan(put, theme.tint), at: [0.03, 0, -0.095], turn: [0.1, 0, 0.3], size: 0.86 },
  hand: { name: 'el minutero', label: 'Minutero', draw: (put) => drawHand(put, [0, 0, -0.1], 0.21, '#6a2a58'), turn: [0, 0.6, 0], size: 1.2 },
  torch: { name: 'la linterna', label: 'Linterna', isShe: true, draw: (put, theme) => drawTorch(put, theme.tint), turn: [0.45, 0, 2.3], size: 1.28 },
  crank: { name: 'la manivela', label: 'Manivela', isShe: true, draw: (put) => drawCrank(put, [-0.09, 0, 0.06]), turn: [0.1, 0, 0.34], size: 1.42 },
  bulb: { name: 'el foco', label: 'Foco', draw: (put) => drawBulb(put, [0, 0, -0.14], 1.36), turn: [0, 0.24, 0] },
  lens: { name: 'la lupa', label: 'Lupa', isShe: true, draw(put) {
    drawLens(put, [0, 0, 0], 0.94);
    put(drum(0.1, 0.1, 0.008, 34, 0.002), '#cfe6ff', [0, 0, 0.002], shiny);
    put(drum(0.016, 0.02, 0.16, 16, 0.005), '#ff5c93', [0, -0.19, 0], { turn: FRONT, ...shiny });
    put(drum(0.02, 0.02, 0.02, 16, 0.005), BRASS, [0, -0.115, 0], { turn: FRONT, ...brass });
  }, at: [0.02, 0, 0.04], turn: [1.2, 0.6, 0, 'YXZ'], size: 0.92 },
  duster: { name: 'el plumero', label: 'Plumero', draw: (put, theme) => drawDuster(put, theme.rug[2], [0, 0, 0]), turn: [0, 0.6, 0], size: 0.86 },
  half0: { name: 'la media llave', label: 'Media llave', isShe: true, draw: drawHalf(-1), at: [0.05, 0, 0], turn: [0, 0, 0.16], size: 1.12 },
  half1: { name: 'la media llave', label: 'Media llave', isShe: true, draw: drawHalf(1), at: [-0.05, 0, 0], turn: [0, 0, -0.16], size: 1.12 },
};

export function buildItem(kit, parent, item, theme, file) {
  const { draw, at = [0, 0, 0], turn = [0, 0, 0], size = 1 } = ITEMS[item];
  const root = kit.group(parent);
  const pose = kit.group(root, { at, turn: turn.slice(0, 3), order: turn[3] ?? 'ZXY' });
  pose.scale.setScalar(size);
  kit.part(pose, (put) => draw(put, theme, file));
  return root;
}

export async function shootItems(stage, skins, items, themeOf, file) {
  const { renderer, scene, world } = stage;
  const canvas = renderer.domElement;
  const camera = new THREE.PerspectiveCamera(16, 1, 0.1, 20);
  camera.up.set(0, 0, 1);
  camera.position.set(FAR, -1.42, 0.46);
  camera.lookAt(FAR, 0, 0);
  const poses = items.map((item) => {
    const { draw, at = [0, 0, 0], turn = [0, 0, 0], size = 1 } = ITEMS[item];
    const heap = createHeap();
    draw(heap.put, themeOf(item), file);
    const holder = new THREE.Group();
    holder.position.set(FAR + at[0], at[1], at[2]);
    holder.rotation.set(turn[0], turn[1], turn[2], turn[3] ?? 'ZXY');
    holder.scale.setScalar(size);
    Object.entries(skins).forEach(([bin, skin]) => {
      const geometry = heap.build(bin);
      if (geometry) holder.add(new THREE.Mesh(geometry, skin));
    });
    return holder;
  });
  const posing = (some, act) => {
    scene.add(...some);
    world.visible = false;
    const result = act();
    scene.remove(...some);
    world.visible = true;
    return result;
  };
  await stage.bound(Promise.race([posing(poses, () => renderer.compileAsync(scene, camera)), new Promise((resolve) => { setTimeout(resolve, LONGEST); })]));
  const shots = {};
  for (const [i, pose] of poses.entries()) {
    if (i % 3 === 0) await stage.wait(0);
    shots[items[i]] = posing([pose], () => {
      if (canvas.width !== SHOT * FINER || canvas.height !== SHOT * FINER) {
        renderer.setPixelRatio(1);
        renderer.setSize(SHOT * FINER, SHOT * FINER, false);
      }
      renderer.render(scene, camera);
      const shot = blank(SHOT, SHOT, (brush) => {
        brush.imageSmoothingQuality = 'high';
        brush.shadowColor = 'rgba(70, 10, 50, .34)';
        brush.shadowBlur = 9;
        brush.shadowOffsetY = 5;
        brush.drawImage(canvas, 0, 0, SHOT, SHOT);
      });
      renderer.clear();
      return shot;
    });
    pose.children.forEach(({ geometry }) => geometry.dispose());
  }
  stage.resize();
  return shots;
}
