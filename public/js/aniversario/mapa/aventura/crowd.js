import * as THREE from '../../../../assets/librerias/three.module.min.js';

export function createCrowd(geometry, material, many) {
  const mesh = new THREE.InstancedMesh(geometry, material, many);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  const blank = new THREE.Color('#ffffff');
  for (let i = 0; i < many; i += 1) mesh.setColorAt(i, blank);
  return mesh;
}

export function gather(list, layers) {
  const [main] = layers[0];
  let [slot, isMoved, isMixed] = [0, false, false];
  list.forEach((item) => {
    if (!item.isShown) {
      item.slot = -1;
      return;
    }
    const isNew = item.slot !== slot;
    if (isNew || item.isFresh) {
      main.setMatrixAt(slot, item.matrix);
      isMoved = true;
    }
    if (isNew) {
      layers.forEach(([mesh, tone]) => mesh.setColorAt(slot, item[tone]));
      isMixed = true;
    }
    item.slot = slot;
    item.isFresh = false;
    slot += 1;
  });
  layers.forEach(([mesh]) => {
    mesh.count = slot;
    if (isMixed) mesh.instanceColor.needsUpdate = true;
  });
  if (isMoved) main.instanceMatrix.needsUpdate = true;
  return isMoved || isMixed;
}
