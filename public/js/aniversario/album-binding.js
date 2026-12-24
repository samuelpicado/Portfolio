import * as THREE from '../../assets/librerias/three.module.min.js';
import { LOOSE_SIZE } from './album-loose.js';
import { createPaper, evenly } from './letter-envelope.js';
import { gather, joined, rounded, slab } from './lobby-kit.js';
import { paintCloth, paintClothFoil, paintLining, paintPrint, paintPrintBack, paintSpine, paintTab } from './lobby-paint.js';

// The binding of the album: two boards covered in cloth, a round spine, gold on
// the corners, and the heart. The lobby shows it closed, going around with the
// other things, and the album opens it. Closed, it is one unit tall.

// `thick` is all of it, and `board` only one of the covers.
export const COVER = { width: 0.8, height: 1, thick: 0.17, board: 0.03 };
// How much the closed book leans when it takes the whole window
export const RESTING = -0.035;

// How many pixels a unit takes when the closed album is alone on a window
export const albumUnit = (width, height) => Math.min(height * 0.62, (width * 0.7) / COVER.width, 620);

// Each part has its hinge at x = 0. The three of them stand where the back board
// meets the spine, but for the front one, which goes over the pages.
export function createBinding(kit, whole = false) {
  const { add } = gather('tapas');
  const [back, spine, front] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  const { width, height, thick } = COVER;
  const cloth = kit.paper({ map: kit.toTexture(paintCloth()) });
  const bare = kit.paper({ color: '#b32a60' });
  const cover = slab(rounded(width, height, 0.03), 0.014, 0.008, { size: [width, height] });
  add(cover, [bare, bare], { at: [width / 2, 0, 0], parent: back });

  // The spine is round, with its raised bands.
  const outside = new THREE.Group();
  spine.add(outside);
  const bands = [-0.36, -0.12, 0.12, 0.36];
  const round = new THREE.CylinderGeometry(thick / 2 + 0.012, thick / 2 + 0.012, height, 18, 1, false, Math.PI, Math.PI);
  add(round, [kit.paper({ map: kit.toTexture(paintSpine(bands)) }), bare, bare], { at: [0.004, 0, thick / 2], parent: outside }).scale.x = 0.55;
  const band = new THREE.TorusGeometry(thick / 2 + 0.012, 0.009, 6, 14, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).scale(0.62, 1, 1);
  add(joined(bands.map((y) => [band, [0.004, y, thick / 2]])), kit.gold, { parent: outside });

  add(cover, [cloth, bare], { at: [width / 2, 0, 0], parent: front });
  const face = 0.0155;
  add(new THREE.PlaneGeometry(width, height), kit.foil(paintClothFoil()), { at: [width / 2, 0, face], parent: front, casts: false, order: 1 });

  // Gold corners, each one folded over the edge and with its nail
  const tip = new THREE.Shape();
  tip.moveTo(0.012, -0.112);
  tip.lineTo(0.012, -0.018);
  tip.absarc(-0.018, -0.018, 0.03, 0, Math.PI / 2);
  tip.lineTo(-0.112, 0.012);
  tip.quadraticCurveTo(-0.052, -0.052, 0.012, -0.112);
  const corner = slab(tip, 0.022, 0.006, { segments: 3, curve: 6 });
  const nail = new THREE.SphereGeometry(0.0085, 10, 6).translate(-0.024, -0.024, 0.018);
  const corners = [[1, 0], [-1, -Math.PI / 2]].map(([up, turn]) => [width, up * (height / 2), 0, 1, turn]);
  add(joined(corners.map((place) => [corner, place])), kit.gold, { parent: back });

  // The heart, in its gold seat
  const middle = [width / 2 + 0.04, 0.115];
  add(joined([
    ...corners.flatMap((place) => [[corner, place], [nail, place]]), [kit.heartShape(0.375, 0.22), [...middle, 0.016]],
  ]), kit.gold, { parent: front });
  const emblem = kit.heart(0.325, 0.42);
  emblem.position.set(...middle, 0.03);
  front.add(emblem);

  // Lined with paper hearts. Closed, nobody sees the one at the back.
  const lining = kit.paper({ map: kit.toTexture(paintLining()) });
  const inside = new THREE.PlaneGeometry(width - 0.036, height - 0.044);
  add(inside, lining, { at: [width / 2, 0, -0.0155], turn: [0, Math.PI, 0], parent: front, casts: false });
  if (whole) {
    add(inside, lining, { at: [width / 2, 0, 0.0155], parent: back, casts: false });
    // The cloth that joins the boards, seen from the pages
    const joint = kit.paper({ color: '#8f1d4b', side: THREE.DoubleSide });
    add(new THREE.PlaneGeometry(thick + 0.05, height - 0.012), joint, { at: [0.02, 0, thick / 2], turn: [0, Math.PI / 2, 0], parent: spine });
  }
  return { back, spine, outside, front, emblem };
}

// Only the part that comes out: the edge of the page is at y = 0.
// `behind` is what its other side is made of, if it is ever going to be seen.
export const createBehind = (kit) => kit.paper({ map: kit.toTexture(paintPrintBack()), side: THREE.BackSide });
export function createLoose(kit, picture, [, out, , lean], behind) {
  const [wide, tall] = LOOSE_SIZE;
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  const middle = out - tall / 2;
  const box = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [
    (x * wide * cos - y * tall * sin) / 2, (x * wide * sin + y * tall * cos) / 2 + middle,
  ]);
  const seen = box.flatMap(([x, y], i) => {
    const [nextX, nextY] = box[(i + 1) % 4];
    const points = y >= 0 ? [[x, y]] : [];
    if (y >= 0 !== nextY >= 0) points.push([x + ((nextX - x) * y) / (y - nextY), 0]);
    return points;
  });
  const shape = new THREE.Shape(seen.map((point) => new THREE.Vector2(...point)));
  const geometry = new THREE.ShapeGeometry(shape);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y] = [position.getX(i), position.getY(i) - middle];
    uv.setXY(i, (x * cos + y * sin) / wide + 0.5, (y * cos - x * sin) / tall + 0.5);
  }
  const { root, add } = gather('foto suelta');
  add(geometry, kit.paper({ map: kit.toTexture(paintPrint(picture)), shadowSide: THREE.DoubleSide }));
  if (behind) add(geometry, behind, { casts: false });
  return root;
}

// The ribbon hangs from the bottom of a page and ends in two tips: how far from the
// spine, and how deep
export const RIBBON = [0.5, 0.36];
export function createRibbon(kit) {
  const { root, add } = gather('cinta');
  add(createPaper(evenly(8, 0, 1), 2, (at, across) => [
    across * 0.026 + Math.sin(at * 4) * 0.008, -at * 0.13 + (at === 1 && !across ? 0.026 : 0), Math.sin(at * 3) * 0.03, 0, 0,
  ]), kit.paper({ color: '#ff8fc4', side: THREE.DoubleSide }));
  return root;
}

// The tabs of the years, that come out of the pages. Their glued side is at
// x = 0, and the words can be read from both sides.
const TAB = { out: 0.052, in: 0.03, tall: 0.15 };
const TINTS = ['#e0227c', '#8b74e0', '#d99a2b', '#2f9c8c', '#e8688f'];
export function createTabs(kit, names) {
  const tall = Math.min(TAB.tall, 0.62 / names.length - 0.014);
  const wide = TAB.out + TAB.in;
  const outline = new THREE.Shape();
  outline.moveTo(-TAB.in, -tall / 2);
  outline.lineTo(TAB.out - 0.016, -tall / 2);
  outline.quadraticCurveTo(TAB.out, -tall / 2, TAB.out, -tall / 2 + 0.018);
  outline.lineTo(TAB.out, tall / 2 - 0.018);
  outline.quadraticCurveTo(TAB.out, tall / 2, TAB.out - 0.016, tall / 2);
  outline.lineTo(-TAB.in, tall / 2);
  outline.closePath();
  const front = new THREE.ShapeGeometry(outline, 6);
  const { position, uv } = front.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, (position.getX(i) + TAB.in) / wide, position.getY(i) / tall + 0.5);
  const back = front.clone();
  for (let i = 0; i < position.count; i += 1) back.attributes.uv.setX(i, 1 - uv.getX(i));
  return names.map((name, i) => {
    const tab = new THREE.Group();
    const { add } = gather('pestaña');
    const paint = (behind) => kit.toTexture(paintTab(name, TINTS[i % TINTS.length], tall / wide, wide / TAB.out, behind));
    // Each side a bit out of the paper it is glued to
    add(front, kit.paper({ map: paint(false) }), { at: [0, 0, 0.0016], parent: tab });
    add(back, kit.paper({ map: paint(true), side: THREE.BackSide }), { at: [0, 0, -0.0016], parent: tab });
    tab.position.y = 0.38 - tall / 2 - i * (tall + 0.014);
    return tab;
  });
}
