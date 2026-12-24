import * as THREE from '../../assets/librerias/three.module.min.js';
import { albumUnit, COVER, createBehind, createBinding, createLoose, createRibbon, createTabs, RESTING, RIBBON } from './album-binding.js';
import { LOOSE } from './album-loose.js';
import { paintLiving, paintMount } from './album-paint.js';
import { along, createLine, createPile, createPiles, createSheet, PAGE, partAt, trace } from './album-paper.js';
import { isLeft, PAPER } from './album-pages.js';
import { createPress } from './album-press.js';
import { addRoom, clamp, createStudio, smooth } from './letter-envelope.js';
import { paintShade } from './letter-paint.js';
import { createKit } from './lobby-kit.js';
import { paintLines } from './lobby-paint.js';
import { EDGE } from './photos.js';

// The album in 3D. This file only knows how it looks for a given pose: album.js
// decides the pose. The closed book is one unit tall, its spine is at x = 0 and it
// lies on z = 0.

const DISTANCE = 5;
// Sheets that can be seen at once: the ones in the air and one at each side
export const IN_SIGHT = 10;
// Where the pages start, over the back cover, and the middle of the closed book
const BASE = 0.015;
const HINGE = -0.012;
const MIDDLE = [HINGE + COVER.width / 2, COVER.thick / 2];
// The room the open book leaves on the window for what goes over it, in its own
// units, and under it, in pixels
const ABOVE = 0.12;
const BELOW = 98;

const mix = (from, to, part) => from + (to - from) * part;

export function createAlbumScene(canvas, first, loose, { calm, onReady }) {
  let album = first;
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 12);
  camera.position.z = DISTANCE;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const sun = addRoom(scene);
  const daylight = sun.intensity;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.007;
  sun.shadow.radius = 3.4;
  Object.assign(sun.shadow.camera, { near: 6, far: 14 });
  const kit = createKit(renderer, createStudio(renderer), toTexture);
  const press = createPress(renderer, album.pages, { anisotropy, calm, onReady });

  // -------------------------------------------------------------------------
  // The book
  // -------------------------------------------------------------------------
  const stage = new THREE.Group();
  const book = new THREE.Group();
  const paper = new THREE.Group();
  paper.position.z = BASE;
  const binding = createBinding(kit, true);
  book.add(binding.back, binding.spine, binding.front, paper);
  stage.add(book);
  scene.add(stage);

  let piles = createPiles(album.sheets);
  const lines = toTexture(paintLines(true));
  const stacks = { right: createPile(kit, lines, 1), left: createPile(kit, lines, -1) };
  paper.add(stacks.right.mesh, stacks.left.mesh);
  const sheets = Array.from({ length: IN_SIGHT }, () => {
    const sheet = createSheet(kit);
    paper.add(sheet.root);
    return sheet;
  });

  // What comes out of the pages goes with its sheet: `out` is how far from the
  // spine it is.
  const ribbon = createRibbon(kit);
  const behind = createBehind(kit);
  const mark = { root: ribbon, out: RIBBON[0] + HINGE, depth: RIBBON[1] };
  ribbon.position.y = -PAGE.height / 2;
  paper.add(ribbon);
  const takeAway = ({ root }) => {
    paper.remove(root);
    root.traverse(({ geometry, material }) => {
      geometry?.dispose();
      if (material === behind) return;
      material?.map?.dispose();
      material?.dispose();
    });
  };
  let outside = [];
  function placeLoose(pictures) {
    outside.forEach(takeAway);
    outside = LOOSE.map((place, i) => ({ root: createLoose(kit, pictures[i], place, behind), out: place[0] + HINGE, depth: place[2] }));
    outside.forEach(({ root }) => {
      root.position.y = PAGE.height / 2;
      paper.add(root);
    });
  }
  placeLoose(loose);
  let tabs = [];
  let markers = [];
  function placeMarkers() {
    const names = album.chapters.map(({ tab }) => tab);
    if (names.join() !== tabs.map(({ name }) => name).join()) {
      tabs.forEach(takeAway);
      tabs = createTabs(kit, names).map((root, i) => ({ root, name: names[i], out: COVER.width - 0.042 + HINGE }));
      tabs.forEach(({ root }) => paper.add(root));
    }
    tabs.forEach((tab, i) => Object.assign(tab, { chapter: album.chapters[i], sheet: album.chapters[i].sheet }));
    const others = [...outside, mark];
    others.forEach((one) => { one.sheet = Math.min(album.sheets - 1, Math.round(one.depth * album.sheets)); });
    markers = [...tabs, ...others];
  }
  placeMarkers();

  // Its shadow on the table
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(paintShade()), transparent: true, depthWrite: false }),
  );
  shade.renderOrder = -2;
  shade.position.z = -0.03;
  book.add(shade);

  // -------------------------------------------------------------------------
  // The print that a hand is about to take, and what is left under it
  // -------------------------------------------------------------------------
  const [WIDE, TALL] = [14, 3];
  function createPatch(material) {
    const geometry = new THREE.PlaneGeometry(1, 1, WIDE, TALL);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    geometry.attributes.uv.setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.visible = false;
    paper.add(mesh);
    return mesh;
  }
  const raised = createPatch(kit.paper({ map: lines }));
  raised.castShadow = true;
  const mounts = [0, 1, 2, 3].map(() => createPatch(kit.paper({
    map: toTexture(paintMount()), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  })));

  // The picture of a live photo, moving inside its print
  const living = createPatch(kit.paper({
    map: lines, alphaMap: lines, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  }));
  living.renderOrder = 3;
  let filmed;
  function dress({ film, page, print }) {
    if (filmed?.film === film && filmed.print === print) return;
    undress();
    const picture = new THREE.VideoTexture(film);
    picture.colorSpace = THREE.SRGBColorSpace;
    picture.generateMipmaps = true;
    picture.minFilter = THREE.LinearMipmapLinearFilter;
    // As much of the film as the print can show
    const edge = EDGE * print.height;
    const inside = (print.width - edge * 2) / (print.height - edge * 2);
    const own = film.videoWidth / film.videoHeight || inside;
    picture.repeat.set(Math.min(1, inside / own), Math.min(1, own / inside));
    picture.offset.set((1 - picture.repeat.x) / 2, (1 - picture.repeat.y) / 2);
    living.material.map = picture;
    living.material.alphaMap = toTexture(paintLiving(album.pages[page], print), false);
    filmed = { film, print, edge };
  }
  function undress() {
    if (!filmed) return;
    living.material.map.dispose();
    living.material.alphaMap.dispose();
    living.material.map = lines;
    living.material.alphaMap = lines;
    filmed = undefined;
  }

  const line = createLine();
  const point = new THREE.Vector3();
  const sides = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const basis = new THREE.Matrix4();
  // The page as it rests, open: a point of its paper, `lift` over it
  function onPage(page, x, y, lift, target) {
    const left = isLeft(page);
    const place = along(line, (left ? 1 - x / PAPER.width : x / PAPER.width) * PAGE.width);
    const up = left ? place.angle - Math.PI / 2 : place.angle + Math.PI / 2;
    return target.set(place.x + Math.cos(up) * lift, (0.5 - y / PAPER.height) * PAGE.height, place.z + Math.sin(up) * lift);
  }
  function restLine(page) {
    const index = Math.floor(page / 2);
    trace(line, piles.right(index), piles.left(index), { part: isLeft(page) ? 1 : 0 });
  }
  function lay(patch, page, print, lift, scale, own) {
    restLine(page);
    const { position, uv } = patch.geometry.attributes;
    const [cos, sin] = [Math.cos(print.lean), Math.sin(print.lean)];
    let i = 0;
    for (let row = 0; row <= TALL; row += 1) {
      for (let column = 0; column <= WIDE; column += 1) {
        const [a, b] = [(column / WIDE - 0.5) * print.width, (row / TALL - 0.5) * print.height];
        const [x, y] = [a * cos - b * sin, a * sin + b * cos];
        onPage(page, print.x + x * scale, print.y + y * scale, lift, point);
        position.setXYZ(i, point.x, point.y, point.z);
        if (own) uv.setXY(i, column / WIDE, 1 - row / TALL);
        else uv.setXY(i, (print.x + x) / PAPER.width, 1 - (print.y + y) / PAPER.height);
        i += 1;
      }
    }
    position.needsUpdate = true;
    uv.needsUpdate = true;
    patch.geometry.computeVertexNormals();
    patch.visible = true;
  }

  // -------------------------------------------------------------------------
  // The window
  // -------------------------------------------------------------------------
  // `shift` is how far the spine goes to leave one page in the middle.
  const view = { width: 1, height: 1, single: false, closed: 100, open: 100, unit: 100, lift: 0, shift: 0.42 };
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let shown = [];
  let covered = 1;

  const aim = (x, y) => {
    pointer.set((x / view.width) * 2 - 1, 1 - (y / view.height) * 2);
    ray.setFromCamera(pointer, camera);
  };
  const plane = new THREE.Plane();
  const facing = new THREE.Vector3();

  return {
    view,
    press,

    // The same book with other photos in it
    change(next, pictures) {
      album = next;
      placeLoose(pictures);
      piles = createPiles(album.sheets);
      placeMarkers();
      press.change(album.pages);
      undress();
    },

    resize() {
      view.width = canvas.clientWidth || 1;
      view.height = canvas.clientHeight || 1;
      const { width, height } = view;
      // One page at a time on a window that is taller than wide
      view.single = width / height < 0.85;
      view.closed = albumUnit(width, height);
      const tall = (height - BELOW) / (1.02 + ABOVE);
      view.open = view.single ? Math.min(width / 0.96, tall) : Math.min((width * 0.95) / 1.8, tall, 1180);
      view.lift = (BELOW - ABOVE * view.open) / 2;
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.4e6 / (width * height)));
      renderer.setPixelRatio(density);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const detail = Math.max(width, height) * density > 1500 ? 2048 : 1024;
      if (sun.shadow.mapSize.x !== detail) {
        sun.shadow.mapSize.set(detail, detail);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      // A bit more than what the screen has, because the pages lean.
      press.resize(view.open * PAGE.width * density * 1.12);
    },

    // `cover` goes from 0, closed, to 1, open. `leaves` are the sheets that can be
    // seen, from the first one to the last one: [{ index, part, lead, curl, skew }].
    // `side` is the page in the middle of a narrow window: -1, 1 or on the way.
    // `gone` are the prints that are not there, and `alive` the one that moves.
    pose({
      cover, leaves, side, lookX, lookY, raise, gone, alive, breath = 0,
    }) {
      const open = smooth(clamp(cover));
      const flat = 1 - smooth(clamp((cover - 0.12) / 0.8));
      covered = 1 - open;
      const { width, height, single } = view;

      // The two boards and the spine between them, like three links of a chain
      const swing = Math.PI * clamp(cover) + breath;
      const roll = Math.PI / 2 + (Math.PI / 2) * open;
      const gap = mix(COVER.thick, 0.1, open);
      const from = mix(HINGE, 0.05, open);
      binding.back.position.set(from, 0, 0);
      binding.front.position.set(from + Math.cos(roll) * gap, 0, Math.sin(roll) * gap);
      binding.front.rotation.y = -swing;
      binding.spine.position.set(from, 0, 0);
      binding.spine.rotation.y = Math.PI / 2 - roll;
      binding.spine.scale.set(mix(1, 0.3, open), 1, gap / COVER.thick);
      // Under the open book there is nothing to see.
      binding.outside.visible = open < 0.95;

      // The sheets
      shown = leaves;
      press.begin();
      sheets.forEach((sheet, i) => {
        const leaf = leaves[i];
        sheet.root.visible = Boolean(leaf);
        if (!leaf) return;
        sheet.shape(piles.right(leaf.index), piles.left(leaf.index), { ...leaf, closed: flat });
        const [front, back] = [press.texture(leaf.index * 2), press.texture(leaf.index * 2 + 1)];
        [[sheet.front, front], [sheet.back, back]].forEach(([mesh, texture]) => {
          if (mesh.material.map === texture) return;
          if (!mesh.material.map) mesh.material.needsUpdate = true;
          mesh.material.map = texture;
        });
      });
      // What has landed at each side
      const landed = leaves.filter(({ part }) => part >= 0.999).at(-1)?.index ?? -1;
      const waiting = leaves.find(({ part }) => part <= 0.001)?.index ?? album.sheets;
      stacks.right.shape(piles.right(waiting), flat);
      stacks.left.shape(piles.left(landed), 0);

      markers.forEach(({ root, out, sheet }) => {
        const leaf = leaves.find(({ index }) => index >= sheet);
        const before = leaves[0] && sheet < leaves[0].index;
        const { y } = root.position;
        const spotAt = (height) => {
          trace(line, piles.right(sheet), piles.left(sheet), { ...(leaf ?? {}), part: before ? 1 : leaf ? partAt(leaf, height) : 0, closed: flat });
          return along(line, out);
        };
        const spot = spotAt(y);
        root.position.x = spot.x;
        root.position.z = spot.z;
        sides[0].set(Math.cos(spot.angle), 0, Math.sin(spot.angle));
        sides[1].set(0, 1, 0);
        if (leaf?.skew && !before) {
          // Pulled from a corner, the paper is not straight up either.
          const [over, under] = [spotAt(y + 0.05), spotAt(y - 0.05)];
          sides[1].set(over.x - under.x, 0.1, over.z - under.z).normalize();
        }
        sides[2].crossVectors(sides[0], sides[1]).normalize();
        sides[0].crossVectors(sides[1], sides[2]);
        root.quaternion.setFromRotationMatrix(basis.makeBasis(...sides));
      });
      // Under the open book there are more things: the ribbon leaves them room.
      ribbon.scale.y = mix(1, 0.56, open);

      // The prints
      raised.visible = false;
      mounts.forEach((mount) => { mount.visible = false; });
      if (raise && raise.level > 0.002) {
        lay(raised, raise.page, raise.print, 0.002 + raise.level * 0.02, 1 + raise.level * 0.035);
        raised.material.map = press.texture(raise.page);
      }
      gone.slice(0, mounts.length).forEach(({ page, print }, i) => lay(mounts[i], page, print, 0.0008, 1.004, true));
      living.visible = false;
      if (alive?.level > 0.004) {
        dress(alive);
        const { page, print, level } = alive;
        const { edge } = filmed;
        const up = raise?.print === print ? raise.level : 0;
        lay(living, page, { ...print, width: print.width - edge * 2, height: print.height - edge * 2 }, 0.0022 + up * 0.0205, 1 + up * 0.035, true);
        living.material.opacity = level;
      } else if (!alive) undress();

      // Where the reader is
      const unit = mix(view.closed, view.open, open);
      view.unit = unit;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / unit / 2 / DISTANCE));
      camera.updateProjectionMatrix();
      const tilt = (single ? 0.13 : 0.2) * open;
      stage.position.set(0, (view.lift * open) / unit, -0.02 * open);
      stage.rotation.set(-tilt + lookY * 0.07, lookX * 0.09, RESTING * (1 - open));
      book.position.set(-mix(MIDDLE[0], single ? side * view.shift : 0, open), 0, -mix(MIDDLE[1], 0.1, open));
      // Paper that faces the reader keeps its own color, also leaning.
      sun.intensity = daylight / (Math.cos(tilt) + (Math.sin(tilt) * sun.position.y) / sun.position.z);
      const reach = Math.min(1.05, width / unit / 2 + 0.15);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: 0.8, bottom: -0.75 });
      sun.shadow.camera.updateProjectionMatrix();

      const leftEdge = mix(HINGE, -0.86, open);
      const rightEdge = mix(HINGE + COVER.width, 0.86, open);
      shade.position.set((leftEdge + rightEdge) / 2 + 0.03, -0.075, -0.03);
      shade.scale.set((rightEdge - leftEdge) * 1.86, COVER.height * 2.05, 1);
      shade.material.opacity = 0.8;
    },

    // What there is under a point of the window: the cover, a tab, or a page, and
    // where on it
    hit(x, y) {
      aim(x, y);
      if (covered > 0.5) return ray.intersectObject(book, true).some(({ object }) => object !== shade) ? { cover: true } : null;
      const pages = sheets.filter((_, i) => shown[i]).flatMap(({ front, back }) => [front, back]);
      const [found] = ray.intersectObjects([...pages, ...tabs.map(({ root }) => root)], true);
      if (!found) return ray.intersectObjects([binding.front, binding.back], true).length ? { edge: true } : null;
      const tab = tabs.find(({ root }) => root === found.object.parent);
      if (tab) return { chapter: tab.chapter };
      const i = sheets.findIndex(({ front, back }) => front === found.object || back === found.object);
      return {
        page: shown[i].index * 2 + (sheets[i].back === found.object ? 1 : 0),
        x: found.uv.x * PAPER.width,
        y: (1 - found.uv.y) * PAPER.height,
      };
    },

    // How far from the spine that point is, over the open pages, and how high
    reach(x, y) {
      aim(x, y);
      stage.updateMatrixWorld(true);
      facing.set(0, 0, 1).transformDirection(book.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(facing, book.localToWorld(point.set(0, 0, 0.09)));
      if (!ray.ray.intersectPlane(plane, point)) return [0, 0];
      book.worldToLocal(point);
      return [point.x, point.y / (PAGE.height / 2)];
    },

    // Where a point of a sheet is, at each moment of its turn, to follow a finger
    journey(index, distance) {
      const own = createLine();
      const [right, left] = [piles.right(index), piles.left(index)];
      return (lead) => Array.from({ length: 41 }, (_, i) => along(trace(own, right, left, { part: i / 40, lead }), distance).x);
    },

    // The box of a print on the window, as it would be without its lean
    boxOf(page, print) {
      stage.updateMatrixWorld(true);
      restLine(page);
      const [cos, sin] = [Math.cos(print.lean), Math.sin(print.lean)];
      const at = (a, b) => {
        onPage(page, print.x + a * cos - b * sin, print.y + a * sin + b * cos, 0, point);
        paper.localToWorld(point).project(camera);
        return [((point.x + 1) / 2) * view.width, ((1 - point.y) / 2) * view.height];
      };
      const [left, right] = [at(-print.width / 2, 0), at(print.width / 2, 0)];
      const [top, bottom] = [at(0, -print.height / 2), at(0, print.height / 2)];
      return {
        x: (left[0] + right[0]) / 2,
        y: (top[1] + bottom[1]) / 2,
        width: Math.hypot(right[0] - left[0], right[1] - left[1]),
        height: Math.hypot(bottom[0] - top[0], bottom[1] - top[1]),
        lean: THREE.MathUtils.radToDeg(Math.atan2(right[1] - left[1], right[0] - left[0])),
      };
    },

    compile: () => {
      const hidden = [raised, living, ...mounts, ...sheets.map(({ root }) => root)].filter(({ visible }) => !visible);
      hidden.forEach((part) => { part.visible = true; });
      return renderer.compileAsync(scene, camera).finally(() => hidden.forEach((part) => { part.visible = false; }));
    },
    render: () => renderer.render(scene, camera),
    info: renderer.info,
  };
}
