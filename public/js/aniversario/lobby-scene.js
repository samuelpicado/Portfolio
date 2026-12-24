import * as THREE from '../../assets/librerias/three.module.min.js';
import { albumUnit, RESTING } from './album-binding.js';
import { dice } from './dice.js';
import { createLacquer, createSparkleGeometry, heartModel } from './heart-lock.js';
import { paintSparkle } from './heart-paint.js';
import { addRoom, clamp, createStudio, envelopeUnit, smooth, WIDTH as ENVELOPE } from './letter-envelope.js';
import { paintShade } from './letter-paint.js';
import { TAU } from './lobby-kit.js';
import { paintAir, paintWave, paintWords } from './lobby-paint.js';
import { createKit, createThing, loadPhotos } from './lobby-things.js';

// The lobby in 3D: the padlock's heart, and the things that go around it. This
// file only knows how it looks for a given pose; lobby.js decides the pose.
//
// Places are measured in pixels of the window. A thing at the front is one
// scene unit big, and the heart is in the plane where a unit measures that.

const DISTANCE = 9;
// How far things come to the front and go to the back
const REACH = 1.35;
const HEART_WIDTH = 3.79;
const LETTERS = { x: 150, y: 396, width: 940, height: 514 };
const SPARKS = 22;

const mix = (from, to, part) => from + (to - from) * part;

// Where everything goes. On an upright window the way around is almost flat in
// front of the heart, where the closest thing is much bigger than the rest, and
// what goes behind rises a bit and lets the wall through.
export function layOut(width, height) {
  const upright = width / height < 0.85;
  // On a phone lying down, the name needs its own room.
  const room = height < 480 ? height - 36 : height;
  const k = upright ? Math.min(width / 300, room / 600) : Math.min(room / 380, width / 680);
  const plan = upright
    ? { middle: 0.5, heartAt: 0.437, reachX: 128, reachY: 44, rise: 82, size: 126, least: 0.5, growth: 2.2, heart: 222, faint: 0.42 }
    : { middle: 0.4526, heartAt: 0.437, reachX: 238, reachY: 88, rise: 88, size: 128, least: 0.55, growth: 1, heart: 155, faint: 1 };
  const top = room * plan.middle;
  return {
    upright,
    width,
    height,
    x: width / 2,
    y: top,
    heartY: room * plan.heartAt,
    reachX: plan.reachX * k,
    reachY: plan.reachY * k,
    rise: plan.rise * k,
    growth: plan.growth,
    size: plan.size * k,
    least: plan.least,
    heart: plan.heart * k,
    faint: plan.faint,
    name: Math.min(top + (plan.reachY + plan.size * 0.5 + 28) * k, height - 30),
  };
}

// What is in front of the heart leaves its shade on the enamel. Each one is a
// soft box, in the heart's own units: its middle and half its size.
function castOn(lacquer, count) {
  const casts = Array.from({ length: count }, () => new THREE.Vector4(0, 0, 1, 1));
  const depths = new Float32Array(count);
  Object.assign(lacquer.uniforms, { casts: { value: casts }, depths: { value: depths } });
  lacquer.fragmentShader = lacquer.fragmentShader
    .replace('void main() {', `uniform vec4 casts[${count}];
      uniform float depths[${count}];
      void main() {`)
    .replace('gl_FragColor = vec4(color, opacity);', `if (vPoint.z > 0.0) {
          float shade = 0.0;
          for (int i = 0; i < ${count}; i += 1) {
            vec2 apart = max(abs(vPoint.xy - casts[i].xy) - casts[i].zw * 0.72, 0.0);
            shade = max(shade, depths[i] * (1.0 - smoothstep(0.0, 0.62, length(apart))));
          }
          color = mix(color, color * vec3(0.4, 0.06, 0.3), shade * 0.72);
        }
        gl_FragColor = vec4(color, opacity);`);
  return { casts, depths };
}

// Specks of light in the air, some of them closer than the heart
const MOTES = 34;
function createMotes() {
  const roll = dice(77);
  const seeds = new Float32Array(MOTES * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = roll();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const motes = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      time: { value: 0 }, opacity: { value: 1 }, size: { value: 10 }, look: { value: new THREE.Vector2() },
    },
    vertexShader: `
      attribute vec4 seed;
      uniform float time;
      uniform float size;
      uniform vec2 look;
      varying float vBright;
      varying float vSoft;
      void main() {
        float near = seed.z;
        vec2 place = vec2(
          fract(seed.x + sin(time * 0.11 + seed.w * 40.0) * 0.02),
          fract(seed.y + time * (0.008 + near * 0.012))
        );
        // It comes in and goes out little by little, never at once.
        float ends = smoothstep(0.0, 0.14, place.y) * (1.0 - smoothstep(0.8, 1.0, place.y));
        vBright = ends * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.5 + seed.w) + seed.x * 50.0), 2.0));
        vSoft = near;
        gl_Position = vec4(place * 2.2 - 1.1 + look * vec2(-0.05, 0.05) * (0.3 + near), 0.0, 1.0);
        gl_PointSize = size * mix(0.32, 1.9, near * near);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float vBright;
      varying float vSoft;
      void main() {
        float far = length(gl_PointCoord - 0.5) * 2.0;
        float disc = 1.0 - smoothstep(mix(0.1, 0.72, vSoft), 1.0, far);
        gl_FragColor = vec4(mix(vec3(1.0), vec3(1.0, 0.86, 0.94), vSoft), disc * vBright * mix(0.95, 0.3, vSoft) * opacity);
      }`,
  }));
  motes.frustumCulled = false;
  return motes;
}

// `breathe` lets the page have a frame: it is called between one piece and the
// next, because somebody may be typing meanwhile.
export async function createLobbyScene(canvas, names, drawings, photos, album, breathe) {
  const art = { ...drawings, album, ...await loadPhotos(photos, album) };
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  await breathe();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 30);
  camera.position.z = DISTANCE;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures = [];
  const toTexture = (picture, color = true) => {
    const texture = new THREE.CanvasTexture(picture);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    textures.push(texture);
    return texture;
  };
  const sun = addRoom(scene);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  const kit = createKit(renderer, createStudio(renderer), toTexture);
  await breathe();

  // -------------------------------------------------------------------------
  // The heart
  // -------------------------------------------------------------------------
  const words = document.createElement('canvas');
  words.width = 940;
  words.height = 514;
  const written = words.getContext('2d');
  const print = toTexture(words);
  const lacquer = createLacquer(kit.heartMap, { print, rect: LETTERS });
  lacquer.transparent = true;
  const { casts, depths } = castOn(lacquer, names.length);
  const heart = new THREE.Group();
  heart.add(new THREE.Mesh(heartModel().geometry.whole, lacquer));
  heart.children[0].position.set(0.02, 0.143, 0);
  scene.add(heart);

  // The two chrome stars of the padlock
  const star = new THREE.MeshBasicMaterial({ map: toTexture(paintSparkle()), transparent: true });
  const stars = [
    { place: [1.72, 1.06, 0.5], scale: 0.62, center: [479.2, 167.5], tips: [[480, 133.5], [516.5, 165], [473.3, 212.5], [429.8, 168.3]] },
    { place: [-1.72, -0.62, 0.5], scale: 0.6, center: [97.7, 308], tips: [[88.5, 281], [122, 298.3], [102, 345.7], [55.4, 320.5]] },
  ].map(({ place, scale, center, tips }) => {
    const mesh = new THREE.Mesh(createSparkleGeometry(center, tips), star);
    mesh.position.set(...place);
    heart.add(mesh);
    return { mesh, scale };
  });

  // Behind everything: clear air, and the ring that a touch leaves
  const backdrop = new THREE.Group();
  const flat = (picture) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: toTexture(picture), transparent: true, depthWrite: false, depthTest: false }),
    );
    backdrop.add(mesh);
    return mesh;
  };
  const air = flat(paintAir());
  const ring = flat(paintWave());
  ring.renderOrder = 1;
  backdrop.renderOrder = -1;
  scene.add(backdrop);
  await breathe();

  // -------------------------------------------------------------------------
  // The things. Each one is a group, because groups are drawn in order: from
  // the farthest to the closest, with the heart among them.
  // -------------------------------------------------------------------------
  const shadeMap = toTexture(paintShade());
  const shadePlane = new THREE.PlaneGeometry(1, 1);
  const things = [];

  // To see through a whole thing, and not through each of its parts, its depth
  // goes first, and then only what is closest gets painted.
  function createVeils(root) {
    const veils = [];
    root.traverse((mesh) => {
      if (!mesh.isMesh || [mesh.material].flat()[0].depthWrite === false) return;
      const { map, alphaTest, side } = [mesh.material].flat()[0];
      const veil = mesh.isInstancedMesh
        ? new THREE.InstancedMesh(mesh.geometry, null, mesh.count) : new THREE.Mesh(mesh.geometry);
      if (mesh.isInstancedMesh) veil.instanceMatrix = mesh.instanceMatrix;
      veil.material = new THREE.MeshBasicMaterial({
        colorWrite: false, side, map: alphaTest ? map : null, alphaTest: alphaTest ? 0.5 : 0, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
      });
      veil.frustumCulled = false;
      veil.renderOrder = -1;
      veil.visible = false;
      veils.push([mesh, veil]);
    });
    veils.forEach(([mesh, veil]) => mesh.add(veil));
    return veils.map(([, veil]) => veil);
  }

  function place(name) {
    const thing = createThing(name, kit, art);
    const materials = new Set();
    thing.root.traverse((mesh) => {
      if (mesh.isMesh) [mesh.material].flat().forEach((material) => materials.add(material));
    });
    materials.forEach((material) => {
      material.transparent = true;
      material.forceSinglePass = true;
    });
    const shade = new THREE.Mesh(shadePlane, new THREE.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false }));
    shade.renderOrder = -2;
    const seat = new THREE.Object3D();
    seat.add(thing.root);
    thing.root.add(shade);
    scene.add(seat);
    return {
      ...thing, name, seat, shade, materials: [...materials], veils: createVeils(thing.root), level: 1,
      spot: { x: 0, y: 0, wide: 0, tall: 0, depth: 0 },
    };
  }
  for (const name of names) {
    things.push(place(name));
    await breathe();
  }

  function fade(thing, level) {
    if (Math.abs(level - thing.level) < 0.002) return;
    thing.level = level;
    const whole = level > 0.995;
    thing.materials.forEach((material) => {
      const value = whole ? 1 : level;
      if (material.uniforms) material.uniforms.opacity.value = value;
      else material.opacity = value;
      if (material.alphaTest) material.alphaToCoverage = whole;
    });
    thing.veils.forEach((veil) => { veil.visible = !whole; });
  }

  // Tiny hearts that jump out of the big one
  const sparks = new THREE.InstancedMesh(heartModel().small, createLacquer(kit.heartMap), SPARKS);
  const flight = new THREE.Group();
  sparks.frustumCulled = false;
  sparks.material.transparent = true;
  sparks.visible = false;
  flight.add(sparks);
  scene.add(flight);
  const motes = createMotes();
  motes.renderOrder = 1;
  flight.add(motes);
  const pieces = Array.from({ length: SPARKS }, () => ({ life: 0 }));
  const piece = new THREE.Object3D();
  // The enamel is not made to be painted many times at once.
  sparks.material.vertexShader = sparks.material.vertexShader
    .replace('vNow = normalMatrix * normal;', 'vNow = normalMatrix * mat3(instanceMatrix) * normal;')
    .replace('modelViewMatrix * vec4(position, 1.0)', 'modelViewMatrix * instanceMatrix * vec4(position, 1.0)');
  await breathe();

  let plan = layOut(1200, 700);
  // How big the thing that takes the window gets, and how it leans: as in its room
  const goals = { carta: { scale: 1, lean: 0.05 }, album: { scale: 1, lean: RESTING } };
  let odd = false;

  return {
    things,
    get plan() { return plan; },

    resize(width, height) {
      plan = layOut(width, height);
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (width * height)));
      renderer.setPixelRatio(density);
      motes.material.uniforms.size.value = plan.size * 0.085 * density;
      renderer.setSize(width, height, false);
      const tall = height / plan.size;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / DISTANCE));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const [halfX, halfY] = [Math.min(width / plan.size / 2, plan.reachX / plan.size + 0.8), Math.min(tall / 2, 1.7)];
      Object.assign(sun.shadow.camera, { left: -halfX, right: halfX, top: halfY, bottom: -halfY, near: 2, far: 18 });
      sun.shadow.camera.updateProjectionMatrix();
      const detail = plan.upright ? 1024 : 1536;
      sun.shadow.mapSize.set(detail, Math.round((detail * halfY) / halfX / 64) * 64 || 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      goals.carta.scale = (envelopeUnit(width, height) * ENVELOPE) / plan.size / 1.08;
      goals.album.scale = albumUnit(width, height) / plan.size;
    },

    write(lines) {
      paintWords(written, lines);
      print.needsUpdate = true;
    },

    // `turn` is how far it has gone around, `away` how much everything has made
    // room for the photos, and `rise` how much of the lobby is in sight.
    // `opening` is the thing that takes the whole window, and how much, and
    // `wave` how far the ring of the last touch has gone, from 0 to 1.
    pose({
      time, turn, speed, away, rise, lookX, lookY, beat, wave, opening, grown, levels, touched, still,
    }) {
      const seconds = still ? 0 : time / 1000;
      const { size, width, height } = plan;
      const gone = smooth(Math.max(away, grown));
      const far = 1 + gone * 1.5;
      const step = TAU / things.length;
      const late = 1 - smooth(clamp(rise));
      // The ring pushes the things as it goes by them.
      const push = Math.sin(clamp((wave - 0.08) / 0.6) * Math.PI) * 0.075;

      const order = [];
      things.forEach((thing, i) => {
        const angle = turn + i * step + late * 1.25;
        const front = Math.cos(angle);
        const chosen = opening === i ? smooth(grown) : 0;
        const goal = goals[thing.name] ?? goals.album;
        const spread = mix(far, 1, chosen) + push * (1 - chosen);
        // The ones that come from farther down take longer to get there.
        const below = still ? 0 : late * height * (0.24 + 0.13 * ((i * 3) % 5));
        const bob = Math.sin(seconds * 0.9 + i * 1.7) * size * 0.022 * (1 - chosen);
        let x = plan.x + plan.reachX * spread * Math.sin(angle);
        let y = plan.y + (front > 0 ? plan.reachY : plan.rise) * spread * front + below + bob;
        let depth = front * REACH;
        let scale = plan.least + (1 - plan.least) * ((front + 1) / 2) ** plan.growth;
        const level = levels[i];
        scale *= 1 + 0.05 * touched[i];
        x = mix(x, width / 2, chosen);
        y = mix(y, height / 2, chosen);
        depth = mix(depth, REACH, chosen);
        scale = mix(scale, goal.scale, chosen);

        const near = (DISTANCE - depth) / DISTANCE;
        thing.seat.position.set(((x - width / 2) / size) * near, ((height / 2 - y) / size) * near, depth);
        thing.seat.scale.setScalar(scale * near);
        const calm = 1 - chosen;
        thing.root.rotation.set(
          (lookY * 0.16 + Math.sin(seconds * 0.63 + i * 2.1) * 0.05 + 0.05) * calm,
          (lookX * 0.26 + Math.sin(seconds * 0.5 + i * 1.3) * 0.12 - Math.sin(angle) * 0.34 + clamp(speed * 0.07, -0.5, 0.5)) * calm,
          (Math.sin(seconds * 0.7 + i) * 0.025 - clamp(speed * 0.02, -0.16, 0.16)) * calm + goal.lean * chosen,
        );
        thing.live(seconds, level * calm);
        const clear = mix(plan.faint, 1, smooth(clamp((front + 0.55) / 0.8)));
        fade(thing, clear * mix(1 - gone, 1, chosen));
        thing.seat.visible = thing.level > 0.004;
        thing.shade.position.set(0.05, -0.12, -0.3);
        thing.shade.scale.set(thing.size[0] * 2.05, thing.size[1] * 2.35, 1);
        thing.shade.material.opacity = 0.62 * thing.level;
        thing.spot = {
          x, y, wide: thing.size[0] * size * scale * 0.54, tall: thing.size[1] * size * scale * 0.54, depth,
        };
        order.push([depth, thing.root]);
      });

      const swell = 1 + beat * 0.06;
      const grow = plan.heart / HEART_WIDTH / size;
      const top = (height / 2 - plan.heartY - late * height * 0.16) / size;
      heart.visible = gone < 1;
      heart.position.set(0, top, 0);
      heart.scale.setScalar(grow * swell * (1 - gone * 0.5) * (1 - late * 0.25));
      heart.rotation.set(
        lookY * 0.2 + Math.sin(seconds * 0.42 + 1) * 0.03,
        lookX * 0.36 + Math.sin(seconds * 0.55) * 0.06 + clamp(speed * 0.045, -0.4, 0.4) - late * 0.7,
        lookX * -0.04 + Math.sin(seconds * 0.5 + 0.4) * 0.012,
      );
      lacquer.uniforms.opacity.value = 1 - gone;
      star.opacity = (1 - gone) * (1 - late);
      stars.forEach(({ mesh, scale }, i) => {
        // They shine one after the other.
        const shine = still ? 0 : Math.max(0, Math.sin(seconds * 1.15 + i * 2.4)) ** 6;
        mesh.scale.setScalar(scale * (0.86 + shine * 0.26 + beat * 0.12));
        mesh.rotation.set(0, Math.sin(seconds * 0.8 + i * 2) * 0.5, shine * 0.16);
      });
      const unit = heart.scale.x;
      things.forEach(({ spot, level }, i) => {
        depths[i] = level * smooth(clamp(spot.depth / REACH)) * (1 - late) * (opening === i ? 1 - smooth(grown) : 1);
        casts[i].set(
          ((spot.x - width / 2) / size) / unit + 0.16, ((height / 2 - spot.y) / size - top) / unit - 0.2, spot.wide / size / unit, spot.tall / size / unit,
        );
      });

      const reach = plan.heart / size;
      backdrop.visible = gone < 1;
      air.position.set(0, top - reach * 0.02, -1.6);
      air.scale.setScalar(reach * (plan.upright ? 2.05 : 2.5) * (1.18 + beat * 0.05) * (1 - late * 0.3));
      air.material.opacity = (1 - gone) * (1 - late) * 0.92;
      ring.visible = wave > 0 && wave < 1;
      ring.position.set(0, top, -1.5);
      ring.scale.setScalar(reach * 1.18 * mix(1, plan.upright ? 2.6 : 3.4, 1 - (1 - clamp(wave)) ** 2.4));
      ring.material.opacity = (1 - clamp(wave)) ** 1.5 * (1 - gone);
      motes.material.uniforms.time.value = seconds;
      motes.material.uniforms.look.value.set(lookX, lookY);
      motes.material.uniforms.opacity.value = (1 - gone) * (1 - late);
      order.push([0, heart]);
      order.sort(([a], [b]) => a - b).forEach(([, group], i) => { group.renderOrder = i; });
      flight.renderOrder = order.length;
      flight.visible = sparks.visible || gone < 1;
    },

    // From the heart, up and to the sides
    burst() {
      sparks.visible = true;
      const wide = plan.heart / plan.size;
      pieces.forEach((spark) => {
        const angle = Math.random() * TAU;
        Object.assign(spark, {
          life: 1 + Math.random() * 0.35,
          x: Math.cos(angle) * wide * 0.3,
          y: heart.position.y + Math.sin(angle) * wide * 0.26,
          z: 0.55 + Math.random() * 0.4,
          speedX: Math.cos(angle) * (0.5 + Math.random() * 1.1),
          speedY: 0.9 + Math.sin(angle) * 0.7 + Math.random() * 0.9,
          size: (0.02 + Math.random() ** 2 * 0.05) * Math.min(1.4, wide),
          lean: (Math.random() - 0.5) * 1.2,
          spin: (Math.random() - 0.5) * 5,
        });
      });
    },

    moveSparks(seconds) {
      if (!sparks.visible) return false;
      let left = false;
      pieces.forEach((spark, i) => {
        spark.life = Math.max(0, spark.life - seconds * 0.8);
        spark.speedX *= Math.exp(-seconds * 1.3);
        spark.speedY += (0.5 - spark.speedY) * (1 - Math.exp(-seconds * 1.6));
        spark.x += spark.speedX * seconds;
        spark.y += spark.speedY * seconds;
        piece.position.set(spark.x, spark.y, spark.z);
        piece.rotation.set(0, spark.spin * spark.life, spark.lean * spark.life);
        piece.scale.setScalar(spark.size * smooth(Math.min(1, spark.life * 2.2)));
        piece.updateMatrix();
        sparks.setMatrixAt(i, piece.matrix);
        left ||= spark.life > 0;
      });
      sparks.instanceMatrix.needsUpdate = true;
      sparks.visible = left;
      return left;
    },

    // What there is at that point of the window: a thing, by its number, the
    // heart, or nothing
    spot(x, y) {
      let found = null;
      let closest = 0;
      const inHeart = ((x - plan.x) / (plan.heart * 0.46)) ** 2 + ((y - plan.heartY) / (plan.heart * 0.42)) ** 2 < 1;
      things.forEach(({ spot }, i) => {
        if (Math.abs(x - spot.x) > spot.wide || Math.abs(y - spot.y) > spot.tall) return;
        if (inHeart && spot.depth < 0) return;
        if (found === null || spot.depth > closest) {
          found = i;
          closest = spot.depth;
        }
      });
      if (found !== null) return found;
      return inHeart ? 'heart' : null;
    },

    // The album, once there are other photos in it
    async change(all, book) {
      const [i, before] = [names.indexOf('album'), textures.length];
      if (i < 0) return;
      Object.assign(art, { album: book, ...await loadPhotos(all, book) });
      const old = things[i];
      things[i] = place('album');
      scene.remove(old.seat);
      old.root.traverse(({ material }) => { [material].flat().forEach((one) => one?.map?.dispose()); });
      for (const texture of textures.slice(before)) {
        renderer.initTexture(texture);
        await breathe();
      }
    },

    // Everything that would stop the first frame, little by little: the
    // pictures, the programs, and then each piece painted once by itself,
    // because the graphics card leaves its own work for that moment.
    async warm(pose) {
      for (const texture of textures) {
        renderer.initTexture(texture);
        await breathe();
      }
      const veiled = (value) => things.forEach(({ veils, level }) => veils.forEach((veil) => { veil.visible = value || level <= 0.995; }));
      veiled(true);
      sparks.visible = true;
      await Promise.race([
        renderer.compileAsync(scene, camera).catch(() => {}),
        new Promise((resolve) => { setTimeout(resolve, 5000); }),
      ]);
      const parts = [heart, backdrop, flight, ...things.map(({ seat }) => seat)];
      for (const part of parts) {
        this.pose(pose);
        veiled(true);
        ring.visible = true;
        parts.forEach((other) => { other.visible = other === part; });
        renderer.render(scene, camera);
        await breathe();
      }
      parts.forEach((part) => { part.visible = true; });
      veiled(false);
      sparks.visible = false;
    },
    // Shadows of things that hardly move can wait for the next frame.
    render(calm = false) {
      sun.shadow.autoUpdate = !calm;
      odd = !odd;
      if (calm && odd) sun.shadow.needsUpdate = true;
      renderer.render(scene, camera);
    },
    info: renderer.info,
  };
}
