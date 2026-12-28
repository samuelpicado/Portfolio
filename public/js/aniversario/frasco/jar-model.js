import * as THREE from '../../../assets/librerias/three.module.min.js';
import { cord, gather, joined, turned } from '../lobby/lobby-kit.js';
import { paintCork, paintLabel, paintTwine } from '../lobby/lobby-paint.js';
import { COLORS } from './jar-order.js';
import { paintOutsides, paintPaperHeart, PATTERNS } from './jar-paint.js';
import { createFolded, createPaperHeart } from './jar-paper.js';
import { GRAIN, REST } from './jar-rest.js';

export const MOST = REST.length;
export const TIP = 0.2;
export const LID = 0.46;
export const FOOT = -0.52;
export const jarUnit = (width, height) => Math.min(height * 0.56, width * 1.06, 620);

const OUTLINE = [
  [0.001, -0.52], [0.25, -0.52], [0.345, -0.49], [0.37, -0.42], [0.37, -0.2], [0.37, 0.02], [0.362, 0.13], [0.325, 0.22],
  [0.275, 0.28], [0.26, 0.33], [0.262, 0.365], [0.285, 0.378], [0.29, 0.4], [0.28, 0.42], [0.262, 0.425],
];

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
        edge *= 1.0 - 0.6 * band(vPoint.y, 0.3, 0.375, 0.02) * (1.0 - smoothstep(0.6, 0.95, abs(now.x)));
        float around = now.x / max(0.2, length(now.xz));
        float tall = smoothstep(-0.44, -0.34, vPoint.y) * (1.0 - smoothstep(0.16, 0.25, vPoint.y));
        float pane = band(around, -0.8, -0.56, 0.014) * tall * (0.5 + 0.5 * smoothstep(-0.42, 0.2, vPoint.y));
        pane *= 1.0 - 0.8 * band(around, -0.69, -0.675, 0.006);
        pane *= 1.0 - 0.8 * band(vPoint.y, -0.045, -0.03, 0.005);
        float strip = band(around, 0.72, 0.77, 0.012) * smoothstep(-0.4, -0.2, vPoint.y) * (1.0 - smoothstep(0.02, 0.2, vPoint.y));
        float bend = band(vPoint.y, 0.17, 0.262, 0.03) * band(around, -0.66, -0.1, 0.16);
        float lip = band(vPoint.y, 0.386, 0.412, 0.007) * band(around, -0.8, 0.1, 0.24);
        float wall = band(abs(now.z), 0.2, 0.25, 0.03) * smoothstep(-0.5, -0.4, vPoint.y) * (1.0 - smoothstep(0.2, 0.3, vPoint.y));
        float shine = pane * 0.72 + strip * 0.62 + bend * 0.3 + lip * 0.8 + wall * 0.3;
        shine *= gl_FrontFacing ? 1.0 : 0.13;
        float base = band(vPoint.y, -0.475, -0.452, 0.007);
        float under = band(vPoint.y, -0.53, -0.49, 0.012);
        vec3 color = mix(vec3(0.83, 0.93, 1.0), vec3(1.0), clamp(shine + edge * 0.6 + base, 0.0, 1.0));
        color = mix(color, vec3(0.5, 0.5, 0.74), clamp(edge * edge * 0.4 + under * 0.28, 0.0, 1.0));
        float alpha = 0.055 + edge * 0.6 + shine * 0.84 + base * 0.34 + under * 0.24;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95) * opacity);
        #include <colorspace_fragment>
      }`,
  });
}

const GLOW = 0.36;
export const glowing = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    outgoingLight = mix(outgoingLight, diffuseColor.rgb, ${GLOW});
    #include <opaque_fragment>`);
};
function printed(material) {
  material.onBeforeCompile = (shader) => {
    glowing(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float print;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = (vMapUv * 0.984 + 0.008 + vec2(mod(print, 2.0), floor(print / 2.0))) * 0.5;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 sheet = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb = gl_FrontFacing ? mix(diffuseColor.rgb, vec3(1.0), 0.72) : diffuseColor.rgb * sheet;`);
  };
  return material;
}

function wrapped(profile, wide) {
  const geometry = turned(profile, 64, true);
  const { uv } = geometry.attributes;
  const along = profile.map(([x, y], i) => (i ? Math.hypot(x - profile[i - 1][0], y - profile[i - 1][1]) : 0));
  const sums = along.map((_, i) => along.slice(0, i + 1).reduce((sum, value) => sum + value, 0));
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * wide, sums[i % profile.length] / 0.16);
  return geometry;
}
function capped(radius, height, way) {
  const geometry = new THREE.CircleGeometry(radius, 64);
  const { uv, position } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, position.getX(i) / 0.52 + 0.3, position.getY(i) / 0.16);
  return geometry.rotateX((-Math.PI / 2) * way).translate(0, height, 0);
}

export function createJar(kit) {
  const thing = gather('frasco', [0.8, 1.12]);
  const { add, root } = thing;
  const outline = new THREE.CatmullRomCurve3(OUTLINE.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.35)
    .getPoints(90).map(({ x, y }) => [x, y]);
  const shape = turned(outline, 96, true);
  const glass = createGlass();
  const behind = createGlass();
  behind.side = THREE.BackSide;
  add(shape, behind, { casts: false, order: 1 });

  const bowl = new THREE.Object3D();
  bowl.rotation.x = -Math.PI / 2;
  bowl.scale.setScalar(1 / GRAIN);
  root.add(bowl);
  const many = (geometry, material) => {
    const mesh = new THREE.InstancedMesh(geometry, material, MOST);
    Object.assign(mesh, { frustumCulled: false, renderOrder: 2, castShadow: true, receiveShadow: true });
    bowl.add(mesh);
    return mesh;
  };
  const folded = createFolded(GRAIN);
  folded.setAttribute('print', new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1));
  const notes = many(folded, printed(kit.paper({ map: kit.toTexture(paintOutsides()), side: THREE.DoubleSide })));
  const petal = kit.paper({ map: kit.toTexture(paintPaperHeart()) });
  petal.onBeforeCompile = glowing;
  const hearts = many(createPaperHeart(GRAIN), petal);

  const color = new THREE.Color();
  const spot = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const whole = new THREE.Vector3(1, 1, 1);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  const isHeart = new Uint8Array(MOST);
  const heap = REST.map((pose) => [...pose]);
  thing.setLook = (i, { tint, print = i % PATTERNS, heart = false }) => {
    [notes, hearts].forEach((mesh) => {
      mesh.setColorAt(i, color.set(tint));
      mesh.instanceColor.needsUpdate = true;
    });
    folded.attributes.print.setX(i, print);
    folded.attributes.print.needsUpdate = true;
    isHeart[i] = heart ? 1 : 0;
  };
  thing.setPlace = (i, x, y, z, qx, qy, qz, qw) => {
    spot.compose(place.set(x, y, z), turn.set(qx, qy, qz, qw), whole);
    const [shown, hidden] = isHeart[i] ? [hearts, notes] : [notes, hearts];
    shown.setMatrixAt(i, spot);
    hidden.setMatrixAt(i, none);
    notes.instanceMatrix.needsUpdate = true;
    hearts.instanceMatrix.needsUpdate = true;
  };
  thing.setNone = (i) => {
    [notes, hearts].forEach((mesh) => {
      mesh.setMatrixAt(i, none);
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  for (let i = 0; i < MOST; i += 1) thing.setLook(i, { tint: COLORS[i % COLORS.length] });

  const label = new THREE.CylinderGeometry(0.374, 0.374, 0.27, 40, 1, true, -0.62, 1.24);
  add(label, kit.paper({ map: kit.toTexture(paintLabel()) }), { at: [0, -0.13, 0], casts: false, order: 3 });
  add(shape, glass, { casts: false, order: 4 });

  const lid = new THREE.Object3D();
  lid.name = 'corcho';
  lid.position.y = LID;
  root.add(lid);
  const bark = kit.toTexture(paintCork());
  bark.wrapS = THREE.RepeatWrapping;
  bark.wrapT = THREE.RepeatWrapping;
  const plug = joined([
    [wrapped([[0.226, -0.086], [0.233, -0.084], [0.237, -0.078], [0.244, -0.04], [0.266, 0.045], [0.2675, 0.056], [0.264, 0.067], [0.256, 0.074], [0.246, 0.076]], 3)],
    [capped(0.246, 0.076, 1)],
    [capped(0.226, -0.086, -1)],
  ]);
  add(plug, kit.paper({ map: bark }), { parent: lid, order: 3 });
  const pull = joined([
    [turned([[0.03, 0.077], [0.03, 0.086], [0.022, 0.09], [0, 0.09]], 20, true)],
    [new THREE.TorusGeometry(0.036, 0.0075, 10, 28).rotateY(0.5), [0, 0.122]],
  ]);
  add(pull, kit.gold, { parent: lid, order: 3 });

  const rope = kit.toTexture(paintTwine());
  rope.wrapS = THREE.RepeatWrapping;
  rope.wrapT = THREE.RepeatWrapping;
  rope.repeat.set(54, 1);
  const coils = [0.314, 0.336].map((y, i) => [new THREE.TorusGeometry(0.271 + i * 0.002, 0.0125, 8, 56).rotateX(Math.PI / 2 + 0.03 * (i ? 1 : -1)), [0, y]]);
  add(joined(coils), kit.paper({ map: rope }), { order: 5, casts: false });
  const strand = kit.toTexture(paintTwine());
  strand.wrapS = THREE.RepeatWrapping;
  strand.repeat.set(16, 1);
  const bow = new THREE.Object3D();
  bow.position.set(0, 0.318, 0.285);
  root.add(bow);
  const strands = [-1, 1].flatMap((side) => [
    [cord([[0, 0, 0], [side * 0.07, 0.052, 0.02], [side * 0.128, 0.022, 0.016], [side * 0.086, -0.022, 0.02]], 0.0105, { closed: true, segments: 44 })],
    [cord([[0, 0, 0.01], [side * 0.034, -0.05, 0.036], [side * 0.052, -0.1, 0.05], [side * 0.078, -0.142, 0.062]], 0.0105, { segments: 22 })],
  ]);
  add(joined(strands), kit.paper({ map: strand }), { parent: bow, order: 5, casts: false });
  const charm = kit.heart(0.105, 0.9);
  charm.position.set(0, -0.006, 0.03);
  charm.children[0].renderOrder = 6;
  bow.add(charm);

  let isAtRest = false;
  thing.fill = (slots) => {
    for (let i = 0; i < MOST; i += 1) {
      heap[i] = slots[i]?.pose;
      if (slots[i]) thing.setLook(i, slots[i]);
    }
    isAtRest = false;
  };
  const stir = (time, level) => {
    heap.forEach((pose, i) => {
      if (!pose) {
        thing.setNone(i);
        return;
      }
      const [x, y, z, ...spin] = pose;
      const wave = 0.5 + 0.5 * Math.sin(time * 3.2 - Math.hypot(x, y) * 0.5);
      thing.setPlace(i, x, y, z + (z + 4.9) * level * 0.13 * wave, ...spin);
    });
  };
  thing.live = (time, level) => {
    if (level || !isAtRest) stir(time, level);
    isAtRest = !level;
    lid.position.y = LID + level * (0.05 + 0.02 * Math.sin(time * 3.2));
    lid.rotation.z = level * 0.09 * Math.sin(time * 2.1);
    bow.rotation.z = level * 0.1 * Math.sin(time * 2.7);
  };
  thing.live(0, 0);
  return Object.assign(thing, { lid, bow, bowl, notes, hearts, folded });
}
