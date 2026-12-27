import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { assemble } from '../map-land.js';
import { crafted } from './craft.js';

const MANY = 72;

export function createPuffs() {
  const lump = (size) => new THREE.IcosahedronGeometry(size, 1);
  const shape = assemble([
    [lump(0.72), '#ffffff'], [lump(0.5), '#fff4ee', [0.6, 0.12, 0.1]], [lump(0.46), '#fffaf6', [-0.56, 0.2, 0.14]], [lump(0.44), '#ffeee8', [0.1, -0.34, 0.46]], [lump(0.42), '#ffffff', [0.05, 0.56, -0.12]], [lump(0.4), '#fff4ee', [-0.2, -0.1, -0.56]],
  ]);
  const mesh = new THREE.InstancedMesh(shape, crafted(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.08 }), { size: 1.6, depth: 0.8, rim: 0.5 }), MANY);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pool = Array.from({ length: MANY }, () => ({ life: 0, long: 1, tone: new THREE.Color('#ffffff') }));
  const place = new THREE.Object3D();
  place.scale.setScalar(0.0001);
  place.updateMatrix();
  pool.forEach(({ tone }, i) => {
    mesh.setMatrixAt(i, place.matrix);
    mesh.setColorAt(i, tone);
  });
  let next = 0;
  return {
    mesh,
    add({ x, y, z, size = 0.06, side = 0, up = 0.3, ahead = 0, long = 0.7, color = '#fff6ee' }) {
      Object.assign(pool[next], { x, y, z, size, side, up, ahead, long, life: long });
      pool[next].tone.set(color);
      next = (next + 1) % MANY;
    },
    ring({ x, y, z, many = 8, size = 0.08, reach = 0.9, color }) {
      for (let i = 0; i < many; i += 1) {
        const turn = (i / many) * Math.PI * 2 + 0.3;
        this.add({ x: x + Math.cos(turn) * 0.12, y: y + 0.04, z: z + Math.sin(turn) * 0.12, side: Math.cos(turn) * reach, ahead: Math.sin(turn) * reach, up: 0.22, size: size * (0.8 + (i % 3) * 0.2), long: 0.6 + (i % 2) * 0.12, color });
      }
    },
    move(seconds) {
      let any = false;
      let shown = 0;
      pool.forEach((puff, i) => {
        if (puff.life <= 0) return;
        any = true;
        puff.life -= seconds;
        const t = 1 - Math.max(0, puff.life) / puff.long;
        const slow = Math.exp(-seconds * 3.2);
        puff.side *= slow;
        puff.ahead *= slow;
        puff.x += puff.side * seconds;
        puff.z += puff.ahead * seconds;
        puff.y += puff.up * seconds * (1 - t * 0.5);
        const size = puff.life <= 0 ? 0.0001 : puff.size * Math.min(1, t * 6) * (1 + t * 0.9) * (1 - t ** 3);
        place.position.set(puff.x, puff.y, puff.z);
        place.rotation.set(t * 2 + i, i, t);
        place.scale.setScalar(Math.max(0.0001, size));
        place.updateMatrix();
        mesh.setMatrixAt(shown, place.matrix);
        mesh.setColorAt(shown, puff.tone);
        shown += 1;
      });
      mesh.count = shown;
      mesh.visible = any;
      if (any) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
      return any;
    },
  };
}
