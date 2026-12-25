import * as THREE from '../../assets/librerias/three.module.min.js';
import { addRoom, clamp, createStudio, smooth } from './letter-envelope.js';
import { paintShade } from './letter-paint.js';
import { createFrame, frameUnit, OPENING } from './lobby-frame.js';
import { createKit } from './lobby-kit.js';
import { board, spotOf } from './lobby-paint.js';
import { createSparks } from './lobby-sparks.js';

const DISTANCE = 4;
const CROWN = 0.49;
const PRINT = [640, 820];

function paintHalo() {
  const [canvas, context] = board(512, 512);
  const light = context.createRadialGradient(256, 256, 60, 256, 256, 256);
  [[0, 'rgba(255, 255, 253, 1)'], [0.4, 'rgba(255, 250, 249, .86)'], [0.7, 'rgba(255, 236, 243, .36)'], [1, 'rgba(255, 217, 233, 0)']]
    .forEach(([at, color]) => light.addColorStop(at, color));
  context.fillStyle = light;
  context.fillRect(0, 0, 512, 512);
  return canvas;
}

function createPlate() {
  const blank = new THREE.DataTexture(new Uint8Array([255, 223, 236, 255]), 1, 1);
  blank.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      photo: { value: blank },
      film: { value: blank },
      photoCover: { value: new THREE.Vector2(1, 1) },
      filmCover: { value: new THREE.Vector2(1, 1) },
      filmed: { value: 0 },
      iris: { value: 0 },
      develop: { value: 1 },
      shape: { value: new THREE.Vector4(1, 1, 0, 0) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform sampler2D film;
      uniform vec2 photoCover;
      uniform vec2 filmCover;
      uniform float filmed;
      uniform float iris;
      uniform float develop;
      uniform vec4 shape;
      varying vec2 vUv;
      float roll(vec2 cell) { return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); }
      float cloud(vec2 point) {
        vec2 cell = floor(point);
        vec2 part = fract(point);
        part = part * part * part * (part * (part * 6.0 - 15.0) + 10.0);
        return mix(mix(roll(cell), roll(cell + vec2(1.0, 0.0)), part.x), mix(roll(cell + vec2(0.0, 1.0)), roll(cell + 1.0), part.x), part.y);
      }
      float stain(vec2 point) {
        const mat2 turn = mat2(1.24, 1.57, -1.57, 1.24);
        float sum = 0.0;
        float much = 0.5;
        for (int i = 0; i < 4; i += 1) {
          sum += much * cloud(point);
          point = turn * point + 7.3;
          much *= 0.5;
        }
        return sum;
      }
      float heart(vec2 point) {
        point.x = abs(point.x);
        if (point.x + point.y > 1.0) return length(point - vec2(0.25, 0.75)) - 0.35355;
        vec2 side = point - 0.5 * max(point.x + point.y, 0.0);
        vec2 dent = point - vec2(0.0, 1.0);
        return sqrt(min(dot(dent, dent), dot(side, side))) * sign(point.x - point.y);
      }
      void main() {
        vec3 print = texture2D(photo, (vUv - 0.5) * photoCover + 0.5).rgb;
        float gray = dot(print, vec3(0.299, 0.587, 0.114));
        float spots = stain(vUv * vec2(2.6, 3.5));
        float part = smoothstep(0.0, 0.7, develop * 1.95 - gray * 0.66 - spots * 0.56);
        vec3 milk = mix(vec3(0.925, 0.878, 0.83), vec3(0.975, 0.9, 0.915), vUv.y);
        vec3 early = mix(vec3(gray) * vec3(1.04, 0.95, 0.88) + 0.04, print, smoothstep(0.42, 1.0, develop));
        vec3 color = mix(milk, early, part);
        color = mix(color, texture2D(film, (vUv - 0.5) * filmCover + 0.5).rgb, filmed);
        vec2 side = vUv * shape.xy;
        color *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.022, min(side.x, shape.y - side.y)));
        float alpha = 1.0;
        if (iris < 1.0) {
          float size = 0.27 + iris * iris * 1.35;
          float edge = heart((vUv - vec2(0.5, 0.6)) * shape.xy / size + vec2(0.0, 0.56)) * size;
          alpha = smoothstep(0.0, 0.12, iris) * (1.0 - smoothstep(-0.002, 0.002, edge));
        }
        gl_FragColor = vec4(color, alpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.renderOrder = 1;
  mesh.visible = false;
  const cover = (goal, picture, mirror) => {
    const [width, height] = [picture.videoWidth ?? picture.naturalWidth ?? picture.width, picture.videoHeight ?? picture.naturalHeight ?? picture.height];
    const [own, wanted] = [width / height || 1, mesh.scale.x / mesh.scale.y];
    goal.set(Math.min(1, wanted / own) * (mirror ? -1 : 1), Math.min(1, own / wanted));
  };
  return { mesh, uniforms: material.uniforms, cover, blank };
}

export function createTodayScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 12);
  camera.position.z = DISTANCE;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const sun = addRoom(scene);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 6, far: 14 });
  const kit = createKit(renderer, createStudio(renderer), toTexture);

  const flat = (picture, order) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(picture), transparent: true, depthWrite: false }),
    );
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  const halo = flat(paintHalo(), -3);
  const shade = flat(paintShade(), -2);

  const frame = createFrame(kit);
  scene.add(frame.root);
  const plate = createPlate();
  frame.root.add(plate.mesh);
  const sparks = createSparks(kit, 30);
  sparks.mesh.renderOrder = 6;
  scene.add(sparks.mesh);

  function seat(size) {
    const { x, y, width, height, isWhole } = spotOf(size);
    const bleed = isWhole ? 6 : 0;
    const [wide, tall] = [(width + bleed * 2) / 1000, (height + bleed * 2) / 1000];
    plate.mesh.scale.set(wide, tall, 1);
    plate.mesh.position.set((x + width / 2 - PRINT[0] / 2) / 1000, OPENING.y + (PRINT[1] / 2 - y - height / 2) / 1000, -0.0095);
    plate.uniforms.shape.value.set(wide, tall, 0, 0);
  }
  seat({ width: 3, height: 4 });

  const view = { width: 1, height: 1, unit: 100 };
  const drop = (name) => {
    const { value } = plate.uniforms[name];
    if (value !== plate.blank) value.dispose();
    plate.uniforms[name].value = plate.blank;
  };

  return {
    view,
    show: frame.show,

    resize() {
      view.width = canvas.clientWidth || 1;
      view.height = canvas.clientHeight || 1;
      view.unit = frameUnit(view.width, view.height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(view.width, view.height, false);
      camera.aspect = view.width / view.height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(view.height / view.unit / 2 / DISTANCE));
      camera.updateProjectionMatrix();
    },

    setPhoto(picture) {
      drop('photo');
      if (!picture) return;
      seat({ width: picture.naturalWidth ?? picture.width, height: picture.naturalHeight ?? picture.height });
      plate.uniforms.photo.value = toTexture(picture, false);
      renderer.initTexture(plate.uniforms.photo.value);
      plate.cover(plate.uniforms.photoCover.value, picture, false);
    },
    setFilm(video, isMirror = false, whole = true) {
      drop('film');
      if (!video) return;
      if (whole) seat({ width: 3, height: 4 });
      plate.uniforms.film.value = new THREE.VideoTexture(video);
      plate.cover(plate.uniforms.filmCover.value, video, isMirror);
    },

    pose({
      time, lookX, lookY, lift, aside, fit, lit, iris, filmed, develop, swell, shake, awake, still,
    }) {
      const seconds = still ? 0 : time / 1000;
      const { root } = frame;
      const calm = 1 - iris * 0.75;
      root.position.set(aside / view.unit, lift / view.unit + Math.sin(seconds * 0.9) * 0.006 * calm, 0);
      root.scale.setScalar(fit);
      root.rotation.set(
        (lookY * 0.14 + Math.sin(seconds * 0.63) * 0.018) * calm + Math.sin(seconds * 31) * 0.012 * shake,
        (lookX * 0.22 + Math.sin(seconds * 0.5) * 0.03) * calm,
        Math.sin(seconds * 0.7) * 0.006 * calm + Math.sin(seconds * 23) * 0.02 * shake,
      );
      frame.live(seconds, awake);
      frame.crown.scale.multiplyScalar(1 + swell * 0.85);
      frame.crown.position.z = 0.078 + swell * 0.07;
      frame.glass.value = 1 - 0.72 * Math.min(1, iris);
      const { uniforms, mesh } = plate;
      mesh.visible = iris > 0;
      sparks.mesh.position.x = root.position.x;
      uniforms.iris.value = iris;
      uniforms.filmed.value = filmed;
      uniforms.develop.value = develop;
      shade.position.set(root.position.x + 0.05 + lookX * 0.03, root.position.y - 0.12 * fit, -0.3);
      shade.scale.set(0.86 * 2.05 * fit, 1.1 * 2.35 * fit, 1);
      shade.material.opacity = 0.62 - 0.22 * clamp(lit);
      halo.position.set(root.position.x, root.position.y, -0.5);
      halo.scale.set(2.5 * fit, 2.9 * fit, 1);
      halo.material.opacity = smooth(clamp(lit)) * (0.86 + 0.1 * Math.sin(seconds * 1.6));
      halo.visible = lit > 0.004;
    },

    crown() {
      return view.height / 2 - (frame.root.position.y + CROWN * frame.root.scale.x) * view.unit;
    },
    spot(x, y) {
      const { position, scale } = frame.root;
      const across = ((x - view.width / 2) / view.unit - position.x) / scale.x;
      const up = ((view.height / 2 - y) / view.unit - position.y) / scale.x;
      return Math.abs(across) < 0.46 && up > -0.58 && up < 0.62;
    },
    burst: (wide = 1.5) => sparks.burst({ y: frame.root.position.y, wide, size: 0.42, speed: 0.72 }),
    moveSparks: sparks.move,

    async compile() {
      plate.mesh.visible = true;
      sparks.mesh.visible = true;
      halo.visible = true;
      await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
      sparks.mesh.visible = false;
    },
    render: () => renderer.render(scene, camera),
  };
}
