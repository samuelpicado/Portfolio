import * as THREE from '../../assets/librerias/three.module.min.js';
import { createEnvelope, createPaper, evenly } from './letter-envelope.js';
import { cord, dice, gather, joined, outlined, repeated, rounded, slab, TAU, turned } from './lobby-kit.js';
import {
  paintCloth, paintClothFoil, paintCork, paintLabel, paintLines, paintLining, paintMap, paintNote, paintPage, paintPrint, paintToday,
  paintTwine,
} from './lobby-paint.js';

export { createKit } from './lobby-kit.js';

// The things that go around the heart, one for each part of the web. All of
// them are about one unit tall or wide and look at the viewer.
//
// Each one says how it lives when it is at the front: `live(time, level)`, with
// a level from 0, asleep, to 1.

const SAMPLES = new URL('../../assets/imagenes/muestra/', import.meta.url);

// The photos that come out of the album
export async function loadPhotos() {
  const load = async (file) => {
    const picture = new Image();
    picture.src = new URL(file, SAMPLES);
    await picture.decode();
    return picture;
  };
  const [photo, ...loose] = await Promise.all(['mar.webp', 'mini/picnic.webp', 'mini/feria.webp', 'mini/ciudad.webp'].map(load));
  return { photo, loose };
}

const corners = (x, y) => [[-x, y], [x, y], [-x, -y], [x, -y]];

// ---------------------------------------------------------------------------
// 1. The letter: its real envelope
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
// 2. The album: bound in cloth, with gold on its corners and some photos that
//    do not fit inside
// ---------------------------------------------------------------------------
function createAlbum(kit, { photo, loose }) {
  const thing = gather('album', [0.84, 1.04]);
  const { add, root } = thing;
  const [width, height, thick] = [0.8, 1, 0.17];
  const cloth = kit.paper({ map: kit.toTexture(paintCloth()) });
  const bare = kit.paper({ color: '#b32a60' });
  const cover = slab(rounded(width, height, 0.03), 0.014, 0.008, { size: [width, height] });
  add(cover, [bare, bare], { at: [0, 0, -thick / 2] });

  const sides = [paintLines(), paintLines(true)].map((picture) => kit.paper({ map: kit.toTexture(picture) }));
  const first = kit.paper({ map: kit.toTexture(paintPage(photo)) });
  add(new THREE.BoxGeometry(width - 0.06, height - 0.07, thick - 0.03), [sides[0], sides[0], sides[1], sides[1], first, first], { at: [-0.012, 0, 0] });
  // The spine is round, with its raised bands.
  const spine = new THREE.CylinderGeometry(thick / 2 + 0.012, thick / 2 + 0.012, height, 18, 1, false, Math.PI, Math.PI);
  add(spine, bare, { at: [-width / 2 + 0.004, 0, 0] }).scale.x = 0.55;
  const band = new THREE.TorusGeometry(thick / 2 + 0.012, 0.009, 6, 14, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).scale(0.62, 1, 1);
  const bands = [-0.36, -0.12, 0.12, 0.36].map((y) => [band, [-width / 2 + 0.004, y]]);

  // One photo per place that sticks out, with its white edge
  [[0.17, 0.455, 0.03, 0.1], [-0.13, 0.45, -0.028, -0.08], [0.02, 0.475, 0, 0.02]].forEach(([x, y, z, lean], i) => {
    const print = kit.paper({ map: kit.toTexture(paintPrint(loose[i])) });
    add(new THREE.BoxGeometry(0.3, 0.225, 0.004), print, { at: [x, y, z], turn: [0, 0, lean] });
  });
  // The ribbon ends in two tips.
  const ribbon = createPaper(evenly(8, 0, 1), 2, (at, across) => [
    across * 0.026 + Math.sin(at * 4) * 0.008, -at * 0.19 + (at === 1 && !across ? 0.03 : 0), Math.sin(at * 3) * 0.03, 0, 0,
  ]);
  add(ribbon, kit.paper({ color: '#ff8fc4', side: THREE.DoubleSide }), { at: [0.1, -height / 2 + 0.03, 0.02] });

  const door = new THREE.Object3D();
  door.position.set(-width / 2, 0, thick / 2);
  root.add(door);
  add(cover, [cloth, bare], { at: [width / 2, 0, 0], parent: door });
  const face = 0.0155;
  add(new THREE.PlaneGeometry(width, height), kit.foil(paintClothFoil()), { at: [width / 2, 0, face], parent: door, casts: false, order: 1 });
  const lining = kit.paper({ map: kit.toTexture(paintLining()) });
  add(new THREE.PlaneGeometry(width - 0.05, height - 0.06), lining, { at: [width / 2, 0, -face], turn: [0, Math.PI, 0], parent: door, casts: false });

  // Gold corners, each one folded over the edge and with its nail
  const tip = new THREE.Shape();
  tip.moveTo(0.012, -0.112);
  tip.lineTo(0.012, -0.018);
  tip.absarc(-0.018, -0.018, 0.03, 0, Math.PI / 2);
  tip.lineTo(-0.112, 0.012);
  tip.quadraticCurveTo(-0.052, -0.052, 0.012, -0.112);
  const corner = slab(tip, 0.022, 0.006, { segments: 3, curve: 6 });
  const nail = new THREE.SphereGeometry(0.0085, 10, 6).translate(-0.024, -0.024, 0.018);
  const cornersAt = (x, z) => [[1, 0], [-1, -Math.PI / 2]].map(([up, turn]) => [x, up * (height / 2), z, 1, turn]);
  add(joined([...bands, ...cornersAt(width / 2, -thick / 2).map((place) => [corner, place])]), kit.gold);

  // The heart, in its gold seat
  const middle = [width / 2 + 0.04, 0.115];
  const front = cornersAt(width, 0).flatMap((place) => [[corner, place], [nail, place]]);
  add(joined([...front, [kit.heartShape(0.375, 0.22), [...middle, 0.016]]]), kit.gold, { parent: door });
  const emblem = kit.heart(0.325, 0.42);
  emblem.position.set(...middle, 0.03);
  door.add(emblem);
  thing.live = (time, level) => {
    door.rotation.y = -level * (0.62 + 0.05 * Math.sin(time * 1.7));
    emblem.scale.setScalar(1 + level * 0.05 * Math.sin(time * 3.4));
  };
  return thing;
}

// ---------------------------------------------------------------------------
// 3. Three years: a map with a pin for each one
// ---------------------------------------------------------------------------
const PINS = [[-0.4, -0.13], [0.03, 0.02], [0.37, 0.21]];

function createMap(kit) {
  const thing = gather('mapa', [1.24, 0.9]);
  const zig = (across) => {
    const place = ((across + 1) / 2) * 4;
    return (Math.abs((place % 2) - 1) - 0.5) * 0.11;
  };
  // Two sheets, one behind the other: paper has some thickness, and a back.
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

// ---------------------------------------------------------------------------
// 4. The games: a pad in lilac enamel, with a chrome line around it
// ---------------------------------------------------------------------------
function createPad(kit) {
  const thing = gather('juegos', [1.28, 0.86]);
  const { add, root } = thing;
  const outline = new THREE.Shape();
  outline.moveTo(0, 0.31);
  outline.lineTo(0.3, 0.33);
  outline.bezierCurveTo(0.54, 0.35, 0.62, 0.02, 0.63, -0.24);
  outline.bezierCurveTo(0.63, -0.47, 0.44, -0.47, 0.34, -0.29);
  outline.bezierCurveTo(0.28, -0.19, 0.22, -0.18, 0.14, -0.18);
  outline.lineTo(-0.14, -0.18);
  outline.bezierCurveTo(-0.22, -0.18, -0.28, -0.19, -0.34, -0.29);
  outline.bezierCurveTo(-0.44, -0.47, -0.63, -0.47, -0.63, -0.24);
  outline.bezierCurveTo(-0.62, 0.02, -0.54, 0.35, -0.3, 0.33);
  outline.closePath();
  const lilac = kit.shiny({ color: '#9a86ee' });
  // Its face is flat, but it reflects the room as if it were a bit round.
  lilac.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal.xy += position.xy * vec2(0.5, 0.75) * smoothstep(0.06, 0.1, position.z);`);
  };
  add(slab(outline, 0.05, 0.085, { segments: 8, curve: 18 }), lilac);
  // Satin: the line is a pixel wide, and a mirror that thin would flicker.
  const chrome = kit.metal({ color: '#f3e9f4', roughness: 0.46, metalness: 0.7 });

  const face = 0.11;
  const white = kit.shiny({ color: '#fff3fb' });
  const dark = kit.shiny({ color: '#3d2154', roughness: 0.55, clearcoat: 0.35, envMapIntensity: 0.5 });
  const deep = kit.paper({ color: '#5c47a8' });
  const soft = kit.paper({ color: '#8c79dd' });

  // Triggers, behind the top edge
  const trigger = slab(rounded(0.27, 0.15, 0.06), 0.05, 0.04, { curve: 7, segments: 6 }).rotateX(-0.2);
  add(repeated(trigger, [-1, 1].map((side) => [side * 0.36, 0.29, -0.035, 1, side * -0.12])), dark);

  // The cross, in its round seat, and the four arrows on it
  const seat = turned([[0, 0.0015], [0.118, 0.0015], [0.124, 0.006], [0.132, 0.006], [0.138, 0]], 44);
  const [thin, long] = [0.036, 0.102];
  const cross = slab(outlined([
    [-thin, long], [thin, long], [thin, thin], [long, thin], [long, -thin], [thin, -thin],
    [thin, -long], [-thin, -long], [-thin, -thin], [-long, -thin], [-long, thin], [-thin, thin],
  ]), 0.024, 0.012, { segments: 5 });
  const arrows = add(cross, white, { at: [-0.37, 0.09, face + 0.022] });
  const arrow = new THREE.ShapeGeometry(outlined([[0, 0.017], [0.016, -0.008], [-0.016, -0.008]]));
  const ways = [0, 1, 2, 3].map((i) => [Math.sin(i * TAU * 0.25) * 0.07, Math.cos(i * TAU * 0.25) * 0.07, 0.0255, 1, -i * TAU * 0.25]);
  add(repeated(arrow, ways), kit.paper({ color: '#a390f0' }), { parent: arrows, casts: false });

  // The buttons: a ring, a round cap, and the drawing on it
  const well = turned([[0.05, 0.001], [0.052, 0.007], [0.058, 0.007], [0.062, 0]], 32);
  const spots = [[0, 0.082], [-0.082, 0], [0.082, 0], [0, -0.082]];
  add(joined([[seat, [-0.37, 0.09, face]], ...spots.map(([x, y]) => [well, [0.37 + x, 0.09 + y, face]])]), soft, { casts: false });
  const cap = turned([[0, 0.036], [0.016, 0.0355], [0.03, 0.033], [0.04, 0.027], [0.0452, 0.018], [0.0465, 0.006], [0.0465, 0]], 32);
  const star = Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 ? 0.0088 : 0.02;
    return [Math.sin((i * TAU) / 10) * reach, Math.cos((i * TAU) / 10) * reach];
  });
  const moon = new THREE.Shape();
  moon.absarc(0, 0, 0.018, 0.7, TAU - 0.7, false);
  moon.absarc(0.0125, 0, 0.0117, TAU - 1.65, 1.65, true);
  const flower = [0, 1, 2, 3, 4].map((i) => [Math.sin((i * TAU) / 5) * 0.0105, Math.cos((i * TAU) / 5) * 0.0105]);
  const drawings = [
    ['#ffd166', '#b8720d', new THREE.ShapeGeometry(outlined(star))],
    ['#7fdccb', '#1b7f70', new THREE.ShapeGeometry(moon)],
    ['#fff3fb', '#c4306c', repeated(new THREE.CircleGeometry(0.0085, 12), flower)],
  ];
  const buttons = drawings.map(([color, ink, drawing], i) => {
    const button = add(cap, kit.shiny({ color }), { at: [0.37 + spots[i][0], 0.09 + spots[i][1], face] });
    add(drawing, kit.paper({ color: ink }), { at: [0, 0, 0.0368], parent: button, casts: false });
    return button;
  });
  const love = kit.heart(0.112, 1);
  love.position.set(0.37, 0.009, face + 0.014);
  root.add(love);
  buttons.push(love);

  // The sticks: the well goes in, and the top is a dish with a notched edge.
  const rim = turned([[0.062, -0.02], [0.074, -0.004], [0.082, 0.007], [0.089, 0.008], [0.095, 0]], 44);
  const pit = turned([[0, 0.0012], [0.078, 0.002]], 32);
  const top = turned([[0, 0.05], [0.026, 0.051], [0.044, 0.056], [0.052, 0.061], [0.059, 0.061], [0.064, 0.056], [0.065, 0.047], [0.058, 0.04], [0.034, 0.034], [0.03, 0]], 40);
  const notch = new THREE.BoxGeometry(0.005, 0.004, 0.012);
  const notches = repeated(notch, Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * TAU;
    return [Math.cos(angle) * 0.0645, Math.sin(angle) * 0.0645, 0.051, 1, angle];
  }));
  const lever = joined([[top], [notches]]);
  const seats = [-1, 1].map((side) => [side * 0.165, -0.045, face]);
  add(repeated(pit, seats), kit.paper({ color: '#2b1540' }), { casts: false });
  const line = slab(outline, 0.012, 0.007, { segments: 3, curve: 18, grow: 0.011 });
  add(joined([[line], ...seats.map((place) => [rim, place])]), chrome, { casts: false });
  const sticks = [-1, 1].map((side) => {
    const stick = new THREE.Object3D();
    stick.position.set(side * 0.165, -0.045, face - 0.012);
    add(lever, dark, { parent: stick });
    root.add(stick);
    return stick;
  });

  // The heart in the middle, with two small keys and the holes of the sound
  const halo = turned([[0.058, 0.001], [0.062, 0.006], [0.07, 0.006], [0.074, 0]], 40);
  const light = kit.paper({ color: '#cdbfff', emissive: '#ff4fb8', emissiveIntensity: 0 });
  add(halo, light, { at: [0, 0.165, face], casts: false });
  const home = kit.heart(0.098, 0.6);
  home.position.set(0, 0.165, face + 0.004);
  root.add(home);
  const key = slab(rounded(0.052, 0.02, 0.0095), 0.006, 0.004, { curve: 5, segments: 3 });
  add(repeated(key, [[-0.118, 0.205, face + 0.004, 1, 0.3], [0.118, 0.205, face + 0.004, 1, -0.3]]), white, { casts: false });
  const hole = new THREE.CircleGeometry(0.0055, 10);
  const holes = [];
  for (let row = 0; row < 2; row += 1) for (let i = 0; i < 5 - row; i += 1) holes.push([(i - (4 - row) / 2) * 0.021, -0.118 - row * 0.019, face + 0.0012]);
  add(repeated(hole, holes), deep, { casts: false });

  const rest = buttons.map((button) => button.position.z);
  thing.live = (time, level) => {
    sticks.forEach((stick, i) => {
      stick.rotation.set(Math.sin(time * 4 + i * 2) * 0.3 * level, Math.cos(time * 4 + i * 2) * 0.3 * level, 0);
    });
    buttons.forEach((button, i) => {
      button.position.z = rest[i] - 0.017 * level * Math.max(0, Math.sin(time * 6 - i * 1.57)) ** 4;
    });
    arrows.rotation.set(Math.sin(time * 5) * 0.09 * level, Math.cos(time * 3.1) * 0.09 * level, 0);
    light.emissiveIntensity = level * (0.75 + 0.45 * Math.sin(time * 5.2));
    root.rotation.z += Math.sin(time * 5.2) * 0.035 * level;
  };
  return thing;
}

// ---------------------------------------------------------------------------
// 5. The jar: 36 little papers, one for each month
// ---------------------------------------------------------------------------
// The glass is only its reflections: two windows, the edge where it bends, and
// the thick bottom, where the light gets caught.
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
        // A window with its two bars, bent by the glass
        float pane = band(now.x, -0.74, -0.46, 0.025) * band(now.y, -0.35, 0.82, 0.05) * band(vPoint.y, -0.4, 0.27, 0.02);
        pane *= 1.0 - 0.75 * band(now.x, -0.62, -0.595, 0.008);
        pane *= 1.0 - 0.75 * band(vPoint.y, -0.02, 0.0, 0.006);
        float strip = band(now.x, 0.68, 0.76, 0.02) * band(vPoint.y, -0.36, 0.18, 0.03);
        float lip = band(vPoint.y, 0.384, 0.414, 0.008) * band(now.x, -0.7, 0.2, 0.2);
        float shine = pane * 0.92 + strip * 0.6 + lip * 0.8;
        shine *= gl_FrontFacing ? 1.0 : 0.13;
        // The bottom: a dark line and a bright one over it
        float base = band(vPoint.y, -0.475, -0.452, 0.007);
        float under = band(vPoint.y, -0.53, -0.49, 0.012);
        vec3 color = mix(vec3(0.83, 0.93, 1.0), vec3(1.0), clamp(shine + edge * 0.6 + base, 0.0, 1.0));
        color = mix(color, vec3(0.5, 0.5, 0.74), clamp(edge * edge * 0.4 + under * 0.28, 0.0, 1.0));
        float alpha = 0.1 + edge * 0.66 + shine * 0.84 + base * 0.34 + under * 0.24;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95) * opacity);
        #include <colorspace_fragment>
      }`,
  });
}

function createJar(kit) {
  const thing = gather('frasco', [0.8, 1.12]);
  const { add, root } = thing;
  const outline = new THREE.CatmullRomCurve3([
    [0.001, -0.52], [0.25, -0.52], [0.345, -0.49], [0.37, -0.42], [0.37, -0.2], [0.37, 0.02], [0.362, 0.13], [0.325, 0.22],
    [0.275, 0.28], [0.26, 0.33], [0.262, 0.365], [0.285, 0.378], [0.29, 0.4], [0.28, 0.42], [0.262, 0.425],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.35).getPoints(90).map(({ x, y }) => [x, y]);
  const shape = turned(outline, 64, true);
  const glass = createGlass();
  const behind = createGlass();
  behind.side = THREE.BackSide;
  add(shape, behind, { casts: false, order: 1 });

  // Folded in two, like tiny books
  const note = createPaper(evenly(2, 0, 1), 2, (at, across) => [
    across * 0.075, (0.5 - at) * 0.105, Math.abs(across) * 0.03, (across + 1) / 2, 1 - at,
  ]);
  const count = 36;
  const notes = new THREE.InstancedMesh(note, kit.paper({ map: kit.toTexture(paintNote()), side: THREE.DoubleSide }), count);
  const roll = dice(31);
  const colors = ['#ffc7dc', '#fff3e0', '#ffe09a', '#cfe9e2', '#d9d0fb', '#ff9fc0'];
  const heap = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.4 + roll(-0.3, 0.3);
    const layer = Math.floor(i / 7);
    const reach = (layer ? 0.262 : 0.21) * Math.sqrt((i % 7) / 7 + 0.05);
    notes.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    return {
      position: new THREE.Vector3(Math.cos(angle) * reach, -0.42 + layer * 0.1 + roll(-0.02, 0.03), Math.sin(angle) * reach),
      turn: new THREE.Euler(roll(-0.8, 0.8), roll(-0.9, 0.9), roll(0, TAU)),
      phase: roll(0, TAU),
    };
  });
  notes.frustumCulled = false;
  notes.renderOrder = 2;
  notes.receiveShadow = true;
  root.add(notes);
  const label = new THREE.CylinderGeometry(0.374, 0.374, 0.27, 24, 1, true, -0.62, 1.24);
  add(label, kit.paper({ map: kit.toTexture(paintLabel()) }), { at: [0, -0.13, 0], casts: false, order: 3 });
  add(shape, glass, { casts: false, order: 4 });

  // The cork, with its edge worn, and a gold ring to pull from
  const lid = new THREE.Object3D();
  lid.position.y = 0.46;
  root.add(lid);
  const bark = kit.toTexture(paintCork());
  bark.wrapS = THREE.RepeatWrapping;
  bark.repeat.set(2, 1);
  const plug = turned([[0.236, -0.085], [0.25, -0.075], [0.268, 0.04], [0.271, 0.054], [0.266, 0.066], [0.252, 0.075], [0, 0.077]], 48, true);
  add(plug, kit.paper({ map: bark }), { parent: lid, order: 5 });
  const pull = joined([
    [turned([[0.03, 0.077], [0.03, 0.086], [0.022, 0.09], [0, 0.09]], 20, true)],
    [new THREE.TorusGeometry(0.036, 0.0075, 10, 28).rotateY(0.5), [0, 0.122]],
  ]);
  add(pull, kit.gold, { parent: lid, order: 5 });

  // Twine around the neck, twice, and its bow
  const rope = kit.toTexture(paintTwine());
  rope.wrapS = THREE.RepeatWrapping;
  rope.wrapT = THREE.RepeatWrapping;
  rope.repeat.set(54, 1);
  const twine = kit.paper({ map: rope });
  const coils = [0.314, 0.336].map((y, i) => [new THREE.TorusGeometry(0.271 + i * 0.002, 0.0125, 8, 56).rotateX(Math.PI / 2 + 0.03 * (i ? 1 : -1)), [0, y]]);
  add(joined(coils), twine, { order: 5, casts: false });
  const strand = kit.toTexture(paintTwine());
  strand.wrapS = THREE.RepeatWrapping;
  strand.repeat.set(16, 1);
  const loops = kit.paper({ map: strand });
  const bow = new THREE.Object3D();
  bow.position.set(0, 0.318, 0.285);
  root.add(bow);
  const strands = [-1, 1].flatMap((side) => [
    [cord([[0, 0, 0], [side * 0.07, 0.052, 0.02], [side * 0.128, 0.022, 0.016], [side * 0.086, -0.022, 0.02]], 0.0105, { closed: true, segments: 44 })],
    [cord([[0, 0, 0.01], [side * 0.034, -0.05, 0.036], [side * 0.052, -0.1, 0.05], [side * 0.078, -0.142, 0.062]], 0.0105, { segments: 22 })],
  ]);
  add(joined(strands), loops, { parent: bow, order: 5, casts: false });
  const charm = kit.heart(0.105, 0.9);
  charm.position.set(0, -0.006, 0.03);
  charm.children[0].renderOrder = 6;
  bow.add(charm);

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
    bow.rotation.z = level * 0.1 * Math.sin(time * 2.7);
  };
  thing.live(0, 0);
  return thing;
}

// ---------------------------------------------------------------------------
// 6. Today: a gold frame that is still empty
// ---------------------------------------------------------------------------
function createFrame(kit) {
  const thing = gather('hoy', [0.86, 1.1]);
  const { add, root } = thing;
  const middle = -0.02;
  const moulding = (width, height, inset, depth, bevel, radius = 0.03) => {
    const shape = rounded(width, height, radius);
    shape.holes.push(rounded(width - inset * 2, height - inset * 2, Math.max(0.004, radius - inset), THREE.Path));
    return slab(shape, depth, bevel, { segments: 6, curve: 6 });
  };
  // From the outside in: the edge, the round part, a line of pearls and the lip
  const gold = [
    [moulding(0.84, 1.02, 0.1, 0.05, 0.012), [0, middle, -0.012]],
    [moulding(0.812, 0.992, 0.056, 0.016, 0.027), [0, middle, 0.022]],
    [moulding(0.672, 0.852, 0.024, 0.02, 0.01, 0.012), [0, middle, 0.012]],
  ];
  const [x, y, apart] = [0.3465, 0.4365, 0.0275];
  const pearls = [];
  const [along, up] = [Math.round((x * 2) / apart), Math.round((y * 2) / apart)];
  for (let i = 0; i < along; i += 1) pearls.push([-x + (i * x * 2) / along, y], [x - (i * x * 2) / along, -y]);
  for (let i = 0; i < up; i += 1) pearls.push([x, y - (i * y * 2) / up], [-x, -y + (i * y * 2) / up]);
  gold.push([repeated(new THREE.SphereGeometry(0.0118, 8, 5), pearls), [0, middle, 0.024]]);
  // Leaves in the corners, and a small heart between them
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.quadraticCurveTo(0.03, 0.036, 0.098, 0.012);
  leaf.quadraticCurveTo(0.05, -0.022, 0, 0);
  const leaves = [];
  const bud = kit.heartShape(0.062, 0.8);
  corners(0.363, 0.453).forEach(([a, b]) => {
    const [right, over] = [Math.sign(a), Math.sign(b)];
    const inward = right > 0 ? Math.PI : 0;
    leaves.push([a - right * 0.02, b + over * 0.002, 0, 1, inward], [a + right * 0.002, b - over * 0.02, 0, 1, -over * (Math.PI / 2)]);
    gold.push([bud, [a, middle + b, 0.052]]);
  });
  gold.push([repeated(slab(leaf, 0.006, 0.007, { segments: 3, curve: 6 }), leaves), [0, middle, 0.052]]);
  gold.push([kit.heartShape(0.262, 0.5), [0, 0.488, 0.052]]);
  add(joined(gold), kit.gold);

  // The card that goes around the picture, cut at an angle
  add(moulding(0.64, 0.82, 0.05, 0.004, 0.007, 0.006), kit.paper({ color: '#fffaf6' }), { at: [0, middle, -0.004] });
  add(new THREE.PlaneGeometry(0.64, 0.82), kit.paper({ map: kit.toTexture(paintToday()) }), { at: [0, middle, -0.012] });
  add(slab(rounded(0.78, 0.96, 0.02), 0.012, 0.004), kit.paper({ color: '#7c4a3a' }), { at: [0, middle, -0.036] });

  const shine = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: 1 }, place: { value: -1 }, tilt: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float opacity;
      uniform float place;
      uniform float tilt;
      varying vec2 vUv;
      void main() {
        // What the glass reflects moves as the frame turns.
        float at = vUv.x + vUv.y * 0.55 + tilt * 1.6;
        float still = smoothstep(0.22, 0.24, at) * (1.0 - smoothstep(0.42, 0.44, at)) * 0.3;
        still += smoothstep(0.48, 0.49, at) * (1.0 - smoothstep(0.54, 0.55, at)) * 0.22;
        float pass = exp(-pow((at - place) * 7.0, 2.0)) * 0.75;
        gl_FragColor = vec4(1.0, 1.0, 1.0, max(still, pass) * opacity);
      }`,
  });
  const pane = add(new THREE.PlaneGeometry(0.625, 0.805), shine, { at: [0, middle, 0.008], casts: false, order: 2 });
  pane.receiveShadow = false;
  const crown = kit.heart(0.22, 0.9);
  crown.position.set(0, 0.49, 0.078);
  root.add(crown);
  thing.live = (time, level) => {
    shine.uniforms.place.value = level > 0.02 ? ((time * 0.75) % 2.6) * 1.4 - 0.4 : -1;
    shine.uniforms.tilt.value = root.rotation.y;
    crown.scale.setScalar(1 + level * 0.09 * Math.max(0, Math.sin(time * 4)));
  };
  return thing;
}

const MAKERS = {
  carta: createLetter, album: createAlbum, mapa: createMap, juegos: createPad, frasco: createJar, hoy: createFrame,
};

// Each thing has its own gold: a part of them may be fading.
export const createThing = (name, kit, art) => MAKERS[name]({ ...kit, gold: kit.gold.clone() }, art);
