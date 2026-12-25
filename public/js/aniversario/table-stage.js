import * as THREE from '../../assets/librerias/three.module.min.js';
import { createStudio } from './letter-envelope.js';
import { paintShade } from './letter-paint.js';
import { createKit } from './lobby-kit.js';

const FOV = 24;
const SPAN = 6;
const never = () => new Promise(() => {});
export const smooth = (part) => part * part * (3 - 2 * part);
export const swift = (part) => 1 - (1 - part) ** 3;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function blank(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvas;
}

function paintMark(kind) {
  return blank(128, 128, (brush) => {
    brush.translate(64, 64);
    const ring = (radius, width, color) => {
      brush.lineWidth = width;
      brush.strokeStyle = color;
      brush.beginPath();
      brush.arc(0, 0, radius, 0, Math.PI * 2);
      brush.stroke();
    };
    if (kind === 'goal') {
      brush.shadowColor = 'rgba(60, 6, 46, .5)';
      brush.shadowBlur = 8;
      brush.fillStyle = '#fff';
      brush.beginPath();
      brush.arc(0, 0, 21, 0, Math.PI * 2);
      brush.fill();
      brush.shadowBlur = 0;
      brush.fillStyle = '#c40085';
      brush.beginPath();
      brush.arc(0, 0, 14, 0, Math.PI * 2);
      brush.fill();
    } else if (kind === 'take') {
      ring(50, 15, 'rgba(60, 6, 46, .28)');
      ring(50, 11, '#fff');
      ring(50, 5, '#c40085');
    } else if (kind === 'able') {
      ring(53, 9, 'rgba(60, 6, 46, .22)');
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

function light(scene) {
  const room = new THREE.Color().setRGB(0.5, 0.42, 0.49);
  const sun = new THREE.DirectionalLight(new THREE.Color().setRGB(1.06 - room.r, 1.06 - room.g, 1.06 - room.b), 1);
  sun.position.set(-3.6, 5.4, 8);
  sun.intensity = Math.PI / (sun.position.z / sun.position.length());
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3.2;
  Object.assign(sun.shadow.camera, { left: -4.1, right: 4.1, top: 4.1, bottom: -4.1, near: 2, far: 20 });
  const sky = new THREE.AmbientLight(room, Math.PI);
  scene.add(sun, sun.target, sky);
  return sun;
}

function surround(renderer) {
  const place = new THREE.Scene();
  const sky = new THREE.CanvasTexture(blank(8, 256, (brush, width, height) => {
    const coat = brush.createLinearGradient(0, 0, 0, height);
    [[0, '#ffffff'], [0.2, '#fff8fc'], [0.38, '#e2d3df'], [0.455, '#8c7990'], [0.485, '#fbf5fa'], [0.52, '#b7a6b8'], [0.62, '#75627b'], [0.8, '#554159'], [1, '#6a4766']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(0, 0, width, height);
  }));
  sky.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide }));
  place.add(dome);
  const box = new THREE.BoxGeometry();
  [['#fffaf2', 7, [6, 4, 0.3], [-6, 5, 10]], ['#ffffff', 3.4, [0.3, 9, 3], [12, 2, 5]], ['#ffffff', 2.2, [0.3, 6, 2], [-12, -3, 4]], ['#fff4fa', 2.4, [12, 0.3, 3], [0, 13, 5]], ['#fff4fa', 1.7, [9, 0.3, 1.6], [2, -13, 6]]].forEach(([color, level, size, at]) => {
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
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const sun = light(scene);
  const kit = createKit(renderer, createStudio(renderer), toTexture);
  const around = surround(renderer);
  const enamel = (color, edge, options) => deepen(kit.shiny({ color, envMap: around, envMapIntensity: 0.62, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, ...options }), edge);
  const coats = {
    rose: enamel('#e0008f', '#5e2448'),
    chrome: kit.metal({ color: '#f6f3f9', envMap: around, roughness: 0.17, envMapIntensity: 1.12 }),
    gold: kit.metal({ color: '#ffd27a', envMap: around, roughness: 0.2, metalness: 0.94, envMapIntensity: 1.2 }),
    plum: enamel('#561a4e', '#8a6a86', { envMapIntensity: 0.22, roughness: 0.42, clearcoat: 0.18, clearcoatRoughness: 0.2, specularIntensity: 0.5, specularColor: '#ff8fd6' }),
    deep: enamel('#3a0f38', '#8a6a86', { envMapIntensity: 0.2, roughness: 0.5, clearcoat: 0.15, specularIntensity: 0.5, specularColor: '#ff8fd6' }),
    violet: enamel('#8a3bd8', '#5a3a78'),
    blush: enamel('#ffc4de', '#b06a90'),
    ivory: enamel('#fff1e6', '#b58a92', { envMapIntensity: 0.4 }),
    felt: new THREE.MeshLambertMaterial({ color: '#7a2b6d' }),
  };
  const world = new THREE.Group();
  scene.add(world);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: '#7a1450', opacity: 0.3, depthWrite: false }));
  cloth.receiveShadow = true;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(paintShade()), transparent: true, depthWrite: false, opacity: 0.8 }));
  shade.renderOrder = -2;
  cloth.renderOrder = -1;
  scene.add(shade, cloth);
  const markPlane = new THREE.PlaneGeometry(1, 1);
  const markMaps = Object.fromEntries(['goal', 'take', 'able', 'last'].map((kind) => [kind, toTexture(paintMark(kind))]));

  const view = {
    width: 1, height: 1, tilt: 0.5, size: [8, 8, 1], at: [0, 0], thick: 0.4, inset: [0, 0, 0, 0], scale: 1, far: 20, shift: [0, 0],
  };
  const sway = { x: 0, y: 0, toX: 0, toY: 0 };
  const running = new Set();
  const lively = new Map();
  const marks = [];
  let tags = [];
  let session = 0;
  let isOpen = false;
  let isDirty = false;
  let frame = 0;
  let last = 0;
  const [spot, ray] = [new THREE.Vector3(), new THREE.Raycaster()];
  const level = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  function aim() {
    const tilt = clamp(view.tilt + sway.y * 0.055, 0.02, 1.2);
    const turn = sway.x * 0.075;
    camera.position.set(Math.sin(turn) * Math.cos(tilt), -Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(view.far);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }

  const project = (x, y, z = 0) => {
    spot.set(x, y, z).applyMatrix4(world.matrixWorld).project(camera);
    return { x: ((spot.x + 1) / 2) * view.width, y: ((1 - spot.y) / 2) * view.height };
  };

  function fit() {
    const { width, height, size: [wide, tall, top], at, thick, inset } = view;
    const held = [sway.x, sway.y];
    [sway.x, sway.y] = [0, 0];
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const [roomWide, roomTall] = [Math.max(80, width - inset[1] - inset[3]), Math.max(80, height - inset[0] - inset[2])];
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-thick, top].map((z) => [at[0] + (x * wide) / 2, at[1] + (y * tall) / 2, z])));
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
    [sway.x, sway.y] = held;
    aim();
  }

  function placeTags() {
    tags.forEach(({ element, at }) => {
      const { x, y } = project(...at);
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    });
  }

  function step(time) {
    frame = 0;
    if (!isOpen || document.hidden) return;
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
    const [farX, farY] = [sway.toX - sway.x, sway.toY - sway.y];
    const isSwaying = Math.abs(farX) + Math.abs(farY) > 0.002;
    if (isSwaying) {
      const follow = 1 - Math.exp(-passed * 7);
      sway.x += farX * follow;
      sway.y += farY * follow;
      aim();
    }
    isDirty = false;
    if (isMoved) renderer.shadowMap.needsUpdate = true;
    if (isMoved || isCalm || isSwaying) {
      renderer.render(scene, camera);
      placeTags();
    }
    if (running.size || lively.size || isSwaying || isDirty) stir(false);
    else last = 0;
  }
  function stir(isNew = true) {
    if (isNew) isDirty = true;
    if (!frame && isOpen) frame = requestAnimationFrame(step);
  }

  function release(object) {
    object.traverse((some) => {
      if (some.geometry && some.geometry !== markPlane) some.geometry.dispose();
      if (some.isInstancedMesh) some.dispose();
    });
    object.removeFromParent();
  }
  let own = [];

  const stage = {
    kit, coats, world, view, renderer, camera, scene, toTexture,
    get session() { return session; },
    get isStill() { return reducedMotion.matches; },

    open({ size, at = [0, 0], thick = 0.4, tilt = [0.42, 0.62], inset = [0, 0, 0, 0] }) {
      stage.close();
      isOpen = true;
      Object.assign(view, { size, at, thick, tilts: tilt, inset });
      view.scale = SPAN / Math.max(size[0], size[1]);
      world.scale.setScalar(view.scale);
      const low = -thick * view.scale;
      cloth.position.z = low;
      cloth.scale.set(40, 40, 1);
      shade.position.set(0.06, -0.1, low + 0.002);
      shade.scale.set(size[0] * view.scale * 1.32, size[1] * view.scale * 1.32, 1);
      sun.shadow.needsUpdate = true;
      stage.resize();
    },
    close() {
      session += 1;
      isOpen = false;
      running.clear();
      lively.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      [...world.children].forEach(release);
      marks.length = 0;
      own.forEach((some) => some.dispose());
      own = [];
      tags.forEach(({ element }) => element.remove());
      tags = [];
      renderer.renderLists.dispose();
    },
    keep(...some) {
      own.push(...some);
      return some[0];
    },
    picture: (canvas, color) => stage.keep(toTexture(canvas, color)),

    resize() {
      view.width = canvas.clientWidth || 1;
      view.height = canvas.clientHeight || 1;
      const isWide = view.width > view.height;
      if (view.tilts) view.tilt = view.tilts[Number(isWide)];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(view.width, view.height, false);
      world.updateMatrixWorld(true);
      fit();
      stir();
    },
    setInset(inset) {
      view.inset = inset;
      stage.resize();
    },
    async compile() {
      await renderer.compileAsync(scene, camera).catch(() => {});
    },
    render() {
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      placeTags();
    },
    stir,
    look(x, y) {
      if (reducedMotion.matches) return;
      Object.assign(sway, { toX: x, toY: y });
      stir(false);
    },

    project,
    perUnit(x, y, z = 0) {
      const [one, other] = [project(x - 0.5, y, z), project(x + 0.5, y, z)];
      return Math.hypot(one.x - other.x, one.y - other.y);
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
      list.forEach(({ x, y, z = 0, kind, size = 1 }, i) => {
        let mesh = marks[i];
        if (!mesh) {
          mesh = new THREE.Mesh(markPlane, stage.keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
          mesh.renderOrder = 3;
          world.add(mesh);
          marks[i] = mesh;
        }
        mesh.visible = true;
        mesh.material.map = markMaps[kind];
        mesh.material.opacity = kind === 'last' ? 0.62 : 1;
        mesh.material.needsUpdate = true;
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
  return stage;
}
