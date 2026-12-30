import { inTurns } from '../base/model-parts.js';
import { blank } from '../base/table-stage.js';
import { THREE } from '../base/table-set.js';
import {
  begin, fit, giverOf, hand, HANDS, heldBy, isKeyed, itemsOf, leftOf, nextStep, openRoom, roomFor, unlock,
} from './rules-room.js';
import { CLUES } from './room-clues.js';
import { decorate } from './room-decor.js';
import { closeOf, sunOf, wholeOf } from './room-frame.js';
import { buildItem, shootItems } from './room-items.js';
import { createKit } from '../base/model-kit.js';
import { LOCKS } from './room-locks.js';
import { paintEmblems } from './room-paint.js';
import { createCouple, stageOf, viewOf } from './room-pair.js';
import { openWith } from './room-parts.js';
import { createPocket } from './room-pocket.js';
import { changesOf, gather } from './room-share.js';
import {
  buildDoor, buildHatch, buildHeart, buildShell, doorOf, outOf,
} from './room-shell.js';
import {
  DOOR, HATCH, originOf, sideOf, SIZES, spotOf as placeIn, THEMES,
} from './room-themes.js';
import { createTouch } from './room-touch.js';
import { createVeil } from './room-veil.js';
import {
  capital, clueOf, counted, emblemOf, hintFor, itemOf, lockOf, placeOf, tipOf,
} from './room-words.js';

const WEB = 2;
const MARGIN = 0.3;
const NEAR = 480;
const CROSS = 860;
const ASIDE = 3800;
const SPARKS = 12;
const WIND = 0.85;
const LOOSE = 9;
const QUICK = 0.4;
const SHOTS = 4;
const SHOT = 420;
const IDLE = 4000;
const BREATH = 16;
const LEGIBLE = 32;
const [EMBLEM, SWOLLEN] = [0.17, 2.2];
const TAU = Math.PI * 2;
const { wide, deep, tall } = SIZES;
const NOISES = ['arroyo', 'beads', 'campana', 'cloth', 'cork-pop', 'el-ah', 'ella-ah', 'glass-set', 'glass-tap', 'puff', 'rodar', 'snap', 'wood-creak'];
const nothing = () => {};
const mix = (from, to, part) => from + (to - from) * part;

let waiting;
function takeFile(level, isRehearsal) {
  const file = waiting?.level === level ? waiting : openRoom({ level, seed: Math.floor(Math.random() * 2 ** 31) });
  waiting = isRehearsal ? file : undefined;
  return file;
}
let lately = {};
function storeOf({ level, seed }) {
  const name = `${level} ${seed}`;
  if (lately.name !== name) lately = { name, store: [] };
  return lately.store;
}

async function play(ctx, kept) {
  const {
    stage, hands, sound, mode, level, press, say, showTurn, showCard, setBar, setSide, keep, reducedMotion, isRehearsal, spotOf, hideCard, link, seat: mine, friend, isFar, shared, pictures, data,
  } = ctx;
  const file = shared?.read().file ?? kept?.state.file ?? takeFile(level, isRehearsal);
  const store = storeOf(file);
  const isNew = link ? !link.match.step : !kept;
  let state = shared ? gather(file, shared.read()) : { ...begin(), ...kept?.state };
  let room = isFar ? mine : state.room ?? 0;
  const canCross = !isFar;
  const hear = isRehearsal ? nothing : (name, loud, rate, late) => sound.foley([[name, { level: loud, rate, late }]]);
  const themeAt = (at) => THEMES[file.places[at]];
  const themeOf = (item) => themeAt(roomFor(file, item));
  const items = itemsOf(file);

  let near;
  let chosen;
  let theirs;
  let aside = '';
  let isTheirNews = false;
  let isActing = true;
  let isGliding = false;
  let isOver = false;
  let isClosing = false;
  let isHolding = false;
  let theyHold = false;
  let travels = 0;
  const wound = [0, 0];

  const kit = createKit(stage, store);
  const veil = createVeil(kit);
  const decor = [];
  const shells = [];
  const hatches = [];
  const things = [];
  const goods = {};
  let door;
  let hearts;
  const names = file.locks.map(({ emblem }) => emblem);
  const emblems = { material: undefined, at: (name) => names.indexOf(name), count: names.length + 1 };

  store.portraits ??= await shootItems(stage, kit.skins, items, themeOf, file);
  const deviceWork = (at, spot, i, some) => () => {
    const lock = file.locks[some.id];
    const seat = placeIn(at, spot, i);
    const root = kit.group(shells[at].root, { at: seat.at, turn: [0, 0, seat.turn] });
    const sort = some.isClue ? 'clue' : 'lock';
    const isMissing = lock.need && lock.need.isClue === some.isClue && state.items[lock.need.item] !== 'used';
    const tools = {
      kit, stage, root, lock, theme: shells[at].theme, emblems, hear, solve: () => solved(lock), miss: () => missed(lock), changed: () => { if (near?.root === root && isFree()) refresh(); }, needsHere: Boolean(isMissing), isRehearsal,
    };
    const thing = (some.isClue ? CLUES[lock.clue] : LOCKS[lock.kind])(tools);
    things.push({
      id: `${sort}${lock.id}`, sort, lock, room: at, seat: { spot, i }, root, thing, focus: thing.focus, badge: tools.badge,
    });
    return kit.jobs();
  };
  await inTurns(stage, [
    () => { emblems.material = kit.print(paintEmblems(names)); },
    ...HANDS.flatMap((at) => [
      () => {
        shells[at] = buildShell(kit, at, themeAt(at), file.places[at]);
        return kit.jobs();
      },
      () => {
        hatches[at] = buildHatch(kit, shells[at], themeAt(at));
        return kit.jobs();
      },
      ...Object.entries(file.spots[at]).flatMap(([spot, list]) => list.flatMap((some, i) => (some ? [deviceWork(at, spot, i, some)] : []))),
      () => {
        decor[at] = decorate(kit, shells[at], { room: at, id: file.places[at], file, pictures: pictures ?? [] });
        return kit.jobs();
      },
    ]),
    () => {
      door = buildDoor(kit, shells[0], themeAt(0));
      hearts = HANDS.map((at) => buildHeart(kit, door.leaf, at));
      return kit.jobs();
    },
    ...items.map((item) => () => {
      goods[item] = buildItem(kit, stage.world, item, themeOf(item), file);
      goods[item].visible = false;
      return kit.jobs();
    }),
  ]);
  store.isMade = true;

  const sparkle = stage.keep(new THREE.MeshBasicMaterial({ color: '#ffe9a6' }));
  const sparkOf = new THREE.OctahedronGeometry(0.026, 0);
  const sparks = Array.from({ length: SPARKS }, () => {
    const mesh = stage.add(sparkOf, sparkle, { casts: false, gets: false });
    mesh.visible = false;
    return mesh;
  });
  function burst([x, y, z], reach = 0.42) {
    if (reducedMotion.matches) return;
    sparks.forEach((mesh, i) => {
      const angle = (i / SPARKS) * TAU + 0.3;
      const [lift, far] = [0.55 + ((i * 7) % 5) * 0.12, reach * (0.7 + ((i * 3) % 4) * 0.14)];
      mesh.visible = true;
      stage.tween(560, (part) => {
        const out = 1 - (1 - part) ** 3;
        mesh.position.set(x + Math.cos(angle) * far * out, y - 0.06 - Math.abs(Math.sin(angle)) * 0.06, z + Math.sin(angle) * far * out * lift + 0.05 * out);
        mesh.rotation.set(part * 4, part * 3 + i, 0);
        mesh.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, part * 1.15) * Math.PI)));
        if (part >= 1) mesh.visible = false;
      }, { delay: (i % 3) * 18 });
    });
  }

  const [spare, point] = [new THREE.Matrix4(), new THREE.Vector3()];
  function inWorld(group, at) {
    stage.world.updateWorldMatrix(true, true);
    return point.set(...at).applyMatrix4(spare.copy(stage.world.matrixWorld).invert().multiply(group.matrixWorld)).toArray();
  }
  const onPage = (group, at, size = 0.25) => {
    const spot = inWorld(group, at);
    return { ...spotOf(spot), size: Math.max(34, stage.perUnit(...spot) * size) };
  };

  const doorway = { id: 'door', sort: 'door', focus: { at: [0, -0.05, 1.04], size: [1.12, 1.3], tilt: 1.26 } };
  const wicket = { id: 'hatch', sort: 'hatch', focus: { at: [0, -0.05, HATCH.low + HATCH.tall / 2 + 0.08], size: [1.24, 1.2], tilt: 1.2 } };
  const seatOf = (place) => {
    if (place.sort === 'door') return { at: doorOf(sideOf(room)), turn: outOf(sideOf(room)) };
    if (place.sort === 'hatch') return { at: [doorOf(sideOf(room))[0], HATCH.at, 0], turn: outOf(sideOf(room)) };
    return place.seat;
  };
  const uncover = (seat) => {
    const own = [...decor[room], ...things.filter((some) => some.room === room && some !== near).map(({ root }) => root)];
    return veil.cover(veil.blocking(own, room, seat));
  };
  const clearView = () => {
    if (!near) return veil.cover([]);
    const { spot, i } = near.seat ?? {};
    return uncover({ ...(near.seat ? placeIn(room, spot, i) : seatOf(near)), focus: near.focus });
  };
  let swelling = 0;
  const legible = () => Math.min(SWOLLEN, Math.max(1, LEGIBLE / (EMBLEM * stage.perUnit(originOf(room), 0, tall * 0.4))));
  function swellBadges(to, long) {
    const own = swelling += 1;
    const list = things.filter(({ badge }) => badge).map(({ badge }) => ({ badge, from: badge.wide }));
    if (list.every(({ from }) => Math.abs(from - to) < 0.01)) return;
    stage.tween(long, (part) => { if (own === swelling) list.forEach(({ badge, from }) => { badge.wide = mix(from, to, part); }); });
  }
  const poseOf = () => (near ? closeOf(stage, room, seatOf(near), near.focus) : wholeOf(stage, room));
  const isFree = () => !isActing && !isGliding && !isOver;
  const coming = new Set();
  const heldHere = () => heldBy(state, room).filter((item) => !coming.has(item));
  const missing = (place) => {
    const need = place?.lock?.need;
    return need && need.isClue === (place.sort === 'clue') && state.items[need.item] !== 'used' ? need.item : undefined;
  };
  const fitsAt = (place, item) => (place?.sort === 'door' ? item === `half${room}` : Boolean(item) && missing(place) === item);
  const isBoth = () => HANDS.every((at) => isKeyed(state, at));

  function save() {
    if (isOver) return;
    if (!isFar) keep({ state: { file, ...state, room } });
    else if (shared) {
      const set = changesOf(file, shared.read(), state);
      if (Object.keys(set).length) shared.put({ ...set, spent: state.spent });
    }
  }

  const viewNow = () => `${near.thing.view?.() ?? 0}`;
  const nameOf = ({ sort, lock }) => ({ lock: () => lockOf(lock), clue: () => clueOf(lock), door: () => 'la puerta', hatch: () => 'la ventanilla' })[sort]();
  let barred;
  function showBar(buttons) {
    const key = JSON.stringify(buttons);
    if (key === barred) return;
    barred = key;
    const held = document.activeElement?.closest('.board-bar') && document.activeElement.dataset.id;
    setBar({ buttons });
    if (held) document.querySelector(`.board-bar [data-id="${held}"]:enabled`)?.focus({ preventScroll: true });
  }
  function noteOf() {
    if (aside) return aside;
    if (chosen) return `¿Dónde va ${itemOf(chosen)}?`;
    if (near?.sort === 'hatch') return heldHere().length ? 'Toca lo que quieras pasar' : 'Por aquí se pasan cosas al otro cuarto';
    if (near?.sort === 'door') {
      if (isBoth()) return 'Las dos mitades, a la vez';
      return isKeyed(state, room) ? 'Falta la mitad del otro lado' : 'Le falta media llave';
    }
    if (near) {
      if (state.opened[near.lock.id]) return near.sort === 'lock' ? 'Ya está abierto' : `El candado ${emblemOf(near.lock)} ya está abierto`;
      const item = missing(near);
      if (item) return `Le falta ${itemOf(item)}`;
      return near.sort === 'lock' ? `Candado ${emblemOf(near.lock)}` : `Pista del candado ${emblemOf(near.lock)}`;
    }
    if (theirs) return theirs;
    const left = leftOf(file, state);
    if (left) return `${left === 1 ? 'Falta' : 'Faltan'} ${counted(left, 'candado', 'candados')}`;
    return isBoth() ? 'Falta abrir la puerta' : 'Faltan las medias llaves en la puerta';
  }
  function refresh() {
    if (isOver) return;
    const held = heldHere();
    if (chosen && !held.includes(chosen)) chosen = undefined;
    pocket.show({ items: held, chosen, isOff: !isFree() });
    showTurn({ mode: shared ? mode : 'solo', isBig: true, who: WEB, title: capital(near ? nameOf(near) : placeOf(file, room)), note: noteOf() });
    const item = near && [missing(near), near.sort === 'door' && `half${room}`].find((some) => some && held.includes(some));
    const cross = { id: 'cross', label: near?.sort === 'door' ? 'Ir al otro lado' : 'Ir al otro cuarto' };
    const isShootable = canCross && near?.sort === 'clue' && !missing(near) && !state.opened[near.lock.id];
    const hasShot = isShootable && pocket.viewOf(near.lock.id) === viewNow();
    if (!near) {
      showBar([
        { id: 'hint', label: 'Pista' }, ...(chosen ? [{ id: 'pass', label: 'Pasar por la ventanilla', isMain: true }] : canCross ? [{ ...cross, isMain: true }] : []),
      ]);
    } else {
      showBar([
        { id: 'back', label: 'Ver todo', isMain: !item && !(canCross && ['door', 'clue'].includes(near.sort)) },
        ...(near.lock && !state.opened[near.lock.id] ? [{ id: 'hint', label: 'Pista' }] : []),
        ...(item ? [{ id: 'fit', label: `Poner ${itemOf(item)}`, isMain: true }] : []),
        ...(isShootable && !hasShot ? [{ id: 'shot', label: 'Tomar foto', isMain: true }] : []),
        ...(canCross && (near.sort === 'door' || (near.sort === 'clue' && !isShootable) || hasShot) ? [{ ...cross, isMain: !item }] : []),
      ]);
    }
    hands.refresh();
  }
  async function tellAside(text, long = ASIDE, isTheirs = false) {
    aside = text;
    isTheirNews = isTheirs;
    say(`${text}.`);
    refresh();
    await stage.wait(long);
    if (aside !== text) return;
    aside = '';
    refresh();
  }

  const known = new Set();
  let pointed;
  function tellPlace() {
    if (!shared || pointed === near?.id) return;
    pointed = near?.id;
    shared.touch({ at: near?.id ?? null });
  }
  async function go(next, long = NEAR) {
    touch.letGo();
    travels += 1;
    const own = travels;
    if (near !== next) hear('cloth', 0.16, next ? 1.25 : 1.05);
    near = next;
    if (next && !isTheirNews) aside = '';
    chosen = next && !fitsAt(next, chosen) ? undefined : chosen;
    isGliding = true;
    pocket.foldPhotos();
    const text = next && !known.has(next.id) && !(next.lock && state.opened[next.lock.id]) && !missing(next) && tipOf(next, { isBoth: isBoth(), canCross });
    pocket.tell(text);
    if (text) known.add(next.id);
    refresh();
    tellPlace();
    clearView();
    if (next) swellBadges(1, long);
    await stage.glide(poseOf(), long);
    if (own !== travels) return false;
    isGliding = false;
    if (!next) swellBadges(legible(), 220);
    refresh();
    return true;
  }
  const back = () => go(undefined);

  const placesHere = () => [...things.filter((some) => some.room === room), doorway, wicket];
  function wholeGrips() {
    const side = sideOf(room);
    return placesHere().map((place) => {
      if (place.sort === 'door') return { id: place.id, at: [doorOf(side)[0], DOOR.at, 0.35], tall: 1.4, r: 0.46, label: () => 'La puerta', tap: () => approach(place) };
      if (place.sort === 'hatch') return { id: place.id, at: [doorOf(side)[0], HATCH.at, HATCH.low + 0.2], tall: 0.3, r: 0.38, label: () => 'La ventanilla', tap: () => approach(place) };
      const { at: [x, y, z], size: [across, up] } = place.focus;
      const isOpened = place.sort === 'lock' && state.opened[place.lock.id];
      return {
        id: place.id, at: [x, y, z - up * 0.28], tall: up * 0.56, r: across * 0.36, within: place.root, label: () => `${capital(nameOf(place))}, ${place.sort === 'lock' ? 'candado' : 'pista'} ${emblemOf(place.lock)}${isOpened ? ', ya abierto' : ''}`, tap: () => approach(place),
      };
    });
  }
  function nearGrips() {
    const held = heldHere();
    const item = missing(near);
    const extra = item && held.includes(item) ? [{ id: 'fit', at: near.thing.fitAt.at, within: near.thing.fitAt.group, r: 0.2, label: () => `Poner ${itemOf(item)}`, tap: () => fitIn(item) }] : [];
    if (near.sort === 'door') {
      const half = `half${room}`;
      if (held.includes(half)) return [{ id: 'fit', ...onHeart(), label: () => 'Poner la media llave', tap: () => fitIn(half) }];
      if (!isBoth()) return [];
      return [{ id: 'turn', ...onHeart(), isEverywhere: true, label: () => 'Girar la media llave', press: () => holdHeart(true), end: () => holdHeart(false), hold: () => holdHeart(true, true) }];
    }
    if (near.sort === 'hatch') return [];
    return [...extra, ...near.thing.grips()];
  }
  const onHeart = () => ({ at: hearts[room].fitAt.at, within: hearts[room].fitAt.group, r: 0.24 });
  const empty = [];
  const touch = createTouch(stage, hands, {
    read: () => ({ root: near?.root ?? shells[room].root, grips: () => (isFree() ? (near ? nearGrips() : wholeGrips()) : empty) }),
    heard: () => (near?.sort === 'clue' && isFree() ? refresh() : hands.refresh()),
    onLeave() {
      if (near && isFree()) back();
      else if (chosen) {
        chosen = undefined;
        refresh();
      }
    },
    onMiss(spot) {
      if (!isFree()) return;
      if (!near) {
        if (!chosen) return;
        chosen = undefined;
        refresh();
        return;
      }
      const { center } = poseOf();
      const middle = center.map((value) => value / stage.view.scale);
      const { x, y } = stage.project(...middle);
      const unit = stage.perUnit(...middle);
      const [across, up] = near.focus.size;
      if (Math.abs(spot.x - x) > unit * across * 0.6 || Math.abs(spot.y - y) > unit * up * 0.6) back();
    },
  });

  async function approach(place) {
    if (!isFree()) return;
    const item = chosen;
    if (item && place.sort === 'hatch') {
      await pass(item);
      return;
    }
    const isHere = await go(place);
    if (!isHere || !item) return;
    if (fitsAt(place, item)) await fitIn(item);
    else if (place.sort !== 'hatch') refuse(item);
  }
  function refuse(item) {
    hear('wood-knock', 0.4, 0.8);
    chosen = undefined;
    tellAside(`Aquí no va ${itemOf(item)}`, 2400);
  }
  function useItem(item) {
    sound.wake();
    if (!isFree()) return;
    if (near?.sort === 'hatch') pass(item);
    else if (near && fitsAt(near, item)) fitIn(item);
    else if (near) refuse(item);
    else {
      chosen = chosen === item ? undefined : item;
      aside = '';
      hear('snap', 0.4, chosen ? 1.1 : 0.9);
      refresh();
    }
  }

  async function fitIn(item, from) {
    if (!isFree()) return;
    const place = near;
    isActing = true;
    chosen = undefined;
    refresh();
    const heart = hearts[room];
    const { group, at } = place.sort === 'door' ? heart.fitAt : place.thing.fitAt;
    await pocket.give(item, onPage(group, at), from);
    state = fit(file, state, item);
    save();
    if (place.sort === 'door') await seatHalf(room);
    else {
      hear('fit', 0.7);
      await place.thing.fit(false);
    }
    burst(inWorld(group, at), 0.3);
    hear('spark', 0.35, 1.2);
    isActing = false;
    known.delete(place.id);
    const text = tipOf(place, { isBoth: isBoth(), canCross });
    if (text) {
      pocket.tell(text);
      known.add(place.id);
    }
    refresh();
  }
  async function seatHalf(half, isQuick) {
    hearts.forEach(({ halves }) => { halves[half].visible = true; });
    if (isQuick) return;
    hear('snap', 0.8, 0.9);
    hear('latch', 0.4, 1.2, 0.08);
    await stage.tween(260, (part) => hearts.forEach(({ halves }) => { halves[half].position.y = -0.012 - 0.12 * (1 - part) ** 2; }));
  }

  async function popOut(item, nook) {
    const good = goods[item];
    const from = inWorld(nook.group, nook.at);
    const face = stage.view.turn;
    const toward = [Math.sin(face) * 0.34, -Math.cos(face) * 0.34];
    good.visible = true;
    hear('spark', 0.5);
    hear('puff', 0.3, 1.2);
    let hasBurst = false;
    await stage.tween(620, (part) => {
      const out = 1 - (1 - part) ** 3;
      good.position.set(from[0] + toward[0] * out, from[1] + toward[1] * out, from[2] + 0.34 * out + Math.sin(part * Math.PI) * 0.1);
      good.rotation.z = face + (1 - out) * -TAU * 0.9;
      good.scale.setScalar(0.35 + 0.85 * out);
      if (part > 0.4 && !hasBurst) {
        hasBurst = true;
        burst(good.position.toArray());
      }
    }, { ease: (part) => part });
    await stage.wait(reducedMotion.matches ? 60 : 380);
    const start = { ...spotOf(good.position.toArray()), size: Math.max(40, stage.perUnit(...good.position.toArray()) * 0.36 * 1.2) };
    good.visible = false;
    stage.stir();
    hear('cloth', 0.2, 1.4);
    await pocket.take(item, start);
    hear('wood-place', 0.35, 1.3);
  }
  const misses = {};
  function missed(lock) {
    misses[lock.id] = (misses[lock.id] ?? 0) + 1;
    if (near?.id !== `lock${lock.id}`) return;
    if (lock.kind === 'safe' && misses[lock.id] === 1) pocket.tell('Así no abre. Toca la palanca para borrar los números.');
    if (misses[lock.id] % 3 !== 2) return;
    pocket.tell(`Así no abre. ${capital(clueOf(lock))}, en ${placeOf(file, 1 - lock.room)}, ${/^l[oa]s /.test(clueOf(lock)) ? 'tienen' : 'tiene'} la pista.`);
  }
  const settleBadges = (id, isQuick) => things.forEach((some) => { if (some.lock.id === id) some.badge?.settle(isQuick); });
  async function solved(lock) {
    if (state.opened[lock.id] || isOver) return;
    const place = things.find((some) => some.id === `lock${lock.id}`);
    isActing = true;
    pocket.tell();
    const { gives } = lock;
    coming.add(gives);
    state = unlock(file, state, lock.id);
    save();
    hear('campana', 0.4, 1.25);
    settleBadges(lock.id);
    refresh();
    await place.thing.open(false);
    await stage.wait(reducedMotion.matches ? 40 : 160);
    await popOut(gives, place.thing.nook);
    coming.delete(gives);
    pocket.dropPhotos(lock.id);
    refresh();
    await stage.wait(reducedMotion.matches ? 60 : 260);
    isActing = false;
    tellAside(`Aquí estaba ${itemOf(gives)}`);
    if (near === place) await back();
  }

  const swing = (at, to) => hatches[at].leaves.map(({ hinge, way }) => openWith({ stage }, hinge, 'z', way * to, { long: 420 }));
  async function ring(at) {
    const { bell } = hatches[at];
    hear('campana', 0.55, 1.7);
    hear('campana', 0.35, 1.72, 0.16);
    await stage.tween(620, (part) => { bell.rotation.y = Math.sin(part * 22) * 0.5 * (1 - part); }, { ease: (part) => part });
  }
  async function openHatch() {
    shells.forEach(({ root }) => { root.visible = true; });
    hear('wood-creak', 0.35, 1.3);
    await Promise.all(HANDS.flatMap((at) => swing(at, 1.7)));
  }
  async function closeHatch() {
    hear('wood-clack', 0.45, 1.15, 0.16);
    await Promise.all(HANDS.flatMap((at) => swing(at, 0)));
    shells.forEach(({ root }, at) => { root.visible = at === room; });
    stage.stir();
  }
  const through = (item, from, to, long = 460) => {
    const good = goods[item];
    const { frame } = hatches[room];
    const [low, high] = [[0, from, -0.12], [0, to, -0.12]].map((at) => inWorld(frame, at));
    good.visible = true;
    good.scale.setScalar(1);
    good.rotation.z = outOf(sideOf(room));
    return stage.tween(long, (part) => { good.position.set(...low.map((value, i) => mix(value, high[i], part))); });
  };
  async function pass(item, from) {
    if (!isFree() || !item) return;
    touch.letGo();
    isActing = true;
    chosen = undefined;
    const wasNear = near?.sort === 'hatch';
    near = wicket;
    pocket.tell();
    refresh();
    clearView();
    swellBadges(1, NEAR);
    if (!wasNear) await stage.glide(poseOf(), NEAR);
    await openHatch();
    await pocket.give(item, onPage(hatches[room].frame, [0, -0.3, -0.12], 0.27), from);
    hear('scrape', 0.3, 1.2);
    await through(item, -0.3, 0.5);
    goods[item].visible = false;
    state = hand(state, item);
    save();
    await closeHatch();
    ring(room);
    isActing = false;
    tellAside(`${capital(itemOf(item))} ya está en ${placeOf(file, 1 - room)}`);
    if (!heldHere().length || !wasNear) await back();
  }
  async function receive(item) {
    const text = `${friend} te pasó ${itemOf(item)}`;
    ring(room);
    const { frame } = hatches[room];
    if (near || !isFree()) {
      const { x, y } = spotOf(inWorld(frame, [0, -0.3, 0]));
      const size = 54;
      const { innerWidth, innerHeight } = globalThis;
      tellAside(text, ASIDE, true);
      await pocket.take(item, { x: Math.min(innerWidth + size, Math.max(-size, x)), y: Math.min(innerHeight * 0.7, Math.max(80, y)), size });
      coming.delete(item);
      refresh();
      return;
    }
    isActing = true;
    tellAside(text, ASIDE, true);
    await openHatch();
    await through(item, 0.5, -0.34);
    goods[item].visible = false;
    await pocket.take(item, onPage(frame, [0, -0.34, -0.12], 0.27));
    coming.delete(item);
    await closeHatch();
    isActing = false;
    refresh();
  }

  async function cross() {
    if (isActing || isOver || !canCross) return;
    touch.letGo();
    travels += 1;
    isGliding = false;
    isActing = true;
    chosen = undefined;
    const from = room;
    const isDoor = near?.sort === 'door';
    room = 1 - room;
    near = undefined;
    pocket.tell();
    pocket.foldPhotos();
    shells[room].root.visible = true;
    refresh();
    clearView();
    hear('cloth', 0.3, 0.9);
    [0.1, 0.3, 0.5, 0.7].forEach((late, i) => hear('wood-knock', 0.14, i % 2 ? 1.3 : 1.15, late));
    const [sun, next] = [sunOf(from), sunOf(room)];
    const [here, there] = [originOf(from), originOf(room)];
    const swell = (at, part) => shells[at].root.scale.setScalar(Math.max(0.001, part * part * (3 - 2 * part)));
    await stage.glide(wholeOf(stage, room), CROSS, {
      onStep(part) {
        stage.shine(sun.map((value, i) => mix(value, next[i], part)), [mix(here, there, part), 0]);
        swell(room, Math.min(1, part / 0.42));
        swell(from, Math.min(1, (1 - part) / 0.42));
      },
    });
    shells[from].root.visible = false;
    HANDS.forEach((at) => swell(at, 1));
    stage.stir();
    if (!isDoor) swellBadges(legible(), 220);
    if (isDoor) {
      near = doorway;
      clearView();
      await stage.glide(poseOf(), NEAR);
    }
    isActing = false;
    save();
    refresh();
  }

  const pull = () => {
    const own = wound[room];
    const other = isFar ? theyHold && wound[1 - room] > 0.9 : wound[1 - room] > 0.02;
    return own >= 1 && other;
  };
  let stopWind;
  let sinceTick = 0;
  let hasTold = false;
  let releaseAt = 0;
  function drawWind() {
    hearts.forEach((heart) => {
      HANDS.forEach((half) => heart.wind(half, wound[half]));
    });
    hearts[room].dial.rotation.y = wound[room] * 1.15;
    hearts[1 - room].dial.rotation.y = wound[1 - room] * 1.15;
  }
  function windOn(passed) {
    const isAlone = !isFar;
    HANDS.forEach((half) => {
      const isTurning = half === room ? isHolding : isFar && theyHold;
      const by = isTurning ? passed / WIND : -passed / (isAlone ? LOOSE : QUICK);
      wound[half] = Math.min(1, Math.max(0, wound[half] + by));
    });
    if (releaseAt && performance.now() > releaseAt) holdHeart(false);
    sinceTick += passed;
    if (sinceTick > (isHolding ? 0.11 : 0.55) && wound.some((value) => value > 0 && value < 1)) {
      sinceTick = 0;
      hear('button', isHolding ? 0.32 : 0.2, isHolding ? 0.9 + wound[room] * 0.6 : 1.5);
    }
    if (wound[room] >= 1 && isHolding && !hasTold) {
      hasTold = true;
      hear('latch', 0.6, 1.1);
      if (isFar) shared.put({ [`h${room}`]: 1 });
      else if (!pull()) {
        holdHeart(false);
        pocket.tell('Se está soltando: corre a girar la otra mitad.', 6000);
      }
    }
    drawWind();
    if (pull() && !isClosing && !(isFar && mine)) {
      isClosing = true;
      stopWind?.();
      stopWind = undefined;
      shared?.end({ closed: 1, spent: state.spent, h0: null, h1: null });
      close();
      return;
    }
    if (!isHolding && !theyHold && wound.every((value) => !value)) {
      stopWind?.();
      stopWind = undefined;
    }
  }
  function startWind() { stopWind ??= stage.live(windOn); }
  function holdHeart(isOn, isKey = false) {
    if (isOver || isClosing || !isBoth()) return;
    isHolding = isOn;
    releaseAt = isOn && isKey ? performance.now() + (isFar ? 9000 : 1400) : 0;
    if (isOn) {
      hasTold = false;
      hear('rattle', 0.4, 1.1);
      startWind();
    } else if (isFar && shared.read()[`h${room}`]) shared.put({ [`h${room}`]: null });
  }

  function takeShot() {
    if (!isFree() || near?.sort !== 'clue') return;
    const { lock, focus } = near;
    const middle = poseOf().center.map((value) => value / stage.view.scale);
    const { x, y } = stage.project(...middle);
    const canvas = stage.renderer.domElement;
    const side = Math.min(canvas.clientWidth, canvas.clientHeight, Math.max(...focus.size) * stage.perUnit(...middle) * 1.04);
    const finer = canvas.width / canvas.clientWidth;
    stage.render();
    const shot = blank(SHOT, SHOT, (brush) => {
      brush.fillStyle = '#f4cadb';
      brush.fillRect(0, 0, SHOT, SHOT);
      brush.imageSmoothingQuality = 'high';
      brush.drawImage(canvas, (x - side / 2) * finer, (y - side / 2) * finer, side * finer, side * finer, 0, 0, SHOT, SHOT);
    });
    hear('snap', 0.7, 1.3);
    hear('latch', 0.35, 1.6, 0.07);
    hear('paper-tick', 0.5, 1, 0.24);
    pocket.addPhoto(lock.id, viewNow(), shot, emblemOf(lock), SHOTS);
    refresh();
    pocket.tell(near.thing.isRead() ? 'La foto se queda contigo en los dos cuartos. Tócala para verla grande.' : 'Ya tienes la foto, pero aquí todavía falta algo por ver.', 4200);
    say(`Foto de la pista ${emblemOf(lock)}.`);
  }

  const pocket = createPocket(store.portraits, {
    reducedMotion,
    onPick: useItem,
    onAim({ x, y }) {
      if (!isFree()) return false;
      const { left, top } = stage.renderer.domElement.getBoundingClientRect();
      if (near) return near.sort === 'lock' || near.sort === 'clue' || near.sort === 'door' || near.sort === 'hatch' ? 'yes' : 'no';
      return touch.find({ x: x - left, y: y - top }) ? 'yes' : 'no';
    },
    onDrop(item, from) {
      if (!isFree()) return false;
      if (near?.sort === 'hatch') {
        pass(item, from);
        return true;
      }
      if (near) {
        if (fitsAt(near, item)) {
          fitIn(item, from);
          return true;
        }
        refuse(item);
        return false;
      }
      const { left, top } = stage.renderer.domElement.getBoundingClientRect();
      const grip = touch.find({ x: from.x - left, y: from.y - top });
      const place = grip && placesHere().find(({ id }) => id === grip.id);
      if (!place) return false;
      if (place.sort === 'hatch') {
        pass(item, from);
        return true;
      }
      chosen = item;
      approach(place);
      return false;
    },
  });

  let couple;
  const callCouple = () => {
    couple ??= createCouple(kit, {
      hear,
      async inTurns(make) {
        const steps = make();
        await inTurns(stage, [function next() { return steps.next().done ? undefined : [next]; }], BREATH);
      },
    }).then(async (pair) => {
      await stage.bound(stage.renderer.compileAsync(stage.scene, stage.camera).catch(nothing));
      return pair;
    }).catch((problem) => {
      console.warn(problem);
      return undefined;
    });
    return couple;
  };
  async function finish() {
    isOver = true;
    isActing = true;
    touch.letGo();
    hands.end();
    hideCard();
    pocket.tell();
    aside = '';
    keep();
    setBar();
    barred = undefined;
    showTurn({ mode });
    if (near !== doorway) {
      near = doorway;
      clearView();
      await stage.glide(poseOf(), NEAR);
    }
    const turns = hearts.map(({ dial }) => dial.rotation.y);
    [wound[0], wound[1]] = [1, 1];
    drawWind();
    hear('latch', 0.9, 0.9);
    [0, 0.12, 0.26, 0.42].forEach((late, i) => hear('tine', 0.7, [1, 1.26, 1.5, 2][i], late));
    await stage.tween(620, (part) => hearts.forEach(({ dial }, i) => { dial.rotation.y = mix(turns[i], TAU, part); }));
    burst(inWorld(hearts[room].fitAt.group, [0, -0.1, 0]), 0.5);
    hear('wood-low', 0.8, 0.8);
    const pair = await stage.bound(callCouple());
    shells.forEach(({ root }) => { root.visible = true; });
    const { width, height } = stage.view;
    const isUpright = height > width;
    const { inset } = stage.view;
    near = undefined;
    if (pair) uncover(stageOf(stage, room));
    else clearView();
    swellBadges(1, 0);
    const goal = { ...viewOf(stage, room), inset: isUpright ? [inset[0], 8, height * 0.4, 8] : [inset[0], 8, 16, Math.min(width * 0.42, 560)] };
    hear('wood-creak', 0.7, 0.85);
    shells[room].stops.visible = false;
    const moving = stage.glide(goal, reducedMotion.matches ? 0 : 1250);
    openWith({ stage }, door.hinge, 'z', door.turn + (room ? -1 : 1) * 1.5, { long: 1100, delay: 120, isQuick: reducedMotion.matches });
    if (pair) {
      const met = pair.start({ room, still: reducedMotion.matches, wait: 0.75 });
      stage.live((passed) => pair.move(passed, reducedMotion.matches));
      if (!reducedMotion.matches) {
        hear('el-ah', 0.5, 1, 0.5);
        hear('ella-ah', 0.5, 1, 0.75);
      }
      await met;
    } else await moving;
    const aid = state.hints ? `con ${counted(state.hints, 'pista', 'pistas')}` : 'sin pistas';
    const own = data?.habitacion?.final;
    const left = leftOf(file, state);
    const side = sideOf(room);
    return {
      winner: 0, at: [originOf(room) + side * 2, -0.5, 1.9], title: 'La puerta está abierta', again: 'Otra habitación', look: 'Ver el cuarto', time: state.spent, timeOf: level, isClean: !state.hints, aid, text: typeof own === 'string' && own.trim() ? own.trim() : left ? `${left === 1 ? 'Quedó' : 'Quedaron'} ${counted(left, 'candado', 'candados')} sin abrir, pero ya no ${left === 1 ? 'hacía' : 'hacían'} falta.` : `Entre ${placeOf(file, 0)} y ${placeOf(file, 1)} ya no hay nada cerrado.`,
    };
  }

  async function giveHint() {
    if (!isFree()) return;
    isActing = true;
    touch.letGo();
    refresh();
    const step = nextStep(file, state, room, near?.lock && !state.opened[near.lock.id] ? near.lock.id : undefined);
    const isLock = step.sort === 'lock';
    let depth = isLock ? Math.max(0, (state.helped[step.lock.id] ?? 0) - 1) : 0;
    for (;;) {
      if (isLock && (state.helped[step.lock.id] ?? 0) <= depth) {
        state = { ...state, hints: state.hints + 1, helped: { ...state.helped, [step.lock.id]: depth + 1 } };
        save();
      }
      const { title, text, isLast } = hintFor(file, step, depth);
      const answer = await showCard({ title, text, buttons: [['close', 'Entendido'], ...(isLast ? [] : [['more', depth ? 'Ver la solución' : 'Otra pista']])] });
      if (answer !== 'more') break;
      depth += 1;
    }
    isActing = false;
    if (!isOver) refresh();
  }

  let close = nothing;
  const closed = new Promise((resolve) => { close = resolve; });
  function listen(flat, by) {
    if (isOver) return;
    state.spent = Math.max(state.spent, flat.spent ?? 0);
    if (flat.closed !== undefined) {
      if (isClosing) return;
      isClosing = true;
      stopWind?.();
      stopWind = undefined;
      hideCard();
      close();
      return;
    }
    const other = 1 - room;
    theyHold = Boolean(flat[`h${other}`]);
    if (theyHold) startWind();
    const before = state;
    const next = gather(file, flat);
    const came = items.filter((item) => next.items[item] === room && (before.items[item] === other || (before.items[item] === undefined && giverOf(file, item).room === other)));
    came.forEach((item) => coming.add(item));
    state = { ...next, spent: state.spent, hints: Math.max(before.hints, next.hints) };
    file.locks.forEach(({ id, room: at }) => {
      if (!next.opened[id] || before.opened[id]) return;
      if (at !== room) things.find((some) => some.id === `lock${id}`).thing.open(true);
      settleBadges(id, at !== room && near?.lock?.id !== id);
    });
    if (isKeyed(next, other) && !isKeyed(before, other)) seatHalf(other);
    refreshSoon();
    came.forEach(receive);
    if (by !== 1 - mine) return;
    const opened = file.locks.find(({ id }) => next.opened[id] && !before.opened[id]);
    const used = items.find((item) => next.items[item] === 'used' && before.items[item] !== 'used');
    if (opened) tellAside(`${friend} abrió ${lockOf(opened)} y encontró ${itemOf(opened.gives)}`, ASIDE, true);
    else if (used && !came.length) tellAside(used.startsWith('half') ? `${friend} puso su media llave` : `${friend} ya puso ${itemOf(used)}`, ASIDE, true);
    else if (next.hints > before.hints) tellAside(`${friend} pidió una pista`, ASIDE, true);
  }
  const refreshSoon = () => { if (!isOver) refresh(); };
  function heed({ at }) {
    const place = at && [...things, doorway, wicket].find(({ id }) => id === at);
    const next = !place ? undefined : `${friend} ${place.lock ? 'mira' : 'está en'} ${nameOf(place)}`;
    if (next === theirs) return;
    theirs = next;
    refreshSoon();
  }

  for (const { sort, lock, thing, badge } of things) {
    if (!state.opened[lock.id]) continue;
    badge?.settle(true);
    if (sort === 'lock') await thing.open(true);
    else thing.finish?.();
  }
  HANDS.forEach((half) => { if (isKeyed(state, half)) seatHalf(half, true); });
  shells.forEach(({ root }, at) => { root.visible = at === room; });
  stage.shine(sunOf(room), [originOf(room), 0]);
  setSide(pocket.root);
  await stage.glide(poseOf());
  swellBadges(legible(), 0);
  refresh();
  await stage.compile();
  if (isRehearsal) return undefined;

  sound.stock(NOISES);
  const now = stage.session;
  let seen = `${stage.view.width} ${stage.view.height}`;
  const watcher = new ResizeObserver(() => {
    if (now !== stage.session) {
      watcher.disconnect();
      return;
    }
    const canvas = stage.renderer.domElement;
    const next = `${canvas.clientWidth} ${canvas.clientHeight}`;
    if (next === seen || !canvas.clientWidth) return;
    seen = next;
    requestAnimationFrame(() => {
      if (now !== stage.session || isOver) return;
      stage.glide(poseOf());
      if (!near) swellBadges(legible(), 0);
      hands.refresh();
    });
  });
  watcher.observe(stage.renderer.domElement);

  if (!isFar) save();
  shared?.follow({ changed: listen, touched: heed, left() { heed({}); } });
  if (shared) listen(shared.read());
  if (isNew && !isClosing) {
    const [one, other] = [room, 1 - room].map((at) => placeOf(file, at));
    await showCard({
      title: 'La puerta está cerrada',
      text: isFar ? `Tú estás en ${one} y ${friend} en ${other}. Hay que abrirla entre los dos.` : `Hay que abrirla, y para eso hacen falta los dos cuartos: ${one} y ${other}.`,
      note: isFar ? 'Cada candado tiene un dibujo. Su pista está en el otro cuarto, junto al mismo dibujo: cuéntense lo que ven.' : 'Cada candado tiene un dibujo. Su pista está en el otro cuarto, junto al mismo dibujo.',
      buttons: [['start', 'Empezar']],
    });
  }
  isActing = false;
  if (isClosing) return finish();
  touch.roam();
  refresh();
  if (isNew) pocket.tell('Toca un mueble para verlo de cerca.');
  stage.wait(IDLE).then(callCouple);
  (async () => {
    for (;;) {
      await stage.wait(1000);
      if (!document.hidden && !isOver) state.spent += 1000;
    }
  })();
  for (;;) {
    const id = await Promise.race([press('hint', 'pass', 'cross', 'back', 'fit', 'shot'), closed]);
    if (isClosing) return finish();
    if (id === 'hint') await giveHint();
    else if (id === 'back') {
      if (!isActing) back();
    } else if (id === 'pass') pass(chosen);
    else if (id === 'cross') cross();
    else if (id === 'fit') fitIn(near?.sort === 'door' ? `half${room}` : missing(near));
    else if (id === 'shot') takeShot();
    if (isClosing) return finish();
  }
}

export default {
  thick: MARGIN,
  tilt: [0.72, 0.98],
  hasSign: true,
  isLate: true,
  bar: ['Pista', 'Ir al otro cuarto'],
  rules: {},
  scene: { from: sunOf(0) },
  deal: async ({ level }) => ({ file: takeFile(level) }),
  frame: () => ({ size: [wide + MARGIN, deep + MARGIN, tall], at: [0, 0] }),
  play,
};
