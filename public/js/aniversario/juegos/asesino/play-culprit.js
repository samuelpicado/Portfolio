import { planOf, SHARED } from './culprit-clues.js';
import {
  dollWork, dress, portray, seat, skinsOf,
} from './culprit-dolls.js';
import {
  createMarks, drawGlyphs, paintFloor, paintRim, paintSigns, RIM,
} from './culprit-paint.js';
import {
  centerOf, furnish, raiseWalls, riseOf, scatter, seatsOf, signsOf, WALL,
} from './culprit-props.js';
import { createHeap, hoop, orb } from './culprit-parts.js';
import { PEOPLE } from './culprit-people.js';
import { KINDS } from './culprit-scenes.js';
import {
  beginCase, changesOf, gather, publicOf, readNotes, remember, takeBack, writeNotes,
} from './culprit-share.js';
import {
  createSheet, letterOf, motiveOf, nameOf, roomOf, titleOf, weaponOf,
} from './culprit-sheet.js';
import {
  fitsAlone, hint, LEVELS, think,
} from './rules-culprit.js';
import { THREE, tray } from '../base/table-set.js';

const WEB = 2;
const THICK = 0.5;
const BINS = ['matte', 'metal', 'gloss'];
const PLACE = 'aniversario-casos';
const CLOSED = 3;
const MISSED = 2;
const MANY = 80;
const SHOWN = 2100;
const OUT = -1;
const SHORT = 7;
const ASIDE = 3800;
const LATE = 420;
const HELD = 0.55;
const nothing = () => {};
const stay = (promise) => promise;
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const count = (value, one, more) => `${value} ${value === 1 ? one : more}`;
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0]);

const readPast = () => {
  try { return JSON.parse(localStorage.getItem(PLACE)) ?? {}; } catch { return {}; }
};
let waiting;
async function takeCase({
  level, ponder, isRehearsal, bound = stay,
}) {
  const past = readPast();
  const known = past[level] ?? [];
  const file = waiting?.level === level ? waiting : await bound(ponder({ level, seed: Math.floor(Math.random() * 2 ** 31), past: known }));
  waiting = isRehearsal ? file : undefined;
  if (!isRehearsal) {
    try { localStorage.setItem(PLACE, JSON.stringify({ ...past, [level]: [file.scene, ...known.filter((id) => id !== file.scene)].slice(0, 2) })); } catch {}
  }
  return file;
}

async function inTurns(stage, jobs) {
  const waiting = [...jobs];
  let since = 0;
  while (waiting.length) {
    if (performance.now() - since > SHORT) {
      await stage.wait(0);
      since = performance.now();
    }
    const more = waiting.shift()();
    if (Array.isArray(more)) waiting.unshift(...more);
  }
}

let made;
async function build(stage, file) {
  const name = `${file.scene} ${file.cast}`;
  if (made?.name === name) return made;
  const plan = planOf(file.scene);
  const heap = createHeap();
  const house = {};
  const people = [];
  await inTurns(stage, [
    ...furnish(heap, plan),
    ...raiseWalls(heap, plan),
    () => scatter(heap, plan),
    ...BINS.map((bin) => () => heap.work(bin, (geometry) => { house[bin] = geometry; })),
    ...file.cast.flatMap((id) => dollWork(id, (parts) => people.push(parts))),
  ]);
  made = {
    name, plan, house, people,
  };
  return made;
}

function buildCage() {
  const heap = createHeap();
  const { put } = heap;
  const bar = new THREE.CapsuleGeometry(0.017, 0.98, 2, 7).rotateX(Math.PI / 2);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    put(bar, '#ffd27a', [Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, 0.5], { bin: 'metal' });
    for (let k = 1; k < 5; k += 1) {
      const lift = (k / 5) * (Math.PI / 2);
      put(orb(0.022, 7), '#ffd27a', [Math.cos(angle) * 0.4 * Math.cos(lift), Math.sin(angle) * 0.4 * Math.cos(lift), 1 + Math.sin(lift) * 0.22], { bin: 'metal' });
    }
  }
  [[0.03, 0.024], [0.52, 0.017], [1, 0.024]].forEach(([z, thick]) => put(hoop(0.4, thick, 34), '#ffd27a', [0, 0, z], { bin: 'metal' }));
  put(orb(0.05, 14), '#ffd27a', [0, 0, 1.23], { bin: 'metal' });
  put(hoop(0.075, 0.017, 18), '#ffd27a', [0, 0, 1.33], { turn: [Math.PI / 2, 0, 0], bin: 'metal' });
  return heap.build('metal');
}

async function setScene(stage, plan, house, skins, isUpright) {
  const { size, id } = plan;
  const whole = size + RIM * 2;
  let clear;
  const lay = (side, material, options) => stage.add(new THREE.PlaneGeometry(side, side), stage.keep(material), { casts: false, ...options });
  await inTurns(stage, [
    () => {
      tray(stage, {
        wide: size, tall: size, thick: THICK, rim: RIM, trim: 'gold',
      });
    },
    () => { dress(stage, house, skins, stage.world); },
    () => lay(size, new THREE.MeshLambertMaterial({ map: stage.painting(`culprit-floor-${id}`, () => paintFloor(plan)) }), { at: [0, 0, 0.004] }),
    () => lay(whole, new THREE.MeshBasicMaterial({ map: stage.painting(`culprit-rim-${size}`, () => paintRim(size)), transparent: true, depthWrite: false }), { at: [0, 0, 0.012], gets: false, order: 1 }),
    () => { clear = setSigns(stage, plan, isUpright); },
  ]);
  return clear;
}
function setSigns(stage, plan, isUpright) {
  const tall = isUpright ? 0.5 : 0.42;
  const signs = signsOf(plan, tall, RIM, isUpright ? [0.24, -0.34] : [0.17, -0.44]);
  const { canvas, places } = paintSigns(signs, tall);
  const plate = stage.keep(new THREE.MeshBasicMaterial({
    map: stage.painting(`culprit-signs-${plan.id}-${tall}`, () => canvas), transparent: true, depthTest: false, depthWrite: false, vertexColors: true,
  }));
  const geometry = new THREE.BufferGeometry();
  const levels = signs.map(({ isPole }) => (isPole ? 0.05 : WALL + 0.09));
  const corners = signs.map(({ x, y, wide }, i) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([right, up]) => [x + (right * wide) / 2, y + (up * tall) / 2, levels[i]]));
  const tones = new THREE.BufferAttribute(new Float32Array(signs.length * 16).fill(1), 4);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(2), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(places.flatMap(([left, top, right, low]) => [left, top, right, top, left, low, right, low]), 2));
  geometry.setAttribute('color', tones);
  geometry.setIndex(signs.flatMap((_, i) => [0, 2, 1, 2, 3, 1].map((k) => i * 4 + k)));
  stage.add(geometry, plate, { casts: false, gets: false, order: 5 });
  const now = signs.map(() => 1);
  const goals = signs.map(() => 1);
  function show(i, value) {
    now[i] = value;
    for (let k = 0; k < 4; k += 1) tones.setW(i * 4 + k, value);
    tones.needsUpdate = true;
  }
  return (spots) => {
    const heads = spots.map(([x, y, z]) => [stage.project(x - 0.26, y, z + 0.1), stage.project(x + 0.26, y, z + 0.86)]);
    signs.forEach(({ isPole }, i) => {
      if (isPole) return;
      const [from, , , to] = corners[i].map((corner) => stage.project(...corner));
      const goal = heads.some(([low, high]) => low.x < to.x && high.x > from.x && high.y < to.y && low.y > from.y) ? 0.36 : 1;
      if (goal === goals[i]) return;
      goals[i] = goal;
      const start = now[i];
      stage.tween(200, (part) => { if (goals[i] === goal) show(i, start + (goal - start) * part); });
    });
  };
}

async function play(ctx, kept) {
  const {
    stage, hands, sound, mode, level, first, settings, names: people, isUpright, press, say, showTurn, showCard, setBar, setSide, keep, reducedMotion, isRehearsal, cheer, coatsOf, spotOf, hideCard, link, seat: mine, friend, isFar, shared, decide, expect,
  } = ctx;
  const isDuel = mode === 'versus';
  const file = shared?.read().file ?? kept?.state.file ?? await takeCase({ ...ctx, bound: stage.bound });
  const { plan, house, people: figures } = await build(stage, file);
  const { size, cells } = plan;
  const victim = file.cast.length - 1;
  const skins = skinsOf(stage);
  made.portraits ??= await portray(stage, figures.map((parts) => ({ parts, skins })));
  const name = (who) => nameOf(file, who);
  const isShe = (who) => PEOPLE[file.cast[who]].isShe;
  const all = file.cast.map((_, who) => who);
  let state = { ...beginCase(file, first), ...kept?.state };
  if (shared) state = { ...beginCase(file, first), ...gather(shared.read(), cells, all.length), spent: shared.read().spent ?? 0 };
  else if (isFar) Object.assign(state, readNotes(link.match.id));
  const isNew = link ? !link.match.step : !kept;
  const isMine = () => mine === undefined || state.turn === mine;
  let [chosen, over, shown, carried] = [undefined, OUT, OUT, undefined];
  let tool = 'place';
  let isBusy = true;
  let isNaming = false;
  let isOver = false;
  let target = OUT;
  let isClosing = false;
  let theirs = {};
  let aside = '';
  let feel = shared ? (touch) => shared.touch(touch) : nothing;
  let place = nothing;
  let entry;
  const past = [];

  const clearSigns = await setScene(stage, plan, house, skins, isUpright);
  const glyphs = drawGlyphs(stage);
  const [ground, notebook] = [false, true].map((isAbove) => createMarks(stage, size, glyphs, isAbove));
  const dolls = figures.map((parts, who) => {
    const [root, body] = [new THREE.Group(), new THREE.Group()];
    stage.world.add(root);
    root.add(body);
    root.visible = false;
    dress(stage, parts, skins, body);
    if (who === victim) {
      body.rotation.set(-Math.PI / 2, 0, 0.6, 'ZXY');
      body.position.set(0.22, -0.34, 0.165);
    }
    else seat(parts, body, false);
    return { root, body, parts, turn: 0 };
  });
  const rings = isDuel ? all.map((who) => {
    const ring = stage.add(hoop(0.285, 0.024, 34), stage.coats.rose, { at: [0, 0, 0.026], parent: dolls[who].root });
    ring.visible = false;
    return ring;
  }) : [];

  const seats = seatsOf(plan);
  function pose(who, cell) {
    if (who === victim) return;
    const { parts, body } = dolls[who];
    seat(parts, body, seats[cell] !== undefined);
    body.rotation.z = seats[cell] ?? 0;
  }
  const footOf = (at) => [...centerOf(size, at), riseOf(cells[at].kind)];
  const at = (who) => state.spots[who];
  const whoAt = (cell) => state.spots.indexOf(cell);
  const placed = () => all.filter((who) => at(who) >= 0);
  const isWhole = () => placed().length === all.length;
  function save() {
    if (isOver) return;
    if (!isFar) keep({ state });
    else if (!shared) writeNotes(link.match.id, state);
    else {
      const flat = shared.read();
      const set = changesOf(flat, state);
      if (!Object.keys(set).length) return;
      if (entry) remember(entry, flat, set);
      shared.put({ ...set, spent: state.spent });
    }
  }
  const domains = {};
  const domainOf = (who) => { domains[who] ??= new Set(fitsAlone(file, who)); return domains[who]; };

  function linesTaken(but) {
    const [rows, cols] = [new Set(), new Set()];
    placed().forEach((who) => {
      if (who === but) return;
      rows.add(cells[at(who)].row);
      cols.add(cells[at(who)].col);
    });
    return { rows, cols };
  }
  const fits = (who, cell) => domainOf(who).has(cell) && file.clues[who].every(([sort, other]) => !(sort in SHARED) || at(other) < 0 || other === carried || SHARED[sort](cells[cell], cells[at(other)]));
  function draw() {
    const [low, high] = [[], []];
    const { rows, cols } = linesTaken(carried ?? chosen);
    const isLit = settings.help !== 'no' && chosen !== undefined && !isNaming && !isOver;
    const lit = isLit ? plan.open.filter((cell) => !rows.has(cells[cell].row) && !cols.has(cells[cell].col) && fits(chosen, cell) && [OUT, chosen].includes(whoAt(cell))) : [];
    const alpha = lit.length > plan.open.length * 0.45 ? 0.5 : 1;
    const isDone = isWhole() && chosen === undefined;
    plan.open.forEach((cell) => {
      const { row, col } = cells[cell];
      const [x, y, z] = footOf(cell);
      const mark = (layer, glyph, wide, options) => layer.push({
        glyph, x, y, z, size: wide, ...options,
      });
      const who = whoAt(cell);
      if (who < 0 && !isOver && !isDone && (rows.has(row) || cols.has(col))) mark(low, 'shade', 1);
      if (lit.includes(cell)) mark(low, 'glow', 1, { alpha });
      if (who >= 0 && who !== carried) {
        if (who === victim) mark(low, 'chalk', 1.06);
        if (!isOver) mark(high, letterOf(file, who), 0.38, { x: x - 0.32, y: y - 0.32, z: cells[cell].kind === 'chair' ? 0 : z });
        return;
      }
      if (state.crosses.includes(cell)) mark(high, 'cross', isUpright ? 0.62 : 0.54);
      const notes = [...(state.notes[cell] ?? []).map((some) => [some, false]), ...state.strikes.filter(([some]) => some === cell).map(([, some]) => [some, true])];
      notes.forEach(([some, isNo]) => {
        const letter = letterOf(file, some);
        const seat = letter === 'V' ? 8 : 'ABCDEFGH'.indexOf(letter);
        mark(high, `${isNo ? 'no' : ''}${letter}`, 0.39, { x: x + ((seat % 3) - 1) * 0.31, y: y + (1 - Math.floor(seat / 3)) * 0.31 });
      });
    });
    [target, over, chosen === undefined || carried !== undefined ? OUT : at(chosen)].forEach((cell) => {
      if (!(cell >= 0) || !cells[cell].isOpen) return;
      const [x, y, z] = footOf(cell);
      low.push({
        glyph: 'here', x, y, z: z + 0.002, size: 1,
      });
    });
    if (theirs.cell >= 0 && cells[theirs.cell].isOpen && !isOver) {
      const [x, y, z] = footOf(theirs.cell);
      low.push({
        glyph: 'there', x, y, z: z + 0.004, size: 1,
      });
    }
    ground.draw(low);
    notebook.draw(high);
  }

  const word = stage.tag('', [0, 0, 0], 'is-thing');
  const news = stage.tag('', [0, 0, 0], 'is-tip');
  [word, news].forEach(({ element }) => { element.hidden = true; });
  let told = 0;
  async function tip(text, cell, isSaid = true) {
    told += 1;
    const own = told;
    const [x, y, z] = footOf(cell);
    news.set(text);
    news.at = [Math.max(-size / 2 + 1.6, Math.min(size / 2 - 1.6, x)), y, z + (whoAt(cell) >= 0 ? 1.2 : 0.75)];
    news.element.hidden = false;
    word.element.hidden = true;
    stage.stir();
    if (isSaid) say(text);
    await stage.wait(SHOWN);
    if (own === told) news.element.hidden = true;
  }
  function label(cell) {
    if (cell === shown) return;
    shown = cell;
    const who = cell >= 0 ? whoAt(cell) : OUT;
    const kind = cells[cell]?.kind;
    const text = who >= 0 ? name(who) : kind ? capital(KINDS[kind].a.replace(/^(una?|la) /, '')) : '';
    word.element.hidden = !text;
    if (!text) return;
    const [x, y, z] = footOf(cell);
    word.set(text);
    word.at = [x, y - 0.1, who >= 0 ? z + 0.98 : KINDS[kind].isOpen ? z + 0.3 : z + 0.95];
    stage.stir();
  }

  let barred;
  function showBar(buttons, text = '') {
    const key = JSON.stringify([text, buttons]);
    if (key === barred) return;
    barred = key;
    const held = document.activeElement?.closest('.board-bar') && document.activeElement.dataset.id;
    setBar({ text, buttons });
    if (held) document.querySelector(`.board-bar [data-id="${held}"]:enabled`)?.focus({ preventScroll: true });
  }
  const scoreText = () => people.map((some, side) => `${some} ${state.points[side]}`).join(', ');
  function refresh() {
    shown = undefined;
    draw();
    clearSigns(placed().filter((who) => who !== carried && who !== victim).map((who) => footOf(at(who))));
    const left = all.length - placed().length;
    const free = !isDuel ? 'Toca a alguien para leer su pista.' : isMine() ? 'Toca a alguien del expediente para ver dónde pudo estar.' : 'Mientras tanto puedes leer las pistas y anotar en el plano. Tus notas solo las ves tú.';
    sheet.show({
      chosen, theirs: theirs.who ?? undefined, spots: state.spots, tool, cleared: state.cleared, isNaming, idle: isNaming ? `Toca a quien estaba a solas con ${name(victim)}.` : left ? free : 'Todos tienen lugar. Falta decir quién fue.',
    });
    if (isNaming) showBar([{ id: 'back', label: 'Todavía no' }], '¿Quién fue?');
    else if (isDuel) showBar(isMine() ? [{ id: 'accuse', label: 'Acusar', isMain: true, isOff: isBusy }] : []);
    else {
      showBar([
        { id: 'undo', label: 'Deshacer', isOff: !past.length }, { id: 'hint', label: 'Pista', isOff: isWhole() && !state.spots.some((some, who) => some !== file.spots[who]) }, { id: 'accuse', label: 'Acusar', isMain: true, isOff: left > 0 },
      ]);
    }
    if (isDuel) {
      showTurn({
        mode, isBig: true, who: state.turn, note: theirs.isNaming ? 'Va a acusar a alguien' : scoreText(),
      });
    } else {
      showTurn({
        mode: shared ? mode : 'solo', isBig: true, who: WEB, title: titleOf(file), note: aside || (left ? `${left === 1 ? 'Falta' : 'Faltan'} ${count(left, 'persona', 'personas')}` : '¿Quién fue?'),
      });
    }
  }

  let pointed = '';
  function point() {
    if (!isFar) return;
    const who = carried ?? chosen;
    const touch = {
      who: who ?? null, cell: who === undefined && !isNaming ? OUT : over, isNaming, isCarried: carried !== undefined,
    };
    const text = JSON.stringify(touch);
    if (text === pointed) return;
    pointed = text;
    feel(touch);
  }
  function aim(cell) {
    if (cell === over) return;
    over = cell;
    draw();
    point();
  }
  async function tellAside(text) {
    aside = text;
    say(`${text}.`);
    refresh();
    await stage.wait(ASIDE);
    if (aside !== text) return;
    aside = '';
    if (!isOver) refresh();
  }

  const soften = (part) => 1 - (1 - part) ** 3;
  function squash(who) {
    const doll = dolls[who];
    const own = doll.turn;
    return stage.tween(260, (part) => {
      if (own !== doll.turn) return;
      const press = Math.sin(part * Math.PI) * 0.15 * (1 - part * 0.4);
      doll.root.scale.set(1 + press * 0.6, 1 + press * 0.6, 1 - press);
    }, { ease: (part) => part });
  }
  async function land(who, cell) {
    const doll = dolls[who];
    const { root } = doll;
    doll.turn += 1;
    const own = doll.turn;
    const foot = footOf(cell);
    pose(who, cell);
    root.scale.setScalar(1);
    if (!root.visible) {
      root.visible = true;
      root.position.set(foot[0], foot[1], foot[2] + 1.7);
      await stage.hop(root, foot, { duration: 240, arc: 0, ease: (part) => part * part });
    } else await stage.hop(root, foot, { duration: carried === who ? 130 : 330, arc: carried === who ? 0 : 0.7 });
    if (own !== doll.turn) return;
    sound.play('place', 0.75);
    await squash(who);
  }
  async function leave(who) {
    const doll = dolls[who];
    doll.turn += 1;
    const own = doll.turn;
    const { root } = doll;
    root.userData.hop = undefined;
    const from = root.position.z;
    await stage.tween(210, (part) => {
      if (own !== doll.turn) return;
      root.position.z = from + part * 0.9;
      root.scale.setScalar(Math.max(0.001, 1 - part));
    }, { ease: soften });
    if (own === doll.turn) root.visible = false;
  }
  function hold(who, cell) {
    const doll = dolls[who];
    const { root } = doll;
    const [x, y] = cell >= 0 ? footOf(cell) : [root.position.x, root.position.y];
    doll.turn += 1;
    const own = doll.turn;
    root.userData.hop = undefined;
    root.scale.setScalar(1);
    pose(who, OUT);
    if (!root.visible) {
      if (cell < 0) return;
      root.position.set(x, y, HELD + 0.7);
      root.visible = true;
    }
    const from = root.position.clone();
    stage.tween(170, (part) => {
      if (own !== doll.turn) return;
      root.position.set(from.x + (x - from.x) * part, from.y + (y - from.y) * part, from.z + (HELD - from.z) * part);
    }, { ease: soften });
  }
  const isHeld = (who) => who === carried || (theirs.isCarried && theirs.who === who);
  async function heed(touch) {
    if (isOver) return;
    const before = theirs;
    theirs = touch;
    if (theirs.isCarried && theirs.who !== carried) hold(theirs.who, theirs.cell ?? OUT);
    if (before.who !== theirs.who || before.isNaming !== theirs.isNaming) refresh();
    else draw();
    if (!before.isCarried || theirs.isCarried) return;
    await stage.wait(LATE);
    if (!isOver && !(isDuel && isBusy)) arrange();
  }
  function arrange() {
    all.forEach((who) => {
      if (isHeld(who)) return;
      const { root } = dolls[who];
      if (at(who) < 0) {
        if (root.visible) leave(who);
        return;
      }
      const foot = footOf(at(who));
      if (!root.visible || Math.hypot(root.position.x - foot[0], root.position.y - foot[1]) > 0.01) land(who, at(who));
    });
  }

  const snapshot = () => structuredClone({ spots: state.spots, crosses: state.crosses, notes: state.notes });
  function note(before = snapshot()) {
    if (shared) entry = {};
    past.push(entry ?? before);
    if (past.length > MANY) past.shift();
  }
  function choose(who, isQuiet) {
    chosen = who;
    target = OUT;
    if (who !== undefined && !isQuiet) sound.play('pick');
    refresh();
    point();
  }

  function clashAt(who, cell) {
    const { row, col } = cells[cell];
    return placed().find((some) => some !== who && (cells[at(some)].row === row || cells[at(some)].col === col));
  }
  function whyNot(who, cell) {
    const { kind, isOpen, room, row } = cells[cell] ?? {};
    if (!room) return 'Ahí no hay nada.';
    if (!isOpen) return `Ahí está ${KINDS[kind].a.replace(/^un /, 'el ').replace(/^una /, 'la ')}: no se puede ocupar.`;
    if (isDuel && at(who) >= 0) return `${name(who)} ya tiene su lugar.`;
    const other = clashAt(who, cell);
    if (other !== undefined) return `${name(other)} ya ocupa esta ${cells[at(other)].row === row ? 'fila' : 'columna'}.`;
    if (isDuel && state.strikes.some(([some, person]) => some === cell && person === who)) return `Ya se sabe que ${name(who)} no estaba ahí.`;
    return undefined;
  }
  function refuse(text, cell) {
    sound.play('pebble', 0.5);
    tip(text, cell);
  }

  async function tryDuel(who, cell) {
    isBusy = true;
    const side = state.turn;
    theirs = {};
    if (isFar) arrange();
    refresh();
    state.spots[who] = cell;
    draw();
    await land(who, cell);
    await stage.wait(reducedMotion.matches ? 150 : 380);
    carried = undefined;
    const isRight = file.spots[who] === cell;
    const text = isRight ? `${name(who)} sí estaba ahí.` : `${name(who)} no estaba ahí.`;
    if (isRight) {
      state.points[side] += 1;
      state.owners[who] = side;
      claim(who);
      sound.play('fit', placed().length / all.length);
      cheer({ ...spotOf([...footOf(cell).slice(0, 2), 0.5]), wide: 50, count: 9, force: 0.6, coat: side ? 'chrome' : 'pink' });
      tip(text, cell);
      squash(who);
    } else {
      state.spots[who] = OUT;
      state.strikes.push([cell, who]);
      sound.play('locked');
      tip(text, cell);
      const { root } = dolls[who];
      const from = root.position.x;
      await stage.tween(360, (part) => { root.position.x = from + Math.sin(part * Math.PI * 5) * 0.09 * (1 - part); }, { ease: (part) => part });
      leave(who);
    }
    state.turn = 1 - side;
    if (!isFar || side === mine || chosen === who) chosen = undefined;
    save();
    await stage.wait(reducedMotion.matches ? 200 : 700);
    isBusy = false;
    refresh();
    say(`${state.turn === mine ? 'Te toca' : `Le toca a ${people[state.turn]}`}. ${scoreText()}.`);
  }
  function claim(who) {
    rings[who].visible = true;
    rings[who].material = stage.coats[coatsOf[state.owners[who]]];
  }
  function put(who, cell) {
    const problem = isDuel && !isMine() ? `Ahora le toca a ${friend}.` : whyNot(who, cell);
    if (problem) {
      refuse(problem, cell);
      return false;
    }
    if (isDuel) {
      place({ who, cell });
      return true;
    }
    if (at(who) !== cell) note();
    state.spots[who] = cell;
    land(who, cell);
    chosen = undefined;
    carried = undefined;
    target = OUT;
    save();
    entry = undefined;
    refresh();
    point();
    if (isWhole()) say('Todos tienen lugar. Falta decir quién fue.');
    return true;
  }
  function remove(who) {
    note();
    state.spots[who] = OUT;
    sound.play('paper', 0.2, 0.4);
    leave(who);
    carried = undefined;
    save();
    entry = undefined;
    refresh();
    point();
  }

  function touchPlace(cell, who) {
    const person = who ?? (whoAt(cell) >= 0 ? whoAt(cell) : undefined);
    if (person !== undefined && !(chosen !== undefined && at(chosen) < 0 && who === undefined)) {
      if (person === chosen && !isDuel) {
        chosen = undefined;
        remove(person);
      } else choose(person === chosen ? undefined : person);
      return;
    }
    if (chosen === undefined) {
      refuse(cells[cell].isOpen ? 'Primero toca a alguien del expediente.' : `${capital(KINDS[cells[cell].kind].a)}.`, cell);
      return;
    }
    put(chosen, cell);
  }
  let stroke;
  function paint(cell) {
    if (!cells[cell]?.isOpen || whoAt(cell) >= 0 || stroke.seen.has(cell)) return;
    const notes = state.notes[cell] ?? [];
    const has = tool === 'cross' ? state.crosses.includes(cell) : notes.includes(chosen);
    stroke.isAdding ??= !has;
    stroke.seen.add(cell);
    if (has === stroke.isAdding) return;
    if (!stroke.isKept) {
      note();
      stroke.isKept = true;
    }
    if (tool === 'cross') state.crosses = has ? state.crosses.filter((some) => some !== cell) : [...state.crosses, cell];
    else {
      const next = has ? notes.filter((some) => some !== chosen) : [...notes, chosen].sort((one, other) => one - other);
      if (next.length) state.notes[cell] = next;
      else delete state.notes[cell];
    }
    sound.play(tool === 'cross' ? 'scrape' : 'pebble', 0.55);
    if (shared) save();
    draw();
  }
  function endStroke() {
    if (stroke?.isKept) {
      save();
      entry = undefined;
      refresh();
    }
    stroke = undefined;
  }
  function startStroke(cell) {
    if (tool === 'note' && chosen === undefined) {
      refuse('Primero toca a alguien para anotar su letra.', cell);
      return;
    }
    stroke = { seen: new Set() };
    paint(cell);
  }

  const cellAt = ({ x: px, y: py }) => {
    const { x, y } = stage.onLevel(px, py, 0.02);
    const [col, row] = [Math.floor(x + size / 2), Math.floor(size / 2 - y)];
    return col < 0 || row < 0 || col >= size || row >= size || !cells[row * size + col].room ? OUT : row * size + col;
  };
  function dollAt({ x, y }) {
    let [found, least] = [undefined, 1];
    placed().forEach((who) => {
      const [fx, fy, fz] = footOf(at(who));
      const [low, high] = [0.12, who === victim ? 0.14 : 0.66].map((z) => stage.project(fx, fy, fz + z));
      const [ax, ay] = [high.x - low.x, high.y - low.y];
      const part = Math.max(0, Math.min(1, ((x - low.x) * ax + (y - low.y) * ay) / (ax ** 2 + ay ** 2 || 1)));
      const away = Math.hypot(x - low.x - ax * part, y - low.y - ay * part) / (stage.perUnit(fx, fy, fz) * (who === victim ? 0.34 : 0.2));
      if (away < least) [least, found] = [away, who];
    });
    return found;
  }

  function lift(who) {
    carried = who;
    chosen = who;
    const doll = dolls[who];
    doll.turn += 1;
    doll.root.userData.hop = undefined;
    doll.root.visible = true;
    doll.root.scale.setScalar(1);
    pose(who, OUT);
    sound.play('pick');
    refresh();
    point();
  }
  function carry(spot) {
    const { x, y } = stage.onLevel(spot.x, spot.y, 0.5);
    dolls[carried].root.position.set(x, y, 0.55);
    aim(cellAt(spot));
    label(OUT);
    stage.stir();
  }
  function release(spot, isLost) {
    const who = carried;
    const cell = isLost ? OUT : cellAt(spot);
    over = OUT;
    const problem = cell >= 0 && whyNot(who, cell);
    if (cell >= 0 && !problem) {
      put(who, cell);
      return;
    }
    if (problem) refuse(problem, cell);
    if (at(who) >= 0 && (problem || isLost)) land(who, at(who));
    else if (at(who) >= 0) {
      chosen = undefined;
      remove(who);
      return;
    } else leave(who);
    carried = undefined;
    refresh();
    point();
  }

  const rowName = (cell) => {
    const {
      row, col, kind, isOpen,
    } = cells[cell];
    const who = whoAt(cell);
    const notes = (state.notes[cell] ?? []).map(name);
    return [`Fila ${row + 1}, columna ${col + 1}, ${roomOf(file, cell)}`, kind && KINDS[kind].a, who >= 0 ? `está ${name(who)}` : isOpen ? '' : 'no se puede ocupar', state.crosses.includes(cell) && 'tachada', notes.length && `anotado: ${list(notes)}`].filter(Boolean).join(', ');
  };
  const inside = cells.filter(({ room }) => room).map((cell) => cell.at);
  const options = () => inside.map((cell) => {
    const [x, y] = centerOf(size, cell);
    return {
      id: cell, x, y, z: 0, r: 0.42, label: rowName(cell),
    };
  });
  function act(cell, who) {
    if (tool === 'place') touchPlace(cell, who);
    else {
      startStroke(cell);
      endStroke();
    }
  }
  function roam() {
    let held;
    hands.roam({
      read: options,
      over(spot) {
        if (isBusy) return '';
        const who = tool === 'place' ? dollAt(spot) : undefined;
        const cell = who === undefined ? cellAt(spot) : at(who);
        const isAble = cell >= 0 && cells[cell].isOpen;
        aim(isAble ? cell : OUT);
        label(cell);
        return isAble ? 'pointer' : '';
      },
      down(spot) {
        held = undefined;
        if (isBusy) return;
        const who = tool === 'place' ? dollAt(spot) : undefined;
        const cell = who === undefined ? cellAt(spot) : at(who);
        const owner = cell >= 0 ? whoAt(cell) : OUT;
        held = { who, cell, grip: who ?? (owner >= 0 ? owner : undefined) };
        if (tool !== 'place' && cell >= 0) startStroke(cell);
      },
      drag(spot, { isFar }) {
        if (isBusy || !held || !isFar) return;
        if (stroke) {
          const cell = cellAt(spot);
          if (cell >= 0) paint(cell);
          return;
        }
        if (held.grip === undefined || isDuel) return;
        if (carried === undefined) lift(held.grip);
        carry(spot);
      },
      up(spot, { isFar }, isLost) {
        if (stroke) {
          endStroke();
          return;
        }
        if (isBusy || !held) return;
        if (carried !== undefined) release(spot, isLost);
        else if (!isLost && held.cell >= 0 && (!isFar || cellAt(spot) === held.cell)) act(held.cell, held.who);
      },
      key(option) {
        if (isBusy) return;
        act(option.id);
        hands.refresh();
      },
      focus(option) {
        label(option.id);
        aim(cells[option.id].isOpen ? option.id : OUT);
      },
      steer(from, [right, low]) {
        let { row, col } = cells[from.id];
        for (;;) {
          row += low;
          col += right;
          if (row < 0 || col < 0 || row >= size || col >= size) return undefined;
          if (cells[row * size + col].room) return row * size + col;
        }
      },
      cancel() {
        if (chosen === undefined) return false;
        choose(undefined);
        return true;
      },
    });
  }

  let nameIt = () => {};
  let isDragged = false;
  const sheet = createSheet(file, made.portraits, {
    onPick(who) {
      sound.wake();
      if (isDragged) {
        isDragged = false;
        return;
      }
      if (isNaming) {
        nameIt(who);
        return;
      }
      if (!isBusy) choose(who === chosen ? undefined : who);
    },
    onTool(next) {
      sound.wake();
      tool = next;
      sound.play('pick');
      refresh();
    },
    onHover(who) {
      if (isBusy || carried !== undefined) return;
      aim(who >= 0 ? at(who) : OUT);
    },
  });
  let grip;
  const spotIn = (event) => {
    const { left, top } = stage.renderer.domElement.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };
  sheet.root.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('.suspect');
    grip = undefined;
    isDragged = false;
    if (!card || event.button || !event.isPrimary || isBusy || isNaming || sheet.root.hasAttribute('data-open')) return;
    const who = Number(card.dataset.who);
    if (isDuel && (at(who) >= 0 || !isMine())) return;
    grip = {
      who, card, id: event.pointerId, x: event.clientX, y: event.clientY,
    };
  });
  sheet.root.addEventListener('pointermove', (event) => {
    if (!grip || event.pointerId !== grip.id || isBusy) return;
    const isFar = Math.hypot(event.clientX - grip.x, event.clientY - grip.y) > 9;
    if (carried === undefined) {
      if (!isFar) return;
      try { grip.card.setPointerCapture(event.pointerId); } catch {}
      tool = 'place';
      lift(grip.who);
    }
    carry(spotIn(event));
  });
  const letGo = (event) => {
    if (!grip || event.pointerId !== grip.id) return;
    const wasCarried = carried !== undefined;
    grip = undefined;
    if (!wasCarried) return;
    isDragged = true;
    release(spotIn(event), event.type === 'pointercancel');
  };
  ['pointerup', 'pointercancel'].forEach((type) => sheet.root.addEventListener(type, letGo));

  function faceOf(who) {
    const frame = document.createElement('div');
    frame.className = 'case-face';
    if (who === victim) frame.dataset.victim = '';
    const portrait = made.portraits[who];
    const copy = Object.assign(document.createElement('canvas'), { width: portrait.width, height: portrait.height });
    copy.getContext('2d').drawImage(portrait, 0, 0);
    frame.append(copy);
    return frame;
  }

  async function giveHint() {
    const help = hint(file, state.spots);
    if (!help) return;
    isBusy = true;
    sheet.close();
    state.hints += 1;
    save();
    choose(help.who, true);
    const ending = isShe(help.who) ? 'a' : 'o';
    if (help.sort === 'wrong') {
      target = help.at;
      draw();
      const answer = await showCard({
        title: `${name(help.who)} no estaba ahí`,
        text: 'Ese lugar no encaja con todas las pistas.',
        buttons: [['take', `Quitarl${ending}`], ['close', 'Lo reviso']],
      });
      isBusy = false;
      target = OUT;
      if (answer === 'take') {
        chosen = undefined;
        remove(help.who);
      } else refresh();
      return;
    }
    const body = document.createElement('ul');
    body.className = 'case-reasons';
    body.append(...help.reasons.map((reason) => Object.assign(document.createElement('li'), { textContent: reason })));
    const answer = await showCard({
      title: `Ya se puede ubicar a ${name(help.who)}`,
      body,
      says: `Ya se puede ubicar a ${name(help.who)}. ${help.reasons.join(' ')}`,
      buttons: [['close', 'Ya lo veo'], ['show', `Colocarl${ending}`]],
    });
    isBusy = false;
    if (answer === 'show') put(help.who, help.at);
    else refresh();
  }

  async function accuse() {
    sheet.close();
    if (!isDuel) {
      const wrong = all.filter((who) => at(who) !== file.spots[who]).length;
      if (wrong) {
        isBusy = true;
        state.misses += 1;
        save();
        sound.play('locked');
        await showCard({
          title: 'El caso no cierra',
          text: wrong === 1 ? 'Hay una persona fuera de lugar.' : `Hay ${wrong} personas fuera de lugar.`,
          note: '«Pista» te dice cuál revisar.',
          buttons: [['close', 'Seguir buscando']],
        });
        isBusy = false;
        refresh();
        return undefined;
      }
    }
    isNaming = true;
    chosen = undefined;
    over = OUT;
    refresh();
    point();
    say(`¿Quién fue? Toca a quien estaba a solas con ${name(victim)}.`);
    const suspects = placed().filter((who) => who !== victim && !state.cleared.includes(who));
    const seen = suspects.map((who) => {
      const [x, y, z] = footOf(at(who));
      return {
        id: who, x, y, z: z + 0.1, tall: 0.6, r: 0.3, label: `Acusar a ${name(who)}`,
      };
    });
    const picked = await Promise.race([
      press('back'), new Promise((resolve) => { nameIt = resolve; }), ...(seen.length ? [hands.pick(seen, { onHover: (option) => aim(option ? at(option.id) : OUT) })] : []),
    ]);
    nameIt = () => {};
    isNaming = false;
    hands.end();
    over = OUT;
    point();
    if (picked !== 'back') return picked;
    roam();
    refresh();
    return undefined;
  }
  async function missed(who) {
    isBusy = true;
    hands.end();
    theirs = {};
    state.cleared.push(who);
    state.misses += 1;
    sound.play('locked');
    const side = state.turn;
    if (isDuel) {
      state.points[1 - side] += MISSED;
      state.turn = 1 - side;
    }
    save();
    refresh();
    await showCard({
      title: `No fue ${name(who)}`,
      text: isDuel ? `${1 - side === mine ? 'Sumas' : `${people[1 - side]} suma`} ${MISSED} puntos por la acusación falsa${isFar && side !== mine ? ` de ${friend}` : ''}.` : `No estaba a solas con ${name(victim)}. Mira quién comparte zona con ${isShe(victim) ? 'ella' : 'él'}.`,
      buttons: [['close', 'Seguir']],
    });
    isBusy = false;
    roam();
    refresh();
  }

  async function finish() {
    isOver = true;
    isBusy = true;
    hands.end();
    theirs = {};
    aside = '';
    const { killer } = file;
    const side = state.turn;
    chosen = undefined;
    if (isDuel || shared) {
      if (isDuel) state.points[side] += CLOSED;
      carried = undefined;
      all.forEach((who) => { state.spots[who] = file.spots[who]; });
      arrange();
      await stage.wait(reducedMotion.matches ? 100 : 700);
    }
    keep();
    setBar();
    barred = undefined;
    word.element.hidden = true;
    const foot = footOf(at(killer));
    state.crosses = [];
    state.notes = {};
    state.strikes = [];
    draw();
    const [cage] = dress(stage, { metal: buildCage() }, skins, stage.world);
    cage.position.set(foot[0], foot[1], foot[2] + 4);
    await stage.tween(420, (part) => { cage.position.z = foot[2] + 4 * (1 - part); }, { ease: (part) => part * part });
    sound.play('clack', 1);
    sound.play('thud');
    await stage.tween(300, (part) => { cage.position.z = foot[2] + Math.sin(part * Math.PI) * 0.12 * (1 - part * 0.5); }, { ease: (part) => part });
    all.filter((who) => who !== killer && who !== victim).forEach((who, i) => stage.wait(i * 60).then(() => stage.hop(dolls[who].root, footOf(at(who)), { duration: 380, arc: 0.3 })));
    await stage.wait(reducedMotion.matches ? 200 : 700);
    const weapon = weaponOf(file);
    await showCard({
      title: `Fue ${name(killer)}`,
      text: motiveOf(file),
      note: `Con ${weapon}, en ${roomOf(file, at(killer))}.`,
      body: faceOf(killer),
      buttons: [['close', 'Cerrar el caso']],
    });
    showTurn({ mode });
    const spot = [foot[0], foot[1], 0.6];
    if (isDuel) {
      const [one, other] = state.points;
      return {
        winner: winnerOf(state.points, side), at: spot, again: 'Otro caso', text: `${side === mine ? 'Descubriste' : `${people[side]} descubrió`} que fue ${name(killer)}. ${people[0]} terminó con ${count(one, 'punto', 'puntos')} y ${people[1]} con ${other}.`,
      };
    }
    const aid = [state.hints && count(state.hints, 'pista', 'pistas'), state.misses && count(state.misses, 'error', 'errores')].filter(Boolean);
    return {
      winner: 0, at: spot, title: 'Caso resuelto', again: 'Otro caso', text: `${titleOf(file)}: fue ${name(killer)}, con ${weapon}.`, time: state.spent, timeOf: level, isClean: !state.hints, aid: aid.length ? `con ${list(aid)}` : 'sin pistas ni errores',
    };
  }

  function undo() {
    while (past.length) {
      const last = past.pop();
      const set = shared && takeBack(last, shared.read(), cells);
      if (set && !Object.keys(set).length) continue;
      chosen = undefined;
      target = OUT;
      sound.play('paper', 0.24, 0.5);
      if (set) {
        shared.put(set);
        state = { ...state, ...gather(shared.read(), cells, all.length) };
      } else state = { ...state, ...last };
      arrange();
      if (!shared) save();
      break;
    }
    refresh();
  }

  let close;
  const closed = new Promise((resolve) => { close = resolve; });
  function hear(flat, by) {
    if (isOver || isClosing) return;
    state.spent = Math.max(state.spent, flat.spent ?? 0);
    if (flat.closed !== undefined) {
      isClosing = true;
      hideCard();
      nameIt('back');
      close();
      return;
    }
    const before = state;
    const next = gather(flat, cells, all.length);
    if (Object.entries(next).every(([key, value]) => JSON.stringify(value) === JSON.stringify(before[key]))) return;
    state = { ...state, ...next };
    const moved = all.filter((who) => at(who) !== before.spots[who]);
    if (moved.length) {
      if (isNaming) nameIt('back');
      if (moved.includes(chosen) && carried === undefined) chosen = undefined;
      arrange();
    }
    refresh();
    if (by !== 1 - mine) return;
    const [who] = moved;
    const accused = state.cleared.find((some) => !before.cleared.includes(some));
    if (accused !== undefined) tellAside(`${friend} acusó a ${name(accused)} y no fue`);
    else if (state.misses > before.misses) tellAside(`${friend} revisó el caso y todavía no cierra`);
    else if (state.hints > before.hints) tellAside(`${friend} pidió una pista`);
    else if (who !== undefined) tip(`${friend} ${at(who) < 0 ? 'quitó' : before.spots[who] < 0 ? 'puso' : 'movió'} a ${name(who)}`, at(who) < 0 ? before.spots[who] : at(who));
  }

  async function takeMove(share) {
    feel = share;
    for (;;) {
      const move = await Promise.race([new Promise((resolve) => { place = resolve; }), press('accuse')]);
      place = nothing;
      const accused = move === 'accuse' && !isBusy ? await accuse() : undefined;
      if (move !== 'accuse' || accused !== undefined) {
        feel = nothing;
        pointed = '';
        return move === 'accuse' ? { accused } : move;
      }
    }
  }
  const winnerOf = ([one, other], side) => (one === other ? side : Number(other > one));
  async function playDuel() {
    for (;;) {
      if (isFar) keep({ state: publicOf(state) });
      const side = state.turn;
      const { who, cell, accused } = await stage.bound(decide(side, 'move', takeMove, { watch: heed }));
      if (accused === file.killer) {
        expect(side, { winner: winnerOf(state.points.map((some, i) => some + (i === side ? CLOSED : 0)), side) });
        return finish();
      }
      expect(1 - side);
      if (accused === undefined) await tryDuel(who, cell);
      else await missed(accused);
    }
  }

  setSide(sheet.root);
  all.forEach((who) => {
    if (at(who) < 0) return;
    dolls[who].root.visible = true;
    dolls[who].root.position.set(...footOf(at(who)));
    pose(who, at(who));
    if (isDuel && state.owners[who] !== undefined) claim(who);
  });
  refresh();
  if (isRehearsal) {
    dolls.forEach(({ root }) => { root.visible = true; });
    dress(stage, { metal: buildCage() }, skins, stage.world);
  }
  await stage.compile();
  if (isRehearsal) return undefined;
  if (!isFar) save();
  shared?.follow({
    changed: hear, touched: heed, left() { if (Object.keys(theirs).length) heed({}); },
  });
  if (shared) hear(shared.read());
  if (isNew) {
    await showCard({
      title: titleOf(file),
      text: `${name(victim)} no llegó al final de la noche. En la escena apareció ${weaponOf(file)}.`,
      note: `Hay una sola persona por fila y por columna. Quien quedó a solas con ${name(victim)} es culpable.`,
      body: faceOf(victim),
      buttons: [['start', 'Abrir el expediente']],
    });
  }
  isBusy = false;
  if (isClosing) return finish();
  roam();
  refresh();
  if (isDuel) return playDuel();
  (async () => {
    for (;;) {
      await stage.wait(1000);
      if (!document.hidden && !isOver) state.spent += 1000;
    }
  })();
  for (;;) {
    const id = await Promise.race([press('undo', 'hint', 'accuse'), closed]);
    if (isClosing) return finish();
    if (isBusy) continue;
    if (id === 'undo') undo();
    else if (id === 'hint') await giveHint();
    else {
      const picked = await accuse();
      if (picked === file.killer && !isClosing) {
        shared?.end({ closed: picked, spent: state.spent });
        return finish();
      }
      if (picked !== undefined && !isClosing) await missed(picked);
    }
    if (isClosing) return finish();
  }
}

export default {
  thick: THICK,
  tilt: [0.36, 0.6],
  hasSign: true,
  isLate: true,
  bar: ['Deshacer', 'Pista', 'Acusar'],
  rules: { think },
  async deal({ mode, level, first }, ponder) {
    const file = await takeCase({ level, ponder });
    return mode === 'team' ? { file } : { state: publicOf(beginCase(file, first)) };
  },
  frame(width, height, mode, { level }) {
    const whole = LEVELS[level].size + RIM * 2;
    return { size: [whole, whole, 0.55], at: [0, 0] };
  },
  play,
};
