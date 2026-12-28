import * as THREE from '../../../../assets/librerias/three.module.min.js';

const MANY = 26;
const LONG = 7;

function outline(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x, y));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

const oval = (x, z, wide, long, many = 14) => outline(Array.from({ length: many }, (_, i) => {
  const turn = (i / many) * Math.PI * 2;
  return [x + Math.cos(turn) * wide, z + Math.sin(turn) * long];
}));

function sole() {
  const [toe, heel] = [oval(0, -0.026, 0.05, 0.06), oval(0, 0.072, 0.038, 0.03)];
  const shape = new THREE.BufferGeometry();
  const spots = [toe, heel].flatMap((part) => [...part.toNonIndexed().attributes.position.array]);
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  return shape;
}

export function createTracks(plan) {
  const root = new THREE.Group();
  const white = new THREE.Color('#ffffff');
  const [ink, place] = [new THREE.Color(), new THREE.Object3D()];
  const crews = [[sole(), '#d9b3c4'], [outline([[-0.056, -0.05], [0.056, -0.05], [0, 0.075]]), '#cdb9e6']].map(([shape, tone]) => {
    const material = new THREE.MeshBasicMaterial({ blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const mesh = new THREE.InstancedMesh(shape, material, MANY);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    mesh.visible = false;
    for (let i = 0; i < MANY; i += 1) mesh.setColorAt(i, white);
    root.add(mesh);
    return { mesh, tone: new THREE.Color(tone), list: [], next: 0 };
  });
  return {
    root,
    add(who, { x, z, turn }) {
      const crew = crews[who];
      crew.list[crew.next] = { x, z, turn, life: LONG };
      crew.next = (crew.next + 1) % MANY;
    },
    move(seconds) {
      crews.forEach(({ mesh, tone, list }) => {
        let shown = 0;
        list.forEach((own) => {
          if (own.life <= 0) return;
          own.life -= seconds;
          const level = Math.min(1, (LONG - own.life) * 8) * Math.min(1, Math.max(0, own.life) / (LONG * 0.6));
          place.position.set(own.x, plan.landAt(own.x) + 0.014, own.z);
          place.rotation.set(0, own.turn + Math.PI, 0);
          place.updateMatrix();
          mesh.setMatrixAt(shown, place.matrix);
          mesh.setColorAt(shown, ink.lerpColors(white, tone, level));
          shown += 1;
        });
        mesh.count = shown;
        mesh.visible = shown > 0;
        if (!shown) return;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      });
    },
  };
}
