import { THREE } from './table-set.js';
import { createHeap, skinsOf } from './model-parts.js';

const BINS = ['matte', 'metal', 'gloss', 'glow'];
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (part) => part * part * (3 - 2 * part);
export const back = (part) => 1 + 2.2 * (part - 1) ** 3 + 1.2 * (part - 1) ** 2;
export const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function createKit(stage, store = [], skins = skinsOf(stage)) {
  const jobs = [];
  const isMade = Boolean(store.isMade);
  let count = 0;
  function later(parent, draw, casts) {
    const slot = count;
    count += 1;
    if (isMade) {
      Object.entries(store[slot]).forEach(([bin, geometry]) => stage.add(geometry, skins[bin], { parent, casts }));
      return;
    }
    const heap = createHeap();
    draw(heap.put, heap);
    store[slot] = {};
    BINS.forEach((bin) => jobs.push(...heap.work(bin, (geometry) => {
      store[slot][bin] = geometry;
      stage.add(geometry, skins[bin], { parent, casts });
    })));
  }

  const kit = {
    skins,
    stage,
    group(parent, { at = [0, 0, 0], turn = [0, 0, 0], order = 'XYZ' } = {}) {
      const group = new THREE.Group();
      group.position.set(...at);
      group.rotation.set(turn[0], turn[1], turn[2], order);
      parent.add(group);
      return group;
    },
    part(parent, draw, place) {
      const group = place ? kit.group(parent, place) : parent;
      later(group, draw, place?.casts);
      return group;
    },
    print(source, { isLit = true, isClear = false, glow = 0, order } = {}) {
      const map = source.isTexture ? source : stage.picture(source);
      const options = { map, transparent: isClear, depthWrite: !isClear, ...(isClear ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) };
      const material = stage.keep(isLit ? new THREE.MeshLambertMaterial(glow ? { ...options, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow } : options) : new THREE.MeshBasicMaterial(options));
      material.userData.order = order;
      return material;
    },
    decal(parent, material, [wide, tall], { at = [0, 0, 0], turn = [0, 0, 0], cell, casts = false, isRound = false } = {}) {
      const geometry = isRound ? new THREE.CircleGeometry(wide / 2, 40) : new THREE.PlaneGeometry(wide, tall);
      if (cell) {
        const [i, count, j = 0, rows = 1] = cell;
        const { uv } = geometry.attributes;
        for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (i + uv.getX(k)) / count, 1 - (j + 1 - uv.getY(k)) / rows);
      }
      return stage.add(geometry, material, { at, turn, parent, casts, order: material.userData.order });
    },
    build() {
      const list = jobs.splice(0);
      list.forEach((job) => job());
    },
    jobs: () => jobs.splice(0),
  };
  return kit;
}

export const UPRIGHT = [Math.PI / 2, 0, 0];
