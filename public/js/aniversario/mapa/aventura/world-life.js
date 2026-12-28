import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { assemble } from '../map-land.js';
import { crafted } from './craft.js';
import { clamp, smooth } from './pair-acts.js';
import { solid } from './room.js';
import { DYE, dressed } from './world-things.js';

const TAU = Math.PI * 2;
const HEARTHS = 9;
const TUFTS = 4;
const SCRAPS = 30;
const LEAP = 1.15;
const AREA = [15, 13];
const CHIMNEYS = { wide: [0.215, 1, 0.04], tall: [0.15, 1.18, -0.08] };
const TONES = [['#ff9dba', '#ffd0de', '#ffb84d'], ['#ffffff', '#cfeef8', '#ffe3ab'], ['#fff3dc', '#8fdccb', '#ffb84d'], ['#c7b4ff', '#ffd36b', '#ff9fc9']];

export function breezy(material, clock) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position);
        #ifdef USE_INSTANCING
          float phase = instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.32;
          float gust = pow(0.5 + 0.5 * sin(clock * 0.75 - phase), 4.0);
          float high = position.y * position.y;
          transformed.x += (sin(clock * 1.7 + phase * 3.0) * 0.4 + gust * 1.5 * step(0.001, clock)) * high * 0.045;
          transformed.z += cos(clock * 1.3 + phase * 2.0) * high * 0.018;
        #endif`);
  };
  material.customProgramCacheKey = () => 'mapa-viento';
  return material;
}

const fish = () => {
  const body = new THREE.OctahedronGeometry(0.16, 0);
  const tail = new THREE.OctahedronGeometry(0.09, 0);
  return dressed([
    [body, DYE, [0, 0, 0], [], [0.34, 0.62, 1.35]],
    [tail, '#fff3ee', [0, 0, -0.27], [0.4, 0, 0], [0.2, 1.1, 0.8]],
    ...[-1, 1].flatMap((side) => [[new THREE.SphereGeometry(0.02, 8, 6), '#ffffff', [side * 0.03, 0.022, 0.1]], [new THREE.SphereGeometry(0.012, 7, 5), '#43204a', [side * 0.042, 0.022, 0.104]]]),
  ]);
};

export function createLife(plan, ink, puffs) {
  const root = new THREE.Group();
  const place = new THREE.Object3D();
  place.rotation.order = 'YXZ';
  const crowd = (shape, material, many) => {
    const mesh = new THREE.InstancedMesh(shape, material, many);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const set = (mesh, i, size) => {
    place.scale.setScalar(Math.max(0.0001, size));
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
  };

  const homes = plan.items.filter(({ kind }) => CHIMNEYS[kind]).map(({ kind, x, z, turn, size, tint }) => {
    const [a, high, b] = CHIMNEYS[kind].map((value) => value * size);
    return { x: x + Math.cos(turn) * a + Math.sin(turn) * b, z: z - Math.sin(turn) * a + Math.cos(turn) * b, y: plan.landAt(x) + high, seed: tint * 9 };
  });
  const wool = [[0.076, 0, 0, 0], [0.052, 0.06, 0.012, 0.01], [0.05, -0.056, 0.02, 0.014], [0.046, 0.005, 0.056, -0.012]].map(([size, ...at]) => [new THREE.IcosahedronGeometry(size, 1), '#fffaf6', at]);
  const tufts = crowd(assemble(wool), crafted(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.16 }), { size: 0.7, depth: 0.5 }), HEARTHS * TUFTS);

  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.06, 0.034, 0.012, 0, 0, 0, -0.06, 0, 0, 0.06, 0, 0, -0.06, -0.034, 0.012, 0], 3));
  leaf.computeVertexNormals();
  const scraps = crowd(leaf, new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }), SCRAPS);
  const bits = Array.from({ length: SCRAPS }, (_, i) => ({ a: (i * 0.618) % 1, b: (i * 0.377) % 1, c: (i * 0.831) % 1, zone: -1 }));
  const dyes = TONES.map((list) => list.map((color) => new THREE.Color(color)));
  bits.forEach((_, i) => scraps.setColorAt(i, dyes[0][i % 3]));

  const isWet = ({ what }) => what === 'water' || what === 'air';
  const waters = [
    ...plan.rivers.flatMap((river) => Array.from({ length: Math.floor(plan.wide / 0.8) - 2 }, (_, i) => {
      const x = plan.edges.left + 1.2 + i * 0.8;
      return { x, z: plan.riverAt(river, x), way: i % 2 ? 1 : -1 };
    })),
    ...plan.ponds.flatMap((pond) => [8, 12, 16, 20, 24].flatMap((k) => [-1, 1].map((side) => ({ x: pond[k].x, z: pond[k].z + side * pond[k].half * 0.68, way: k > 12 ? 1 : -1 })))),
  ].filter(({ x, z }) => plan.room.isFree([solid(x, z, { hx: 0.74, hz: 0.06, r: 0.08, low: plan.landAt(x) - 0.1, high: plan.landAt(x) + 1 })], { skip: isWet }));
  const school = waters.length && crowd(fish(), ink, 2);
  const swimmers = [0, 1].map((i) => ({ from: undefined, since: -9, next: 1.5 + i * 2.3, turns: i * 5, hasLeft: true, hasLanded: true }));
  if (school) {
    school.castShadow = true;
    ['#ff8f6b', '#ffb84d'].forEach((color, i) => school.setColorAt(i, new THREE.Color(color)));
  }
  const drip = (spot, many) => {
    for (let i = 0; i < many; i += 1) {
      const turn = (i / many) * TAU;
      puffs.add({ x: spot.x + Math.cos(turn) * 0.06, y: spot.y + 0.04, z: spot.z + Math.sin(turn) * 0.06, side: Math.cos(turn) * 0.7, ahead: Math.sin(turn) * 0.5, up: 0.55 + (i % 3) * 0.2, size: 0.026 + (i % 2) * 0.012, long: 0.5, color: i % 2 ? '#d8f3fc' : '#a9dcea' });
    }
  };

  const noises = [];

  return {
    root,
    noises: () => noises.splice(0),
    move({ x, z, time, zone, still, lifted, folk }) {
      const near = homes.map((home) => [Math.hypot(home.x - x, home.z - z), home]).filter(([far]) => far < 13).sort(([a], [b]) => a - b).slice(0, HEARTHS);
      tufts.count = near.length * TUFTS;
      tufts.visible = near.length > 0 && lifted < 0.98;
      for (let i = 0; i < near.length; i += 1) {
        const [, home] = near[i];
        for (let k = 0; k < TUFTS; k += 1) {
          const t = still ? (k + 0.5) / TUFTS : (time * 0.24 + k / TUFTS + home.seed) % 1;
          place.position.set(home.x + t * t * 0.42 + Math.sin(t * 7 + home.seed) * 0.05, home.y + t * 0.95, home.z);
          place.rotation.set(t * 2, home.seed + t * 3, 0);
          set(tufts, i * TUFTS + k, Math.min(1, t * 5) * (0.5 + t * 1.1) * (1 - smooth(clamp((t - 0.6) / 0.4))) * (1 - lifted));
        }
      }
      tufts.instanceMatrix.needsUpdate = true;

      scraps.visible = !still && lifted < 0.98;
      if (scraps.visible) {
        let isNew = false;
        bits.forEach((bit, i) => {
          if (bit.zone !== zone && Math.floor(time * 2) % SCRAPS === i) {
            bit.zone = zone;
            scraps.setColorAt(i, dyes[zone][i % 3]);
            isNew = true;
          }
          const wrap = (value, wide) => ((value % wide) + wide) % wide - wide / 2;
          const own = time * (0.5 + bit.c * 0.45);
          const a = wrap(bit.a * AREA[0] + own - x, AREA[0]);
          const b = wrap(bit.b * AREA[1] + Math.sin(time * 0.4 + i) * 0.5 - z, AREA[1]);
          const edge = clamp((AREA[0] / 2 - Math.abs(a)) / 1.4) * clamp((AREA[1] / 2 - Math.abs(b)) / 1.4);
          place.position.set(x + a, 0.4 + bit.c * 2 + Math.sin(own * 1.8 + i) * 0.28, z + b);
          place.rotation.set(time * (0.8 + bit.a) + i, time * 0.7 + i * 2, Math.sin(time * 2 + i) * 0.9);
          set(scraps, i, edge * (0.8 + bit.b * 0.7) * (1 - lifted));
        });
        scraps.instanceMatrix.needsUpdate = true;
        if (isNew) scraps.instanceColor.needsUpdate = true;
      }

      if (!school || still) {
        if (school) school.visible = false;
        return;
      }
      swimmers.forEach((own, i) => {
        if (time > own.next) {
          const other = swimmers[1 - i];
          const close = waters.filter((spot) => (!other.from || Math.hypot(spot.x - other.from.x, spot.z - other.from.z) > 1.7) && Math.hypot(spot.x - x, spot.z - z) < 7.5 && folk.every((one) => Math.hypot(spot.x - one.x, spot.z - one.z) > 1.7));
          own.turns += 1;
          own.next = time + 2.6 + ((own.turns * 0.618) % 1) * 3;
          if (close.length && lifted < 0.2) {
            own.from = close[(own.turns * 3) % close.length];
            Object.assign(own, { since: time, hasLeft: false, hasLanded: false });
          }
        }
        const t = (time - own.since) / LEAP;
        const isUp = t >= 0 && t <= 1 && own.from;
        if (isUp) {
          const { x: a, z: b, way } = own.from;
          const y = plan.landAt(a) + 4 * t * (1 - t) * 0.8 - 0.06;
          place.position.set(a + (t - 0.5) * way * 1.1, y, b);
          place.rotation.set(-Math.atan2(4 * (1 - 2 * t) * 0.8, 1.1), way > 0 ? Math.PI / 2 : -Math.PI / 2, Math.sin(time * 26) * 0.14);
          if (!own.hasLeft) {
            drip({ x: a - way * 0.55, y: plan.landAt(a), z: b }, 6);
            noises.push({ kind: 'jump', isUp: true, x: a, y, z: b });
          }
          own.hasLeft = true;
          own.last = { x: a + way * 0.55, y: plan.landAt(a), z: b };
        } else if (!own.hasLanded && own.last) {
          drip(own.last, 9);
          noises.push({ kind: 'jump', ...own.last });
          own.hasLanded = true;
        }
        set(school, i, isUp ? 1.15 : 0);
      });
      school.visible = swimmers.some(({ since }) => time - since < LEAP);
      school.instanceMatrix.needsUpdate = true;
    },
  };
}
