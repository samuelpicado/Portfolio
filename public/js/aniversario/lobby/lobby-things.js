import * as THREE from '../../../assets/librerias/three.module.min.js';
import { COVER, createBinding, createRibbon, createTabs, RIBBON } from '../album/album-binding.js';
import { createLoose, LOOSE, pickLoose } from '../album/album-loose.js';
import { createBrush } from '../album/album-paint.js';
import { createEnvelope, createPaper, evenly } from '../carta/letter-envelope.js';
import { createJar } from '../frasco/jar-model.js';
import { createFrame } from './lobby-frame.js';
import { gather, joined, TAU, turned } from './lobby-kit.js';
import { board, paintLines, paintMap } from './lobby-paint.js';
import { createPad } from './lobby-pad.js';
import { loadPicture } from '../comun/photos.js';

export { createKit } from './lobby-kit.js';

export async function loadPhotos(photos, { pages }) {
  const [first, ...loose] = await Promise.all([pages[0].photo, ...pickLoose(photos)].map(({ small }) => loadPicture(small)));
  return { first, loose };
}

function createLetter(kit, art) {
  const thing = gather('carta', [1.08, 0.78]);
  const { envelope, wax, rest, setFlap, setSeal } = createEnvelope(kit.renderer, art, null, kit.toTexture, kit.studio);
  setFlap(0, 0);
  setSeal(rest, 0, 0);
  const holder = new THREE.Object3D();
  holder.add(...envelope.children);
  holder.scale.setScalar(1.08 / 3.24);
  thing.root.add(holder);
  wax.emissive.set('#ff3a3a');
  thing.live = (time, level) => {
    wax.emissiveIntensity = level * (0.1 + 0.09 * Math.sin(time * 2.6));
  };
  return thing;
}

function createAlbum(kit, { album, first, loose }) {
  const thing = gather('album', [0.84, 1.04]);
  const { add, root } = thing;
  const { width, height, thick } = COVER;
  const { back, spine, front, emblem } = createBinding(kit);
  [[back, -1], [spine, -1], [front, 1]].forEach(([part, side]) => {
    part.position.set(-width / 2, 0, (side * thick) / 2);
    root.add(part);
  });

  const lines = [paintLines(), paintLines(true)].map((picture) => kit.paper({ map: kit.toTexture(picture) }));
  const brush = createBrush(420);
  const [page, context] = board(brush.width, brush.height);
  brush.paint(context, 0, album.pages[0], new Map([[album.pages[0].photo, first]]));
  const paper = kit.paper({ map: kit.toTexture(page) });
  const pages = thick - 0.03;
  add(new THREE.BoxGeometry(width - 0.06, height - 0.07, pages), [lines[0], lines[0], lines[1], lines[1], paper, paper], { at: [-0.012, 0, 0] });

  const sticksOut = (part, x, y, depth) => {
    part.position.set(x - width / 2, y, (0.5 - depth) * pages);
    root.add(part);
    return part;
  };
  const edge = (height - 0.07) / 2;
  const prints = LOOSE.map((place, i) => sticksOut(createLoose(kit, loose[i], place), place[0], edge, place[2]));
  createTabs(kit, album.chapters.map(({ tab }) => tab)).forEach((tab, i) => (
    sticksOut(tab, width - 0.042, tab.position.y, album.chapters[i].depth)
  ));
  sticksOut(createRibbon(kit), RIBBON[0], -edge, RIBBON[1]);
  thing.live = (time, level, chosen) => {
    const tucked = Math.min(1, chosen * 1.5);
    prints.forEach((print) => {
      print.position.y = edge - tucked * 0.15;
      print.visible = tucked < 1;
    });
    front.rotation.y = -level * (0.62 + 0.05 * Math.sin(time * 1.7));
    emblem.scale.setScalar(1 + level * 0.05 * Math.sin(time * 3.4));
  };
  return thing;
}

const PINS = [[-0.4, -0.13], [0.03, 0.02], [0.37, 0.21]];

function createMap(kit) {
  const thing = gather('mapa', [1.24, 0.9]);
  const zig = (across) => {
    const place = ((across + 1) / 2) * 4;
    return (Math.abs((place % 2) - 1) - 0.5) * 0.11;
  };
  const sheet = (lift) => createPaper(evenly(6, 0, 1), 32, (at, across) => [
    across * 0.62, 0.43 - at * 0.86 + across * 0.02, zig(across) - lift - 0.006 * Math.cos((at - 0.5) * TAU), (across + 1) / 2, 1 - at,
  ]);
  thing.add(sheet(0), kit.paper({ map: kit.toTexture(paintMap(PINS, [1.24, 0.86])) }));
  thing.add(sheet(0.007), kit.paper({ color: '#e6cfa8', side: THREE.DoubleSide }));

  const needle = joined([
    [new THREE.CylinderGeometry(0.0085, 0.002, 0.16, 10), [0, 0.075]],
    [turned([[0, 0], [0.012, 0], [0.016, 0.008], [0.024, 0.018], [0.02, 0.028], [0, 0.03]], 14, true), [0, 0.118]],
  ]);
  const pins = PINS.map(([x, y], i) => {
    const pin = new THREE.Object3D();
    const z = zig(x / 0.62);
    pin.position.set(x, y + (x / 0.62) * 0.02, z);
    pin.rotation.set(0.5, 0, -0.16 + i * 0.13);
    thing.add(needle, kit.gold, { parent: pin });
    const heart = kit.heart(0.2, 0.9);
    heart.position.y = 0.2;
    heart.rotation.x = -0.4;
    pin.add(heart);
    thing.root.add(pin);
    return { pin, heart, y: pin.position.y, z };
  });
  thing.live = (time, level) => {
    pins.forEach(({ pin, heart, y, z }, i) => {
      const hop = level * Math.max(0, Math.sin(time * 3 - i * 0.9)) ** 2;
      pin.position.y = y + hop * 0.05;
      pin.position.z = z + hop * 0.07;
      heart.rotation.y = level * Math.sin(time * 3 - i * 0.9) * 0.45;
    });
  };
  return thing;
}

const MAKERS = {
  carta: createLetter, album: createAlbum, mapa: createMap, juegos: createPad, frasco: createJar, hoy: createFrame,
};

export const createThing = (name, kit, art) => MAKERS[name]({ ...kit, gold: kit.gold.clone() }, art);
