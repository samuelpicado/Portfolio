import * as THREE from '../../assets/librerias/three.module.min.js';
import {
  addRoom, clamp, crackAt, createEnvelope, createPaper, envelopeUnit, evenly, FLAP, HEIGHT, SEAL_RADIUS, smooth,
  tipHeights, WIDTH, worn,
} from './letter-envelope.js';
import { paintPanel, paintShade } from './letter-paint.js';

// The envelope and the letter, in 3D. This file only knows how they look for a
// given pose; carta.js decides the pose. Lengths are the ones of the envelope.

export const LETTER = { width: 2.92, fold: 0.7 };
const PANEL = LETTER.width * LETTER.fold;
const LETTER_TOP = HEIGHT / 2 - 0.12;
const LETTER_TRAVEL = 2.24;
const FOV = 28;
const REACH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const span = (value, from, to) => clamp((value - from) / (to - from));
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((2 - 2 * t) ** 3) / 2);
// Paper dropping open: it goes a little past flat and comes back.
const dropOpen = (t) => 1 + 1.7 * (t - 1) ** 3 + 0.7 * (t - 1) ** 2;

// ---------------------------------------------------------------------------
// 1. Letter: panels joined by their folds, like an accordion
// ---------------------------------------------------------------------------
const PANEL_ROWS = 18;

function createPanel() {
  const geometry = createPaper(evenly(PANEL_ROWS, 0, 1), 1, (at, across) => [
    (across * LETTER.width) / 2, -at * PANEL, 0, (across + 1) / 2, 1 - at,
  ]);
  geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const front = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial(worn));
  const reverse = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ ...worn, side: THREE.BackSide }));
  [front, reverse].forEach((mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });
  return { geometry, front, reverse };
}

// ---------------------------------------------------------------------------
// 2. The scene
// ---------------------------------------------------------------------------
export function createLetterScene(canvas, address, art) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };

  const sun = addRoom(scene);

  const { envelope, front, depth, rest, setFlap, setSeal } = createEnvelope(renderer, art, address, toTexture);

  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH * 2, HEIGHT * 2.3),
    new THREE.MeshBasicMaterial({ map: toTexture(paintShade()), transparent: true, depthWrite: false }),
  );
  shade.renderOrder = -1;
  scene.add(envelope, shade);

  // The flowers rest behind the envelope, under its shadow.
  const flowers = new THREE.Group();
  const stem = art.flowers.naturalWidth / art.flowers.naturalHeight;
  const bunch = new THREE.Mesh(
    new THREE.PlaneGeometry(stem, 1),
    new THREE.MeshBasicMaterial({ map: toTexture(art.flowers), transparent: true, depthWrite: false }),
  );
  const under = new THREE.Mesh(
    new THREE.PlaneGeometry(stem * 1.4, 1.4),
    new THREE.MeshBasicMaterial({ map: toTexture(paintShade(art.flowers)), transparent: true, depthWrite: false }),
  );
  under.position.set(0.02, -0.035, -0.05);
  under.renderOrder = -3;
  bunch.renderOrder = -2;
  flowers.add(under, bunch);
  scene.add(flowers);

  const letter = new THREE.Group();
  let panels = [];
  let backs = [];
  scene.add(letter);

  // Crumbs of wax that jump when it breaks
  const crumbs = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(1), new THREE.MeshLambertMaterial({ color: '#7d1a18' }), 34,
  );
  crumbs.frustumCulled = false;
  crumbs.visible = false;
  scene.add(crumbs);
  const pieces = Array.from({ length: crumbs.count }, () => ({ life: 0, spin: new THREE.Vector3() }));
  const crumb = new THREE.Object3D();

  const view = { width: 1, height: 1, unit: 100, distance: 12 };
  const reading = { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  const inEnvelope = new THREE.Vector3();
  const carried = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  const across = new THREE.Vector3(1, 0, 0);
  const lean = new THREE.Euler();
  const [along, up] = [new THREE.Vector3(), new THREE.Vector3()];

  // `unfold(i)` is how open the fold between two panels is, from 0 to 1.
  function setPanels(unfold) {
    const slack = 0.03 / panels.length;
    let angle = 0;
    let y = 0;
    let z = 0;
    panels.forEach(({ geometry }, i) => {
      let bow = 0;
      if (i) {
        const fold = (Math.PI - slack) * (1 - unfold(i));
        angle += i % 2 ? fold : -fold;
        // Paper gives a little while it swings.
        bow = Math.sin(clamp(fold, 0, Math.PI)) * 0.07 * PANEL * (i % 2 ? -1 : 1);
      }
      const down = -Math.cos(angle);
      const away = -Math.sin(angle);
      const { position, normal } = geometry.attributes;
      for (let row = 0; row <= PANEL_ROWS; row += 1) {
        const part = row / PANEL_ROWS;
        const lift = Math.sin(part * Math.PI) * bow;
        const slope = (Math.cos(part * Math.PI) * Math.PI * bow) / PANEL;
        const length = Math.hypot(1, slope);
        for (let column = 0; column < 2; column += 1) {
          const k = row * 2 + column;
          position.setY(k, y + down * part * PANEL + away * lift);
          position.setZ(k, z + away * part * PANEL - down * lift);
          normal.setXYZ(k, 0, (away - down * slope) / length, (-down - away * slope) / length);
        }
      }
      position.needsUpdate = true;
      normal.needsUpdate = true;
      y += down * PANEL;
      z += away * PANEL;
    });
  }

  let flapPose = '';
  let held = rest;
  let foldPose = -1;

  return {
    view,

    // How big things are on this window
    resize() {
      view.width = canvas.clientWidth || 1;
      view.height = canvas.clientHeight || 1;
      view.unit = envelopeUnit(view.width, view.height);
      view.distance = view.height / (REACH * view.unit);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(view.width, view.height, false);
      camera.aspect = view.width / view.height;
      camera.position.z = view.distance;
      camera.updateProjectionMatrix();
    },

    // `box` is where the real text is on the window: the letter ends up there.
    setSheet(box, pictures, count) {
      const plain = (i) => (i === 0 || i === count - 1 ? i : `inside ${i % 2}`);
      if (backs.length !== count) {
        new Set(backs).forEach((texture) => texture.dispose());
        const size = { width: 512, height: 512 * LETTER.fold, density: 1 };
        const kinds = new Map();
        backs = Array.from({ length: count }, (_, i) => {
          if (!kinds.has(plain(i))) kinds.set(plain(i), toTexture(paintPanel(art, [], size, i, count)));
          return kinds.get(plain(i));
        });
      }
      while (panels.length < count) {
        const panel = createPanel();
        letter.add(panel.front, panel.reverse);
        panels.push(panel);
      }
      panels.splice(count).forEach(({ geometry, front, reverse }) => {
        letter.remove(front, reverse);
        geometry.dispose();
        if (front.userData.own) front.material.map.dispose();
        front.material.dispose();
        reverse.material.dispose();
      });
      panels.forEach(({ front: page, reverse }, i) => {
        if (page.userData.own) page.material.map.dispose();
        page.userData.own = Boolean(pictures[i]);
        page.material.map = pictures[i] ? toTexture(pictures[i]) : backs[i];
        page.material.needsUpdate = true;
        reverse.material.map = backs[i];
        reverse.material.needsUpdate = true;
        renderer.initTexture(page.material.map);
      });
      const unit = box.width / LETTER.width;
      reading.position.set(
        (box.left + box.width / 2 - view.width / 2) / unit,
        (view.height / 2 - box.top) / unit,
        view.distance - view.height / (REACH * unit),
      );
      foldPose = -1;
    },

    // `spin` is how it has been turned. `nod` moves it a little, over that.
    pose({
      time, spin, nod, lookX, lookY, crack, apart, strain, flap, curl, pull, read, still,
    }) {
      const seconds = still ? 0 : time / 1000;
      const calm = 1 - smooth(clamp(read * 2));
      const fall = span(read, 0.02, 0.56) ** 2;
      const halfView = view.height / view.unit / 2;

      envelope.visible = fall < 1;
      envelope.position.set(
        0,
        Math.sin(seconds * 0.9) * 0.045 * calm - 0.4 * smooth(clamp(flap)) - 0.52 * smooth(clamp(pull))
          - fall * (halfView + 3),
        -fall * 0.8,
      );
      const facing = 1 - 2 * (spin.x ** 2 + spin.y ** 2);
      lean.set(
        nod[0] + lookY * 0.2 + Math.sin(seconds * 0.63 + 1) * 0.025 * calm - fall * 0.7,
        nod[1] + lookX * 0.3 + Math.sin(seconds * 0.5) * 0.045 * calm,
        Math.sin(seconds * 0.7 + 0.5) * 0.012 * calm - lookX * 0.03 + fall * 0.3
          + 0.05 * (1 - smooth(clamp(flap * 1.6))) * facing ** 2,
      );
      // It trembles under the thumb.
      if (strain && !still) {
        envelope.position.z -= strain * 0.05;
        lean.z += Math.sin(seconds * 71) * 0.0035 * strain * (0.4 + crack);
        lean.y += Math.sin(seconds * 57 + 2) * 0.005 * strain * (0.4 + crack);
      }
      envelope.quaternion.setFromEuler(lean).multiply(spin);
      const flat = `${flap.toFixed(4)} ${curl.toFixed(3)}`;
      if (flat !== flapPose) {
        flapPose = flat;
        held = setFlap(flap, curl);
      }
      front.value = crack;
      depth.visible = crack > 0 && apart < 0.12;
      setSeal(held, apart, strain);

      // Its shadow is as wide and as tall as what the light finds.
      along.set(1, 0, 0).applyQuaternion(envelope.quaternion);
      up.set(0, 1, 0).applyQuaternion(envelope.quaternion);
      const width = Math.hypot(along.x, (up.x * HEIGHT) / WIDTH);
      const height = Math.hypot(up.y, (along.y * WIDTH) / HEIGHT);
      shade.position.set(0.12 + lookX * 0.1, envelope.position.y - 0.42, -1.5);
      shade.scale.set(0.4 + 0.6 * width, (0.4 + 0.6 * height) * (1 + 0.4 * smooth(clamp(flap)) * calm), 1);
      shade.material.opacity = calm * 0.85;

      // Across the corner of the envelope, or above it on a narrow window. They
      // make room for the flap, and drop after the envelope.
      const wide = smooth(clamp((view.width / view.unit - 4.2) / 2.4));
      const aside = smooth(clamp(flap)) * wide;
      const drop = span(read, 0.08, 0.6) ** 2;
      flowers.visible = drop < 1;
      flowers.position.set(
        0.42 + 1.55 * wide + aside * 0.55 - lookX * 0.05,
        1.02 - 0.37 * wide - aside * 0.35 + Math.sin(seconds * 0.8 + 2) * 0.02 - drop * (halfView * 1.2 + 4),
        -1.75,
      );
      flowers.rotation.z = -0.34 - 0.42 * wide - aside * 0.12 + Math.sin(seconds * 0.55) * 0.012 - drop * 0.4;
      flowers.scale.setScalar(3.1 + 0.55 * wide);

      // From inside the envelope to the place of the real text
      envelope.updateMatrixWorld();
      inEnvelope.set(0, LETTER_TOP + pull * LETTER_TRAVEL, 0);
      envelope.localToWorld(inEnvelope);
      const move = easeInOut(span(read, 0, 0.7));
      // The envelope drops, but it lets go of the letter first.
      inEnvelope.y += fall * (halfView + 3);
      letter.position.lerpVectors(inEnvelope, reading.position, move);
      letter.position.z += Math.sin(move * Math.PI) * 0.35;
      carried.copy(envelope.quaternion).slerp(reading.rotation, clamp(move * 1.4));
      tilt.setFromAxisAngle(across, -0.3 * Math.sin(move * Math.PI));
      letter.quaternion.copy(tilt).multiply(carried);

      if (read !== foldPose) {
        foldPose = read;
        const folds = Math.max(1, panels.length - 1);
        setPanels((i) => {
          const from = 0.26 + (0.26 * (i - 1)) / folds;
          const part = span(read, from, from + 0.46);
          return part >= 1 ? 1 : dropOpen(part);
        });
      }
      // The light follows the letter, so its folds have shadows too.
      sun.shadow.camera.top = 3.6 + 2 * move;
      sun.target.position.set(0, -1.2 * move, letter.position.z * move);
      sun.position.set(-3.4, 6.2 - 1.2 * move, 7.4 + letter.position.z * move);
    },

    // From along the crack
    burst() {
      crumbs.visible = true;
      pieces.forEach((piece) => {
        const x = (Math.random() * 2 - 1) * SEAL_RADIUS * 0.9;
        const away = Math.random() < 0.5 ? -1 : 1;
        Object.assign(piece, {
          life: 1,
          x,
          y: rest.y + envelope.position.y + crackAt(x),
          z: 0.2,
          speedX: x * 1.6 + (Math.random() - 0.5) * 1.1,
          speedY: away * (0.3 + Math.random() * 0.9) + 0.7,
          speedZ: 0.4 + Math.random() * 1.3,
          size: 0.009 + 0.026 * Math.random() ** 2.4,
        });
        piece.spin.set(Math.random(), Math.random(), Math.random()).multiplyScalar(14);
      });
    },

    moveCrumbs(seconds) {
      if (!crumbs.visible) return;
      let left = false;
      pieces.forEach((piece, i) => {
        piece.life = Math.max(0, piece.life - seconds * 0.95);
        piece.speedY -= seconds * 6.5;
        piece.x += piece.speedX * seconds;
        piece.y += piece.speedY * seconds;
        piece.z += piece.speedZ * seconds;
        crumb.position.set(piece.x, piece.y, piece.z);
        crumb.rotation.set(piece.spin.x * piece.life, piece.spin.y * piece.life, piece.spin.z * piece.life);
        crumb.scale.setScalar(piece.size * Math.min(1, piece.life * 5));
        crumb.updateMatrix();
        crumbs.setMatrixAt(i, crumb.matrix);
        left ||= piece.life > 0;
      });
      crumbs.instanceMatrix.needsUpdate = true;
      crumbs.visible = left;
    },

    // What there is under a point of the window: the wax, the rest of the
    // envelope, or nothing. `flap` counts the flap when it stands up.
    spot(x, y, flap, pull) {
      const ray = new THREE.Vector3((x / view.width) * 2 - 1, 1 - (y / view.height) * 2, 0.5)
        .unproject(camera).sub(camera.position);
      const inverse = envelope.matrixWorld.clone().invert();
      const from = camera.position.clone().applyMatrix4(inverse);
      const direction = ray.transformDirection(inverse);
      if (Math.abs(direction.z) < 0.05) return 'envelope';
      const point = from.addScaledVector(direction, -from.z / direction.z);
      if (Math.hypot(point.x, point.y - rest.y) < SEAL_RADIUS * 1.25) return 'seal';
      const top = HEIGHT / 2 + Math.max(flap > 0.5 ? FLAP : 0, pull * LETTER_TRAVEL);
      const near = Math.abs(point.x) < WIDTH / 2 + 0.15 && point.y > -HEIGHT / 2 - 0.15 && point.y < top + 0.15;
      return near ? 'envelope' : null;
    },

    // The flap that has its tip `units` above where it is with `open`
    flapFrom(open, units) {
      const last = tipHeights.length - 1;
      const place = clamp(open) * last;
      const i = Math.min(last - 1, Math.floor(place));
      const goal = tipHeights[i] + (tipHeights[i + 1] - tipHeights[i]) * (place - i) + units;
      const next = tipHeights.findIndex((height) => height > goal);
      if (next < 0) return 1;
      if (!next) return 0;
      return (next - 1 + (goal - tipHeights[next - 1]) / (tipHeights[next] - tipHeights[next - 1])) / last;
    },
    travel: LETTER_TRAVEL,

    compile: () => renderer.compileAsync(scene, camera),
    render: () => renderer.render(scene, camera),
  };
}
