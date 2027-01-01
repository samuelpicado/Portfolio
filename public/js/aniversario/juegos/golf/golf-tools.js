import { drum, HALF, hoop, orb, pale, spun, tint, tubeOf, web } from '../base/model-parts.js';
import { BRASS, brass, heartOf, shiny } from '../base/model-trinkets.js';
import { drawHeart, TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { clamp, smooth } from '../base/model-kit.js';
import { BALL, CUP, DEPTH } from './golf-ground.js';

export const HUES = {
  rose: { ball: '#ee4250', mark: '#fff8f0', grip: '#b81f33' },
  chrome: { ball: '#fbfaff', mark: '#d43a47', grip: '#5b4a78' },
  gold: { ball: '#f26e57', mark: '#fef9f5', grip: '#b82532' },
};
const [turnBy, axis] = [new THREE.Quaternion(), new THREE.Vector3()];

function dimples(size, draw) {
  const rows = 15;
  for (let row = 0; row <= rows; row += 1) {
    const lat = (row / rows) * Math.PI;
    const around = Math.max(1, Math.round(Math.sin(lat) * 30));
    for (let i = 0; i < around; i += 1) draw((((i + (row % 2) * 0.5) / around) * size * 2) % (size * 2), (row / rows) * size, size * 0.024, 1 / Math.max(0.12, Math.sin(lat)));
  }
}
function paintBall({ ball, mark }) {
  return blank(1024, 512, (brush) => {
    brush.fillStyle = ball;
    brush.fillRect(0, 0, 1024, 512);
    dimples(512, (x, y, r, wide) => {
      [0, -1024, 1024].forEach((shift) => {
        brush.fillStyle = 'rgba(30, 50, 60, .13)';
        brush.beginPath();
        brush.ellipse(x + shift, y, r * Math.min(wide, 8), r, 0, 0, TAU);
        brush.fill();
      });
    });
    [256, 768].forEach((x) => {
      drawHeart(brush, x, 262, 190, mark);
      brush.fillStyle = mark;
      brush.fillRect(x + 142, 248, 228, 17);
    });
    brush.fillRect(0, 248, 114, 17);
  });
}
const paintDents = () => blank(1024, 512, (brush) => {
  brush.fillStyle = '#ffffff';
  brush.fillRect(0, 0, 1024, 512);
  dimples(512, (x, y, r, wide) => {
    [0, -1024, 1024].forEach((shift) => {
      brush.save();
      brush.translate(x + shift, y);
      brush.scale(Math.min(wide, 8), 1);
      const dent = brush.createRadialGradient(0, 0, 0, 0, 0, r);
      dent.addColorStop(0, '#5a5a5a');
      dent.addColorStop(0.75, '#a8a8a8');
      dent.addColorStop(1, 'rgba(255, 255, 255, 0)');
      brush.fillStyle = dent;
      brush.fillRect(-r, -r, r * 2, r * 2);
      brush.restore();
    });
  });
});

export function createBall(stage, parent, coat) {
  const root = new THREE.Group();
  parent.add(root);
  const { envMap } = stage.coats.gold;
  const skin = stage.keep(stage.kit.shiny({
    map: stage.painting(`golf ball ${coat}`, () => paintBall(HUES[coat])), bumpMap: stage.painting('golf dents', paintDents), bumpScale: 1.6, color: '#ffffff', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.16, envMap, envMapIntensity: 0.34,
  }));
  const mesh = stage.add(new THREE.SphereGeometry(BALL, 40, 28), skin, { parent: root });
  mesh.quaternion.setFromEuler(new THREE.Euler(0.5, 0.35, -HALF));
  root.visible = false;
  return {
    root,
    mesh,
    set(x, y, z) { root.position.set(x, y, z); },
    roll(dx, dy) {
      const away = Math.hypot(dx, dy);
      if (away < 1e-6) return;
      mesh.quaternion.premultiply(turnBy.setFromAxisAngle(axis.set(-dy / away, dx / away, 0), away / BALL));
    },
  };
}

export function createPutter(kit, parent, coat) {
  const hinge = kit.group(parent);
  const { grip } = HUES[coat];
  kit.part(hinge, (put) => {
    const metal = { bin: 'metal', grain: 'brushed' };
    put(web('golf head', [30, 10], (u, v) => {
      const angle = u * TAU;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const [reach, z] = [[0, 0], [0.94, 0], [1, 0.06], [1, 0.5], [0.98, 0.8], [0.9, 0.96], [0.8, 1], [0.6, 1], [0.3, 1], [0.1, 1], [0, 1]][Math.round(v * 10)];
      const square = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2;
      const back = c < 0 ? 1 - 0.16 * Math.abs(s) ** 3 : 1;
      return [c * square * reach * 0.052 * back, s * square * reach * 0.13, z * 0.074];
    }, { isRound: true }), '#f1eef6', [-0.052, 0, 0.004], metal);
    put(web('golf face', [2, 2], (u, v) => [0.0012, (u - 0.5) * 0.2, 0.014 + v * 0.05]), grip, [0, 0, 0.004], { turn: [0, 0, 0] });
    put(tubeOf([[-0.05, -0.09, 0.079], [-0.05, 0.09, 0.079]], 0.004, { sides: 5, steps: 2 }), '#ffffff', [0, 0, 0]);
    put(tubeOf([[-0.05, 0, 0.074], [-0.05, 0.012, 0.11], [-0.06, 0.05, 0.17]], 0.013, { sides: 9, steps: 7 }), '#d8d3e2', [0, 0, 0], metal);
    const top = [-0.24, 0.66, 1.12];
    const at = (part) => [-0.06, 0.05, 0.17].map((value, k) => value + (top[k] - value) * part);
    put(tubeOf([at(0), at(0.5), at(1)], (part) => 0.0105 + part * 0.003, { sides: 10, steps: 3 }), '#efecf4', [0, 0, 0], metal);
    put(tubeOf([at(0.66), at(0.8), at(1), at(1.06)], (part) => 0.021 + part * 0.006, { sides: 12, steps: 7 }), grip, [0, 0, 0], { grain: 'hide' });
    [0.7, 0.76, 0.82, 0.88, 0.94].forEach((part) => put(orb(0.028, 14), pale(grip, 0.24), at(part + 0.02), { size: [1, 1, 0.24], turn: [-0.5, -0.18, 0] }));
    put(orb(0.03, 14), BRASS, at(1.075), brass);
  });
  hinge.visible = false;
  return hinge;
}

const TAIL = 20;
export function createTrail(stage, parent, coat) {
  const sheet = new THREE.BufferGeometry();
  const [spots, tones] = [new Float32Array(TAIL * 6), new Float32Array(TAIL * 8)];
  const [place, tone] = [new THREE.BufferAttribute(spots, 3), new THREE.BufferAttribute(tones, 4)];
  sheet.setAttribute('position', place);
  sheet.setAttribute('color', tone);
  sheet.setIndex(Array.from({ length: TAIL - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const mesh = new THREE.Mesh(sheet, stage.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  const color = new THREE.Color(HUES[coat].ball).lerp(new THREE.Color('#ffffff'), 0.62);
  let past = [];
  return {
    clear() {
      past = [];
      mesh.visible = false;
    },
    step(passed, spot) {
      past.forEach((one) => { one.age += passed; });
      past = past.filter(({ age }) => age < 0.34);
      const last = past.at(-1);
      if (spot && (!last || Math.hypot(spot[0] - last.x, spot[1] - last.y) > 0.03)) {
        past.push({ x: spot[0], y: spot[1], z: spot[2], age: 0 });
        if (past.length > TAIL - 1) past.shift();
      }
      const line = spot ? [...past, { x: spot[0], y: spot[1], z: spot[2], age: 0 }] : past;
      mesh.visible = line.length > 2;
      if (!mesh.visible) return;
      for (let i = 0; i < TAIL; i += 1) {
        const own = line[Math.min(i, line.length - 1)];
        const [from, to] = [line[clamp(i - 1, 0, line.length - 2)], line[clamp(i + 1, 1, line.length - 1)]];
        const [dx, dy] = [to.x - from.x, to.y - from.y];
        const long = Math.hypot(dx, dy) || 1;
        const part = Math.min(i, line.length - 1) / (line.length - 1);
        const wide = BALL * (0.12 + 0.7 * part);
        spots.set([own.x - (dy / long) * wide, own.y + (dx / long) * wide, own.z, own.x + (dy / long) * wide, own.y - (dx / long) * wide, own.z], i * 6);
        const force = 0.5 * part ** 1.6 * (1 - own.age / 0.34);
        tones.set([color.r, color.g, color.b, force, color.r, color.g, color.b, force], i * 8);
      }
      place.needsUpdate = true;
      tone.needsUpdate = true;
    },
  };
}

const DOTS = 44;
export function createGuide(stage, parent) {
  const sheet = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.029, 20), sheet, DOTS);
  dots.frustumCulled = false;
  dots.renderOrder = 6;
  const shade = new THREE.InstancedMesh(new THREE.CircleGeometry(0.039, 20), stage.keep(new THREE.MeshBasicMaterial({ color: '#2a3a18', transparent: true, opacity: 0.34, depthWrite: false })), DOTS);
  shade.frustumCulled = false;
  shade.renderOrder = 5;
  const many = 56;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.187, many, 1, HALF, TAU), stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  const base = new THREE.Mesh(new THREE.RingGeometry(0.143, 0.194, 56), stage.keep(new THREE.MeshBasicMaterial({ color: '#23331a', transparent: true, opacity: 0.36, depthWrite: false })));
  [shade, dots, base, ring].forEach((mesh) => {
    mesh.visible = false;
    parent.add(mesh);
  });
  [ring.renderOrder, base.renderOrder] = [6, 5];
  ring.scale.x = -1;
  const place = new THREE.Object3D();
  const [weak, middle, strong, now] = ['#c8f06a', '#ffd23f', '#f1644b', '#ffffff'].map((color) => new THREE.Color(color));
  return {
    colorOf(power) {
      if (power < 0.5) return now.copy(weak).lerp(middle, power * 2);
      return now.copy(middle).lerp(strong, power * 2 - 1);
    },
    show(spots, power, [x, y, z]) {
      const color = this.colorOf(power);
      sheet.color.copy(color).lerp(new THREE.Color('#ffffff'), 0.42);
      ring.material.color.copy(color);
      ring.geometry.setDrawRange(0, Math.max(1, Math.round(power * many)) * 6);
      const isOn = spots.length > 0;
      [shade, dots, base, ring].forEach((mesh) => { mesh.visible = isOn; });
      base.position.set(x, y, z + 0.007);
      ring.position.set(x, y, z + 0.0085);
      const count = Math.min(DOTS, spots.length);
      for (let i = 0; i < count; i += 1) {
        const size = 1 - (i / Math.max(8, count)) * 0.62;
        const [px, py, pz, gx = 0, gy = 0] = spots[i];
        place.position.set(px, py, pz + 0.01);
        place.rotation.set(Math.atan(gy), -Math.atan(gx), 0);
        place.scale.setScalar(size);
        place.updateMatrix();
        dots.setMatrixAt(i, place.matrix);
        place.position.z -= 0.0015;
        place.updateMatrix();
        shade.setMatrixAt(i, place.matrix);
      }
      dots.count = count;
      shade.count = count;
      dots.instanceMatrix.needsUpdate = true;
      shade.instanceMatrix.needsUpdate = true;
      stage.stir();
    },
    hide() {
      [shade, dots, base, ring].forEach((mesh) => { mesh.visible = false; });
      stage.stir();
    },
  };
}

function paintFlag(number) {
  return blank(512, 340, (brush) => {
    const coat = brush.createLinearGradient(0, 0, 512, 0);
    [[0, '#db3c4a'], [0.5, '#f47f6a'], [1, '#d33542']].forEach(([stop, color]) => coat.addColorStop(stop, color));
    brush.fillStyle = coat;
    brush.fillRect(0, 0, 512, 340);
    brush.fillStyle = 'rgba(255, 255, 255, .9)';
    brush.fillRect(0, 22, 512, 9);
    brush.fillRect(0, 309, 512, 9);
    drawHeart(brush, 176, 172, 214, '#fefaf7');
    brush.fillStyle = '#cc3441';
    brush.font = '700 128px Bricolage, sans-serif';
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillText(number, 176, 164);
  });
}
export function createFlag(kit, parent, [x, y, z], number) {
  const { stage } = kit;
  const root = kit.group(parent, { at: [x, y, z] });
  const tall = 1.02;
  kit.part(root, (put) => {
    put(drum(0.0125, 0.0105, tall, 12, 0.002), '#fbf7f2', [0, 0, tall / 2 - DEPTH], shiny);
    [0.08, 0.3].forEach((at) => put(drum(0.0135, 0.0135, 0.075, 12, 0.002), '#da3a47', [0, 0, at], shiny));
    put(orb(0.024, 12), BRASS, [0, 0, tall - DEPTH + 0.012], brass);
  });
  const [wide, high, across] = [0.4, 0.25, 14];
  const cloth = new THREE.PlaneGeometry(wide, high, across, 5);
  const map = stage.picture(paintFlag(number));
  const sheet = stage.add(cloth, stage.keep(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide })), { parent: root, at: [0, 0, 0] });
  const { position } = cloth.attributes;
  const home = Float32Array.from(position.array);
  const base = tall - DEPTH - high / 2 - 0.02;
  let lift = 0;
  let goal = 0;
  return {
    root,
    raise(isUp) { goal = isUp ? 1 : 0; },
    get isMoving() { return Math.abs(lift - goal) > 0.002; },
    set(isUp) { lift = goal = isUp ? 1 : 0; },
    step(passed, time) {
      lift += (goal - lift) * Math.min(1, passed * 7);
      root.position.z = z + smooth(clamp(lift)) * 0.62;
      for (let i = 0; i < position.count; i += 1) {
        const part = home[i * 3] / wide + 0.5;
        const wave = Math.sin(part * 5.4 - time * 4.6) * 0.045 * part;
        position.setXYZ(i, 0.011 + part * wide * (1 - 0.05 * part), wave - part * 0.03, base + home[i * 3 + 1] * (1 - part * 0.12) - part * part * 0.045 + Math.sin(part * 4 - time * 3.7) * 0.012 * part);
      }
      position.needsUpdate = true;
      cloth.computeVertexNormals();
    },
    sheet,
  };
}

export function createCup(kit, parent, [x, y, z]) {
  kit.part(parent, (put) => {
    put(web('golf cup', [48, 6], (u, v) => {
      const angle = u * TAU;
      const [reach, high] = [[CUP + 0.014, 0.0035], [CUP + 0.004, 0.006], [CUP - 0.003, 0.003], [CUP - 0.004, -0.03], [CUP - 0.004, -DEPTH], [CUP - 0.02, -DEPTH - 0.004], [0, -DEPTH - 0.004]][Math.round(v * 6)];
      return [Math.cos(angle) * reach, Math.sin(angle) * reach, high];
    }, { isRound: true, tone: (u, v) => { const shade = [1, 1, 1, 0.8, 0.42, 0.34, 0.34][Math.round(v * 6)]; return [shade, shade, shade * 1.04]; } }), '#ffffff', [x, y, z]);
  });
}
