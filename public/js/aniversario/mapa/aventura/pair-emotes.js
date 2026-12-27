import * as THREE from '../../../../assets/librerias/three.module.min.js';

const SIDE = 160;
const DRAW = {
  heart(context) {
    context.fillStyle = '#ff3f94';
    context.beginPath();
    context.moveTo(80, 120);
    context.bezierCurveTo(22, 82, 34, 36, 62, 40);
    context.quadraticCurveTo(76, 42, 80, 58);
    context.quadraticCurveTo(84, 42, 98, 40);
    context.bezierCurveTo(126, 36, 138, 82, 80, 120);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, .8)';
    context.beginPath();
    context.ellipse(58, 58, 7, 11, 0.6, 0, Math.PI * 2);
    context.fill();
  },
  note(context) {
    context.strokeStyle = '#7a5ce0';
    context.fillStyle = '#7a5ce0';
    context.lineWidth = 11;
    context.beginPath();
    context.moveTo(62, 112);
    context.lineTo(62, 50);
    context.lineTo(112, 38);
    context.lineTo(112, 100);
    context.stroke();
    [[50, 113], [100, 101]].forEach(([x, y]) => {
      context.beginPath();
      context.ellipse(x, y, 18, 13, -0.35, 0, Math.PI * 2);
      context.fill();
    });
  },
  star(context) {
    context.fillStyle = '#ffb52e';
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const [turn, reach] = [(i / 10) * Math.PI * 2 - Math.PI / 2, i % 2 ? 22 : 47];
      context.lineTo(80 + Math.cos(turn) * reach, 82 + Math.sin(turn) * reach);
    }
    context.closePath();
    context.fill();
  },
  wow(context) {
    context.fillStyle = '#ff5a3c';
    [[60, -0.16], [98, 0.12]].forEach(([x, lean]) => {
      context.save();
      context.translate(x, 74);
      context.rotate(lean);
      context.beginPath();
      context.roundRect(-9, -40, 18, 54, 9);
      context.fill();
      context.beginPath();
      context.arc(0, 32, 10, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
  },
  ask(context) {
    context.strokeStyle = '#1f8f86';
    context.fillStyle = '#1f8f86';
    context.lineWidth = 14;
    context.beginPath();
    context.arc(80, 60, 21, Math.PI * 1.02, Math.PI * 0.42);
    context.quadraticCurveTo(80, 88, 80, 98);
    context.stroke();
    context.beginPath();
    context.arc(80, 122, 9, 0, Math.PI * 2);
    context.fill();
  },
  dizzy(context) {
    context.strokeStyle = '#8a5ce0';
    context.lineWidth = 9;
    context.beginPath();
    for (let i = 0; i <= 80; i += 1) context.lineTo(80 + Math.cos(i * 0.2) * i * 0.56, 82 + Math.sin(i * 0.2) * i * 0.5);
    context.stroke();
  },
  sleep(context) {
    context.strokeStyle = '#4d7fd8';
    [[44, 100, 24, 8], [76, 72, 32, 10], [110, 42, 18, 7]].forEach(([x, y, size, wide]) => {
      context.lineWidth = wide;
      context.beginPath();
      context.moveTo(x - size / 2, y - size / 2);
      context.lineTo(x + size / 2, y - size / 2);
      context.lineTo(x - size / 2, y + size / 2);
      context.lineTo(x + size / 2, y + size / 2);
      context.stroke();
    });
  },
};

function paint(name) {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext('2d');
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.fillStyle = 'rgba(98, 40, 84, .22)';
  context.beginPath();
  context.arc(82, 84, 72, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#fffaf5';
  context.beginPath();
  context.arc(80, 78, 70, 0, Math.PI * 2);
  context.moveTo(62, 138);
  context.lineTo(80, 159);
  context.lineTo(98, 138);
  context.fill();
  DRAW[name](context);
  return canvas;
}

export function createEmotes(kit, size) {
  const root = new THREE.Group();
  const maps = Object.fromEntries(Object.keys(DRAW).map((name) => [name, kit.toTexture(paint(name))]));
  const signs = [0, 1].map(() => {
    const material = new THREE.MeshBasicMaterial({ map: maps.heart, transparent: true, depthWrite: false, fog: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42).translate(0, 0.21, 0), material);
    mesh.renderOrder = 26;
    mesh.visible = false;
    root.add(mesh);
    return { mesh, up: 0, speed: 0, name: undefined };
  });
  signs[0].mesh.material.userData.extra = Object.values(maps);
  return {
    root,
    move({ poses, moods, time, seconds, level }) {
      signs.forEach((sign, i) => {
        const wanted = moods[i].emote;
        if (wanted && (sign.up < 0.06 || !sign.name)) sign.name = wanted;
        const goal = wanted && wanted === sign.name ? level : 0;
        const steps = Math.max(1, Math.ceil(seconds / 0.017));
        for (let step = 0; step < steps; step += 1) {
          sign.speed += ((goal - sign.up) * 190 - sign.speed * 15) * (seconds / steps);
          sign.up += sign.speed * (seconds / steps);
        }
        sign.mesh.visible = sign.up > 0.03 && Boolean(sign.name);
        if (!sign.mesh.visible) return;
        sign.mesh.material.map = maps[sign.name];
        const { x, y, z, leap = 0 } = poses[i];
        sign.mesh.position.set(x + (i ? 0.3 : -0.3) * size, y + leap + 1.02 * size + Math.sin(time * 3 + i) * 0.02, z + 0.12);
        sign.mesh.rotation.z = Math.sin(time * 4.2 + i) * 0.07;
        sign.mesh.scale.setScalar(sign.up * size);
      });
    },
  };
}
