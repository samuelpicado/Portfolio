import * as THREE from '../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from './heart-lock.js';
import { addRoom, clamp, createStudio, envelopeUnit, smooth, WIDTH as ENVELOPE } from './letter-envelope.js';
import { paintShade } from './letter-paint.js';
import { BLACK, createKit, createThing, SERIF } from './lobby-things.js';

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
    : { middle: 0.4526, heartAt: 0.437, reachX: 238, reachY: 88, rise: 88, size: 128, least: 0.55, growth: 1, heart: 155, faint: 0.8 };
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

// The words on the heart, from big to small
function paintWords(context, lines) {
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  let y = 0;
  lines.forEach(({ text, size, serif, gap = 0 }) => {
    y += gap + size * (serif ? 0.86 : 0.8);
    context.font = (serif ? SERIF : BLACK).replace('{}', size);
    context.letterSpacing = serif ? '0px' : `${size * -0.035}px`;
    const fits = Math.min(1, (width * 0.93) / context.measureText(text).width);
    context.save();
    context.translate(width / 2, y);
    context.scale(fits, fits);
    context.shadowColor = 'rgba(150, 0, 92, .85)';
    context.shadowBlur = 16;
    context.shadowOffsetY = 5;
    context.fillStyle = '#fff';
    context.fillText(text, 0, 0);
    context.restore();
  });
}

// `breathe` lets the page have a frame: it is called between one piece and the
// next, because somebody may be typing meanwhile.
export async function createLobbyScene(canvas, names, art, breathe) {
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
  const heart = new THREE.Group();
  heart.add(new THREE.Mesh(heartModel().geometry.whole, lacquer));
  heart.children[0].position.set(0.02, 0.143, 0);
  scene.add(heart);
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

  for (const name of names) {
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
    things.push({
      ...thing, name, seat, shade, materials: [...materials], veils: createVeils(thing.root), level: 1,
      spot: { x: 0, y: 0, wide: 0, tall: 0, depth: 0 },
    });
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
  const pieces = Array.from({ length: SPARKS }, () => ({ life: 0 }));
  const piece = new THREE.Object3D();
  // The enamel is not made to be painted many times at once.
  sparks.material.vertexShader = sparks.material.vertexShader
    .replace('vNow = normalMatrix * normal;', 'vNow = normalMatrix * mat3(instanceMatrix) * normal;')
    .replace('modelViewMatrix * vec4(position, 1.0)', 'modelViewMatrix * instanceMatrix * vec4(position, 1.0)');
  await breathe();

  let plan = layOut(1200, 700);
  const goal = { scale: 1 };

  return {
    things,
    get plan() { return plan; },

    resize(width, height) {
      plan = layOut(width, height);
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (width * height)));
      renderer.setPixelRatio(density);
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
      goal.scale = (envelopeUnit(width, height) * ENVELOPE) / plan.size / 1.08;
    },

    write(lines) {
      paintWords(written, lines);
      print.needsUpdate = true;
    },

    // `turn` is how far it has gone around, `away` how much everything has made
    // room for the photos, and `rise` how much of the lobby is in sight.
    // `opening` is the thing that takes the whole window, and how much.
    pose({
      time, turn, speed, away, rise, lookX, lookY, beat, opening, grown, levels, touched, still,
    }) {
      const seconds = still ? 0 : time / 1000;
      const { size, width, height } = plan;
      const gone = smooth(Math.max(away, grown));
      const far = 1 + gone * 1.5;
      const step = (Math.PI * 2) / things.length;
      const late = 1 - smooth(clamp(rise));

      const order = [];
      things.forEach((thing, i) => {
        const angle = turn + i * step + late * 1.25;
        const front = Math.cos(angle);
        const chosen = opening === i ? smooth(grown) : 0;
        const spread = mix(far, 1, chosen);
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
          // The envelope of the letter leans a bit.
          (Math.sin(seconds * 0.7 + i) * 0.025 - clamp(speed * 0.02, -0.16, 0.16)) * calm + 0.05 * chosen,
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
      heart.visible = gone < 1;
      heart.position.set(0, (height / 2 - plan.heartY - late * height * 0.16) / size, 0);
      heart.scale.setScalar(grow * swell * (1 - gone * 0.5) * (1 - late * 0.25));
      heart.rotation.set(
        lookY * 0.2 + Math.sin(seconds * 0.42 + 1) * 0.03,
        lookX * 0.36 + Math.sin(seconds * 0.55) * 0.06 + clamp(speed * 0.045, -0.4, 0.4) - late * 0.7,
        lookX * -0.04 + Math.sin(seconds * 0.5 + 0.4) * 0.012,
      );
      lacquer.uniforms.opacity.value = 1 - gone;
      order.push([0, heart]);
      order.sort(([a], [b]) => a - b).forEach(([, group], i) => { group.renderOrder = i; });
      flight.renderOrder = order.length;
    },

    // From the heart, up and to the sides
    burst() {
      sparks.visible = true;
      const wide = plan.heart / plan.size;
      pieces.forEach((spark) => {
        const angle = Math.random() * Math.PI * 2;
        Object.assign(spark, {
          life: 1 + Math.random() * 0.35,
          x: Math.cos(angle) * wide * 0.3,
          y: heart.position.y + Math.sin(angle) * wide * 0.26,
          z: 0.55 + Math.random() * 0.4,
          speedX: Math.cos(angle) * (0.5 + Math.random() * 1.1),
          speedY: 0.9 + Math.sin(angle) * 0.7 + Math.random() * 0.9,
          size: (0.035 + Math.random() * 0.045) * Math.min(1.4, wide),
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

    // Everything that would stop the first frame, little by little
    async warm() {
      for (const texture of textures) {
        renderer.initTexture(texture);
        await breathe();
      }
      things.forEach(({ veils }) => veils.forEach((veil) => { veil.visible = true; }));
      sparks.visible = true;
      await Promise.race([
        renderer.compileAsync(scene, camera).catch(() => {}),
        new Promise((resolve) => { setTimeout(resolve, 5000); }),
      ]);
      things.forEach(({ veils, level }) => veils.forEach((veil) => { veil.visible = level <= 0.995; }));
      sparks.visible = false;
    },
    render: () => renderer.render(scene, camera),
    info: renderer.info,
  };
}
