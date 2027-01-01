import * as THREE from '../../../assets/librerias/three.module.min.js';
import { createStudio } from '../carta/letter-envelope.js';
import { createKit } from '../lobby/lobby-kit.js';
import { createSparks } from '../lobby/lobby-sparks.js';
import { createDust, createLens } from './aventura/lens.js';
import { createCritters } from './aventura/critters.js';
import { createPair } from './aventura/pair.js';
import { sizeFor } from './aventura/pair-route.js';
import { createProps } from './aventura/pair-props.js';
import { createShows } from './aventura/pair-shows.js';
import { createPuffs } from './aventura/puffs.js';
import { createSoil } from './aventura/soil.js';
import { createTracks } from './aventura/tracks.js';
import { createPod } from './aventura/whales.js';
import { createLife } from './aventura/world-life.js';
import { createForge } from './lugares/place-forge.js';
import { PLACE, PLACES } from './lugares/places.js';
import { createLand } from './map-land.js';
import { planMap } from './map-plan.js';
import { BEHIND, createPrints, GARLAND, sizeOf } from './map-prints.js';
import { createThread } from './map-thread.js';

const VIEW = 32;
const HALF = Math.tan(THREE.MathUtils.degToRad(VIEW / 2));
const SLOW = 27;
const WARM = 4;
const WARM_EACH = 5;
const SLICE = 12;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * t;

function createSky() {
  const material = new THREE.ShaderMaterial({
    uniforms: { low: { value: new THREE.Color() }, top: { value: new THREE.Color() }, line: { value: 0.34 } },
    vertexShader: `
      varying float vDown;
      void main() {
        vDown = 0.5 - position.y;
        gl_Position = vec4(position.xy * 2.0, 1.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 low;
      uniform vec3 top;
      uniform float line;
      varying float vDown;
      void main() {
        float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
        gl_FragColor = vec4(mix(top, low, clamp(vDown / line, 0.0, 1.0)) + grain / 255.0, 1.0);
      }`,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

const MOODS = [
  { low: '#ffd3cc', top: '#ff9dba', sun: '#ffdfae', air: '#efd6f4', dusk: 0 },
  { low: '#ffe3cc', top: '#7cc3ea', sun: '#ffebc4', air: '#d3e2ff', dusk: 0 },
  { low: '#ffc694', top: '#f07a60', sun: '#ffca82', air: '#efd0ea', dusk: 0.22 },
  { low: '#dc9dcf', top: '#6a4bae', sun: '#ffb09c', air: '#cbb7f0', dusk: 0.74 },
  { low: '#a27acb', top: '#2d1f66', sun: '#ffbede', air: '#b7a4ea', dusk: 1 },
].map((mood) => ({ ...mood, ...Object.fromEntries(['low', 'top', 'sun', 'air'].map((name) => [name, new THREE.Color(mood[name])])) }));

const FINGER = 26;
const HEARING = 9;

export function createMapScene(canvas, sky, { stops, loose, school, still }) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: false, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor('#ffdbe8');
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const isSmall = Math.min(screen.width, screen.height) < 600;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const kit = createKit(renderer, createStudio(renderer), toTexture);
  const lens = createLens(renderer);
  const camera = new THREE.PerspectiveCamera(VIEW, 1, 0.3, 160);
  const caster = new THREE.Raycaster();
  const view = { width: 1, height: 1, isWide: true, free: [] };
  const density = { most: Math.min(window.devicePixelRatio || 1, 2), now: 0, slow: 0, count: 0 };

  let scene;
  let plan;
  let parts;
  let poses = [];
  let whole;
  let story = { stops, loose, school };
  let frames = 0;
  const forge = createForge(stops.filter(({ kind }) => kind === 'place').map(({ id }) => id));

  function dispose(root) {
    const seen = new Set();
    root.traverse((child) => {
      child.geometry?.dispose();
      child.dispose?.();
      child.customDepthMaterial?.dispose();
      [child.material].flat().filter(Boolean).forEach((material) => {
        if (material === kit.gold || seen.has(material)) return;
        seen.add(material);
        ['map', 'emissiveMap', 'bumpMap'].forEach((name) => material[name]?.dispose());
        material.userData.extra?.forEach((texture) => texture.dispose());
        material.dispose();
      });
    });
  }

  function* warm() {
    const { shows, pod, sun, air } = parts;
    const [hidden, meshes] = [[], []];
    shows.root.traverse((own) => {
      if (!own.visible) hidden.push(own);
      if (own.isMesh) meshes.push(own);
    });
    pod?.shoot();
    yield;
    const eye = camera.clone();
    eye.layers.set(WARM);
    [sun, air].forEach((own) => own.layers.enable(WARM));
    renderer.getViewport(frame);
    for (let i = 0; i < meshes.length; i += WARM_EACH) {
      const some = meshes.slice(i, i + WARM_EACH).map((mesh) => ({ mesh, count: mesh.count, isCulled: mesh.frustumCulled }));
      hidden.forEach((own) => { own.visible = true; });
      some.forEach(({ mesh }) => {
        mesh.layers.enable(WARM);
        mesh.frustumCulled = false;
        if (mesh.isInstancedMesh) mesh.count = Math.max(1, mesh.count);
      });
      renderer.setViewport(0, 0, 1, 1);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, eye);
      renderer.setViewport(frame);
      some.forEach(({ mesh, count, isCulled }) => {
        mesh.layers.disable(WARM);
        mesh.frustumCulled = isCulled;
        if (mesh.isInstancedMesh) mesh.count = count;
      });
      hidden.forEach((own) => { own.visible = false; });
      yield;
    }
    renderer.shadowMap.needsUpdate = true;
  }

  function* build() {
    if (scene) dispose(scene);
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#ffdbe8', 12, 30);
    plan = yield* planMap(story.stops, story.loose, view.width / view.height);
    yield;
    const sun = new THREE.DirectionalLight('#ffffff', Math.PI * 0.84);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(isSmall ? 1536 : 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3.2;
    const air = new THREE.HemisphereLight('#ffffff', '#e9b2c2', Math.PI * 0.5);
    scene.add(sun, sun.target, air);
    const puffs = createPuffs();
    const pod = yield* createPod(plan, { isWide: view.isWide, puffs });
    yield;
    const land = yield* createLand(kit, plan, pod, story.school);
    yield;
    const thread = createThread(kit, plan, sizeFor(view.isWide));
    const prints = createPrints(kit, plan, story.stops, { sharp: view.height * Math.min(window.devicePixelRatio || 1, 2) > 1250 });
    yield;
    const tracks = createTracks(plan);
    const pair = yield* createPair(kit, plan, story.stops, { isWide: view.isWide, puffs, tracks });
    const critters = createCritters(plan, land.crowded);
    const life = createLife(plan, land.crowded, puffs);
    yield;
    const props = createProps(kit, plan);
    const shows = yield* createShows(kit, plan, story.stops, { isWide: view.isWide, school: land.school, pod });
    const sparks = createSparks(kit, 34);
    const heaven = createSky();
    const dust = createDust();
    yield;
    scene.add(heaven, land.root, thread.root, prints.root, pair.root, props.root, shows.root, sparks.mesh, dust.points, puffs.mesh, tracks.root, critters.root, life.root);
    const shades = [0, 1].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    scene.traverse((child) => {
      if (child.isInstancedMesh && child.castShadow) child.customDepthMaterial = shades[Number(Boolean(child.instanceColor))];
    });
    if (pod) pod.dig(createSoil(renderer, scene, { ...land.floor, sun, air }), land.floor.clock);
    parts = { heaven, dust, pod, sun, air, land, thread, prints, pair, props, shows, sparks, puffs, tracks, critters, life, shades };
    let mood = 0;
    const chapters = story.stops.filter(({ kind }) => kind === 'chapter');
    story.stops.forEach((stop) => {
      if (stop.kind === 'chapter') mood = chapters.length > 1 ? (chapters.indexOf(stop) / (chapters.length - 1)) * 3 : 0;
      stop.mood = stop.kind === 'end' ? 4 : (stop.kind === 'place' && PLACES[stop.id].mood) || mood;
    });
    aim();
    plan.sites.forEach(({ id }) => forge.when(id).then((made) => settle(land, id, made)));
  }

  function picturesOf(root) {
    const pictures = new Set();
    root.traverse(({ material }) => [material].flat().filter(Boolean).forEach(({ map, emissiveMap, bumpMap, userData }) => {
      [map, emissiveMap, bumpMap, ...(userData.extra ?? [])].forEach((texture) => { if (texture?.image) pictures.add(texture); });
    }));
    return pictures;
  }

  async function settle(land, id, made) {
    if (parts.land !== land) return;
    const { root, show } = land.settle(id, made);
    root.traverse((child) => { if (child.isInstancedMesh && child.castShadow) child.customDepthMaterial = parts.shades[Number(Boolean(child.instanceColor))]; });
    picturesOf(root).forEach((texture) => renderer.initTexture(texture));
    await renderer.compileAsync(root, camera, scene).catch(() => {});
    if (parts.land !== land) return;
    show();
    renderer.shadowMap.needsUpdate = true;
  }

  const finish = (steps) => { while (!steps.next().done); };

  const turns = new MessageChannel();
  turns.port1.start();
  const breathe = () => new Promise((resolve) => {
    turns.port1.addEventListener('message', resolve, { once: true });
    turns.port2.postMessage(0);
  });

  async function spread(steps) {
    for (let since = performance.now(); !steps.next().done;) {
      if (performance.now() - since < SLICE) continue;
      await breathe();
      since = performance.now();
    }
  }

  function fit([wide, tall], [across, down]) {
    return Math.max(tall / (2 * HALF * down), (wide * view.height) / (2 * HALF * across * view.width));
  }

  function aim() {
    const { isWide } = view;
    let side = 0;
    poses = story.stops.map((stop, i) => {
      const { x, z } = plan.places[i];
      const land = plan.landAt(x);
      const free = view.free[i] ?? 0.56;
      if (stop.kind === 'start') {
        return {
          target: [x - 0.25, land + 0.5, z - 0.4], pitch: isWide ? 0.4 : 0.42, distance: isWide ? 7.4 : 9.2, center: isWide ? [0.7, 0.62] : [0.5, 0.72],
        };
      }
      if (stop.kind === 'chapter') {
        return {
          target: [x, land + 1.6, z - GARLAND.back], pitch: isWide ? 0.17 : 0.2, distance: fit([4.7, plan.school?.at === i ? 2.5 : 2.3], isWide ? [0.56, 0.42] : [0.9, clamp(free - 0.2, 0.22, 0.42)]), center: isWide ? [0.5, 0.34] : [0.5, clamp(free - 0.225, 0.2, 0.33)],
        };
      }
      if (stop.kind === 'end') {
        return {
          target: [plan.heart.x, land + 0.85, plan.heart.z + 0.2], pitch: 0.62, distance: fit([plan.heart.wide + 0.9, 3.4], isWide ? [0.4, 0.72] : [0.84, clamp(free - 0.13, 0.24, 0.46)]), center: isWide ? [0.68, 0.5] : [0.5, clamp((free + 0.06) / 2, 0.18, 0.3)],
        };
      }
      side += 1;
      if (stop.kind === 'place') {
        const { size } = plan.sites.find(({ at }) => at === i);
        return {
          target: [x, land + 1.02 * size, z - PLACE.away - PLACE.front * size],
          pitch: isWide ? 0.17 : 0.2,
          distance: fit([4.75 * size, 2.7 * size], isWide ? [0.64, 0.62] : [0.94, clamp(free - 0.14, 0.24, 0.44)]),
          center: isWide ? [side % 2 ? 0.62 : 0.38, 0.48] : [0.5, clamp(free / 2 + 0.04, 0.24, 0.35)],
        };
      }
      const [first, ...more] = stop.photos;
      const size = first ? sizeOf(first) : [1.64, 2.05];
      const wide = size[0] + (more.length ? 1.5 + (more.length > 1 ? 0.7 : 0) : 0.15) + (isWide ? 0.9 : 0);
      return {
        target: [x + (more.length === 1 ? 0.45 : 0), land + size[1] / 2 + 0.05, z - BEHIND - 0.02],
        pitch: isWide ? 0.17 : 0.15,
        distance: Math.max(5.2, fit([wide, size[1] + 0.35], isWide ? [0.5, 0.64] : [0.9, clamp(free - 0.14, 0.26, 0.42)])),
        center: isWide ? [side % 2 ? 0.7 : 0.3, 0.47] : [0.5, clamp(free / 2 + 0.02, 0.22, 0.31)],
      };
    });

    const { land } = parts;
    const [cx, cz] = land.middle;
    const room = isWide ? { top: 0.07, side: 0.04, bottom: 0.04 } : { top: 0.09, side: 0.02, bottom: 0.04 };
    const pose = (distance) => ({ target: [cx, 0, cz], pitch: isWide ? 0.9 : 1.06, distance, center: [0.5, 0.5] });
    const spot = new THREE.Vector3();
    const reach = (distance) => {
      place(pose(distance));
      return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => {
        spot.set(cx + (a * land.wide) / 2, 0, cz + (b * land.deep) / 2).project(camera);
        return [spot.x, spot.y];
      });
    };
    let [low, high] = [8, 260];
    for (let i = 0; i < 30; i += 1) {
      const middle = (low + high) / 2;
      const spots = reach(middle);
      const [left, right] = [Math.min(...spots.map(([a]) => a)), Math.max(...spots.map(([a]) => a))];
      const [bottom, top] = [Math.min(...spots.map(([, b]) => b)), Math.max(...spots.map(([, b]) => b))];
      const fits = right - left < 2 - room.side * 4 && top - bottom < 2 - (room.top + room.bottom) * 2;
      if (fits) high = middle;
      else low = middle;
    }
    const spots = reach(high);
    const middle = (Math.min(...spots.map(([, b]) => b)) + Math.max(...spots.map(([, b]) => b))) / 2;
    whole = { ...pose(high), center: [0.5, 0.5 + middle / 2 + (room.top - room.bottom) / 2] };
  }

  function place({ target: [x, y, z], pitch, distance, center: [a, b] }) {
    camera.position.set(x, y + Math.sin(pitch) * distance, z + Math.cos(pitch) * distance);
    camera.rotation.set(-pitch, 0, 0);
    camera.aspect = view.width / view.height;
    camera.setViewOffset(view.width, view.height, (0.5 - a) * view.width, (0.5 - b) * view.height, view.width, view.height);
    camera.updateMatrixWorld();
  }

  const blend = (one, other, t) => ({
    target: one.target.map((value, i) => mix(value, other.target[i], t)),
    pitch: mix(one.pitch, other.pitch, t),
    distance: Math.exp(mix(Math.log(one.distance), Math.log(other.distance), t)),
    center: one.center.map((value, i) => mix(value, other.center[i], t)),
  });

  function poseAt(progress) {
    const most = poses.length - 1;
    const i = Math.min(most, Math.floor(progress));
    if (i >= most) return poses[most];
    const part = progress - i;
    if (!part) return poses[i];
    const [one, other] = [poses[i], poses[i + 1]];
    const eased = smooth(part);
    const now = blend(one, other, eased);
    const at = plan.pathAt(i + eased);
    const [from, to] = [plan.places[i], plan.places[i + 1]];
    now.target[0] = at.x + mix(one.target[0] - from.x, other.target[0] - to.x, eased);
    now.target[2] = at.z + mix(one.target[2] - from.z, other.target[2] - to.z, eased);
    const rise = Math.sin(part * Math.PI) ** 1.5;
    now.pitch += rise * 0.13;
    now.distance = mix(now.distance, view.isWide ? 7.4 : 9, rise * 0.86);
    now.center[0] = mix(now.center[0], 0.5, rise);
    now.center[1] = mix(now.center[1], view.isWide ? 0.64 : 0.58, rise);
    now.target[1] = mix(now.target[1], plan.landAt(at.x) + 0.75, rise);
    return now;
  }

  const colors = { low: new THREE.Color(), top: new THREE.Color() };
  let painted = '';
  function skyline({ target: [, y], pitch, distance, center: [, b] }, far, shown) {
    const down = Math.asin(clamp((y + Math.sin(pitch) * distance) / far, 0, 0.9));
    const at = b - Math.tan(pitch - down) / (2 * HALF);
    return mix(clamp(at + 0.03, 0.05, 0.34), 0.34, shown);
  }

  function paintSky(progress, shown, line) {
    const list = story.stops;
    const i = Math.min(list.length - 1, Math.floor(progress));
    const mood = mix(list[i].mood, list[Math.min(list.length - 1, i + 1)].mood, smooth(clamp(progress - i)));
    const at = Math.min(MOODS.length - 2, Math.floor(mood));
    const [one, other] = [MOODS[at], MOODS[at + 1]];
    const part = mood - at;
    colors.low.lerpColors(one.low, other.low, part);
    colors.top.lerpColors(one.top, other.top, part);
    const { heaven, sun, air } = parts;
    sun.color.lerpColors(one.sun, other.sun, part);
    air.color.lerpColors(one.air, other.air, part);
    scene.fog.color.copy(colors.low);
    const { uniforms } = heaven.material;
    uniforms.low.value.copy(colors.low).convertLinearToSRGB();
    uniforms.top.value.copy(colors.top).convertLinearToSRGB();
    uniforms.line.value = line;
    const words = `${colors.low.getStyle()} ${colors.top.getStyle()}`;
    if (still && words !== painted) {
      painted = words;
      sky.style.setProperty('--low', colors.low.getStyle());
      sky.style.setProperty('--top', colors.top.getStyle());
    }
    return mix(one.dusk, other.dusk, part) * (1 - shown * 0.35);
  }

  const corner = new THREE.Vector3();
  const frame = new THREE.Vector4();
  function rectOf(own) {
    const { face } = own;
    face.updateWorldMatrix(true, false);
    const spots = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([a, b]) => {
      const { card, size } = own;
      corner.set(a * size[0], b * size[1], 0).applyMatrix4(card.matrixWorld).project(camera);
      return [((corner.x + 1) / 2) * view.width, ((1 - corner.y) / 2) * view.height];
    });
    const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  }

  function resolve(seconds) {
    if (!density.now) density.now = density.most;
    density.count += 1;
    density.slow = mix(density.slow || seconds * 1000, seconds * 1000, 0.06);
    if (density.count < 70 || density.slow < SLOW || density.now <= 1) return;
    density.now = Math.max(1, density.now * 0.8);
    density.count = 0;
    density.slow = 0;
    renderer.setPixelRatio(density.now);
    renderer.setSize(view.width, view.height, false);
  }

  function project(x, y, z) {
    corner.set(x, y, z).project(camera);
    return [((corner.x + 1) / 2) * view.width, ((1 - corner.y) / 2) * view.height];
  }

  function stretch() {
    const [width, height] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    view.width = width;
    view.height = height;
    view.isWide = width / height > 1;
    density.now ||= density.most;
    renderer.setPixelRatio(density.now);
    renderer.setSize(width, height, false);
  }

  const folkOf = (lifted) => (lifted > 0.5 ? [] : parts.pair.poses.filter(({ x }) => Number.isFinite(x)));
  const crowdOf = (lifted) => (lifted > 0.5 ? [] : [...folkOf(lifted), ...parts.pair.stuff()]);

  const shell = new THREE.Box3();
  const entry = new THREE.Vector3();
  function aimAt(px, py) {
    caster.setFromCamera({ x: (px / view.width) * 2 - 1, y: 1 - (py / view.height) * 2 }, camera);
  }
  function siteWithin(reach) {
    let [best, near] = [undefined, reach];
    plan.sites.forEach((site) => {
      const { x, y, z, size, high } = site;
      shell.min.set(x - PLACE.half * size, y, z - PLACE.rear * size);
      shell.max.set(x + PLACE.half * size, y + high * 0.7 * size, z + PLACE.front * size * 0.8);
      const far = caster.ray.intersectBox(shell, entry) ? entry.distanceTo(caster.ray.origin) : Infinity;
      if (far < near) [best, near] = [site, far];
    });
    return best;
  }

  function thingAt(px, py) {
    const { land, critters } = parts;
    aimAt(px, py);
    const site = siteWithin(30);
    let [best, score] = [undefined, 1];
    [...critters.things(), ...land.things()].forEach((thing) => {
      if (site && thing.name !== site.id && thing.z < site.z + PLACE.front * site.size * 0.8) return;
      const [x, foot] = project(thing.x, thing.y, thing.z);
      if (corner.z > 1) return;
      const [, top] = project(thing.x, thing.y + thing.tall, thing.z);
      const half = Math.max(thing.what === 'critter' ? FINGER : FINGER * 0.6, (foot - top) / 2);
      const wide = half * (thing.what === 'cloud' ? 1.9 : thing.what === 'giant' ? 1.1 : 0.85);
      const far = Math.hypot((px - x) / wide, (py - (foot + top) / 2) / (half * 1.08)) + (thing.what === 'critter' ? -0.4 : 0) - thing.z * 0.004 + plan.edges.near * 0.004;
      if (site && thing.name === site.id && !best) best = thing;
      if (far < score) [best, score] = [thing, far];
    });
    return best;
  }

  function groundAt(px, py) {
    aimAt(px, py);
    const { origin, direction } = caster.ray;
    if (direction.y > -0.02) return undefined;
    const t = (0.1 - origin.y) / direction.y;
    const [x, z] = [origin.x + direction.x * t, origin.z + direction.z * t];
    const { edges } = plan;
    return t < 30 && x > edges.left && x < edges.right && z > edges.far && z < edges.near ? { what: 'ground', x, y: plan.landAt(x), z, tall: 0, color: '#fff6ee' } : undefined;
  }

  const zoneAt = (progress) => plan.zones[clamp(Math.round(progress), 0, plan.zones.length - 1)] ?? 0;
  const touched = [];
  function listen(noises, { target: [x, , z] }, zone) {
    return noises.map(({ x: a, y: b, z: c, ...own }) => {
      if (a === undefined) return { zone, ...own };
      const [px] = project(a, b, c);
      return { zone, ...own, pan: clamp((px / view.width) * 2 - 1, -1, 1) * (view.isWide ? 0.7 : 0.4), near: clamp(1.25 - Math.hypot(a - x, c - z) / HEARING) };
    });
  }

  let wasWide;
  return {
    view,

    canTouch: (x, y) => !still && Boolean(thingAt(x, y)),

    touch(x, y, time) {
      if (still) return;
      const thing = thingAt(x, y) ?? groundAt(x, y);
      if (!thing) return;
      const { pair, puffs } = parts;
      const { what, own, color } = thing;
      if (own) own.poked = time;
      pair.notice(thing, time);
      if (what === 'cloud') {
        for (let i = 0; i < 16; i += 1) puffs.add({ x: thing.x + (((i * 0.618) % 1) - 0.5) * 1.5 * own.size, y: thing.y - (i % 4) * 0.08, z: thing.z + 0.1 + (i % 3) * 0.05, up: -2.1 - (i % 3) * 0.35, size: 0.034, long: 1 + (i % 4) * 0.12, color });
      } else if (what === 'plant') {
        for (let i = 0; i < 9; i += 1) {
          const turn = i * 2.4;
          puffs.add({ x: thing.x + Math.cos(turn) * 0.2, y: thing.y + thing.tall * (0.55 + (i % 3) * 0.16), z: thing.z + Math.sin(turn) * 0.2, side: Math.cos(turn) * 0.9, ahead: Math.sin(turn) * 0.7, up: 0.3 - (i % 3) * 0.32, size: 0.036, long: 0.9, color });
        }
      } else puffs.ring({ x: thing.x, y: thing.y, z: thing.z + (what === 'house' ? 0.3 : 0), many: what === 'giant' ? 12 : 8, size: what === 'giant' ? 0.16 : what === 'ground' ? 0.045 : 0.06, reach: what === 'giant' ? 2.4 : 0.9, color });
      touched.push({ kind: 'touch', what, name: thing.name, x: thing.x, y: thing.y, z: thing.z });
    },
    stir(time) { parts.pair.stir(time); },

    async open() {
      stretch();
      await spread(build());
      wasWide = view.isWide;
      renderer.shadowMap.needsUpdate = true;
    },

    clear(free) {
      if (free.every((share, i) => Math.abs(share - (view.free[i] ?? 0)) < 0.004)) return;
      view.free = free;
      aim();
    },
    resize() {
      stretch();
      if (wasWide !== view.isWide) finish(build());
      else aim();
      wasWide = view.isWide;
      renderer.shadowMap.needsUpdate = true;
    },

    tell(news) {
      story = news;
      finish(build());
      renderer.shadowMap.needsUpdate = true;
    },

    draw({ progress, shown, seconds, time, raised, speed, look, isReady }) {
      const { sun, land, thread, prints, pair, props, shows, sparks, puffs, tracks, critters, life } = parts;
      const lifted = smooth(clamp(shown));
      const pose = lifted < 1 ? blend(poseAt(progress), whole, lifted) : whole;
      place(pose);
      const dusk = paintSky(progress, lifted, skyline(pose, pose.distance + 27, lifted));
      const [x, , z] = pose.target;
      const fog = Math.exp(mix(0, 4, lifted));
      scene.fog.near = (pose.distance + 8) * fog;
      scene.fog.far = (pose.distance + 27) * fog;
      const half = mix(9.5, Math.max(land.wide, land.deep) * 0.56, lifted);
      if (Math.abs(sun.shadow.camera.right - half) > 0.01) {
        Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 90 });
        sun.shadow.camera.updateProjectionMatrix();
      }
      const step = (half * 2) / sun.shadow.mapSize.x;
      const snap = (value) => Math.round(value / step) * step;
      sun.target.position.set(snap(mix(x, land.middle[0], lifted)), 0, snap(mix(z - 2.4, land.middle[1], lifted)));
      sun.position.copy(sun.target.position).add(corner.set(-21, 25, 15));
      const travel = Math.min(1, Math.abs(progress - Math.round(progress)) * 2);
      const moved = land.move({
        seconds, time, x, z: z - 3.2, reach: lifted * 70, dusk, lifted, camera: camera.position, still, folk: folkOf(lifted), stuff: crowdOf(lifted),
      });
      const news = pair.move({ progress, seconds, time, still, speed, look, raised, whole: lifted });
      critters.move({ x, z: z - 1, time, seconds, folk: folkOf(lifted), ride: parts.pair.ride, isPassing: Math.abs(speed) > 0.05, still, lifted });
      life.move({ x, z: z - 2.4, time, zone: plan.zones[Math.min(plan.zones.length - 1, Math.round(progress))] ?? 0, still, lifted, folk: folkOf(lifted) });
      if (!still) {
        puffs.move(seconds);
        tracks.move(seconds);
      }
      const laid = props.move({ progress, whole: lifted, tilt: news.tilt, act: news.act, leg: news.leg, p: news.p, time: still ? 0 : time });
      const isShowing = shows.move({ progress, time, still, levels: pair.levels });
      thread.move({ progress, hold: pair.hold, time: still ? 0 : time, seconds, still, folk: folkOf(lifted), ride: pair.ride });
      prints.move({ progress, whole: lifted, time, still, speed, raised, camera: camera.position, fog: scene.fog });
      sparks.move(seconds);
      frames += 1;
      const isStirred = moved || laid || isShowing || news.moved || travel || (lifted > 0 && lifted < 1);
      if ((isStirred && (!isSmall || frames % 2 === 0)) || frames % 3 === 0) renderer.shadowMap.needsUpdate = true;
      parts.dust.move({ target: pose.target, time: still ? 0 : time, dusk, height: view.height * density.now, level: 1 - lifted });
      parts.pod?.shoot();
      renderer.render(scene, camera);
      lens.draw({ middle: 1 - pose.center[1], half: mix(mix(0.3, 0.17, travel), 0.34, lifted), most: 1 - lifted * 0.5, dusk });
      if (isReady) resolve(seconds);
      const i = clamp(Math.floor(progress), 0, plan.zones.length - 1);
      const ahead = Math.min(plan.zones.length - 1, i + 1);
      return {
        noises: listen([...news.noises, ...props.noises(), ...land.noises(), ...critters.noises(), ...life.noises(), ...touched.splice(0)], pose, zoneAt(progress)),
        zones: [plan.zones[i] ?? 0, plan.zones[ahead] ?? 0, smooth(clamp((progress - i - 0.3) / 0.4))],
        act: news.act,
        p: news.p,
        lifted,
      };
    },

    call(who, time) {
      const { pair, sparks } = parts;
      const said = pair.call(who, time);
      if (said === 'five' && !still) setTimeout(() => {
        const [x, y, z] = pair.middle();
        sparks.burst({ y: 0, wide: 0.7, size: 0.9, speed: 0.8 });
        sparks.mesh.position.set(x, y + 1.05, z + 0.1);
      }, pair.fiveAt * 1000);
      return said;
    },
    zoneOf: (i) => parts.shows.zoneOf(i),
    long: (leg) => plan.long(leg),
    press(who, isOn, time) { parts.pair.press(who, isOn, time); },
    awake(i, time) {
      const { land, pair, shows, sparks } = parts;
      const { x, z } = plan.places[i];
      land.wake({ x, z, zone: shows.zoneOf(i) }, time);
      shows.start(i, time);
      if (still) return;
      pair.rejoice(time);
      sparks.burst({ y: 0, wide: 2.6, size: 1.1, speed: 1.2 });
      sparks.mesh.position.set(x, plan.landAt(x) + 1.5, z - 0.6);
    },
    boxOf(who) { return parts.pair.boxOf(who, project); },

    dress(progress, isWhole) { parts.prints.dress(progress, isWhole); },

    burst() {
      const { sparks } = parts;
      sparks.burst({ y: 0, wide: 2.4, size: 1.4, speed: 1.1 });
      sparks.mesh.position.set(plan.heart.x, plan.landAt(plan.heart.x) + 1.4, plan.heart.z + 0.4);
    },

    rect(i, k = 0) {
      const own = parts.prints.sets[i]?.[k];
      return own && rectOf(own);
    },
    unseal(i) { parts.prints.unseal(i); },
    show(i, k, isShown) {
      const own = parts.prints.sets[i]?.[k];
      if (own) own.holder.visible = isShown;
    },
    labels: () => plan.places.map(({ x, z }, i) => {
      const isEnd = story.stops[i].kind === 'end';
      corner.set(isEnd ? plan.heart.x : x, plan.landAt(x), z + 0.35).project(camera);
      return [((corner.x + 1) / 2) * view.width, ((1 - corner.y) / 2) * view.height];
    }),

    pick(x, y) {
      aimAt(x, y);
      const own = parts.prints.faces();
      const [hit] = caster.intersectObjects(own.map(({ face }) => face), false);
      if (!hit || siteWithin(hit.distance)) return undefined;
      const found = own.find(({ face }) => face === hit.object);
      return {
        photo: found.photo,
        stop: parts.prints.sets.findIndex((set) => set?.includes(found)),
        rect: () => rectOf(found),
        show: (isShown) => { found.holder.visible = isShown; },
      };
    },

    async compile() {
      await renderer.compileAsync(scene, camera);
      await spread(warm());
      await spread(function* upload() {
        for (const texture of picturesOf(scene)) {
          renderer.initTexture(texture);
          yield;
        }
      }());
    },
  };
}
