import * as THREE from '../../../../assets/librerias/three.module.min.js';

const SIDE = 512;
const LAYER = 3;
const HIGH = 5;

export function createSoil(renderer, scene, { floor, sky, sun, air }) {
  [...floor, sun, air].forEach((own) => own.layers.enable(LAYER));
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, HIGH * 2);
  camera.rotation.x = -Math.PI / 2;
  camera.layers.set(LAYER);
  const gl = renderer.getContext();
  const size = new THREE.Vector2();
  const frame = new THREE.Vector4();
  const tint = new THREE.Color();

  return function shoot({ x, y, z, reach }) {
    renderer.getDrawingBufferSize(size);
    const side = Math.min(SIDE, size.x, size.y);
    const picture = new THREE.FramebufferTexture(side, side);
    Object.assign(picture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 });
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    camera.updateProjectionMatrix();
    camera.position.set(x, y + HIGH, z);
    const lit = floor.map((mesh) => mesh.receiveShadow);
    const [strong, soft, clouds, fresh] = [sun.intensity, air.intensity, sky.value, renderer.shadowMap.needsUpdate];
    tint.copy(air.color);
    floor.forEach((mesh) => { mesh.receiveShadow = false; });
    Object.assign(sun, { intensity: 0 });
    Object.assign(air, { intensity: Math.PI });
    air.color.set('#ffffff');
    sky.value = 0;
    renderer.shadowMap.needsUpdate = false;
    renderer.getViewport(frame);
    const ratio = renderer.getPixelRatio();
    renderer.setViewport(0, 0, side / ratio, side / ratio);
    renderer.render(scene, camera);
    renderer.copyFramebufferToTexture(picture);
    gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(picture).__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D);
    renderer.state.reset();
    renderer.setViewport(frame);
    renderer.shadowMap.needsUpdate = fresh;
    sky.value = clouds;
    air.color.copy(tint);
    air.intensity = soft;
    sun.intensity = strong;
    floor.forEach((mesh, i) => { mesh.receiveShadow = lit[i]; });
    return picture;
  };
}
