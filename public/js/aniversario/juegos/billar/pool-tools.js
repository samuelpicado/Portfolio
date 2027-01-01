import { drum, HALF, orb, pale, spun, tint } from '../base/model-parts.js';
import { BRASS, brass, heartOf, shiny } from '../base/model-trinkets.js';
import { drawHeart, TAU, THREE } from '../base/table-set.js';
import { blank } from '../base/table-stage.js';
import { BALL } from './pool-bed.js';

export const HUES = ['#fffaf2', '#ffc21f', '#1f5fe0', '#e3262f', '#6d2bb0', '#ff7d16', '#0f9b58', '#8c1436', '#17121c'];
export const hueOf = (ball) => HUES[ball > 8 ? ball - 8 : ball];
const IVORY = '#fffaf0';
const GRIPS = { rose: '#e0147f', chrome: '#56487a', gold: '#d99a22' };
const [WIDTH, HEIGHT] = [768, 384];

function paintBall(ball) {
  return blank(WIDTH, HEIGHT, (brush) => {
    const hue = hueOf(ball);
    const isStriped = ball > 8;
    brush.fillStyle = isStriped || !ball ? IVORY : hue;
    brush.fillRect(0, 0, WIDTH, HEIGHT);
    if (!ball) {
      [0, 1, 2, 3, 4].forEach((i) => drawHeart(brush, i * 192, 196, 62, '#ff2f8c'));
      [40, 344].forEach((y) => {
        brush.fillStyle = '#ff3f97';
        brush.fillRect(0, y > 192 ? HEIGHT - 9 : 0, WIDTH, 9);
      });
      return;
    }
    if (isStriped) {
      brush.fillStyle = hue;
      brush.fillRect(0, HEIGHT * 0.262, WIDTH, HEIGHT * 0.476);
    }
    [WIDTH * 0.25, WIDTH * 0.75].forEach((x) => {
      brush.fillStyle = IVORY;
      brush.beginPath();
      brush.arc(x, HEIGHT / 2, 57, 0, TAU);
      brush.fill();
      brush.fillStyle = '#1c1420';
      brush.font = `${ball > 9 ? 72 : 84}px "Archivo Black", sans-serif`;
      brush.textAlign = 'center';
      brush.textBaseline = 'middle';
      brush.save();
      brush.translate(x, HEIGHT / 2 + 5);
      if (ball > 9) brush.scale(0.86, 1);
      brush.fillText(ball, 0, 0);
      brush.restore();
      if (ball === 6 || ball === 9) brush.fillRect(x - 20, HEIGHT / 2 + 36, 40, 7);
    });
  });
}

const paintShade = () => blank(128, 128, (brush) => {
  const coat = brush.createRadialGradient(64, 64, 8, 64, 64, 64);
  [[0, 0.72], [0.42, 0.6], [0.66, 0.24], [1, 0]].forEach(([stop, alpha]) => coat.addColorStop(stop, `rgba(44, 6, 32, ${alpha})`));
  brush.fillStyle = coat;
  brush.fillRect(0, 0, 128, 128);
});
const [turnBy, axis] = [new THREE.Quaternion(), new THREE.Vector3()];
export function createBalls(stage, parent, turn = 0) {
  const geometry = new THREE.SphereGeometry(BALL, 56, 40);
  const { envMap } = stage.coats.rose;
  const jobs = [];
  const shade = stage.keep(new THREE.MeshBasicMaterial({ map: stage.painting('pool shade', paintShade), transparent: true, depthWrite: false }));
  const spot = new THREE.PlaneGeometry(BALL * 2.7, BALL * 2.7);
  const balls = Array.from({ length: 16 }, (_, i) => {
    const root = new THREE.Group();
    root.visible = false;
    parent.add(root);
    const some = {
      root,
      set(x, y, z = BALL) {
        root.position.set(x, y, z);
        if (!some.shade) return;
        some.shade.position.z = 0.003 - z;
        some.shade.visible = z > BALL * 0.98;
      },
      face() { some.mesh?.quaternion.setFromEuler(new THREE.Euler(((i * 0.37) % 0.7) - 0.35, ((i * 0.53) % 0.8) - 0.4, turn + ((i * 0.61) % 1) - 0.5, 'ZXY')); },
      spin(wx, wy, wz, time) {
        const pace = Math.hypot(wx, wy, wz);
        if (pace > 1e-4) some.mesh.quaternion.premultiply(turnBy.setFromAxisAngle(axis.set(wx / pace, wy / pace, wz / pace), pace * time));
      },
    };
    jobs.push(() => {
      const skin = stage.keep(stage.kit.shiny({
        map: stage.painting(`pool ball ${i}`, () => paintBall(i)), color: '#ffffff', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMap, envMapIntensity: i === 8 ? 0.62 : 0.42, specularIntensity: 0.7,
      }));
      some.mesh = stage.add(geometry, skin, { parent: root });
      some.shade = stage.add(spot, shade, { parent: root, at: [-0.008, -0.022, 0.003 - BALL], casts: false, gets: false, order: 2 });
      some.face();
    });
    return some;
  });
  return { balls, jobs };
}

const LONG = 5;
export function createCue(kit, parent, coat) {
  const root = kit.group(parent);
  const lean = kit.group(root, { turn: [0, -HALF + 0.03, 0] });
  const grip = GRIPS[coat];
  kit.part(lean, (put) => {
    const at = (part) => 0.0215 + part * 0.0285;
    const piece = (name, from, to, color, options, swell = 0) => put(spun(`cue ${name} ${coat}`, [[at(from / LONG) + swell, 0], [at(to / LONG) + swell, to - from]], 26, 0.002), color, [0, 0, from], options);
    put(spun('cue tip', [[0, 0], [0.012, 0.002], [0.019, 0.009], [0.0212, 0.03], [0.0212, 0.045]], 24, 0.001), '#3a74c8', [0, 0, 0]);
    piece('ferrule', 0.045, 0.15, '#fffaf2', shiny);
    piece('shaft', 0.15, 2.62, '#f3d3a0', shiny);
    piece('ring a', 2.62, 2.67, BRASS, brass, 0.003);
    piece('joint', 2.67, 2.73, '#fff3ea', shiny, 0.002);
    piece('ring b', 2.73, 2.77, BRASS, brass, 0.003);
    piece('fore', 2.77, 3.5, tint(grip, 0.34, '#2a0620'), shiny);
    [0, 1, 2, 3].forEach((i) => {
      const turn = (i / 4) * TAU + HALF / 2;
      const away = at(3.1 / LONG) + 0.0005;
      put(heartOf(0.052, 0.006, 0.002), i % 2 ? '#fff3ea' : BRASS, [Math.cos(turn) * away, Math.sin(turn) * away, 3.32], { turn: [HALF, turn + HALF, 0, 'YXZ'], ...(i % 2 ? shiny : brass) });
    });
    piece('ring c', 3.5, 3.54, BRASS, brass, 0.004);
    piece('wrap', 3.54, 4.42, pale(grip, 0.06), { grain: 'hide' }, 0.002);
    for (let i = 0; i < 21; i += 1) piece(`cord ${i}`, 3.56 + i * 0.0408, 3.568 + i * 0.0408, tint(grip, 0.3), {}, 0.0035);
    piece('ring d', 4.42, 4.46, BRASS, brass, 0.004);
    piece('butt', 4.46, 4.84, tint(grip, 0.34, '#2a0620'), shiny);
    piece('ring e', 4.84, 4.88, BRASS, brass, 0.003);
    put(drum(at(1), at(1) * 0.86, 0.12, 24, 0.012), '#2a1428', [0, 0, 4.94]);
  });
  root.visible = false;
  return {
    root,
    set(x, y, dx, dy, away, high = 0) {
      root.position.set(x - dx * away, y - dy * away, 0.245 + high);
      root.rotation.z = Math.atan2(dy, dx);
    },
  };
}

const paintClink = () => blank(128, 128, (brush) => {
  const coat = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 1], [0.16, 0.9], [0.34, 0.34], [1, 0]].forEach(([stop, alpha]) => coat.addColorStop(stop, `rgba(255, 255, 255, ${alpha})`));
  brush.fillStyle = coat;
  brush.fillRect(0, 0, 128, 128);
  brush.fillStyle = 'rgba(255, 255, 255, .9)';
  [0, 1, 2, 3].forEach((i) => {
    brush.save();
    brush.translate(64, 64);
    brush.rotate((i * Math.PI) / 2 + 0.4);
    brush.beginPath();
    brush.moveTo(0, -5);
    brush.lineTo(60, 0);
    brush.lineTo(0, 5);
    brush.fill();
    brush.restore();
  });
});
export function createClinks(stage, parent) {
  const map = stage.painting('pool clink', paintClink);
  const plane = new THREE.PlaneGeometry(1, 1);
  const flashes = Array.from({ length: 7 }, () => {
    const flash = new THREE.Mesh(plane, stage.keep(new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false })));
    flash.visible = false;
    flash.renderOrder = 8;
    parent.add(flash);
    return flash;
  });
  let next = 0;
  return {
    ready(isOn) { flashes[0].visible = isOn; },
    flash(x, y, force) {
      const flash = flashes[next % flashes.length];
      next += 1;
      flash.position.set(x, y, BALL * 2.1);
      flash.rotation.z = next * 1.3;
      const wide = BALL * (1.5 + force * 3.4);
      stage.tween(110 + force * 130, (part) => {
        flash.visible = part < 1;
        flash.scale.setScalar(wide * (0.5 + 0.5 * part));
        flash.material.opacity = (0.45 + 0.5 * force) * (1 - part);
      }, { ease: (part) => part });
    },
  };
}

const paintLine = () => blank(64, 16, (brush) => {
  const coat = brush.createLinearGradient(0, 0, 0, 16);
  [[0, 0], [0.24, 1], [0.76, 1], [1, 0]].forEach(([stop, alpha]) => coat.addColorStop(stop, `rgba(255, 255, 255, ${alpha})`));
  brush.fillStyle = coat;
  brush.fillRect(0, 0, 64, 16);
});
export function createSight(stage, parent) {
  const map = stage.picture(paintLine());
  const plane = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0);
  const sheetOf = (options) => stage.keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...options }));
  const lines = ['way', 'shove', 'after', 'rebound'].map((name) => {
    const mesh = new THREE.Mesh(plane, sheetOf({ map, opacity: name === 'way' ? 0.95 : 0.9 }));
    mesh.renderOrder = 6;
    parent.add(mesh);
    return mesh;
  });
  const ringSheet = sheetOf({ color: '#ffffff' });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.89, 1, 56), ringSheet);
  const veil = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), sheetOf({ color: '#ffffff', opacity: 0.16 }));
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.13), ringSheet);
  bar.rotation.z = Math.PI / 4;
  const mouth = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 56), sheetOf({ color: '#ffe06a' }));
  const all = [...lines, ring, veil, bar, mouth];
  [ring, veil, bar, mouth].forEach((mesh) => {
    mesh.renderOrder = 7;
    parent.add(mesh);
  });
  all.forEach((mesh) => { mesh.visible = false; });
  const high = BALL * 1.02;
  const lay = (mesh, from, to, wide, color = '#ffffff') => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dy);
    mesh.visible = long > 0.004;
    mesh.position.set(from[0], from[1], high);
    mesh.rotation.z = Math.atan2(dy, dx);
    mesh.scale.set(Math.max(0.001, long), wide, 1);
    mesh.material.color.set(color);
  };
  return {
    show({ way, shove, after, rebound, ghost, isWrong }) {
      const wide = Math.max(0.017, 2.6 / stage.perUnit(0, 0));
      [[way], [shove], [after], [rebound]].forEach(([some], i) => {
        if (some) lay(lines[i], some[0], some[1], i ? wide * 0.92 : wide, isWrong ? '#ffd0d6' : i === 1 ? '#fff2a8' : '#ffffff');
        else lines[i].visible = false;
      });
      [ring, veil].forEach((mesh) => {
        mesh.visible = Boolean(ghost);
        if (ghost) mesh.position.set(ghost[0], ghost[1], high + 0.002);
        mesh.scale.setScalar(BALL);
      });
      bar.visible = Boolean(ghost && isWrong);
      if (ghost) bar.position.set(ghost[0], ghost[1], high + 0.003);
      bar.scale.setScalar(BALL);
      ringSheet.color.set(isWrong ? '#ff2f4f' : '#ffffff');
      stage.stir();
    },
    aim(spot, r = 0.24) {
      mouth.visible = Boolean(spot);
      if (spot) mouth.position.set(spot[0], spot[1], 0.235);
      mouth.scale.setScalar(r);
      stage.stir();
    },
    hide() {
      all.forEach((mesh) => { mesh.visible = false; });
      stage.stir();
    },
  };
}
