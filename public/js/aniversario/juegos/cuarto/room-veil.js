import { skinsOf } from '../base/model-parts.js';
import { THREE } from '../base/table-set.js';
import { originOf } from './room-themes.js';

const LONG = 280;
const FAR = 12;
const STEPS = [-0.92, -0.46, 0, 0.46, 0.92];

export function createVeil(kit) {
  const { stage, skins } = kit;
  const thin = skinsOf(stage);
  Object.values(thin).forEach((skin) => { skin.transparent = true; });
  const twins = new Map(Object.keys(skins).map((bin) => [skins[bin], thin[bin]]));
  const twinOf = (material) => {
    if (!twins.has(material)) twins.set(material, Object.assign(stage.keep(material.clone()), { transparent: true }));
    return twins.get(material);
  };
  Object.values(thin).forEach((skin) => {
    const patch = stage.add(new THREE.PlaneGeometry(0.01, 0.01), skin, { at: [0, 0, -0.2] });
    patch.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    patch.visible = false;
  });
  let hidden = new Set();
  let settle = () => {};
  let turn = 0;

  function wear(groups, isThin) {
    groups.forEach((group) => group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (isThin) {
        mesh.userData.own ??= mesh.material;
        mesh.material = twinOf(mesh.userData.own);
      } else if (mesh.userData.own) {
        mesh.material = mesh.userData.own;
        delete mesh.userData.own;
      }
    }));
  }
  function show(groups, value) {
    groups.forEach((group) => group.traverse((mesh) => { if (mesh.userData.own) mesh.material.opacity = value; }));
  }

  const [box, ray, point] = [new THREE.Box3(), new THREE.Ray(), new THREE.Vector3()];
  return {
    blocking(groups, room, { at, turn: seat, focus }) {
      const { at: [x, y, z], size: [across, up], tilt = 1.2, turn: more = 0 } = focus;
      const way = seat + more;
      const { scale } = stage.view;
      const middle = [originOf(room) + at[0] + x * Math.cos(seat) - y * Math.sin(seat), at[1] + x * Math.sin(seat) + y * Math.cos(seat), at[2] + z];
      const right = [Math.cos(way), Math.sin(way), 0];
      const high = [-Math.sin(way) * Math.cos(tilt), Math.cos(way) * Math.cos(tilt), Math.sin(tilt)];
      ray.direction.set(Math.sin(way) * Math.sin(tilt), -Math.cos(way) * Math.sin(tilt), Math.cos(tilt));
      stage.world.updateWorldMatrix(true, true);
      return groups.filter((group) => {
        box.setFromObject(group);
        return STEPS.some((u) => STEPS.some((v) => {
          ray.origin.set(...middle.map((value, i) => (value + right[i] * u * across * 0.5 + high[i] * v * up * 0.5) * scale));
          return !box.containsPoint(ray.origin) && ray.intersectBox(box, point) && point.distanceTo(ray.origin) < FAR * scale;
        }));
      });
    },
    async cover(groups) {
      settle();
      const next = new Set(groups);
      const [leaving, coming] = [[...next].filter((group) => !hidden.has(group)), [...hidden].filter((group) => !next.has(group))];
      hidden = next;
      if (!leaving.length && !coming.length) return;
      turn += 1;
      const own = turn;
      settle = () => {
        if (own !== turn) return;
        settle = () => {};
        wear([...leaving, ...coming], false);
        leaving.forEach((group) => { group.visible = false; });
        coming.forEach((group) => { group.visible = true; });
        stage.stir();
      };
      if (leaving.length && coming.length) coming.splice(0).forEach((group) => { group.visible = true; });
      coming.forEach((group) => { group.visible = true; });
      const moving = [...leaving, ...coming];
      wear(moving, true);
      const isLeaving = leaving.length > 0;
      show(moving, isLeaving ? 1 : 0);
      await stage.tween(LONG, (part) => { if (own === turn) show(moving, isLeaving ? 1 - part : part); }, { delay: isLeaving ? 0 : 120 });
      if (own === turn) settle();
    },
  };
}
