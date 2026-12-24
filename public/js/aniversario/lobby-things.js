import * as THREE from '../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from './heart-lock.js';
import { createEnvelope, createPaper, evenly } from './letter-envelope.js';

// The things that go around the heart, one for each part of the web. All of
// them are about one unit tall or wide and look at the viewer.
//
// Each one says which `materials` it has, for the scene to fade them, and how
// it lives when it is at the front: `live(time, level)`, with a level from 0,
// asleep, to 1.

const SERIF = 'italic 400 {}px "Instrument Serif", Georgia, serif';
const BLACK = '400 {}px "Archivo Black", sans-serif';
const PLUM = '#431a3d';
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// 1. Shapes and pictures they share
// ---------------------------------------------------------------------------
function board(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

// The same numbers every time
function dice(seed) {
  let state = seed;
  return (from = 0, to = 1) => {
    state = (state * 16807) % 2147483647;
    return from + ((state - 1) / 2147483646) * (to - from);
  };
}

const HEART = 'M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z';
function drawHeart(context, x, y, scale, { fill, stroke, width = 4, dash } = {}) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  const path = new Path2D(HEART);
  if (fill) {
    context.fillStyle = fill;
    context.fill(path);
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = width / scale;
    context.lineJoin = 'round';
    if (dash) context.setLineDash(dash.map((value) => value / scale));
    context.stroke(path);
  }
  context.restore();
}

function rounded(width, height, radius, Kind = THREE.Shape) {
  const [x, y] = [width / 2, height / 2];
  const shape = new Kind();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0);
  shape.lineTo(x, y - radius);
  shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
  shape.lineTo(-x + radius, y);
  shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + radius);
  shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

// Faces that meet at a gentle angle share their normals, so that they reflect
// like one curved surface.
function soften(geometry, crease = 0.75) {
  const { position } = geometry.attributes;
  const spots = new Map();
  const faces = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const keyOf = (i) => [position.getX(i), position.getY(i), position.getZ(i)].map((value) => Math.round(value * 5e3)).join();
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    const face = b.clone().cross(c);
    face.unit = face.clone().normalize();
    faces.push(face);
    for (let k = i; k < i + 3; k += 1) {
      const key = keyOf(k);
      if (!spots.has(key)) spots.set(key, []);
      spots.get(key).push(face);
    }
  }
  const limit = Math.cos(crease);
  const normals = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const own = faces[Math.floor(i / 3)];
    a.set(0, 0, 0);
    spots.get(keyOf(i)).forEach((face) => { if (face.unit.dot(own.unit) > limit) a.add(face); });
    a.normalize().toArray(normals, i * 3);
  }
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// A flat piece with round edges. Its picture covers the whole front.
function slab(shape, depth, bevel, { size, segments = 4, curve = 10 } = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: curve,
  });
  geometry.translate(0, 0, -depth / 2);
  if (size) {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / size[0] + 0.5, position.getY(i) / size[1] + 0.5);
  }
  return soften(geometry);
}

export function createKit(renderer, studio, toTexture) {
  const { small, picture } = heartModel();
  const heartMap = toTexture(picture);
  return {
    renderer,
    studio,
    toTexture,
    heartMap,
    paper: (options) => new THREE.MeshLambertMaterial(options),
    // Enamel, plastic or metal: whatever reflects the room
    shiny: ({ color, ...options }) => new THREE.MeshPhysicalMaterial({
      color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.14, envMap: studio, envMapIntensity: 0.55, ...options,
    }),
    // A small enamel heart, `width` wide
    heart(width, flat = 1) {
      const mesh = new THREE.Mesh(small, createLacquer(heartMap));
      const scale = width / 3.79;
      mesh.scale.set(scale, scale, scale * flat);
      // Its middle is not where it turns.
      const holder = new THREE.Object3D();
      mesh.position.set(0.02 * scale, 0.143 * scale, 0);
      holder.add(mesh);
      return holder;
    },
  };
}

function gather(name, size) {
  const root = new THREE.Group();
  root.name = name;
  const add = (geometry, material, { at, turn, parent = root, casts = true } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    if (at) mesh.position.set(...at);
    if (turn) mesh.rotation.set(...turn);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  return { root, size, add };
}

// ---------------------------------------------------------------------------
// 2. The letter: its real envelope
// ---------------------------------------------------------------------------
function createLetter(kit, art) {
  const thing = gather('carta', [1.08, 0.78]);
  const { envelope, wax, rest, setFlap, setSeal } = createEnvelope(kit.renderer, art, null, kit.toTexture, kit.studio);
  setFlap(0, 0);
  setSeal(rest, 0, 0);
  // Groups are drawn in their own order: this one goes along with the rest.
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

// ---------------------------------------------------------------------------
// 3. The album: bound in cloth, with some photos that do not fit inside
// ---------------------------------------------------------------------------
function paintCloth() {
  const [canvas, context] = board(512, 640);
  const roll = dice(11);
  context.fillStyle = '#c4306c';
  context.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 640; i += 2) {
    context.fillStyle = `rgba(${roll() < 0.5 ? '70, 0, 36' : '255, 170, 205'}, ${roll(0.02, 0.12)})`;
    context.fillRect(0, i, 512, 1);
    if (i < 512) context.fillRect(i, 0, 1, 640);
  }
  const shade = context.createLinearGradient(0, 0, 70, 0);
  [[0, 0.34], [0.42, 0.1], [0.56, 0.34], [0.72, 0.05], [1, 0]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(70, 0, 36, ${alpha})`));
  context.fillStyle = shade;
  context.fillRect(0, 0, 70, 640);
  context.strokeStyle = '#ffd3a0';
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(84, 34, 392, 572, 14);
  context.stroke();
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(96, 46, 368, 548, 8);
  context.stroke();
  context.fillStyle = '#ffe3bd';
  context.textAlign = 'center';
  context.font = SERIF.replace('{}', 92);
  context.fillText('Nosotros', 280, 500);
  return canvas;
}

function paintLines(across) {
  const [canvas, context] = board(64, 64);
  context.fillStyle = '#fbf0e2';
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = 'rgba(150, 100, 90, .42)';
  for (let i = 3; i < 64; i += 7) context.fillRect(...(across ? [0, i, 64, 2] : [i, 0, 2, 64]));
  return canvas;
}

function paintPage(photo) {
  const [canvas, context] = board(384, 480);
  context.fillStyle = '#efe0cb';
  context.fillRect(0, 0, 384, 480);
  context.save();
  context.translate(196, 212);
  context.rotate(-0.05);
  context.shadowColor = 'rgba(90, 40, 40, .4)';
  context.shadowBlur = 12;
  context.shadowOffsetY = 4;
  context.fillStyle = '#fffaf4';
  context.fillRect(-138, -158, 276, 316);
  context.shadowColor = 'transparent';
  const crop = Math.min(photo.naturalWidth / 252, photo.naturalHeight / 262);
  context.drawImage(
    photo, (photo.naturalWidth - 252 * crop) / 2, (photo.naturalHeight - 262 * crop) / 2, 252 * crop, 262 * crop, -126, -146, 252, 262,
  );
  context.restore();
  context.fillStyle = PLUM;
  context.font = SERIF.replace('{}', 40);
  context.textAlign = 'center';
  context.fillText('nuestro primer año', 192, 438);
  return canvas;
}

function createAlbum(kit, { photo }) {
  const thing = gather('album', [0.84, 1.04]);
  const { add, root } = thing;
  const [width, height, thick] = [0.8, 1, 0.17];
  const cloth = kit.paper({ map: kit.toTexture(paintCloth()) });
  const bare = kit.paper({ color: '#b32a60' });
  const cover = slab(rounded(width, height, 0.03), 0.014, 0.008, { size: [width, height] });
  add(cover, [bare, bare], { at: [0, 0, -thick / 2] });
  const pages = [kit.paper({ map: kit.toTexture(paintLines()) }), kit.paper({ map: kit.toTexture(paintLines(true)) })];
  const first = kit.paper({ map: kit.toTexture(paintPage(photo)) });
  add(new THREE.BoxGeometry(width - 0.06, height - 0.07, thick - 0.03), [pages[0], pages[0], pages[1], pages[1], first, first], { at: [-0.012, 0, 0] });
  // The spine is round.
  const spine = new THREE.CylinderGeometry(thick / 2 + 0.012, thick / 2 + 0.012, height, 18, 1, false, Math.PI, Math.PI);
  add(spine, bare, { at: [-width / 2 + 0.004, 0, 0] }).scale.x = 0.55;

  const print = kit.paper({ color: '#fffaf4' });
  const scraps = kit.paper({ color: '#e58aa6' });
  [[0.14, 0.47, 0.02, 0.09], [-0.1, 0.455, -0.03, -0.07]].forEach(([x, y, z, lean]) => {
    add(new THREE.BoxGeometry(0.27, 0.16, 0.004), print, { at: [x, y, z], turn: [0, 0, lean] });
    add(new THREE.PlaneGeometry(0.235, 0.12), scraps, { at: [x, y - 0.012, z + 0.003], turn: [0, 0, lean], casts: false });
  });
  const ribbon = createPaper(evenly(6, 0, 1), 1, (at, across) => [
    across * 0.022, -at * 0.17, Math.sin(at * 3) * 0.02, 0, 0,
  ]);
  add(ribbon, kit.paper({ color: '#ff8fc4', side: THREE.DoubleSide }), { at: [0.12, -height / 2 + 0.02, 0.02] });

  const door = new THREE.Object3D();
  door.position.set(-width / 2, 0, thick / 2);
  root.add(door);
  add(cover, [cloth, bare], { at: [width / 2, 0, 0], parent: door });
  const emblem = kit.heart(0.34, 0.42);
  emblem.position.set(width / 2 + 0.045, 0.12, 0.022);
  door.add(emblem);
  thing.live = (time, level) => {
    door.rotation.y = -level * (0.62 + 0.05 * Math.sin(time * 1.7));
    emblem.scale.setScalar(1 + level * 0.05 * Math.sin(time * 3.4));
  };
  return thing;
}

// ---------------------------------------------------------------------------
// 4. Three years: a map with a pin for each one
// ---------------------------------------------------------------------------
const PINS = [[-0.4, -0.13], [0.03, 0.02], [0.37, 0.21]];

function paintMap() {
  const [canvas, context] = board(1024, 704);
  const roll = dice(23);
  const place = ([x, y]) => [(x / 1.24 + 0.5) * 1024, (0.5 - y / 0.86) * 704];
  context.fillStyle = '#f7ead0';
  context.fillRect(0, 0, 1024, 704);
  const blob = (x, y, radius, color) => {
    context.fillStyle = color;
    context.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const angle = (i / 40) * TAU;
      const reach = radius * (1 + 0.16 * Math.sin(angle * 3 + x) + 0.1 * Math.sin(angle * 5 + y));
      context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8);
    }
    context.fill();
  };
  blob(140, 130, 130, '#cfe0b4');
  blob(760, 560, 170, '#cfe0b4');
  blob(520, 96, 74, '#dbe8c2');
  context.lineCap = 'round';
  context.strokeStyle = '#a9d3dc';
  context.lineWidth = 62;
  context.beginPath();
  context.moveTo(-40, 470);
  context.bezierCurveTo(200, 340, 300, 660, 520, 520);
  context.bezierCurveTo(700, 400, 640, 260, 1080, 330);
  context.stroke();
  // Streets, the edge first and then the white
  const streets = [];
  for (let i = 0; i < 9; i += 1) streets.push([[i * 128 + roll(-30, 30), -20], [i * 128 + roll(-70, 70), 724]]);
  for (let i = 0; i < 6; i += 1) streets.push([[-20, i * 132 + roll(-20, 30)], [1044, i * 132 + roll(-60, 60)]]);
  [['#dcc7a0', 15], ['#fffaf0', 10]].forEach(([color, width]) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    streets.forEach(([from, to]) => {
      context.beginPath();
      context.moveTo(...from);
      context.quadraticCurveTo((from[0] + to[0]) / 2 + 26, (from[1] + to[1]) / 2 - 18, ...to);
      context.stroke();
    });
  });
  const [a, b, c] = PINS.map(place);
  context.strokeStyle = '#d11c6f';
  context.lineWidth = 11;
  context.setLineDash([26, 20]);
  context.beginPath();
  context.moveTo(...a);
  context.bezierCurveTo(a[0] + 90, a[1] - 190, b[0] - 150, b[1] + 130, ...b);
  context.bezierCurveTo(b[0] + 120, b[1] - 110, c[0] - 170, c[1] + 60, ...c);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = PLUM;
  context.textAlign = 'center';
  context.font = SERIF.replace('{}', 58);
  [['año uno', a], ['año dos', b], ['año tres', c]].forEach(([word, [x, y]]) => {
    context.lineWidth = 12;
    context.strokeStyle = '#f7ead0';
    context.lineJoin = 'round';
    context.strokeText(word, x + 8, y + 76);
    context.fillText(word, x + 8, y + 76);
  });
  // The folds catch some light on one side and lose it on the other.
  [1, 2, 3].forEach((fold) => {
    const x = fold * 256;
    const light = context.createLinearGradient(x - 60, 0, x + 60, 0);
    const [dark, clear] = ['rgba(110, 66, 40, .26)', 'rgba(255, 255, 255, .4)'];
    [[0, 'rgba(110, 66, 40, 0)'], [0.49, fold % 2 ? dark : clear], [0.51, fold % 2 ? clear : dark], [1, 'rgba(255, 255, 255, 0)']]
      .forEach(([at, color]) => light.addColorStop(at, color));
    context.fillStyle = light;
    context.fillRect(x - 60, 0, 120, 704);
  });
  return canvas;
}

function createMap(kit) {
  const thing = gather('mapa', [1.24, 0.9]);
  const zig = (across) => {
    const place = ((across + 1) / 2) * 4;
    return (Math.abs((place % 2) - 1) - 0.5) * 0.11;
  };
  const sheet = createPaper(evenly(4, 0, 1), 32, (at, across) => [
    across * 0.62, 0.43 - at * 0.86 + across * 0.02, zig(across), (across + 1) / 2, 1 - at,
  ]);
  thing.add(sheet, kit.paper({ map: kit.toTexture(paintMap()), side: THREE.DoubleSide }));
  const steel = kit.shiny({ color: '#cfc6d4', metalness: 0.9, roughness: 0.25 });
  const needle = new THREE.CylinderGeometry(0.008, 0.002, 0.16, 8);
  const pins = PINS.map(([x, y], i) => {
    const pin = new THREE.Object3D();
    const z = zig(x / 0.62);
    pin.position.set(x, y + (x / 0.62) * 0.02, z);
    pin.rotation.set(0.5, 0, -0.16 + i * 0.13);
    thing.add(needle, steel, { at: [0, 0.075, 0], parent: pin });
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

// ---------------------------------------------------------------------------
// 5. The games: a pad in lilac enamel
// ---------------------------------------------------------------------------
function createPad(kit) {
  const thing = gather('juegos', [1.28, 0.86]);
  const { add, root } = thing;
  const body = new THREE.Shape();
  body.moveTo(0, 0.31);
  body.lineTo(0.3, 0.33);
  body.bezierCurveTo(0.54, 0.35, 0.62, 0.02, 0.63, -0.24);
  body.bezierCurveTo(0.63, -0.47, 0.44, -0.47, 0.34, -0.29);
  body.bezierCurveTo(0.28, -0.19, 0.22, -0.18, 0.14, -0.18);
  body.lineTo(-0.14, -0.18);
  body.bezierCurveTo(-0.22, -0.18, -0.28, -0.19, -0.34, -0.29);
  body.bezierCurveTo(-0.44, -0.47, -0.63, -0.47, -0.63, -0.24);
  body.bezierCurveTo(-0.62, 0.02, -0.54, 0.35, -0.3, 0.33);
  body.closePath();
  add(slab(body, 0.05, 0.085, { segments: 7, curve: 14 }), kit.shiny({ color: '#9a86ee' }));
  const face = 0.11;
  const white = kit.shiny({ color: '#fdf3fb', roughness: 0.4 });
  const dark = kit.shiny({ color: '#4b2a63', roughness: 0.5, clearcoat: 0.3 });

  // Triggers, behind the top edge
  [-1, 1].forEach((side) => add(
    slab(rounded(0.26, 0.13, 0.05), 0.06, 0.03, { curve: 5 }), dark, { at: [side * 0.36, 0.3, -0.03], turn: [0, 0, side * -0.12] },
  ));

  const cross = new THREE.Shape();
  [[-0.036, 0.1], [0.036, 0.1], [0.036, 0.036], [0.1, 0.036], [0.1, -0.036], [0.036, -0.036], [0.036, -0.1], [-0.036, -0.1],
    [-0.036, -0.036], [-0.1, -0.036], [-0.1, 0.036], [-0.036, 0.036]].forEach((point, i) => cross[i ? 'lineTo' : 'moveTo'](...point));
  cross.closePath();
  const arrows = add(slab(cross, 0.03, 0.012), white, { at: [-0.37, 0.09, face + 0.005] });

  const cap = slab(rounded(0.092, 0.092, 0.0459), 0.026, 0.014, { curve: 8 });
  const buttons = [['#ffd166', 0, 0.082], ['#7fdccb', -0.082, 0], ['#fdf3fb', 0.082, 0]].map(([color, x, y]) => (
    add(cap, kit.shiny({ color }), { at: [0.37 + x, 0.09 + y, face] })
  ));
  const love = kit.heart(0.115, 1);
  love.position.set(0.37, 0.004, face + 0.012);
  root.add(love);
  buttons.push(love);

  const ring = new THREE.TorusGeometry(0.083, 0.016, 10, 32);
  const top = new THREE.SphereGeometry(0.07, 24, 10, 0, TAU, 0, Math.PI / 2.6);
  const post = new THREE.CylinderGeometry(0.035, 0.045, 0.07, 16);
  const sticks = [-1, 1].map((side) => {
    add(ring, dark, { at: [side * 0.165, -0.045, face - 0.012], casts: false });
    const stick = new THREE.Object3D();
    stick.position.set(side * 0.165, -0.045, face - 0.02);
    add(post, dark, { at: [0, 0, 0.035], turn: [Math.PI / 2, 0, 0], parent: stick });
    add(top, dark, { at: [0, 0, 0.04], turn: [Math.PI / 2, 0, 0], parent: stick }).scale.set(1.05, 0.8, 1.05);
    root.add(stick);
    return stick;
  });
  const home = kit.heart(0.12, 0.6);
  home.position.set(0, 0.16, face - 0.012);
  root.add(home);

  const rest = buttons.map((button) => button.position.z);
  thing.live = (time, level) => {
    sticks.forEach((stick, i) => {
      stick.rotation.set(Math.sin(time * 4 + i * 2) * 0.4 * level, Math.cos(time * 4 + i * 2) * 0.4 * level, 0);
    });
    buttons.forEach((button, i) => {
      button.position.z = rest[i] - 0.02 * level * Math.max(0, Math.sin(time * 6 - i * 1.57)) ** 4;
    });
    arrows.rotation.x = Math.sin(time * 5) * 0.12 * level;
    root.rotation.z += Math.sin(time * 5.2) * 0.035 * level;
  };
  return thing;
}

// ---------------------------------------------------------------------------
// 6. The jar: 36 little papers, one for each month
// ---------------------------------------------------------------------------
// The glass is only its reflections: two windows, and the edge where it bends.
function createGlass() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: 1 } },
    vertexShader: `
      varying vec3 vNow;
      varying vec3 vPoint;
      void main() {
        vNow = normalMatrix * normal;
        vPoint = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying vec3 vNow;
      varying vec3 vPoint;
      float band(float value, float from, float to, float soft) {
        return smoothstep(from - soft, from + soft, value) * (1.0 - smoothstep(to - soft, to + soft, value));
      }
      void main() {
        vec3 now = normalize(vNow) * (gl_FrontFacing ? 1.0 : -1.0);
        float edge = pow(1.0 - clamp(abs(now.z), 0.0, 1.0), 2.6);
        float window = band(now.x, -0.72, -0.5, 0.03) * band(now.y, -0.35, 0.8, 0.05) * band(vPoint.y, -0.4, 0.3, 0.02);
        window += 0.6 * band(now.x, 0.7, 0.78, 0.02) * band(vPoint.y, -0.34, 0.16, 0.03);
        window *= gl_FrontFacing ? 1.0 : 0.15;
        vec3 color = mix(vec3(0.83, 0.93, 1.0), vec3(1.0), clamp(window + edge * 0.6, 0.0, 1.0));
        color = mix(color, vec3(0.55, 0.55, 0.75), edge * edge * 0.35);
        gl_FragColor = vec4(color, clamp(0.13 + edge * 0.62 + window * 0.8, 0.0, 0.94) * opacity);
        #include <colorspace_fragment>
      }`,
  });
}

function paintCork() {
  const [canvas, context] = board(256, 128);
  const roll = dice(7);
  context.fillStyle = '#d3a06b';
  context.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 420; i += 1) {
    context.fillStyle = roll() < 0.6 ? `rgba(112, 66, 32, ${roll(0.1, 0.5)})` : `rgba(255, 222, 176, ${roll(0.1, 0.5)})`;
    context.beginPath();
    context.ellipse(roll(0, 256), roll(0, 128), roll(1, 5), roll(0.6, 2.4), roll(0, 3), 0, TAU);
    context.fill();
  }
  return canvas;
}

function paintLabel() {
  const [canvas, context] = board(512, 300);
  context.fillStyle = '#fff6e6';
  context.fillRect(0, 0, 512, 300);
  context.strokeStyle = '#c4306c';
  context.lineWidth = 7;
  context.strokeRect(17, 17, 478, 266);
  context.lineWidth = 2;
  context.strokeRect(29, 29, 454, 242);
  context.fillStyle = PLUM;
  context.textAlign = 'center';
  context.font = SERIF.replace('{}', 116);
  context.fillText('Ábreme', 256, 156);
  drawHeart(context, 256, 224, 0.9, { fill: '#e0227c' });
  return canvas;
}

function createJar(kit) {
  const thing = gather('frasco', [0.8, 1.12]);
  const { add, root } = thing;
  const outline = new THREE.CatmullRomCurve3([
    [0.001, -0.52], [0.25, -0.52], [0.345, -0.49], [0.37, -0.42], [0.37, -0.2], [0.37, 0.02], [0.362, 0.13], [0.325, 0.22],
    [0.275, 0.28], [0.26, 0.33], [0.262, 0.365], [0.285, 0.378], [0.29, 0.4], [0.28, 0.42], [0.262, 0.425],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.35).getPoints(70).map(({ x, y }) => new THREE.Vector2(Math.max(0.001, x), y));
  const shape = new THREE.LatheGeometry(outline, 56);
  const glass = createGlass();
  const behind = createGlass();
  behind.side = THREE.BackSide;
  add(shape, behind, { casts: false }).renderOrder = 1;

  // Folded in two, like tiny books
  const note = createPaper(evenly(2, 0, 1), 2, (at, across) => [
    across * 0.075, (0.5 - at) * 0.105, Math.abs(across) * 0.03, (across + 1) / 2, 1 - at,
  ]);
  const count = 36;
  const notes = new THREE.InstancedMesh(note, kit.paper({ side: THREE.DoubleSide }), count);
  const roll = dice(31);
  const colors = ['#ffc7dc', '#fff3e0', '#ffe09a', '#cfe9e2', '#d9d0fb', '#ff9fc0'];
  const heap = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.4 + roll(-0.3, 0.3);
    const reach = 0.265 * Math.sqrt((i % 7) / 7 + 0.05);
    notes.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    return {
      position: new THREE.Vector3(Math.cos(angle) * reach, -0.45 + Math.floor(i / 7) * 0.105 + roll(-0.02, 0.03), Math.sin(angle) * reach),
      turn: new THREE.Euler(roll(-0.8, 0.8), roll(-0.9, 0.9), roll(0, TAU)),
      phase: roll(0, TAU),
    };
  });
  notes.frustumCulled = false;
  notes.renderOrder = 2;
  notes.receiveShadow = true;
  root.add(notes);
  const label = new THREE.CylinderGeometry(0.374, 0.374, 0.27, 24, 1, true, -0.62, 1.24);
  add(label, kit.paper({ map: kit.toTexture(paintLabel()) }), { at: [0, -0.13, 0], casts: false }).renderOrder = 3;
  add(shape, glass, { casts: false }).renderOrder = 4;

  const lid = new THREE.Object3D();
  lid.position.y = 0.46;
  root.add(lid);
  const cork = kit.paper({ map: kit.toTexture(paintCork()) });
  const plug = new THREE.CylinderGeometry(0.272, 0.248, 0.15, 40);
  add(plug, cork, { parent: lid }).renderOrder = 5;
  const twine = kit.paper({ color: '#f3dfc0' });
  add(new THREE.TorusGeometry(0.281, 0.014, 8, 48), twine, { at: [0, 0.325, 0], turn: [Math.PI / 2, 0, 0] }).renderOrder = 5;
  const charm = kit.heart(0.17, 0.8);
  charm.position.set(0.1, 0.235, 0.335);
  charm.rotation.set(-0.3, 0.2, 0.2);
  charm.children[0].renderOrder = 6;
  root.add(charm);

  const item = new THREE.Object3D();
  thing.live = (time, level) => {
    heap.forEach(({ position, turn, phase }, i) => {
      const hop = level * Math.max(0, Math.sin(time * 3.2 + phase)) ** 3 * (0.03 + 0.012 * Math.floor(i / 7));
      item.position.copy(position);
      item.position.y += hop;
      item.rotation.set(turn.x + hop * 3, turn.y, turn.z);
      item.updateMatrix();
      notes.setMatrixAt(i, item.matrix);
    });
    notes.instanceMatrix.needsUpdate = true;
    lid.position.y = 0.46 + level * (0.05 + 0.02 * Math.sin(time * 3.2));
    lid.rotation.z = level * 0.09 * Math.sin(time * 2.1);
    charm.rotation.z = 0.2 + level * 0.16 * Math.sin(time * 2.7);
  };
  thing.live(0, 0);
  return thing;
}

// ---------------------------------------------------------------------------
// 7. Today: a frame that is still empty
// ---------------------------------------------------------------------------
function paintToday() {
  const [canvas, context] = board(480, 640);
  const light = context.createLinearGradient(0, 0, 480, 640);
  [[0, '#fff3f8'], [0.55, '#ffdcea'], [1, '#ffc4dc']].forEach(([at, color]) => light.addColorStop(at, color));
  context.fillStyle = light;
  context.fillRect(0, 0, 480, 640);
  drawHeart(context, 240, 262, 3.5, { stroke: '#e0227c', width: 9, dash: [24, 18] });
  context.fillStyle = PLUM;
  context.textAlign = 'center';
  context.font = SERIF.replace('{}', 170);
  context.fillText('Hoy', 240, 534);
  return canvas;
}

function createFrame(kit) {
  const thing = gather('hoy', [0.86, 1.1]);
  const { add, root } = thing;
  const moulding = (width, height, inset, depth, bevel) => {
    const shape = rounded(width, height, 0.05);
    shape.holes.push(rounded(width - inset * 2, height - inset * 2, 0.02, THREE.Path));
    return slab(shape, depth, bevel, { segments: 6 });
  };
  const gold = kit.shiny({ color: '#e9b866', metalness: 0.72, roughness: 0.3, clearcoat: 0.4, envMapIntensity: 0.95 });
  add(moulding(0.84, 1.02, 0.1, 0.03, 0.036), gold, { at: [0, -0.02, 0] });
  add(moulding(0.67, 0.85, 0.03, 0.02, 0.012), gold, { at: [0, -0.02, 0.012] });
  add(new THREE.PlaneGeometry(0.64, 0.82), kit.paper({ map: kit.toTexture(paintToday()) }), { at: [0, -0.02, -0.012] });

  const shine = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: 1 }, place: { value: -1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float opacity;
      uniform float place;
      varying vec2 vUv;
      void main() {
        float at = vUv.x + vUv.y * 0.55;
        float still = smoothstep(0.22, 0.24, at) * (1.0 - smoothstep(0.42, 0.44, at)) * 0.3;
        float pass = exp(-pow((at - place) * 7.0, 2.0)) * 0.75;
        gl_FragColor = vec4(1.0, 1.0, 1.0, max(still, pass) * opacity);
      }`,
  });
  const pane = add(new THREE.PlaneGeometry(0.61, 0.79), shine, { at: [0, -0.02, 0.004], casts: false });
  pane.receiveShadow = false;
  pane.renderOrder = 2;
  const crown = kit.heart(0.24, 0.9);
  crown.position.set(0, 0.5, 0.05);
  root.add(crown);
  thing.live = (time, level) => {
    shine.uniforms.place.value = level > 0.02 ? ((time * 0.75) % 2.6) * 1.4 - 0.4 : -1;
    crown.scale.setScalar(1 + level * 0.09 * Math.max(0, Math.sin(time * 4)));
  };
  return thing;
}

const MAKERS = {
  carta: createLetter, album: createAlbum, mapa: createMap, juegos: createPad, frasco: createJar, hoy: createFrame,
};

export const createThing = (name, kit, art) => MAKERS[name](kit, art);
export { BLACK, SERIF };
