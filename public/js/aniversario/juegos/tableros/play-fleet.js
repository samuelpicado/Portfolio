import { badge, createYard, PERCHES, shipPieces } from './fleet-ships.js';
import {
  begin, cellsOf, choose, fire, FLEET, isFree, NAMES, nameOf, open, scatterFleet, shipAt, SIDE, sunkOf,
} from './rules-fleet.js';
import {
  heartPieces, joined, lathe, rounded, scatter, THREE, tray, trayPieces,
} from '../base/table-set.js';
import { FINE } from '../../comun/sharpness.js';
import { blank } from '../base/table-stage.js';

const WEB = 2;
const DETAIL = Math.round(FINE / 1.5);
const RIM = 0.72;
const FULL = SIDE + RIM * 2;
const SMALL = 0.66;
const ARTICLE = ['el portaaviones', 'el acorazado', 'el crucero', 'el submarino', 'la lancha'];
const isTall = (width, height) => width / height < 1.25;
const NEAR = { size: [FULL + 0.3, FULL + 0.5, 0.8], at: [0, 0] };
const WHOLE = [{ size: [FULL * 2 + 1.2, FULL + 0.5, 0.8], at: [0, 0] }, { size: [FULL + 0.3, FULL * (1 + SMALL) + 1, 0.8], at: [0, 0] }];
const LAMPS = { rose: '#ff6cbf', chrome: '#f1ecf6', gold: '#ffd27a' };
const spotOf = (cell) => [(cell % SIDE) - (SIDE - 1) / 2, (SIDE - 1) / 2 - Math.floor(cell / SIDE)];
const middleOf = (place, own) => {
  const cells = cellsOf(place, FLEET[own]);
  const [from, to] = [spotOf(cells[0]), spotOf(cells.at(-1))];
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
};

function paintSea() {
  return blank(DETAIL, DETAIL, (brush, size) => {
    const cell = size / SIDE;
    const coat = brush.createLinearGradient(0, 0, size * 0.5, size);
    coat.addColorStop(0, '#6f9cf6');
    coat.addColorStop(0.5, '#5479e6');
    coat.addColorStop(1, '#4a5fd6');
    brush.fillStyle = coat;
    brush.fillRect(0, 0, size, size);
    for (let row = 0; row < SIDE; row += 1) {
      for (let column = 0; column < SIDE; column += 1) {
        if ((row + column) % 2) continue;
        brush.fillStyle = 'rgba(255, 255, 255, .055)';
        brush.fillRect(column * cell, row * cell, cell, cell);
      }
    }
    brush.strokeStyle = 'rgba(235, 244, 255, .5)';
    brush.lineWidth = size * 0.0023;
    for (let i = 1; i < SIDE; i += 1) {
      brush.beginPath();
      brush.moveTo(i * cell, 0);
      brush.lineTo(i * cell, size);
      brush.moveTo(0, i * cell);
      brush.lineTo(size, i * cell);
      brush.stroke();
    }
  });
}

function paintRim() {
  return blank(DETAIL, DETAIL, (brush, size) => {
    const unit = size / FULL;
    brush.font = `700 ${unit * 0.4}px Bricolage, sans-serif`;
    brush.textAlign = 'center';
    brush.textBaseline = 'middle';
    brush.fillStyle = '#ffd6ec';
    for (let i = 0; i < SIDE; i += 1) {
      const along = (RIM + i + 0.5) * unit;
      brush.fillText('ABCDEFGHIJ'[i], along, RIM * 0.5 * unit);
      brush.fillText(String(i + 1), RIM * 0.47 * unit, along);
    }
  });
}

function buildWater(stage, clock) {
  const water = stage.keep(stage.kit.shiny({ map: stage.painting('sea', paintSea), color: '#f3f0fb', roughness: 0.62, envMapIntensity: 0.16, clearcoat: 0, specularIntensity: 0.3 }));
  water.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 sea = mod(vMapUv * 9.0, 6.2832) - 250.0;
        vec2 drift = sea;
        float light = 1.0;
        for (int i = 0; i < 4; i++) {
          float beat = clock * (1.0 - 3.5 / float(i + 1));
          drift = sea + vec2(cos(beat - drift.x) + sin(beat + drift.y), sin(beat - drift.y) + cos(beat + drift.x));
          light += 1.0 / length(vec2(sea.x / (sin(drift.x + beat) / 0.005), sea.y / (cos(drift.y + beat) / 0.005)));
        }
        light = pow(abs(1.17 - pow(light / 4.0, 1.4)), 8.0);
        diffuseColor.rgb += vec3(0.42, 0.5, 0.52) * clamp(light, 0.0, 1.0) * 0.55;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 way = vMapUv * 26.0;
        normal = normalize(normal + vec3(cos(way.x * 1.3 + way.y * 0.7 + clock * 1.6) + cos(way.x * 2.9 - clock * 2.1), cos(way.y * 1.7 - way.x * 0.5 + clock * 1.3) + cos(way.y * 3.1 + clock * 1.9), 0.0) * 0.035);`);
  };
  water.customProgramCacheKey = () => 'fleet-water';
  return water;
}

const TRAY = { wide: SIDE, tall: SIDE, thick: 0.7, rim: RIM, radius: 0.7 };

export default {
  thick: 0.7,
  tilt: [0.3, 0.56],
  frame: (width, height) => WHOLE[Number(isTall(width, height))],
  pieces: (stage) => [...trayPieces(TRAY), ...heartPieces, ...shipPieces(stage)],

  async play({
    stage, hands, sound, pictures, mode, level, first, settings, names, coatsOf, setBar, press, say, showTurn, showCard, keep, seat: mine, friend, decide, random, expect,
  }, kept) {
    let isUpright = isTall(stage.view.width, stage.view.height);
    const isRepeated = settings.again !== 'no';
    const isVersus = mode === 'versus';
    const isStill = stage.isStill;
    const isSeen = (sea) => (isVersus ? sea === mine : !sea);
    let state = kept?.state ?? begin({ first });
    let turns = kept?.turns ?? 0;
    const whoOf = (side) => (isVersus ? side : side ? WEB : mode === 'team' ? turns % 2 : 0);
    const seaName = (sea) => (isVersus && sea === mine ? 'Tu mar' : isVersus ? `Mar de ${names[sea]}` : sea ? 'Mar de la web' : mode === 'team' ? 'Su mar' : 'Tu mar');

    const clock = { value: 4 };
    const water = buildWater(stage, clock);
    const letters = stage.keep(new THREE.MeshBasicMaterial({ map: stage.painting('rim', paintRim), transparent: true, depthWrite: false, opacity: 0.92 }));
    const rim = stage.keep(stage.kit.shiny({ color: '#5f2157', roughness: 0.66, envMapIntensity: 0.14, clearcoat: 0, specularIntensity: 0.25 }));
    const build = createYard(stage);
    const miss = joined([[new THREE.TorusGeometry(0.21, 0.045, 14, 56), [0, 0, 0.05]], [lathe([[0, 0], [0.11, 0], [0.12, 0.07], [0.07, 0.15], [0, 0.17]], { segments: 36, bevel: 0.02 }), [0, 0, 0.02]]]);
    const scorch = lathe([[0, 0], [0.34, 0], [0.31, 0.04], [0, 0.04]], { segments: 48, bevel: 0.01 });
    const wound = stage.kit.heartShape(0.46, 0.9);
    const frame = rounded(0.95, 0.95, 0.16);
    frame.holes.push(rounded(0.83, 0.83, 0.11, THREE.Path));
    const fresh = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
    const gone = stage.keep(new THREE.MeshBasicMaterial({ color: '#b57fac' }));
    const many = (geometry, material, parent, count) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.customDepthMaterial = stage.manyShadowy;
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const seas = [0, 1].map((sea) => {
      const root = new THREE.Group();
      stage.world.add(root);
      tray(stage, { ...TRAY, parent: root, coat: rim });
      stage.add(new THREE.PlaneGeometry(SIDE, SIDE), water, { parent: root, casts: false });
      stage.add(new THREE.PlaneGeometry(FULL, FULL), letters, { parent: root, at: [0, 0, 0.026], casts: false, gets: false, order: 1 });
      const ships = FLEET.map((_, own) => {
        const ship = build(own, coatsOf[sea]);
        ship.visible = false;
        root.add(ship);
        return ship;
      });
      const tag = stage.tag(seaName(sea), [0, 0, 0], 'is-name is-sea');
      const lamp = stage.keep(new THREE.MeshBasicMaterial({ color: LAMPS[coatsOf[sea]] }));
      let along = SIDE / 2;
      const roster = FLEET.map((_, i) => FLEET.length - 1 - i).map((own) => {
        const { whole, hollow, long } = badge(own);
        const mesh = stage.add(whole, lamp, { parent: root, at: [along - long / 2, -(FULL / 2 - RIM * 0.47), 0.03], casts: false, gets: false });
        along -= long + 0.17;
        return { own, mesh, hollow, isGone: false };
      });
      const last = stage.add(new THREE.ShapeGeometry(frame, 8), fresh, { parent: root, casts: false, gets: false, order: 4 });
      last.visible = false;
      return {
        root, ships, tag, roster, last, misses: many(miss, stage.coats.ivory, root, 100), scorches: many(scorch, stage.coats.deep, root, 17), wounds: many(wound, stage.coats.rose, root, 17), pinned: [],
      };
    });
    const bare = new Set(stage.world.children);
    scatter(stage, pictures, isUpright ? [FULL, FULL * 1.7] : [FULL * 2, FULL]);
    const photos = stage.world.children.filter((some) => !bare.has(some));
    if (!isStill) stage.live((passed) => { clock.value += passed * 0.55; }, { isCalm: true });

    const homes = [];
    const poseOf = (sea, target) => {
      if (!isUpright) return { at: [(sea ? 1 : -1) * (FULL / 2 + 0.35), 0], scale: 1 };
      const isTarget = sea === target;
      return isTarget ? { at: [0, (FULL * SMALL + 0.6) / 2], scale: 1 } : { at: [0, -(FULL + 0.6) / 2], scale: SMALL };
    };
    const tagAt = ({ at, scale }) => [at[0] - (SIDE / 2) * scale, at[1] - (FULL / 2 - RIM * 0.47) * scale, 0.05];
    let isHiding = !state.fleets[0];
    let target = isVersus ? 1 - state.side : 1;
    let options = [];
    let shown = WHOLE[Number(isUpright)];
    function look(duration = 0) {
      const from = shown.size;
      shown = isHiding ? NEAR : WHOLE[Number(isUpright)];
      photos.forEach((photo) => { photo.visible = !isHiding; });
      const { size } = shown;
      return stage.glide(shown, duration, { onStep: (part) => stage.spread(size.map((value, i) => from[i] + (value - from[i]) * part)) });
    }
    function seat(sea, pose, duration = 520) {
      const { root, tag } = seas[sea];
      homes[sea] = pose;
      root.visible = true;
      tag.element.hidden = false;
      if (!duration) {
        root.position.set(...pose.at, 0);
        root.scale.setScalar(pose.scale);
        tag.at = tagAt(pose);
        stage.stir();
        return undefined;
      }
      const from = { x: root.position.x, y: root.position.y, scale: root.scale.x };
      return stage.tween(duration, (part) => {
        if (homes[sea] !== pose) return;
        const [x, y, scale] = [from.x + (pose.at[0] - from.x) * part, from.y + (pose.at[1] - from.y) * part, from.scale + (pose.scale - from.scale) * part];
        root.position.set(x, y, Math.sin(part * Math.PI) * (pose.scale > from.scale ? 1.4 : 0));
        root.scale.setScalar(scale);
        tag.at = tagAt({ at: [x, y], scale });
      });
    }
    const hide = (sea) => {
      seas[sea].root.visible = false;
      seas[sea].tag.element.hidden = true;
    };
    const worldOf = (sea, [x, y], z = 0) => {
      const { at, scale } = homes[sea];
      return [at[0] + x * scale, at[1] + y * scale, z * scale];
    };
    const settle = (duration) => Promise.all([0, 1].map((sea) => seat(sea, poseOf(sea, target), duration)));
    const optionsOf = (sea) => open(state).map((cell) => {
      const [x, y] = worldOf(sea, spotOf(cell));
      return { id: cell, x, y, r: 0.5 * homes[sea].scale, label: nameOf(cell) };
    });
    function turnOver() {
      const isNow = isTall(stage.view.width, stage.view.height);
      if (isNow === isUpright) return;
      isUpright = isNow;
      look();
      if (isHiding) return;
      settle(0);
      sight();
      const fresher = optionsOf(1 - state.side);
      options.forEach((option) => Object.assign(option, fresher.find(({ id }) => id === option.id)));
      hands.refresh();
    }
    const { session } = stage;
    window.addEventListener('resize', function again() {
      if (session !== stage.session) window.removeEventListener('resize', again);
      else setTimeout(() => { if (session === stage.session) turnOver(); }, 90);
    });

    const turnOf = ({ isUpright: isDown }) => (isDown ? -Math.PI / 2 : 0);
    function moor(sea, own, place, isQuick) {
      const ship = seas[sea].ships[own];
      const [x, y] = middleOf(place, own);
      ship.visible = true;
      if (isQuick) {
        ship.position.set(x, y, 0);
        ship.rotation.set(0, 0, turnOf(place));
        stage.stir();
        return undefined;
      }
      const from = ship.rotation.z;
      const to = turnOf(place);
      const token = {};
      ship.userData.turn = token;
      return Promise.all([
        stage.hop(ship, [x, y, 0], { duration: 260, arc: 0.35 }),
        stage.tween(260, (part) => { if (ship.userData.turn === token) ship.rotation.z = from + (to - from) * part; }),
      ]);
    }
    async function dive(sea) {
      sound.play('splash', 0.6);
      await Promise.all(seas[sea].ships.map((ship, i) => stage.tween(520, (part) => {
        ship.position.z = -1.25 * part;
        ship.rotation.y = -0.16 * Math.sin(part * Math.PI);
      }, { delay: i * 70 })));
      seas[sea].ships.forEach((ship) => { ship.visible = false; });
    }
    const holder = new THREE.Object3D();
    function point(sea, cell) {
      const { last } = seas[sea];
      last.visible = true;
      last.position.set(...spotOf(cell), 0.03);
    }
    function pin(sea, cell, isHit) {
      const { misses, scorches, wounds, pinned, ships } = seas[sea];
      const put = (mesh, at, i, size = 1) => {
        holder.position.set(...at);
        holder.rotation.set(0, 0, 0);
        holder.scale.setScalar(size);
        holder.updateMatrix();
        mesh.setMatrixAt(i, holder.matrix);
        mesh.count = Math.max(mesh.count, i + 1);
        mesh.instanceMatrix.needsUpdate = true;
      };
      if (isHit) {
        if (!pinned.includes(cell)) pinned.push(cell);
        const own = shipAt(state.fleets[sea], cell);
        const place = state.fleets[sea][own];
        const [along, high] = PERCHES[own][cellsOf(place, FLEET[own]).indexOf(cell)];
        const [x, y] = middleOf(place, own);
        const isOnDeck = ships[own].visible;
        const at = !isOnDeck ? spotOf(cell) : place.isUpright ? [x, y - along] : [x + along, y];
        const size = isOnDeck ? 0.66 : 1;
        put(scorches, [...at, isOnDeck ? high : 0.02], pinned.indexOf(cell), size);
        put(wounds, [...at, (isOnDeck ? high : 0.02) + 0.12 * size], pinned.indexOf(cell), size);
      } else put(misses, [...spotOf(cell), 0], misses.count);
      point(sea, cell);
      stage.stir();
    }
    async function surface(sea, own, isSunk) {
      const ship = seas[sea].ships[own];
      const wasSeen = ship.visible;
      moor(sea, own, state.fleets[sea][own], true);
      ship.userData.wash.visible = !isSunk;
      cellsOf(state.fleets[sea][own], FLEET[own]).filter((cell) => state.shots[sea].includes(cell)).forEach((cell) => pin(sea, cell, true));
      const from = wasSeen ? 0 : -1.2;
      await stage.tween(720, (part) => {
        ship.position.z = from + ((isSunk ? -0.13 : 0) - from) * part;
        ship.rotation.set(0, 0, turnOf(state.fleets[sea][own]));
        if (isSunk) ship.rotateX(0.3 * part);
      });
    }

    const leftOf = (sea) => FLEET.length - sunkOf(state, sea).length;
    const tell = (isQuick) => [0, 1].forEach((sea) => {
      const sunk = sunkOf(state, sea);
      seas[sea].roster.filter(({ own, isGone }) => !isGone && sunk.includes(own)).forEach((some) => {
        const { mesh } = some;
        some.isGone = true;
        if (!isQuick) stage.tween(520, (part) => { mesh.scale.setScalar(1 + Math.sin(part * Math.PI) * 0.7); });
        mesh.geometry.dispose();
        mesh.geometry = some.hollow;
        mesh.material = gone;
      });
    });

    function burst(sea, cell, isHit) {
      const [x, y] = spotOf(cell);
      const { root } = seas[sea];
      const count = isStill ? 0 : isHit ? 22 : 18;
      const drops = many(isHit ? stage.kit.heartShape(0.2, 0.6) : new THREE.SphereGeometry(0.075, 10, 8), isHit ? stage.coats[coatsOf[1 - sea] === 'chrome' ? 'rose' : 'gold'] : stage.coats.ivory, root, count || 1);
      const paths = Array.from({ length: count }, () => {
        const [angle, out] = [Math.random() * Math.PI * 2, 0.4 + Math.random() * (isHit ? 1.7 : 0.8)];
        return { x: Math.cos(angle) * out, y: Math.sin(angle) * out, up: (isHit ? 2 : 2.6) + Math.random() * 2.2, size: 0.6 + Math.random() * 0.9, spin: Math.random() * 9 };
      });
      const wave = stage.add(new THREE.RingGeometry(0.86, 1, 40), stage.keep(new THREE.MeshBasicMaterial({ color: isHit ? '#ffd27a' : '#ffffff', transparent: true, depthWrite: false })), { parent: root, at: [x, y, 0.03], casts: false, gets: false, order: 2 });
      const flash = isHit ? stage.add(new THREE.SphereGeometry(0.62, 20, 14), stage.keep(new THREE.MeshBasicMaterial({ color: '#fff0c4', transparent: true, depthWrite: false })), { parent: root, at: [x, y, 0.4], casts: false, gets: false, order: 3 }) : undefined;
      return stage.tween(isHit ? 760 : 680, (part, time) => {
        drops.count = count;
        paths.forEach((path, i) => {
          holder.position.set(x + path.x * time, y + path.y * time, Math.max(-0.3, path.up * time - 4.4 * time * time + 0.1));
          holder.rotation.set(path.spin * time, path.spin * time * 0.7, 0);
          holder.scale.setScalar(path.size * (1 - time * 0.6));
          holder.updateMatrix();
          drops.setMatrixAt(i, holder.matrix);
        });
        holder.scale.setScalar(1);
        drops.instanceMatrix.needsUpdate = true;
        wave.scale.setScalar(0.3 + (1 - (1 - time) ** 2) * (isHit ? 1.7 : 1.2));
        wave.material.opacity = 0.85 * (1 - time);
        if (flash) {
          flash.scale.setScalar(0.4 + time * 1.5);
          flash.material.opacity = Math.max(0, 1 - time * 2.4);
        }
        const shake = isHit ? Math.sin(time * 60) * 0.07 * (1 - time) ** 3 : 0;
        root.position.set(homes[sea].at[0] + shake, homes[sea].at[1] + shake * 0.6, 0);
      }, { ease: (part) => part }).then(() => [drops, wave, flash].filter(Boolean).forEach((some) => stage.release(some)));
    }

    const shell = stage.add(stage.kit.heartShape(0.44, 0.8), stage.coats.gold);
    shell.visible = false;
    async function shoot(cell) {
      const { side } = state;
      const sea = 1 - side;
      const from = worldOf(side, [0, 0], 0.4);
      const to = worldOf(sea, spotOf(cell), 0.1);
      shell.position.set(...from);
      shell.visible = !isStill;
      shell.material = stage.coats[coatsOf[side]];
      sound.play('launch');
      const [start, goal] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
      await stage.tween(620, (part) => {
        shell.position.lerpVectors(start, goal, part);
        shell.position.z += Math.sin(part * Math.PI) * 5.4;
        shell.rotation.set(part * 7, part * 3, 0);
        shell.scale.setScalar(1 - part * 0.3);
      }, { ease: (part) => part });
      shell.visible = false;
      const { next, ship, isHit, hasSunk, isOver } = fire(state, cell, isRepeated);
      if (isHit) navigator.vibrate?.(hasSunk ? [40, 50, 90] : 45);
      sound.play(isHit ? 'blast' : 'splash', isHit ? 0.9 : 1);
      const show = burst(sea, cell, isHit);
      await stage.wait(isStill ? 0 : 150);
      state = next;
      pin(sea, cell, isHit);
      await show;
      if (hasSunk) {
        sound.play('sink');
        tell();
        await surface(sea, ship, true);
      }
      return { ship, isHit, hasSunk, isOver, text: hasSunk ? `${ship === 4 ? 'Hundida' : 'Hundido'} ${ARTICLE[ship]}` : isHit ? `Tocado en ${nameOf(cell)}` : `Agua en ${nameOf(cell)}` };
    }

    const beam = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.26, depthWrite: false }));
    const [across, down] = [[SIDE, 1], [1, SIDE]].map((size) => {
      const strip = stage.add(new THREE.PlaneGeometry(...size), beam, { casts: false, gets: false, order: 2 });
      strip.visible = false;
      return strip;
    });
    const aim = stage.tag('', [0, 0, 0], 'is-aim');
    aim.element.hidden = true;
    function sight(sea, cell) {
      const isOn = cell !== undefined;
      [across, down].forEach((strip) => { strip.visible = isOn; });
      aim.element.hidden = !isOn;
      if (isOn) {
        const [x, y] = spotOf(cell);
        const { root } = seas[sea];
        root.add(across, down);
        across.position.set(0, y, 0.02);
        down.position.set(x, 0, 0.02);
        const [left, high] = worldOf(sea, [x, y]);
        aim.set(nameOf(cell));
        aim.at = [left, high + (high > homes[sea].at[1] + 3.2 && !isUpright ? -1.5 : 1.5), 0.3];
        stage.mark([{ x: left, y: high, z: 0.04, kind: 'take', size: 1.25 * homes[sea].scale }]);
      } else stage.mark([]);
      stage.stir();
    }

    function showSea(sea) {
      hide(1 - sea);
      look();
      seat(sea, { at: [0, 0], scale: 1 }, 0);
    }
    async function hideFleet(sea, share = () => {}) {
      let ships = scatterFleet(Math.random);
      showSea(sea);
      if (isVersus && mine === undefined) {
        await showCard({ title: `${names[sea]} esconde su flota`, text: 'Arrastra cada barco adonde quieras y tócalo para girarlo.', note: `${names[1 - sea]}, no mires.`, buttons: [['go', 'Esconder mis barcos']] });
        showTurn({ mode, who: sea });
      } else if (mine === undefined) showTurn({ mode, who: 0, note: mode === 'team' ? 'Escondan su flota' : 'Esconde tu flota' });
      const mat = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }));
      const print = stage.add(new THREE.PlaneGeometry(1, 1), mat, { parent: seas[sea].root, at: [0, 0, 0.022], casts: false, gets: false, order: 2 });
      print.visible = false;
      const all = () => Promise.all(ships.map((ship, own) => moor(sea, own, ship)));
      ships.forEach((ship, own) => moor(sea, own, ship, true));
      share({ ships });
      let held;
      const read = () => ({
        spots: ships.flatMap((ship, own) => cellsOf(ship, FLEET[own]).map((cell) => {
          const [x, y] = worldOf(sea, spotOf(cell));
          return { id: own, cell, x, y, r: 0.55 };
        })),
        items: ships.map((ship, own) => {
          const [x, y] = worldOf(sea, middleOf(ship, own));
          return { id: own, x, y, r: 0.6, label: `${NAMES[own]} en ${nameOf(ship.at)}, ${ship.isUpright ? 'vertical' : 'horizontal'}. Enter lo gira, las flechas lo mueven` };
        }),
      });
      const place = (own, next) => {
        if (!isFree(ships, own, next)) return false;
        ships = ships.map((ship, i) => (i === own ? next : ship));
        share({ ships });
        moor(sea, own, next);
        sound.play('place', 0.6);
        return true;
      };
      const nudge = (own) => stage.tween(260, (part) => { seas[sea].ships[own].position.x = middleOf(ships[own], own)[0] + Math.sin(part * Math.PI * 4) * 0.12 * (1 - part); });
      function rotate(own, around) {
        const ship = ships[own];
        const isDown = !ship.isUpright;
        const [column, row] = [around % SIDE, Math.floor(around / SIDE)];
        const options = Array.from({ length: SIDE * SIDE }, (_, at) => ({ at, isUpright: isDown })).filter((some) => isFree(ships, own, some));
        const far = (some) => {
          const cells = cellsOf(some, FLEET[own]);
          const [x, y] = middleOf(some, own);
          const [centerX, centerY] = middleOf(ship, own);
          return (cells.includes(around) ? 0 : 3 + Math.hypot(some.at % SIDE - column, Math.floor(some.at / SIDE) - row)) + Math.hypot(x - centerX, y - centerY) * 0.5;
        };
        const [best] = options.sort((one, other) => far(one) - far(other));
        if (!best || far(best) > 7) {
          sound.play('clack', 0.3);
          nudge(own);
          return;
        }
        ships = ships.map((some, i) => (i === own ? best : some));
        share({ ships });
        sound.play('pick');
        moor(sea, own, best);
      }
      const aimAt = ({ x, y }) => {
        const { at, scale } = homes[sea];
        return [(x - at[0]) / scale - held.offX, (y - at[1]) / scale - held.offY];
      };
      const snap = ([x, y]) => {
        const ship = ships[held.own];
        const half = (FLEET[held.own] - 1) / 2;
        const column = Math.round(x + (SIDE - 1) / 2 - (ship.isUpright ? 0 : half));
        const row = Math.round((SIDE - 1) / 2 - y - (ship.isUpright ? half : 0));
        const [most, deep] = [SIDE - (ship.isUpright ? 1 : FLEET[held.own]), SIDE - (ship.isUpright ? FLEET[held.own] : 1)];
        if (column < -1 || row < -1 || column > most + 1 || row > deep + 1) return undefined;
        return { at: Math.min(deep, Math.max(0, row)) * SIDE + Math.min(most, Math.max(0, column)), isUpright: ship.isUpright };
      };
      hands.slide({
        read,
        onTake({ id, cell }, spot) {
          const [x, y] = middleOf(ships[id], id);
          held = { own: id, cell, offX: 0, offY: 0 };
          const [grabX, grabY] = aimAt(spot);
          Object.assign(held, { offX: grabX - x, offY: grabY - y });
          stage.hop(seas[sea].ships[id], [x, y, 0.35], { duration: 120, arc: 0 });
          sound.play('pick');
        },
        onMove(spot) {
          const [x, y] = aimAt(spot);
          const ship = seas[sea].ships[held.own];
          ship.userData.hop = undefined;
          ship.position.set(x, y, 0.5);
          const goal = snap([x, y]);
          held.goal = goal;
          print.visible = Boolean(goal);
          if (goal) {
            const isGood = isFree(ships, held.own, goal);
            print.position.set(...middleOf(goal, held.own), 0.022);
            print.scale.set(goal.isUpright ? 1 : FLEET[held.own], goal.isUpright ? FLEET[held.own] : 1, 1);
            mat.color.set(isGood ? '#ffffff' : '#ff2f7d');
            mat.opacity = isGood ? 0.45 : 0.6;
          }
          stage.stir();
        },
        onDrop(isTap) {
          const { own, cell, goal } = held;
          print.visible = false;
          if (isTap) rotate(own, cell);
          else if (!goal || !place(own, goal)) {
            sound.play('clack', 0.3);
            moor(sea, own, ships[own]);
          }
          held = undefined;
        },
        onKey: ({ id }) => rotate(id, ships[id].at),
        onNudge({ id }, [right, low]) {
          const { at, isUpright: isDown } = ships[id];
          const [column, row] = [(at % SIDE) + right, Math.floor(at / SIDE) + low];
          if (column < 0 || row < 0 || column >= SIDE || row >= SIDE || !place(id, { at: row * SIDE + column, isUpright: isDown })) nudge(id);
        },
      });
      setBar({ buttons: [{ id: 'ready', label: 'Listo', isMain: true }, { id: 'mix', label: 'Otra posición' }] });
      say('Arrastra los barcos para moverlos y tócalos para girarlos. Cuando estén, pulsa Listo.');
      for (;;) {
        const id = await press('ready', 'mix');
        if (id === 'ready') break;
        ships = scatterFleet(Math.random);
        share({ ships });
        sound.play('shake');
        await all();
        hands.refresh();
      }
      hands.end();
      setBar();
      stage.release(print);
      await all();
      if (isVersus && !isSeen(sea)) await dive(sea);
      return ships;
    }
    async function hideApart() {
      let [isDone, isReady] = [false, false];
      const tellHiding = () => {
        const wait = isReady ? `${friend} ya está` : '';
        if (isDone) showTurn({ mode, who: 1 - mine, note: 'Esconde su flota' });
        else showTurn({ mode, who: mine, note: ['Esconde tu flota', wait].filter(Boolean).join('. ') });
      };
      tellHiding();
      const theirs = decide(1 - mine, 'fleet', undefined, { isFree: true }).then((ships) => {
        isReady = true;
        if (!isDone) {
          sound.play('fit', 0.7);
          tellHiding();
        }
        return ships;
      });
      const own = await decide(mine, 'fleet', () => hideFleet(mine), { isFree: true });
      own.forEach((place, i) => moor(mine, i, place, true));
      isDone = true;
      if (!isReady) tellHiding();
      const other = await theirs;
      return mine ? [other, own] : [own, other];
    }
    async function hideTogether() {
      showTurn({ mode, who: first, note: first === mine ? 'Esconde la flota de los dos' : 'Esconde la flota de los dos y tú lo ves' });
      const watch = ({ ships }) => ships.forEach((place, own) => moor(0, own, place));
      const fleet = await decide(first, 'fleet', (share) => hideFleet(0, share), { watch });
      watch({ ships: fleet });
      return fleet;
    }

    if (!state.fleets[0]) {
      showSea(isVersus ? mine ?? 0 : 0);
      stage.render();
      let fleets;
      if (!isVersus) fleets = [await (mine === undefined ? hideFleet(0) : hideTogether()), scatterFleet(random)];
      else fleets = mine === undefined ? [await hideFleet(0), await hideFleet(1)] : await hideApart();
      state = { ...state, fleets };
    } else {
      [0, 1].forEach((sea) => {
        const sunk = sunkOf(state, sea);
        state.fleets[sea].forEach((place, own) => {
          if (sunk.includes(own)) surface(sea, own, true);
          else if (isSeen(sea)) moor(sea, own, place, true);
        });
        state.shots[sea].forEach((cell) => pin(sea, cell, shipAt(state.fleets[sea], cell) >= 0));
      });
    }
    target = isVersus ? 1 - state.side : 1;
    isHiding = false;
    tell(true);
    if (kept) settle(0);
    else {
      look(560);
      [0, 1].filter((sea) => !seas[sea].root.visible).forEach((sea) => {
        const { at, scale } = poseOf(sea, target);
        seat(sea, { at: isUpright ? [at[0] + 14, at[1]] : [(sea ? 1 : -1) * 22, 0], scale }, 0);
      });
      await settle(560);
    }
    stage.render();

    let note = '';
    for (;;) {
      const { side } = state;
      const sea = 1 - side;
      const who = whoOf(side);
      keep({ state, turns });
      if (isVersus && target !== sea) {
        target = sea;
        if (isUpright) {
          sound.play('paper', 0.4, 0.5);
          await settle(480);
        }
      }
      seas.forEach(({ tag }, i) => tag.element.toggleAttribute('data-target', i === sea));
      showTurn({ mode, who, note });
      say([note && `${note}.`, who === WEB ? 'Dispara la web.' : mode === 'solo' || who === mine ? 'Te toca disparar.' : `Dispara ${names[who]}.`].filter(Boolean).join(' '));
      let cell;
      if (who === WEB) {
        await stage.wait(isStill ? 250 : 520);
        cell = choose(state, level, random);
        sight(sea, cell);
        await stage.wait(isStill ? 250 : 420);
      } else {
        options = optionsOf(sea);
        cell = await decide(who, 'shot', (share) => hands.pick(options, {
          onHover(option) {
            sight(sea, option?.id);
            share({ cell: option?.id ?? null });
          },
        }), { watch: ({ cell: some }) => sight(sea, some ?? undefined) });
        const { next, isOver } = fire(state, cell, isRepeated);
        expect(isVersus ? next.side : (turns + 1) % 2, isOver && { winner: side });
      }
      sight(sea);
      if (!side) turns += 1;
      const shot = await shoot(cell);
      const isAgain = !shot.isOver && state.side === side;
      note = `${shot.text}${isAgain ? ': otro tiro' : ''}`;
      showTurn({ mode, who, note });
      if (shot.isOver) {
        keep();
        sound.play('landing');
        await Promise.all([0, 1].flatMap((some) => state.fleets[some].map((place, own) => (sunkOf(state, some).includes(own) || seas[some].ships[own].visible ? undefined : surface(some, own, false)))));
        await stage.wait(isStill ? 200 : 700);
        const count = state.shots[sea].length;
        const sure = Math.round((FLEET.reduce((sum, size) => sum + size) / count) * 100);
        const left = leftOf(side);
        const others = left === 1 ? 'le quedaba un barco' : `le quedaban ${left} barcos`;
        return {
          winner: side,
          text: who === WEB ? `Hundió ${mode === 'team' ? 'su' : 'tu'} flota en ${count} tiros, con un ${sure} % de acierto.` : `${mode === 'solo' ? 'Hundiste' : mode === 'team' ? 'Hundieron' : 'Hundió'} la flota entera en ${count} tiros, con un ${sure} % de acierto${isVersus ? `, y todavía ${others}` : ''}.`,
          at: worldOf(sea, [0, 0], 0.4),
        };
      }
      if (!isAgain) await stage.wait(isStill ? 250 : isVersus && isUpright ? 620 : 260);
    }
  },
};
