import { THREE } from './table-set.js';

export function createSpray(stage, parent) {
  const many = 26;
  const skins = Object.fromEntries([['water', '#d6f5ff'], ['sand', '#e9cf97'], ['rose', '#ff5f9c'], ['spark', '#ffe27a']].map(([name, color]) => [name, stage.keep(new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: name === 'sand' ? 0.1 : 0.4 }))]));
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), skins.water, many);
  drops.frustumCulled = false;
  drops.visible = false;
  drops.castShadow = false;
  parent.add(drops);
  const rings = [0, 1].map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })));
    ring.visible = false;
    ring.renderOrder = 4;
    parent.add(ring);
    return ring;
  });
  const place = new THREE.Object3D();
  let round = 0;
  return {
    burst(kind, [x, y, z], { size = 0.024, high = 2.2, wide = 0.9, count = many, long = 620, way } = {}) {
      round += 1;
      const now = round;
      drops.material = skins[kind];
      drops.visible = true;
      drops.count = Math.min(many, count);
      const seeds = Array.from({ length: drops.count }, (_, i) => {
        const angle = i * 2.39996;
        const speed = wide * (0.35 + 0.65 * ((i * 7) % 11) / 10);
        return [Math.cos(angle) * speed + (way?.[0] ?? 0), Math.sin(angle) * speed + (way?.[1] ?? 0), high * (0.55 + 0.45 * ((i * 5) % 9) / 8), size * (0.5 + ((i * 3) % 7) / 8)];
      });
      return stage.tween(long, (part) => {
        if (now !== round) return;
        const time = (part * long) / 1000;
        seeds.forEach(([vx, vy, vz, r], i) => {
          place.position.set(x + vx * time, y + vy * time, Math.max(z - 0.05, z + vz * time - 4.6 * time * time));
          place.scale.setScalar(r * (1 - part ** 3));
          place.updateMatrix();
          drops.setMatrixAt(i, place.matrix);
        });
        drops.instanceMatrix.needsUpdate = true;
        if (part >= 1) drops.visible = false;
      }, { ease: (part) => part });
    },
    ripple([x, y, z], { wide = 0.42, color = '#ffffff' } = {}) {
      rings.forEach((ring, i) => {
        ring.position.set(x, y, z + 0.006);
        ring.material.color.set(color);
        stage.tween(780, (part) => {
          ring.visible = part > 0 && part < 1;
          ring.scale.setScalar(0.05 + wide * part);
          ring.material.opacity = 0.75 * (1 - part);
        }, { delay: i * 170, ease: (part) => 1 - (1 - part) ** 2 });
      });
    },
  };
}
