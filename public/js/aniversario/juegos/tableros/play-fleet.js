import {
  buildFoam, buildWater, createWeather, FULL, many, paintRim, RIM,
} from './fleet-sea.js';
import { createMortar, mortarPieces, mortarPlace, SPAN } from './fleet-mortar.js';
import { badge, createYard, PERCHES, shipPieces } from './fleet-ships.js';
import {
  begin, cellsOf, choose, fire, FLEET, isFree, NAMES, nameOf, open, scatterFleet, shipAt, SIDE, sunkOf,
} from './rules-fleet.js';
import {
  heartPieces, joined, lathe, rounded, scatter, THREE, tray, trayPieces,
} from '../base/table-set.js';

const WEB = 2;
const SMALL = 0.66;
const ARTICLE = ['el portaaviones', 'el acorazado', 'el crucero', 'el submarino', 'la lancha'];
const isTall = (width, height) => width / height < 1.25;
const NEAR = { size: [FULL + 0.3, FULL + 0.5, 0.8], at: [0, 0] };
const OVER = SPAN - FULL / 2;
const WHOLE = [{ size: [FULL * 2 + 1 + OVER * 2, FULL + 0.4 + OVER, 1.1], at: [0, OVER / 2] }, { size: [FULL + 0.3 + OVER, FULL * (1 + SMALL) + 0.9 + OVER, 1.1], at: [OVER / 2, OVER / 2] }];
const LAMPS = { rose: '#ff8a72', chrome: '#f1ecf6', gold: '#ffd27a' };
const NOISES = ['mortar', 'mortar-turn', 'shell', 'plume', 'blast', 'sink', 'moor'];
const PITCH = [0.1, 0.13, 0.17, 0.17, 0.24];
const spotOf = (cell) => [(cell % SIDE) - (SIDE - 1) / 2, (SIDE - 1) / 2 - Math.floor(cell / SIDE)];
const middleOf = (place, own) => {
  const cells = cellsOf(place, FLEET[own]);
  const [from, to] = [spotOf(cells[0]), spotOf(cells.at(-1))];
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
};

const TRAY = { wide: SIDE, tall: SIDE, thick: 0.7, rim: RIM, radius: 0.7 };

export default {
  thick: 0.7,
  tilt: [0.3, 0.56],
  frame: (width, height) => WHOLE[Number(isTall(width, height))],
  pieces: (stage) => [...trayPieces(TRAY), ...heartPieces, ...shipPieces(stage), ...mortarPieces(stage)],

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
    const rim = stage.keep(stage.kit.shiny({ color: '#24466d', roughness: 0.66, envMapIntensity: 0.14, clearcoat: 0, specularIntensity: 0.25 }));
    const build = createYard(stage, buildFoam(stage, clock));
    const weather = createWeather(stage);
    sound.stock(NOISES);
    const miss = joined([[new THREE.TorusGeometry(0.21, 0.045, 14, 56), [0, 0, 0.05]], [lathe([[0, 0], [0.11, 0], [0.12, 0.07], [0.07, 0.15], [0, 0.17]], { segments: 36, bevel: 0.02 }), [0, 0, 0.02]]]);
    const scorch = lathe([[0, 0], [0.34, 0], [0.31, 0.04], [0, 0.04]], { segments: 48, bevel: 0.01 });
    const wound = stage.kit.heartShape(0.46, 0.9);
    const frame = rounded(0.95, 0.95, 0.16);
    frame.holes.push(rounded(0.83, 0.83, 0.11, THREE.Path));
    const halo = rounded(SIDE + 0.3, SIDE + 0.3, 0.2);
    halo.holes.push(rounded(SIDE + 0.1, SIDE + 0.1, 0.1, THREE.Path));
    const fresh = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false }));
    const gone = stage.keep(new THREE.MeshBasicMaterial({ color: '#8ea9c4' }));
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
      const edge = stage.add(new THREE.ShapeGeometry(halo, 10), stage.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), { parent: root, at: [0, 0, 0.028], casts: false, gets: false, order: 1 });
      const last = stage.add(new THREE.ShapeGeometry(frame, 8), fresh, { parent: root, casts: false, gets: false, order: 4 });
      last.visible = false;
      const mortar = createMortar(stage, root, coatsOf[sea]);
      mortar.root.visible = false;
      return {
        root, ships, mortar, tag, roster, last, misses: many(stage, miss, stage.coats.ivory, root, 100), scorches: many(stage, scorch, stage.coats.deep, root, 17), wounds: many(stage, wound, stage.coats.rose, root, 17), edge, pinned: [],
      };
    });
    const bare = new Set(stage.world.children);
    scatter(stage, pictures, isUpright ? [FULL + OVER, FULL * 1.7 + OVER] : [FULL * 2 + OVER * 2, FULL + OVER]);
    const photos = stage.world.children.filter((some) => !bare.has(some));

    const homes = [];
    const poseOf = (sea, target) => {
      if (!isUpright) return { at: [(sea ? 1 : -1) * (FULL / 2 + 0.35), 0], scale: 1 };
      const isTarget = sea === target;
      return isTarget ? { at: [0, (FULL * SMALL + 0.6) / 2], scale: 1 } : { at: [0, -(FULL + 0.6) / 2], scale: SMALL };
    };
    const posts = [];
    function post(sea, duration) {
      const { mortar } = seas[sea];
      const next = mortarPlace(sea, { isUpright, isTarget: sea === target });
      const from = posts[sea] ?? next;
      posts[sea] = next;
      const stand = (part) => mortar.stand(from.at.map((value, i) => value + (next.at[i] - value) * part), from.scale + (next.scale - from.scale) * part);
      if (!duration || from === next) {
        stand(1);
        return undefined;
      }
      return stage.tween(duration, (part) => { if (posts[sea] === next) stand(part); });
    }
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
    const settle = (duration) => Promise.all([0, 1].flatMap((sea) => [seat(sea, poseOf(sea, target), duration), post(sea, duration)]));
    const restOf = (sea) => {
      const { at } = homes[1 - sea];
      return { x: at[0], y: at[1] };
    };
    function raise(isQuick) {
      return Promise.all(seas.map(({ mortar }, sea) => {
        mortar.aim(restOf(sea), 0);
        mortar.root.visible = true;
        if (isQuick || isStill) return undefined;
        const { scale } = posts[sea];
        return stage.tween(460, (_, time) => {
          mortar.root.scale.setScalar(Math.max(0.001, scale * (1 + 2.1 * (time - 1) ** 3 + 1.1 * (time - 1) ** 2)));
        }, { delay: sea * 120 });
      }));
    }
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
        ship.rotation.z = turnOf(place);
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
      sound.play('dive', { pan: panOf(seas[sea].root.position.x) });
      await Promise.all(seas[sea].ships.map((ship, i) => {
        const { lean } = ship.userData;
        stage.wait(i * 70 + 180).then(() => froth(sea, i));
        return stage.tween(560, (part) => {
          lean.position.z = -1.25 * part;
          lean.rotation.y = (0.5 / FLEET[i]) * Math.sin(part * Math.PI);
        }, { delay: i * 70 });
      }));
      seas[sea].ships.forEach((ship) => {
        ship.visible = false;
        ship.userData.lean.position.z = 0;
        ship.userData.lean.rotation.y = 0;
      });
    }
    const [holder, mount] = [new THREE.Object3D(), new THREE.Matrix4()];
    const facing = new THREE.Quaternion();
    const panOf = (x) => Math.max(-0.5, Math.min(0.5, x / FULL / 2));
    const hereOf = (sea, [x, y], z = 0) => {
      const { position, scale: { x: scale } } = seas[sea].root;
      return { x: position.x + x * scale, y: position.y + y * scale, z: position.z + z * scale, scale };
    };
    const deckOf = (place, own, along, side = 0) => {
      const [x, y] = middleOf(place, own);
      return place.isUpright ? [x + side, y - along] : [x + along, y + side];
    };
    function froth(sea, own, count = FLEET[own] * 5) {
      const { x, y } = seas[sea].ships[own].position;
      const isDown = Math.abs(seas[sea].ships[own].rotation.z) > 0.7;
      for (let i = 0; i < count; i += 1) {
        const [along, side] = [(Math.random() - 0.5) * FLEET[own] * 0.94, (Math.random() - 0.5) * 0.8];
        weather.bubble(hereOf(sea, isDown ? [x + side, y - along] : [x + along, y + side]));
      }
    }
    function point(sea, cell) {
      const { last } = seas[sea];
      last.visible = true;
      last.position.set(...spotOf(cell), 0.03);
    }
    const burning = [];
    function ride(sea) {
      const { scorches, wounds, pinned, ships } = seas[sea];
      burning[sea] = [];
      pinned.forEach((cell, i) => {
        const own = shipAt(state.fleets[sea], cell);
        const ship = ships[own];
        const isOnDeck = ship.visible;
        const size = isOnDeck ? 0.66 : 1;
        holder.rotation.set(0, 0, 0);
        holder.scale.setScalar(size);
        if (isOnDeck) {
          const { lean, body } = ship.userData;
          const [along, high] = PERCHES[own][cellsOf(state.fleets[sea][own], FLEET[own]).indexOf(cell)];
          [ship, lean, body].forEach((some) => some.updateMatrix());
          mount.copy(ship.matrix).multiply(lean.matrix).multiply(body.matrix);
          holder.position.set(along, 0, high);
          holder.quaternion.copy(facing.copy(ship.quaternion).invert());
        } else {
          mount.identity();
          holder.position.set(...spotOf(cell), 0.02);
        }
        holder.updateMatrix();
        mount.multiply(holder.matrix);
        scorches.setMatrixAt(i, mount);
        burning[sea].push({ at: new THREE.Vector3(0, 0, 0.2).applyMatrix4(mount), isSunk: ship.userData.isRuined });
        mount.multiply(holder.matrix.makeTranslation(0, 0, 0.12));
        wounds.setMatrixAt(i, mount);
      });
      [scorches, wounds].forEach((mesh) => {
        mesh.count = pinned.length;
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
    function pin(sea, cell, isHit) {
      const { misses, pinned } = seas[sea];
      point(sea, cell);
      if (isHit) {
        if (!pinned.includes(cell)) pinned.push(cell);
        ride(sea);
        stage.stir();
        return undefined;
      }
      const at = misses.count;
      misses.count += 1;
      return stage.tween(420, (part, time) => {
        holder.position.set(...spotOf(cell), 0);
        holder.rotation.set(0, 0, 0);
        holder.scale.setScalar(Math.max(0.001, 1 + 2.4 * (time - 1) ** 3 + 1.4 * (time - 1) ** 2));
        holder.updateMatrix();
        misses.setMatrixAt(at, holder.matrix);
        misses.instanceMatrix.needsUpdate = true;
      });
    }
    function sway(passed, time) {
      clock.value += passed * 0.55;
      seas.forEach(({ root, ships, pinned }, sea) => {
        if (!root.visible) return;
        ships.forEach((ship, own) => {
          if (!ship.visible) return;
          const { body, kick, isRuined } = ship.userData;
          const [beat, share] = [time * 0.9 + own * 1.7 + sea * 2.3, isRuined ? 0.35 : 1];
          body.position.z = Math.sin(beat * 1.3) * 0.012 * share;
          body.rotation.x = Math.sin(beat) * 0.03 * share + Math.sin(time * 12) * 0.16 * kick;
          body.rotation.y = (Math.sin(beat * 0.8 + 1) * 0.05 * share) / FLEET[own];
          ship.userData.kick = kick * Math.exp(-passed * 3);
          if (isRuined && Math.random() < passed * 2.4) froth(sea, own, 1);
        });
        if (pinned.length && state.fleets[sea]) ride(sea);
        const { scale: { x: scale }, position } = root;
        burning[sea]?.forEach(({ at, isSunk }) => {
          if (Math.random() > passed * (isSunk ? 0.5 : 2.1)) return;
          weather.smoke({ x: position.x + at.x * scale, y: position.y + at.y * scale, z: position.z + at.z * scale, scale }, !isSunk);
        });
      });
      weather.puffs.update(passed);
    }
    if (!isStill) stage.live(sway, { isCalm: true });

    async function founder(sea, own, isQuick) {
      const ship = seas[sea].ships[own];
      const { lean, ruin } = ship.userData;
      const way = own % 2 ? 1 : -1;
      const pitch = PITCH[own] * (state.fleets[sea][own].isUpright ? -1 : 1);
      const settleDown = (part) => {
        lean.position.z = -0.1 * part;
        lean.rotation.set(0.2 * way * part, pitch * part, 0);
      };
      if (isQuick || isStill) {
        ruin();
        settleDown(1);
        ride(sea);
        return;
      }
      const place = state.fleets[sea][own];
      [0, 190].forEach((late, i) => stage.wait(late).then(() => {
        const [along, high] = PERCHES[own].at(i ? -1 : 0);
        weather.blast(hereOf(sea, deckOf(place, own, along), high), { size: 0.62, hearts: stage.coats[coatsOf[sea]] });
        ship.userData.kick = 0.8;
        if (i) ruin();
      }));
      await stage.wait(260);
      await stage.tween(1000, (part, time) => {
        settleDown(part);
        if (Math.random() < 0.7 * (1 - time)) froth(sea, own, 2);
      });
    }
    async function surface(sea, own, isSunk, isQuick) {
      const ship = seas[sea].ships[own];
      const { lean } = ship.userData;
      const wasSeen = ship.visible;
      moor(sea, own, state.fleets[sea][own], true);
      ride(sea);
      if (!wasSeen && !isQuick) {
        froth(sea, own);
        await stage.tween(isSunk ? 420 : 640, (part) => {
          lean.position.z = -1.2 * (1 - part);
          lean.rotation.y = (-0.5 / FLEET[own]) * Math.sin(part * Math.PI);
        });
      }
      if (isSunk) await founder(sea, own, isQuick);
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

    const shell = stage.add(stage.kit.heartShape(0.44, 0.8), stage.coats.gold);
    shell.visible = false;
    async function shoot(cell) {
      const { side } = state;
      const sea = 1 - side;
      const goal = hereOf(sea, spotOf(cell), 0.1);
      const { mortar } = seas[side];
      await mortar.aim(goal, 160);
      const from = mortar.muzzle();
      const [aside, along] = [goal.x - from.x, goal.y - from.y];
      const way = Math.hypot(aside, along) || 1;
      const lift = mortar.liftOf(goal);
      const high = Math.min(7, (way * Math.tan(lift)) / Math.PI);
      const long = 560 + way * 13;
      shell.position.set(from.x, from.y, from.z);
      shell.visible = !isStill;
      shell.material = stage.coats[coatsOf[side]];
      sound.play('mortar', { pan: panOf(from.x), goal: panOf(goal.x) });
      mortar.recoil();
      const flat = Math.cos(lift);
      weather.muzzle(from, [(aside / way) * flat, (along / way) * flat, Math.sin(lift)]);
      const [start, end] = [from, goal].map(({ x, y, z }) => new THREE.Vector3(x, y, z));
      let puffed = 0;
      await stage.tween(long, (part) => {
        shell.position.lerpVectors(start, end, part);
        shell.position.z += Math.sin(part * Math.PI) * high;
        shell.rotation.set(part * 7, part * 3, 0);
        shell.scale.setScalar((from.scale + (goal.scale - from.scale) * part) * (0.62 + 0.38 * Math.min(1, part * 5)));
        if (part - puffed < 0.055) return;
        puffed = part;
        weather.trail({ x: shell.position.x, y: shell.position.y, z: shell.position.z, scale: goal.scale });
      }, { ease: (part) => part });
      shell.visible = false;
      const { next, ship, isHit, hasSunk, isOver } = fire(state, cell, isRepeated);
      if (isHit) navigator.vibrate?.(hasSunk ? [40, 50, 90] : 45);
      sound.play(isHit ? 'blast' : 'plume', { pan: panOf(goal.x), level: hasSunk ? 0.8 : 1 });
      const hull = isHit && seas[sea].ships[ship];
      if (isHit) {
        const place = state.fleets[sea][ship];
        const [along, high] = PERCHES[ship][cellsOf(place, FLEET[ship]).indexOf(cell)];
        weather.blast(hull.visible ? hereOf(sea, deckOf(place, ship, along), high) : goal, { hearts: stage.coats[coatsOf[1 - sea] === 'chrome' ? 'rose' : 'gold'] });
        hull.userData.kick = 1;
      } else weather.splash({ ...goal, z: 0 });
      await stage.wait(isStill ? 0 : 130);
      state = next;
      pin(sea, cell, isHit);
      await stage.wait(isStill ? 250 : 560);
      if (hasSunk) {
        sound.play('sink', { pan: panOf(goal.x) });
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
        seas[1 - sea].mortar.aim({ x: left, y: high });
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
        sound.play('moor', { pan: panOf(hereOf(sea, middleOf(next, own)).x) });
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
            mat.color.set(isGood ? '#ffffff' : '#e73d4b');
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
        stage.wait(300).then(() => sound.play('moor', { level: 0.8 }));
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
          if (sunk.includes(own)) surface(sea, own, true, true);
          else if (isSeen(sea)) moor(sea, own, place, true);
        });
        state.shots[sea].forEach((cell) => pin(sea, cell, shipAt(state.fleets[sea], cell) >= 0));
      });
    }
    target = isVersus ? 1 - state.side : 1;
    isHiding = false;
    tell(true);
    if (kept) {
      settle(0);
      raise(true);
    }
    else {
      look(560);
      [0, 1].filter((sea) => !seas[sea].root.visible).forEach((sea) => {
        const { at, scale } = poseOf(sea, target);
        seat(sea, { at: isUpright ? [at[0] + 14, at[1]] : [(sea ? 1 : -1) * 22, 0], scale }, 0);
      });
      await settle(560);
      sound.foley?.([['mortar-turn', { level: 0.5 }]]);
      await raise();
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
      seas.forEach(({ tag, edge: { material } }, i) => {
        tag.element.toggleAttribute('data-target', i === sea);
        const [from, to] = [material.opacity, i === sea ? 0.85 : 0];
        if (from !== to) stage.tween(260, (part) => { material.opacity = from + (to - from) * part; });
      });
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
