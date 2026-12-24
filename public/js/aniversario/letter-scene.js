import * as THREE from '../../assets/librerias/three.module.min.js';
import { cutLining, paintAddress, paintPanel, paintShade } from './letter-paint.js';

// The envelope and the letter, in 3D. This file only knows how they look for a
// given pose; carta.js decides the pose.
//
// The seal faces the viewer without any turn, and the address at half a turn. Lengths
// are in scene units: the envelope is 3.24 wide. The paper comes in pictures,
// painted with this much room around the envelope for its worn edges.

const WIDTH = 3.24;
const HEIGHT = 2.28;
const MARGIN = 0.06;
const FLAP = 1.34;
const FLAP_OPEN = Math.PI * 1.04;
// What the tip gets ahead of the fold when the flap is lifted
const PEEL = 0.85;
const SEAL_RADIUS = 0.45;
// The wax breaks right at the tip of the flap: one half goes with it and the
// other one stays on the envelope.
const SEAL_AT = FLAP - 0.02;
const STIFF = FLAP - 0.51;
export const LETTER = { width: 2.92, fold: 0.7 };
const PANEL = LETTER.width * LETTER.fold;
const LETTER_TOP = HEIGHT / 2 - 0.12;
const LETTER_TRAVEL = 2.24;
const FOV = 28;
const REACH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const span = (value, from, to) => clamp((value - from) / (to - from));
const smooth = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((2 - 2 * t) ** 3) / 2);
// Paper dropping open: it goes a little past flat and comes back.
const dropOpen = (t) => 1 + 1.7 * (t - 1) ** 3 + 0.7 * (t - 1) ** 2;

// ---------------------------------------------------------------------------
// 1. Envelope
// ---------------------------------------------------------------------------

// Half the width of a pointed flap with a round tip, at a distance from its fold
function flapProfile(half, length, radius) {
  let tip = length;
  let slant = 0;
  for (let i = 0; i < 6; i += 1) {
    slant = Math.atan(half / tip);
    tip = length + radius / Math.sin(slant) - radius;
  }
  const center = tip - radius / Math.sin(slant);
  const turn = tip - (radius * Math.cos(slant) ** 2) / Math.sin(slant);
  const widthAt = (at) => (at < turn
    ? half * (1 - at / tip) + Math.sin((at / turn) * Math.PI) * 0.03
    : Math.sqrt(Math.max(0, radius ** 2 - (at - center) ** 2)));
  // More rows on the tip, where it curves the most
  const rows = [];
  for (let i = 0; i < 44; i += 1) rows.push((turn * i) / 44);
  const from = Math.asin(clamp((turn - center) / radius, -1, 1));
  for (let i = 0; i <= 14; i += 1) rows.push(center + radius * Math.sin(from + (Math.PI / 2 - from) * (i / 14)));
  return { rows, widthAt };
}

// A grid of paper. `place(at, across)` gives each point, and `across` goes from
// -1 to 1.
function createPaper(rows, columns, place) {
  const positions = [];
  const uvs = [];
  const indices = [];
  rows.forEach((at, row) => {
    for (let column = 0; column <= columns; column += 1) {
      const [x, y, z, u, v] = place(at, (column / columns) * 2 - 1);
      positions.push(x, y, z);
      uvs.push(u, v);
      if (row && column) {
        const d = row * (columns + 1) + column;
        const b = d - columns - 1;
        indices.push(b - 1, d - 1, b, b, d - 1, d);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const evenly = (count, from, to) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
const planar = (x, y) => [
  (x + WIDTH / 2 + MARGIN) / (WIDTH + MARGIN * 2), (y + HEIGHT / 2 + MARGIN) / (HEIGHT + MARGIN * 2),
];
const pillow = (x, y) => (1 - (2 * x / WIDTH) ** 2) * (1 - (2 * y / HEIGHT) ** 2);
// The pocket stands up from the folds of its sides and of its bottom, and goes
// down again under the fold of the flap.
function pocketAt(x, y) {
  const edge = Math.min(WIDTH / 2 - Math.abs(x), y + HEIGHT / 2, (HEIGHT / 2 - y) * 1.6);
  return -0.036 + 0.056 * smooth(clamp(edge / 0.2)) + 0.02 * pillow(x, y);
}

// Each piece is a little larger than its paper: the picture cuts the edge.
const SPARE = 0.03;
const topFlap = flapProfile(WIDTH / 2 + SPARE, FLAP + SPARE, 0.17);

function createEnvelopeGeometries() {
  const back = createPaper(evenly(20, HEIGHT / 2 - 0.002, -HEIGHT / 2 - MARGIN), 28, (y, across) => {
    const x = across * (WIDTH / 2 + MARGIN);
    return [x, y, -0.04 - 0.03 * pillow(x, y), ...planar(x, y)];
  });
  const side = flapProfile(HEIGHT / 2 + 0.06 + SPARE, WIDTH / 2 + 0.02 + SPARE * 2, 0.23);
  const sides = [-1, 1].map((hand) => createPaper(side.rows, 22, (at, across) => {
    const x = hand * (WIDTH / 2 + SPARE - at);
    const y = across * side.widthAt(at) * -hand;
    return [x, y, pocketAt(x, y), ...planar(x, y)];
  }));
  const bottom = flapProfile(WIDTH / 2 + 0.05 + SPARE, HEIGHT / 2 + 0.16 + SPARE * 2, 0.25);
  const front = createPaper(bottom.rows, 30, (at, across) => {
    const x = -across * bottom.widthAt(at);
    const y = at - SPARE - HEIGHT / 2;
    return [x, y, pocketAt(x, y) + 0.006 + 0.008 * clamp(at / 0.2), ...planar(x, y)];
  });
  const flap = createPaper(topFlap.rows, 26, (at, across) => {
    const x = across * topFlap.widthAt(at);
    return [x, HEIGHT / 2 - at, 0, ...planar(x, HEIGHT / 2 - at)];
  });
  return { back, sides, front, flap };
}

// The flap as a curve seen from the side: where each row is and the angle of
// the paper there, from 0 (hanging down, closed) to past half a turn. The paper
// bends as it is lifted: the tip goes first, with its piece of wax, and the
// bend travels up to the fold. `curl` is what it gives when it moves fast.
function flapCurve(open, curl = 0) {
  const { rows } = topFlap;
  const points = [];
  let y = HEIGHT / 2;
  let z = -0.032;
  rows.forEach((at, i) => {
    const along = clamp(at / STIFF);
    const lifted = smooth(clamp(open * (1 + PEEL) - PEEL * (1 - along)));
    // Closed, it climbs over the pocket as soon as it leaves the fold.
    const angle = lifted * (FLAP_OPEN - 0.12 * along) + curl * along ** 1.4
      + (1 - lifted) * (1.25 * Math.exp(-at / 0.06) + 0.03);
    if (i) {
      const step = at - rows[i - 1];
      const middle = (angle + points[i - 1].angle) / 2;
      y -= Math.cos(middle) * step;
      z += Math.sin(middle) * step;
    }
    points.push({ y, z, angle });
  });
  return points;
}

const sealRow = topFlap.rows.findIndex((at) => at >= SEAL_AT);
const tipHeights = evenly(80, 0, 1).map((open) => flapCurve(open)[sealRow].y);

// ---------------------------------------------------------------------------
// 2. Seal: a drop of wax pressed with a stamp, made of the two halves it will
//    break into
// ---------------------------------------------------------------------------

// The edge the wax took when it was pressed
const waxEdge = (angle) => SEAL_RADIUS * (1 + 0.04 * Math.sin(angle * 3 + 0.6)
  + 0.032 * Math.sin(angle * 5 + 2.1) + 0.016 * Math.sin(angle * 8 + 4));

// A flat bottom inside a round rim. The snake and its shield are too fine for
// the geometry: they come in the pictures of the wax.
function waxHeight(x, y) {
  const angle = Math.atan2(y, x);
  const part = Math.min(1, Math.hypot(x, y) / waxEdge(angle));
  const top = 0.128 + 0.014 * Math.sin(angle * 4 + 1.3);
  if (part > 0.86) return top * Math.sqrt(Math.max(0, 1 - ((part - 0.86) / 0.14) ** 2));
  return 0.062 + (top - 0.062) * smooth(clamp((part - 0.735) / 0.125));
}

// Where it breaks: a jagged line, more or less level
const teeth = [0, 0.3, -0.5, 0.2, 0.75, -0.2, 0.35, -0.8, -0.1, 0.55, 0.1, 0.9, 0.2, -0.45, 0.25, -0.7, -0.05, 0.6, -0.3, 0];
function crackAt(x) {
  const place = clamp((x / SEAL_RADIUS + 1) / 2) * (teeth.length - 1);
  const i = Math.min(teeth.length - 2, Math.floor(place));
  return (teeth[i] + (teeth[i + 1] - teeth[i]) * (place - i)) * 0.03;
}

// Every column goes from a point of the crack to one of the edge.
// `give` is how much of the opening of the crack each point takes.
function createWaxHalf(side) {
  const columns = 150;
  const rows = 48;
  const positions = [];
  const normals = [];
  const uvs = [];
  const give = [];
  const indices = [];
  const point = (x, y, z, normal, yielding) => {
    positions.push(x, y, z);
    normals.push(...normal);
    uvs.push(x / SEAL_RADIUS / 2 + 0.5, y / SEAL_RADIUS / 2 + 0.5);
    give.push(yielding * side);
    return give.length - 1;
  };
  const quad = (a, b, c, d, flip) => indices.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
  const slope = 0.0025;
  const right = waxEdge(0);
  const left = waxEdge(Math.PI);
  const base = evenly(columns, 0, 1).map((part) => {
    const angle = part * Math.PI * side;
    const x = -left + ((left + right) * (1 + Math.cos(angle))) / 2;
    return { x, y: crackAt(x) * Math.sin(part * Math.PI) ** 0.3, angle };
  });
  const flip = side < 0;
  base.forEach(({ x, y, angle }, column) => {
    const edge = waxEdge(angle);
    for (let row = 0; row <= rows; row += 1) {
      // Closer together on the rim, which is round
      const part = 1 - (1 - row / rows) ** 1.5;
      const px = x + (Math.cos(angle) * edge - x) * part;
      const py = y + (Math.sin(angle) * edge - y) * part;
      const dx = (waxHeight(px + slope, py) - waxHeight(px - slope, py)) / (slope * 2);
      const dy = (waxHeight(px, py + slope) - waxHeight(px, py - slope)) / (slope * 2);
      const length = Math.hypot(dx, dy, 1);
      point(px, py, waxHeight(px, py), [-dx / length, -dy / length, 1 / length], Math.max(0, 1 - part / 0.16) ** 2);
      if (column && row) {
        const d = column * (rows + 1) + row;
        quad(d - rows - 2, d - rows - 1, d - 1, d, flip);
      }
    }
  });
  const skin = indices.length;
  // The broken face, and the side that was stuck to the paper
  base.forEach(({ x, y, angle }, column) => {
    const edge = waxEdge(angle);
    const top = point(x, y, waxHeight(x, y), [0, -side, 0], 1);
    point(x, y, 0, [0, -side, 0], 1);
    point(x, y, 0, [0, 0, -1], 1);
    point(Math.cos(angle) * edge, Math.sin(angle) * edge, 0, [0, 0, -1], 0);
    if (column) {
      quad(top - 4, top - 3, top, top + 1, flip);
      quad(top - 2, top - 1, top + 2, top + 3, flip);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('give', new THREE.Float32BufferAttribute(give, 1));
  geometry.setIndex(indices);
  geometry.addGroup(0, skin, 0);
  geometry.addGroup(skin, indices.length - skin, 1);
  return geometry;
}

// A strip along the crack, under the wax
function createCrackBed() {
  const geometry = createPaper(evenly(60, 0, 1), 1, (at, across) => {
    const x = (at * 2 - 1) * SEAL_RADIUS * 0.93;
    return [x, crackAt(x) - across * 0.02, 0.05, 0, 0];
  });
  return geometry;
}

// The crack runs from left to right, and it is wider where it started.
function crackOpen(material, front) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.front = front;
    shader.vertexShader = `attribute float give;\nuniform float front;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float cracked = front * 1.1 - (position.x / ${SEAL_RADIUS.toFixed(3)} + 1.0) * 0.5;
      transformed.y += give * clamp(cracked * 0.05, 0.0, 0.0085);`,
    );
  };
  return material;
}

// A few bright windows for the wax to reflect
function createStudio(renderer) {
  const studio = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const add = (color, level, size, position, side = THREE.FrontSide) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(level), side });
    const mesh = new THREE.Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    studio.add(mesh);
  };
  add('#c9a093', 0.4, [20, 20, 20], [0, 0, 0], THREE.BackSide);
  add('#fff4e6', 9, [5, 3, 0.2], [-4, 6, 6]);
  add('#ffffff', 3.4, [0.2, 6, 3], [8, 1, 3]);
  add('#ff9d86', 1.2, [8, 0.2, 6], [0, -8, 2]);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  studio.traverse((child) => child.material?.dispose());
  box.dispose();
  return texture;
}

// ---------------------------------------------------------------------------
// 3. Letter: panels joined by their folds, like an accordion
// ---------------------------------------------------------------------------
const PANEL_ROWS = 18;

function createPanel(worn) {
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
// 4. The scene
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

  // Paper that faces the viewer gets exactly its own color: that is what lets
  // the 3D letter turn into the real text without a change of tone. The sky has
  // the color of the shadows, a warm brown, and the sun adds the rest.
  const room = [0.68, 0.56, 0.5];
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.position.set(-3.4, 6.2, 7.4);
  sun.color.setRGB(...room.map((level) => 1 - level));
  sun.intensity = Math.PI / (sun.position.z / sun.position.length());
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 4.5;
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.6, bottom: -3.2, near: 2, far: 20 });
  const sky = new THREE.AmbientLight('#ffffff', Math.PI);
  sky.color.setRGB(...room);
  scene.add(sun, sun.target, sky);

  // Worn paper: its picture says where it ends, half way through its fade. The
  // edge is drawn there, one pixel wide at any size. Part of it is coverage and
  // part of it is transparency, so that what is behind shows through in any
  // order; that is why there is a square root.
  const worn = {
    alphaTest: 0.5,
    alphaToCoverage: true,
    transparent: true,
    onBeforeCompile(shader) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
        float slope = length(vec2(dFdx(diffuseColor.a), dFdy(diffuseColor.a)));
        diffuseColor.a = sqrt(clamp((diffuseColor.a - 0.5) / max(slope, 0.0001) + 0.5, 0.0, 1.0));
        if (diffuseColor.a == 0.0) discard;`);
    },
  };
  const creases = toTexture(art.creases, false);
  const paperLike = (options) => new THREE.MeshLambertMaterial({
    ...worn, normalMap: creases, normalScale: new THREE.Vector2(0.75, 0.75), ...options,
  });
  const outside = toTexture(paintAddress(art, WIDTH + MARGIN * 2, address));
  // Seen from behind
  outside.wrapS = THREE.RepeatWrapping;
  outside.repeat.x = -1;
  outside.offset.x = 1;

  const envelope = new THREE.Group();
  const shapes = createEnvelopeGeometries();
  const add = (geometry, material, casts = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    envelope.add(mesh);
    return mesh;
  };
  // Lined with an old newspaper, which does not get to the folds
  add(shapes.back, paperLike({ map: toTexture(cutLining(art.news, art.back, { mirrored: true, glue: 0.96 })) }));
  add(shapes.back, paperLike({ map: outside, side: THREE.BackSide }), false);
  const sides = paperLike({ map: toTexture(art.sides), side: THREE.DoubleSide });
  shapes.sides.forEach((geometry) => add(geometry, sides));
  // Both fold on the same corners, and this one is always over the sides.
  add(shapes.front, paperLike({
    map: toTexture(art.front), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
  }));
  add(shapes.flap, paperLike({ map: toTexture(art.flap) }));
  add(shapes.flap, paperLike({ map: toTexture(cutLining(art.news, art.flap, { glue: 0.93, flipped: true })), side: THREE.BackSide }));
  shapes.flap.attributes.position.setUsage(THREE.DynamicDrawUsage);

  const front = { value: 0 };
  const wax = crackOpen(new THREE.MeshPhysicalMaterial({
    color: '#c0a3a0',
    map: toTexture(art.wax),
    normalMap: toTexture(art.stamped, false),
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.4,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    envMap: createStudio(renderer),
    envMapIntensity: 0.6,
  }), front);
  const wound = crackOpen(new THREE.MeshLambertMaterial({ color: '#8a2a22', side: THREE.DoubleSide }), front);
  const [upper, lower] = [1, -1].map((side) => {
    const half = add(createWaxHalf(side), [wax, wound]);
    half.rotation.order = 'XYZ';
    return half;
  });
  // What can be seen through the crack: the dark
  const depth = new THREE.Mesh(createCrackBed(), new THREE.MeshBasicMaterial({ color: '#2a0706', side: THREE.DoubleSide }));
  lower.add(depth);
  // Where the seal is while the envelope is closed
  const rest = flapCurve(0)[sealRow];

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

  function setFlap(open, curl) {
    const curve = flapCurve(open, curl);
    const { position } = shapes.flap.attributes;
    const columns = position.count / curve.length;
    curve.forEach(({ y, z }, row) => {
      for (let column = 0; column < columns; column += 1) {
        position.setY(row * columns + column, y);
        position.setZ(row * columns + column, z);
      }
    });
    position.needsUpdate = true;
    shapes.flap.computeVertexNormals();

    return curve[sealRow];
  }

  // `apart` goes from 0, one piece, to 1, broken; `strain` is the thumb on it.
  function setSeal(held, apart, strain) {
    const level = 1 - strain * 0.1;
    [[upper, held, 1], [lower, rest, -1]].forEach(([half, { y, z, angle }, side]) => {
      const out = 0.004 + apart * 0.012;
      const slip = side * 0.022 * apart;
      half.position.set(
        side * 0.012 * apart,
        y + Math.sin(angle) * out + Math.cos(angle) * slip,
        z + Math.cos(angle) * out - Math.sin(angle) * slip,
      );
      half.rotation.set(-angle, 0, 0.03 + side * 0.055 * apart);
      half.scale.set(1, 1, level);
    });
  }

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
      // Room for the open flap, and for the button on a phone lying down
      view.unit = Math.min(
        (view.width * 0.86) / WIDTH, (view.height * 0.5) / HEIGHT, (view.height - 110) / (HEIGHT + FLAP + 0.2), 240,
      );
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
        const panel = createPanel(worn);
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
