import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { PLACES } from './places.js';

const PATIENCE = 20000;

function shapeOf({ position, normal, color, trait, index, ranges, middle, reach }) {
  const geometry = new THREE.BufferGeometry();
  const packed = (list) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(list, 4), 3, 0, true);
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', packed(normal));
  geometry.setAttribute('color', packed(color));
  geometry.setAttribute('trait', new THREE.BufferAttribute(trait, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setDrawRange(...ranges[0]);
  geometry.userData.ranges = ranges;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(...middle), reach);
  return geometry;
}

export function createForge(ids) {
  const queue = [...new Set(ids.map((id) => PLACES[id].model))];
  const gives = {};
  const made = Object.fromEntries(queue.map((name) => [name, new Promise((resolve) => { gives[name] = resolve; })]));
  let worker;
  let patience;

  const give = (name, parts) => gives[name](Object.fromEntries(Object.entries(parts).map(([part, own]) => [part, own.isHound ? own : shapeOf(own)])));

  async function bySelf() {
    clearTimeout(patience);
    worker?.terminate();
    worker = undefined;
    const { press } = await import('./place-press.js');
    for (const name of queue.splice(0)) {
      const steps = press(name);
      let step = steps.next();
      while (!step.done) {
        await new Promise((resolve) => { setTimeout(resolve, 60); });
        step = steps.next();
      }
      give(name, step.value);
    }
  }

  function wait() {
    clearTimeout(patience);
    if (queue.length) patience = setTimeout(bySelf, PATIENCE);
    else worker.terminate();
  }

  if (queue.length) {
    try {
      worker = new Worker(new URL('./place-worker.js', import.meta.url), { type: 'module' });
      worker.addEventListener('error', () => { if (worker) bySelf(); });
      worker.addEventListener('message', ({ data: { name, parts } }) => {
        queue.splice(queue.indexOf(name), 1);
        give(name, parts);
        wait();
      });
      queue.forEach((name) => worker.postMessage(name));
      wait();
    } catch {
      bySelf();
    }
  }

  return { when: (id) => made[PLACES[id].model] };
}
