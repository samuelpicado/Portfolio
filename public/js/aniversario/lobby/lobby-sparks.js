import * as THREE from '../../../assets/librerias/three.module.min.js';
import { createLacquer, heartModel } from '../acceso/heart-lock.js';
import { smooth } from '../carta/letter-envelope.js';
import { TAU } from './lobby-kit.js';

export function createSparks(kit, count) {
  const mesh = new THREE.InstancedMesh(heartModel().small, createLacquer(kit.heartMap), count);
  mesh.frustumCulled = false;
  mesh.material.transparent = true;
  mesh.visible = false;
  mesh.material.vertexShader = mesh.material.vertexShader
    .replace('vNow = normalMatrix * normal;', 'vNow = normalMatrix * mat3(instanceMatrix) * normal;')
    .replace('modelViewMatrix * vec4(position, 1.0)', 'modelViewMatrix * instanceMatrix * vec4(position, 1.0)');
  const pieces = Array.from({ length: count }, () => ({ life: 0 }));
  const piece = new THREE.Object3D();

  return {
    mesh,

    burst({ y, wide, size = 1, speed = 1 }) {
      mesh.visible = true;
      pieces.forEach((spark) => {
        const angle = Math.random() * TAU;
        Object.assign(spark, {
          life: 1 + Math.random() * 0.35,
          x: Math.cos(angle) * wide * 0.3,
          y: y + Math.sin(angle) * wide * 0.26,
          z: 0.55 + Math.random() * 0.4,
          speedX: Math.cos(angle) * (0.5 + Math.random() * 1.1) * speed,
          speedY: (0.9 + Math.sin(angle) * 0.7 + Math.random() * 0.9) * speed,
          size: (0.02 + Math.random() ** 2 * 0.05) * Math.min(1.4, wide) * size,
          rise: 0.5 * speed,
          lean: (Math.random() - 0.5) * 1.2,
          spin: (Math.random() - 0.5) * 5,
        });
      });
    },

    move(seconds) {
      if (!mesh.visible) return false;
      let left = false;
      pieces.forEach((spark, i) => {
        spark.life = Math.max(0, spark.life - seconds * 0.8);
        spark.speedX *= Math.exp(-seconds * 1.3);
        spark.speedY += (spark.rise - spark.speedY) * (1 - Math.exp(-seconds * 1.6));
        spark.x += spark.speedX * seconds;
        spark.y += spark.speedY * seconds;
        piece.position.set(spark.x, spark.y, spark.z);
        piece.rotation.set(0, spark.spin * spark.life, spark.lean * spark.life);
        piece.scale.setScalar(spark.size * smooth(Math.min(1, spark.life * 2.2)));
        piece.updateMatrix();
        mesh.setMatrixAt(i, piece.matrix);
        left ||= spark.life > 0;
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = left;
      return left;
    },
  };
}
