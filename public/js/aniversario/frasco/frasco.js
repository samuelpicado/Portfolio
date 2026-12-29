import { createHeartSound } from '../../corazon/heart-sound.js';
import { createVolumeButton } from '../../corazon/volume-button.js';
import { createTilt } from '../comun/heart-tilt.js';
import { readData } from '../comun/photos.js';
import { Refusal, requireInside } from '../comun/server.js';
import { ABOVE, createHeap } from './jar-heap.js';
import { GILT, keepPoses, layNotes, lookOf } from './jar-order.js';
import { PAGE, paintSheet } from './jar-sheet.js';
import { idsIn, ideaOf, IDEAS, KINDS, mark, monthOf, readStory, sayDay } from './jar-story.js';

const GRAVITY = 26;
const TAP = 9;
const BRIEF = 420;
const POP = 74;
const TORN = 0.55;
const HURRY = 4;
const HEIGHT = 1.24;
const RATIO = 0.495 / 0.46;

const page = document.querySelector('.jar');
const part = (name) => page.querySelector(`.jar-${name}`);
const [canvas, flat, foot, says, read] = ['canvas', 'flat', 'foot', 'says', 'read'].map(part);
const act = (name) => foot.querySelector(`[data-part="${page.dataset.stage}"] [data-act="${name}"]`);
const parts = foot.querySelectorAll('[data-part]');
const list = document.querySelector('.jar-list');
const shelf = list.querySelector('.jar-shelf');
const back = document.querySelector('.back-link');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isBeside = matchMedia('(max-height: 30rem) and (min-aspect-ratio: 1)');
const holder = window.frameElement?.matches('.room-frame') ? window.frameElement : null;
const sound = createHeartSound('jar');
createVolumeButton(document.querySelector('.corner-volume'), { sample: (level) => sound.play('gauge', level) });
const tilt = createTilt();

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (t) => t * t * (3 - 2 * t);
const out = (t) => 1 - (1 - t) ** 3;
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
const many = (count, one, more) => `${count} ${count === 1 ? one : more}`;

let data = {};
let story = { notes: [], read: {}, used: {} };
let notes = new Map();
let slots = [];
let heap;
let view;
let stage = '';
let isReady = false;
let isAwake = false;
let isGuided = false;
let isLeaving = false;
let frame = 0;
let last = 0;
let turn = 0;
let taken;
let catching;
let press;
let lately = 0;
let editor;

const values = { rooted: 0, cork: 0, air: 0, half: 1, top: 1, low: 1, tear: 0, fallen: 0, flip: 0, veiled: 0 };
const moves = new Map();
const look = { x: 0, y: 0, toX: 0, toY: 0 };
const place = { lift: 0, aside: 0, fit: 1, toLift: 0, toAside: 0, toFit: 1 };
const body = { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, toX: 0, toY: 0, roll: 0, pitch: 0, yaw: 0, squash: 0, squashing: 0, sway: 0, swaying: 0, isUp: false };
const tug = { by: 0, x: 0 };

function to(name, goal, time, ease = smooth) {
  moves.get(name)?.resolve();
  moves.delete(name);
  if (reducedMotion.matches || !time) {
    values[name] = goal;
    start();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    moves.set(name, { from: values[name], goal, time, ease, at: 0, resolve });
    start();
  });
}
const bump = (strength) => { body.squashing += strength; };

const isRead = (id) => Boolean(story.read[id]);
const noteOf = (id) => {
  const note = notes.get(id);
  if (note?.text) return note;
  const idea = ideaOf(id);
  return { ...idea, kind: 'idea', name: KINDS[idea.kind].name };
};
const lookNow = (slot) => ({
  color: slot.paper, when: monthOf(slot.id, data.juntos), seed: Number(slot.id.slice(1)) * 13, number: Number(slot.id.slice(1)), used: slot.used && sayDay(slot.used),
});
const unread = () => slots.filter((slot) => !slot.heart).length;

function knock(knocks) {
  const now = performance.now();
  if (now - lately < 34 || !isAwake) return;
  const loudest = knocks.reduce((most, some) => (some.force > most.force ? some : most));
  if (loudest.force < 3) return;
  lately = now;
  const x = heap.poseOf(loudest.body)[0];
  sound.play('note', clamp((loudest.force - 2) / 16) * 0.8, loudest.onFloor, clamp(x / 5, -0.6, 0.6));
}

function swing(passed) {
  const isHeld = body.isUp;
  const steps = 4;
  const h = passed / steps;
  const [beforeX, beforeY] = [body.vx, body.vy];
  for (let k = 0; k < steps; k += 1) {
    const [stiff, damp] = isHeld ? [150, 20] : [90, 17];
    body.vx += ((body.toX - body.x) * stiff - body.vx * damp) * h;
    if (isHeld) body.vy += ((body.toY - body.y) * stiff - body.vy * damp) * h;
    else if (body.y > 0) body.vy -= 7.5 * h;
    body.x += body.vx * h;
    body.y += body.vy * h;
    if (body.y < 0) {
      if (body.vy < -0.25 && !isHeld) {
        sound.play('settle', clamp(-body.vy / 2, 0.2, 1));
        bump(-body.vy * 9);
        body.swaying += body.vx * 2 - 1.2;
      }
      body.y = 0;
      body.vy = Math.max(0, body.vy);
    }
    body.squashing += (-body.squash * 620 - body.squashing * 26) * h;
    body.squash += body.squashing * h;
    body.swaying += (-body.sway * 120 - body.swaying * 6 + body.vx * -6) * h;
    body.sway += body.swaying * h;
  }
  const calm = 1 - Math.exp(-passed * 26);
  body.ax += ((body.vx - beforeX) / passed - body.ax) * calm;
  body.ay += ((body.vy - beforeY) / passed - body.ay) * calm;
  const easy = 1 - Math.exp(-passed * 12);
  const lean = isHeld ? clamp(-body.vx * 0.16 - body.x * 0.5, -0.62, 0.62) : clamp(-body.vx * 0.05, -0.2, 0.2) * clamp(body.y * 12);
  body.roll += (lean - body.roll) * easy;
  body.pitch += ((isHeld ? clamp(-body.vy * 0.05, -0.14, 0.14) : 0) - body.pitch) * easy;
}

function pullDown(gx, gy, gz) {
  const { x, y, z, w } = view.jar.root.quaternion;
  const [ax, ay, az] = [-x, -y, -z];
  const [tx, ty, tz] = [2 * (ay * gz - az * gy), 2 * (az * gx - ax * gz), 2 * (ax * gy - ay * gx)];
  const [lx, ly, lz] = [gx + w * tx + ay * tz - az * ty, gy + w * ty + az * tx - ax * tz, gz + w * tz + ax * ty - ay * tx];
  heap.pull(lx, -lz, ly);
}

function advance(passed) {
  moves.forEach((move, name) => {
    move.at = Math.min(1, move.at + passed / move.time);
    values[name] = move.from + (move.goal - move.from) * move.ease(move.at);
    if (move.at < 1) return;
    moves.delete(name);
    move.resolve();
  });
  const held = tilt.read(passed);
  if (held) [look.toX, look.toY] = held;
  const follow = reducedMotion.matches ? 1 : 1 - Math.exp(-passed * 6);
  look.x += (look.toX - look.x) * follow;
  look.y += (look.toY - look.y) * follow;
  [['lift', 'toLift'], ['aside', 'toAside'], ['fit', 'toFit']].forEach(([own, goal]) => { place[own] += (place[goal] - place[own]) * (reducedMotion.matches ? 1 : 1 - Math.exp(-passed * 7)); });
  swing(passed);
  if (!press || press.kind !== 'cork') {
    tug.by *= Math.exp(-passed * 16);
    tug.x *= Math.exp(-passed * 16);
  }
  const slope = held && isAwake ? -look.x * 0.5 : 0;
  pullDown(GRAVITY * Math.sin(slope) - clamp(body.ax * 10, -46, 46), -GRAVITY * Math.cos(slope) - clamp(body.ay * 10, -30, 46), 0);
  if (catching) lift(passed);
  if (isAwake || isLeaving) heap.step(isLeaving ? passed * HURRY : passed, knock, isLeaving ? HURRY * 2 : 3);
  view.moveSparks(passed);
}

function draw(time) {
  if (!heap.isStill) heap.draw(view.jar.setPlace);
  if (taken) view.hand.pose({ ...values, isHeart: values.flip > 0.5 ? !taken.startsHeart : taken.startsHeart, isCut: taken.isCut });
  view.pose({
    time, ...values, ...place, lookX: look.x, lookY: look.y, tug: tug.by, tugX: tug.x, held: body, still: reducedMotion.matches, from: taken?.from,
  });
  view.render();
}

function tick(time) {
  frame = 0;
  if (!view || document.hidden || editor?.isOpen) return;
  const passed = last ? clamp((time - last) / 1000, 0.001, 0.05) : 1 / 60;
  last = time;
  advance(passed);
  draw(time);
  const isBusy = moves.size || press || catching || !heap.isAsleep || Math.abs(body.x) + Math.abs(body.vx) + body.y + Math.abs(body.squash) > 0.002;
  if (!reducedMotion.matches || isBusy) frame = requestAnimationFrame(tick);
}
function start() {
  if (frame || !isReady || document.hidden || editor?.isOpen) return;
  last = 0;
  if (!reducedMotion.matches) tilt.start();
  frame = requestAnimationFrame(tick);
}

function measure() {
  if (!view) return;
  const { width, height, unit } = view.view;
  const top = back.offsetTop + back.offsetHeight;
  const { sheet } = view;
  if (isBeside.matches) {
    Object.assign(place, { toLift: -height * 0.02, toAside: -width * 0.24, toFit: clamp((height * 0.9) / (HEIGHT * unit), 0.4, 1.1) });
    const wide = Math.min(width * 0.46, (height * 0.92) / RATIO);
    Object.assign(sheet, { x: width * 0.26, y: height / 2, width: wide });
  } else {
    const bottom = height - foot.offsetHeight;
    const room = Math.max(140, bottom - top * 0.62);
    place.toFit = clamp(room / (HEIGHT * unit), 0.4, width < 640 ? 0.94 : 1.06);
    place.toLift = height / 2 - (top * 0.62 + room / 2) - 0.055 * unit * place.toFit;
    place.toAside = width < 640 ? -width * 0.045 : 0;
    const tall = Math.max(120, bottom - top - 14);
    const wide = Math.min(width * 0.9, tall / RATIO, 500);
    Object.assign(sheet, { x: width / 2, y: top + 4 + tall / 2, width: wide });
  }
  if (!isAwake) Object.assign(place, { toLift: 0, toAside: 0, toFit: 1 });
  start();
}

function go(name, words) {
  isGuided ||= foot.contains(document.activeElement);
  stage = name;
  page.dataset.stage = name;
  parts.forEach((some) => { some.hidden = some.dataset.part !== name; });
  if (words !== undefined) says.textContent = words;
  foot.querySelectorAll('[data-author]').forEach((some) => { some.hidden = !story.isAuthor; });
  if (name === 'open') {
    act('fish').hidden = !unread();
    act('list').hidden = !slots.some((slot) => slot.heart);
  }
  if (name === 'reading') {
    const { note, isCut, isRevealed } = taken;
    act('reveal').hidden = !(note.end && !isRevealed);
    act('redeem').hidden = note.kind !== 'vale' || isCut;
    act('edit').hidden = note.kind !== 'idea';
  }
  measure();
  if (!isGuided || (foot.contains(document.activeElement) && document.activeElement.offsetParent)) return;
  const next = [...foot.querySelectorAll('button')].find((some) => some.offsetParent);
  if (!next) return;
  isGuided = false;
  next.focus({ preventScroll: true });
}

const whole = () => {
  const left = unread();
  if (!slots.length) return 'El frasco todavía está vacío. Vuelve en unos días.';
  if (story.isAuthor) {
    const ready = story.notes.filter((note) => note.ready).length;
    return `${ready ? `${many(ready, 'papelito listo', 'papelitos listos')} de ${IDEAS.length}.` : 'Todavía no hay ninguno escrito.'} Lo que abras aquí no cuenta.`;
  }
  if (!left) return 'No queda ninguno por abrir. Los corazones se pueden releer.';
  if (left === IDEAS.length) return `${IDEAS.length} papelitos, uno por cada mes juntos.`;
  return left === slots.length ? `Hay ${many(left, 'papelito', 'papelitos')} dentro.` : `${left === 1 ? 'Queda' : 'Quedan'} ${left} por abrir.`;
};

async function open(isPulled = false) {
  if (stage !== 'closed') return;
  go('moving', '');
  sound.play('uncork');
  navigator.vibrate?.([10, 60, 16]);
  if (!isPulled && !reducedMotion.matches) {
    body.squashing += 8;
    await wait(130);
    if (isLeaving) return;
  }
  body.swaying += 1.6;
  bump(-10);
  await to('cork', 1, 0.86, (t) => out(t) * 0.35 + t * t * (3 - 2 * t) * 0.65);
  if (stage === 'moving') go('open', whole());
}
async function shut() {
  if (stage !== 'open') return;
  go('moving', '');
  sound.play('recork');
  await to('cork', 0, 0.62);
  bump(8);
  if (stage === 'moving') go('closed', whole());
}

function dress(slot) {
  const note = noteOf(slot.id);
  const { hand } = view;
  hand.write(note, lookNow(slot));
  hand.dress({ tint: slot.paper, print: slot.print, hasFlap: Boolean(note.end) });
  hand.tint(slot.tint);
  hand.settle();
  return note;
}

function catchNote(i) {
  if (stage !== 'open' || catching) return;
  go('fishing', '');
  const [x, y, z] = heap.poseOf(i);
  heap.grab(i, true);
  catching = { i, time: 0, x, y, z };
  sound.play('pluck');
}
function lift(passed) {
  const { i, x, y, z } = catching;
  catching.time += passed;
  const { time } = catching;
  const rise = Math.max(0, time - 0.08);
  const inwards = 1 - smooth(clamp(time / 0.45));
  heap.lead(x * inwards, y * inwards, z + rise * 11);
  const now = heap.poseOf(i)[2];
  if (now > ABOVE - 1.1 || time > 2.8) {
    catching = undefined;
    takeOut(i);
  }
}

async function takeOut(i) {
  const mine = ++turn;
  const slot = slots[i];
  slot.used ??= story.used[slot.id];
  const from = heap.take(i);
  view.jar.setNone(i);
  Object.assign(values, { air: 0, half: 1, top: 1, low: 1, tear: 0, flip: 0, fallen: slot.used ? 1 : 0 });
  const note = dress(slot);
  taken = { i, slot, note, from, startsHeart: slot.heart, wasHeart: slot.heart, isCut: Boolean(slot.used), isRevealed: slot.heart };
  go('flying', '');
  to('veiled', 1, 0.7);
  const flying = to('air', 1, 0.95);
  if (slot.heart) {
    await wait(reducedMotion.matches ? 0 : 420);
    if (mine === turn) to('flip', 1, 0.6);
  }
  await flying;
  if (mine !== turn) return;
  if (slot.heart) {
    unfold();
    return;
  }
  go('folded', '');
}

const spoken = ({ note, slot, isRevealed, isCut }) => {
  if (note.kind === 'idea') return `Plantilla vacía, ${note.name}. ${note.question} ${note.hint}`;
  return [KINDS[note.kind].name, monthOf(slot.id, data.juntos), note.kind === 'vale' ? `Vale por ${note.text}` : note.text, isRevealed && note.end, isCut && slot.used && `Canjeado el ${sayDay(slot.used)}`].filter(Boolean).join('. ');
};

async function unfold() {
  if (!taken || (stage !== 'folded' && stage !== 'flying')) return;
  const mine = turn;
  const { note, slot, isRevealed } = taken;
  go('unfolding', '');
  sound.play('crease', 0, false);
  await to('half', 0, 0.72);
  if (mine !== turn) return;
  sound.play('crease', 1, false);
  await to('top', 0, 0.5);
  if (mine !== turn) return;
  if (!note.end || isRevealed) {
    sound.play('crease', 2, false);
    await to('low', 0, 0.5);
    if (mine !== turn) return;
  }
  if (!slot.heart) {
    slot.heart = true;
    slot.isNew = true;
    if (!story.isAuthor) {
      story.read[slot.id] ??= Date.now();
      send('open', slot.id);
    }
  }
  read.textContent = spoken(taken);
  go('reading', '');
}

async function reveal() {
  if (stage !== 'reading' || !taken.note.end || taken.isRevealed) return;
  taken.isRevealed = true;
  go('unfolding');
  sound.play('crease', 1, false);
  await to('low', 0, 0.55, (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
  if (!taken) return;
  read.textContent = spoken(taken);
  go('reading');
  if (!reducedMotion.matches) view.burst({ y: 0, wide: 1.7, size: 0.36 });
}

async function cut() {
  if (!taken || taken.isCut || taken.note.kind !== 'vale') return;
  const mine = turn;
  const { slot } = taken;
  go('cutting', '');
  sound.play('cutting');
  await to('tear', 1, 0.5 * (1 - values.tear) + 0.05, (t) => t);
  if (mine !== turn) return;
  navigator.vibrate?.(18);
  taken.isCut = true;
  await to('fallen', 1, 0.62, (t) => t);
  if (mine !== turn) return;
  slot.used = Date.now();
  if (!story.isAuthor) {
    story.used[slot.id] ??= slot.used;
    send('use', slot.id);
    slot.tint = GILT;
  }
  values.tear = 0;
  view.hand.write(taken.note, lookNow(slot));
  view.hand.tint(slot.tint);
  view.hand.settle();
  sound.play('sealed');
  navigator.vibrate?.([10, 30, 30]);
  if (!reducedMotion.matches) view.burst({ y: 0, wide: 1.7, size: 0.4 });
  read.textContent = spoken(taken);
  go('reading', story.isAuthor ? 'Era un ensayo: el vale sigue sin canjear.' : 'Canjeado. Enséñalo para cobrarlo.');
}

async function keep() {
  if (!taken || !['folded', 'reading', 'sure'].includes(stage)) return;
  const mine = ++turn;
  const { slot, i } = taken;
  read.textContent = '';
  go('keeping', '');
  const wasOpen = values.half < 0.5;
  if (wasOpen) {
    sound.play('crease', 2, true);
    if (values.low < 1) await to('low', 1, 0.26);
    if (mine === turn && values.top < 1) await to('top', 1, 0.26);
    if (mine !== turn) return;
    sound.play('crease', 0, true);
    await to('half', 1, 0.36);
    if (mine !== turn) return;
  }
  const isFirst = Boolean(slot.isNew);
  if (slot.heart) {
    taken.startsHeart = false;
    values.flip = 0;
    if (isFirst) sound.play('charm');
    const flipping = to('flip', 1, isFirst ? 0.7 : 0.4);
    if (isFirst && !reducedMotion.matches) wait(330).then(() => { if (mine === turn) view.burst({ y: 0.02, wide: 0.9 }); });
    await flipping;
    if (mine !== turn) return;
    slot.isNew = false;
  }
  taken.from = [0, 0, ABOVE, 0.62, 0.28, 0.2, 0.7];
  const long = Math.hypot(...taken.from.slice(3));
  for (let c = 3; c < 7; c += 1) taken.from[c] /= long;
  to('veiled', 0, 0.6);
  await to('air', 0, 0.62);
  if (mine !== turn) return;
  putBack(i);
  go('open', whole());
  if (isFirst && !unread() && !story.isAuthor) celebrate();
}
function putBack(i) {
  const { slot, from } = taken;
  view.jar.setLook(i, slot);
  heap.give(i, from.slice(0, 3), from.slice(3));
  taken = undefined;
  save();
}
function celebrate() {
  sound.play('arrive');
  if (reducedMotion.matches) return;
  view.burst({ y: 0.2, wide: 1.6 });
  wait(420).then(() => view.burst({ y: 0.1, wide: 1.4, x: 0.2 }));
}

function send(way, id) {
  const sending = mark(way, id);
  window.keeping = Promise.allSettled([window.keeping, sending]);
  sending.catch((problem) => {
    console.warn(problem);
    if (stage === 'reading' && problem instanceof Refusal && problem.status !== 401) says.textContent = 'No se pudo anotar ahora. Se intentará otra vez más tarde.';
  });
}

function save() {
  if (!heap || !slots.length) return;
  const now = heap.poses().filter(({ pose }) => pose[2] < 3.6);
  const kept = now.map(({ id, pose }) => ({ id, pose, ...lookOf(id, story) }));
  if (kept.length < slots.length) return;
  keepPoses(kept);
  if (holder) window.parent.dispatchEvent(new CustomEvent('jar:changed', { detail: kept }));
}

function showList() {
  const groups = new Map();
  slots.filter((slot) => slot.heart).forEach((slot) => {
    const note = noteOf(slot.id);
    const own = notes.get(slot.id)?.kind ?? ideaOf(slot.id).kind;
    const name = own === 'vale' ? (slot.used ?? story.used[slot.id] ? 'Vales canjeados' : 'Vales sin canjear') : KINDS[own].many;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push([slot, note]);
  });
  const order = ['Vales sin canjear', ...Object.values(KINDS).map((kind) => kind.many), 'Vales canjeados'];
  shelf.replaceChildren(...[...groups].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)).flatMap(([name, all]) => {
    const title = document.createElement('h3');
    title.textContent = name;
    const rows = document.createElement('ul');
    all.sort(([a], [b]) => a.id.localeCompare(b.id)).forEach(([slot, note]) => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      const [words, day] = [document.createElement('b'), document.createElement('small')];
      button.type = 'button';
      button.innerHTML = '<svg viewBox="-46 -44 92 84" aria-hidden="true"><path d="M0 34C-28 13-40-1-40-16C-40-29-31-37-20-37C-11-37-4-32 0-24C4-32 11-37 20-37C31-37 40-29 40-16C40-1 28 13 0 34Z"/></svg><span></span>';
      button.style.setProperty('--tint', slot.tint);
      words.textContent = note.text ?? note.question;
      day.textContent = monthOf(slot.id, data.juntos);
      button.lastElementChild.append(words, day);
      button.addEventListener('click', () => {
        list.close();
        catchNote(slots.indexOf(slot));
      });
      row.append(button);
      rows.append(row);
    });
    return [title, rows];
  }));
  list.showModal();
}
list.addEventListener('click', (event) => { if (event.target === list || event.target.closest('[data-close]')) list.close(); });

async function write(id) {
  editor ??= (await import('./jar-editor.js')).createEditor(document.body, {
    sound,
    reducedMotion,
    start: data.juntos,
    onChange(now) {
      story = now;
      notes = new Map(story.notes.map((note) => [note.id, note]));
      slots.forEach((slot, i) => {
        const now = lookOf(slot.id, story);
        if (taken?.i === i || (slot.heart === now.heart && slot.tint === now.tint)) return;
        Object.assign(slot, now, { used: story.used[slot.id] });
        view.jar.setLook(i, slot);
      });
    },
    onClose: written,
  });
  if (editor.isOpen) return;
  tilt.stop();
  editor.open(story, id);
}
async function written(id) {
  start();
  if (taken) {
    taken.note = dress(taken.slot);
    taken.isRevealed = true;
    taken.isCut = Boolean(taken.slot.used);
    if (taken.note.end) values.low = 0;
    read.textContent = spoken(taken);
    go('reading', '');
    if (!id || taken.slot.id === id) return;
    await keep();
  }
  if (!id) {
    says.textContent = whole();
    return;
  }
  if (stage === 'closed') await open();
  catchNote(slots.findIndex((slot) => slot.id === id));
}

const ACTS = {
  open: () => open(),
  write: () => write(),
  edit: () => write(taken?.slot.id),
  fish() {
    const i = heap.topmost((k) => !slots[k].heart);
    if (i >= 0) catchNote(i);
  },
  list: showList,
  unfold,
  keep,
  reveal,
  redeem: () => go('sure', '¿Canjear este vale ahora? El cupón se corta una sola vez.'),
  cut,
  stay: () => go('reading', ''),
};
foot.addEventListener('click', (event) => {
  const name = event.target.closest('[data-act]')?.dataset.act;
  if (!ACTS[name]) return;
  sound.wake();
  if (['list', 'write', 'edit', 'redeem', 'stay'].includes(name)) sound.play('tap');
  ACTS[name]();
});
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || list.open || editor?.isOpen || !taken) return;
  if (stage === 'sure') go('reading', '');
  else keep();
});

const HANDS = { cork: 'open', note: 'open', jar: 'open', sheet: 'point', stub: 'open' };
function whatIsAt(x, y) {
  if (taken) {
    const { isOn, across, down } = view.onSheet(x, y);
    if (!isOn) return { kind: 'none' };
    if (stage === 'reading' && taken.note.kind === 'vale' && !taken.isCut && down > 0.655) return { kind: 'stub', across };
    if (stage === 'folded' || (stage === 'reading' && taken.note.end && !taken.isRevealed)) return { kind: 'sheet' };
    return { kind: 'none' };
  }
  if (!['closed', 'open'].includes(stage)) return { kind: 'none' };
  const found = view.pick(x, y, heap);
  return found.kind === 'note' && stage === 'closed' ? { kind: 'jar' } : found;
}

canvas.addEventListener('pointerdown', (event) => {
  if (press || !isAwake || (event.pointerType === 'mouse' && event.button)) return;
  sound.wake();
  const found = whatIsAt(event.clientX, event.clientY);
  if (found.kind === 'none') return;
  press = {
    ...found, id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now(), far: 0, isMoving: false, bodyX: body.x, bodyY: body.y,
  };
  canvas.setPointerCapture(event.pointerId);
  canvas.dataset.hand = 'shut';
  start();
});

function pullCork(dx, dy) {
  const stretch = clamp(-dy / POP, 0, 1);
  if (stage === 'closed') {
    if (Math.floor(stretch * 3) > Math.floor((press.stretch ?? 0) * 3)) sound.play('squeak', 0.3 + stretch * 0.4);
    press.stretch = stretch;
    tug.by = stretch ** 1.6 * 0.05;
    tug.x = clamp(dx / 90, -1, 1) * (0.4 + stretch * 0.6);
    body.toY = 0;
    if (stretch < 1) return;
    press = undefined;
    canvas.dataset.hand = 'open';
    open(true);
  }
}

canvas.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse' && !press) {
    look.toX = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    look.toY = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1);
    canvas.dataset.hand = isAwake ? HANDS[whatIsAt(event.clientX, event.clientY).kind] ?? '' : '';
    start();
    return;
  }
  if (!press || press.id !== event.pointerId) return;
  const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
  press.far = Math.max(press.far, Math.hypot(dx, dy));
  if (press.kind === 'cork') {
    pullCork(dx, dy);
    return;
  }
  if (press.kind === 'stub') {
    const { across } = view.onSheet(event.clientX, event.clientY);
    const before = values.tear;
    values.tear = clamp((across - press.across) * 1.2);
    if (Math.floor(values.tear * 14) > Math.floor(before * 14)) sound.play('perforate', values.tear);
    start();
    return;
  }
  if (press.far < TAP) return;
  if (press.kind === 'note') {
    if (!press.isMoving) {
      press.isMoving = true;
      press.reach = view.toJar(press.spot).clone();
      press.from = heap.poseOf(press.i);
      heap.grab(press.i);
      sound.play('note', 0.5, false);
    }
    const now = view.drag(event.clientX, event.clientY, press.spot);
    if (!now) return;
    const [x, y, z] = press.from;
    const high = z + now.z - press.reach.z;
    heap.lead(x + now.x - press.reach.x, y * (1 - smooth(clamp((high - z) / 4))), high);
    if (heap.poseOf(press.i)[2] > ABOVE - 1.3) {
      const { i } = press;
      press = undefined;
      canvas.dataset.hand = '';
      heap.letGo();
      takeOut(i);
    }
    return;
  }
  if (press.kind === 'jar') {
    const { unit } = view.view;
    const soft = (value, most) => most * Math.tanh(value / most);
    body.isUp = true;
    body.toX = soft(press.bodyX + dx / unit / place.fit, 0.42);
    body.toY = Math.max(0.02, soft(press.bodyY + Math.max(0, -dy) / unit / place.fit, 0.2) + 0.03);
  }
});

function release(event) {
  if (!press || press.id !== event.pointerId) return;
  const old = press;
  press = undefined;
  canvas.dataset.hand = '';
  const isTap = event.type === 'pointerup' && old.far < TAP && performance.now() - old.at < BRIEF;
  body.isUp = false;
  body.toX = 0;
  body.toY = 0;
  if (old.isMoving && heap.held >= 0) {
    heap.letGo();
    return;
  }
  if (old.kind === 'stub') {
    if (values.tear >= TORN && event.type === 'pointerup') cut();
    else {
      to('tear', 0, 0.3);
      if (isTap) go('sure', '¿Canjear este vale ahora? El cupón se corta una sola vez.');
    }
    return;
  }
  if (!isTap) return;
  if (old.kind === 'cork') {
    if (stage === 'closed') open();
    else shut();
  } else if (old.kind === 'note') catchNote(old.i);
  else if (old.kind === 'sheet') {
    if (stage === 'folded') unfold();
    else reveal();
  } else if (old.kind === 'jar') {
    sound.play('clink', 0.8);
    navigator.vibrate?.(8);
    bump(5);
    body.vx += old.x < view.view.width / 2 + place.aside ? 0.35 : -0.35;
    body.swaying += 1.4;
  }
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => canvas.addEventListener(name, release));
document.documentElement.addEventListener('pointerleave', () => Object.assign(look, { toX: 0, toY: 0 }));

back.addEventListener('click', (event) => {
  if (!holder || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.parent.dispatchEvent(new Event('room:leave'));
});
if (holder) page.classList.toggle('is-grown', 'grown' in holder.dataset);

window.tidyRoom = async () => {
  turn += 1;
  list.close();
  isLeaving = true;
  isAwake = false;
  press = undefined;
  page.classList.remove('is-awake');
  Object.assign(look, { toX: 0, toY: 0 });
  Object.assign(body, { isUp: false, toX: 0, toY: 0 });
  if (catching) {
    catching = undefined;
    heap.letGo();
  }
  measure();
  to('rooted', 0, 0.5);
  to('veiled', 0, 0.3);
  if (taken) {
    if (taken.slot.heart) values.flip = taken.startsHeart ? 0 : 1;
    Object.assign(values, { half: 1, top: 1, low: 1 });
    taken.from = [0, 0, ABOVE, 0.62, 0.28, 0.2, 0.7];
    await to('air', 0, 0.26);
    putBack(taken.i);
    await wait(reducedMotion.matches ? 0 : 200);
  }
  await to('cork', 0, 0.44);
  await wait(reducedMotion.matches ? 0 : 120);
  save();
};

function createFlat() {
  const context = flat.getContext('2d');
  Object.assign(flat, PAGE);
  flat.hidden = false;
  const box = { width: 1, height: 1, unit: 1 };
  const nothing = () => {};
  return {
    isFlat: true,
    view: box,
    sheet: {},
    jar: { root: { quaternion: { x: 0, y: 0, z: 0, w: 1 } }, setPlace: nothing, setLook: nothing, setNone: nothing },
    hand: {
      write(note, own) { paintSheet(context, note, own); }, dress: nothing, tint: nothing, settle: nothing, pose: nothing,
    },
    resize() { Object.assign(box, { width: window.innerWidth, height: window.innerHeight, unit: window.innerHeight }); },
    pose() { flat.style.opacity = taken ? 1 : 0; },
    pick: () => ({ kind: 'none' }),
    onSheet: () => ({ isOn: false }),
    burst: nothing,
    moveSparks: nothing,
    compile: async () => {},
    render: nothing,
  };
}

async function build() {
  const faces = Promise.all(['italic 400 24px "Instrument Serif"', '400 24px "Archivo Black"', '650 24px Bricolage'].map((face) => document.fonts.load(face)));
  try {
    const [{ createJarScene }] = await Promise.all([import('./jar-scene.js'), faces]);
    const scene = await createJarScene(canvas, () => new Promise((resolve) => { setTimeout(resolve); }));
    canvas.addEventListener('webglcontextlost', () => {
      canvas.hidden = true;
      view = createFlat();
      view.resize();
      if (taken) dress(taken.slot);
    });
    return scene;
  } catch (problem) {
    console.warn(problem);
    canvas.hidden = true;
    return createFlat();
  }
}

function fill() {
  notes = new Map(story.notes.map((note) => [note.id, note]));
  slots = layNotes(idsIn(story), story);
  heap = createHeap(slots);
}
function show() {
  slots.forEach((slot, i) => view.jar.setLook(i, slot));
  for (let i = slots.length; i < IDEAS.length; i += 1) view.jar.setNone(i);
  heap.draw(view.jar.setPlace);
}

function wake() {
  isAwake = true;
  page.classList.add('is-awake');
  to('rooted', 1, 0.7);
  go('closed', whole());
  if (!slots.length) parts.forEach((some) => { some.hidden = true; });
  setTimeout(() => sound.prepare(), 700);
}

let resizing = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizing);
  resizing = requestAnimationFrame(() => {
    if (!isReady) return;
    view.resize();
    measure();
    draw(performance.now());
  });
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    start();
    return;
  }
  cancelAnimationFrame(frame);
  frame = 0;
  tilt.stop();
});

go('');
await requireInside();
[data, story] = await Promise.all([readData(), readStory()]);
fill();
view = await build();
view.resize();
measure();
await Promise.race([view.compile().catch(() => {}), wait(4000)]);
show();
draw(performance.now());
isReady = true;
page.classList.add('is-ready');
start();
if (holder && 'grown' in holder.dataset) window.addEventListener('room:shown', wake, { once: true });
else wake();
if (holder) requestAnimationFrame(() => window.parent.dispatchEvent(new Event('room:ready')));
