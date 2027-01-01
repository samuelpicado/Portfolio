import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { paintShade } from '../../carta/letter-paint.js';
import { createKit, createShowroom } from '../../lobby/lobby-kit.js';
import { SHADOW, SOFT, tableDensity } from '../../comun/sharpness.js';

const FOV = 24;
const SPAN = 6;
const SUN = [-3.6, 5.4, 8];
const SHARES = [1, 0.8, 0.64, 0.5];
const SLOW = 23;
const WATCHED = 36;
const RESTING = 700;
const SQUARE = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROUND = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
const LONGEST = 4000;
const SHADED = 4.1;
const never = () => new Promise(() => {});
export const smooth = (part) => part * part * (3 - 2 * part);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function blank(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext('2d', SOFT);
  brush.imageSmoothingQuality = 'high';
  draw(brush, width, height);
  return canvas;
}

function paintMark(kind) {
  return blank(512, 512, (brush) => {
    brush.scale(4, 4);
    brush.translate(64, 64);
    const ring = (radius, width, color) => {
      brush.lineWidth = width;
      brush.strokeStyle = color;
      brush.beginPath();
      brush.arc(0, 0, radius, 0, Math.PI * 2);
      brush.stroke();
    };
    if (kind === 'goal') {
      brush.shadowColor = 'rgba(16, 40, 46, .5)';
      brush.shadowBlur = 32;
      brush.fillStyle = '#fff';
      brush.beginPath();
      brush.arc(0, 0, 21, 0, Math.PI * 2);
      brush.fill();
      brush.shadowBlur = 0;
      brush.fillStyle = '#0c8a78';
      brush.beginPath();
      brush.arc(0, 0, 14, 0, Math.PI * 2);
      brush.fill();
    } else if (kind === 'take') {
      ring(50, 15, 'rgba(16, 40, 46, .28)');
      ring(50, 11, '#fff');
      ring(50, 5, '#d3202f');
    } else if (kind === 'able') {
      ring(53, 9, 'rgba(16, 40, 46, .22)');
      ring(53, 5, '#fff');
    } else {
      const glow = brush.createRadialGradient(0, 0, 8, 0, 0, 62);
      glow.addColorStop(0, 'rgba(255, 255, 255, .95)');
      glow.addColorStop(0.55, 'rgba(255, 255, 255, .5)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      brush.fillStyle = glow;
      brush.fillRect(-64, -64, 128, 128);
    }
  });
}

function shineFrom(sun, place) {
  sun.position.set(...place);
  sun.intensity = Math.PI / (sun.position.z / sun.position.length());
}

const ROOM = [0.46, 0.455, 0.47];
const DAY = { sky: ROOM, sun: ROOM.map((value) => 1.06 - value) };
function light(scene) {
  const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(...DAY.sun), 1);
  shineFrom(sun, SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW, SHADOW);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = SHADOW / 760;
  Object.assign(sun.shadow.camera, { near: 2, far: 20 });
  const sky = new THREE.AmbientLight(new THREE.Color().setRGB(...DAY.sky), Math.PI);
  scene.add(sun, sun.target, sky);
  return { sun, sky };
}

function surround(renderer) {
  const place = new THREE.Scene();
  const sky = new THREE.CanvasTexture(blank(8, 256, (brush, width, height) => {
    const coat = brush.createLinearGradient(0, 0, 0, height);
    [[0, '#ffffff'], [0.2, '#f8fcfd'], [0.38, '#d8dfe1'], [0.455, '#80898d'], [0.485, '#f6fafb'], [0.52, '#abb3b6'], [0.62, '#697378'], [0.8, '#49545a'], [1, '#5a676c']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(0, 0, width, height);
  }));
  sky.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide }));
  place.add(dome);
  const box = new THREE.BoxGeometry();
  [['#fffaf2', 7, [6, 4, 0.3], [-6, 5, 10]], ['#ffffff', 3.4, [0.3, 9, 3], [12, 2, 5]], ['#ffffff', 2.2, [0.3, 6, 2], [-12, -3, 4]], ['#f4fbff', 2.4, [12, 0.3, 3], [0, 13, 5]], ['#f4fbff', 1.7, [9, 0.3, 1.6], [2, -13, 6]]].forEach(([color, level, size, at]) => {
    const panel = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(level) }));
    panel.scale.set(...size);
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    if (size[2] !== 0.3) panel.rotation.set(0, 0, 0);
    place.add(panel);
  });
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(place, 0.022);
  generator.dispose();
  place.traverse((some) => {
    some.material?.dispose();
    some.geometry?.dispose();
  });
  sky.dispose();
  return texture;
}

function deepen(material, edge) {
  const deep = { value: new THREE.Color(edge) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.deep = deep;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 deep;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float facing = saturate(dot(normal, normalize(vViewPosition)));
        diffuseColor.rgb *= mix(deep, vec3(1.0), smoothstep(0.05, 0.95, facing));`);
  };
  material.customProgramCacheKey = () => 'deepen';
  return material;
}

export function createStage(canvas, tagsPlace, { reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 90);
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const { sun, sky } = light(scene);
  const kit = createKit(renderer, undefined, toTexture);
  const around = surround(renderer);
  const enamel = (color, edge, options) => deepen(kit.shiny({ color, envMap: around, envMapIntensity: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, ...options }), edge);
  const coats = {
    rose: enamel('#cf2136', '#5c2a22'),
    chrome: kit.metal({ color: '#f6f3f9', envMap: around, roughness: 0.17, envMapIntensity: 1.12 }),
    gold: kit.metal({ color: '#ffd27a', envMap: around, roughness: 0.2, metalness: 0.94, envMapIntensity: 1.2 }),
    walnut: enamel('#5f3c27', '#a58a72', { envMapIntensity: 0.22, roughness: 0.42, clearcoat: 0.18, clearcoatRoughness: 0.2, specularIntensity: 0.5, specularColor: '#ffdcb4' }),
    deep: enamel('#2c1f19', '#8c7a6c', { envMapIntensity: 0.2, roughness: 0.5, clearcoat: 0.15, specularIntensity: 0.5, specularColor: '#ffdcb4' }),
    violet: enamel('#8a3bd8', '#5a3a78'),
    sea: enamel('#12908a', '#1d5a5c'),
    cream: enamel('#f3e6cc', '#b09a78'),
    ivory: enamel('#fff4e6', '#ad9c88', { envMapIntensity: 0.4 }),
    felt: new THREE.MeshLambertMaterial({ color: '#2c6a72' }),
  };
  const world = new THREE.Group();
  scene.add(world);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: '#173b42', opacity: 0.3, depthWrite: false }));
  cloth.receiveShadow = true;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(paintShade(undefined, '23, 52, 62')), transparent: true, depthWrite: false, opacity: 0.8 }));
  shade.renderOrder = -2;
  cloth.renderOrder = -1;
  scene.add(shade, cloth);
  const markPlane = new THREE.PlaneGeometry(1, 1);
  const [shadowy, manyShadowy] = [0, 1].map(() => {
    const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    return Object.defineProperty(material, 'map', { get: () => null, set: () => {} });
  });
  const markMaps = Object.fromEntries(['goal', 'take', 'able', 'last'].map((kind) => [kind, toTexture(paintMark(kind))]));
  Object.values(markMaps).forEach((map) => renderer.initTexture(map));

  const view = {
    width: 1, height: 1, tilt: 0.5, size: [8, 8, 1], at: [0, 0], thick: 0.4, inset: [0, 0, 0, 0], scale: 1, far: 20, shift: [0, 0], lift: 0, turn: 0, center: [0, 0, 0],
  };
  const running = new Set();
  const lively = new Map();
  const marks = [];
  let tags = [];
  let session = 0;
  let isOpen = false;
  let isDirty = false;
  let isHeld = false;
  let frame = 0;
  let last = 0;
  let share = 0;
  let beats = [];
  let resting = 0;
  const [spot, ray] = [new THREE.Vector3(), new THREE.Raycaster()];
  const level = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  function aim() {
    const { turn, tilt, far, lift, center: [x, y, z] } = view;
    camera.up.set(-Math.sin(turn), Math.cos(turn), 0);
    camera.position.set(Math.sin(turn) * Math.sin(tilt), -Math.cos(turn) * Math.sin(tilt), Math.cos(tilt)).multiplyScalar(far);
    camera.position.x += x;
    camera.position.y += y;
    camera.position.z += z + lift;
    camera.lookAt(x, y, z + lift);
    camera.updateMatrixWorld();
  }

  const project = (x, y, z = 0) => {
    spot.set(x, y, z).applyMatrix4(world.matrixWorld).project(camera);
    return { x: ((spot.x + 1) / 2) * view.width, y: ((1 - spot.y) / 2) * view.height };
  };

  let gliding;
  const poseOf = () => ({ turn: view.turn, tilt: view.tilt, far: view.far, center: [...view.center], shift: [...view.shift] });
  function hold(pose) {
    Object.assign(view, pose);
    camera.setViewOffset(view.width, view.height, ...view.shift, view.width, view.height);
    aim();
  }

  function fit() {
    const {
      width, height, size: [wide, tall, top], at, thick, inset, isRound,
    } = view;
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const [roomWide, roomTall] = [Math.max(80, width - inset[1] - inset[3]), Math.max(80, height - inset[0] - inset[2])];
    const edges = isRound ? ROUND : SQUARE;
    const corners = view.hull ?? edges.flatMap(([x, y]) => [-thick, top].map((z) => [at[0] + (x * wide) / 2, at[1] + (y * tall) / 2, z]));
    const measure = () => {
      aim();
      const all = corners.map((corner) => project(...corner));
      return ['x', 'y'].map((axis) => [Math.min(...all.map((some) => some[axis])), Math.max(...all.map((some) => some[axis]))]);
    };
    let [near, far] = [4, 80];
    for (let i = 0; i < 26; i += 1) {
      view.far = (near + far) / 2;
      const [[left, right], [up, down]] = measure();
      if (right - left > roomWide || down - up > roomTall) near = view.far;
      else far = view.far;
    }
    view.far = far;
    const [[left, right], [up, down]] = measure();
    view.shift = [(left + right) / 2 - (inset[3] + roomWide / 2), (up + down) / 2 - (inset[0] + roomTall / 2)];
    camera.setViewOffset(width, height, ...view.shift, width, height);
    aim();
    const [from, to] = [project(0, 0, 0), project(1, 0, 0)];
    tagsPlace.style.setProperty('--unit', `${Math.hypot(to.x - from.x, to.y - from.y).toFixed(1)}px`);
  }

  function placeTags() {
    tags.forEach(({ element, at }) => {
      const { x, y } = project(...at);
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    });
  }

  function sharpen() {
    if (!canvas.clientWidth) {
      renderer.setSize(1, 1, false);
      return;
    }
    renderer.setPixelRatio(tableDensity(view.width, view.height, SHARES[share]));
    renderer.setSize(view.width, view.height, false);
  }
  function watch(beat) {
    if (share === SHARES.length - 1 || beat > 120) return;
    beats.push(beat);
    if (beats.length < WATCHED) return;
    const middle = beats.sort((one, other) => one - other)[WATCHED / 2];
    beats = [];
    if (middle < SLOW) return;
    share += 1;
    sharpen();
    isDirty = true;
  }

  function step(time) {
    frame = 0;
    if (!isOpen || document.hidden) return;
    if (last) watch(time - last);
    const passed = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    let isMoved = isDirty;
    let isCalm = false;
    [...running].forEach((some) => {
      some.spent += passed * 1000;
      const part = some.duration <= 0 ? 1 : clamp((some.spent - some.delay) / some.duration, 0, 1);
      if (some.spent >= some.delay) some.update(some.ease(part), part);
      isMoved = true;
      if (part < 1) return;
      running.delete(some);
      some.done();
    });
    lively.forEach((isQuiet, live) => {
      live(passed, time / 1000);
      if (isQuiet) isCalm = true;
      else isMoved = true;
    });
    isDirty = false;
    if (isMoved) renderer.shadowMap.needsUpdate = true;
    if (isMoved || isCalm) {
      renderer.render(scene, camera);
      placeTags();
    }
    if (running.size || lively.size || isDirty) stir(false);
    else last = 0;
  }
  function stir(isNew = true) {
    if (isNew) isDirty = true;
    if (!frame && isOpen && !isHeld) frame = requestAnimationFrame(step);
  }

  function release(object) {
    object.traverse((some) => {
      if (some.geometry && some.geometry !== markPlane) some.geometry.dispose();
      if (some.isInstancedMesh) some.dispose();
    });
    object.removeFromParent();
  }
  let own = [];
  let spare = [];
  let drawn = Promise.resolve();
  let tellDrawn = () => {};
  const models = new Map();
  const saved = new Map();
  function discard(texture) {
    texture.dispose();
    if (texture.isCanvasTexture) texture.image.width = 0;
  }
  function rest() {
    renderer.setSize(1, 1, false);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  function addMark() {
    const mesh = new THREE.Mesh(markPlane, stage.keep(new THREE.MeshBasicMaterial({ map: markMaps.goal, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    mesh.renderOrder = 3;
    mesh.visible = false;
    world.add(mesh);
    marks.push(mesh);
    return mesh;
  }

  const stage = {
    kit, coats, world, view, renderer, camera, scene, toTexture, manyShadowy,
    get session() { return session; },
    get drawn() { return drawn; },
    get isStill() { return reducedMotion.matches; },

    open({
      size, at = [0, 0], thick = 0.4, tilt = [0.42, 0.62], inset = [0, 0, 0, 0], span = SPAN, from = SUN, isRound = false, isBare = false, shaded = SHADED, fov = FOV, turns,
    }) {
      stage.close();
      stage.mood();
      clearTimeout(resting);
      isOpen = true;
      isHeld = true;
      drawn = new Promise((resolve) => { tellDrawn = resolve; });
      Object.assign(view, {
        size, at, thick, tilts: tilt, turns, inset, isRound, hull: undefined, lift: 0, turn: 0, center: [0, 0, 0],
      });
      gliding = undefined;
      camera.fov = fov;
      view.scale = span / Math.max(size[0], size[1]);
      world.scale.setScalar(view.scale);
      world.rotation.z = 0;
      Object.assign(sun.shadow.camera, { left: -shaded, right: shaded, top: shaded, bottom: -shaded });
      sun.shadow.camera.updateProjectionMatrix();
      stage.shine(from);
      cloth.visible = !isBare;
      shade.visible = !isBare;
      const low = -thick * view.scale;
      cloth.position.z = low;
      cloth.scale.set(40, 40, 1);
      shade.position.z = low + 0.002;
      stage.spread(size);
      sun.shadow.needsUpdate = true;
      addMark();
      stage.resize();
    },
    close({ isSaving = false } = {}) {
      session += 1;
      isOpen = false;
      isHeld = false;
      running.clear();
      lively.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      [...world.children].forEach(release);
      marks.length = 0;
      own.forEach((some) => {
        if (some.isMaterial) spare.push(some);
        else if (isSaving && some.name) saved.set(some.name, some);
        else discard(some);
      });
      own = [];
      tags.forEach(({ element }) => element.remove());
      tags = [];
      renderer.renderLists.dispose();
      clearTimeout(resting);
      resting = setTimeout(rest, RESTING);
    },
    keep(...some) {
      own.push(...some);
      return some[0];
    },
    picture: (canvas, color) => stage.keep(toTexture(canvas, color)),
    painting(name, paint) {
      const texture = saved.get(name) ?? toTexture(paint());
      saved.delete(name);
      texture.name = name;
      return stage.keep(texture);
    },
    forget() {
      saved.forEach(discard);
      saved.clear();
    },
    empty() {
      stage.forget();
      models.clear();
    },
    model(name, create) {
      if (!models.has(name)) models.set(name, create());
      return models.get(name);
    },

    resize() {
      view.width = canvas.clientWidth || window.innerWidth;
      view.height = canvas.clientHeight || window.innerHeight;
      const isWide = view.width > view.height;
      if (gliding) Object.assign(view, gliding);
      gliding = undefined;
      if (view.tilts) view.tilt = view.tilts[Number(isWide)];
      if (view.turns) view.turn = view.turns[Number(isWide)];
      sharpen();
      world.updateMatrixWorld(true);
      fit();
      stir();
    },
    refit() {
      world.updateMatrixWorld(true);
      fit();
      stir();
    },
    setInset(inset) {
      view.inset = inset;
      stage.resize();
    },
    glide(next, duration = 0, { ease = smooth, onStep = () => {} } = {}) {
      const from = poseOf();
      Object.assign(view, next);
      if (view.tilts) view.tilt = view.tilts[Number(view.width > view.height)];
      if (view.turns) view.turn = view.turns[Number(view.width > view.height)];
      world.updateMatrixWorld(true);
      fit();
      const to = poseOf();
      const pose = gliding = { ...to };
      if (!duration || reducedMotion.matches) {
        gliding = undefined;
        onStep(1);
        stir();
        return Promise.resolve();
      }
      const spin = Math.atan2(Math.sin(to.turn - from.turn), Math.cos(to.turn - from.turn));
      const between = (one, other, part) => one.map((value, i) => value + (other[i] - value) * part);
      hold(from);
      return stage.tween(duration, (part) => {
        if (gliding !== pose) return;
        onStep(part);
        if (part >= 1) {
          gliding = undefined;
          hold(to);
          return;
        }
        hold({
          turn: from.turn + spin * part, tilt: from.tilt + (to.tilt - from.tilt) * part, far: from.far * (to.far / from.far) ** part, center: between(from.center, to.center, part), shift: between(from.shift, to.shift, part),
        });
      }, { ease });
    },
    spread([wide, tall]) { shade.scale.set(wide * view.scale * 1.32, tall * view.scale * 1.32, 1); },
    mood({ sun: warm = DAY.sun, sky: soft = DAY.sky } = {}) {
      sun.color.setRGB(...warm);
      sky.color.setRGB(...soft);
      stir();
    },
    shine(place, [x, y] = [0, 0]) {
      shineFrom(sun, place);
      const target = sun.target.position.set(x * view.scale, y * view.scale, 0);
      sun.position.add(target);
      sun.target.updateMatrixWorld();
      shade.position.set(target.x + 0.06, target.y - 0.1, shade.position.z);
      sun.shadow.needsUpdate = true;
      stir();
    },
    async compile() {
      const now = session;
      await Promise.race([
        renderer.compileAsync(scene, camera).catch(() => {}), new Promise((resolve) => { setTimeout(resolve, LONGEST); }),
      ]);
      if (now !== session) return;
      const maps = own.filter(({ isTexture }) => isTexture);
      for (const map of maps) {
        renderer.initTexture(map);
        await new Promise((resolve) => { setTimeout(resolve, 16); });
        if (now !== session) return;
      }
      spare.forEach((some) => some.dispose());
      spare = [];
      stage.forget();
      isHeld = false;
      stir();
      tellDrawn();
    },
    render() {
      if (isHeld) return;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      placeTags();
    },
    stir,

    project,
    perUnit(x, y, z = 0) {
      const [across, along] = [Math.cos(view.turn) / 2, Math.sin(view.turn) / 2];
      const [one, other] = [project(x - across, y - along, z), project(x + across, y + along, z)];
      return Math.hypot(one.x - other.x, one.y - other.y);
    },
    rayAt(px, py) {
      ray.setFromCamera(new THREE.Vector2((px / view.width) * 2 - 1, 1 - (py / view.height) * 2), camera);
      return ray.ray.clone().applyMatrix4(world.matrixWorld.clone().invert());
    },
    onLevel(px, py, z = 0) {
      ray.setFromCamera(new THREE.Vector2((px / view.width) * 2 - 1, 1 - (py / view.height) * 2), camera);
      level.constant = -z * view.scale;
      const hit = ray.ray.intersectPlane(level, spot);
      return hit ? { x: hit.x / view.scale, y: hit.y / view.scale } : { x: 0, y: 0 };
    },

    tween(duration, update, { ease = smooth, delay = 0, isKept = false } = {}) {
      if (!isOpen) return never();
      const now = session;
      return new Promise((resolve) => {
        const quick = reducedMotion.matches && !isKept;
        running.add({
          duration: quick ? 0 : duration, delay: quick ? 0 : delay, update, ease, spent: 0, done: () => { if (now === session) resolve(); },
        });
        stir(false);
      });
    },
    wait(time) {
      const now = session;
      return new Promise((resolve) => { setTimeout(() => { if (now === session) resolve(); }, time); });
    },
    live(update, { isCalm = false } = {}) {
      lively.set(update, isCalm);
      stir(false);
      return () => lively.delete(update);
    },
    bound(promise) {
      const now = session;
      return new Promise((resolve, reject) => { promise.then((value) => { if (now === session) resolve(value); }, reject); });
    },

    add(geometry, material, { at = [0, 0, 0], turn, parent = world, casts = true, gets = true, order } = {}) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...at);
      if (turn) mesh.rotation.set(...turn);
      if (order !== undefined) mesh.renderOrder = order;
      mesh.castShadow = casts;
      mesh.receiveShadow = gets;
      mesh.customDepthMaterial = shadowy;
      parent.add(mesh);
      return mesh;
    },
    release(object) {
      release(object);
      stir();
    },

    hop(object, to, { duration = 360, arc = 0.5, delay = 0, lean, ease = smooth } = {}) {
      const from = object.position.clone();
      const goal = new THREE.Vector3(...to);
      const turn = {};
      let isStarted = false;
      object.userData.hop = turn;
      return stage.tween(duration, (part) => {
        if (object.userData.hop !== turn) return;
        if (!isStarted) {
          from.copy(object.position);
          isStarted = true;
        }
        object.position.lerpVectors(from, goal, part);
        object.position.z += Math.sin(part * Math.PI) * arc;
        if (lean !== undefined) object.rotation.z = lean;
      }, { delay, ease });
    },

    mark(list) {
      marks.forEach((some) => { some.visible = false; });
      list.forEach(({
        x, y, z = 0, kind, map = markMaps[kind], size = 1,
      }, i) => {
        const mesh = marks[i] ?? addMark();
        mesh.visible = true;
        mesh.material.map = map;
        mesh.material.opacity = kind === 'last' ? 0.62 : 1;
        mesh.position.set(x, y, z + 0.012);
        mesh.scale.setScalar(size);
      });
      stir();
    },

    tag(text, at, name = '') {
      const element = document.createElement('span');
      element.className = `board-tag ${name}`.trim();
      element.textContent = text;
      tagsPlace.append(element);
      const tag = { element, at, set: (value) => { if (element.textContent !== String(value)) element.textContent = value; } };
      tags.push(tag);
      stir();
      return tag;
    },
    untag(tag) {
      tag.element.remove();
      tags = tags.filter((some) => some !== tag);
    },
  };
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (!document.hidden) stir();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    [[around, surround], [kit.gold.envMap, createShowroom]].forEach(([lost, create]) => {
      renderer.properties.get(lost).__webglTexture = renderer.properties.get(create(renderer)).__webglTexture;
    });
    stir();
  });
  return stage;
}
