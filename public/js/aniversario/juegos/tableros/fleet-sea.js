import { FINE } from '../../comun/sharpness.js';
import { rounded, slab, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { SIDE } from './rules-fleet.js';

const DETAIL = Math.round(FINE / 1.5);
const FALL = 5.2;
export const RIM = 0.72;
export const FULL = SIDE + RIM * 2;
const some = (from, to) => from + Math.random() * (to - from);
const around = (out) => {
  const angle = Math.random() * Math.PI * 2;
  return [Math.cos(angle) * out, Math.sin(angle) * out];
};

function paintSea() {
  return blank(DETAIL, DETAIL, (brush, size) => {
    const cell = size / SIDE;
    const coat = brush.createLinearGradient(0, 0, size * 0.5, size);
    coat.addColorStop(0, '#6f9cf6');
    coat.addColorStop(0.5, '#5479e6');
    coat.addColorStop(1, '#4a5fd6');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, size, size);
    for (let row = 0; row < SIDE; row += 1) {
      for (let column = 0; column < SIDE; column += 1) {
        if ((row + column) % 2) continue;
        brush.fillStyle = 'rgba(255, 255, 255, .055)';
        brush.fillRect(column * cell, row * cell, cell, cell);
      }
    }
    brush.strokeStyle = 'rgba(235, 244, 255, .5)';
    brush.lineWidth = size * 0.0023;
    for (let i = 1; i < SIDE; i += 1) {
      brush.beginPath();
      brush.moveTo(i * cell, 0);
      brush.lineTo(i * cell, size);
      brush.moveTo(0, i * cell);
      brush.lineTo(size, i * cell);
      brush.stroke();
    }
  });
}

export function paintRim() {
  return blank(DETAIL, DETAIL, (brush, size) => {
    const unit = size / FULL;
    brush.font = `700 ${unit * 0.4}px Bricolage, sans-serif`;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillStyle = '#ffd6ec';
    for (let i = 0; i < SIDE; i += 1) {
      const along = (RIM + i + 0.5) * unit;
      brush.fillText('ABCDEFGHIJ'[i], along, RIM * 0.5 * unit);
      brush.fillText(String(i + 1), RIM * 0.47 * unit, along);
    }
  });
}

export function buildWater(stage, clock) {
  const water = stage.keep(stage.kit.shiny({ map: stage.painting('sea', paintSea), color: '#f3f0fb', roughness: 0.62, envMapIntensity: 0.16, clearcoat: 0, specularIntensity: 0.3 }));
  water.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 sea = mod(vMapUv * 9.0, 6.2832) - 250.0;
        vec2 drift = sea;
        float light = 1.0;
        for (int i = 0; i < 4; i++) {
          float beat = clock * (1.0 - 3.5 / float(i + 1));
          drift = sea + vec2(cos(beat - drift.x) + sin(beat + drift.y), sin(beat - drift.y) + cos(beat + drift.x));
          light += 1.0 / length(vec2(sea.x / (sin(drift.x + beat) / 0.005), sea.y / (cos(drift.y + beat) / 0.005)));
        }
        light = pow(abs(1.17 - pow(light / 4.0, 1.4)), 8.0);
        diffuseColor.rgb += vec3(0.42, 0.5, 0.52) * clamp(light, 0.0, 1.0) * 0.55;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 way = vMapUv * 26.0;
        normal = normalize(normal + vec3(cos(way.x * 1.3 + way.y * 0.7 + clock * 1.6) + cos(way.x * 2.9 - clock * 2.1), cos(way.y * 1.7 - way.x * 0.5 + clock * 1.3) + cos(way.y * 3.1 + clock * 1.9), 0.0) * 0.035);`);
  };
  water.customProgramCacheKey = () => 'fleet-water';
  return water;
}

export function buildFoam(stage, clock) {
  const foam = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  foam.defines = { USE_UV: '' };
  foam.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float along = vUv.x * 8.0;
        float lace = sin(along * 2.1 + clock * 2.9) * 0.5 + sin(along * 3.7 - clock * 3.7) * 0.3 + sin(along * 6.3 + clock * 2.1) * 0.2;
        float reach = 0.5 + 0.15 * lace;
        float skirt = smoothstep(reach, reach - 0.2, vUv.y);
        float crest = smoothstep(0.1, 0.0, abs(vUv.y - reach - 0.26 + 0.08 * sin(along * 1.3 - clock))) * 0.45;
        diffuseColor.a *= clamp(skirt * 0.88 + crest, 0.0, 1.0);`);
  };
  foam.customProgramCacheKey = () => 'fleet-foam';
  return foam;
}

export function many(stage, geometry, material, parent, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.customDepthMaterial = stage.manyShadowy;
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const paintPuff = () => blank(256, 256, (brush) => {
  const glow = brush.createRadialGradient(128, 128, 20, 128, 128, 124);
  [[0, 1], [0.5, 0.96], [0.72, 0.7], [0.88, 0.24], [1, 0]].forEach(([stop, alpha]) => glow.addColorStop(stop, `rgba(255, 255, 255, ${alpha})`));
  brush.fillStyle = glow;
  brush.fillRect(0, 0, 256, 256);
  const shade = brush.createLinearGradient(0, 30, 0, 236);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0)');
  shade.addColorStop(1, 'rgba(120, 80, 130, .2)');
  brush.globalCompositeOperation = 'source-atop';
  brush.fillStyle = shade;
  brush.fillRect(0, 0, 256, 256);
});

const paintRipple = () => blank(512, 512, (brush) => {
  [[226, 16, 0.95], [196, 7, 0.5], [176, 4, 0.28]].forEach(([radius, width, alpha]) => {
    brush.filter = 'blur(2px)';
    brush.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    brush.lineWidth = width;
    brush.beginPath();
    brush.arc(256, 256, radius, 0, Math.PI * 2);
    brush.stroke();
  });
});

const paintSpray = () => blank(256, 256, (brush) => {
  for (let i = 0; i < 64; i += 1) {
    const [x, high] = [(i * 97) % 256, 120 + ((i * 53) % 130)];
    const coat = brush.createLinearGradient(0, 256, 0, 256 - high);
    coat.addColorStop(0, 'rgba(255, 255, 255, .85)');
    coat.addColorStop(0.7, 'rgba(255, 255, 255, .6)');
    coat.addColorStop(1, 'rgba(255, 255, 255, 0)');
    brush.fillStyle = coat;
    const wide = 5 + ((i * 31) % 9);
    [x - 256, x, x + 256].forEach((at) => brush.fillRect(at - wide / 2, 256 - high, wide, high));
  }
});

function createPuffs(stage, most) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const fades = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
  geometry.setAttribute('fade', fades);
  const material = stage.keep(new THREE.MeshBasicMaterial({ map: stage.painting('puff', paintPuff), transparent: true, depthWrite: false }));
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float strength;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nstrength = fade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float strength;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= strength;');
  };
  material.customProgramCacheKey = () => 'fleet-puff';
  const mesh = new THREE.InstancedMesh(geometry, material, most);
  const [holder, tint] = [new THREE.Object3D(), new THREE.Color()];
  const tones = new Map();
  const toneOf = (color) => {
    if (!tones.has(color)) tones.set(color, new THREE.Color(color));
    return tones.get(color);
  };
  mesh.setColorAt(0, tint);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  stage.world.add(mesh);
  let list = [];
  return {
    add(puff) {
      if (stage.isStill || list.length >= most) return;
      list.push({
        goX: 0, goY: 0, goZ: 0.4, from: 0.1, to: 0.3, life: 1, colors: ['#ffffff', '#ffffff'], alpha: 0.8, wait: 0, drag: 1.8, spin: some(-0.5, 0.5), age: -(puff.wait ?? 0), ...puff,
      });
    },
    update(passed) {
      if (!list.length && !mesh.count) return;
      list = list.filter((puff) => {
        puff.age += passed;
        return puff.age < puff.life;
      });
      let count = 0;
      list.forEach((puff) => {
        if (puff.age < 0) return;
        const part = puff.age / puff.life;
        const slow = Math.exp(-puff.drag * passed);
        puff.x += puff.goX * passed;
        puff.y += puff.goY * passed;
        puff.z += puff.goZ * passed;
        puff.goX *= slow;
        puff.goY *= slow;
        puff.goZ *= slow;
        const { tilt } = stage.view;
        const size = puff.from + (puff.to - puff.from) * (1 - (1 - part) ** 2.2);
        holder.position.set(puff.x, puff.y - Math.sin(tilt) * size * 0.36, puff.z + Math.cos(tilt) * size * 0.36);
        holder.rotation.set(tilt, 0, puff.spin * (1 + part));
        holder.scale.setScalar(size);
        holder.updateMatrix();
        mesh.setMatrixAt(count, holder.matrix);
        mesh.setColorAt(count, tint.copy(toneOf(puff.colors[0])).lerp(toneOf(puff.colors[1]), Math.min(1, part * 1.7)));
        fades.array[count] = puff.alpha * Math.min(1, part / 0.07) * (1 - part) ** 1.15;
        count += 1;
      });
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      fades.needsUpdate = true;
    },
  };
}

export function createWeather(stage) {
  const { kit, coats, world } = stage;
  const puffs = createPuffs(stage, 260);
  const water = stage.keep(kit.shiny({ color: '#e6f4ff', roughness: 0.16, clearcoat: 1, envMapIntensity: 0.6 }));
  const plank = stage.keep(new THREE.MeshLambertMaterial({ color: '#8d3f74' }));
  const [ring, spray] = [['ripple', paintRipple], ['spray', paintSpray]].map(([name, paint]) => stage.painting(name, paint));
  const column = new THREE.LatheGeometry([[0.25, 0], [0.13, 0.16], [0.092, 0.42], [0.105, 0.7], [0.17, 0.92], [0.24, 1]].map(([radius, height]) => new THREE.Vector2(radius, height)), 28).rotateX(Math.PI / 2);
  const shapes = {
    drop: () => new THREE.SphereGeometry(0.055, 10, 8),
    heart: () => kit.heartShape(0.17, 0.6),
    plank: () => slab(rounded(0.2, 0.06, 0.012), 0.016, 0.006, { segments: 1, curve: 2 }),
  };
  const holder = new THREE.Object3D();
  const jetCoat = () => stage.keep(new THREE.MeshBasicMaterial({ map: spray, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const ringCoat = () => stage.keep(new THREE.MeshBasicMaterial({ map: ring, transparent: true, opacity: 0, depthWrite: false }));
  const spares = new THREE.Group();
  spares.visible = false;
  world.add(spares);
  [jetCoat(), ringCoat()].forEach((material) => stage.add(new THREE.PlaneGeometry(1, 1), material, { parent: spares, casts: false, gets: false }));
  [water, plank, coats.gold, coats.rose, coats.chrome].forEach((material) => many(stage, new THREE.PlaneGeometry(1, 1), material, spares, 1));

  function fly(shape, material, paths, { x, y, z, scale }, life) {
    if (stage.isStill) return;
    const mesh = many(stage, shapes[shape](), material, world, paths.length);
    stage.tween(life, (_, time) => {
      const seconds = (time * life) / 1000;
      mesh.count = paths.length;
      paths.forEach((path, i) => {
        const high = z + (path.up * seconds - (FALL * seconds * seconds) / 2 * path.heavy) * scale;
        if (high < 0 && !path.isDown) {
          path.isDown = true;
          puffs.add({
            x: x + path.x * seconds * scale, y: y + path.y * seconds * scale, z: 0.03, goZ: 0.1, from: 0.05 * scale, to: 0.24 * scale, life: 0.5, alpha: 0.7,
          });
        }
        holder.position.set(x + path.x * seconds * scale, y + path.y * seconds * scale, high);
        holder.rotation.set(path.spin * seconds, path.spin * seconds * 0.7, path.lean);
        holder.scale.setScalar(path.isDown ? 0.0001 : path.size * scale * Math.min(1, (1 - time) * 4));
        holder.updateMatrix();
        mesh.setMatrixAt(i, holder.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }, { ease: (part) => part }).then(() => stage.release(mesh));
  }
  const path = (out, [low, high], { size = [0.6, 1.3], spin = 9, heavy = 1 } = {}) => {
    const [x, y] = around(some(...out));
    return { x, y, up: some(low, high), size: some(...size), spin: some(-spin, spin), lean: some(0, 6), heavy };
  };

  function ripple({ x, y, scale }, { size = 1.5, wait = 0, life = 900, alpha = 0.9, from = 0.25 } = {}) {
    const mesh = stage.add(new THREE.PlaneGeometry(1, 1), ringCoat(), { at: [x, y, 0.035], casts: false, gets: false, order: 2 });
    return stage.tween(life, (part, time) => {
      mesh.scale.setScalar((from + (size - from) * (1 - (1 - time) ** 2.4)) * scale);
      mesh.material.opacity = alpha * (1 - time) ** 1.3;
    }, { delay: wait, ease: (part) => part }).then(() => stage.release(mesh));
  }

  return {
    puffs,
    ripple,
    splash(at, size = 1) {
      const { x, y, scale } = at;
      ripple(at, { size: 1.7 * size });
      ripple(at, { size: 2.3 * size, wait: 170, alpha: 0.6, life: 1050 });
      if (stage.isStill) return;
      const jet = stage.add(column.clone(), jetCoat(), { at: [x, y, 0], casts: false, gets: false, order: 5 });
      stage.tween(720, (_, time) => {
        const high = time < 0.3 ? 1 - (1 - time / 0.3) ** 2.4 : Math.max(0.001, 1 - ((time - 0.3) / 0.7) ** 1.9);
        const wide = (0.85 + time * 1.1) * scale * size;
        jet.scale.set(wide, wide, Math.max(0.001, high * 1.7 * scale * size));
        jet.material.opacity = Math.min(1, (1 - time) * 2.2);
      }, { ease: (part) => part }).then(() => stage.release(jet));
      fly('drop', water, [...Array.from({ length: 16 }, () => path([0.05, 0.4], [2.4, 4.3])), ...Array.from({ length: 18 }, () => path([0.7, 1.35], [1.3, 2.4], { size: [0.5, 1.1] }))], { ...at, z: 0.05, scale: scale * size }, 1500);
      for (let i = 0; i < 9; i += 1) {
        const [goX, goY] = around(some(0.3, 1));
        puffs.add({
          x, y, z: 0.08, goX: goX * scale, goY: goY * scale, goZ: some(0.2, 1.3) * scale, from: 0.14 * scale * size, to: some(0.4, 0.66) * scale * size, life: some(0.5, 0.95), alpha: 0.62,
        });
      }
    },
    blast(at, { size = 1, hearts = coats.gold } = {}) {
      const { x, y, z, scale } = at;
      const big = scale * size;
      ripple(at, { size: 2.6 * size, life: 620, alpha: 0.95, from: 0.4 });
      if (stage.isStill) return;
      puffs.add({
        x, y, z: z + 0.25 * big, goZ: 0, from: 1.7 * big, to: 2.7 * big, life: 0.24, colors: ['#ffffff', '#ffe9a8'], alpha: 1,
      });
      for (let i = 0; i < 20; i += 1) {
        const [goX, goY] = around(some(0.6, 3.1));
        puffs.add({
          x, y, z: z + 0.1, goX: goX * big, goY: goY * big, goZ: some(0.6, 3) * big, from: 0.3 * big, to: some(0.6, 1.05) * big, life: some(0.34, 0.72), colors: i % 3 ? ['#fff0a0', '#ff8a3c'] : ['#ffd25e', '#ff3f86'], alpha: 1, drag: 4,
        });
      }
      for (let i = 0; i < 13; i += 1) {
        const [goX, goY] = around(some(0.1, 0.8));
        puffs.add({
          x, y, z: z + 0.15, goX: goX * big, goY: goY * big, goZ: some(0.8, 2.3) * big, from: 0.24 * big, to: some(0.7, 1.2) * big, life: some(0.8, 1.5), wait: some(0.16, 0.38), colors: ['#a84a78', '#5d4463'], alpha: 0.72, drag: 2.4,
        });
      }
      const from = { ...at, z: z + 0.1, scale: big };
      fly('heart', hearts, Array.from({ length: 16 }, () => path([0.5, 1.9], [1.8, 3.9], { size: [0.5, 1.15] })), from, 1500);
      fly('plank', plank, Array.from({ length: 9 }, () => path([0.5, 1.6], [1.6, 3.4], { size: [0.7, 1.3], spin: 14, heavy: 1.15 })), from, 1500);
    },
    muzzle({ x, y, z, scale }, [wayX, wayY, wayZ]) {
      puffs.add({
        x, y, z, goZ: 0, from: 0.5 * scale, to: 1.15 * scale, life: 0.16, colors: ['#ffffff', '#ffe9a8'], alpha: 1,
      });
      for (let i = 0; i < 22; i += 1) {
        const isFire = i < 7;
        const pace = isFire ? some(1.6, 4.4) : some(0.5, 3.4);
        const loose = isFire ? 0.35 : 0.75;
        puffs.add({
          x, y, z, goX: (wayX * pace + some(-loose, loose)) * scale, goY: (wayY * pace + some(-loose, loose)) * scale, goZ: (wayZ * pace + some(-loose, loose)) * scale, from: 0.14 * scale, to: (isFire ? some(0.24, 0.4) : some(0.45, 0.95)) * scale, life: isFire ? some(0.16, 0.34) : some(0.7, 1.5), colors: isFire ? ['#fff2b0', '#ff9a4a'] : ['#ffffff', '#a9b0bd'], alpha: isFire ? 1 : 0.74, drag: 3.4,
        });
      }
    },
    trail({ x, y, z, scale }) {
      puffs.add({
        x: x + some(-0.03, 0.03), y: y + some(-0.03, 0.03), z, goZ: 0.1, from: 0.2 * scale, to: 0.42 * scale, life: 0.5, colors: ['#ffffff', '#f3c6de'], alpha: 0.6,
      });
    },
    smoke({ x, y, z, scale }, isThick) {
      puffs.add({
        x: x + some(-0.05, 0.05) * scale, y: y + some(-0.05, 0.05) * scale, z, goX: some(0.03, 0.16) * scale, goY: some(0.02, 0.12) * scale, goZ: some(0.34, 0.52) * scale, from: 0.11 * scale, to: some(0.34, 0.5) * scale, life: some(1.3, 1.9), colors: isThick ? ['#4a2a4c', '#8d7392'] : ['#8d7392', '#cbb9cf'], alpha: isThick ? 0.62 : 0.4, drag: 0.3,
      });
    },
    bubble({ x, y, scale }) {
      puffs.add({
        x, y, z: 0.03, goZ: 0.05, from: 0.03 * scale, to: some(0.12, 0.22) * scale, life: some(0.5, 0.9), alpha: 0.75,
      });
    },
  };
}
