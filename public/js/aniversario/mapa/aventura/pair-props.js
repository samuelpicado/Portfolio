import * as THREE from '../../../../assets/librerias/three.module.min.js';
import { crafted } from './craft.js';
import { board } from '../../lobby/lobby-paint.js';
import { assemble } from '../map-land.js';
import { clamp, LEVER, mix, smooth, span, SPOOL, ZIP, zipAt } from './pair-acts.js';

const PLANKS = 13;
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const rod = (radius, height, sides = 12, top = radius) => new THREE.CylinderGeometry(top, radius, height, sides);

export function pencil(height, color, thick = 0.13) {
  const tip = thick * 2.3;
  const cut = height - tip;
  return [
    [rod(thick, cut - 0.2, 6), color, [0, 0.2 + (cut - 0.2) / 2, 0]],
    ...[0, 2, 4].map((i) => [box(thick * 0.96, cut - 0.2, 0.012), '#ffffff', [Math.sin((i * Math.PI) / 3 + Math.PI / 6) * thick * 0.868, 0.2 + (cut - 0.2) / 2, Math.cos((i * Math.PI) / 3 + Math.PI / 6) * thick * 0.868], [0, (i * Math.PI) / 3 + Math.PI / 6, 0], [0.34, 1, 1]]),
    [rod(thick * 1.03, 0.13, 18), '#e8b75d', [0, 0.17, 0]],
    [new THREE.TorusGeometry(thick * 1.04, 0.012, 5, 18), '#c98b3f', [0, 0.13, 0], [Math.PI / 2, 0, 0]],
    [new THREE.TorusGeometry(thick * 1.04, 0.012, 5, 18), '#c98b3f', [0, 0.2, 0], [Math.PI / 2, 0, 0]],
    [rod(thick * 0.98, 0.12, 18), '#ff8fb4', [0, 0.06, 0]],
    [rod(thick, tip * 0.68, 6, thick * 0.32), '#f8d9ae', [0, cut + tip * 0.34, 0]],
    [rod(thick * 0.32, tip * 0.32, 6, 0.004), color, [0, cut + tip * 0.84, 0]],
  ];
}

function paintRuler() {
  const [canvas, context] = board(1024, 256, '#ffd977');
  context.fillStyle = '#7a4a2c';
  context.font = '600 60px "Archivo", sans-serif';
  context.textAlign = 'center';
  for (let i = 0; i <= 60; i += 1) {
    const tall = i % 10 ? (i % 5 ? 42 : 62) : 86;
    context.fillRect(16 + i * 16.5, 0, 4, tall);
    if (i % 10 === 0 && i && i < 60) context.fillText(String(i / 10), 18 + i * 16.5, 150);
  }
  return canvas;
}

export function createProps(kit, plan) {
  const root = new THREE.Group();
  const ink = crafted(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const solid = (geometry, material = ink, parent = root) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const stand = (leg, p) => {
    const { x, z, turn } = plan.pathAt(leg + p);
    const own = new THREE.Group();
    own.position.set(x, plan.landAt(x), z);
    own.rotation.y = turn;
    root.add(own);
    return own;
  };

  const planks = plan.bridges.flatMap((bridge) => Array.from({ length: PLANKS }, (_, i) => {
    const along = ((i + 0.5) / PLANKS - 0.5) * 2 * bridge.half * 0.96;
    const [sin, cos] = [Math.sin(bridge.turn), Math.cos(bridge.turn)];
    const [x, z] = [bridge.x + sin * along, bridge.z + cos * along];
    const lift = plan.bridgeAt(x, z);
    const tilt = Math.atan2(plan.bridgeAt(x + sin * 0.05, z + cos * 0.05) - lift, 0.05);
    return { x, z, y: plan.landAt(x) + lift - 0.03, turn: bridge.turn, tilt, at: bridge.at + (along - 1.62) / bridge.span, soft: 0.5 / bridge.span, i, shown: -1 };
  }));
  const plank = assemble([[box(0.9, 0.05, 0.18), '#ffffff', [0, 0, 0]], [box(0.9, 0.012, 0.016), '#e9d3ba', [0, 0.02, 0.05]], [box(0.9, 0.012, 0.016), '#e9d3ba', [0, 0.02, -0.04]]]);
  const rail = assemble([-1, 1].flatMap((side) => [[box(0.045, 0.05, 0.225), '#fff3ee', [side * 0.42, 0.25, 0]]]));
  const post = assemble([-1, 1].flatMap((side) => [[box(0.05, 0.28, 0.05), '#c4306c', [side * 0.42, 0.13, 0]], [new THREE.SphereGeometry(0.038, 8, 6), '#ffd07c', [side * 0.42, 0.3, 0]]]));
  const kinds = [[plank, () => true], [rail, () => true], [post, (i) => i % 3 === 0]].map(([geometry, has]) => {
    const list = planks.filter(({ i }) => has(i));
    const mesh = new THREE.InstancedMesh(geometry, crafted(new THREE.MeshLambertMaterial({ vertexColors: true })), Math.max(1, list.length));
    mesh.count = list.length;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, list };
  });
  const [woods] = [['#8a78ea', '#cfc4ff']].map((list) => list.map((color) => new THREE.Color(color)));
  planks.forEach((own, i) => kinds[0].mesh.setColorAt(i, woods[own.i % 2]));

  const ruler = plan.acts.includes('launch') && new THREE.MeshLambertMaterial({ map: kit.toTexture(paintRuler()) });
  const levers = plan.acts.flatMap((act, leg) => {
    if (act !== 'launch') return [];
    const own = stand(leg, LEVER.at);
    solid(assemble([
      [box(0.5, 0.2, 0.3), '#ffffff', [0, 0.1, 0]],
      [box(0.52, 0.12, 0.32), '#5b8fe0', [0, 0.06, 0]],
      [rod(0.055, 0.54, 12), '#fff3ee', [0, 0.2, 0], [0, 0, Math.PI / 2]],
    ]), ink, own);
    const arm = new THREE.Group();
    arm.position.y = LEVER.lift + 0.05;
    own.add(arm);
    const face = box(0.42, 0.035, LEVER.half * 2);
    const { uv, normal, position } = face.attributes;
    for (let i = 0; i < uv.count; i += 1) {
      if (Math.abs(normal.getY(i)) > 0.5) uv.setXY(i, position.getZ(i) / (LEVER.half * 2) + 0.5, 0.5 - position.getX(i) / 0.42);
      else uv.setXY(i, 0.004, 0.1);
    }
    solid(face, ruler, arm);
    return [{ leg, arm }];
  });

  const wound = plan.acts.includes('spool') && (() => {
    const [canvas, context] = board(64, 256, '#35a79c');
    for (let i = 0; i < 32; i += 1) {
      context.fillStyle = i % 2 ? '#7cd3c6' : '#1f7f77';
      context.fillRect(0, i * 8, 64, 3);
    }
    return new THREE.MeshLambertMaterial({ map: kit.toTexture(canvas) });
  })();
  const spools = plan.acts.flatMap((act, leg) => {
    if (act !== 'spool') return [];
    const own = new THREE.Group();
    own.rotation.order = 'YXZ';
    const side = Math.PI / 2;
    solid(assemble([
      ...[-1, 1].flatMap((way) => [
        [rod(SPOOL.radius, 0.09, 34), '#e2a06a', [way * 0.52, 0, 0], [0, 0, side]],
        [new THREE.TorusGeometry(SPOOL.radius * 0.99, 0.018, 6, 34), '#c47f45', [way * 0.52, 0, 0], [0, side, 0]],
        [rod(0.1, 0.02, 20), '#7b4a28', [way * 0.568, 0, 0], [0, 0, side]],
        ...Array.from({ length: 5 }, (_, i) => [rod(0.045, 0.012, 14), '#fff3ee', [way * 0.568, Math.cos((i / 5) * Math.PI * 2) * 0.25, Math.sin((i / 5) * Math.PI * 2) * 0.25], [0, 0, side]]),
      ]),
    ]), ink, own);
    solid(rod(SPOOL.radius * 0.95, 0.96, 34).rotateZ(side), wound, own);
    root.add(own);
    return [{ leg, root: own, shown: -1 }];
  });

  const wire = new THREE.MeshLambertMaterial({ color: '#d5156c' });
  plan.acts.forEach((act, leg) => {
    if (act !== 'zip') return;
    const [start, end] = [stand(leg, ZIP.from), stand(leg, ZIP.to)];
    const lift = 0.05;
    solid(assemble(pencil(ZIP.high + 0.5, '#e8357f', 0.12)), ink, start);
    solid(assemble(pencil(ZIP.low + 0.5, '#4d9fd8', 0.12)), ink, end);
    [[start, ZIP.high], [end, ZIP.low]].forEach(([own, high]) => {
      solid(assemble([0, 1, 2].map((i) => [new THREE.TorusGeometry(0.128, 0.022, 6, 20), '#a60c50', [0, high - 0.045 + i * 0.045 + lift, 0], [Math.PI / 2, 0, 0]])), ink, own);
    });
    const line = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return new THREE.Vector3(mix(start.position.x, end.position.x, t), mix(start.position.y, end.position.y, t) + zipAt(t) + lift, mix(start.position.z, end.position.z, t));
    }));
    solid(new THREE.TubeGeometry(line, 40, 0.017, 6), wire);
  });

  const ring = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: plan.ponds.length ? 4 : 0 }, () => {
    const mesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    root.add(mesh);
    return mesh;
  });

  const place = new THREE.Object3D();
  place.rotation.order = 'YXZ';
  let isFirst = true;
  const noises = [];
  return {
    root,
    noises: () => noises.splice(0),
    move({ progress, whole, tilt, act, leg, p, time }) {
      let moved = isFirst;
      planks.forEach((own) => {
        const shown = Math.max(smooth(clamp((progress - own.at) / own.soft)), whole);
        own.isNew = shown !== own.shown;
        if (own.shown >= 0 && !whole && (shown > 0.6) !== (own.shown > 0.6)) noises.push({ kind: 'plank', i: own.i, x: own.x, y: own.y, z: own.z });
        own.shown = shown;
      });
      kinds.forEach(({ mesh, list }, kind) => {
        let changed = false;
        list.forEach((own, i) => {
          if (!own.isNew && !isFirst) return;
          const { x, y, z, turn, tilt: slope, shown } = own;
          const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
          const back = (1 - shown) * 0.3;
          place.position.set(x - sin * back, y + Math.sin(shown * Math.PI) * 0.24, z - cos * back);
          place.rotation.set(-slope - (1 - shown) * 2.6, turn, 0);
          place.scale.set(Math.max(0.0001, shown ** 0.5), Math.max(0.0001, kind ? shown ** 2 : shown), Math.max(0.0001, shown));
          place.updateMatrix();
          mesh.setMatrixAt(i, place.matrix);
          changed = true;
        });
        if (changed) mesh.instanceMatrix.needsUpdate = true;
        moved ||= changed;
      });
      levers.forEach((own) => {
        const goal = own.leg === leg && act === 'launch' ? tilt : Number(progress > own.leg + LEVER.hit);
        own.arm.rotation.x = mix(0.23, -0.23, goal);
      });
      spools.forEach((own) => {
        const at = clamp(progress - own.leg, SPOOL.from, SPOOL.to) - smooth(clamp((progress - own.leg - 0.8) / 0.2)) * 0.36;
        if (at === own.shown) return;
        own.shown = at;
        const here = plan.pathAt(own.leg + at);
        own.root.position.set(here.x, plan.landAt(here.x) + SPOOL.radius, here.z);
        own.root.rotation.set(((at - SPOOL.from) * plan.long(own.leg)) / SPOOL.radius, here.turn, 0);
        moved = true;
      });
      rings.forEach((mesh, i) => {
        const t = (time * 0.55 + i / rings.length) % 1;
        const level = act === 'boat' ? smooth(span(p, 0.26, 0.32)) * (1 - smooth(span(p, 0.74, 0.8))) : 0;
        mesh.visible = level > 0;
        if (!level) return;
        const here = plan.pathAt(leg + p);
        mesh.position.set(here.x - Math.sin(here.turn) * t * 0.5, plan.landAt(here.x) + 0.012, here.z - Math.cos(here.turn) * t * 0.5);
        mesh.scale.setScalar(0.42 + t * 0.62);
        mesh.material.opacity = level * (1 - t) * 0.7;
      });
      isFirst = false;
      return moved;
    },
  };
}
