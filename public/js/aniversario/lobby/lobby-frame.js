import * as THREE from '../../../assets/librerias/three.module.min.js';
import { gather, joined, repeated, rounded, slab } from './lobby-kit.js';
import { board, paintToday } from './lobby-paint.js';

export const OPENING = { width: 0.54, height: 0.72, y: -0.02 };
export const frameUnit = (width, height) => Math.min(height * 0.672, width * 1.04, 640);

const corners = (x, y) => [[-x, y], [x, y], [-x, -y], [x, -y]];

export function createFrame(kit) {
  const thing = gather('hoy', [0.86, 1.1]);
  const { add, root } = thing;
  thing.trim = 0.85;
  const middle = -0.02;
  const moulding = (width, height, inset, depth, bevel, radius = 0.03) => {
    const shape = rounded(width, height, radius);
    shape.holes.push(rounded(width - inset * 2, height - inset * 2, Math.max(0.004, radius - inset), THREE.Path));
    return slab(shape, depth, bevel, { segments: 6, curve: 6 });
  };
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
  const bulbs = [0, 1].map((odd) => {
    const glass = kit.gold.clone();
    glass.emissive.set('#fff1c9');
    glass.emissiveIntensity = 0;
    const own = pearls.filter((_, i) => (i >> 1) % 2 === odd);
    add(repeated(new THREE.SphereGeometry(0.0118, 8, 5), own), glass, { at: [0, middle, 0.024], casts: false });
    return glass;
  });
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

  add(moulding(0.64, 0.82, 0.05, 0.004, 0.007, 0.006), kit.paper({ color: '#fffaf6' }), { at: [0, middle, -0.004] });
  const [sheet, context] = board(960, 1230);
  paintToday(context, {});
  const print = kit.toTexture(sheet);
  add(new THREE.PlaneGeometry(0.64, 0.82), kit.paper({ map: print }), { at: [0, middle, -0.012] });
  add(slab(rounded(0.78, 0.96, 0.02), 0.012, 0.004), kit.paper({ color: '#7c4a3a' }), { at: [0, middle, -0.036] });

  const shine = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: 1 }, place: { value: -1 }, tilt: { value: 0 }, much: { value: 1 } },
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
      uniform float much;
      varying vec2 vUv;
      void main() {
        float at = vUv.x + vUv.y * 0.55 + tilt * 1.6;
        float still = smoothstep(0.22, 0.24, at) * (1.0 - smoothstep(0.42, 0.44, at)) * 0.3;
        still += smoothstep(0.48, 0.49, at) * (1.0 - smoothstep(0.54, 0.55, at)) * 0.22;
        float pass = exp(-pow((at - place) * 7.0, 2.0)) * 0.75;
        gl_FragColor = vec4(1.0, 1.0, 1.0, max(still, pass) * much * opacity);
      }`,
  });
  const pane = add(new THREE.PlaneGeometry(0.625, 0.805), shine, { at: [0, middle, 0.008], casts: false, order: 2 });
  pane.receiveShadow = false;
  const crown = kit.heart(0.22, 0.9);
  crown.position.set(0, 0.49, 0.078);
  root.add(crown);
  let isLit = false;
  thing.crown = crown;
  thing.glass = shine.uniforms.much;
  thing.show = (now) => {
    paintToday(context, now);
    print.needsUpdate = true;
    isLit = Boolean(now.isLit);
    thing.glass.value = now.picture ? 0.5 : 1;
  };
  thing.live = (time, level) => {
    const awake = Math.max(level, isLit ? 0.7 : 0);
    shine.uniforms.place.value = awake > 0.02 ? ((time * 0.75) % 2.6) * 1.4 - 0.4 : -1;
    shine.uniforms.tilt.value = root.rotation.y;
    crown.scale.setScalar(1 + awake * 0.09 * Math.max(0, Math.sin(time * 4)));
    bulbs.forEach((glass, odd) => {
      glass.emissiveIntensity = isLit ? 0.75 + 0.45 * Math.sin(time * 3.2 + odd * Math.PI) : 0;
    });
  };
  return thing;
}
