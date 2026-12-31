import * as THREE from '../../../assets/librerias/three.module.min.js';
import { board } from '../lobby/lobby-paint.js';
import { createBrush, frameOf, photosOf } from './album-paint.js';
import { PAPER } from './album-pages.js';

const KEPT = 10;
const ROUGH = 14;
const PICTURES = 90;
const SMALL = 380;
const MINIS = 200;
const MINI = 120;
const FINE = 1.25;
const SLICE = 4;
const SOON = 140;
const TOGETHER = 3;

function createShelf(most, drop) {
  const items = new Map();
  return {
    get(key) {
      const item = items.get(key);
      if (item) {
        items.delete(key);
        items.set(key, item);
      }
      return item;
    },
    set(key, item) {
      items.set(key, item);
      if (items.size <= most) return;
      const [oldest, old] = items.entries().next().value;
      items.delete(oldest);
      drop?.(old);
    },
    has: (key) => items.has(key),
    forget: (key) => items.delete(key),
    clear() {
      items.forEach((item) => drop?.(item));
      items.clear();
    },
  };
}

const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });
async function bringFile(address, priority) {
  const response = await fetch(address, { priority });
  if (!response.ok) throw new Error(`Foto ${response.status}`);
  return response.blob();
}
async function cut(file, photo, width, height) {
  const isWide = photo.width / photo.height > width / height;
  const side = isWide ? { resizeHeight: Math.ceil(height) } : { resizeWidth: Math.ceil(width) };
  return createImageBitmap(file, { ...side, resizeQuality: 'high' })
    .catch(() => createImageBitmap(file))
    .catch(() => undefined);
}
const letGo = (picture) => picture.close();

export function createPress(renderer, first, { anisotropy, calm, onReady }) {
  let pages = first;
  const pictures = createShelf(PICTURES);
  const minis = createShelf(MINIS, (item) => {
    item.isGone = true;
    item.picture?.close();
  });
  const small = createBrush(224);
  const [sketch, pencil] = board(small.width, small.height);
  let brush;
  let canvas;
  let slots = [];
  let turn = 0;
  let wanted = [];

  const load = (address, isUrgent) => {
    if (!pictures.has(address)) {
      const priority = isUrgent ? 'high' : 'low';
      pictures.set(address, bringFile(address, priority)
        .catch(() => wait(900).then(() => bringFile(address, priority)))
        .catch(() => { pictures.forget(address); }));
    }
    return pictures.get(address);
  };

  const sharpOf = (page, photo) => {
    const print = page.prints?.find((some) => some.photo === photo);
    return print && (print.height / PAPER.width) * brush.width < SMALL * 1.1 ? photo.small : photo.medium;
  };
  const request = (number, sharp, isUrgent) => Promise.all(photosOf(pages[number]).map((photo) => (
    load(sharp ? sharpOf(pages[number], photo) : photo.small, isUrgent)
  )));
  async function develop(number, sharp) {
    const page = pages[number];
    const grain = (brush.width / PAPER.width) * FINE;
    const ready = new Map();
    await Promise.all(photosOf(page).map(async (photo) => {
      const file = (sharp && await load(sharpOf(page, photo))) || await load(photo.small);
      const picture = file && await cut(file, photo, ...frameOf(page, photo).map((side) => side * grain));
      if (picture) ready.set(photo, picture);
    }));
    return ready;
  }
  function miniOf(photo) {
    const { small: address } = photo;
    if (!minis.has(address)) {
      const item = { picture: undefined };
      minis.set(address, item);
      load(address).then((file) => file && cut(file, photo, MINI, MINI)).then((picture) => {
        if (!picture) minis.forget(address);
        else if (item.isGone) letGo(picture);
        else item.picture = picture;
      });
    }
    return minis.get(address).picture;
  }

  const newTexture = (image) => {
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  };

  let started = 0;
  let painted = 0;
  const empty = [0, 1].map((number) => {
    const [picture, context] = board(small.width, small.height);
    small.paint(context, number, { kind: 'photos', prints: [], seed: 1 }, new Map());
    return newTexture(picture);
  });
  empty.forEach((texture) => { texture.needsUpdate = true; });

  const rough = createShelf(ROUGH, ({ texture }) => texture.dispose());
  function getRough(number) {
    const page = pages[number];
    const known = rough.get(number);
    const photos = photosOf(page);
    const ready = new Map(photos.map((photo) => [photo, miniOf(photo)]).filter(([, picture]) => picture));
    const time = performance.now();
    if (known && (known.pictures >= ready.size || (ready.size < photos.length && time - known.time < SOON))) return known.texture;
    if (painted && time - started > SLICE) {
      onReady(number);
      return known?.texture ?? empty[number % 2];
    }
    painted += 1;
    small.paint(pencil, number, page, ready);
    const texture = known?.texture ?? newTexture(sketch);
    texture.needsUpdate = true;
    renderer.initTexture(texture);
    if (known) Object.assign(known, { pictures: ready.size, time });
    else rough.set(number, { texture, pictures: ready.size, time });
    return texture;
  }

  const slotOf = (number) => slots.find((slot) => slot.number === number);

  function emptySlot() {
    if (slots.length < KEPT) {
      slots.push({ number: -1, texture: newTexture(canvas) });
      return slots.at(-1);
    }
    return slots.filter(({ number }) => !wanted.includes(number)).sort((a, b) => a.used - b.used)[0];
  }

  async function print(number, sharp, mine) {
    const ready = await develop(number, sharp);
    if (mine === turn) await calm(number);
    const slot = mine === turn ? slotOf(number) ?? emptySlot() : undefined;
    if (!slot) {
      ready.forEach(letGo);
      return;
    }
    brush.paint(canvas.getContext('2d'), number, pages[number], ready);
    slot.number = number;
    slot.sharp = sharp && ready.size === photosOf(pages[number]).length;
    slot.used = performance.now();
    slot.texture.needsUpdate = true;
    renderer.initTexture(slot.texture);
    ready.forEach(letGo);
    onReady(number);
  }

  const isMissing = (number) => !slotOf(number)?.sharp;
  async function bring(number, mine) {
    if (!slotOf(number)) {
      const isSharp = await Promise.race([request(number, true, true).then(() => true), request(number, false, true).then(() => false)]);
      if (mine === turn && !isSharp) await print(number, false, mine);
    }
    if (mine === turn) await print(number, true, mine);
  }
  async function run(mine) {
    wanted.map(slotOf).filter(Boolean).forEach((slot) => { slot.used = performance.now(); });
    const seen = wanted.slice(0, 2).filter(isMissing);
    const ahead = wanted.slice(2).filter(isMissing);
    const now = seen.map((number) => bring(number, mine));
    ahead.slice(0, TOGETHER - 1).forEach((number) => request(number, true));
    await Promise.all(now);
    for (let i = 0; i < ahead.length && mine === turn; i += 1) {
      ahead.slice(i, i + TOGETHER).forEach((number) => request(number, true));
      await print(ahead[i], true, mine);
    }
  }

  return {
    resize(width) {
      const next = Math.min(1060, Math.max(560, Math.ceil(width / 90) * 90));
      if (brush?.width === next) return;
      brush = createBrush(next);
      [canvas] = board(brush.width, brush.height);
      slots.forEach(({ texture }) => texture.dispose());
      slots = [];
      turn += 1;
      if (wanted.length) run(turn);
    },
    want(numbers) {
      const next = numbers.filter((number) => pages[number]);
      if (next.join() === wanted.join()) return;
      wanted = next;
      turn += 1;
      run(turn);
    },
    expect(numbers) {
      numbers.filter((number) => pages[number]).slice(0, TOGETHER).forEach((number) => request(number, true));
    },
    begin() {
      started = performance.now();
      painted = 0;
    },
    texture(number) {
      return slotOf(number)?.texture ?? getRough(number);
    },
    has: (number) => Boolean(slotOf(number)),
    change(next) {
      pages = next;
      slots.forEach((slot) => Object.assign(slot, { number: -1, sharp: false, used: 0 }));
      rough.clear();
      wanted = [];
      turn += 1;
    },
    renew() {
      slots.forEach(({ texture }) => texture.dispose());
      slots = [];
      rough.clear();
      turn += 1;
      run(turn);
    },
  };
}
