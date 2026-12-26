import { drawHeart, THREE } from './table-set.js';
import { blank } from './table-stage.js';

const FACES = [[0, 0, 1], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]];
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const UP = new THREE.Vector3(0, 0, 1);

function cube(size, round, steps = 12) {
  const geometry = new THREE.BoxGeometry(size, size, size, steps, steps, steps);
  const { position, normal } = geometry.attributes;
  const inner = size / 2 - round;
  const [spot, core] = [new THREE.Vector3(), new THREE.Vector3()];
  const limit = (value) => Math.min(inner, Math.max(-inner, value));
  for (let i = 0; i < position.count; i += 1) {
    spot.fromBufferAttribute(position, i);
    core.set(limit(spot.x), limit(spot.y), limit(spot.z));
    spot.sub(core).normalize();
    normal.setXYZ(i, spot.x, spot.y, spot.z);
    core.addScaledVector(spot, round);
    position.setXYZ(i, core.x, core.y, core.z);
  }
  return geometry;
}

function paintPips() {
  const side = 192;
  return blank(side * 6, side * 4, (brush) => {
    brush.scale(2, 2);
    for (let value = 1; value <= 6; value += 1) {
      const [x, y] = [((value - 1) % 3) * side + side / 2, Math.floor((value - 1) / 3) * side + side / 2];
      if (value === 1) {
        drawHeart(brush, x, y + 5, 86, '#e0008f');
        continue;
      }
      PIPS[value].forEach(([across, up]) => {
        const [left, top] = [x + across * 46, y + up * 46];
        const dent = brush.createRadialGradient(left + 5, top + 6, 2, left, top, 21);
        dent.addColorStop(0, '#8d3f7d');
        dent.addColorStop(1, '#431a3d');
        brush.fillStyle = dent;
        brush.beginPath();
        brush.arc(left, top, 20, 0, Math.PI * 2);
        brush.fill();
      });
    }
  });
}

let kept = {};
function inkOf(stage) {
  if (kept.stage !== stage || kept.session !== stage.session) {
    const { session } = stage;
    kept = { stage, session, ink: stage.keep(new THREE.MeshLambertMaterial({ map: stage.painting('pips', paintPips), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })) };
  }
  return kept.ink;
}

const settled = new Map();
function turnFor(value) {
  if (!settled.has(value)) settled.set(value, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACES[value - 1]), UP));
  return settled.get(value);
}

export function createDie(stage, { size = 1, coat = 'ivory', sound }) {
  const die = new THREE.Group();
  stage.add(cube(size, size * 0.17), stage.coats[coat], { parent: die });
  const ink = inkOf(stage);
  FACES.forEach((face, i) => {
    const plate = new THREE.PlaneGeometry(size * 0.86, size * 0.86);
    const { uv } = plate.attributes;
    for (let k = 0; k < 4; k += 1) uv.setXY(k, ((i % 3) + uv.getX(k)) / 3, (1 - Math.floor(i / 3) + uv.getY(k)) / 2);
    const mesh = stage.add(plate, ink, { parent: die, casts: false, order: 2 });
    mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...face));
    mesh.position.set(...face).multiplyScalar(size / 2 + 0.002);
  });
  stage.world.add(die);
  const half = size / 2;
  const matrix = new THREE.Matrix4();
  const support = () => {
    const [, , a, , , , b, , , , c] = matrix.makeRotationFromQuaternion(die.quaternion).elements;
    const spread = Math.abs(a) + Math.abs(b) + Math.abs(c);
    return half * (1 + (spread - 1) * 0.62);
  };
  const lean = (value, angle) => new THREE.Quaternion().setFromAxisAngle(UP, angle).multiply(turnFor(value));

  return {
    die,
    size,
    put(value, [x, y, z = 0], angle = 0.2) {
      die.quaternion.copy(lean(value, angle));
      die.position.set(x, y, z + half);
      stage.stir();
    },
    async roll(value, { from, to, z = 0, high = 3.2 }) {
      const goal = lean(value, (Math.random() - 0.5) * 1.1);
      const way = new THREE.Vector3(to[0] - from[0], to[1] - from[1], 0);
      const far = Math.max(0.01, way.length());
      const axis = new THREE.Vector3(-way.y, way.x, (Math.random() - 0.5) * far * 0.5).normalize();
      const turns = Math.PI * (3.4 + Math.random() * 1.2);
      const spin = new THREE.Quaternion();
      const hops = [[0, 0.34, high], [0.34, 0.6, high * 0.42], [0.6, 0.79, high * 0.17], [0.79, 0.9, high * 0.05]];
      let landed = 0;
      sound.play('shake');
      await stage.tween(1050, (part) => {
        const slow = 1 - (1 - part) ** 2.2;
        const left = Math.max(0, 1 - part / 0.94);
        spin.setFromAxisAngle(axis, -turns * left ** 1.5);
        die.quaternion.copy(spin).multiply(goal);
        const hop = hops.findIndex(([start, end]) => part >= start && part < end);
        let up = 0;
        if (hop >= 0) {
          const [start, end, top] = hops[hop];
          const along = (part - start) / (end - start);
          up = hop ? 4 * top * along * (1 - along) : top * (1 - along ** 2);
          if (hop > landed) {
            landed = hop;
            sound.play('die', 1 / hop);
          }
        }
        die.position.set(from[0] + (to[0] - from[0]) * slow, from[1] + (to[1] - from[1]) * slow, z + up + support());
      }, { ease: (part) => part });
      die.quaternion.copy(goal);
      die.position.set(to[0], to[1], z + half);
      stage.stir();
    },
  };
}

export const throwDie = () => {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return (value % 6) + 1;
};
